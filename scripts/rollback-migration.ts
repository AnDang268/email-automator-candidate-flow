/**
 * Rollback Migration Script
 * Restores database from backup tables if migration fails
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function executeSql(sql: string, description: string): Promise<void> {
  console.log(`\n🔄 ${description}...`);
  const { data, error } = await supabase.rpc("exec_sql", { sql_query: sql });

  if (error) {
    console.error(`❌ Error:`, error);
    throw error;
  }

  console.log(`✅ ${description} completed`);
}

async function rollbackMigration() {
  console.log("🔙 ROLLING BACK MIGRATION");
  console.log("=".repeat(50));

  try {
    // Restore network_devices from backup
    console.log("\n📦 Restoring network_devices from backup...");
    await executeSql(
      `
      DROP TABLE IF EXISTS network_devices CASCADE;
      CREATE TABLE network_devices AS SELECT * FROM network_devices_backup_20251004;
    `,
      "Restore network_devices",
    );

    // Restore assets from backup
    console.log("\n📦 Restoring assets from backup...");
    await executeSql(
      `
      DROP TABLE IF EXISTS assets CASCADE;
      CREATE TABLE assets AS SELECT * FROM assets_backup_20251004;
    `,
      "Restore assets",
    );

    // Remove migrated data from basic_assets
    console.log("\n🧹 Cleaning up basic_assets...");
    await executeSql(
      `
      DELETE FROM basic_assets WHERE category = 'NETWORK_DEVICE';
    `,
      "Remove network devices from basic_assets",
    );

    console.log("\n✅ ROLLBACK COMPLETED!");
    console.log("Database restored to pre-migration state");
  } catch (error) {
    console.error("\n❌ ROLLBACK FAILED!", error);
    process.exit(1);
  }
}

rollbackMigration()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
