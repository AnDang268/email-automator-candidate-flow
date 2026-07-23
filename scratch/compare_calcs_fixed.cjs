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

  const start = 1,
    end = 2; // H1

  function getCorrectProgress(kpiId, dept) {
    if (dept === "CTY") {
      const ctyDefs = FALLBACK_KPI_DEFINITIONS.CTY;
      const kpiDef = ctyDefs.find((k) => k.id === kpiId);
      if (kpiDef && kpiDef.contributions && kpiDef.contributions.length > 0) {
        let total = 0;
        kpiDef.contributions.forEach((contrib) => {
          total +=
            getCorrectProgress(contrib.kpiId, contrib.deptId) * contrib.share;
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
        } else {
          const match = t.title.match(/^(\d+\.\d+)/);
          const code = match ? match[1] : "";
          if (code) {
            if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
            else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
            else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
            else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
            else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
          }
        }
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
    if (kpi.id === "cty-kpi-5") {
      pct = getCorrectProgress("it-kpi-2", "IT") * 0.5;
    } else if (kpi.id === "cty-kpi-6") {
      pct = getCorrectProgress("it-kpi-6", "IT") * 0.5;
    } else if (kpi.id === "cty-kpi-8") {
      const it2 = getCorrectProgress("it-kpi-2", "IT");
      const it3 = getCorrectProgress("it-kpi-3", "IT");
      const it4 = getCorrectProgress("it-kpi-4", "IT");
      pct = ((it2 + it3 + it4) / 3) * 0.6;
    } else {
      pct = null;
    }

    const score = pct !== null ? pct * kpi.weight : 0;
    if (pct !== null) {
      bscTotal += score;
    }
    console.log(
      `KPI: ${kpi.id} | Objective: ${kpi.objective} | pct = ${pct !== null ? pct.toFixed(2) : "null"}% | weight = ${kpi.weight} | score = ${score.toFixed(4)}%`,
    );
  });

  console.log(`\nCorrect Company BSC Total Score: ${bscTotal.toFixed(4)}%`);
}

run();
