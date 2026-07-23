const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select("*")
    .eq("year", 2026);

  if (error) {
    console.error("Error fetching reports:", error);
    return;
  }

  console.log("Total quarterly reports:", reports.length);
  const ctyReports = reports.filter(
    (r) =>
      r.department === "CTY" ||
      r.kpi_code?.startsWith("cty-") ||
      r.kpi_id?.startsWith("cty-"),
  );
  console.log("CTY reports in database:", ctyReports);
}

run();
