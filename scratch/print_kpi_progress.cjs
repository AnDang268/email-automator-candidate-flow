const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "";
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  // 1. Fetch config definitions
  const { data: configRecord } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.kpis.definitions")
    .maybeSingle();

  const definitions = configRecord ? JSON.parse(configRecord.value).IT : [];

  // 2. Fetch reports for IT in 2026
  const { data: reports } = await supabase
    .from("bod_quarterly_reports")
    .select("*, tasks:bod_quarterly_tasks(*)")
    .eq("department_id", "IT")
    .eq("year", 2026);

  console.log(
    "Found reports:",
    reports.map((r) => ({ quarter: r.quarter, tasksCount: r.tasks?.length })),
  );

  // 3. Collect H1 tasks (Q1 + Q2)
  const dbTasks = [];
  reports.forEach((r) => {
    if ((r.quarter === 1 || r.quarter === 2) && r.tasks) {
      dbTasks.push(...r.tasks);
    }
  });

  console.log("Total H1 tasks count:", dbTasks.length);

  // 4. Map them like in QuarterlyDashboard.tsx
  const kpiChartData = definitions.map((kpi) => {
    const relatedTasks = dbTasks.filter((t) => {
      let taskKpiId = t.kpi_id || t.kpiId;
      if (!taskKpiId) {
        const desc = (t.description || t.deliverable || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (
          desc.includes("[kpi 6") ||
          title.includes("n8n") ||
          title.includes("automation") ||
          desc.includes("n8n") ||
          desc.includes("automation")
        ) {
          taskKpiId = "it-kpi-6";
        } else if (
          desc.includes("[kpi 5") ||
          title.includes("machine learning") ||
          title.includes("ml") ||
          desc.includes("machine learning") ||
          desc.includes("ml")
        ) {
          taskKpiId = "it-kpi-5";
        } else if (desc.includes("[kpi 4")) {
          taskKpiId = "it-kpi-4";
        } else if (desc.includes("[kpi 3")) {
          taskKpiId = "it-kpi-3";
        } else if (desc.includes("[kpi 2")) {
          taskKpiId = "it-kpi-2";
        } else if (desc.includes("[kpi 1")) {
          taskKpiId = "it-kpi-1";
        } else {
          const match = t.title.match(/^(\d+\.\d+)/);
          const code = match ? match[1] : "";
          if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
          else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
          else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
          else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
          else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
        }
      }
      return taskKpiId === kpi.id;
    });

    let progress = 0;
    if (kpi.id === "it-kpi-1") {
      // Mock / fallback logic for it-kpi-1
      progress = 50;
    } else if (relatedTasks.length > 0) {
      progress =
        relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0) /
        relatedTasks.length;
    }

    let status = "missed";
    if (progress >= 85) status = "achieved";
    else if (progress >= 70) status = "warning";

    return {
      id: kpi.id,
      name: kpi.objective,
      progress: parseFloat(progress.toFixed(1)),
      weight: kpi.weight,
      status,
    };
  });

  console.log("Computed KPI Chart Data for H1:");
  console.log(kpiChartData);

  const achieved = kpiChartData.filter((k) => k.progress >= 85).length;
  const warning = kpiChartData.filter(
    (k) => k.progress >= 70 && k.progress < 85,
  ).length;
  const missed = kpiChartData.filter((k) => k.progress < 70).length;

  console.log("Counts in script:");
  console.log(`Đạt (>= 85): ${achieved}`);
  console.log(`Cảnh báo (70-85): ${warning}`);
  console.log(`Chưa đạt (< 70): ${missed}`);
}

run();
