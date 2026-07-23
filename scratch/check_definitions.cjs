const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", [
      "bsc.kpis.definitions",
      "bsc.strategic.mappings",
      "bsc.kpi_progress.override",
    ]);

  if (error) {
    console.error("Error:", error);
    return;
  }

  data.forEach((item) => {
    console.log(`=== KEY: ${item.key} ===`);
    try {
      const parsed = JSON.parse(item.value);
      if (item.key === "bsc.kpis.definitions") {
        console.log("IT KPIs count:", parsed.IT?.length);
        console.log(
          "IT KPIs:",
          parsed.IT?.map((k) => `${k.id} - ${k.perspective} - ${k.name}`),
        );
      } else {
        console.log("Value:", JSON.stringify(parsed, null, 2).slice(0, 500));
      }
    } catch (e) {
      console.log("Raw Value:", item.value.slice(0, 500));
    }
  });
}

run();
