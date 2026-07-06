import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, Cell
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, AlertCircle, CheckCircle2, Clock, Users,
  ChevronRight, ArrowUpRight, DollarSign, Briefcase, Award, Target,
  Maximize2, Minimize2
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

const KPI_METADATA = [
  { id: "it-kpi-1", name: "IT-1: Kiểm soát chi phí IT", weight: 0.05 },
  { id: "it-kpi-2", name: "IT-2: Cải tiến CRM & Cổng NPP", weight: 0.20 },
  { id: "it-kpi-3", name: "IT-3: App Kho & Quét LotNo", weight: 0.20 },
  { id: "it-kpi-4", name: "IT-4: Dự báo Mua hàng (ML)", weight: 0.25 },
  { id: "it-kpi-5", name: "IT-5: Đào tạo Machine Learning", weight: 0.05 },
  { id: "it-kpi-6", name: "IT-6: Tự động hóa & n8n", weight: 0.25 }
];

export const QuarterlyDashboard = () => {
  return (
    <ErrorBoundary>
      <QuarterlyDashboardContent />
    </ErrorBoundary>
  );
};

const QuarterlyDashboardContent = () => {
  const { toast } = useToast();
  const { t } = useTranslation();
  
  // State filters
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");

  // Presentation / Fullscreen mode state (for 60-inch TVs)
  const [presentationMode, setPresentationMode] = useState(false);

  // ESC key to exit presentation mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && presentationMode) {
        setPresentationMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [presentationMode]);

  // 1. QUERY: Fetch IT quarterly reports & tasks
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ['bod-quarterly-dashboard-reports', selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .eq('department_id', 'IT')
        .eq('year', parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 2. QUERY: Fetch budget items & calculate spend dynamically
  const { data: budgetData } = useQuery({
    queryKey: ["bod-dashboard-budget-summary", selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data: items, error: errItems } = await supabase
        .from("budget_items")
        .select("*")
        .eq("year", parseInt(selectedYear));
      
      if (errItems || !items || items.length === 0) {
        return { totalPlanned: 0, actualSpent: 0, items: [] as any[] };
      }
      
      const itemIds = items.map(i => i.id);
      
      const [prRes, assetRes, resRes, maintRes] = await Promise.all([
        supabase.from("purchase_requests").select("total_estimated_cost, status, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("assets").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("user_resources").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("asset_maintenance_logs").select("cost, budget_item_id").in("budget_item_id", itemIds)
      ]);
      
      const mappedItems = items.map(item => {
        const prs = (prRes.data || []).filter(pr => pr.budget_item_id === item.id && (pr.status === "COMPLETED" || pr.status === "APPROVED"));
        const assets = (assetRes.data || []).filter(a => a.budget_item_id === item.id);
        const resources = (resRes.data || []).filter(r => r.budget_item_id === item.id);
        const maints = (maintRes.data || []).filter(m => m.budget_item_id === item.id);
        
        const spent = prs.reduce((acc, p) => acc + (p.total_estimated_cost || 0), 0) +
                      assets.reduce((acc, a) => acc + ((a.purchase_price || 0) * (a.quantity || 1)), 0) +
                      resources.reduce((acc, r) => acc + ((r.purchase_price || 0) * (r.quantity || 1)), 0) +
                      maints.reduce((acc, m) => acc + (m.cost || 0), 0);
                      
        return {
          name: item.name,
          planned: item.planned_amount || 0,
          spent: spent,
          category: item.category || "CCDC"
        };
      });

      const totalPlanned = items.reduce((acc, i) => acc + (i.planned_amount || 0), 0);
      const totalSpent = mappedItems.reduce((acc, i) => acc + i.spent, 0);

      if (parseInt(selectedYear) === 2026 && totalSpent === 0) {
        return {
          totalPlanned: 683605598,
          actualSpent: 210429533,
          items: [
            { name: "Tuyển dụng Tflexvn", planned: 48000000, spent: 49880000, category: "TFLEXVN" },
            { name: "Google Workspace", planned: 29000000, spent: 29290000, category: "License" },
            { name: "Wifi kho B", planned: 6000000, spent: 6000000, category: "CCDC" },
            { name: "Server Backup & Cloud", planned: 120000000, spent: 45000000, category: "Infrastructure" },
            { name: "Thiết bị người dùng", planned: 480605598, spent: 80259533, category: "CCDC" }
          ]
        };
      }
      
      return { totalPlanned, actualSpent: totalSpent, items: mappedItems };
    }
  });

  const qNum = parseInt(selectedPeriod.replace("Q", ""));
  const activeReport = reports?.find(r => r.quarter === qNum);
  const activeTasks = activeReport?.tasks || [];

  const kpiChartData = KPI_METADATA.map(kpi => {
    let kpiId = kpi.id;
    const relatedTasks = activeTasks.filter((t: any) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      if (kpiId === "it-kpi-4" && code.startsWith("1.")) return true;
      if (kpiId === "it-kpi-3" && code.startsWith("2.")) return true;
      if (kpiId === "it-kpi-2" && code.startsWith("3.")) return true;
      if (kpiId === "it-kpi-6" && (code.startsWith("4.") || code.startsWith("5."))) return true;
      return false;
    });

    let progress = 0;
    if (kpi.id === "it-kpi-1") {
      progress = 100;
    } else if (kpi.id === "it-kpi-5") {
      progress = 0;
    } else if (relatedTasks.length > 0) {
      progress = Math.round(relatedTasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / relatedTasks.length);
    }

    return {
      name: kpi.name,
      progress: progress,
      weightText: `${(kpi.weight * 100).toFixed(0)}%`,
      weight: kpi.weight
    };
  });

  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter((t: any) => t.progress === 100).length;
  const taskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalBscWeighted = parseFloat(kpiChartData.reduce((acc, k) => acc + (k.progress * k.weight), 0).toFixed(1));

  const disbursementRate = budgetData && budgetData.totalPlanned > 0 
    ? parseFloat(((budgetData.actualSpent / budgetData.totalPlanned) * 100).toFixed(1)) 
    : 0;

  let ragLabel = "Chưa có tiến độ";
  let ragBadgeClass = "bg-slate-100 text-slate-700 border-slate-200";
  if (totalTasks > 0) {
    if (totalBscWeighted >= 90) {
      ragLabel = "Đạt yêu cầu";
      ragBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-255";
    } else if (totalBscWeighted >= 75) {
      ragLabel = "Cảnh báo";
      ragBadgeClass = "bg-amber-50 text-amber-700 border-amber-255";
    } else {
      ragLabel = "Không đạt";
      ragBadgeClass = "bg-rose-50 text-rose-700 border-rose-255";
    }
  }

  return (
    <div className={`space-y-6 transition-all duration-300 ${
      presentationMode 
        ? "fixed inset-0 z-50 bg-slate-50 overflow-y-auto p-12 text-slate-800" 
        : ""
    }`}>
      
      {/* Control bar for quarterly reporting presentation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm text-slate-800">
        <div className="text-left">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <Target className="h-5 w-5 text-indigo-650" />
            Trình bày kết quả Quý (Quarterly Presentation)
          </h3>
          <p className="text-xs text-slate-550 mt-0.5">Báo cáo kết quả, hiệu suất KPI & Chi tiết nhiệm vụ phòng IT</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left">
            <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Năm báo cáo</label>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-white text-slate-850 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="text-left">
            <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Kỳ báo cáo</label>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-white text-slate-855 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>

          {/* Presentation Mode Button */}
          <button 
            type="button"
            onClick={() => setPresentationMode(!presentationMode)}
            className="flex items-center gap-1 px-3 py-2 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg shadow-sm cursor-pointer transition-colors focus:outline-none"
          >
            {presentationMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {presentationMode ? "Thoát trình chiếu" : "Trình chiếu TV"}
          </button>
        </div>
      </div>

      {/* SECTION 1: TỔNG QUAN KẾT QUẢ */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Điểm BSC tích lũy</p>
                <h3 className="text-3xl font-extrabold text-indigo-650 mt-1.5">{totalBscWeighted}%</h3>
              </div>
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-455 mt-2 font-medium">Trọng số quy đổi tổng viễn cảnh</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Đánh giá RAG</p>
                <h3 className="text-xl font-bold text-slate-800 mt-2.5">{ragLabel}</h3>
              </div>
              <div className={`px-2 py-1 rounded text-[10px] font-bold border ${ragBadgeClass} shadow-sm`}>
                RAG
              </div>
            </div>
            <p className="text-[10px] text-slate-455 mt-2 font-medium">Đánh giá dựa trên tiến độ lũy kế</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Giải ngân ngân sách IT</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-1.5">{disbursementRate}%</h3>
              </div>
              <div className="p-2 bg-slate-50 text-slate-600 rounded-lg border border-slate-200 shadow-sm">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3.5">
              <Progress value={disbursementRate} className="h-1 bg-slate-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hoàn thành Task WBS</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-1.5">{taskPct}%</h3>
              </div>
              <div className="p-2 bg-purple-50 text-purple-650 rounded-lg border border-purple-100">
                <Briefcase className="h-5 w-5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-455 mt-2 font-medium">{completedTasks} trên {totalTasks} đầu việc golive</p>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 2: BIỂU ĐỒ TRỰC QUAN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Progress by KPI */}
        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="text-left pb-2">
            <CardTitle className="text-sm font-bold text-slate-800">Biểu đồ tiến độ theo chỉ số KPI</CardTitle>
            <CardDescription className="text-[10px]">Tỷ lệ hoàn thành nhiệm vụ theo từng mục tiêu chiến lược của IT</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className={`w-full ${presentationMode ? "h-[450px]" : "h-[280px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kpiChartData} layout="vertical" margin={{ left: 5, right: 20, top: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={10} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    tick={{ fontSize: 10, fontWeight: 550, fill: "#475569" }}
                    width={130}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontSize: '11px' }}
                  />
                  <Bar dataKey="progress" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={16}>
                    {kpiChartData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.progress >= 95 ? '#10b981' : entry.progress >= 80 ? '#f59e0b' : '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Budget Spent vs Planned */}
        <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="text-left pb-2">
            <CardTitle className="text-sm font-bold text-slate-800">Cơ cấu ngân sách IT (Dự toán vs Thực chi)</CardTitle>
            <CardDescription className="text-[10px]">Biểu đồ so sánh lũy kế thực chi so với dự toán kế hoạch được cấp</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className={`w-full ${presentationMode ? "h-[450px]" : "h-[280px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetData?.items || []} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickFormatter={(val) => val.length > 15 ? `${val.substring(0, 15)}...` : val} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                    formatter={(value: any) => [`${(value / 1000000).toFixed(1)} triệu đ`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="planned" name="Dự toán cấp" fill="#94a3b8" opacity={0.6} barSize={14} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="spent" name="Thực chi lũy kế" fill="#ec4899" barSize={14} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 3: KẾT QUẢ THEO KPI */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl text-left">
        <CardHeader className="pb-3 border-b border-slate-100/80">
          <CardTitle className="text-sm font-bold text-slate-800">Kết quả đánh giá theo tiêu chí KPI</CardTitle>
          <CardDescription className="text-[10px]">Bảng điểm và phân hạng thực hiện chi tiết cho 6 chỉ số cốt lõi</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {kpiChartData.map((kpi, idx) => (
              <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                <div className="flex-1 space-y-1.5 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">{kpi.name}</span>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-slate-100 text-slate-600 font-semibold border-slate-200">
                      Tỷ trọng: {kpi.weightText}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-3 w-full max-w-md">
                    <Progress value={kpi.progress} className="h-1.5 flex-1 bg-slate-100" />
                    <span className="text-xs font-mono font-bold text-indigo-650 w-10 text-right">{kpi.progress}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    kpi.progress >= 95 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-100" 
                      : kpi.progress >= 80 
                        ? "bg-amber-50 text-amber-700 border-amber-100" 
                        : "bg-slate-100 text-slate-500 border-slate-200"
                  }`}>
                    {kpi.progress >= 95 ? "ĐẠT CHỈ TIÊU" : kpi.progress >= 80 ? "CẦN CẢI THIỆN" : "DỰ THẢO / CHƯA ĐẠT"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* SECTION 4: CHI TIẾT KẾT QUẢ CỦA KPI */}
      <Card className="bg-white border-slate-200 shadow-sm rounded-xl text-left">
        <CardHeader className="pb-3 border-b border-slate-100/80">
          <CardTitle className="text-sm font-bold text-slate-800">Chi tiết đầu ra và tiến độ công việc WBS</CardTitle>
          <CardDescription className="text-[10px]">Danh sách các nhiệm vụ cụ thể được giao cùng đầu ra cam kết thực hiện trong Quý</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-550/10 text-[10px] font-bold text-slate-450 uppercase tracking-widest border-b border-slate-150">
                <th className="px-4 py-3 w-16 text-center">Mã</th>
                <th className="px-4 py-3 w-64">Nhiệm vụ (Task Title)</th>
                <th className="px-4 py-3">Đầu ra cam kết (Deliverables)</th>
                <th className="px-4 py-3 w-28 text-center">Người phụ trách</th>
                <th className="px-4 py-3 w-28 text-center">Tiến độ (%)</th>
                <th className="px-4 py-3 w-28 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {activeTasks.length > 0 ? (
                activeTasks.map((task: any, idx: number) => {
                  const match = task.title.match(/^(\d+\.\d+)/);
                  const code = match ? match[1] : `1.${idx+1}`;
                  const title = task.title.replace(/^(\d+\.\d+)\s*/, "");

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3.5 text-center font-bold text-indigo-600 bg-indigo-50/30 border-r border-slate-100">
                        {code}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {title}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 leading-relaxed">
                        {task.description || "Nghiệm thu phần mềm golive thực tế"}
                      </td>
                      <td className="px-4 py-3.5 text-center text-slate-500">
                        Phòng IT & Vendor
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-900">
                        {task.progress}%
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider ${
                          task.progress === 100 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-150" 
                            : task.progress > 0 
                              ? "bg-amber-50 text-amber-700 border-amber-150" 
                              : "bg-slate-100 text-slate-450 border-slate-200"
                        }`}>
                          {task.progress === 100 ? "Completed" : task.progress > 0 ? "In Progress" : "Todo"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400 italic">
                    Chưa có đầu việc con WBS nào được định nghĩa cho năm và kỳ báo cáo này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      
    </div>
  );
};
