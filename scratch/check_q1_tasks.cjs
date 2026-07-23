const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: tasks, error } = await supabase
    .from("bod_quarterly_tasks")
    .select("*")
    .eq("report_id", "23ddb54c-f215-4bb2-bb7f-b73d70a106cb");

  if (error) {
    console.error("Error:", error);
    return;
  }

  console.log(
    "Tasks in Q1:",
    tasks.map((t) => ({ id: t.id, title: t.title, progress: t.progress })),
  );
}

run();
