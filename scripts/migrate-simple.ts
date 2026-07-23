/**
 * Simple Migration Script using direct PostgreSQL connection
 * No SERVICE_ROLE_KEY needed - uses direct DB connection
 */

import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";

// Read env file
const envPath = path.join(process.cwd(), ".env");
const envContent = fs.readFileSync(envPath, "utf-8");

// Extract Supabase URL
const urlMatch = envContent.match(
  /VITE_SUPABASE_URL="?https:\/\/([^."]+)\.supabase\.co"?/,
);
if (!urlMatch) {
  console.error("❌ Could not find Supabase URL in .env");
  process.exit(1);
}

const projectRef = urlMatch[1];

// Construct connection string
// Format: postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
console.log("🔐 Database connection will use Supabase pooler");
console.log(`📍 Project: ${projectRef}`);
console.log("");
console.log("⚠️  This script needs database password.");
console.log(
  "📝 Get it from: https://supabase.com/dashboard/project/" +
    projectRef +
    "/settings/database",
);
console.log("");

// For now, create connection instructions
const connectionString = `postgresql://postgres.${projectRef}:[YOUR_PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

console.log("📋 Connection string template:");
console.log(connectionString);
console.log("");
console.log("✅ To run migration automatically:");
console.log("1. Get database password from Supabase Dashboard");
console.log("2. Set environment variable:");
console.log(`   export DB_PASSWORD="your_password"`);
console.log("3. Run:");
console.log(`   npm run db:migrate:simple`);
console.log("");

// Check if DB_PASSWORD is set
const dbPassword = process.env.DB_PASSWORD;

if (!dbPassword) {
  console.log("💡 Or run with inline password:");
  console.log(`   DB_PASSWORD="your_password" npm run db:migrate:simple`);
  process.exit(0);
}

// If password is provided, run migration
const connString = `postgresql://postgres.${projectRef}:${dbPassword}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

async function runMigration() {
  const pool = new Pool({ connectionString: connString });

  try {
    console.log("🔗 Connecting to database...");
    const client = await pool.connect();
    console.log("✅ Connected!");
    console.log("");

    // Read and execute migrations
    const migrations = [
      {
        name: "Merge network_devices",
        file: "database/migrations/merge-network-devices-to-basic-assets.sql",
      },
      {
        name: "Merge assets",
        file: "database/migrations/merge-assets-to-basic-assets.sql",
      },
    ];

    for (const migration of migrations) {
      console.log(`🔄 Running: ${migration.name}...`);
      const sql = fs.readFileSync(
        path.join(process.cwd(), migration.file),
        "utf-8",
      );

      await client.query(sql);
      console.log(`✅ ${migration.name} completed`);
      console.log("");
    }

    // Drop old tables
    console.log("🗑️  Dropping redundant tables...");
    await client.query("DROP TABLE IF EXISTS network_devices CASCADE;");
    await client.query("DROP TABLE IF EXISTS assets CASCADE;");
    console.log("✅ Old tables dropped");
    console.log("");

    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY!");
    console.log("📦 Backup tables preserved:");
    console.log("   - network_devices_backup_20251004");
    console.log("   - assets_backup_20251004");

    client.release();
    await pool.end();
  } catch (err) {
    console.error("❌ Migration failed:", err);
    await pool.end();
    process.exit(1);
  }
}

if (dbPassword) {
  runMigration();
}
