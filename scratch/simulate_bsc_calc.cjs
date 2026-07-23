const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: appConfig } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", ["bsc.kpis.definitions", "bsc.kpi_progress.override"]);

  const definitions = JSON.parse(
    appConfig.find((i) => i.key === "bsc.kpis.definitions").value,
  );
  const overrides = JSON.parse(
    appConfig.find((i) => i.key === "bsc.kpi_progress.override").value,
  );

  const selectedDept = "IT";
  const selectedYear = "2026";
  const selectedPeriod = "Q1_Q2";

  const rawActiveKpis = definitions[selectedDept];
  const activeKpis = rawActiveKpis; // since selectedDept !== "CTY"

  console.log("activeKpis count:", activeKpis.length);

  // Fetch reports
  let query = supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("year", parseInt(selectedYear));

  if (selectedDept !== "CTY") {
    query = query.in("department_id", [selectedDept, "CTY"]);
  }

  const { data: reports } = await query;
  console.log("Total reports fetched:", reports.length);

  const deptReports = reports.filter(
    (r) => r.department_id === selectedDept && r.quarter === selectedPeriod,
  );
  console.log("deptReports count for Q1_Q2:", deptReports.length);

  // Let's check if there are reports for other quarters
  const quarters = Array.from(new Set(reports.map((r) => r.quarter)));
  console.log("Available quarters in DB:", quarters);
}

run();
