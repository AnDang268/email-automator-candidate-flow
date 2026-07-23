const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("department_id", "CTY");

  if (error) {
    console.error("Error:", error);
    return;
  }

  console.log("Found CTY reports count:", reports.length);
  reports.forEach((r) => {
    console.log(
      `Quarter: ${r.quarter}, Tasks count: ${r.tasks ? r.tasks.length : 0}`,
    );
    if (r.tasks && r.tasks.length > 0) {
      r.tasks.forEach((t) => {
        console.log(`  Task: ${t.title}, Progress: ${t.progress}%`);
      });
    }
  });
}

run();
