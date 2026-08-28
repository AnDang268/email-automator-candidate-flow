import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const envPath = path.resolve(".env");
const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || "";
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    env[key] = value.trim();
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function test() {
  const { data: resources, error } = await supabase
    .from("user_resources")
    .select("id, resource_name, status, expiry_date, budget_item_id")
    .not("expiry_date", "is", null);
  
  console.log("\n--- EXPIRED/EXPIRING RESOURCES ---");
  const today = new Date();
  resources.forEach((r, idx) => {
    const expDate = new Date(r.expiry_date);
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    console.log(`${idx + 1}. [${r.status}] Name: "${r.resource_name}" | Expiry: ${r.expiry_date} (${diffDays} days left) | Budget Item ID: ${r.budget_item_id}`);
  });
}

test();
