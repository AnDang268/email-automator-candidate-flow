import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  ClipboardCheck, AlertCircle, Save, TrendingUp, Sparkles, CheckCircle2, 
  HelpTooltip, ArrowUpRight, Zap, Target, BookOpen, AlertTriangle, ChevronRight
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ActionPlanDashboardProps {
  selectedYear: string;
  selectedPeriod: string;
}

export const ActionPlanDashboard = ({ selectedYear, selectedPeriod }: ActionPlanDashboardProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedQuarterFilter, setSelectedQuarterFilter] = useState<string>("ALL");
  const [selectedKpiFilter, setSelectedKpiFilter] = useState<string>("ALL");
  
  // States for interactive action plan builder notes
  const [improvementNotes, setImprovementNotes] = useState<string>("");
  const [kpiRescueNotes, setKpiRescueNotes] = useState<Record<string, string>>({
    "it-kpi-6": "",
    "it-kpi-5": "",
    "it-kpi-2": "",
    "it-kpi-4": ""
  });

  // Default values for Root Cause & Recovery Plans
  const defaultIt6RootCause = "Chậm trễ khởi động Q2 do chưa phân bổ đủ thời gian cho đội ngũ tự học và chuẩn bị giáo trình n8n. Quá trình thu thập luồng automation từ các phòng ban gặp rào cản về mô tả nghiệp vụ.";
  const defaultIt6Recovery = "- Tổ chức 3 buổi workshop đào tạo n8n tập trung cho IT và Key Users phòng ban trong Q3.\n- Thuê ngoài vendor thiết kế 2 luồng quy trình phức tạp để rút ngắn thời gian golive.";

  const defaultIt5RootCause = "Tập trung quá nhiều nhân lực vào dự án App Kho và cải tiến CRM khiến thời gian nghiên cứu các giải pháp dự báo hàng tồn kho bằng AI bị co hẹp. Hình thức tự nghiên cứu cá nhân chưa đạt hiệu quả cao.";
  const defaultIt5Recovery = "- Liên kết với trung tâm đào tạo bên ngoài để cấp chứng chỉ AI cơ bản cho 2 kỹ sư chính.\n- Lồng ghép mô hình ML thử nghiệm trực tiếp vào Forecast App trong bản cập nhật Q4.";

  // Dynamic user-editable states for Root Cause & Recovery Plans
  const [it6RootCause, setIt6RootCause] = useState<string>("");
  const [it6Recovery, setIt6Recovery] = useState<string>("");
  const [it5RootCause, setIt5RootCause] = useState<string>("");
  const [it5Recovery, setIt5Recovery] = useState<string>("");

  // 1. QUERY: Fetch IT quarterly reports & tasks
  const { data: reports } = useQuery({
    queryKey: ["bod-quarterly-dashboard-reports", selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .eq("department_id", "IT")
        .eq("year", parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 2. QUERY: Fetch Action Plan notes from app_config
  const { data: actionPlanConfig, refetch: refetchNotes } = useQuery({
    queryKey: ["bsc-action-plan-config", selectedYear, selectedPeriod],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.action_plan.notes")
        .maybeSingle();

      if (error) throw error;
      return data || null;
    }
  });

  // Load notes when config data finishes fetching
  useEffect(() => {
    if (actionPlanConfig?.value) {
      try {
        const val = typeof actionPlanConfig.value === "string" ? JSON.parse(actionPlanConfig.value) : actionPlanConfig.value;
        const periodData = val?.[selectedYear]?.[selectedPeriod];
        if (periodData) {
          setImprovementNotes(periodData.improvement_notes || "");
          setKpiRescueNotes(prev => ({
            ...prev,
            ...(periodData.kpi_notes || {})
          }));
          setIt6RootCause(periodData.kpi_details?.["it-kpi-6"]?.root_cause || defaultIt6RootCause);
          setIt6Recovery(periodData.kpi_details?.["it-kpi-6"]?.recovery_plan || defaultIt6Recovery);
          setIt5RootCause(periodData.kpi_details?.["it-kpi-5"]?.root_cause || defaultIt5RootCause);
          setIt5Recovery(periodData.kpi_details?.["it-kpi-5"]?.recovery_plan || defaultIt5Recovery);
        } else {
          setImprovementNotes("");
          setKpiRescueNotes({
            "it-kpi-6": "",
            "it-kpi-5": "",
            "it-kpi-2": "",
            "it-kpi-4": ""
          });
          setIt6RootCause(defaultIt6RootCause);
          setIt6Recovery(defaultIt6Recovery);
          setIt5RootCause(defaultIt5RootCause);
          setIt5Recovery(defaultIt5Recovery);
        }
      } catch (e) {
        console.error("Error parsing action plan config JSON:", e);
      }
    } else {
      setImprovementNotes("");
      setKpiRescueNotes({
        "it-kpi-6": "",
        "it-kpi-5": "",
        "it-kpi-2": "",
        "it-kpi-4": ""
      });
      setIt6RootCause(defaultIt6RootCause);
      setIt6Recovery(defaultIt6Recovery);
      setIt5RootCause(defaultIt5RootCause);
      setIt5Recovery(defaultIt5Recovery);
    }
  }, [actionPlanConfig, selectedYear, selectedPeriod]);

  // 3. MUTATION: Save notes to app_config
  const saveNotesMutation = useMutation({
    mutationFn: async () => {
      // Fetch fresh value first to avoid overriding other years/periods
      const { data: currentRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.action_plan.notes")
        .maybeSingle();

      let val: Record<string, any> = {};
      if (currentRecord?.value) {
        val = typeof currentRecord.value === "string" ? JSON.parse(currentRecord.value) : currentRecord.value;
      }

      if (!val[selectedYear]) val[selectedYear] = {};
      val[selectedYear][selectedPeriod] = {
        improvement_notes: improvementNotes,
        kpi_notes: kpiRescueNotes,
        kpi_details: {
          "it-kpi-6": {
            root_cause: it6RootCause,
            recovery_plan: it6Recovery
          },
          "it-kpi-5": {
            root_cause: it5RootCause,
            recovery_plan: it5Recovery
          }
        }
      };

      const { error } = await supabase
        .from("app_config")
        .upsert({
          key: "bsc.action_plan.notes",
          value: val
        }, { onConflict: "key" });

      if (error) throw error;
      return val;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bsc-action-plan-config"] });
      refetchNotes();
      toast({
        title: "Thành công",
        description: "Kế hoạch hành động đã được lưu lại thành công.",
      });
    },
    onError: (err) => {
      console.error(err);
      toast({
        title: "Lỗi",
        description: "Không thể lưu kế hoạch hành động.",
        variant: "destructive"
      });
    }
  });

  // Extract WBS tasks
  const allDbTasks: any[] = [];
  if (reports) {
    reports.forEach(r => {
      if (r.tasks) {
        r.tasks.forEach((t: any) => {
          allDbTasks.push({
            ...t,
            quarter: r.quarter
          });
        });
      }
    });
  }

  // Filter tasks based on selected quarter & selected KPI
  const filteredFutureTasks = allDbTasks.filter(t => {
    // Determine target quarters based on selected filter
    let matchesQuarter = false;
    if (selectedQuarterFilter === "ALL") {
      // By default, showing Q3 and Q4 as future/upcoming quarters for H1/Q2 reporting
      matchesQuarter = t.quarter === 3 || t.quarter === 4;
    } else {
      matchesQuarter = t.quarter === parseInt(selectedQuarterFilter);
    }

    // Determine target KPI mapping
    let matchesKpi = false;
    if (selectedKpiFilter === "ALL") {
      matchesKpi = true;
    } else {
      let taskKpiId = t.kpi_id || t.kpiId;
      if (!taskKpiId) {
        const title = (t.title || "").toLowerCase();
        if (title.includes("n8n") || title.includes("automation")) taskKpiId = "it-kpi-6";
        else if (title.includes("machine learning") || title.includes("ml")) taskKpiId = "it-kpi-5";
        else if (title.includes("app kho") || title.includes("qr")) taskKpiId = "it-kpi-3";
        else if (title.includes("forecast") || title.includes("mua hàng")) taskKpiId = "it-kpi-4";
        else if (title.includes("crm") || title.includes("npp")) taskKpiId = "it-kpi-2";
      }
      matchesKpi = taskKpiId === selectedKpiFilter;
    }

    return matchesQuarter && matchesKpi;
  }).sort((a, b) => {
    if (a.quarter !== b.quarter) return a.quarter - b.quarter;
    return a.title.localeCompare(b.title);
  });

  const handleRescueNoteChange = (kpiId: string, val: string) => {
    setKpiRescueNotes(prev => ({
      ...prev,
      [kpiId]: val
    }));
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* SECTION 1: LAGGING KPIS & GAPS ACCORDION */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl">
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div className="text-left font-sans">
            <span className="eyebrow uppercase tracking-widest text-slate-500 text-xs">Phân tích khoảng lệch</span>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 font-heading">
              Đánh giá điểm yếu & Giải pháp cứu vãn (Lagging KPIs)
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Phân tích nguyên nhân & giải pháp khôi phục các chỉ số chưa đạt mục tiêu tính đến hết kỳ **{selectedPeriod}** (Bạn có thể soạn thảo, chỉnh sửa trực tiếp nguyên nhân và giải pháp bên dưới).
            </p>
          </div>
          <span className="flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold text-xs px-2.5 py-1 rounded-full font-heading">
            <AlertTriangle className="h-3.5 w-3.5" />
            2 LAGGING KPIS
          </span>
        </div>

        <div className="mt-5 space-y-5 font-sans">
          {/* Card 1: IT-6 Automation */}
          <div className="border border-border rounded-xl p-5 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="bg-rose-500/10 border border-rose-500/20 text-rose-500 font-extrabold text-xs px-2.5 py-0.5 rounded-md font-heading uppercase shrink-0">
                  IT-6 (20% Tiến độ)
                </span>
                <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 font-heading">
                  Cải tiến & Triển khai luồng tự động hoá quy trình (Automation)
                </h4>
              </div>
              <span className="text-xs text-rose-550 dark:text-rose-450 font-bold font-sans">
                Hụt -22.5 điểm BSC (Chiếm 43% điểm hụt toàn phòng)
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-sans mt-1">
              <div className="space-y-1.5 border-r border-border pr-2 text-left">
                <label className="block font-extrabold text-slate-500 uppercase tracking-widest text-[11px]">
                  Nguyên nhân chính (Nhấp để sửa):
                </label>
                <textarea
                  value={it6RootCause}
                  onChange={(e) => setIt6RootCause(e.target.value)}
                  placeholder="Nhập nguyên nhân chính tại đây..."
                  className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-y min-h-[90px] leading-relaxed"
                />
              </div>
              <div className="space-y-1.5 pl-0 md:pl-2 text-left">
                <label className="block font-extrabold text-accent uppercase tracking-widest text-[11px] flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-accent animate-pulse" />
                  Kế hoạch khôi phục hành động (Q3 & Q4 - Nhấp để sửa):
                </label>
                <textarea
                  value={it6Recovery}
                  onChange={(e) => setIt6Recovery(e.target.value)}
                  placeholder="Nhập kế hoạch khôi phục chi tiết tại đây..."
                  className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-y min-h-[90px] leading-relaxed"
                />
              </div>
            </div>

            {/* Interactive Note Area */}
            <div className="mt-2 border-t border-border pt-3.5">
              <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                Ghi chú chỉ đạo của Ban điều hành / Action Notes:
              </label>
              <textarea
                value={kpiRescueNotes["it-kpi-6"] || ""}
                onChange={(e) => handleRescueNoteChange("it-kpi-6", e.target.value)}
                placeholder="Nhập ý kiến chỉ đạo hành động cứu vãn cụ thể cho KPI IT-6 tại đây..."
                className="w-full text-sm font-semibold text-slate-750 dark:text-slate-300 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-none min-h-[55px]"
              />
            </div>
          </div>

          {/* Card 2: IT-5 Machine Learning */}
          <div className="border border-border rounded-xl p-5 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="bg-amber-500/10 border border-amber-500/20 text-amber-500 font-extrabold text-xs px-2.5 py-0.5 rounded-md font-heading uppercase shrink-0">
                  IT-5 (50% Tiến độ)
                </span>
                <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 font-heading">
                  Nâng cao kỹ năng nghiên cứu Machine Learning & AI
                </h4>
              </div>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-bold font-sans">
                Hụt -6.0 điểm BSC (Cần tăng tốc tự học)
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-sans mt-1">
              <div className="space-y-1.5 border-r border-border pr-2 text-left">
                <label className="block font-extrabold text-slate-500 uppercase tracking-widest text-[11px]">
                  Nguyên nhân chính (Nhấp để sửa):
                </label>
                <textarea
                  value={it5RootCause}
                  onChange={(e) => setIt5RootCause(e.target.value)}
                  placeholder="Nhập nguyên nhân chính tại đây..."
                  className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-y min-h-[90px] leading-relaxed"
                />
              </div>
              <div className="space-y-1.5 pl-0 md:pl-2 text-left">
                <label className="block font-extrabold text-accent uppercase tracking-widest text-[11px] flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-accent animate-pulse" />
                  Kế hoạch khôi phục hành động (Q3 & Q4 - Nhấp để sửa):
                </label>
                <textarea
                  value={it5Recovery}
                  onChange={(e) => setIt5Recovery(e.target.value)}
                  placeholder="Nhập kế hoạch khôi phục chi tiết tại đây..."
                  className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-y min-h-[90px] leading-relaxed"
                />
              </div>
            </div>

            {/* Interactive Note Area */}
            <div className="mt-2 border-t border-border pt-3.5">
              <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                Ghi chú chỉ đạo của Ban điều hành / Action Notes:
              </label>
              <textarea
                value={kpiRescueNotes["it-kpi-5"] || ""}
                onChange={(e) => handleRescueNoteChange("it-kpi-5", e.target.value)}
                placeholder="Nhập ý kiến chỉ đạo hành động cứu vãn cụ thể cho KPI IT-5 tại đây..."
                className="w-full text-sm font-semibold text-slate-750 dark:text-slate-300 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-none min-h-[55px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Q3/Q4 TASK ROADMAP */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl">
        <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
          <div className="text-left font-sans">
            <span className="eyebrow uppercase tracking-widest text-slate-500 text-xs">Kế hoạch tương lai</span>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 font-heading">
              Lộ trình nhiệm vụ WBS còn lại (Quý 3 & Quý 4)
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Danh sách chi tiết các công việc tương lai được đồng bộ trực tiếp từ cơ sở dữ liệu WBS phòng IT.
            </p>
          </div>
          
          {/* Controls / Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Quarter Filter */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-border">
              <button
                onClick={() => setSelectedQuarterFilter("ALL")}
                className={`px-2 py-1 text-[10px] font-extrabold rounded-md cursor-pointer transition-all border-none ${
                  selectedQuarterFilter === "ALL" 
                    ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Cả Q3 & Q4
              </button>
              <button
                onClick={() => setSelectedQuarterFilter("3")}
                className={`px-2 py-1 text-[10px] font-extrabold rounded-md cursor-pointer transition-all border-none ${
                  selectedQuarterFilter === "3" 
                    ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Quý 3
              </button>
              <button
                onClick={() => setSelectedQuarterFilter("4")}
                className={`px-2 py-1 text-[10px] font-extrabold rounded-md cursor-pointer transition-all border-none ${
                  selectedQuarterFilter === "4" 
                    ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Quý 4
              </button>
            </div>

            {/* KPI Filter */}
            <select
              value={selectedKpiFilter}
              onChange={(e) => setSelectedKpiFilter(e.target.value)}
              className="text-[10px] font-extrabold border border-border bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
            >
              <option value="ALL">Tất cả chỉ số</option>
              <option value="it-kpi-2">IT-2 (CRM)</option>
              <option value="it-kpi-3">IT-3 (App Kho)</option>
              <option value="it-kpi-4">IT-4 (Forecast App)</option>
              <option value="it-kpi-5">IT-5 (Machine Learning)</option>
              <option value="it-kpi-6">IT-6 (Automation)</option>
            </select>
          </div>
        </div>

        {/* Task Grid */}
        <div className="mt-5">
          {filteredFutureTasks.length === 0 ? (
            <div className="text-center py-10 bg-slate-50/55 dark:bg-slate-900/10 border border-border border-dashed rounded-xl font-sans text-xs text-muted-foreground italic">
              Không tìm thấy nhiệm vụ nào tương lai phù hợp với bộ lọc đã chọn.
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {filteredFutureTasks.map(t => {
                const kpiMap: Record<string, string> = {
                  "it-kpi-1": "IT-1 (Chi phí)",
                  "it-kpi-2": "IT-2 (CRM)",
                  "it-kpi-3": "IT-3 (App Kho)",
                  "it-kpi-4": "IT-4 (Forecast)",
                  "it-kpi-5": "IT-5 (ML)",
                  "it-kpi-6": "IT-6 (Automation)"
                };
                let mappedKpiId = t.kpi_id || t.kpiId;
                if (!mappedKpiId) {
                  const title = (t.title || "").toLowerCase();
                  if (title.includes("n8n") || title.includes("automation")) mappedKpiId = "it-kpi-6";
                  else if (title.includes("machine learning") || title.includes("ml")) mappedKpiId = "it-kpi-5";
                  else if (title.includes("app kho") || title.includes("qr")) mappedKpiId = "it-kpi-3";
                  else if (title.includes("forecast") || title.includes("mua hàng")) mappedKpiId = "it-kpi-4";
                  else if (title.includes("crm") || title.includes("npp")) mappedKpiId = "it-kpi-2";
                }
                const kpiLabel = kpiMap[mappedKpiId] || "IT Department";

                return (
                  <div key={t.id} className="bg-surface border border-border p-4 rounded-xl flex flex-col justify-between gap-3 shadow-xs hover:border-slate-350 dark:hover:border-slate-700 transition-all font-sans">
                    <div className="text-left space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                        <span className={`font-extrabold text-[9px] px-1.5 py-0.5 rounded-md font-heading uppercase ${
                          t.quarter === 3 ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                        }`}>
                          Quý {t.quarter}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-bold font-heading">
                          {kpiLabel}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug line-clamp-2" title={t.title}>
                        {t.title}
                      </h4>
                      <p className="text-xs text-muted-foreground leading-normal font-semibold">
                        Sản phẩm bàn giao: {t.description || t.deliverable || "N/A"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium border-t border-slate-100 pt-2 font-sans mt-auto">
                      <span>Phụ trách: <strong className="text-slate-700 dark:text-slate-300">{t.owner || "IT & Vendor"}</strong></span>
                      <span className="flex items-center gap-1 font-extrabold text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-heading uppercase">
                        Kế hoạch
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: INTERACTIVE STRATEGIC NOTES BUILDER */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl space-y-4">
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div className="text-left font-sans">
            <span className="eyebrow uppercase tracking-widest text-slate-500 text-xs">Chỉ đạo chiến lược</span>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 font-heading">
              Ghi chú Kế hoạch Hành động Tổng thể (Kỳ {selectedPeriod} {selectedYear})
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Ghi lại kết luận, chỉ đạo cải thiện chung của Ban điều hành và Kế hoạch cho các quý tiếp theo.
            </p>
          </div>
          <button
            type="button"
            disabled={saveNotesMutation.isPending}
            onClick={() => saveNotesMutation.mutate()}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-heading text-sm font-bold px-4.5 py-2.5 rounded-lg cursor-pointer transition-all border-none disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saveNotesMutation.isPending ? "Đang lưu..." : "Lưu kế hoạch"}
          </button>
        </div>

        <div className="font-sans text-left space-y-2">
          <label className="block text-sm font-extrabold text-slate-650 dark:text-slate-300 uppercase tracking-wider">
            Kết luận Điểm cần cải thiện & Phân công trách nhiệm:
          </label>
          <textarea
            value={improvementNotes}
            onChange={(e) => setImprovementNotes(e.target.value)}
            placeholder="Ví dụ: Tập trung hoàn thành 100% App Kho trong Q3. Điều phối 1 nhân sự ML hỗ trợ team Automation lập trình n8n..."
            className="w-full text-sm font-semibold text-slate-700 dark:text-slate-300 p-3.5 rounded-xl border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent min-h-[120px] leading-relaxed"
          />
        </div>
      </div>

    </div>
  );
};
