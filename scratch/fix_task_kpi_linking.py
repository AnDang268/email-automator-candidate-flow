import os

quarterly_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

# 1. Update QuarterlyDashboard.tsx
with open(quarterly_path, "r", encoding="utf-8") as f:
    quarterly_content = f.read()

# Replace in relatedTasks filter (line 398 area)
target_related_tasks = """    const relatedTasks = activeTasks.filter((t: any) => {
      const match = t.title.match(/^(\\d+\\.\\d+)/);
      const code = match ? match[1] : "";
      if (kpiId === "it-kpi-4" && code.startsWith("1.")) return true;
      if (kpiId === "it-kpi-3" && code.startsWith("2.")) return true;
      if (kpiId === "it-kpi-2" && code.startsWith("3.")) return true;
      if (kpiId === "it-kpi-6" && (code.startsWith("4.") || code.startsWith("5."))) return true;
      return false;
    });"""

replacement_related_tasks = """    const relatedTasks = activeTasks.filter((t: any) => {
      const match = t.title.match(/^(\\d+\\.\\d+)/);
      const code = match ? match[1] : "";
      if (kpiId === "it-kpi-4" && code.startsWith("1.")) return true;
      if (kpiId === "it-kpi-3" && code.startsWith("2.")) return true;
      if (kpiId === "it-kpi-2" && code.startsWith("3.")) return true;
      if (kpiId === "it-kpi-5" && code.startsWith("5.")) return true;
      if (kpiId === "it-kpi-6" && code.startsWith("4.")) return true;
      return false;
    });"""

# Handle double backslashes in regex depending on string escaping
if target_related_tasks not in quarterly_content:
    target_related_tasks = target_related_tasks.replace("\\\\", "\\")
    replacement_related_tasks = replacement_related_tasks.replace("\\\\", "\\")

quarterly_content = quarterly_content.replace(target_related_tasks, replacement_related_tasks)

# Replace in expanded card kpiTasks filter
target_kpi_tasks = """                      const kpiTasks = localTasks.filter((t: any) => {
                        const match = t.title.match(/^(\\d+\\.\\d+)/);
                        const code = match ? match[1] : "";
                        if (kpi.id === "it-kpi-4" && code.startsWith("1.")) return true;
                        if (kpi.id === "it-kpi-3" && code.startsWith("2.")) return true;
                        if (kpi.id === "it-kpi-2" && code.startsWith("3.")) return true;
                        if (kpi.id === "it-kpi-6" && (code.startsWith("4.") || code.startsWith("5."))) return true;
                        return false;
                      });"""

replacement_kpi_tasks = """                      const kpiTasks = localTasks.filter((t: any) => {
                        const match = t.title.match(/^(\\d+\\.\\d+)/);
                        const code = match ? match[1] : "";
                        if (kpi.id === "it-kpi-4" && code.startsWith("1.")) return true;
                        if (kpi.id === "it-kpi-3" && code.startsWith("2.")) return true;
                        if (kpi.id === "it-kpi-2" && code.startsWith("3.")) return true;
                        if (kpi.id === "it-kpi-5" && code.startsWith("5.")) return true;
                        if (kpi.id === "it-kpi-6" && code.startsWith("4.")) return true;
                        return false;
                      });"""

if target_kpi_tasks not in quarterly_content:
    target_kpi_tasks = target_kpi_tasks.replace("\\\\", "\\")
    replacement_kpi_tasks = replacement_kpi_tasks.replace("\\\\", "\\")

quarterly_content = quarterly_content.replace(target_kpi_tasks, replacement_kpi_tasks)

with open(quarterly_path, "w", encoding="utf-8") as f:
    f.write(quarterly_content)

print("Updated QuarterlyDashboard.tsx WBS-to-KPI linking successfully!")


# 2. Update BscInteractiveDashboard.tsx
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc_content = f.read()

target_bsc_mapping = """      let kpiId = "";
      if (code.startsWith("1.")) kpiId = "it-kpi-4";
      else if (code.startsWith("2.")) kpiId = "it-kpi-3";
      else if (code.startsWith("3.")) kpiId = "it-kpi-2";
      else if (code.startsWith("4.") || code.startsWith("5.")) kpiId = "it-kpi-6";
      else if (t.kpiId) kpiId = t.kpiId;"""

replacement_bsc_mapping = """      let kpiId = "";
      if (code.startsWith("1.")) kpiId = "it-kpi-4";
      else if (code.startsWith("2.")) kpiId = "it-kpi-3";
      else if (code.startsWith("3.")) kpiId = "it-kpi-2";
      else if (code.startsWith("4.")) kpiId = "it-kpi-6";
      else if (code.startsWith("5.")) kpiId = "it-kpi-5";
      else if (t.kpiId) kpiId = t.kpiId;"""

bsc_content = bsc_content.replace(target_bsc_mapping, replacement_bsc_mapping)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc_content)

print("Updated BscInteractiveDashboard.tsx WBS-to-KPI linking successfully!")
