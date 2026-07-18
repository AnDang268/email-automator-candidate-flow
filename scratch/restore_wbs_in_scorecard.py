import os

dash_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(dash_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update imports
content = content.replace(
    'import { useQuery } from "@tanstack/react-query";',
    'import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";'
)

content = content.replace(
    'import { Progress } from "@/components/ui/progress";',
    'import { Progress } from "@/components/ui/progress";\nimport { Slider } from "@/components/ui/slider";'
)

content = content.replace(
    "  ChevronRight, ChevronDown, ArrowUpRight, DollarSign, Briefcase, Award, Target,",
    "  ChevronRight, ChevronDown, ArrowUpRight, DollarSign, Briefcase, Award, Target, RefreshCw, Trash2,"
)

# 2. Add localTasks state, queryClient, syncMutation, handlers inside QuarterlyDashboardContent
content_to_insert = """  const queryClient = useQueryClient();
  const [localTasks, setLocalTasks] = useState<any[]>([]);

  useEffect(() => {
    const qNum = parseInt(selectedPeriod.replace("Q", ""));
    const activeReport = reports?.find(r => r.quarter === qNum);
    const dbTasks = activeReport?.tasks || [];
    if (dbTasks.length > 0) {
      setLocalTasks(dbTasks);
    } else {
      setLocalTasks(MOCK_TASKS.IT[selectedPeriod] || []);
    }
  }, [reports, selectedPeriod]);

  const handleTaskProgressChange = (taskId: string, progress: number) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );
  };

  const handleTaskProgressCommit = (taskId: string, progress: number) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      const qNum = parseInt(selectedPeriod.replace("Q", ""));
      const activeReport = reports?.find(r => r.quarter === qNum);
      if (!activeReport) throw new Error("Không tìm thấy báo cáo quý tương ứng để đồng bộ.");

      for (const t of localTasks) {
        if (t.id.startsWith("mock-")) continue;
        const dbStatus = t.progress === 100 ? "COMPLETED" : (t.progress > 0 ? "IN_PROGRESS" : "TODO");
        const { error } = await supabase
          .from("bod_quarterly_tasks")
          .update({ progress: t.progress, status: dbStatus })
          .eq("id", t.id);
        
        if (error) throw error;
      }

      const allCompleted = localTasks.length > 0 && localTasks.every(t => t.progress === 100);
      if (allCompleted) {
        const { error: repErr } = await supabase
          .from("bod_quarterly_reports")
          .update({ status: "COMPLETED" })
          .eq("id", activeReport.id);
        if (repErr) throw repErr;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bod-quarterly-dashboard-reports", selectedYear] });
      toast({
        title: "Đồng bộ thành công",
        description: "Tiến độ công việc đã được cập nhật trực tiếp lên cơ sở dữ liệu Supabase.",
        variant: "default"
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi đồng bộ",
        description: err.message || "Không thể đồng bộ dữ liệu lên cơ sở dữ liệu.",
        variant: "destructive"
      });
    }
  });"""

# Insert state and logic
content = content.replace(
    '  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);',
    '  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);\n' + content_to_insert
)

# 3. Swap activeTasks definition to use localTasks
content = content.replace(
    "  const activeTasks = dbTasks.length > 0 ? dbTasks : (MOCK_TASKS.IT[selectedPeriod] || []);",
    "  const activeTasks = localTasks;"
)

# 4. Insert the "Lưu tiến độ" button inside the filter bar
target_filter_bar = """          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Kỳ báo cáo:</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>"""

replacement_filter_bar = """          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Kỳ báo cáo:</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm animate-in"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>
          
          <button 
            type="button"
            disabled={syncMutation.isPending}
            onClick={() => syncMutation.mutate()}
            className="flex items-center gap-1.5 h-8 px-4 text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ml-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
            {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
          </button>"""

content = content.replace(target_filter_bar, replacement_filter_bar)

# 5. Insert WBS task sliders in the expanded card template
target_expanded_evidence = """                {/* Evidence Thumbnails Strip inside card-executive items */}
                {expandedKpi === kpi.id && kpi.evidence && kpi.evidence.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-dashed border-border">
                    <div className="flex items-center justify-between mb-2.5">
                      <p className="eyebrow flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        Bằng chứng ({kpi.evidence.length})
                      </p>
                      <button 
                        onClick={() => openLightbox(kpi.name, kpi.evidence, 0)}
                        className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
                      >
                        Xem tất cả →
                      </button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
                      {kpi.evidence.map((ev: any, evIdx: number) => (
                        <button 
                          key={evIdx} 
                          onClick={() => openLightbox(kpi.name, kpi.evidence, evIdx)}
                          className="group relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface transition-all hover:border-accent hover:shadow-md hover:-translate-y-0.5 text-left cursor-pointer"
                          style={{ width: "132px" }}
                        >
                          <img 
                            src={ev.src} 
                            alt={ev.caption} 
                            loading="lazy" 
                            className="h-[82px] w-full object-cover"
                          />
                          <div className="p-2">
                            <p className="text-[10.5px] font-semibold text-primary line-clamp-2 leading-snug font-sans">
                              {ev.caption}
                            </p>
                            <p className="mt-0.5 text-[9px] text-muted-foreground flex items-center gap-1 font-sans">
                              <Calendar className="h-2.5 w-2.5 text-muted-foreground" />
                              {ev.date}
                            </p>
                          </div>
                          <span className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors"></span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}"""

replacement_expanded_evidence = """                {/* Evidence Thumbnails Strip inside card-executive items */}
                {expandedKpi === kpi.id && (
                  <div className="mt-4 pt-4 border-t border-dashed border-border space-y-4">
                    {kpi.evidence && kpi.evidence.length > 0 ? (
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <p className="eyebrow flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            Bằng chứng ({kpi.evidence.length})
                          </p>
                          <button 
                            onClick={() => openLightbox(kpi.name, kpi.evidence, 0)}
                            className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
                          >
                            Xem tất cả →
                          </button>
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
                          {kpi.evidence.map((ev: any, evIdx: number) => (
                            <button 
                              key={evIdx} 
                              onClick={() => openLightbox(kpi.name, kpi.evidence, evIdx)}
                              className="group relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface transition-all hover:border-accent hover:shadow-md hover:-translate-y-0.5 text-left cursor-pointer"
                              style={{ width: "132px" }}
                            >
                              <img 
                                src={ev.src} 
                                alt={ev.caption} 
                                loading="lazy" 
                                className="h-[82px] w-full object-cover"
                              />
                              <div className="p-2">
                                <p className="text-[10.5px] font-semibold text-primary line-clamp-2 leading-snug font-sans">
                                  {ev.caption}
                                </p>
                                <p className="mt-0.5 text-[9px] text-muted-foreground flex items-center gap-1 font-sans">
                                  <Calendar className="h-2.5 w-2.5 text-muted-foreground" />
                                  {ev.date}
                                </p>
                              </div>
                              <span className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors"></span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic">Chưa có hình ảnh minh chứng được tải lên.</p>
                    )}

                    {/* WBS Tasks block with sliders inside the card */}
                    {(() => {
                      const kpiTasks = localTasks.filter((t: any) => {
                        const match = t.title.match(/^(\\d+\\.\\d+)/);
                        const code = match ? match[1] : "";
                        if (kpi.id === "it-kpi-4" && code.startsWith("1.")) return true;
                        if (kpi.id === "it-kpi-3" && code.startsWith("2.")) return true;
                        if (kpi.id === "it-kpi-2" && code.startsWith("3.")) return true;
                        if (kpi.id === "it-kpi-6" && (code.startsWith("4.") || code.startsWith("5."))) return true;
                        return false;
                      });

                      if (kpiTasks.length === 0) return null;

                      return (
                        <div className="space-y-3.5 text-left bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 font-sans mt-4">
                          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                              <Briefcase className="h-4 w-4 text-accent" />
                              Bảng phân rã công việc WBS ({kpiTasks.length} nhiệm vụ)
                            </span>
                            <span className="text-[9px] font-bold text-muted-foreground uppercase">
                              Kỳ {selectedPeriod}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {kpiTasks.map((task: any) => (
                              <div key={task.id} className="bg-surface border border-border p-3.5 rounded-xl shadow-xs flex flex-col justify-between space-y-2.5">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="text-left font-sans">
                                    <div className="flex items-center gap-2">
                                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-[9px] px-1.5 py-0.5 rounded-md font-heading">
                                        {task.code}
                                      </span>
                                      <span className="text-xs font-bold text-primary">{task.title.replace(/^(\\d+\\.\\d+)\\s*/, "")}</span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground mt-1.5 font-semibold">Sản phẩm bàn giao: {task.description || "Nghiệm thu phần mềm golive thực tế"}</p>
                                    <p className="text-[9px] text-muted-foreground/80 mt-0.5">Phụ trách: {task.owner || "Phòng IT & Vendor"}</p>
                                  </div>
                                </div>
                                
                                <div className="flex items-center space-x-3 w-full">
                                  <Slider 
                                    value={[task.progress]} 
                                    min={0} 
                                    max={100} 
                                    step={5} 
                                    onValueChange={(vals) => handleTaskProgressChange(task.id, vals[0])}
                                    onValueCommit={(vals) => handleTaskProgressCommit(task.id, vals[0])}
                                    className="flex-1 accent-accent cursor-pointer" 
                                  />
                                  <span className="text-xs font-mono font-bold text-accent w-8 text-right font-heading">
                                    {task.progress}%
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}"""

content = content.replace(target_expanded_evidence, replacement_expanded_evidence)

with open(dash_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Restored WBS progress sliders and save action successfully!")
