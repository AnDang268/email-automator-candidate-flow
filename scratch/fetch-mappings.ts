import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function fetchMappings() {
  const { data: config, error: configError } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.strategic.mappings")
    .single();

  if (configError) {
    console.error("Error fetching mappings:", configError);
  } else if (config) {
    console.log(JSON.stringify(JSON.parse(config.value), null, 2));
  }
}

fetchMappings();
