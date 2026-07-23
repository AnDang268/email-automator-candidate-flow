const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  // Query all kpi_results or reports for CTY
  const { data: reports, error } = await supabase
    .from("reports")
    .select("*")
    .eq("year", 2026);

  if (error) {
    console.error("Error fetching reports:", error);
    return;
  }

  console.log("Found reports count:", reports.length);
  const ctyReports = reports.filter(
    (r) =>
      r.department === "CTY" ||
      r.kpi_code?.startsWith("cty-") ||
      r.kpi_id?.startsWith("cty-"),
  );
  console.log("CTY reports:", ctyReports);

  const { data: bscConfigs } = await supabase.from("app_config").select("*");

  console.log(
    "Config keys in DB:",
    bscConfigs.map((c) => c.key),
  );
}

run();
