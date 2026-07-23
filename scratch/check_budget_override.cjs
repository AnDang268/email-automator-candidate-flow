const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: record, error } = await supabase
    .from("app_config")
    .select("*")
    .eq("key", "bsc.budget.override")
    .maybeSingle();

  if (error) {
    console.error("Error:", error);
    return;
  }

  console.log("bsc.budget.override record:", record);
}

run();
