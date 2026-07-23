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
  const activeKpis = rawActiveKpis;

  // Let's inspect the activeKpis structure
  console.log("Active KPIs details:");
  activeKpis.forEach((k) => {
    console.log(
      `- ID: ${k.id}, Perspective: ${k.perspective}, Objective: ${k.objective}, Name: ${k.name}`,
    );
  });
}

run();
