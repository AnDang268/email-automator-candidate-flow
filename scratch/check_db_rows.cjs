const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  try {
    const { data: reports, error: rErr } = await supabase
      .from("bod_quarterly_reports")
      .select("*");
    const { data: tasks, error: tErr } = await supabase
      .from("bod_quarterly_tasks")
      .select("*");
    console.log("Reports in DB:", reports ? reports.length : 0, rErr || "");
    console.log("Tasks in DB:", tasks ? tasks.length : 0, tErr || "");
    if (tasks && tasks.length > 0) {
      console.log("First 3 tasks:", tasks.slice(0, 3));
    }
  } catch (e) {
    console.error("Catch error:", e);
  }
}

check();
