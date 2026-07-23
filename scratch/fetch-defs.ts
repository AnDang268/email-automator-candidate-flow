import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function fetchDefs() {
  const { data: config, error: configError } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.kpis.definitions")
    .single();

  if (configError) {
    console.error("Error fetching definitions:", configError);
  } else if (config) {
    const defs = JSON.parse(config.value);
    console.log("=== IT KPIs ===");
    console.log(JSON.stringify(defs.IT, null, 2));
    console.log("=== CTY KPIs ===");
    console.log(JSON.stringify(defs.CTY, null, 2));
  }
}

fetchDefs();
