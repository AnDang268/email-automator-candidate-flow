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
  const [exportPdfTrigger, setExportPdfTrigger] = useState(0);
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  const { open: sidebarExpanded } = useSidebar();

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
            <div className="mx-auto max-w-[1480px] px-6 lg:px-10">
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
                    <DropdownMenuContent align="end" className="w-48 bg-surface border border-border rounded-lg shadow-md p-1 z-50">
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer"
                      >
                        <FileText className="h-4 w-4 text-rose-500" />
                        Xuất PDF (.pdf)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPptxTrigger(prev => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer"
                      >
                        <Presentation className="h-4 w-4 text-orange-500" />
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
                    Trình chiếu TV
                  </button>
                </div>
              </div>
              
              <TabsList className="flex gap-1 -mb-px border-none bg-transparent h-auto p-0">
                <TabsTrigger 
                  value="dashboard" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none font-heading"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {i18n.language === 'vi' ? 'Tổng quát' : 'Overview'}
                </TabsTrigger>
                <TabsTrigger 
                  value="bsc" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none font-heading"
                >
                  <TrendingUp className="h-4 w-4" />
                  BSC & KPI
                </TabsTrigger>
                <TabsTrigger 
                  value="manage" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none font-heading"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  {i18n.language === 'vi' ? 'Quản lý' : 'Management'}
                </TabsTrigger>
                <TabsTrigger 
                  value="history" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none font-heading"
                >
                  <History className="h-4 w-4" />
                  {i18n.language === 'vi' ? 'Lịch Sử' : 'History'}
                </TabsTrigger>
              </TabsList>
            </div>
          </header>
        )}

        {/* Content Container inside Scroll Area */}
        <div className="flex-1 overflow-y-auto page-scroll-container">
          <ResponsiveContainer 
            className="max-w-[1480px] px-6 lg:px-10 pb-8"
            style={{ paddingTop: presentationMode ? '2rem' : '1.5rem' }}
          >
            <TabsContent value="dashboard" className="mt-0">
              {showDashboard ? (
                <QuarterlyDashboard 
                  searchQuery={searchQuery}
                  presentationMode={presentationMode}
                  setPresentationMode={setPresentationMode}
                  exportPdfTrigger={exportPdfTrigger}
                  exportPptxTrigger={exportPptxTrigger}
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
                exportPdfTrigger={exportPdfTrigger}
                exportPptxTrigger={exportPptxTrigger}
                initialView="map"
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
            </TabsContent>
          </ResponsiveContainer>
        </div>
      </Tabs>
    </div>
  );
}