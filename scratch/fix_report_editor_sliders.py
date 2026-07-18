import os

editor_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\ReportEditor.tsx"
with open(editor_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add Slider import
if 'import { Slider }' not in content:
    content = content.replace(
        'import { Progress } from "@/components/ui/progress";',
        'import { Progress } from "@/components/ui/progress";\nimport { Slider } from "@/components/ui/slider";'
    )

# 2. Add localTasks state and useEffect
target_state = "  const [reportData, setReportData] = useState<any>(null);"
replacement_state = """  const [reportData, setReportData] = useState<any>(null);
  const [localTasks, setLocalTasks] = useState<any[]>([]);

  useEffect(() => {
    if (report?.tasks) {
      // Sort tasks by code/title to keep order stable
      const sorted = [...report.tasks].sort((a, b) => {
        return (a.code || a.title || "").localeCompare(b.code || b.title || "");
      });
      setLocalTasks(sorted);
    }
  }, [report]);"""

content = content.replace(target_state, replacement_state)

# 3. Replace report.tasks.map with localTasks.map
content = content.replace(
    "              {report.tasks && report.tasks.length > 0 ? (\n                  {report.tasks.map((task: any) => (",
    "              {localTasks && localTasks.length > 0 ? (\n                <div className=\"divide-y divide-slate-100\">\n                  {localTasks.map((task: any) => ("
)

# Note: The search pattern above might be slightly different in whitespace. Let's inspect line 274:
# 274:               {report.tasks && report.tasks.length > 0 ? (
# 275:                 <div className="divide-y divide-slate-100">
# 276:                   {report.tasks.map((task: any) => (
target_loop = """              {report.tasks && report.tasks.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {report.tasks.map((task: any) => ("""

replacement_loop = """              {localTasks && localTasks.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {localTasks.map((task: any) => ("""

content = content.replace(target_loop, replacement_loop)

# 4. Replace the static Progress bar with the interactive Slider
target_progress = """                          <div className="flex items-center gap-4">
                            <div className="flex-1 max-w-[200px]">
                              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                                <span>{t('bodReport.taskProgress')}</span>
                                <span>{task.progress}%</span>
                              </div>
                              <Progress value={task.progress} className="h-1" />
                            </div>
                            <Badge variant="outline" className="text-[10px] h-5">{task.status}</Badge>
                          </div>"""

replacement_progress = """                          <div className="flex items-center gap-4 w-full">
                            <div className="flex-1 max-w-[250px]">
                              <div className="flex justify-between text-[10px] text-slate-400 mb-1.5 font-sans font-semibold">
                                <span>{t('bodReport.taskProgress')}</span>
                                <span className="font-mono font-bold text-purple-600">{task.progress}%</span>
                              </div>
                              <Slider 
                                value={[task.progress]} 
                                min={0} 
                                max={100} 
                                step={5}
                                onValueChange={(vals) => {
                                  setLocalTasks(prev => 
                                    prev.map(t => t.id === task.id ? { ...t, progress: vals[0] } : t)
                                  );
                                }}
                                onValueCommit={(vals) => {
                                  const progress = vals[0];
                                  const status = progress === 100 ? 'COMPLETED' : (progress > 0 ? 'IN_PROGRESS' : 'TODO');
                                  updateTaskMutation.mutate({ 
                                    taskId: task.id, 
                                    updates: { progress, status } 
                                  });
                                }}
                                className="accent-purple-600 cursor-pointer py-1"
                              />
                            </div>
                            <Badge 
                              variant={task.status === 'COMPLETED' ? 'default' : 'secondary'} 
                              className="text-[10px] h-5 font-bold font-sans"
                            >
                              {task.status}
                            </Badge>
                          </div>"""

content = content.replace(target_progress, replacement_progress)

# 5. Fix count in card title: change {report.tasks?.length || 0} to {localTasks.length}
content = content.replace(
    "t('bodReport.focusTasks', { count: report.tasks?.length || 0 })",
    "t('bodReport.focusTasks', { count: localTasks.length })"
)

with open(editor_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated ReportEditor.tsx with WBS task sliders successfully!")
