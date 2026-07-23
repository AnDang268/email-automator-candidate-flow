const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase
    .from("app_config")
    .select("*")
    .eq("key", "bsc.kpi_progress.override")
    .maybeSingle();

  if (error) {
    console.error("Error:", error);
    return;
  }

  if (data) {
    console.log(
      "Overrides in DB:",
      JSON.stringify(JSON.parse(data.value), null, 2),
    );
  } else {
    console.log("No overrides found in database.");
  }
}

run();
