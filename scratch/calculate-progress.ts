import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function run() {
  const { data: reports } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .in("department_id", ["IT", "CTY"])
    .eq("year", 2026);

  if (!reports) return;

  const selectedPeriod = "Q1_Q2";
  const getQuarterRange = (p: string) => {
    if (p === "Q1_Q2") return { start: 1, end: 2 };
    return { start: 1, end: 4 };
  };

  const { start, end } = getQuarterRange(selectedPeriod);

  const dbTasks: any[] = [];
  reports.forEach((r) => {
    if (
      r.department_id === "IT" &&
      r.quarter >= start &&
      r.quarter <= end &&
      r.tasks
    ) {
      dbTasks.push(...r.tasks);
    }
  });

  const mappedTasks = dbTasks.map((t) => {
    const match = t.title.match(/^(\d+\.\d+)/);
    const code = match ? match[1] : "";
    let taskKpiId = t.kpiId || t.kpi_id || "";
    if (!taskKpiId) {
      const desc = (t.description || t.deliverable || "").toLowerCase();
      const title = (t.title || "").toLowerCase();
      if (
        desc.includes("[kpi 6") ||
        title.includes("n8n") ||
        title.includes("automation")
      ) {
        taskKpiId = "it-kpi-6";
      } else if (
        desc.includes("[kpi 5") ||
        title.includes("machine learning") ||
        title.includes("ml")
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
      } else if (code) {
        if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
        else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
        else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
        else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
        else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
      }
    }
    return { ...t, kpiId: taskKpiId };
  });

  console.log("=== Task Progress and KPI Mappings for IT ===");
  const kpiIds = [
    "it-kpi-1",
    "it-kpi-2",
    "it-kpi-3",
    "it-kpi-4",
    "it-kpi-5",
    "it-kpi-6",
  ];
  kpiIds.forEach((kpiId) => {
    const tasks = mappedTasks.filter((t) => t.kpiId === kpiId);
    console.log(`KPI: ${kpiId}`);
    tasks.forEach((t) => {
      console.log(`  - [Progress: ${t.progress}%] ${t.title}`);
    });
    if (tasks.length > 0) {
      const sum = tasks.reduce((acc, t) => acc + t.progress, 0);
      console.log(`  => Average Progress: ${sum / tasks.length}%`);
    } else {
      console.log(`  => No tasks found`);
    }
  });
}

run();
