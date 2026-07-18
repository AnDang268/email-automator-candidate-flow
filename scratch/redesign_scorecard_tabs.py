import os

# 1. Update BODReport.tsx
bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    bod = f.read()

# Add Recharts imports to BODReport.tsx
recharts_import = """import {
  ResponsiveContainer as RechartsContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from "recharts";"""

if "ResponsiveContainer as RechartsContainer" not in bod:
    bod = recharts_import + "\n" + bod

# Replace Tab 2 and Tab 3 components
old_tab_bsc = """          <TabsContent value="bsc" className="mt-0">
            <BscInteractiveDashboard 
              searchQuery={searchQuery}
              presentationMode={presentationMode}
              setPresentationMode={setPresentationMode}
              exportPdfTrigger={exportPdfTrigger}
              exportPptxTrigger={exportPptxTrigger}
            />
          </TabsContent>"""

new_tab_bsc = """          <TabsContent value="bsc" className="mt-0">
            <BscInteractiveDashboard 
              searchQuery={searchQuery}
              presentationMode={presentationMode}
              setPresentationMode={setPresentationMode}
              exportPdfTrigger={exportPdfTrigger}
              exportPptxTrigger={exportPptxTrigger}
              initialView="map"
            />
          </TabsContent>"""

bod = bod.replace(old_tab_bsc, new_tab_bsc)

old_tab_manage = """          <TabsContent value="manage" className="mt-0">
            {showManagerView ? (
              <ManagerReportView />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedManagerDesc')}</p>
              </div>
            )}
          </TabsContent>"""

new_tab_manage = """          <TabsContent value="manage" className="mt-0">
            {showManagerView ? (
              <BscInteractiveDashboard 
                searchQuery={searchQuery}
                presentationMode={presentationMode}
                setPresentationMode={setPresentationMode}
                exportPdfTrigger={exportPdfTrigger}
                exportPptxTrigger={exportPptxTrigger}
                initialView="scorecard"
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
              </div>
            )}
          </TabsContent>"""

bod = bod.replace(old_tab_manage, new_tab_manage)

# Replace History Tab content with the beautiful line chart
old_history_tab = """          <TabsContent value="history" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.reportHistory')}</CardTitle>
                <CardDescription>{t('reports.viewPastReports')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-10 text-muted-foreground italic">
                  {t('reports.noHistoryData')}
                </div>
              </CardContent>
            </Card>
          </TabsContent>"""

new_history_tab = """          <TabsContent value="history" className="mt-0">
            <Card className="border border-border bg-surface shadow-sm rounded-xl">
              <CardHeader className="text-left font-heading border-b border-border py-4 px-6">
                <span className="eyebrow block">DIỄN BIẾN ĐIỂM BSC</span>
                <CardTitle className="text-sm font-bold mt-1 text-primary">Lịch sử điểm số qua các quý</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 pb-4">
                <div className="h-96 w-full">
                  <RechartsContainer width="100%" height="100%">
                    <LineChart 
                      data={[
                        { name: "Q1/25", score: 67 },
                        { name: "Q2/25", score: 74 },
                        { name: "Q3/25", score: 79 },
                        { name: "Q4/25", score: 82 },
                        { name: "Q1/26", score: 85 },
                        { name: "Q2/26", score: 88 },
                        { name: "Q3/26", score: 91 },
                        { name: "Q4/26", score: 95 }
                      ]} 
                      margin={{ top: 20, right: 30, left: 0, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))", fontWeight: 600 }}
                        axisLine={{ stroke: "hsl(var(--border))" }}
                        tickLine={false}
                      />
                      <YAxis 
                        domain={[50, 100]}
                        ticks={[50, 65, 80, 95, 100]}
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))", fontWeight: 600 }}
                        axisLine={{ stroke: "hsl(var(--border))" }}
                        tickLine={false}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <ChartTooltip 
                        formatter={(value) => [`${value}%`, "Điểm BSC"]}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                          fontWeight: 600
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="score" 
                        stroke="#0F1B3D" 
                        strokeWidth={3}
                        activeDot={{ r: 6, fill: "#C9A84C", stroke: "#0F1B3D", strokeWidth: 2 }}
                        dot={{ r: 4, fill: "#C9A84C", stroke: "#0F1B3D", strokeWidth: 1.5 }}
                      />
                    </LineChart>
                  </RechartsContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>"""

bod = bod.replace(old_history_tab, new_history_tab)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(bod)

print("Updated BODReport.tsx tabs and history chart successfully!")


# 2. Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# Add EnhancedDialog import if not there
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

# Update BscDashboardProps and BscInteractiveDashboard signature to accept initialView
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

# Replace activeView state initialization and add sync effect
old_view_state = '  const [activeView, setActiveView] = useState<"scorecard" | "map">("scorecard");'
new_view_state = """  const [activeView, setActiveView] = useState<"scorecard" | "map">(initialView || "scorecard");
  const [isAddKpiOpen, setIsAddKpiOpen] = useState(false);

  // Sync activeView with tab triggers
  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);"""

bsc = bsc.replace(old_view_state, new_view_state)

# Add handleAddKpi and handleDeleteKpi functions inside BscInteractiveDashboard
old_lightbox_fn = """  const openLightbox = (kpiName: string, evidenceList: any[], idx: number, kpiId: string) => {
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

bsc = bsc.replace(old_lightbox_fn, new_handlers)

# Replace the entire Table Card with perspective-grouped scorecard
old_table_card_anchor = """          {/* Table Card */}
          <div className="card-executive bg-surface border border-border shadow-sm overflow-hidden rounded-xl text-left">"""

# Let's search from old_table_card_anchor to the end of the Table Card in BscInteractiveDashboard.tsx
# The Table Card ends before:
#             </div>
#           </div>
#         )}
# 
#       </div>
#     );
#   }
# 
#   return (

# Let's write the new collapsible scorecard JSX
new_scorecard_jsx = """          {/* Grouped Collapsible Scorecard Cards */}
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
"""

# Let's inspect where Table Card starts and ends in BscInteractiveDashboard.tsx to replace it correctly.
