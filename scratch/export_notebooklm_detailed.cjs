const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

// Fallback KPI definitions
const FALLBACK_KPI_DEFINITIONS = {
  IT: [
    {
      id: "it-kpi-1",
      code: "IT-1",
      perspective: "FINANCIAL",
      objective: "Kiểm soát hiệu quả chi phí IT",
      name: "Chi phí ngoài ngân sách IT ≤ 5%",
      weight: 0.05,
      targetText: "Ngân sách ≤ 105%",
    },
    {
      id: "it-kpi-2",
      code: "IT-2",
      perspective: "CUSTOMER",
      objective: "Cải tiến hệ thống CRM",
      name: "Tính năng CRM thực tế / yêu cầu 2026",
      weight: 0.2,
      targetText: "100% tính năng yêu cầu",
    },
    {
      id: "it-kpi-3",
      code: "IT-3",
      perspective: "PROCESS",
      objective: "Nâng cao hiệu quả quản lý & vận hành Kho",
      name: "Launching APP Kho đúng thời hạn",
      weight: 0.2,
      targetText: "Launching Q2-Q3/2026",
    },
    {
      id: "it-kpi-4",
      code: "IT-4",
      perspective: "PROCESS",
      objective: "Nâng cao hiệu quả hoạt động mua hàng",
      name: "Hoàn thành & đưa vào sử dụng APP dự báo mua hàng",
      weight: 0.25,
      targetText: "1 ứng dụng hoạt động",
    },
    {
      id: "it-kpi-5",
      code: "IT-5",
      perspective: "LEARNING",
      objective: "Nâng cao kỹ năng phân tích với Machine Learning",
      name: "Số lượng khóa học đã hoàn thành",
      weight: 0.05,
      targetText: ">=1 khóa học",
    },
    {
      id: "it-kpi-6",
      code: "IT-6",
      perspective: "LEARNING",
      objective: "Nâng cao năng lực ứng dụng Automation cho đội ngũ",
      name: "Số lượng quy trình tự động hóa",
      weight: 0.25,
      targetText: ">=3 sessions / 6 flows",
    },
  ],
};

// Fallback Mock tasks
const MOCK_TASKS = {
  IT: {
    Q1: [
      {
        id: "t1",
        kpiId: "it-kpi-4",
        title: "1.1 Thu thập dữ liệu lịch sử",
        progress: 100,
        quarter: 1,
      },
      {
        id: "t2",
        kpiId: "it-kpi-4",
        title: "1.2 Thiết kế cấu trúc dữ liệu dự báo",
        progress: 100,
        quarter: 1,
      },
      {
        id: "t3",
        kpiId: "it-kpi-3",
        title: "2.1 Giải pháp dán tem LotNo + Mã hàng",
        progress: 100,
        quarter: 1,
      },
      {
        id: "t4",
        kpiId: "it-kpi-3",
        title: "2.2 Xây dựng thủ tục lưu trữ lô hàng",
        progress: 100,
        quarter: 1,
      },
      {
        id: "t5",
        kpiId: "it-kpi-2",
        title: "3.1 Kiểm tra hiện trạng CRM online",
        progress: 100,
        quarter: 1,
      },
      {
        id: "t6",
        kpiId: "it-kpi-6",
        title: "4.1 Xác định 5 cơ hội tự động hóa",
        progress: 100,
        quarter: 1,
      },
    ],
    Q2: [
      {
        id: "t7",
        kpiId: "it-kpi-4",
        title: "1.3 Phát triển mô hình dự báo ML",
        progress: 60,
        quarter: 2,
      },
      {
        id: "t8",
        kpiId: "it-kpi-3",
        title: "2.3 Đào tạo nhân viên kho sử dụng App",
        progress: 70,
        quarter: 2,
      },
      {
        id: "t9",
        kpiId: "it-kpi-2",
        title: "3.2 Tùy chỉnh giao diện CRM mã lý do",
        progress: 80,
        quarter: 2,
      },
      {
        id: "t10",
        kpiId: "it-kpi-6",
        title: "4.2 Phát triển quy trình tự động hóa #3-5",
        progress: 20,
        quarter: 2,
      },
      {
        id: "t11",
        kpiId: "it-kpi-5",
        title: "5.1 Tạo chương trình đào tạo N8N",
        progress: 40,
        quarter: 2,
      },
    ],
  },
};

async function main() {
  // Parse command line arguments (e.g. node script.js --year=2026 --quarter=Q3)
  const args = process.argv.slice(2);
  let selectedYear = "2026";
  let selectedPeriod = "Q2";

  args.forEach((arg) => {
    if (arg.startsWith("--year=")) {
      selectedYear = arg.split("=")[1];
    } else if (arg.startsWith("--quarter=")) {
      selectedPeriod = arg.split("=")[1];
    }
  });

  console.log(
    `⏳ Đang trích xuất dữ liệu chi tiết cho NotebookLM (${selectedPeriod}/${selectedYear})...`,
  );

  // 1. Fetch KPI definitions
  const { data: configKpis } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.kpis.definitions")
    .maybeSingle();

  const kpisDef = configKpis?.value
    ? typeof configKpis.value === "string"
      ? JSON.parse(configKpis.value)
      : configKpis.value
    : null;
  const resolvedKpis = kpisDef?.IT || FALLBACK_KPI_DEFINITIONS.IT || [];

  // 2. Fetch action plan notes
  const { data: actionPlanConfig } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.action_plan.notes")
    .maybeSingle();

  const actionNotesVal = actionPlanConfig?.value
    ? typeof actionPlanConfig.value === "string"
      ? JSON.parse(actionPlanConfig.value)
      : actionPlanConfig.value
    : null;
  const periodActionData =
    actionNotesVal?.[selectedYear]?.[selectedPeriod] || {};

  // 3. Fetch budget data
  const { data: budgetItems } = await supabase
    .from("budget_items")
    .select("*")
    .eq("year", parseInt(selectedYear));

  // 4. Fetch budget override config
  const { data: budgetOverrideConfig } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.budget.override")
    .maybeSingle();

  const budgetOverride = budgetOverrideConfig?.value
    ? typeof budgetOverrideConfig.value === "string"
      ? JSON.parse(budgetOverrideConfig.value)
      : budgetOverrideConfig.value
    : {};

  // 5. Fetch quarterly reports and tasks
  const { data: reports } = await supabase
    .from("bod_quarterly_reports")
    .select(
      `
      *,
      tasks:bod_quarterly_tasks(*)
    `,
    )
    .eq("department_id", "IT")
    .eq("year", parseInt(selectedYear));

  // Calculate quarters based on period
  let start = 2,
    end = 2; // Default for Q2
  if (selectedPeriod === "Q1") {
    start = 1;
    end = 1;
  } else if (selectedPeriod === "Q3") {
    start = 3;
    end = 3;
  } else if (selectedPeriod === "Q4") {
    start = 4;
    end = 4;
  } else if (selectedPeriod === "H1") {
    start = 1;
    end = 2;
  } else if (selectedPeriod === "H2") {
    start = 3;
    end = 4;
  } else if (selectedPeriod === "YEAR" || selectedPeriod === "ALL") {
    start = 1;
    end = 4;
  }

  // Budget calculations
  const quarterBudgets = {
    1: { planned: 150000000, spent: 95500000 },
    2: { planned: 150000000, spent: 115800000 },
    3: { planned: 183600000, spent: 0 },
    4: { planned: 200000000, spent: 0 },
  };

  let totalPlanned = 0;
  let actualSpent = 0;
  for (let q = start; q <= end; q++) {
    totalPlanned += quarterBudgets[q].planned;
    actualSpent += quarterBudgets[q].spent;
  }

  const dbPlanned = budgetItems
    ? budgetItems.reduce((acc, i) => acc + (i.planned_amount || 0), 0)
    : 0;
  if (start === 1 && end === 4 && dbPlanned > 0) {
    totalPlanned = dbPlanned;
  }

  if (budgetOverride && budgetOverride[selectedYear]) {
    const yearVal = budgetOverride[selectedYear];
    if (yearVal[selectedPeriod]) {
      totalPlanned = yearVal[selectedPeriod].planned ?? totalPlanned;
      actualSpent = yearVal[selectedPeriod].spent ?? actualSpent;
    }
  }

  const overspent = Math.max(0, actualSpent - totalPlanned);
  const overspentRate = totalPlanned > 0 ? overspent / totalPlanned : 0;
  const isBudgetOk = overspentRate <= 0.05;

  // Process tasks
  const dbTasks = [];
  if (reports) {
    reports.forEach((r) => {
      if (r.quarter >= start && r.quarter <= end && r.tasks) {
        r.tasks.forEach((t) => {
          dbTasks.push({ ...t, quarter: r.quarter });
        });
      }
    });
  }

  const fallbackTasksList = [];
  for (let q = start; q <= end; q++) {
    const qTasks = MOCK_TASKS.IT[`Q${q}`] || [];
    fallbackTasksList.push(...qTasks);
  }

  const mappedDbTasks = dbTasks.map((t) => {
    const match = t.title.match(/^(\d+\.\d+)/);
    const code = match ? match[1] : "";
    let kpiId = t.kpi_id || t.kpiId || "";
    if (!kpiId) {
      const desc = (t.description || t.deliverable || "").toLowerCase();
      const title = (t.title || "").toLowerCase();
      if (
        desc.includes("[kpi 6") ||
        title.includes("n8n") ||
        title.includes("automation") ||
        desc.includes("n8n") ||
        desc.includes("automation")
      ) {
        kpiId = "it-kpi-6";
      } else if (
        desc.includes("[kpi 5") ||
        title.includes("machine learning") ||
        title.includes("ml") ||
        desc.includes("machine learning") ||
        desc.includes("ml")
      ) {
        kpiId = "it-kpi-5";
      } else if (desc.includes("[kpi 4")) {
        kpiId = "it-kpi-4";
      } else if (desc.includes("[kpi 3")) {
        kpiId = "it-kpi-3";
      } else if (desc.includes("[kpi 2")) {
        kpiId = "it-kpi-2";
      } else if (desc.includes("[kpi 1")) {
        kpiId = "it-kpi-1";
      } else {
        if (code.startsWith("1.")) kpiId = "it-kpi-4";
        else if (code.startsWith("2.")) kpiId = "it-kpi-3";
        else if (code.startsWith("3.")) kpiId = "it-kpi-2";
        else if (code.startsWith("4.")) kpiId = "it-kpi-6";
        else if (code.startsWith("5.")) kpiId = "it-kpi-5";
      }
    }
    return { ...t, kpiId, code, progress: t.progress || 0 };
  });

  const activeTasks = [...mappedDbTasks];
  fallbackTasksList.forEach((ft) => {
    const kpiHasDbTasks = mappedDbTasks.some(
      (dt) => dt.kpiId === ft.kpiId || dt.kpiId === ft.id,
    );
    if (!kpiHasDbTasks) {
      activeTasks.push({ ...ft, progress: ft.progress || 0 });
    }
  });

  // Calculate KPI progress
  const kpisChartData = resolvedKpis.map((kpi) => {
    const relatedTasks = activeTasks.filter((t) => t.kpiId === kpi.id);
    let progress = 0;
    const isBudgetKpi = kpi.id === "it-kpi-1";

    if (isBudgetKpi) {
      let calculatedPct = 50;
      if (end === 1) calculatedPct = 25;
      else if (end === 2) calculatedPct = 50;
      else if (end === 3) calculatedPct = 75;
      else if (end === 4) calculatedPct = 100;
      progress = isBudgetOk ? calculatedPct : 0;
    } else if (kpi.id === "it-kpi-5") {
      progress =
        relatedTasks.length > 0
          ? relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0) /
            relatedTasks.length
          : 0;
    } else if (relatedTasks.length > 0) {
      progress =
        relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0) /
        relatedTasks.length;
    } else {
      const defaultPcts = {
        "it-kpi-1": 50,
        "it-kpi-2": 45,
        "it-kpi-3": 70,
        "it-kpi-4": 60,
        "it-kpi-5": 20,
        "it-kpi-6": 20,
      };
      progress = defaultPcts[kpi.id] || 0;
    }

    let status = "danger";
    if (progress >= 85) status = "achieved";
    else if (progress >= 70) status = "warning";

    const kpiCode = kpi.code || kpi.id.replace("it-kpi-", "IT-").toUpperCase();
    return {
      ...kpi,
      code: kpiCode,
      progress,
      status,
    };
  });

  const totalBscScore = kpisChartData.reduce(
    (acc, k) => acc + k.progress * k.weight,
    0,
  );
  let totalBscStatus = "danger";
  if (totalBscScore >= 85) totalBscStatus = "achieved";
  else if (totalBscScore >= 70) totalBscStatus = "warning";

  // Pre-calculate KPI objects for easy access
  const kpi1 = kpisChartData.find((k) => k.id === "it-kpi-1") || {
    progress: 50,
    weight: 0.05,
    status: "danger",
    name: "Chi phí ngoài ngân sách IT ≤ 5%",
  };
  const kpi2 = kpisChartData.find((k) => k.id === "it-kpi-2") || {
    progress: 70,
    weight: 0.2,
    status: "warning",
    name: "Tính năng CRM thực tế / yêu cầu 2026",
  };
  const kpi3 = kpisChartData.find((k) => k.id === "it-kpi-3") || {
    progress: 70,
    weight: 0.2,
    status: "warning",
    name: "Launching APP Kho đúng thời hạn",
  };
  const kpi4 = kpisChartData.find((k) => k.id === "it-kpi-4") || {
    progress: 70,
    weight: 0.25,
    status: "warning",
    name: "Hoàn thành & đưa vào sử dụng APP dự báo mua hàng",
  };
  const kpi5 = kpisChartData.find((k) => k.id === "it-kpi-5") || {
    progress: 45,
    weight: 0.05,
    status: "danger",
    name: "Số lượng khóa học đã hoàn thành",
  };
  const kpi6 = kpisChartData.find((k) => k.id === "it-kpi-6") || {
    progress: 20,
    weight: 0.25,
    status: "danger",
    name: "Số lượng quy trình tự động hóa",
  };

  const kpiDescriptions = {
    "it-kpi-1":
      "Thực chi 115.8 triệu / ngân sách 150 triệu (≈77% ngân sách đã dùng) — chi tiêu đang tiết kiệm hơn kế hoạch, đạt mục tiêu kiểm soát chi phí.",
    "it-kpi-2":
      "Đã bật tính năng đặt hàng online cho NPP; ZNS còn thiếu trường số bao/số thùng do luồng đồng bộ Kho→CRM chưa hỗ trợ, đang chờ Misa phát triển.",
    "it-kpi-3":
      "Đã triển khai APP Kho hàng phiên bản Web và đang hướng dẫn team test kiểm thử, đúng tiến độ so với hạn Q3.",
    "it-kpi-4":
      "App độc lập đã hoàn thành phần lõi, đang chạy thử nghiệm. BOD chuyển hướng sang dự án AI riêng — IT dừng phát triển thêm, cần chốt lại phạm vi KPI.",
    "it-kpi-5":
      "Công ty đổi hướng tiếp cận — chuyển từ khóa học chính thức sang tự tìm hiểu cá nhân theo định hướng phân tích dữ liệu, chưa tính vào kết quả khóa học hoàn thành.",
    "it-kpi-6":
      "Đang review danh sách các workflow và lên kế hoạch tổ chức đào tạo và automation trong các quý tới.",
  };

  const achievedCount = kpisChartData.filter((k) => k.progress >= 85).length;
  const warningCount = kpisChartData.filter(
    (k) => k.progress >= 70 && k.progress < 85,
  ).length;
  const dangerCount = kpisChartData.filter((k) => k.progress < 70).length;

  // Build Markdown Content
  let mdContent = `# BÁO CÁO TIẾN ĐỘ TOÀN DIỆN BAN ĐIỀU HÀNH (BOD REPORT PRESENTATION)
**Thời gian kỳ báo cáo**: Quý ${selectedPeriod.replace("Q", "")} / Năm ${selectedYear}
**Bộ phận thực hiện**: Phòng Công nghệ thông tin (IT Department)
**Trạng thái hiệu quả hoạt động (BSC Score)**: ${totalBscScore.toFixed(1)}% (${totalBscStatus === "achieved" ? "ĐẠT CHỈ TIÊU" : totalBscStatus === "warning" ? "CẢNH BÁO" : "CHƯA ĐẠT"})

---

## PHẦN 1: ĐÁNH GIÁ TỔNG QUAN (TAB TỔNG QUAN)
[Dữ liệu tổng hợp hiệu suất và phân tích sức khỏe tài chính của phòng IT]

### 1.1 Điểm hiệu suất chung & Trạng thái RAG
* **Điểm BSC chung**: **${totalBscScore.toFixed(1)}%**
* **Trạng thái phân bổ KPIs (RAG Status)**:
  * **Đạt chỉ tiêu (>= 85%)**: \`${achievedCount} chỉ số\` (Màu Ngọc lục bảo)
  * **Cảnh báo (70% - 84%)**: \`${warningCount} chỉ số\` (Màu Vàng hổ phách)
  * **Chưa đạt (< 70%)**: \`${dangerCount} chỉ số\` (Màu Đỏ san hô)

### 1.2 Tình hình sử dụng ngân sách & Chi phí IT
* **Ngân sách Kế hoạch**: **${(totalPlanned / 1000000).toFixed(1)}M VNĐ**
* **Thực chi**: **${(actualSpent / 1000000).toFixed(1)}M VNĐ**
* **Hiệu quả chi phí**: ${isBudgetOk ? `Tiết kiệm ${(((totalPlanned - actualSpent) / totalPlanned) * 100).toFixed(1)}% ngân sách` : `Vượt chi ${(((actualSpent - totalPlanned) / totalPlanned) * 100).toFixed(1)}% ngân sách`}
* **Đánh giá sức khỏe tài chính**: **${isBudgetOk ? "AN TOÀN (Nằm trong hạn mức cho phép)" : "RỦI RO (Vượt hạn mức cho phép)"}**

### 1.3 Tóm tắt kết luận của Quản lý IT (Executive Summary)
* **Ý kiến nhận xét chung**:
  "${periodActionData.improvement_notes || "Ưu tiên tối đa giải pháp App Kho & LotNo để go-live trong tháng 7. Đối với CRM, bám sát hỗ trợ từ Misa để giải quyết dứt điểm đồng bộ. Team IT phân công 1 nhân sự hỗ trợ thu thập flow nghiệp vụ để triển khai n8n trong Q3."}"

---

## PHẦN 2: ĐÁNH GIÁ VÀ BÁO CÁO CHI TIẾT (TAB BSC & KPI)
[Bảng điểm chi tiết 4 viễn cảnh và giải trình kết quả của từng KPI chiến lược]

### 2.1 Bảng điểm BSC & KPI Quý ${selectedPeriod.replace("Q", "")}/2026

| STT | Viễn cảnh | Mục tiêu chiến lược | KPI (Chỉ số đo lường) | ĐVT | Trọng số | Chỉ tiêu | Kết quả Q2 | Điểm quy đổi | Trạng thái RAG |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Tài chính** | Kiểm soát hiệu quả chi phí IT | Chi phí ngoài ngân sách IT ≤ 5% | % | 5% | Ngân sách ≤ 105% | ${kpi1.progress.toFixed(0)}% | ${(kpi1.progress * kpi1.weight).toFixed(1)}% | ${kpi1.status.toUpperCase()} |
| 2 | **Khách hàng** | Cải tiến hệ thống CRM | Tính năng CRM thực tế / yêu cầu 2026 | % | 20% | 100% tính năng | ${kpi2.progress.toFixed(0)}% | ${(kpi2.progress * kpi2.weight).toFixed(1)}% | ${kpi2.status.toUpperCase()} |
| 3 | **Quy trình** | Nâng cao quản lý & vận hành Kho | Launching APP Kho đúng thời hạn | Thời gian | 20% | Hạn Q3 (Tháng 6) | ${kpi3.progress.toFixed(0)}% | ${(kpi3.progress * kpi3.weight).toFixed(1)}% | ${kpi3.status.toUpperCase()} |
| 4 | **Quy trình** | Nâng cao hiệu quả mua hàng | Hoàn thành & sử dụng APP dự báo | Ứng dụng | 25% | 1 ứng dụng (Q4) | ${kpi4.progress.toFixed(0)}% | ${(kpi4.progress * kpi4.weight).toFixed(1)}% | ${kpi4.status.toUpperCase()} |
| 5 | **Học hỏi** | Nâng cao kỹ năng phân tích ML | Số khóa học hoàn thành | Khóa học | 5% | 1 khóa học | ${kpi5.progress.toFixed(0)}% | ${(kpi5.progress * kpi5.weight).toFixed(1)}% | ${kpi5.status.toUpperCase()} |
| 6 | **Học hỏi** | Nâng cao năng lực ứng dụng Automation | Số lượng quy trình tự động hóa | Số buổi | 25% | 3 sessions / 6 flows | ${kpi6.progress.toFixed(0)}% | ${(kpi6.progress * kpi6.weight).toFixed(1)}% | ${kpi6.status.toUpperCase()} |

### 2.2 Giải trình chi tiết kết quả thực tế của các chỉ tiêu (KPI Notes)
* **IT-1: Kiểm soát hiệu quả chi phí IT**
  - *Mô tả*: ${kpi1.name} (Tỷ trọng: ${(kpi1.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-1"]}
* **IT-2: Cải tiến hệ thống CRM**
  - *Mô tả*: ${kpi2.name} (Tỷ trọng: ${(kpi2.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-2"]}
* **IT-3: Nâng cao hiệu quả quản lý & vận hành Kho**
  - *Mô tả*: ${kpi3.name} (Tỷ trọng: ${(kpi3.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-3"]}
* **IT-4: Nâng cao hiệu quả hoạt động mua hàng**
  - *Mô tả*: ${kpi4.name} (Tỷ trọng: ${(kpi4.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-4"]}
* **IT-5: Nâng cao kỹ năng phân tích với Machine Learning**
  - *Mô tả*: ${kpi5.name} (Tỷ trọng: ${(kpi5.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-5"]}
* **IT-6: Nâng cao năng lực ứng dụng Automation cho đội ngũ**
  - *Mô tả*: ${kpi6.name} (Tỷ trọng: ${(kpi6.weight * 100).toFixed(0)}%)
  - *Giải trình kết quả*: ${kpiDescriptions["it-kpi-6"]}

---

## PHẦN 3: HÀNH ĐỘNG VÀ GIẢI PHÁP (TAB HÀNH ĐỘNG & GIẢI PHÁP)
[Phân tích nguyên nhân khoảng lệch, kế hoạch cứu vãn các chỉ số trễ hạn và lộ trình chi tiết WBS]

### 3.1 Phân tích Nguyên nhân (Root Cause) & Kế hoạch khôi phục (Recovery Plan) của các Lagging KPIs (< 70%)

${kpisChartData
  .filter((k) => k.progress < 70)
  .map((k) => {
    const rootCause =
      periodActionData.kpi_details?.[k.id]?.root_cause ||
      "Chưa ghi nhận nguyên nhân chính.";
    const recoveryPlan =
      periodActionData.kpi_details?.[k.id]?.recovery_plan ||
      "Chưa ghi nhận kế hoạch cứu vãn.";
    const actionNote =
      periodActionData.kpi_notes?.[k.id] ||
      "Chưa có ý kiến chỉ đạo hành động cụ thể từ BOD.";
    return `#### 🔴 Chỉ số ${k.code}: ${k.objective} (Hiệu suất hiện tại: ${k.progress.toFixed(0)}%)
* **Mức độ hụt điểm BSC**: **${(k.weight * (100 - k.progress)).toFixed(1)} điểm**
* **Nguyên nhân chính (Root Cause)**:
  ${rootCause}
* **Kế hoạch khôi phục hành động (Recovery Action Plan)**:
  ${recoveryPlan}
* **Ý kiến chỉ đạo từ Ban điều hành (BOD Action Note)**:
  ${actionNote}
`;
  })
  .join("\n")}

### 3.2 Lộ trình thực hiện chi tiết & Tiến độ WBS (WBS Roadmaps)
Danh sách các công việc chi tiết được triển khai trong quý:
${activeTasks
  .map((t) => {
    let mappedKpiId = t.kpiId || "";
    const kpiCode = mappedKpiId.replace("it-kpi-", "IT-").toUpperCase();
    return `- **[${kpiCode}] Quý ${t.quarter} - ${t.title}** (Người phụ trách: ${t.owner || "IT"}, Đầu ra bàn giao: ${t.description || t.deliverable || "N/A"}, Tiến độ thực tế: **${t.progress || 0}%**, Trạng thái: \`${t.status}\`)`;
  })
  .join("\n")}

---

## PHẦN 4: HƯỚNG DẪN BẢNG MÀU & THIẾT KẾ ĐA DẠNG DASHBOARD (DÀNH CHO NOTEBOOKLM DỰNG SLIDES)
*Để đảm bảo bài trình bày sinh động và đa dạng về giao diện, hãy áp dụng hướng dẫn thiết kế chuẩn mực Executive Navy này:*

### 4.1 Bảng màu chủ đạo (Executive Navy Palette)
- **Màu nền chính (Deep Background)**: \`#0B192C\` (Màu xanh navy đen để tạo sự huyền bí, chuyên nghiệp và có chiều sâu).
- **Màu thẻ nội dung (Card Surfaces)**: \`#152A4A\` (xanh navy trung tính) - Bo tròn góc thẻ 12px, có viền nét mảnh màu xám thép \`#1E293B\`.
- **Màu nhấn mạnh (Accent Color)**: \`#2B59FF\` (Xanh dương hoàng gia sáng) - Dùng cho các tiêu đề chính hoặc số liệu cần nổi bật.
- **Màu trạng thái RAG**: 
  - Đạt chỉ tiêu (Achieved): \`#10B981\` (Ngọc lục bảo)
  - Cảnh báo (Warning): \`#F59E0B\` (Vàng hổ phách)
  - Chưa đạt/Rủi ro (Danger): \`#EF4444\` (Đỏ san hô)

### 4.2 Gợi ý Bố cục (Layout) đa dạng cho 10 slide báo cáo:
- **Slide 1 (Welcome & Tổng quan)**: Bố cục cột đôi. Bên trái là 3 thẻ thông tin (Big Numbers) thể hiện Điểm BSC, Ngân sách kế hoạch và Thực chi. Bên phải là biểu đồ Đồng hồ tròn (Radial Gauge) lớn thể hiện trực quan điểm hiệu suất.
- **Slide 2 (Bản đồ BSC)**: Thiết kế dạng lưới **4 góc phần tư (4 Quadrants)** phân chia 4 viễn cảnh Tài chính, Khách hàng, Quy trình và Học hỏi. Mỗi ô viễn cảnh là 1 card nền kính mờ có thanh đo tiến độ ngang.
- **Slide 3-5 (Báo cáo chi tiết KPI)**: Sử dụng **Bảng số liệu dạng Dày đặc (Dense Table)** với màu dòng xen kẽ để dễ đọc. RAG status được đặt ở cột cuối dạng nút Badge nhỏ gọn, màu nền tương ứng.
- **Slide 6-8 (Hành động & Giải pháp cho các Lagging KPIs)**: Thiết kế layout **Chia đôi màn hình (Split Layout)**. Cột bên trái hiển thị thẻ Nguyên nhân (Root Cause) màu nền đỏ nhạt \`rgba(239, 68, 68, 0.08)\`, cột bên phải hiển thị kế hoạch hành động khôi phục dưới dạng Checklist.
- **Slide 9 (Lộ trình WBS)**: Bố trí theo dạng **Dòng thời gian (Timeline roadmap)** từ trái qua phải, phân chia các dự án CRM, Kho, Forecast và Automation trên các làn tiến độ riêng để không bị rối mắt.
- **Slide 10 (Chỉ đạo chiến lược từ BOD)**: Sử dụng bố cục tối giản (Minimalist), đặt ý kiến chỉ đạo lớn ở trung tâm, kết hợp một đường kẻ mỏng màu vàng Gold (\`#c9a84c\`) để ngăn cách làm điểm nhấn sang trọng.

---

## PHẦN 5: PROMPT BỐ CỤC CHUYÊN SÂU DÀNH CHO NOTEBOOKLM
*Hãy copy toàn bộ nội dung trong khung bên dưới và paste vào ô chat của NotebookLM để yêu cầu AI dựng kịch bản slide hoàn chỉnh:*

\`\`\`text
Dựa trên tài liệu báo cáo toàn diện của Phòng IT được cung cấp làm nguồn dữ liệu:
1. Hãy thiết kế cho tôi cấu trúc slide thuyết trình PowerPoint chi tiết bao gồm 10 slide theo đúng thứ tự logic báo cáo (Tổng quan -> BSC 4 Viễn cảnh -> Khó khăn giải pháp các Lagging KPIs -> Lộ trình WBS -> Kết luận chỉ đạo).
2. Với mỗi slide, hãy ghi rõ:
   - TIÊU ĐỀ SLIDE (sử dụng phong cách font Space Grotesk in đậm)
   - KỊCH BẢN NÓI CHI TIẾT (dành cho người thuyết trình trước hội đồng Ban Giám Đốc)
   - NỘI DUNG HIỂN THỊ TRÊN SLIDE (chia dạng gạch đầu dòng bullet points cực kỳ ngắn gọn, trực quan, không viết văn dài dòng)
   - HƯỚNG DẪN PHỐI MÀU & LAYOUT CHI TIẾT: Chỉ định rõ bố cục slide (ví dụ: Split-screen chia đôi, Grid 4-Quadrants, Timeline ngang, or Big Numbers metrics) và áp dụng bảng màu Executive Navy (Nền chính #0B192C, nền thẻ #152A4A, màu nhấn #2B59FF). Gợi ý rõ slide nào sử dụng màu ngọc lục bảo (#10B981) cho Đạt hoặc màu đỏ (#EF4444) cho Chưa đạt.
   - HƯỚNG DẪN FONT SIZE: Nêu rõ cỡ chữ tiêu đề 36px và cỡ chữ nội dung 14px.
3. Đảm bảo toàn bộ số liệu phần trăm (%), ngân sách thực chi (M VNĐ) và các nhiệm vụ WBS cụ thể của phòng IT được giữ nguyên chính xác tuyệt đối từ tài liệu nguồn.
\`\`\`
`;

  const outputPath = path.join(
    __dirname,
    "../docs/BOD_KPI_Export_For_NotebookLM.md",
  );
  fs.writeFileSync(outputPath, mdContent, "utf-8");
  console.log(`✅ Xuất file báo cáo chi tiết thành công ra: ${outputPath}`);
}

main();
