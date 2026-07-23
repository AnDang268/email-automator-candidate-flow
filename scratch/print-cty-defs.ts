import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function run() {
  const { data, error } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.kpis.definitions")
    .single();

  if (error || !data) {
    console.error("Error fetching definitions:", error);
    return;
  }

  const defs = JSON.parse(data.value);
  console.log("=== CTY KPIs definitions ===");
  console.log(JSON.stringify(defs.CTY || [], null, 2));
}

run();
