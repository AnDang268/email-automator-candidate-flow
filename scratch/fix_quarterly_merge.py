import os

dash_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(dash_path, "r", encoding="utf-8") as f:
    content = f.read()

target_effect = """  useEffect(() => {
    const qNum = parseInt(selectedPeriod.replace("Q", ""));
    const activeReport = reports?.find(r => r.quarter === qNum);
    const dbTasks = activeReport?.tasks || [];
    if (dbTasks.length > 0) {
      setLocalTasks(dbTasks);
    } else {
      setLocalTasks(MOCK_TASKS.IT[selectedPeriod] || []);
    }
  }, [reports, selectedPeriod]);"""

replacement_effect = """  useEffect(() => {
    const qNum = parseInt(selectedPeriod.replace("Q", ""));
    const activeReport = reports?.find(r => r.quarter === qNum);
    const dbTasks = activeReport?.tasks || [];
    const fallbackTasks = MOCK_TASKS.IT[selectedPeriod] || [];

    // Map database tasks cleanly with KPI link matching
    const mappedDbTasks = dbTasks.map((t: any) => {
      const match = t.title.match(/^(\\d+\\.\\d+)/);
      const code = match ? match[1] : "";
      
      let kpiId = "";
      if (code.startsWith("1.")) kpiId = "it-kpi-4";
      else if (code.startsWith("2.")) kpiId = "it-kpi-3";
      else if (code.startsWith("3.")) kpiId = "it-kpi-2";
      else if (code.startsWith("4.")) kpiId = "it-kpi-6";
      else if (code.startsWith("5.")) kpiId = "it-kpi-5";
      else if (t.kpiId) kpiId = t.kpiId;

      return {
        id: t.id,
        kpiId,
        code: code || t.code || "",
        title: t.title,
        deliverable: t.description || t.deliverable || "",
        owner: t.owner || "IT & Vendor",
        progress: t.progress || 0,
        report_id: t.report_id || ""
      };
    });

    // Merge fallback tasks to ensure full dashboard representation for KPIs without DB tasks
    const mergedTasks = [...mappedDbTasks];
    fallbackTasks.forEach((ft: any) => {
      const kpiHasDbTasks = mappedDbTasks.some(dt => dt.kpiId === ft.kpiId);
      if (!kpiHasDbTasks) {
        mergedTasks.push(ft);
      }
    });

    setLocalTasks(mergedTasks);
  }, [reports, selectedPeriod]);"""

if target_effect not in content:
    target_effect = target_effect.replace("\\\\", "\\")
    replacement_effect = replacement_effect.replace("\\\\", "\\")

content = content.replace(target_effect, replacement_effect)

with open(dash_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated QuarterlyDashboard.tsx database-to-mock task merging successfully!")
