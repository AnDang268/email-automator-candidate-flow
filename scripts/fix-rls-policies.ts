/**
 * Fix RLS Policies for All Tables
 * Applies the fix-all-table-rls.sql migration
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
  console.log("📝 Set environment variable:");
  console.log("   Windows: set DB_PASSWORD=your_password");
  console.log('   Linux/Mac: export DB_PASSWORD="your_password"');
  console.log("");
  console.log("💡 Then run:");
  console.log("   npm run fix:rls");
  process.exit(0);
}

// Connection string
const connString = `postgresql://postgres.${projectRef}:${dbPassword}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

async function fixRLSPolicies() {
  const pool = new Pool({ connectionString: connString });

  try {
    console.log("🔗 Connecting to database...");
    const client = await pool.connect();
    console.log("✅ Connected!");
    console.log("");

    // Read and execute RLS fix migration
    console.log("🔄 Applying RLS policy fixes...");
    const sql = fs.readFileSync(
      path.join(process.cwd(), "database/migrations/fix-all-table-rls.sql"),
      "utf-8",
    );

    await client.query(sql);
    console.log("✅ RLS policies updated successfully!");
    console.log("");

    console.log("📋 Fixed tables:");
    console.log("   ✓ profiles");
    console.log("   ✓ applications");
    console.log("   ✓ email_logs");
    console.log("   ✓ basic_assets");
    console.log("   ✓ user_resources");
    console.log("   ✓ contracts");
    console.log("   ✓ email_templates");
    console.log("   ✓ hr_actions");
    console.log("   ✓ app_config");
    console.log("   ✓ candidates");
    console.log("   ✓ contract_notifications");
    console.log("");

    console.log("✅ ALL RLS POLICIES FIXED!");
    console.log(
      "🔒 All authenticated users now have full access to all tables",
    );

    client.release();
    await pool.end();
  } catch (err) {
    console.error("❌ RLS fix failed:", err);
    await pool.end();
    process.exit(1);
  }
}

fixRLSPolicies();
