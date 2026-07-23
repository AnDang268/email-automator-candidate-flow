const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  // Query all reports for year 2026 for IT department
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("year", 2026)
    .eq("department_id", "IT");

  if (error) {
    console.error("Error:", error);
    return;
  }

  console.log("IT reports count in DB:", reports.length);
  reports.forEach((r) => {
    console.log(
      `- Report ID: ${r.id}, Quarter: ${r.quarter}, Title: ${r.report_title}`,
    );
    console.log(`  Tasks count: ${r.tasks?.length}`);
    r.tasks?.forEach((t) => {
      console.log(
        `    * Task ID: ${t.id}, Code: ${t.task_code || t.code}, Title: ${t.title}, Progress: ${t.progress}%`,
      );
    });
  });
}

run();
