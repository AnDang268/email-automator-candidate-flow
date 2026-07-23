/**
 * Create contract_notifications table
 * Fixes the 404 error in NotificationBell component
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

// Check if DB_PASSWORD is set
const dbPassword = process.env.DB_PASSWORD;

if (!dbPassword) {
  console.log("🔐 Database password required");
  console.log(
    "📝 Get it from: https://supabase.com/dashboard/project/" +
      projectRef +
      "/settings/database",
  );
  console.log("");
  console.log("Run with:");
  console.log(`   DB_PASSWORD="your_password" npm run db:create-notifications`);
  process.exit(0);
}

// Construct connection string
const connString = `postgresql://postgres.${projectRef}:${dbPassword}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

async function createTable() {
  const pool = new Pool({ connectionString: connString });

  try {
    console.log("🔗 Connecting to database...");
    const client = await pool.connect();
    console.log("✅ Connected!");
    console.log("");

    // Read and execute migration
    console.log("🔄 Creating contract_notifications table...");
    const sql = fs.readFileSync(
      path.join(
        process.cwd(),
        "database/migrations/003_create_contract_notifications.sql",
      ),
      "utf-8",
    );

    await client.query(sql);
    console.log("✅ Table created successfully!");
    console.log("");
    console.log("✅ MIGRATION COMPLETED!");
    console.log("🔔 NotificationBell component should now work without errors");

    client.release();
    await pool.end();
  } catch (err) {
    console.error("❌ Migration failed:", err);
    await pool.end();
    process.exit(1);
  }
}

createTable();
