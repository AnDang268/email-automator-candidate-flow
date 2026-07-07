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
  Download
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
  const [exportTrigger, setExportTrigger] = useState(0);

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  return (
    <ResponsiveContainer className="max-w-7xl">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        
        {/* Sticky Header & Tabs Container (Hides in full-screen TV presentation mode) */}
        {!presentationMode && (
          <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm pt-6 pb-4 border-b border-border space-y-4 text-left">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest block font-sans">
                  EXECUTIVE REPORTING
                </span>
                <h1 className="text-2xl font-black text-primary tracking-tight font-heading uppercase">
                  Báo cáo Quý — BSC & KPI Phòng IT
                </h1>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Search Input */}
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm KPI, chỉ số, phòng ban..."
                    className="pl-9 pr-4 h-10 w-full bg-surface border border-border rounded-lg text-sm focus:border-accent focus:outline-none"
                  />
                </div>

                {/* Export Button */}
                <button
                  type="button"
                  onClick={() => setExportTrigger(prev => prev + 1)}
                  className="inline-flex items-center gap-2 rounded-lg bg-surface border border-border text-foreground hover:bg-surface-2 px-4 h-10 text-sm font-semibold shadow-sm cursor-pointer font-heading transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Xuất báo cáo
                </button>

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

            <TabsList className="grid w-full grid-cols-4 lg:w-[550px]">
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4" />
                {t('reports.overview')}
              </TabsTrigger>
              <TabsTrigger value="bsc" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Bản đồ BSC & KPI
              </TabsTrigger>
              <TabsTrigger value="manage" className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                {t('reports.manage')}
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                {t('reports.history')}
              </TabsTrigger>
            </TabsList>
          </div>
        )}

        <div className="pt-6">
          <TabsContent value="dashboard" className="mt-0">
            {showDashboard ? (
              <QuarterlyDashboard 
                searchQuery={searchQuery}
                presentationMode={presentationMode}
                setPresentationMode={setPresentationMode}
                exportTrigger={exportTrigger}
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
              exportTrigger={exportTrigger}
            />
          </TabsContent>

          <TabsContent value="manage" className="mt-6">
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

          <TabsContent value="history" className="mt-6">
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
        </div>
      </Tabs>
    </ResponsiveContainer>
  );
}
