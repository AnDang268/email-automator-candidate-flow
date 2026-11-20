import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function testCalc() {
  const selectedYear = "2026";
  const selectedPeriod = "H1";
  const selectedDept = "CTY";

  const { data: configRecord } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", [
      "bsc.kpis.definitions",
      "bsc.strategic.mappings",
      "bsc.kpi_progress.override",
    ]);

  const definitions = JSON.parse(
    configRecord?.find((r) => r.key === "bsc.kpis.definitions")?.value || "{}",
  );
  const mappings = JSON.parse(
    configRecord?.find((r) => r.key === "bsc.strategic.mappings")?.value ||
      "{}",
  );
  const progressOverrides = JSON.parse(
    configRecord?.find((r) => r.key === "bsc.kpi_progress.override")?.value ||
      "{}",
  );

  const { data: reports } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      department:departments(name),
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .in("department_id", ["IT", "CTY"])
    .eq("year", parseInt(selectedYear));

  const getQuarterRange = (p: string) => {
    if (p === "H1" || p === "Q1_Q2") return { start: 1, end: 2 };
    return { start: 1, end: 4 };
  };

  const getStrategicKpiProgress = (
    kpiId: string,
    dept: "IT" | "CTY",
  ): number => {
    const overrides = progressOverrides;
    if (
      overrides &&
      overrides[selectedYear] &&
      overrides[selectedYear][selectedPeriod]
    ) {
      const val = overrides[selectedYear][selectedPeriod][kpiId];
      if (val !== undefined && val !== null) {
        return val;
      }
    }

    if (dept === "CTY") {
      if (kpiId === "cty-kpi-2") {
        return getStrategicKpiProgress("it-kpi-1", "IT");
      } else if (kpiId === "cty-kpi-5") {
        return getStrategicKpiProgress("it-kpi-2", "IT");
      } else if (kpiId === "cty-kpi-7") {
        return getStrategicKpiProgress("it-kpi-3", "IT") * 0.5;
      } else if (kpiId === "cty-kpi-8") {
        return getStrategicKpiProgress("it-kpi-2", "IT") * 0.5;
      } else if (kpiId === "cty-kpi-9") {
        return getStrategicKpiProgress("it-kpi-6", "IT") * 0.5;
      } else if (kpiId === "cty-kpi-11") {
        return (
          ((getStrategicKpiProgress("it-kpi-2", "IT") +
            getStrategicKpiProgress("it-kpi-3", "IT") +
            getStrategicKpiProgress("it-kpi-4", "IT")) /
            3) *
          0.6
        );
      }
    }

    if (kpiId === "it-kpi-1" && dept === "IT") {
      const overrides = progressOverrides;
      if (
        overrides &&
        overrides[selectedYear] &&
        overrides[selectedYear][selectedPeriod]
      ) {
        const val = overrides[selectedYear][selectedPeriod][kpiId];
        if (val !== undefined && val !== null) {
          return val;
        }
      }
      const { end } = getQuarterRange(selectedPeriod);
      let calculatedPct = 50; // Q2 default
      if (end === 1) calculatedPct = 25;
      else if (end === 2) calculatedPct = 50;
      else if (end === 3) calculatedPct = 75;
      else if (end === 4) calculatedPct = 100;
      return calculatedPct;
    }

    const dbTasks: any[] = [];
    const { start, end } = getQuarterRange(selectedPeriod);
    if (reports && reports.length > 0) {
      reports.forEach((r) => {
        if (
          r.department_id === dept &&
          r.quarter >= start &&
          r.quarter <= end &&
          r.tasks
        ) {
          dbTasks.push(...r.tasks);
        }
      });
    }

    const mappedTasks = dbTasks.map((t) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      let taskKpiId = t.kpiId || t.kpi_id || "";
      if (!taskKpiId) {
        if (dept === "IT") {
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
          } else if (code) {
            if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
            else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
            else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
            else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
            else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
          }
        }
      }
      return { ...t, kpiId: taskKpiId };
    });

    const kpiTasks = mappedTasks.filter((t) => t.kpiId === kpiId);
    if (kpiTasks.length > 0) {
      const allPlanned = kpiTasks.every((t) => (t.progress || 0) === 0);
      if (allPlanned) return 0;
      const sum = kpiTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      return sum / kpiTasks.length;
    }

    const defaultPcts: Record<string, number> = {
      "it-kpi-1": 50,
      "it-kpi-2": 88,
      "it-kpi-3": 88,
      "it-kpi-4": 100,
      "it-kpi-5": 100,
      "it-kpi-6": 100,
      "cty-kpi-1": 92,
      "cty-kpi-2": 100,
      "cty-kpi-3": 80,
      "cty-kpi-4": 100,
      "cty-kpi-5": 70,
      "cty-kpi-6": 50,
      "cty-kpi-7": 98,
      "cty-kpi-8": 100,
      "cty-kpi-9": 100,
      "cty-kpi-10": 60,
      "cty-kpi-11": 80,
      "cty-kpi-12": 90,
    };
    return defaultPcts[kpiId] || 0;
  };

  const getConnectionLabel = (ctyId: string, deptKpiId: string) => {
    const deptMapping = mappings[deptKpiId];
    if (deptMapping?.contributions?.[ctyId]?.rate) {
      return deptMapping.contributions[ctyId].rate;
    }
    const ctyMapping = mappings[ctyId];
    if (ctyMapping?.contributions?.[deptKpiId]?.rate) {
      return ctyMapping.contributions[deptKpiId].rate;
    }
    if (deptKpiId === "it-kpi-1" && ctyId === "cty-kpi-2") return "Gián tiếp";
    if (deptKpiId === "it-kpi-2") {
      if (ctyId === "cty-kpi-8") return "50%";
      if (ctyId === "cty-kpi-5") return "Hỗ trợ";
      if (ctyId === "cty-kpi-11") return "20%";
    }
    if (deptKpiId === "it-kpi-3") {
      if (ctyId === "cty-kpi-7") return "50%";
      if (ctyId === "cty-kpi-11") return "20%";
    }
    if (deptKpiId === "it-kpi-4" && ctyId === "cty-kpi-11") return "20%";
    if (deptKpiId === "it-kpi-5" && ctyId === "cty-kpi-11") return "Hỗ trợ";
    if (deptKpiId === "it-kpi-6" && ctyId === "cty-kpi-9") return "50%";
    return "Liên kết";
  };

  const getCompanyKpiReceivedProgress = (ctyKpiId: string) => {
    const mapDeptKpis = definitions.IT || [];
    const getProgress = (id: string) => getStrategicKpiProgress(id, "IT");
    const contributions: string[] = [];

    mapDeptKpis.forEach((kpi: any) => {
      const kpiId = kpi.id;
      const hasLinkDirect = mappings[ctyKpiId]?.impacts?.includes(kpiId);
      const hasLinkSymmetric = mappings[kpiId]?.impacts?.includes(ctyKpiId);

      if (hasLinkDirect || hasLinkSymmetric) {
        const kpiCode = kpiId.toUpperCase().replace(`it-kpi-`, `IT-`);
        const pct = Math.round(getProgress(kpiId));
        const rate = getConnectionLabel(ctyKpiId, kpiId);

        if (rate === "100%") {
          contributions.push(`Từ ${kpiCode}: Hoàn thành ${pct}%`);
        } else if (rate === "20%") {
          const projectContribution = pct * 0.2;
          contributions.push(
            `Từ ${kpiCode}: Đóng góp ${projectContribution.toFixed(1)}%`,
          );
        } else if (rate === "Gián tiếp") {
          contributions.push(`Từ ${kpiCode}: ${pct}% đóng góp`);
        } else if (rate === "Hỗ trợ") {
          contributions.push(`Từ ${kpiCode}: ${pct}% hỗ trợ`);
        } else {
          contributions.push(`Từ ${kpiCode}: ${pct}% đạt`);
        }
      }
    });

    if (contributions.length === 0) return null;

    if (ctyKpiId === "cty-kpi-11") {
      let sum = 0;
      mapDeptKpis.forEach((kpi: any) => {
        const kpiId = kpi.id;
        const rate = getConnectionLabel(ctyKpiId, kpiId);
        if (rate === "20%") {
          sum += getProgress(kpiId) * 0.2;
        }
      });
      return `Tổng đóng góp từ IT: ${sum.toFixed(2)}% / 60%`;
    }

    return contributions.join(" & ");
  };

  console.log("=== Strategic KPI Progress (H1) ===");
  console.log("it-kpi-1:", getStrategicKpiProgress("it-kpi-1", "IT"));
  console.log("it-kpi-2:", getStrategicKpiProgress("it-kpi-2", "IT"));
  console.log("it-kpi-3:", getStrategicKpiProgress("it-kpi-3", "IT"));
  console.log("it-kpi-4:", getStrategicKpiProgress("it-kpi-4", "IT"));
  console.log("it-kpi-5:", getStrategicKpiProgress("it-kpi-5", "IT"));
  console.log("it-kpi-6:", getStrategicKpiProgress("it-kpi-6", "IT"));

  const ctyKpiIds = [
    "cty-kpi-2",
    "cty-kpi-5",
    "cty-kpi-7",
    "cty-kpi-8",
    "cty-kpi-9",
    "cty-kpi-11",
  ];
  console.log("\n=== CTY KPI calculations ===");
  ctyKpiIds.forEach((id) => {
    console.log(`${id} progress:`, getStrategicKpiProgress(id, "CTY"));
    console.log(`${id} label:`, getCompanyKpiReceivedProgress(id));
  });
}

testCalc();
