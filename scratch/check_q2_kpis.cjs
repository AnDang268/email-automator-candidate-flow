const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function main() {
  const { data: reports } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("quarter", 2)
    .eq("department_id", "IT");

  const activeReport = reports?.[0];
  const dbTasks = activeReport?.tasks || [];

  console.log("Tasks in database for Q2:");
  dbTasks.forEach((t) => {
    console.log(`- title: "${t.title}", progress: ${t.progress}`);
  });
}

main();
