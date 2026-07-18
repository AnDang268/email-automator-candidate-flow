import os

# Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# Add imports for EnhancedDialog
dialog_import = """import { 
  EnhancedDialog,
  FormContainer,
  FormSection,
  FormField,
} from "@/components/ui/enhanced-dialog";"""

if "enhanced-dialog" not in bsc:
    bsc = bsc.replace(
        'import { useAuth } from "@/hooks/useAuth";',
        'import { useAuth } from "@/hooks/useAuth";\n' + dialog_import
    )

# Update Props
bsc = bsc.replace(
    """interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number;
  exportPptxTrigger?: number;
}""",
    """interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number;
  exportPptxTrigger?: number;
  initialView?: "scorecard" | "map";
}"""
)

bsc = bsc.replace(
    """export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0
}: BscDashboardProps) => {""",
    """export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0,
  initialView
}: BscDashboardProps) => {"""
)

# Update activeView state
bsc = bsc.replace(
    '  const [activeView, setActiveView] = useState<"scorecard" | "map">("scorecard");',
    """  const [activeView, setActiveView] = useState<"scorecard" | "map">(initialView || "scorecard");
  const [isAddKpiOpen, setIsAddKpiOpen] = useState(false);

  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);"""
)

# Update handlers
old_lightbox = """  const openLightbox = (kpiName: string, evidenceList: any[], idx: number, kpiId: string) => {
    setLightboxKpiId(kpiId);
    setLightboxEvidences(evidenceList);
    setActiveEvIdx(idx);
    setLightboxKpiName(kpiName);
  };"""

new_handlers = """  const openLightbox = (kpiName: string, evidenceList: any[], idx: number, kpiId: string) => {
    setLightboxKpiId(kpiId);
    setLightboxEvidences(evidenceList);
    setActiveEvIdx(idx);
    setLightboxKpiName(kpiName);
  };

  const handleAddKpi = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const perspective = formData.get("perspective") as string;
    const objective = formData.get("objective") as string;
    const kpiName = formData.get("kpiName") as string;
    const targetText = formData.get("targetText") as string;
    const target = parseFloat(formData.get("target") as string || "0");
    const weightVal = parseFloat(formData.get("weight") as string || "0") / 100;
    const formula = formData.get("formula") as string || "";
    const unit = formData.get("unit") as string || "";

    const newKpiId = `${selectedDept.toLowerCase()}-kpi-${Date.now()}`;
    const newKpi = {
      id: newKpiId,
      perspective,
      stt: (configData?.definitions?.[selectedDept]?.length || FALLBACK_KPI_DEFINITIONS[selectedDept]?.length || 0) + 1,
      objective,
      name: kpiName,
      unit,
      weight: weightVal,
      direction: "higher_better",
      formula,
      target,
      targetText,
      evidence: []
    };

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = [...(currentDefs[selectedDept] || []), newKpi];
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      setIsAddKpiOpen(false);
      toast({
        title: "Thêm thành công",
        description: `Chỉ số KPI "${objective}" đã được tạo.`,
        variant: "default"
      });
    } catch (err: any) {
      console.error("Add KPI error:", err);
      toast({
        title: "Lỗi thêm mới",
        description: err.message || "Không thể lưu chỉ số KPI mới.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteKpi = async (kpiId: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa chỉ số KPI này? Hành động này không thể hoàn tác.")) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = (currentDefs[selectedDept] || []).filter((k: any) => k.id !== kpiId);
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      toast({
        title: "Xóa thành công",
        description: "Chỉ số KPI đã được loại bỏ.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Delete KPI error:", err);
      toast({
        title: "Lỗi xóa KPI",
        description: err.message || "Không thể xóa chỉ số KPI này.",
        variant: "destructive"
      });
    }
  };"""

bsc = bsc.replace(old_lightbox, new_handlers)

# Replace Table Card
table_card_pattern = """          {/* Table Card */}
          <div className="card-executive bg-surface border border-border shadow-sm overflow-hidden rounded-xl text-left">
            <div className="bg-surface-2 border-b border-border py-4 px-6 flex flex-row items-center justify-between">
              <div className="text-left font-heading">
                <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Activity className="h-4.5 w-4.5 text-accent" />
                  Mục tiêu & Chỉ số BSC
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 font-sans">
                  Kỳ {selectedPeriod === "YEAR" ? "Cả năm" : selectedPeriod} / Năm {selectedYear} • {selectedDept === "IT" ? "Phòng Công nghệ thông tin" : "Ban Giám đốc"}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className={`w-full text-left border-collapse ${presentationMode ? "text-sm" : "text-xs"}`}>
                <thead>
                  <tr className="bg-surface-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-border">
                    <th className="px-4 py-3 w-28">Viễn cảnh</th>
                    <th className="px-4 py-3">Mục tiêu & Chỉ số</th>
                    <th className="px-4 py-3 w-20 text-center">Tỷ trọng</th>
                    <th className="px-4 py-3 w-28 text-center">Chỉ tiêu</th>
                    <th className="px-4 py-3 w-48 text-center">Tiến độ thực tế</th>
                    <th className="px-4 py-3 w-24 text-center">% Đạt</th>
                    <th className="px-4 py-3 w-24 text-center">Điểm quy đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs text-foreground font-semibold font-sans">
                  {scorecardResult.items.map((kpi: any) => {
                    const hasTasks = selectedDept === "IT" && localTasks.some(t => t.kpiId === kpi.id);
                    const kpiTasks = localTasks.filter(t => t.kpiId === kpi.id);
                    const isExpanded = expandedKpi === kpi.id;

                    // A KPI's tasks are considered 'future plan' if selectedPeriod is not Q1 and all tasks are 0% progress
                    const isFuturePlan = selectedPeriod !== "Q1" && kpiTasks.length > 0 && kpiTasks.every(t => t.progress === 0);

                    return (
                      <>
                        <tr key={kpi.id} className="hover:bg-muted/40 border-b border-border transition-colors">
                          <td className="px-4 py-4 font-bold text-muted-foreground border-r border-border align-top text-left">
                            {kpi.perspective}
                          </td>
                          <td className="px-4 py-4 align-top text-left">
                            <div className="font-bold text-primary font-heading">{kpi.objective}</div>
                            <div className="text-[11px] text-foreground mt-1 leading-relaxed font-semibold">
                              {kpi.name}
                              <div className="flex flex-col gap-1.5 mt-2.5">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 font-sans">
                                    <ImageIcon className="h-3.5 w-3.5 text-accent" />
                                    Bằng chứng ({kpi.evidence?.length || 0})
                                  </span>
                                  <label className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-1 font-heading border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-2 py-0.5 rounded transition-all shadow-sm">
                                    <Plus className="h-3 w-3" />
                                    Thêm minh chứng
                                    <input 
                                      type="file" 
                                      accept="image/*" 
                                      className="hidden" 
                                      onChange={(e) => handleEvidenceUpload(kpi.id, e)} 
                                    />
                                  </label>
                                </div>
                                
                                {kpi.evidence && kpi.evidence.length > 0 ? (
                                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin mt-1">
                                    {kpi.evidence.map((ev: any, idx: number) => (
                                      <button 
                                        key={idx}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openLightbox(kpi.objective, kpi.evidence, idx, kpi.id);
                                        }}
                                        className="relative group h-12 w-20 rounded-lg overflow-hidden border border-border bg-surface shrink-0 cursor-pointer shadow-sm"
                                        title={`${ev.caption} (Đăng bởi: ${ev.author})`}
                                      >
                                        <img src={ev.src} alt={ev.caption} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[8px] text-white font-bold">Xem</div>
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-muted-foreground italic font-semibold mt-0.5 font-sans">
                                    Chưa có minh chứng — cần bổ sung
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-1.5 font-mono italic font-bold">Công thức: {kpi.formula}</div>
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-primary align-top bg-surface-2/65">
                            {(kpi.weight * 100).toFixed(0)}%
                          </td>
                          <td className="px-4 py-4 text-center font-semibold text-muted-foreground align-top">
                            {kpi.targetText}
                          </td>
                          <td className="px-4 py-4 text-center align-top">
                            {kpi.id === "it-kpi-1" && selectedDept === "IT" ? (
                              <div 
                                onDoubleClick={() => window.open('/budget', '_blank')} 
                                className="space-y-1 cursor-pointer select-none text-left bg-surface border border-border p-2.5 rounded-xl hover:bg-surface-2/60 transition-colors shadow-sm" 
                                title="Đúp chuột để xem chi tiết Ngân sách IT"
                              >
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Thực chi: {budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0"}M / {budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0"}M</span>
                                  <span className="text-accent font-bold">{budgetData?.disbursementRate}%</span>
                                </div>
                                <Progress value={budgetData?.disbursementRate || 0} className="h-1.5 bg-muted border border-border rounded-full [&>div]:bg-accent" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">
                                  Vượt chi: {budgetData ? ((budgetData.overspent / (budgetData.totalPlanned || 1)) * 100).toFixed(2) : "0"}% / 5% (Đạt)
                                </div>
                              </div>
                            ) : kpi.id === "it-kpi-2" && selectedDept === "IT" ? (
                              <div className="space-y-1 text-left bg-surface border border-border p-2.5 rounded-xl shadow-sm">
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Tiến độ: 4/4 hoàn thành</span>
                                  <span className="text-emerald-600 font-bold">100%</span>
                                </div>
                                <Progress value={100} className="h-1.5 [&>div]:bg-emerald-500" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">ZNS/Email/SMS tự động hoạt động tốt</div>
                              </div>
                            ) : kpi.id === "it-kpi-3" && selectedDept === "IT" ? (
                              <div className="space-y-1 text-left bg-surface border border-border p-2.5 rounded-xl shadow-sm">
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Tiến độ: App Kho golive Q2</span>
                                  <span className="text-emerald-600 font-bold">100%</span>
                                </div>
                                <Progress value={100} className="h-1.5 [&>div]:bg-emerald-500" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">Dán nhãn LotNo & golive thành công</div>
                              </div>
                            ) : kpi.id === "it-kpi-4" && selectedDept === "IT" ? (
                              <div className="space-y-1 text-left bg-surface border border-border p-2.5 rounded-xl shadow-sm">
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Tiến độ: Thuật toán ML forecast</span>
                                  <span className="text-emerald-600 font-bold">100%</span>
                                </div>
                                <Progress value={100} className="h-1.5 [&>div]:bg-emerald-500" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">Đã bàn giao và nghiệm thu Q4</div>
                              </div>
                            ) : kpi.id === "it-kpi-5" && selectedDept === "IT" ? (
                              <div className="space-y-1 text-left bg-surface border border-border p-2.5 rounded-xl shadow-sm">
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Tiến độ: 2/3 khóa học đã học</span>
                                  <span className="text-amber-500 font-bold">67%</span>
                                </div>
                                <Progress value={66.7} className="h-1.5 [&>div]:bg-amber-500" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">Hoàn thành đề xuất & học phần cơ bản</div>
                              </div>
                            ) : kpi.id === "it-kpi-6" && selectedDept === "IT" ? (
                              <div className="space-y-1 text-left bg-surface border border-border p-2.5 rounded-xl shadow-sm">
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Tiến độ: 7/8 workflow hoạt động</span>
                                  <span className="text-emerald-600 font-bold">88%</span>
                                </div>
                                <Progress value={87.5} className="h-1.5 [&>div]:bg-emerald-500" />
                                <div className="text-[9px] text-muted-foreground font-bold mt-1">Hoàn thành đào tạo & 7 auto-flows golive</div>
                              </div>
                            ) : (
                              <div className="text-center font-bold text-slate-700">-</div>
                            )}
                          </td>
                          <td className={`px-4 py-4 text-center font-black align-top ${
                            kpi.pct >= 95 ? "text-emerald-600" :
                            kpi.pct >= 80 ? "text-amber-500" : "text-rose-500"
                          }`}>
                            {Math.round(kpi.pct)}%
                          </td>
                          <td className="px-4 py-4 text-center font-black text-amber-500 align-top">
                            {(kpi.score).toFixed(2)}%
                          </td>
                        </tr>

                        {/* Collapsible WBS Tasks lists underneath this KPI */}
                        {hasTasks && (
                          <tr key={`tasks-${kpi.id}`} className="bg-surface-2/30 border-b border-border">
                            <td colSpan={7} className="px-8 py-4">
                              <div className="space-y-3.5 text-left">
                                <div className="flex items-center justify-between border-b border-border/80 pb-2">
                                  <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                                    <ClipboardCheck className="h-4 w-4 text-accent" />
                                    Bảng phân rã công việc WBS ({kpiTasks.length} nhiệm vụ)
                                  </span>
                                  <Badge variant="outline" className="text-[9px] bg-background font-bold border-border text-muted-foreground px-2 py-0.5">
                                    Kỳ {selectedPeriod}
                                  </Badge>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                  {kpiTasks.map((task: any) => (
                                    <div key={task.id} className="bg-surface border border-border p-3.5 rounded-xl shadow-xs flex flex-col justify-between space-y-2.5">
                                      <div className="flex items-start justify-between gap-4">
                                        <div className="text-left font-sans">
                                          <div className="flex items-center gap-2">
                                            <span className="bg-slate-100 text-slate-700 font-extrabold text-[9px] px-1.5 py-0.5 rounded-md font-heading">
                                              {task.code}
                                            </span>
                                            <span className="text-xs font-bold text-primary">{task.title}</span>
                                          </div>
                                          <p className="text-[10px] text-muted-foreground mt-1.5 font-semibold">Sản phẩm bàn giao: {task.deliverable}</p>
                                          <p className="text-[9px] text-muted-foreground/80 mt-0.5">Phụ trách: {task.owner}</p>
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-center space-x-3 w-60">
                                        <Slider 
                                          value={[task.progress]} 
                                          min={0} 
                                          max={100} 
                                          step={5} 
                                          onValueChange={(vals) => handleTaskProgressChange(task.id, vals[0])}
                                          onValueCommit={(vals) => handleTaskProgressCommit(task.id, vals[0])}
                                          className="flex-1 accent-accent" 
                                        />
                                        <span className="text-xs font-mono font-bold text-accent w-8 text-right font-heading">
                                          {task.progress}%
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>"""

new_table_card_repl = """          {/* Grouped Collapsible Scorecard Cards */}
          <div className="space-y-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-primary flex items-center gap-2 font-heading">
                  <Activity className="h-4.5 w-4.5 text-accent" />
                  QUẢN LÝ KPI
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 font-sans">
                  Danh sách chi tiết mục tiêu & chỉ số BSC · Nhóm theo viễn cảnh · thu gọn / mở rộng · thêm hoặc xóa KPI
                </p>
              </div>
              <Button 
                onClick={() => setIsAddKpiOpen(true)}
                className="bg-primary hover:bg-primary/95 text-slate-100 font-heading text-xs px-3 h-8 shadow-sm rounded-lg flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm KPI
              </Button>
            </div>

            {perspectives.map((pers) => {
              const kpisInPers = scorecardResult.items.filter((k: any) => k.perspective === pers);
              if (kpisInPers.length === 0) return null;
              const totalWeight = kpisInPers.reduce((acc: number, curr: any) => acc + (curr.weight || 0), 0) * 100;

              return (
                <div key={pers} className="space-y-3">
                  <div className="bg-slate-50 border border-slate-200/50 rounded-xl px-4 py-2 flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold tracking-wider uppercase ${
                        pers === "Tài chính" ? "text-emerald-600" :
                        pers === "Khách hàng" ? "text-accent" :
                        pers === "Quy trình nội bộ" ? "text-violet-600" : "text-amber-500"
                      }`}>
                        {pers}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-semibold">
                        · {kpisInPers.length} KPI · Tổng trọng số {totalWeight.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {kpisInPers.map((kpi: any) => {
                      const isExpanded = expandedKpi === kpi.id;
                      return (
                        <div key={kpi.id} className="bg-surface border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden text-left">
                          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                            
                            {/* Left section: Collapse toggle, Code and Title */}
                            <div className="flex items-start space-x-3 flex-1 min-w-0">
                              <button 
                                type="button"
                                onClick={() => setExpandedKpi(isExpanded ? null : kpi.id)}
                                className="mt-1 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                              >
                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </button>
                              
                              <div className="flex-1 text-left min-w-0">
                                <div className="flex items-center flex-wrap gap-2">
                                  {/* Code badge */}
                                  <span className="bg-slate-900 text-slate-100 font-extrabold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-heading shrink-0">
                                    {kpi.code || kpi.id.replace("it-kpi-", "IT-").toUpperCase()}
                                  </span>
                                  
                                  {/* Title */}
                                  <h4 className="font-extrabold text-sm text-primary font-heading truncate">
                                    {kpi.objective}
                                  </h4>

                                  {/* Weight Badge */}
                                  <span className="bg-slate-100 text-slate-600 font-bold text-[10px] px-2.5 py-0.5 rounded-full shrink-0">
                                    Tỷ trọng {(kpi.weight * 100).toFixed(0)}%
                                  </span>
                                </div>
                                
                                {/* Description */}
                                <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed font-semibold font-sans">
                                  {kpi.name}
                                </p>
                              </div>
                            </div>

                            {/* Right section: Columns of data */}
                            <div className="flex flex-wrap items-center gap-6 xl:gap-8 text-xs shrink-0">
                              
                              {/* Chỉ tiêu */}
                              <div className="text-center min-w-20">
                                <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Chỉ tiêu</span>
                                <span className="font-extrabold text-slate-700 mt-1 block">{kpi.targetText}</span>
                              </div>

                              {/* Tiến độ thực tế & bar */}
                              <div className="text-left w-48">
                                <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Tiến độ</span>
                                <div className="mt-1.5 space-y-1">
                                  <div className="text-[10px] font-bold text-slate-700 truncate">
                                    {kpi.id === "it-kpi-1" && selectedDept === "IT" ? (
                                      `Thực chi: ${(budgetData?.actualSpent / 1000000).toFixed(1)}M / ${(budgetData?.totalPlanned / 1000000).toFixed(1)}M`
                                    ) : kpi.id === "it-kpi-2" && selectedDept === "IT" ? (
                                      "4/4 hạng mục hoàn thành"
                                    ) : kpi.id === "it-kpi-3" && selectedDept === "IT" ? (
                                      "Launching APP kho đúng hạn Q2"
                                    ) : kpi.id === "it-kpi-4" && selectedDept === "IT" ? (
                                      "6/6 hạng mục hoàn thành"
                                    ) : kpi.id === "it-kpi-5" && selectedDept === "IT" ? (
                                      "2/3 khóa học đã hoàn thành"
                                    ) : kpi.id === "it-kpi-6" && selectedDept === "IT" ? (
                                      "7/8 workflow đã go-live"
                                    ) : (
                                      `Đạt ${kpi.pct?.toFixed(0)}%`
                                    )}
                                  </div>
                                  <Progress 
                                    value={kpi.pct || 0} 
                                    className={`h-1.5 bg-muted rounded-full ${
                                      kpi.pct >= 95 ? "[&>div]:bg-emerald-500" :
                                      kpi.pct >= 80 ? "[&>div]:bg-amber-500" : "[&>div]:bg-rose-500"
                                    }`}
                                  />
                                </div>
                              </div>

                              {/* % Đạt */}
                              <div className="text-center min-w-16">
                                <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">% Đạt</span>
                                <span className={`font-black mt-1 block ${
                                  kpi.pct >= 95 ? "text-emerald-600" :
                                  kpi.pct >= 80 ? "text-amber-500" : "text-rose-500"
                                }`}>
                                  {Math.round(kpi.pct)}%
                                </span>
                              </div>

                              {/* Điểm quy đổi */}
                              <div className="text-center min-w-16">
                                <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Điểm</span>
                                <span className="font-black text-amber-500 mt-1 block">{(kpi.score).toFixed(2)}%</span>
                              </div>

                              {/* Actions */}
                              <div className="text-center min-w-10">
                                <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Thao tác</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteKpi(kpi.id)}
                                  className="mt-1 text-rose-500 hover:text-rose-700 cursor-pointer p-1 rounded hover:bg-rose-50 transition-colors"
                                >
                                  <Trash2 className="h-4.5 w-4.5" />
                                </button>
                              </div>

                            </div>
                          </div>

                          {/* Expanded evidence and tasks section */}
                          {isExpanded && (
                            <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                              <div className="flex flex-col gap-2 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                                    <FolderGit2 className="h-4 w-4 text-accent" />
                                    Thư mục minh chứng ({kpi.evidence?.length || 0})
                                  </span>
                                  
                                  <label className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-1 font-heading border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-3 py-1 rounded-lg transition-all shadow-sm shrink-0">
                                    <Plus className="h-3.5 w-3.5" />
                                    Thêm minh chứng
                                    <input 
                                      type="file" 
                                      accept="image/*" 
                                      className="hidden" 
                                      onChange={(e) => handleEvidenceUpload(kpi.id, e)} 
                                    />
                                  </label>
                                </div>

                                {kpi.evidence && kpi.evidence.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-3 mt-2">
                                    {kpi.evidence.map((ev: any, idx: number) => (
                                      <div 
                                        key={idx}
                                        className="relative group h-14 w-24 rounded-lg overflow-hidden border border-border bg-surface shrink-0 cursor-pointer shadow-sm"
                                        onClick={() => openLightbox(kpi.objective, kpi.evidence, idx, kpi.id)}
                                        title={`${ev.caption} (Đăng bởi: ${ev.author})`}
                                      >
                                        <img src={ev.src} alt={ev.caption} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] text-white font-bold">Xem</div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-[11px] text-muted-foreground italic font-medium mt-1 font-sans">
                                    Chưa có hình ảnh minh chứng được tải lên cho chỉ tiêu này.
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add KPI Modal */}
          <EnhancedDialog
            open={isAddKpiOpen}
            onOpenChange={setIsAddKpiOpen}
            title="Thêm chỉ số KPI mới"
            description="Tạo mục tiêu chiến lược và định nghĩa chỉ số đo lường hiệu suất BSC."
          >
            <FormContainer onSubmit={handleAddKpi}>
              <FormSection title="Thông tin cơ bản">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Viễn cảnh BSC">
                    <select 
                      name="perspective" 
                      required 
                      className="w-full h-10 px-3 border border-input rounded-lg bg-background text-sm outline-none focus:border-accent"
                    >
                      <option value="Tài chính">Tài chính</option>
                      <option value="Khách hàng">Khách hàng</option>
                      <option value="Quy trình nội bộ">Quy trình nội bộ</option>
                      <option value="Học hỏi & Phát triển">Học hỏi & Phát triển</option>
                    </select>
                  </FormField>
                  
                  <FormField label="Mục tiêu chiến lược (Objective)">
                    <Input name="objective" placeholder="VD: Nâng cao hạ tầng mạng" required />
                  </FormField>

                  <FormField label="Định nghĩa chỉ số KPI (Name)">
                    <Input name="kpiName" placeholder="VD: Tỷ lệ uptime thiết bị core đạt 99.9%" required />
                  </FormField>

                  <FormField label="Đơn vị tính">
                    <Input name="unit" placeholder="VD: %, Khóa học, Hệ thống" required />
                  </FormField>

                  <FormField label="Chỉ tiêu (Mục tiêu số lẻ)">
                    <Input name="target" type="number" step="any" placeholder="VD: 100 hoặc 8" required />
                  </FormField>

                  <FormField label="Chỉ tiêu hiển thị (Text)">
                    <Input name="targetText" placeholder="VD: 100% hoặc 8 workflow" required />
                  </FormField>

                  <FormField label="Trọng số KPI (%)">
                    <Input name="weight" type="number" min="0" max="100" placeholder="VD: 25" required />
                  </FormField>

                  <FormField label="Công thức tính quy đổi">
                    <Input name="formula" placeholder="VD: (Số giờ hoạt động / Tổng số giờ) * 100" required />
                  </FormField>
                </div>
              </FormSection>
              
              <div className="flex justify-end space-x-3 mt-6">
                <Button type="button" variant="outline" onClick={() => setIsAddKpiOpen(false)}>Hủy</Button>
                <Button type="submit">Lưu lại</Button>
              </div>
            </FormContainer>
          </EnhancedDialog>
        </div>"""

bsc = bsc.replace(table_card_pattern, new_table_card_repl)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc)

print("Redesigned scorecard and added modal dialog successfully!")
