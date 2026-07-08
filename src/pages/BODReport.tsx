import {
  ResponsiveContainer as RechartsContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from "recharts";
import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  FileText, 
  History, 
  Plus, 
  LayoutDashboard, 
  ClipboardCheck,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Users,
  Search,
  Download,
  Presentation,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  Sparkles
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { QuarterlyDashboard } from "@/components/bod-report/QuarterlyDashboard";
import { ManagerReportView } from "@/components/bod-report/ManagerReportView";
import { BscInteractiveDashboard } from "@/components/bod-report/BscInteractiveDashboard";
import { ActionPlanDashboard } from "@/components/bod-report/ActionPlanDashboard";
import { exportMergedToPdf } from "@/utils/reportExportHelper";

export default function BODReport() {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState("dashboard");
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  
  // Shared filter states lifted to parent for print synchronization
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");
  const [isExportingMerged, setIsExportingMerged] = useState(false);
  const [mergedPdfPageSize, setMergedPdfPageSize] = useState<string>("A4_LANDSCAPE");
  const mergedOverviewRef = useRef<HTMLDivElement>(null);
  const mergedBscRef = useRef<HTMLDivElement>(null);
  
  // Sticky search & control states (shared with child dashboards)
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedMode, setExpandedMode] = useState(false);
  const [showMenu, setShowMenu] = useState(true);
  
  const [scale, setScale] = useState(1);
  const baseWidth = 1920;
  const baseHeight = 1080;

  useEffect(() => {
    if (!expandedMode) return;
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 3840) {
        setScale(2.2);
      } else if (width >= 2560) {
        setScale(1.5);
      } else if (width >= 1920) {
        setScale(1.25);
      } else {
        setScale(1.0);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [expandedMode]);

  useEffect(() => {
    if (!expandedMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedMode]);

  const [exportPdfTrigger, setExportPdfTrigger] = useState<{ count: number; pageSize: string }>({ count: 0, pageSize: "A4_LANDSCAPE" });
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);

  const triggerMergedPdf = (pageSize: string) => {
    setMergedPdfPageSize(pageSize);
    setIsExportingMerged(true);
    
    toast({
      title: "Đang chuẩn bị xuất báo cáo gộp...",
      description: "Hệ thống đang tải dữ liệu và dựng hình ảnh báo cáo.",
      duration: 5000,
    });

    setTimeout(async () => {
      if (mergedOverviewRef.current && mergedBscRef.current) {
        try {
          await exportMergedToPdf(
            [mergedOverviewRef.current, mergedBscRef.current],
            `bao-cao-gop-it-${selectedYear}-${selectedPeriod}.pdf`,
            `IT - ${selectedPeriod} ${selectedYear}`,
            pageSize
          );
          
          toast({
            title: "Xuất báo cáo gộp thành công!",
            description: "File PDF báo cáo gộp đã được tải xuống.",
            variant: "default",
          });
        } catch (error) {
          console.error("Export merged PDF error:", error);
          toast({
            title: "Lỗi xuất báo cáo!",
            description: "Không thể tạo file báo cáo gộp. Vui lòng thử lại.",
            variant: "destructive",
          });
        } finally {
          setIsExportingMerged(false);
        }
      } else {
        setIsExportingMerged(false);
        toast({
          title: "Lỗi xuất báo cáo!",
          description: "Không tìm thấy phần tử DOM để chụp ảnh.",
          variant: "destructive",
        });
      }
    }, 1000);
  };

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  const { open: sidebarExpanded } = useSidebar();

  // Dynamic Historical Data queries
  const { data: budgetOverride } = useQuery({
    queryKey: ['bsc-budget-override'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'bsc.budget.override')
        .maybeSingle();
      if (error) throw error;
      if (data && data.value) {
        return typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
      }
      return {};
    }
  });

  const { data: historyReports } = useQuery({
    queryKey: ['bod-history-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          tasks:bod_quarterly_tasks(*)
        `)
        .eq('year', 2026)
        .eq('department_id', 'IT');
      if (error) throw error;
      return data || [];
    }
  });

  // Calculate scores for Q1-Q4 2026 dynamically
  const chartData = [1, 2, 3, 4].map(q => {
    const report = historyReports?.find(r => r.quarter === q);
    let totalScore = 0;
    
    // Default fallback scores if no report exists in database yet
    const fallbackScores: Record<number, number> = { 1: 85, 2: 88, 3: 0, 4: 0 };
    
    if (!report) {
      return { name: `Q${q}/26`, score: fallbackScores[q] };
    }
    
    const tasks = report.tasks || [];
    const kpiTasksMap: Record<string, any[]> = {
      "it-kpi-1": [],
      "it-kpi-2": [],
      "it-kpi-3": [],
      "it-kpi-4": [],
      "it-kpi-5": [],
      "it-kpi-6": []
    };

    tasks.forEach((t: any) => {
      let kpiId = t.kpi_id || t.kpiId || "";
      if (!kpiId) {
        const desc = (t.description || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (desc.includes("[kpi 6") || title.includes("n8n") || title.includes("automation") || desc.includes("n8n") || desc.includes("automation")) {
          kpiId = "it-kpi-6";
        } else if (desc.includes("[kpi 5") || title.includes("machine learning") || title.includes("ml") || desc.includes("machine learning") || desc.includes("ml")) {
          kpiId = "it-kpi-5";
        } else if (desc.includes("[kpi 4")) {
          kpiId = "it-kpi-4";
        } else if (desc.includes("[kpi 3")) {
          kpiId = "it-kpi-3";
        } else if (desc.includes("[kpi 2")) {
          kpiId = "it-kpi-2";
        } else if (desc.includes("[kpi 1")) {
          kpiId = "it-kpi-1";
        } else {
          const match = t.title.match(/^(\d+\.\d+)/);
          const code = match ? match[1] : "";
          if (code.startsWith("1.")) kpiId = "it-kpi-4";
          else if (code.startsWith("2.")) kpiId = "it-kpi-3";
          else if (code.startsWith("3.")) kpiId = "it-kpi-2";
          else if (code.startsWith("4.")) kpiId = "it-kpi-6";
          else if (code.startsWith("5.")) kpiId = "it-kpi-5";
        }
      }

      if (kpiId && kpiTasksMap[kpiId]) {
        kpiTasksMap[kpiId].push(t);
      }
    });

    const KPI_WEIGHTS = {
      "it-kpi-1": 0.05,
      "it-kpi-2": 0.20,
      "it-kpi-3": 0.20,
      "it-kpi-4": 0.20,
      "it-kpi-5": 0.20,
      "it-kpi-6": 0.15
    };

    Object.keys(KPI_WEIGHTS).forEach(kpiId => {
      const weight = KPI_WEIGHTS[kpiId as keyof typeof KPI_WEIGHTS];
      let pct = 0;

      if (kpiId === "it-kpi-1") {
        const bo = budgetOverride ? (budgetOverride as any)["2026"] : null;
        const planned = bo ? bo.planned : 683600000;
        const spent = bo ? bo.spent : 210400000;
        const overspent = Math.max(0, spent - planned);
        const overspentRate = overspent / (planned || 1);
        pct = overspentRate <= 0.05 ? 100 : 0;
        if (q > 2 && !bo) {
          pct = 0;
        }
      } else {
        const kpiTasks = kpiTasksMap[kpiId];
        if (kpiTasks && kpiTasks.length > 0) {
          const sum = kpiTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
          pct = sum / kpiTasks.length;
        } else {
          // If no tasks in DB, use fallback mock progress for Q1/Q2, 0 for Q3/Q4
          if (q === 1) pct = 85;
          else if (q === 2) pct = 88;
          else pct = 0;
        }
      }

      totalScore += pct * weight;
    });

    return {
      name: `Q${q}/26`,
      score: Math.round(totalScore)
    };
  });

  // Reset scroll of page scroll container and sidebar-content-area when tab changes or mounts
  useEffect(() => {
    const pageScroll = document.querySelector(".page-scroll-container");
    if (pageScroll) {
      pageScroll.scrollTop = 0;
    }
    const sidebarScroll = document.querySelector(".sidebar-content-area");
    if (sidebarScroll) {
      sidebarScroll.scrollTop = 0;
    }
  }, [activeTab]);

  return (
    <div 
      className={`page-container flex flex-col overflow-hidden bg-slate-50/40 dark:bg-[#060D17] ${
        expandedMode 
          ? `fixed inset-y-0 right-0 z-50 h-screen bg-slate-50 dark:bg-[#060D17] text-slate-900 dark:text-slate-100 transition-all duration-300 ${
              sidebarExpanded ? "left-72" : "left-16"
            }` 
          : "h-screen"
      }`}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Floating Presentation Dock (Visible only in expanded mode) */}
        {expandedMode && (
          <>
            {/* 1. When the dock is collapsed/hidden: show a small floating trigger pill in the top-center */}
            {!showMenu && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] print-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="flex items-center gap-2 bg-slate-900/90 dark:bg-slate-900/90 text-white border border-slate-700/50 px-3.5 py-2 rounded-full shadow-2xl backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setShowMenu(true)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/85 hover:bg-slate-700 border-none text-xs font-bold text-blue-400 cursor-pointer transition-all active:scale-95"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Hiện Menu
                  </button>
                  <div className="w-px h-3.5 bg-slate-700/60" />
                  <button
                    type="button"
                    onClick={() => setExpandedMode(false)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-650/90 hover:bg-red-700 border-none text-xs font-bold text-white cursor-pointer transition-all active:scale-95"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Thu nhỏ
                  </button>
                </div>
              </div>
            )}

            {/* 2. When the dock is expanded: show the full macOS-style floating pill in the top-center */}
            {showMenu && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[100] print-hidden animate-in fade-in slide-in-from-top-6 duration-300 w-fit max-w-[90vw]">
                <div className="flex items-center gap-4 bg-slate-900/95 dark:bg-slate-900/95 text-white border border-slate-700/60 px-5 py-2.5 rounded-full shadow-2xl backdrop-blur-md">
                  
                  {/* Logo & Title */}
                  <div className="flex items-center gap-2 shrink-0">
                    <img 
                      src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
                      alt="Logo" 
                      className="h-6 w-6 object-contain rounded-md border border-slate-700 bg-white p-0.5"
                    />
                    <span className="text-[10px] font-black tracking-widest text-slate-300 uppercase shrink-0 font-heading">
                      Báo cáo IT
                    </span>
                  </div>

                  <div className="w-px h-4 bg-slate-700/60 shrink-0" />

                  {/* Pill Tab Switcher */}
                  <TabsList className="flex gap-1 p-0.5 bg-slate-800/80 rounded-full border border-slate-700/30 w-fit h-auto shadow-inner shrink-0">
                    <TabsTrigger 
                      value="dashboard" 
                      className="inline-flex items-center gap-1.5 px-4.5 py-1.5 text-xs font-extrabold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-400 hover:text-slate-200 font-heading border-none shadow-none cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      {i18n.language === 'vi' ? 'Tổng quan' : 'Overview'}
                    </TabsTrigger>
                    <TabsTrigger 
                      value="bsc" 
                      className="inline-flex items-center gap-1.5 px-4.5 py-1.5 text-xs font-extrabold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-400 hover:text-slate-200 font-heading border-none shadow-none cursor-pointer"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      BSC & KPI
                    </TabsTrigger>
                    <TabsTrigger 
                      value="action-plan" 
                      className="inline-flex items-center gap-1.5 px-4.5 py-1.5 text-xs font-extrabold rounded-full transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-400 hover:text-slate-200 font-heading border-none shadow-none cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {i18n.language === 'vi' ? 'Hành động & Giải pháp' : 'Action Plan'}
                    </TabsTrigger>
                  </TabsList>

                  <div className="w-px h-4 bg-slate-700/60 shrink-0" />

                  {/* Dock Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowMenu(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-none text-xs font-bold cursor-pointer transition-all active:scale-95"
                    >
                      <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                      Ẩn Menu
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedMode(false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-650 hover:bg-red-700 text-white border-none text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-md"
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                      Thu nhỏ
                    </button>
                  </div>

                </div>
              </div>
            )}
          </>
        )}
        
        {/* Fixed Header & Tabs Container (Hides in full-screen expanded mode) */}
        {!expandedMode && (
          <header className="flex-shrink-0 border-b border-border bg-white dark:bg-[#0B192C] w-full text-left shadow-sm">
            <div className="mx-auto max-w-full px-6">
              <div className="flex h-16 items-center justify-between gap-6">
                <div className="flex items-center gap-3">
                  <img 
                    src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
                    alt="Logo Kiến Thanh Tín" 
                    className="h-10 w-10 object-contain rounded-lg border border-slate-150 dark:border-slate-850 shadow-sm bg-white p-0.5"
                  />
                  <div>
                    <p className="eyebrow">Executive Reporting</p>
                    <h1 className="font-display text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100">
                      Báo cáo Quý — BSC & KPI Phòng IT
                    </h1>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm KPI, chỉ số, phòng ban..."
                      className="h-10 w-72 rounded-lg border border-input bg-surface pl-9 pr-3 text-sm outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  
                  {/* Export Button Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        Xuất báo cáo
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 bg-surface border border-border rounded-lg shadow-md p-1 z-50 font-sans">
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-muted-foreground uppercase border-b border-border/80 mb-1">
                        Xuất định dạng PDF
                      </div>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A4_LANDSCAPE" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A4 Ngang (Mặc định - Nhiều trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A4_PORTRAIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A4 Dọc (Nhiều trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A3_LANDSCAPE" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A3 Ngang (Nhiều trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A3_LANDSCAPE_FIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A3 Ngang (Vừa khít trong 1 trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "AUTO_FIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        Tự động kéo dài (1 trang cuộn)
                      </DropdownMenuItem>
                      <div className="border-t border-border mt-1 pt-1"></div>
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-muted-foreground uppercase border-b border-border/80 mb-1">
                        Báo cáo gộp (Tổng quan + BSC)
                      </div>
                      <DropdownMenuItem 
                        onClick={() => triggerMergedPdf("A4_LANDSCAPE")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        Gộp A4 Ngang
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => triggerMergedPdf("A4_PORTRAIT")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        Gộp A4 Dọc
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => triggerMergedPdf("A3_LANDSCAPE")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        Gộp A3 Ngang (Nhiều trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => triggerMergedPdf("A3_LANDSCAPE_FIT")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        Gộp A3 Ngang (Vừa khít trong 1 trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => triggerMergedPdf("AUTO_FIT")}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        Gộp Tự động kéo dài
                      </DropdownMenuItem>
                      <div className="border-t border-border mt-1 pt-1"></div>
                      <DropdownMenuItem 
                        onClick={() => setExportPptxTrigger(prev => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <Presentation className="h-4 w-4 text-orange-500 shrink-0" />
                        Xuất PowerPoint (.pptx)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  {/* Presentation Mode Button */}
                  <button 
                    type="button"
                    onClick={() => {
                      setExpandedMode(true);
                      setShowMenu(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading transition-opacity"
                  >
                    <Maximize2 className="h-4 w-4" />
                    Mở rộng
                  </button>
                </div>
              </div>
              
              <TabsList className="flex gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm">
                <TabsTrigger 
                  value="dashboard" 
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-xs font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {i18n.language === 'vi' ? 'Tổng quát' : 'Overview'}
                </TabsTrigger>
                <TabsTrigger 
                  value="bsc" 
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-xs font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  BSC & KPI
                </TabsTrigger>
                <TabsTrigger 
                  value="action-plan" 
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-xs font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {i18n.language === 'vi' ? 'Hành động & Giải pháp' : 'Action Plan'}
                </TabsTrigger>
                <TabsTrigger 
                  value="manage" 
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-xs font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  {i18n.language === 'vi' ? 'Quản lý' : 'Management'}
                </TabsTrigger>
                <TabsTrigger 
                  value="history" 
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 text-xs font-bold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-accent data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-heading border-none shadow-none"
                >
                  <History className="h-3.5 w-3.5" />
                  {i18n.language === 'vi' ? 'Lịch Sử' : 'History'}
                </TabsTrigger>
              </TabsList>
            </div>
          </header>
        )}

        {/* Content Container inside Scroll Area */}
        <div className="flex-1 overflow-y-auto page-scroll-container">
          <div 
            className={`mx-auto max-w-full w-full px-6 pb-8 ${expandedMode ? "tv-mode" : ""}`}
            style={expandedMode ? {
              paddingTop: '6.5rem',
              transform: `scale(${scale})`,
              transformOrigin: "top center",
              width: `${100 / scale}%`,
              margin: "0 auto"
            } : { paddingTop: '1.5rem' }}
          >
            <TabsContent value="dashboard" className="mt-0">
               {showDashboard ? (
                 <QuarterlyDashboard 
                   searchQuery={searchQuery}
                   exportPdfTrigger={activeTab === "dashboard" ? exportPdfTrigger : { count: 0, pageSize: "A4_LANDSCAPE" as const }}
                   exportPptxTrigger={activeTab === "dashboard" ? exportPptxTrigger : 0}
                   selectedYear={selectedYear}
                   setSelectedYear={setSelectedYear}
                   selectedPeriod={selectedPeriod}
                   setSelectedPeriod={setSelectedPeriod}
                 />
               ) : (
                 <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                   <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                   <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                   <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
                 </div>
               )}
             </TabsContent>
 
             <TabsContent value="bsc" className="mt-0">
               <BscInteractiveDashboard 
                 searchQuery={searchQuery}
                 exportPdfTrigger={activeTab === "bsc" ? exportPdfTrigger : { count: 0, pageSize: "A4_LANDSCAPE" as const }}
                 exportPptxTrigger={activeTab === "bsc" ? exportPptxTrigger : 0}
                 initialView="scorecard"
                 selectedYear={selectedYear}
                 setSelectedYear={setSelectedYear}
                 selectedPeriod={selectedPeriod}
                 setSelectedPeriod={setSelectedPeriod}
               />
             </TabsContent>

             <TabsContent value="action-plan" className="mt-0">
               <ActionPlanDashboard 
                 selectedYear={selectedYear}
                 selectedPeriod={selectedPeriod}
               />
             </TabsContent>

            <TabsContent value="manage" className="mt-0">
              {showManagerView ? (
                <ManagerReportView />
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                  <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                  <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                  <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <Card className="border border-border bg-surface shadow-sm rounded-xl">
                <CardHeader className="text-left font-heading border-b border-border py-4 px-6">
                  <span className="eyebrow block">DIỄN BIẾN ĐIỂM BSC</span>
                  <CardTitle className="text-sm font-bold mt-1 text-primary">Lịch sử điểm số qua các quý</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 pb-4">
                  <div className="h-96 w-full">
                    <RechartsContainer width="100%" height="100%">
                      <LineChart 
                        data={chartData} 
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
            </TabsContent>
          </div>
        </div>
      </Tabs>

      {/* Hidden container for compiling the merged PDF report */}
      {isExportingMerged && (
        <div 
          style={{ 
            position: "absolute", 
            top: "-9999px", 
            left: "-9999px", 
            width: "1480px", 
            backgroundColor: "white",
            pointerEvents: "none"
          }}
        >
          <div ref={mergedOverviewRef} className="w-full">
            <QuarterlyDashboard 
              searchQuery=""
              exportPdfTrigger={{ count: 0, pageSize: "A4_LANDSCAPE" }}
              exportPptxTrigger={0}
              selectedYear={selectedYear}
              setSelectedYear={() => {}}
              selectedPeriod={selectedPeriod}
              setSelectedPeriod={() => {}}
            />
          </div>
          <div ref={mergedBscRef} className="w-full">
            <BscInteractiveDashboard 
              searchQuery=""
              exportPdfTrigger={{ count: 0, pageSize: "A4_LANDSCAPE" }}
              exportPptxTrigger={0}
              initialView="scorecard"
              selectedYear={selectedYear}
              setSelectedYear={() => {}}
              selectedPeriod={selectedPeriod}
              setSelectedPeriod={() => {}}
            />
          </div>
        </div>
      )}
    </div>
  );
}