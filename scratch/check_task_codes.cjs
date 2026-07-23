const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "";
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select("*, tasks:bod_quarterly_tasks(*)")
    .eq("department_id", "IT")
    .eq("year", 2026);

  if (error) {
    console.error(error);
    return;
  }

  const allTasks = [];
  reports.forEach((r) => {
    if (r.tasks) {
      r.tasks.forEach((t) => {
        allTasks.push({
          id: t.id,
          quarter: r.quarter,
          title: t.title,
          description: t.description || t.deliverable || "",
          kpi_id: t.kpi_id,
        });
      });
    }
  });

  console.log(`Found ${allTasks.length} tasks in DB:`);
  allTasks.forEach((t, i) => {
    console.log(
      `${i + 1}. [Q${t.quarter}] Title: "${t.title}" | KPI_ID in DB: "${t.kpi_id}"`,
    );
  });
}

run();
