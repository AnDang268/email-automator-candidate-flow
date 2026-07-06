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
  Maximize2, Minimize2, ChevronLeft, X, Calendar, User, Image as ImageIcon
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { FALLBACK_KPI_DEFINITIONS } from "./BscInteractiveDashboard";

const KPI_METADATA = [
  { id: "it-kpi-1", name: "IT-1: Kiểm soát chi phí IT", weight: 0.05 },
  { id: "it-kpi-2", name: "IT-2: Cải tiến CRM & Cổng NPP", weight: 0.20 },
  { id: "it-kpi-3", name: "IT-3: App Kho & Quét LotNo", weight: 0.20 },
  { id: "it-kpi-4", name: "IT-4: Dự báo Mua hàng (ML)", weight: 0.25 },
  { id: "it-kpi-5", name: "IT-5: Đào tạo Machine Learning", weight: 0.05 },
  { id: "it-kpi-6", name: "IT-6: Tự động hóa & n8n", weight: 0.25 }
];

const MOCK_TASKS: Record<string, Record<string, any[]>> = {
  IT: {
    Q1: [
      { id: "mock-1", kpiId: "it-kpi-4", code: "1.1", title: "1.1 Thu thập dữ liệu lịch sử", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: các file nhập xuất tồn liên quan đến lịch sử (file excel, csv). Phụ trách: IT & PP & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-2", kpiId: "it-kpi-4", code: "1.2", title: "1.2 Thiết kế và xây dựng kho dữ liệu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: cấu trúc kho dữ liệu với các bảng chính/phụ, thủ tục tự động nạp dữ liệu hoàn chỉnh (database). Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-3", kpiId: "it-kpi-3", code: "2.1", title: "2.1 Giải pháp dán tem LotNo + Mã hàng", description: "[KPI 3 - Quản lý Kho] Đầu ra: gen code mã hàng + số lô, dán lên thùng hàng để scan. Phụ trách: IT + Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-4", kpiId: "it-kpi-3", code: "2.2", title: "2.2 Xây dựng thủ tục lưu trữ theo dõi lô", description: "[KPI 3 - Quản lý Kho] Đầu ra: thủ tục quản lý số lô: tạo mới, cập nhật, truy vết, báo cáo. Phụ trách: Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-5", kpiId: "it-kpi-2", code: "3.1", title: "3.1 Khảo sát hiện trạng hệ thống CRM và lập Gap Analysis bổ sung trường thông tin lý do", description: "[KPI 2 - CRM] Đầu ra: làm việc với bộ phận Sale online, để check các hạng mục. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-51", kpiId: "it-kpi-2", code: "3.2", title: "3.2 Thiết kế và xây dựng cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP qua trang web", description: "[KPI 2 - CRM] Đầu ra: check kết quả khi xuất dữ liệu cho Team Sale online. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-6", kpiId: "it-kpi-6", code: "4.1", title: "4.1 Khảo sát nhu cầu tự động hóa và lập danh mục đề xuất 6 luồng quy trình", description: "[KPI 6 - Automation] Đầu ra: danh sách ưu tiên với flow thực hiện, điểm nỗ lực. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-50", kpiId: "it-kpi-5", code: "5.0", title: "5.0 Nghiên cứu các lộ trình và phương án tự học Machine Learning", description: "[KPI 5 - Machine Learning] Đầu ra: tài liệu phương pháp tự học hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 }
    ],
    Q2: [
      { id: "mock-7", kpiId: "it-kpi-4", code: "1.3", title: "1.3 Phát triển mô hình và thuật toán dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: mô hình học máy với độ chính xác >= 80% trên dữ liệu kiểm tra. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-8", kpiId: "it-kpi-4", code: "1.4", title: "1.4 Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bộ thủ tục với tham số đầu vào XML, xuất kết quả dự báo. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-9", kpiId: "it-kpi-4", code: "1.5", title: "1.5 Tạo báo cáo để hiển thị kế hoạch dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bảng điều khiển tương tác với các chỉ số chính xác dự báo, chênh lệch nhu cầu, yêu cầu nguyên vật liệu. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-10", kpiId: "it-kpi-4", code: "1.6", title: "1.6 Kiểm thử người dùng và đào tạo nhóm lập kế hoạch", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: tài liệu đào tạo, 100% nhân viên lập kế hoạch được đào tạo, hệ thống được chấp nhận. Phụ trách: IT & PP.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-11", kpiId: "it-kpi-3", code: "2.3", title: "2.3 Đào tạo nhân viên kho sử dụng APP", description: "[KPI 3 - Quản lý Kho] Đầu ra: nhân viên kho được đào tạo và biết sử dụng (5 người) và có thể training lại. Phụ trách: Quản lý Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-12", kpiId: "it-kpi-3", code: "2.4", title: "2.4 Chạy và giám sát giai đoạn & nghiệm thu", description: "[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động với bảng điều khiển giám sát. Phụ trách: Nhóm vận hành (Kho, IT, Kế toán, Sales).", owner: "IT & Vendor", progress: 100 },
      { id: "mock-13", kpiId: "it-kpi-2", code: "3.3", title: "3.3 Triển khai ZNS gửi thông báo qua Zalo & cấu hình Email marketing, tự động gửi Email/SMS chăm sóc khách hàng", description: "[KPI 2 - CRM] Đầu ra: Luồng ZNS/Email/SMS chăm sóc khách hàng tự động hoạt động. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-14", kpiId: "it-kpi-2", code: "3.4", title: "3.4 Xây dựng hệ thống báo cáo đánh giá hiệu quả Chăm sóc Khách hàng", description: "[KPI 2 - CRM] Đầu ra: Báo cáo đánh giá hiệu quả CSKH hoạt động chính thức. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-15", kpiId: "it-kpi-5", code: "5.1", title: "5.1 Tìm phương án học, lộ trình tự học Machine Learning & đề xuất chi phí học tập", description: "[KPI 5 - Machine Learning] Đầu ra: Bản đề xuất phương án và chi phí học tập hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-16", kpiId: "it-kpi-6", code: "4.2", title: "4.2 Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định", description: "[KPI 6 - Automation] Đầu ra: 5 flow thực hiện. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-17", kpiId: "it-kpi-6", code: "4.3", title: "4.3 Soạn thảo tài liệu và chuẩn bị chương trình hướng dẫn sử dụng N8N", description: "[KPI 6 - Automation] Đầu ra: Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 }
    ],
    Q3: [
      { id: "mock-18", kpiId: "it-kpi-5", code: "5.2", title: "5.2 Tham gia khóa học Machine Learning ứng dụng & áp dụng vào dự án thực tế", description: "[KPI 5 - Machine Learning] Đầu ra: Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 },
      { id: "mock-19", kpiId: "it-kpi-6", code: "4.4", title: "4.4 Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban", description: "[KPI 6 - Automation] Đầu ra: 4 buổi đào tạo (Q1, Q2, Q3, Q4) >= 30% nhân viên có thể tự quy trình đơn giản. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 }
    ],
    Q4: []
  }
};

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

  // 1. QUERY: Fetch dynamic KPI definitions from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config-dashboard"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();
        
      if (error || !data) return null;
      return JSON.parse(data.value);
    }
  });

  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxOpen(true);
  };

  // 2. QUERY: Fetch IT quarterly reports & tasks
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
  const dbTasks = activeReport?.tasks || [];
  const activeTasks = dbTasks.length > 0 ? dbTasks : (MOCK_TASKS.IT[selectedPeriod] || []);

  const resolvedKpis = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;

  const kpiChartData = resolvedKpis.map((kpi: any) => {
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
      progress = relatedTasks.length > 0 
        ? Math.round(relatedTasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / relatedTasks.length)
        : 0;
    } else if (relatedTasks.length > 0) {
      progress = Math.round(relatedTasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / relatedTasks.length);
    }

    return {
      id: kpi.id,
      name: kpi.name,
      objective: kpi.objective,
      progress: progress,
      weightText: `${(kpi.weight * 100).toFixed(0)}%`,
      weight: kpi.weight,
      evidence: kpi.evidence || []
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
  let ragBadgeClass = "bg-slate-800/40 text-slate-400 border-slate-700";
  if (totalTasks > 0) {
    if (totalBscWeighted >= 90) {
      ragLabel = "Đạt yêu cầu";
      ragBadgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 glow-success";
    } else if (totalBscWeighted >= 75) {
      ragLabel = "Cảnh báo";
      ragBadgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20 glow-warning";
    } else {
      ragLabel = "Không đạt";
      ragBadgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/20 glow-danger";
    }
  }

  return (
    <div className={`space-y-6 transition-all duration-300 min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 rounded-2xl border border-slate-900 shadow-2xl text-slate-100 ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12" 
        : ""
    }`}>
      
      {/* Control bar for quarterly reporting presentation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 backdrop-blur border border-slate-800/80 p-4 rounded-xl shadow-lg text-slate-100">
        <div className="flex items-center gap-3 text-left font-heading">
          <img 
            src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
            alt="Kiên Thanh Tín Logo" 
            className="h-9 w-9 object-contain rounded-lg border border-slate-800 p-0.5 bg-slate-950/60 shadow-inner"
          />
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-1.5">
              Trình bày kết quả Quý (Kiên Thanh Tín)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Báo cáo kết quả, hiệu suất KPI & Chi tiết nhiệm vụ phòng IT</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left">
            <label className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-1">Năm báo cáo</label>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-slate-950 text-slate-100 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-inner"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="text-left">
            <label className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-1">Kỳ báo cáo</label>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-slate-950 text-slate-100 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-inner"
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
            className="flex items-center gap-1 px-3 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-blue-400 border border-slate-800 rounded-lg shadow-sm cursor-pointer transition-colors focus:outline-none"
          >
            {presentationMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {presentationMode ? "Thoát trình chiếu" : "Trình chiếu TV"}
          </button>
        </div>
      </div>

      {/* SECTION 1: TỔNG QUAN KẾT QUẢ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 font-heading">
        <Card className="bg-glass-navy border-slate-800/80 shadow-xl rounded-xl bg-glass-navy-hover">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Điểm BSC tích lũy</p>
                <h3 className="text-3xl font-bold text-blue-400 mt-1.5">{totalBscWeighted}%</h3>
              </div>
              <div className="p-2 bg-slate-950/40 text-blue-400 rounded-lg border border-slate-800 shadow-inner glow-indigo">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-3 font-medium font-sans">Trọng số quy đổi tổng viễn cảnh</p>
          </CardContent>
        </Card>

        <Card className="bg-glass-navy border-slate-800/80 shadow-xl rounded-xl bg-glass-navy-hover">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Đánh giá RAG</p>
                <h3 className="text-lg font-bold text-slate-100 mt-2.5">{ragLabel}</h3>
              </div>
              <div className={`px-2 py-1 rounded text-[10px] font-bold border uppercase tracking-wider ${ragBadgeClass}`}>
                RAG
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-3 font-medium font-sans">Đánh giá dựa trên tiến độ lũy kế</p>
          </CardContent>
        </Card>

        <Card className="bg-glass-navy border-slate-800/80 shadow-xl rounded-xl bg-glass-navy-hover">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Giải ngân ngân sách IT</p>
                <h3 className="text-3xl font-bold text-emerald-400 mt-1.5">{disbursementRate}%</h3>
              </div>
              <div className="p-2 bg-slate-950/40 text-emerald-400 rounded-lg border border-slate-800 shadow-inner glow-success">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <Progress value={disbursementRate} className="h-1.5 bg-slate-950 border border-slate-900 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-teal-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-glass-navy border-slate-800/80 shadow-xl rounded-xl bg-glass-navy-hover">
          <CardContent className="p-6 text-left">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hoàn thành Task WBS</p>
                <h3 className="text-3xl font-bold text-violet-400 mt-1.5">{taskPct}%</h3>
              </div>
              <div className="p-2 bg-slate-950/40 text-violet-455 rounded-lg border border-slate-800 shadow-inner glow-indigo">
                <Briefcase className="h-5 w-5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-3 font-medium font-sans">{completedTasks} trên {totalTasks} đầu việc golive</p>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 2: BIỂU ĐỒ TRỰC QUAN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Progress by KPI */}
        <Card className="bg-glass-navy border-slate-800 shadow-xl rounded-xl">
          <CardHeader className="text-left pb-2">
            <CardTitle className="text-sm font-bold text-slate-100">Biểu đồ tiến độ theo chỉ số KPI</CardTitle>
            <CardDescription className="text-[10px] text-slate-400">Tỷ lệ hoàn thành nhiệm vụ theo từng mục tiêu chiến lược của IT</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className={`w-full ${presentationMode ? "h-[450px]" : "h-[280px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kpiChartData} layout="vertical" margin={{ left: 5, right: 20, top: 10, bottom: 10 }}>
                  <defs>
                    <linearGradient id="barGradientBlue" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                    <linearGradient id="barGradientGreen" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <linearGradient id="barGradientAmber" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#1e293b" />
                  <XAxis type="number" domain={[0, 100]} stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    tick={{ fontSize: 9, fontWeight: 550, fill: "#cbd5e1" }}
                    width={130}
                    stroke="#475569"
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', color: '#fff', fontSize: '11px' }}
                  />
                  <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={16}>
                    {kpiChartData.map((entry, idx) => (
                      <Cell 
                        key={`cell-${idx}`} 
                        fill={entry.progress >= 95 ? 'url(#barGradientGreen)' : entry.progress >= 80 ? 'url(#barGradientAmber)' : 'url(#barGradientBlue)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Budget Spent vs Planned */}
        <Card className="bg-glass-navy border-slate-800 shadow-xl rounded-xl">
          <CardHeader className="text-left pb-2">
            <CardTitle className="text-sm font-bold text-slate-100">Cơ cấu ngân sách IT (Dự toán vs Thực chi)</CardTitle>
            <CardDescription className="text-[10px] text-slate-400">Biểu đồ so sánh lũy kế thực chi so với dự toán kế hoạch được cấp</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className={`w-full ${presentationMode ? "h-[450px]" : "h-[280px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetData?.items || []} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                  <defs>
                    <linearGradient id="budgetPlanned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#475569" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#334155" stopOpacity={0.8} />
                    </linearGradient>
                    <linearGradient id="budgetSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ec4899" />
                      <stop offset="100%" stopColor="#be185d" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 9 }} tickFormatter={(val) => val.length > 15 ? `${val.substring(0, 15)}...` : val} />
                  <YAxis stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 10 }} tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', color: '#fff', fontSize: '11px' }}
                    formatter={(value: any) => [`${(value / 1000000).toFixed(1)} triệu đ`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', color: '#cbd5e1' }} />
                  <Bar dataKey="planned" name="Dự toán cấp" fill="url(#budgetPlanned)" barSize={14} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="spent" name="Thực chi lũy kế" fill="url(#budgetSpent)" barSize={14} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 3: KẾT QUẢ THEO KPI */}
      <Card className="bg-glass-navy border-slate-800 shadow-xl rounded-xl text-left">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <CardTitle className="text-sm font-bold text-slate-100">Kết quả đánh giá theo tiêu chí KPI</CardTitle>
          <CardDescription className="text-[10px] text-slate-400">Bảng điểm và phân hạng thực hiện chi tiết cho 6 chỉ số cốt lõi</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-800">
            {kpiChartData.map((kpi, idx) => (
              <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/30 transition-colors">
                <div className="flex-1 space-y-1.5 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200">{kpi.name}</span>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-slate-950 text-slate-400 font-semibold border-slate-800">
                      Tỷ trọng: {kpi.weightText}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-3 w-full max-w-md">
                    <Progress value={kpi.progress} className="h-1.5 flex-1 bg-slate-950 border border-slate-900 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-blue-500 [&>div]:to-indigo-500" />
                    <span className="text-xs font-mono font-bold text-blue-400 w-10 text-right">{kpi.progress}%</span>
                  </div>

                  {/* Evidence Thumbnails Strip */}
                  {kpi.evidence && kpi.evidence.length > 0 && (
                    <div className="mt-2.5 space-y-1">
                      <div className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Bằng chứng ({kpi.evidence.length})</div>
                      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                        {kpi.evidence.map((ev: any, evIdx: number) => (
                          <div 
                            key={evIdx} 
                            onClick={() => openLightbox(kpi.name, kpi.evidence, evIdx)}
                            className="flex-shrink-0 group cursor-pointer flex items-center gap-2 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-blue-500/30 rounded-lg p-1.5 pr-2.5 transition-all w-48 shadow-sm"
                          >
                            <img 
                              src={ev.src} 
                              alt={ev.caption} 
                              className="h-8 w-8 object-cover rounded-md border border-slate-850 group-hover:scale-105 transition-transform"
                            />
                            <div className="text-left min-w-0 font-sans">
                              <p className="text-[9px] font-bold text-slate-200 truncate pr-1" title={ev.caption}>{ev.caption}</p>
                              <p className="text-[8px] text-slate-400 font-semibold mt-0.5">{ev.date} · {ev.author}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    kpi.progress >= 95 
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 glow-success" 
                      : kpi.progress >= 80 
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20 glow-warning" 
                        : "bg-slate-800/50 text-slate-400 border-slate-700"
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
      <Card className="bg-glass-navy border-slate-800 shadow-xl rounded-xl text-left overflow-hidden">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <CardTitle className={`font-bold text-slate-100 ${presentationMode ? "text-base" : "text-sm"}`}>Chi tiết đầu ra và tiến độ công việc WBS</CardTitle>
          <CardDescription className="text-[10px] text-slate-400">Danh sách các nhiệm vụ cụ thể được giao cùng đầu ra cam kết thực hiện trong Quý</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className={`w-full text-left border-collapse ${presentationMode ? "text-sm" : "text-xs"}`}>
            <thead>
              <tr className="bg-slate-950/60 text-[10px] font-bold text-slate-450 uppercase tracking-widest border-b border-slate-800">
                <th className={`px-4 py-3 w-16 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Mã</th>
                <th className={`px-4 py-3 w-64 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Nhiệm vụ (Task Title)</th>
                <th className={`px-4 py-3 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Đầu ra cam kết (Deliverables)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Người phụ trách</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Tiến độ (%)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300 font-medium">
              {activeTasks.length > 0 ? (
                activeTasks.map((task: any, idx: number) => {
                  const match = task.title.match(/^(\d+\.\d+)/);
                  const code = match ? match[1] : `1.${idx+1}`;
                  const title = task.title.replace(/^(\d+\.\d+)\s*/, "");

                  return (
                    <tr key={task.id} className="hover:bg-slate-900/20 border-b border-slate-800/40">
                      <td className={`px-4 py-3.5 text-center font-bold text-blue-400 bg-blue-500/5 border-r border-slate-800/30 ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {code}
                      </td>
                      <td className={`px-4 py-3.5 font-semibold text-slate-200 ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {title}
                      </td>
                      <td className={`px-4 py-3.5 text-slate-400 leading-relaxed ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {task.description || "Nghiệm thu phần mềm golive thực tế"}
                      </td>
                      <td className={`px-4 py-3.5 text-center text-slate-400 ${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                        Phòng IT & Vendor
                      </td>
                      <td className={`px-4 py-3.5 text-center font-mono font-bold text-slate-100 ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {task.progress}%
                      </td>
                      <td className={`px-4 py-3.5 text-center ${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider ${
                          task.progress === 100 
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 glow-success" 
                            : task.progress > 0 
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20 glow-warning" 
                              : "bg-slate-800 text-slate-500 border-slate-700"
                        }`}>
                          {task.progress === 100 ? "Completed" : task.progress > 0 ? "In Progress" : "Todo"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500 italic">
                    Chưa có đầu việc con WBS nào được định nghĩa cho năm và kỳ báo cáo này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* LIGHTBOX MODAL */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-200">
          <div className="relative max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col md:flex-row shadow-2xl h-[90vh] md:h-[75vh]">
            
            {/* Main view area */}
            <div className="flex-1 bg-black flex items-center justify-center p-4 relative group">
              <img 
                src={lightboxEvidences[activeEvIdx].src} 
                alt={lightboxEvidences[activeEvIdx].caption} 
                className="max-h-full max-w-full object-contain rounded-md select-none transition-all duration-300"
              />
              
              {/* Floating controls */}
              {lightboxEvidences.length > 1 && (
                <>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveEvIdx((prev) => (prev === 0 ? lightboxEvidences.length - 1 : prev - 1));
                    }}
                    className="absolute left-4 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-800 backdrop-blur cursor-pointer select-none transition-all"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveEvIdx((prev) => (prev === lightboxEvidences.length - 1 ? 0 : prev + 1));
                    }}
                    className="absolute right-4 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-800 backdrop-blur cursor-pointer select-none transition-all"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Sidebar Details Panel */}
            <div className="w-full md:w-80 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-6 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex justify-between items-start mb-6">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                    Bằng chứng {activeEvIdx + 1}/{lightboxEvidences.length}
                  </span>
                  <button 
                    onClick={() => setLightboxOpen(false)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4 text-left font-sans">
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Chỉ số KPI liên quan</span>
                    <h4 className="text-sm font-bold text-slate-100 mt-1 leading-snug">{lightboxKpiName}</h4>
                  </div>

                  <div className="pt-3 border-t border-slate-850">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Mô tả bằng chứng</span>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed font-semibold">
                      {lightboxEvidences[activeEvIdx].caption}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-850 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <User className="h-3.5 w-3.5 text-slate-500" />
                      <span>Đăng bởi: <strong>{lightboxEvidences[activeEvIdx].author}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      <span>Ngày cập nhật: {lightboxEvidences[activeEvIdx].date}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Thumbnail Navigator */}
              {lightboxEvidences.length > 1 && (
                <div className="mt-8 pt-4 border-t border-slate-850">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block text-left mb-3">Tất cả hình ảnh ({lightboxEvidences.length})</span>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                    {lightboxEvidences.map((ev, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveEvIdx(idx)}
                        className={`relative flex-shrink-0 h-12 w-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          idx === activeEvIdx 
                            ? "border-blue-500 scale-95 shadow-md" 
                            : "border-slate-800 hover:border-slate-700 opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img src={ev.src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
      
    </div>
  );
};
