const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://kpbmlvswkcrpyobnplqq.supabase.co";
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseKey) {
  console.error("Missing supabase anon key!");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data, error } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.action_plan.notes")
    .maybeSingle();

  if (error) {
    console.error("Error fetching action plan notes:", error);
    return;
  }

  console.log("SUCCESSFULLY FETCHED VALUE:");
  console.log(JSON.stringify(data?.value, null, 2));
}

main();
