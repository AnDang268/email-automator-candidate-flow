const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    "",
);

async function main() {
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .order("year", { ascending: false })
    .order("quarter", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  console.log("Reports list:");
  reports.forEach((r) => {
    console.log(
      `id=${r.id}, year=${r.year}, quarter=${r.quarter}, dept=${r.department_id}, tasksCount=${r.tasks?.length || 0}`,
    );
  });
}

main();
