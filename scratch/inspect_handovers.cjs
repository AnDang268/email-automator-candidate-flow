const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspectCreator() {
  const { data: creator, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", "a782ebaf-630e-4ca8-a772-0ff6fcde648d")
    .maybeSingle();

  if (error) {
    console.error("Error fetching creator:", error);
    process.exit(1);
  }

  console.log("--- Creator Profile ---");
  console.log(JSON.stringify(creator, null, 2));
}

inspectCreator();
