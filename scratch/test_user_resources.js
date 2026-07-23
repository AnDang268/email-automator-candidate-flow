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
    env[key] = value;
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  // Check profiles count
  const { count: profilesCount, error: profilesError } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });
  console.log("Profiles count:", profilesCount, "Error:", profilesError);

  // Check employees count
  const { count: employeesCount, error: employeesError } = await supabase
    .from("employees")
    .select("*", { count: "exact", head: true });
  console.log("Employees count:", employeesCount, "Error:", employeesError);

  // Check user_resources count
  const { count: resourcesCount, error: resourcesError } = await supabase
    .from("user_resources")
    .select("*", { count: "exact", head: true });
  console.log("User resources count:", resourcesCount, "Error:", resourcesError);
}

test();
