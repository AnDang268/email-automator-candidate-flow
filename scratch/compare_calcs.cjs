const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

const FALLBACK_KPI_DEFINITIONS = {
  CTY: [
    {
      id: "cty-kpi-1",
      perspective: "Tài chính",
      stt: 1,
      objective: "Doanh thu thuần",
      name: "Tổng doanh thu thuần",
      unit: "Tỷ đồng",
      weight: 0.4,
      direction: "higher_better",
    },
    {
      id: "cty-kpi-2",
      perspective: "Tài chính",
      stt: 2,
      objective: "Tăng doanh thu sp mới",
      name: "Doanh thu các sản phẩm mới (thời gian thương mại hóa <12 tháng)",
      unit: "Tỷ đồng",
      weight: 0.05,
      direction: "higher_better",
    },
    {
      id: "cty-kpi-3",
      perspective: "Khách hàng",
      stt: 3,
      objective:
        "Đạt được quyền phân phối chính thức cho các nhãn hàng quốc tế",
      name: "Đạt được quyền phân phối chính thức cho Michelin và NTN",
      unit: "Số nhãn hàng",
      weight: 0.05,
      direction: "higher_better",
    },
    {
      id: "cty-kpi-4",
      perspective: "Khách hàng",
      stt: 4,
      objective: "Phát triển thị kênh công nghiệp",
      name: "Số lượng KH mới nhóm nhà máy gia công chế tạo máy",
      unit: "Số KH",
      weight: 0.05,
      direction: "higher_better",
    },
    {
      id: "cty-kpi-5",
      perspective: "Quy trình nội bộ",
      stt: 5,
      objective: "Cải tiến hệ thống CRM",
      name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành",
      unit: "%",
      weight: 0.05,
      direction: "higher_better",
      contributions: [{ deptId: "IT", kpiId: "it-kpi-2", share: 0.5 }],
    },
    {
      id: "cty-kpi-6",
      perspective: "Quy trình nội bộ",
      stt: 6,
      objective: "Tăng tỷ lệ tự động hóa quy trình",
      name: "30% quy trình nội bộ được tự động hóa",
      unit: "%",
      weight: 0.1,
      direction: "higher_better",
      contributions: [{ deptId: "IT", kpiId: "it-kpi-6", share: 0.5 }],
    },
    {
      id: "cty-kpi-7",
      perspective: "Học hỏi & Phát triển",
      stt: 7,
      objective: "Nâng cao năng lực lãnh đạo của nhóm Leaders",
      name: "Số lượng Leaders xây dựng IDP và tham gia chương trình đào tạo Leadership",
      unit: "Số lượng",
      weight: 0.1,
      direction: "higher_better",
    },
    {
      id: "cty-kpi-8",
      perspective: "Học hỏi & Phát triển",
      stt: 8,
      objective: "Nâng cao năng lực triển khai dự án",
      name: "Số lượng các DA được triển khai thành công",
      unit: "Số lượng",
      weight: 0.1,
      direction: "higher_better",
      contributions: [
        { deptId: "IT", kpiId: "it-kpi-2", share: 0.2 },
        { deptId: "IT", kpiId: "it-kpi-3", share: 0.2 },
        { deptId: "IT", kpiId: "it-kpi-4", share: 0.2 },
      ],
    },
    {
      id: "cty-kpi-9",
      perspective: "Học hỏi & Phát triển",
      stt: 9,
      objective:
        "Đáp ứng đủ nguồn nhân lực cho mục tiêu phát triển của công ty",
      name: "Tỷ lệ đáp ứng nhân sự theo yêu cầu",
      unit: "%",
      weight: 0.1,
      direction: "higher_better",
    },
  ],
};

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

  const selectedPeriod = "H1";
  const { start, end } = { start: 1, end: 2 };

  // ==========================================
  // 1. SIMULATE BscInteractiveDashboard CALC
  // ==========================================
  console.log("--- BscInteractiveDashboard Calculation (BSC & KPI Tab) ---");

  function bscGetStrategicKpiProgress(kpiId, dept) {
    if (dept === "CTY") {
      const ctyDefs = FALLBACK_KPI_DEFINITIONS.CTY;
      const kpiDef = ctyDefs.find((k) => k.id === kpiId);
      if (kpiDef && kpiDef.contributions && kpiDef.contributions.length > 0) {
        let total = 0;
        kpiDef.contributions.forEach((contrib) => {
          total +=
            bscGetStrategicKpiProgress(contrib.kpiId, contrib.deptId) *
            contrib.share;
        });
        return total;
      }
      return 0;
    }

    let dbTasks = [];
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

    const relatedTasks = dbTasks.filter((t) => {
      let taskKpiId = t.kpiId || t.kpi_id || "";
      if (!taskKpiId && dept === "IT") {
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

    if (relatedTasks.length > 0) {
      const sum = relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      return sum / relatedTasks.length;
    }
    return 0;
  }

  let bscTotal = 0;
  FALLBACK_KPI_DEFINITIONS.CTY.forEach((kpi) => {
    let pct = null;
    if (kpi.contributions && kpi.contributions.length > 0) {
      let total = 0;
      kpi.contributions.forEach((contrib) => {
        total +=
          bscGetStrategicKpiProgress(contrib.kpiId, contrib.deptId) *
          contrib.share;
      });
      pct = total;
    } else {
      pct = null;
    }

    const score = pct !== null ? pct * kpi.weight : 0;
    if (pct !== null) {
      bscTotal += score;
    }
    console.log(
      `  KPI ${kpi.id}: pct=${pct ? pct.toFixed(2) : "null"}%, weight=${kpi.weight}, score=${score.toFixed(4)}%`,
    );
  });
  console.log(`BSC Tab Total Score: ${bscTotal.toFixed(4)}%\n`);

  // ==========================================
  // 2. SIMULATE QuarterlyDashboard CALC
  // ==========================================
  console.log("--- QuarterlyDashboard Calculation (Overview Tab) ---");

  function qdResolveKpiProgressFromDb(kpiId, dept) {
    if (kpiId === "it-kpi-1" && dept === "IT") {
      // Simple fallback
      return 50;
    }

    const deptReports = reports.filter((r) => r.department_id === dept) || [];
    const activeDeptReports = deptReports.filter(
      (r) => r.quarter >= start && r.quarter <= end,
    );

    const dbTasks = [];
    activeDeptReports.forEach((r) => {
      if (r.tasks && r.tasks.length > 0) {
        dbTasks.push(...r.tasks);
      }
    });

    const relatedTasks = dbTasks.filter((t) => {
      let taskKpiId = t.kpiId || t.kpi_id;
      if (!taskKpiId && dept === "IT") {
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

    if (relatedTasks.length > 0) {
      const sum = relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      return Math.round(sum / relatedTasks.length);
    }
    return 0;
  }

  let qdTotal = 0;
  FALLBACK_KPI_DEFINITIONS.CTY.forEach((kpi) => {
    let progress = null;
    if (kpi.contributions && kpi.contributions.length > 0) {
      let total = 0;
      kpi.contributions.forEach((contrib) => {
        total +=
          qdResolveKpiProgressFromDb(contrib.kpiId, contrib.deptId) *
          contrib.share;
      });
      progress = total;
    } else if (kpi.id === "cty-kpi-5") {
      progress = qdResolveKpiProgressFromDb("it-kpi-2", "IT") * 0.5;
    } else if (kpi.id === "cty-kpi-6") {
      progress = qdResolveKpiProgressFromDb("it-kpi-6", "IT") * 0.5;
    } else if (kpi.id === "cty-kpi-8") {
      const it2 = qdResolveKpiProgressFromDb("it-kpi-2", "IT");
      const it3 = qdResolveKpiProgressFromDb("it-kpi-3", "IT");
      const it4 = qdResolveKpiProgressFromDb("it-kpi-4", "IT");
      progress = ((it2 + it3 + it4) / 3) * 0.6;
    } else {
      progress = null;
    }

    const score = progress !== null ? progress * kpi.weight : 0;
    if (progress !== null) {
      qdTotal += score;
    }
    console.log(
      `  KPI ${kpi.id}: progress=${progress ? progress.toFixed(2) : "null"}%, weight=${kpi.weight}, score=${score.toFixed(4)}%`,
    );
  });
  console.log(`Overview Tab Total Score: ${qdTotal.toFixed(4)}%`);
}

run();
