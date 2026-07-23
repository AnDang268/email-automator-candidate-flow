const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)\s*$/);
  if (match) {
    env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, "");
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

const KPI_WEIGHTS = {
  "it-kpi-1": 0.05,
  "it-kpi-2": 0.2,
  "it-kpi-3": 0.2,
  "it-kpi-4": 0.2,
  "it-kpi-5": 0.2,
  "it-kpi-6": 0.15,
};

async function testCalc() {
  // 1. Fetch budget config
  const budgetRes = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.budget.override`,
    { headers },
  );
  const budgetData = await budgetRes.json();
  let budgetOverride = {};
  if (budgetData && budgetData[0]) {
    budgetOverride =
      typeof budgetData[0].value === "string"
        ? JSON.parse(budgetData[0].value)
        : budgetData[0].value;
  }

  // 2. Fetch reports and tasks
  const url = `${supabaseUrl}/rest/v1/bod_quarterly_reports?select=*,tasks:bod_quarterly_tasks(*)&department_id=eq.IT&year=eq.2026`;
  const response = await fetch(url, { headers });
  const reports = await response.json();

  console.log("Found reports:", reports.length);

  for (let q = 1; q <= 4; q++) {
    const report = reports.find((r) => r.quarter === q);
    if (!report) {
      console.log(`Q${q}/26: No report in DB`);
      continue;
    }

    const tasks = report.tasks || [];

    // Map tasks to KPI
    const kpiTasksMap = {
      "it-kpi-1": [],
      "it-kpi-2": [],
      "it-kpi-3": [],
      "it-kpi-4": [],
      "it-kpi-5": [],
      "it-kpi-6": [],
    };

    tasks.forEach((t) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      let kpiId = "";
      if (code.startsWith("1.")) kpiId = "it-kpi-4";
      else if (code.startsWith("2.")) kpiId = "it-kpi-3";
      else if (code.startsWith("3.")) kpiId = "it-kpi-2";
      else if (code.startsWith("4.")) kpiId = "it-kpi-6";
      else if (code.startsWith("5.")) kpiId = "it-kpi-5";
      else if (t.kpiId) kpiId = t.kpiId;

      if (kpiId && kpiTasksMap[kpiId]) {
        kpiTasksMap[kpiId].push(t);
      }
    });

    let totalScore = 0;
    console.log(`\n--- Q${q}/2026 BSC Calculation Details ---`);

    Object.keys(KPI_WEIGHTS).forEach((kpiId) => {
      const weight = KPI_WEIGHTS[kpiId];
      let pct = 0;

      if (kpiId === "it-kpi-1") {
        // Budget KPI
        const bo = budgetOverride["2026"];
        const planned = bo ? bo.planned : 683600000;
        const spent = bo ? bo.spent : 210400000;
        const overspent = Math.max(0, spent - planned);
        const overspentRate = overspent / (planned || 1);
        pct = overspentRate <= 0.05 ? 100 : 0;
        // In Q1/Q2 this KPI is achieved. In Q3/Q4, since they are future, if no override, we can set to 0 or 100 based on progress
        if (q > 2 && !bo) {
          pct = 0; // future default
        }
      } else {
        const kpiTasks = kpiTasksMap[kpiId];
        if (kpiTasks.length > 0) {
          const sum = kpiTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
          pct = sum / kpiTasks.length;
        } else {
          // If no tasks in DB, use fallback mock progress for completed quarters
          if (q === 1)
            pct = 100; // Q1 completed
          else if (q === 2)
            pct = 100; // Q2 completed
          else pct = 0; // Q3/Q4 default
        }
      }

      const score = pct * weight;
      totalScore += score;
      console.log(
        `KPI ${kpiId}: progress=${pct.toFixed(1)}%, weight=${weight}, weightedScore=${score.toFixed(2)}%`,
      );
    });

    console.log(`Total BSC Score for Q${q}/26: ${totalScore.toFixed(2)}%`);
  }
}

testCalc().catch(console.error);
