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
  Users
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

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  return (
    <ResponsiveContainer>
      <div className="flex flex-col space-y-6">
        <PageHeader 
          title={t('reports.bodTitle')} 
          description={t('reports.bodDesc')}
          icon={<BarChart3 className="h-8 w-8 text-purple-600" />}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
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

          <TabsContent value="dashboard" className="mt-6">
            {showDashboard ? (
              <QuarterlyDashboard />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="bsc" className="mt-6">
            <BscInteractiveDashboard />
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
        </Tabs>
      </div>
    </ResponsiveContainer>
  );
}
