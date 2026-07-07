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
  const [activeTab, setActiveTab] = useState("bsc");
  const { t } = useTranslation();
  
  // Sticky search & control states (shared with child dashboards)
  const [searchQuery, setSearchQuery] = useState("");
  const [presentationMode, setPresentationMode] = useState(false);
  const [exportPdfTrigger, setExportPdfTrigger] = useState(0);
  const [exportPptxTrigger, setExportPptxTrigger] = useState(0);

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  const { open: sidebarExpanded } = useSidebar();

  // Reset scroll of sidebar-content-area when tab changes or mounts
  useEffect(() => {
    const scrollContainer = document.querySelector(".sidebar-content-area");
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }, [activeTab]);

  return (
    <div className="w-full min-h-screen bg-background">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        
        {/* Fixed Header & Tabs Container (Hides in full-screen TV presentation mode) */}
        {!presentationMode && (
          <header className={`fixed top-0 right-0 left-0 ${sidebarExpanded ? 'lg:left-72' : 'lg:left-16'} z-40 border-b border-border bg-surface backdrop-blur-md transition-all duration-300 w-auto text-left`}>
            <div className="mx-auto max-w-[1480px] px-6 lg:px-10">
              <div className="flex h-16 items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="eyebrow">Executive Reporting</p>
                    <h1 className="font-display text-lg font-semibold leading-tight text-primary">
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
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {t('reports.overview')}
                </TabsTrigger>
                <TabsTrigger 
                  value="bsc" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none"
                >
                  <TrendingUp className="h-4 w-4" />
                  Bản đồ BSC & KPI
                </TabsTrigger>
                <TabsTrigger 
                  value="manage" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  {t('reports.manage')}
                </TabsTrigger>
                <TabsTrigger 
                  value="history" 
                  className="relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-primary text-muted-foreground hover:text-foreground rounded-none shadow-none"
                >
                  <History className="h-4 w-4" />
                  {t('reports.history')}
                </TabsTrigger>
              </TabsList>
            </div>
          </header>
        )}

        {/* Content Container inside ResponsiveContainer */}
        <ResponsiveContainer className={`max-w-[1480px] px-6 lg:px-10 pb-8 ${presentationMode ? "pt-8" : "pt-[142px]"}`}>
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
            />
          </TabsContent>

          <TabsContent value="manage" className="mt-0">
            {showManagerView ? (
              <ManagerReportView />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedManagerDesc')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-0">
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
          </TabsContent>
        </ResponsiveContainer>
      </Tabs>
    </div>
  );
}