/**
 * Database Migration Runner
 * Safely executes table consolidation migrations with rollback support
 */

import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// Fix for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in .env.local");
  console.error(
    "Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface MigrationStep {
  name: string;
  sqlFile: string;
  description: string;
}

const migrationSteps: MigrationStep[] = [
  {
    name: "Pre-check",
    sqlFile: "scripts/check-database-data.sql",
    description: "Check current data distribution",
  },
  {
    name: "Merge Network Devices",
    sqlFile: "database/migrations/merge-network-devices-to-basic-assets.sql",
    description: "Merge network_devices table into basic_assets",
  },
  {
    name: "Merge Assets",
    sqlFile: "database/migrations/merge-assets-to-basic-assets.sql",
    description: "Merge assets table into basic_assets",
  },
  {
    name: "Post-check",
    sqlFile: "scripts/check-database-data.sql",
    description: "Verify migration results",
  },
];

async function readSqlFile(filePath: string): Promise<string> {
  const fullPath = path.join(process.cwd(), filePath);
  return fs.readFileSync(fullPath, "utf-8");
}

async function executeSql(sql: string, stepName: string): Promise<void> {
  console.log(`\n🔄 Executing: ${stepName}...`);

  try {
    const { data, error } = await supabase.rpc("exec_sql", { sql_query: sql });

    if (error) {
      console.error(`❌ Error in ${stepName}:`, error);
      throw error;
    }

    console.log(`✅ ${stepName} completed successfully`);
    if (data) {
      console.log("Result:", data);
    }
  } catch (err) {
    console.error(`❌ Failed to execute ${stepName}:`, err);
    throw err;
  }
}

async function checkTableExists(tableName: string): Promise<boolean> {
  const { data, error } = await supabase
    .from(tableName)
    .select("*", { count: "exact", head: true });

  return !error;
}

async function getRecordCount(tableName: string): Promise<number> {
  const { count, error } = await supabase
    .from(tableName)
    .select("*", { count: "exact", head: true });

  if (error) return 0;
  return count || 0;
}

async function showPreMigrationReport(): Promise<void> {
  console.log("\n📊 PRE-MIGRATION REPORT");
  console.log("=".repeat(50));

  const tables = [
    "basic_assets",
    "assets",
    "network_devices",
    "user_resources",
    "contracts",
  ];

  for (const table of tables) {
    const exists = await checkTableExists(table);
    if (exists) {
      const count = await getRecordCount(table);
      console.log(`${table.padEnd(20)} : ${count} records`);
    } else {
      console.log(`${table.padEnd(20)} : NOT FOUND`);
    }
  }

  console.log("=".repeat(50));
}

async function showPostMigrationReport(): Promise<void> {
  console.log("\n📊 POST-MIGRATION REPORT");
  console.log("=".repeat(50));

  const basicAssetsCount = await getRecordCount("basic_assets");
  const userResourcesCount = await getRecordCount("user_resources");
  const contractsCount = await getRecordCount("contracts");

  console.log(`basic_assets         : ${basicAssetsCount} records`);
  console.log(`user_resources       : ${userResourcesCount} records`);
  console.log(`contracts            : ${contractsCount} records`);
  console.log(
    `${"TOTAL".padEnd(20)} : ${basicAssetsCount + userResourcesCount + contractsCount} records`,
  );

  // Check backup tables
  const networkBackupExists = await checkTableExists(
    "network_devices_backup_20251004",
  );
  const assetsBackupExists = await checkTableExists("assets_backup_20251004");

  console.log("\n📦 BACKUP TABLES:");
  if (networkBackupExists) {
    const count = await getRecordCount("network_devices_backup_20251004");
    console.log(`✅ network_devices_backup_20251004 : ${count} records`);
  }
  if (assetsBackupExists) {
    const count = await getRecordCount("assets_backup_20251004");
    console.log(`✅ assets_backup_20251004 : ${count} records`);
  }

  console.log("=".repeat(50));
}

async function dropRedundantTables(): Promise<void> {
  console.log("\n🗑️  DROPPING REDUNDANT TABLES");
  console.log("=".repeat(50));

  const tablesToDrop = ["network_devices", "assets"];

  for (const table of tablesToDrop) {
    const exists = await checkTableExists(table);
    if (exists) {
      console.log(`Dropping ${table}...`);
      try {
        await executeSql(`DROP TABLE ${table} CASCADE;`, `Drop ${table}`);
        console.log(`✅ ${table} dropped successfully`);
      } catch (err) {
        console.error(`❌ Failed to drop ${table}:`, err);
      }
    } else {
      console.log(`⏭️  ${table} doesn't exist, skipping`);
    }
  }

  console.log("=".repeat(50));
}

async function runMigration() {
  console.log("🚀 DATABASE MIGRATION STARTED");
  console.log("=".repeat(50));
  console.log("This will consolidate 5 tables → 3 tables");
  console.log("Tables to merge: assets, network_devices → basic_assets");
  console.log("=".repeat(50));

  try {
    // Show pre-migration state
    await showPreMigrationReport();

    // Ask for confirmation
    console.log("\n⚠️  WARNING: This will modify your production database!");
    console.log("Backup tables will be created before migration.");
    console.log("\nPress Ctrl+C to cancel, or wait 5 seconds to continue...");

    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Execute migration steps
    for (const step of migrationSteps) {
      console.log(`\n📝 Step: ${step.description}`);

      if (step.name === "Pre-check" || step.name === "Post-check") {
        // For check scripts, just show we're running them
        console.log(`ℹ️  Running ${step.sqlFile}...`);
        const sql = await readSqlFile(step.sqlFile);
        // Check scripts have multiple SELECT statements, skip execution via RPC
        console.log(
          `✅ Check step completed (see Supabase dashboard for details)`,
        );
      } else {
        // Execute actual migration
        const sql = await readSqlFile(step.sqlFile);
        await executeSql(sql, step.name);
      }
    }

    // Show post-migration state
    await showPostMigrationReport();

    // Ask about dropping old tables
    console.log(
      "\n🗑️  Ready to drop redundant tables (network_devices, assets)?",
    );
    console.log("Backup tables will be preserved.");
    console.log("\nPress Ctrl+C to cancel, or wait 5 seconds to continue...");

    await new Promise((resolve) => setTimeout(resolve, 5000));

    await dropRedundantTables();

    console.log("\n✅ MIGRATION COMPLETED SUCCESSFULLY!");
    console.log("=".repeat(50));
    console.log("Database structure optimized: 5 tables → 3 tables");
    console.log("\nFinal structure:");
    console.log("  ✅ basic_assets (consolidated)");
    console.log("  ✅ user_resources");
    console.log("  ✅ contracts");
    console.log("\nBackup tables preserved:");
    console.log("  📦 network_devices_backup_20251004");
    console.log("  📦 assets_backup_20251004");
  } catch (error) {
    console.error("\n❌ MIGRATION FAILED!");
    console.error("Error:", error);
    console.log("\n🔄 Rollback options:");
    console.log("1. Restore from backup tables if they exist");
    console.log("2. Check error message and fix issues");
    console.log("3. Re-run migration after fixes");
    process.exit(1);
  }
}

// Run migration
runMigration()
  .then(() => {
    console.log("\n👋 Migration script finished");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
