import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function fetchConfig() {
  console.log("--- Fetching app_config ---");
  const { data: config, error: configError } = await supabase
    .from("app_config")
    .select("key, value");

  if (configError) {
    console.error("Config Error:", configError);
  } else {
    config.forEach((item) => {
      console.log(`Key: ${item.key}`);
      try {
        console.log("Value:", JSON.stringify(JSON.parse(item.value), null, 2));
      } catch (e) {
        console.log("Value:", item.value);
      }
    });
  }
}

fetchConfig();
