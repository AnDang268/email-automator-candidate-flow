const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const newValue = {
    2026: {
      H1: { planned: 683605598, spent: 210429533 },
      Q1_Q2: { planned: 683605598, spent: 210429533 },
    },
  };

  const { error } = await supabase.from("app_config").upsert(
    {
      key: "bsc.budget.override",
      value: JSON.stringify(newValue),
    },
    { onConflict: "key" },
  );

  if (error) {
    console.error("Error updating override:", error);
    return;
  }

  console.log(
    "Successfully updated bsc.budget.override database record to 210.4M and 683.6M",
  );
}

run();
