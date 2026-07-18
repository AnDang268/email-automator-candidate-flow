import os

# 1. Update BODReport.tsx
bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    bod = f.read()

# Add scroll to top useEffect
old_use_effect_anchor = "  const { open: sidebarExpanded } = useSidebar();"
new_use_effect_anchor = """  const { open: sidebarExpanded } = useSidebar();

  // Reset scroll of sidebar-content-area when tab changes or mounts
  useEffect(() => {
    const scrollContainer = document.querySelector(".sidebar-content-area");
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }, [activeTab]);"""

bod = bod.replace(old_use_effect_anchor, new_use_effect_anchor)

# Add Presentation to lucide-react imports
bod = bod.replace(
    "  Download\n} from \"lucide-react\";",
    "  Download,\n  Presentation\n} from \"lucide-react\";"
)

# Replace triggers state
old_triggers = "  const [exportTrigger, setExportTrigger] = useState(0);"
new_triggers = """  const [exportPdfTrigger, setExportPdfTrigger] = useState(0);
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);"""

bod = bod.replace(old_triggers, new_triggers)

# Replace PDF and PPTX buttons
old_export_button = """                  {/* Export Button */}
                  <button
                    type="button"
                    onClick={() => setExportTrigger(prev => prev + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Xuất báo cáo
                  </button>"""

new_export_button = """                  {/* Export PDF Button */}
                  <button
                    type="button"
                    onClick={() => setExportPdfTrigger(prev => prev + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                  >
                    <FileText className="h-4 w-4 text-rose-500" />
                    Xuất PDF
                  </button>

                  {/* Export PPTX Button */}
                  <button
                    type="button"
                    onClick={() => setExportPptxTrigger(prev => prev + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                  >
                    <Presentation className="h-4 w-4 text-orange-500" />
                    Xuất PPTX
                  </button>"""

bod = bod.replace(old_export_button, new_export_button)

# Replace children props
old_child_props = """              <QuarterlyDashboard 
                searchQuery={searchQuery}
                presentationMode={presentationMode}
                setPresentationMode={setPresentationMode}
                exportTrigger={exportTrigger}
              />"""

new_child_props = """              <QuarterlyDashboard 
                searchQuery={searchQuery}
                presentationMode={presentationMode}
                setPresentationMode={setPresentationMode}
                exportPdfTrigger={exportPdfTrigger}
                exportPptxTrigger={exportPptxTrigger}
              />"""

bod = bod.replace(old_child_props, new_child_props)

old_child_props_2 = """            <BscInteractiveDashboard 
              searchQuery={searchQuery}
              presentationMode={presentationMode}
              setPresentationMode={setPresentationMode}
              exportTrigger={exportTrigger}
            />"""

new_child_props_2 = """            <BscInteractiveDashboard 
              searchQuery={searchQuery}
              presentationMode={presentationMode}
              setPresentationMode={setPresentationMode}
              exportPdfTrigger={exportPdfTrigger}
              exportPptxTrigger={exportPptxTrigger}
            />"""

bod = bod.replace(old_child_props_2, new_child_props_2)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(bod)

print("Updated BODReport.tsx successfully!")


# 2. Update QuarterlyDashboard.tsx
q_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(q_path, "r", encoding="utf-8") as f:
    q = f.read()

# Add imports for helpers and useRef
q = q.replace(
    'import { useState, useEffect } from "react";',
    'import { useState, useEffect, useRef } from "react";\nimport { exportToPdf, exportToPptx, ExportReportData } from "@/utils/reportExportHelper";'
)

# Update interface props
q = q.replace(
    "  exportTrigger: number;",
    "  exportPdfTrigger: number;\n  exportPptxTrigger: number;"
)

q = q.replace(
    "exportTrigger\n}: QuarterlyDashboardProps) {",
    "exportPdfTrigger,\n  exportPptxTrigger\n}: QuarterlyDashboardProps) {"
)

# Add dashboardRef and export triggers useEffects
old_q_effect = """  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportTrigger > 0) {
      handlePdfExport();
    }
  }, [exportTrigger]);"""

new_q_effect = """  const dashboardRef = useRef<HTMLDivElement>(null);

  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportPdfTrigger > 0 && dashboardRef.current) {
      exportToPdf(dashboardRef.current, `tong-quan-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pdf`);
    }
  }, [exportPdfTrigger]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = kpiChartData.reduce((acc: number, curr: any) => acc + (curr.score || 0), 0);
        const kpiTotal = kpiChartData.length;
        const kpiAchieved = kpiChartData.filter((k: any) => k.status === "achieved").length;
        const kpiWarning = kpiChartData.filter((k: any) => k.status === "warning").length;
        const kpiMissed = kpiChartData.filter((k: any) => k.status === "missed").length;
        
        const budgetPlanValue = budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0";
        const budgetActualValue = budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0";
        const budgetUsedPercent = budgetData ? (budgetData.actualSpent / (budgetData.totalPlanned || 1)) * 100 : 0;
        
        const tasksDone = activeTasks.filter((t: any) => t.progress === 100).length;
        const tasksTotal = activeTasks.length;
        const taskCompletionPercent = tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;
        
        const ragLabelVal = bscScore >= 90 ? "Đạt yêu cầu" : bscScore >= 70 ? "Cảnh báo" : "Chưa đạt";

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI Phòng IT`,
          subtitle: `Chi tiết kết quả thực hiện mục tiêu chiến lược phòng IT`,
          department: "Phòng IT",
          year: parseInt(selectedYear),
          period: selectedPeriod,
          metrics: {
            totalWeight: 100,
            ragLabel: ragLabelVal,
            budgetUsed: budgetUsedPercent,
            budgetPlan: budgetPlanValue,
            budgetActual: budgetActualValue,
            taskCompletion: taskCompletionPercent,
            tasksDone: tasksDone,
            tasksTotal: tasksTotal,
            bscScore: bscScore,
            kpiTotal: kpiTotal,
            kpiAchieved: kpiAchieved,
            kpiWarning: kpiWarning,
            kpiMissed: kpiMissed
          },
          kpis: kpiChartData.map((k: any) => ({
            code: k.code || k.id,
            title: k.name || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: k.progress || 0,
            score: k.score || 0,
            status: k.status || "missed"
          })),
          budgetItems: budgetData ? budgetData.items.map((item: any) => ({
            name: item.name,
            budget: Math.round(item.planned / 1000000),
            actual: Math.round(item.spent / 1000000)
          })) : []
        };
        
        await exportToPptx(exportData, `tong-quan-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pptx`);
      };
      runPptxExport();
    }
  }, [exportPptxTrigger]);"""

q = q.replace(old_q_effect, new_q_effect)

# Wrap return JSX with dashboardRef div
old_q_return = """  return (
    <div className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>"""

new_q_return = """  return (
    <div ref={dashboardRef} className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>"""

q = q.replace(old_q_return, new_q_return)

with open(q_path, "w", encoding="utf-8") as f:
    f.write(q)

print("Updated QuarterlyDashboard.tsx successfully!")


# 3. Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# Add imports for helpers
bsc = bsc.replace(
    'import { useState, useEffect, useRef } from "react";',
    'import { useState, useEffect, useRef } from "react";\nimport { exportToPdf, exportToPptx, ExportReportData } from "@/utils/reportExportHelper";'
)

# Update interface props
bsc = bsc.replace(
    "  exportTrigger: number;",
    "  exportPdfTrigger: number;\n  exportPptxTrigger: number;"
)

bsc = bsc.replace(
    "exportTrigger\n}: BscInteractiveDashboardProps) {",
    "exportPdfTrigger,\n  exportPptxTrigger\n}: BscInteractiveDashboardProps) {"
)

# Add dashboardRef and export triggers useEffects
old_bsc_effect = """  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportTrigger > 0) {
      handlePdfExport();
    }
  }, [exportTrigger]);"""

new_bsc_effect = """  const dashboardRef = useRef<HTMLDivElement>(null);

  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportPdfTrigger > 0 && dashboardRef.current) {
      exportToPdf(dashboardRef.current, `ban-do-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pdf`);
    }
  }, [exportPdfTrigger]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = scorecardResult.bscTotalScore;
        const kpiTotal = scorecardResult.items.length;
        const kpiAchieved = scorecardResult.items.filter((k: any) => k.status === "achieved").length;
        const kpiWarning = scorecardResult.items.filter((k: any) => k.status === "warning").length;
        const kpiMissed = scorecardResult.items.filter((k: any) => k.status === "missed").length;
        
        const budgetPlanValue = budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0";
        const budgetActualValue = budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0";
        const budgetUsedPercent = budgetData ? (budgetData.actualSpent / (budgetData.totalPlanned || 1)) * 100 : 0;
        
        const tasksDone = scorecardResult.completedTasks;
        const tasksTotal = scorecardResult.totalTasks;
        const taskCompletionPercent = scorecardResult.avgTaskProgress;

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI Phòng IT`,
          subtitle: `Bản đồ & Bảng điểm BSC mục tiêu phòng IT`,
          department: "Phòng IT",
          year: parseInt(selectedYear),
          period: selectedPeriod,
          metrics: {
            totalWeight: 100,
            ragLabel: scorecardResult.ragLabel,
            budgetUsed: budgetUsedPercent,
            budgetPlan: budgetPlanValue,
            budgetActual: budgetActualValue,
            taskCompletion: taskCompletionPercent,
            tasksDone: tasksDone,
            tasksTotal: tasksTotal,
            bscScore: bscScore,
            kpiTotal: kpiTotal,
            kpiAchieved: kpiAchieved,
            kpiWarning: kpiWarning,
            kpiMissed: kpiMissed
          },
          kpis: scorecardResult.items.map((k: any) => ({
            code: k.code || k.id,
            title: k.objective || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: Math.round(k.pct) || 0,
            score: k.score || 0,
            status: k.status || "missed"
          })),
          budgetItems: budgetData ? budgetData.items.map((item: any) => ({
            name: item.name,
            budget: Math.round(item.planned / 1000000),
            actual: Math.round(item.spent / 1000000)
          })) : []
        };
        
        await exportToPptx(exportData, `ban-do-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pptx`);
      };
      runPptxExport();
    }
  }, [exportPptxTrigger]);"""

bsc = bsc.replace(old_bsc_effect, new_bsc_effect)

# Wrap return JSX with dashboardRef div
old_bsc_return = """  return (
    <div className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>"""

new_bsc_return = """  return (
    <div ref={dashboardRef} className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>"""

bsc = bsc.replace(old_bsc_return, new_bsc_return)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc)

print("Updated BscInteractiveDashboard.tsx successfully!")
