const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data } = await supabase
    .from("app_config")
    .select("key, value")
    .eq("key", "bsc.kpis.definitions");

  if (data && data.length > 0) {
    const definitions = JSON.parse(data[0].value);
    console.log("Departments in definitions:", Object.keys(definitions));
    Object.keys(definitions).forEach((dept) => {
      console.log(`- Dept: ${dept}, KPIs count: ${definitions[dept]?.length}`);
    });
  }
}

run();
