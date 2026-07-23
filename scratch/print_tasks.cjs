const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function main() {
  const { data: tasks, error } = await supabase
    .from("bod_quarterly_tasks")
    .select("*")
    .eq("report_id", "770490e0-acb4-40b1-a17e-d7b265c0b08b");

  if (error) {
    console.error(error);
    return;
  }

  console.log("Tasks for IT Q2 Report:");
  tasks.forEach((t) => {
    console.log(
      `id=${t.id}, title="${t.title}", progress=${t.progress}, kpi_id=${t.kpi_id}`,
    );
  });
}

main();
