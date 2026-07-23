const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "",
);

async function main() {
  const { data: reports, error: rError } = await supabase
    .from("bod_quarterly_reports")
    .select("*, tasks:bod_quarterly_tasks(*)")
    .eq("year", 2026)
    .eq("quarter", 2);

  if (rError) {
    console.error("Error fetching reports:", rError);
    return;
  }

  console.log("=== REPORTS ===");
  reports.forEach((r) => {
    console.log(
      `Dept: ${r.department_id}, Status: ${r.status}, Summary: ${r.summary}`,
    );
    console.log(`Challenges: ${r.challenges}`);
    console.log(`Solutions: ${r.solutions}`);
    console.log("Tasks count:", r.tasks?.length);
    if (r.tasks) {
      r.tasks.forEach((t) => {
        console.log(
          `  - Title: "${t.title}", Progress: ${t.progress}%, Status: ${t.status}, KPI: ${t.kpi_id}`,
        );
      });
    }
    console.log("");
  });
}

main();
