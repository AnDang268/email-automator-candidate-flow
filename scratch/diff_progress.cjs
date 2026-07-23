const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: reports, error } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("year", 2026);

  if (error) {
    console.error("Error:", error);
    return;
  }

  const start = 1,
    end = 2; // H1
  const targetKpis = ["it-kpi-2", "it-kpi-3", "it-kpi-4", "it-kpi-6"];

  console.log("--- TASK LIST IN DATABASE FOR IT (H1) ---");
  let dbTasks = [];
  reports.forEach((r) => {
    if (
      r.department_id === "IT" &&
      r.quarter >= start &&
      r.quarter <= end &&
      r.tasks
    ) {
      r.tasks.forEach((t) => {
        dbTasks.push(t);
        console.log(
          `Quarter: Q${r.quarter}, Task: ${t.title}, Progress: ${t.progress}%, kpi_id: ${t.kpi_id || t.kpiId || "null"}`,
        );
      });
    }
  });

  console.log("\n--- RESOLVING PROGRESS ---");

  targetKpis.forEach((kpiId) => {
    // 1. QuarterlyDashboard logic
    const qdTasks = dbTasks.filter((t) => {
      let taskKpiId = t.kpiId || t.kpi_id;
      if (!taskKpiId) {
        const desc = (t.description || t.deliverable || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (
          desc.includes("[kpi 6") ||
          title.includes("n8n") ||
          title.includes("automation")
        )
          return "it-kpi-6";
        if (
          desc.includes("[kpi 5") ||
          title.includes("machine learning") ||
          title.includes("ml")
        )
          return "it-kpi-5";
        if (desc.includes("[kpi 4")) return "it-kpi-4";
        if (desc.includes("[kpi 3")) return "it-kpi-3";
        if (desc.includes("[kpi 2")) return "it-kpi-2";
        if (desc.includes("[kpi 1")) return "it-kpi-1";
      }
      return taskKpiId === kpiId;
    });

    let qdProgress = 0;
    if (qdTasks.length > 0) {
      const sum = qdTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      qdProgress = Math.round(sum / qdTasks.length);
    }

    // 2. BscInteractiveDashboard logic
    const bscTasks = dbTasks.filter((t) => {
      let taskKpiId = t.kpiId || t.kpi_id || "";
      if (!taskKpiId) {
        const desc = (t.description || t.deliverable || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (
          desc.includes("[kpi 6") ||
          title.includes("n8n") ||
          title.includes("automation")
        )
          return "it-kpi-6";
        if (
          desc.includes("[kpi 5") ||
          title.includes("machine learning") ||
          title.includes("ml")
        )
          return "it-kpi-5";
        if (desc.includes("[kpi 4")) return "it-kpi-4";
        if (desc.includes("[kpi 3")) return "it-kpi-3";
        if (desc.includes("[kpi 2")) return "it-kpi-2";
        if (desc.includes("[kpi 1")) return "it-kpi-1";
      }
      return taskKpiId === kpiId;
    });

    let bscProgress = 0;
    if (bscTasks.length > 0) {
      const sum = bscTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      bscProgress = sum / bscTasks.length;
    }

    console.log(`KPI: ${kpiId}`);
    console.log(
      `  QuarterlyDashboard (qdTasks count: ${qdTasks.length}) -> progress = ${qdProgress}%`,
    );
    console.log(
      `  BscInteractiveDashboard (bscTasks count: ${bscTasks.length}) -> progress = ${bscProgress.toFixed(2)}%`,
    );
  });
}

run();
