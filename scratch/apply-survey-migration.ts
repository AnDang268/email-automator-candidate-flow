import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";
import dotenv from "dotenv";

// Load environment variables from .env
dotenv.config();

const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in env.");
  process.exit(1);
}

console.log("🔗 Connecting to Supabase at:", supabaseUrl);
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
  },
});

async function runMigration() {
  try {
    const sqlPath = path.join(
      process.cwd(),
      "supabase/migrations/20260713000000_create_surveys.sql",
    );
    console.log("📖 Reading migration file from:", sqlPath);
    const sql = fs.readFileSync(sqlPath, "utf-8");

    console.log("🔄 Executing migration via exec_sql RPC...");
    const { data, error } = await supabase.rpc("exec_sql", { sql_query: sql });

    if (error) {
      console.error("❌ Error executing SQL migration:", error);
      process.exit(1);
    }

    console.log("✅ Migration applied successfully!");
    console.log("Result:", data);
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
}

runMigration();
