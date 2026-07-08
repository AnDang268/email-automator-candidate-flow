import {
  ResponsiveContainer as RechartsContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from "recharts";
import { useState, useEffect } from "react";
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
  Presentation
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { QuarterlyDashboard } from "@/components/bod-report/QuarterlyDashboard";
import { ManagerReportView } from "@/components/bod-report/ManagerReportView";
import { BscInteractiveDashboard } from "@/components/bod-report/BscInteractiveDashboard";

export default function BODReport() {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState("dashboard");
  const { t, i18n } = useTranslation();
  
  // Sticky search & control states (shared with child dashboards)
  const [searchQuery, setSearchQuery] = useState("");
  const [presentationMode, setPresentationMode] = useState(false);
  const [exportPdfTrigger, setExportPdfTrigger] = useState<{ count: number; pageSize: "A4_LANDSCAPE" | "A4_PORTRAIT" | "A3_PORTRAIT" | "A2_PORTRAIT" | "AUTO_FIT" }>({ count: 0, pageSize: "A4_LANDSCAPE" });
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);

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
    <div className="page-container flex flex-col h-screen overflow-hidden bg-slate-50/40 dark:bg-[#060D17]">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Fixed Header & Tabs Container (Hides in full-screen TV presentation mode) */}
        {!presentationMode && (
          <header className="flex-shrink-0 border-b border-border bg-white dark:bg-[#0B192C] w-full text-left shadow-sm">
            <div className="mx-auto max-w-[1480px] px-6">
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
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A3_PORTRAIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A3 Dọc (Vừa khít trong 1 trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "A2_PORTRAIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        A2 Dọc (Vừa khít trong 1 trang)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => ({ count: prev.count + 1, pageSize: "AUTO_FIT" }))}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        Tự động kéo dài (1 trang cuộn)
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
                    onClick={() => setPresentationMode(true)}
                    className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading transition-opacity"
                  >
                    <TrendingUp className="h-4 w-4" />
                    Trình chiếu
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
            className="mx-auto max-w-[1480px] w-full px-6 pb-8"
            style={{ paddingTop: presentationMode ? '2rem' : '1.5rem' }}
          >
            <TabsContent value="dashboard" className="mt-0">
               {showDashboard ? (
                 <QuarterlyDashboard 
                   searchQuery={searchQuery}
                   presentationMode={presentationMode}
                   setPresentationMode={setPresentationMode}
                   exportPdfTrigger={activeTab === "dashboard" ? exportPdfTrigger : { count: 0, pageSize: "A4_LANDSCAPE" as const }}
                   exportPptxTrigger={activeTab === "dashboard" ? exportPptxTrigger : 0}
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
                 presentationMode={presentationMode}
                 setPresentationMode={setPresentationMode}
                 exportPdfTrigger={activeTab === "bsc" ? exportPdfTrigger : { count: 0, pageSize: "A4_LANDSCAPE" as const }}
                 exportPptxTrigger={activeTab === "bsc" ? exportPptxTrigger : 0}
                 initialView="scorecard"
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
    </div>
  );
}