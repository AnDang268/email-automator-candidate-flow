import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Users,
  ChevronRight
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

const STATUS_COLORS = {
  'DRAFT': '#94a3b8',
  'SUBMITTED': '#3b82f6',
  'REVIEWED': '#8b5cf6',
  'COMPLETED': '#10b981'
};

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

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
  
  // Fetch reports data
  const { data: reports, isLoading, error: queryError } = useQuery({
    queryKey: ['bod-quarterly-reports-summary'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from('bod_quarterly_reports')
          .select(`
            *,
            department:departments(name),
            tasks:bod_quarterly_tasks(progress, status)
          `)
          .order('created_at', { ascending: false });
        
        if (error) {
          console.error("Supabase error fetching summary:", error);
          throw error;
        }
        return data;
      } catch (err: any) {
        console.error("Detailed catch error:", err);
        // Safely extract message
        const msg = err.message || JSON.stringify(err);
        if (msg.includes('400') || msg.includes('409')) {
          console.warn("Detected 400/409 error in BOD Dashboard. Checking schema mapping...");
        }
        throw err;
      }
    },
    retry: 1
  });

  useEffect(() => {
    if (queryError) {
      toast({
        title: t('bodReport.loadErrorTitle'),
        description: t('bodReport.loadErrorDesc'),
        variant: "destructive"
      });
    }
  }, [queryError, toast, t]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
        <div className="h-32 bg-slate-100 rounded-xl" />
        <div className="h-32 bg-slate-100 rounded-xl" />
        <div className="h-32 bg-slate-100 rounded-xl" />
        <div className="md:col-span-2 h-[400px] bg-slate-100 rounded-xl" />
        <div className="h-[400px] bg-slate-100 rounded-xl" />
      </div>
    );
  }

  // Calculate stats
  const totalDepts = 8; // Assuming 8 departments for now
  const submittedCount = reports?.filter(r => r.status !== 'DRAFT').length || 0;
  const completedCount = reports?.filter(r => r.status === 'COMPLETED').length || 0;
  
  // Calculate avg progress
  const chartData = reports?.map(r => {
    const tasks = r.tasks || [];
    const avgProgress = tasks.length > 0 
      ? Math.round(tasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / tasks.length)
      : 0;
    
    return {
      name: r.department?.name || t('bodReport.unknown'),
      progress: avgProgress,
      status: r.status
    };
  }) || [];

  const statusData = [
    { name: t('bodReport.statusCompleted'), value: completedCount },
    { name: t('bodReport.statusSubmitted'), value: submittedCount - completedCount },
    { name: t('bodReport.statusDraft'), value: (reports?.length || 0) - submittedCount },
    { name: t('bodReport.statusNotStarted'), value: Math.max(0, totalDepts - (reports?.length || 0)) }
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-blue-100 text-sm font-medium">{t('bodReport.submittedDepts')}</p>
                <h3 className="text-3xl font-bold mt-1">{submittedCount} / {totalDepts}</h3>
              </div>
              <div className="p-2 bg-white/20 rounded-lg">
                <Users className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-xs text-blue-100">
              <TrendingUp className="h-3 w-3 mr-1" />
              <span>{t('bodReport.increaseComparedToLastQuarter')}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-purple-100 text-sm font-medium">{t('bodReport.approvedReports')}</p>
                <h3 className="text-3xl font-bold mt-1">{completedCount}</h3>
              </div>
              <div className="p-2 bg-white/20 rounded-lg">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-xs text-purple-100">
              <Clock className="h-3 w-3 mr-1" />
              <span>{t('bodReport.lastUpdatedMinutes')}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white border-l-4 border-orange-500">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-slate-500 text-sm font-medium">{t('bodReport.incomplete')}</p>
                <h3 className="text-3xl font-bold mt-1 text-slate-800">{totalDepts - completedCount}</h3>
              </div>
              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                <AlertCircle className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4">
              <Progress value={(completedCount / totalDepts) * 100} className="h-1.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Progress Chart */}
        <Card className="lg:col-span-2 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg">{t('bodReport.progressByDept')}</CardTitle>
            <CardDescription>{t('bodReport.deptPerformanceDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 40, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    tick={{ fontSize: 12, fontWeight: 500 }}
                    width={100}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={24}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS] || '#3b82f6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg">{t('bodReport.statusRatio')}</CardTitle>
            <CardDescription>{t('bodReport.statusRatioDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="w-full mt-6 flex flex-col space-y-3">
              <h4 className="text-sm font-semibold text-slate-700">{t('bodReport.recent')}</h4>
              {reports?.slice(0, 3).map((r, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                  <div className="flex items-center space-x-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold">
                      {r.department?.name?.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{r.department?.name}</p>
                      <p className="text-[10px] text-slate-500 flex items-center">
                        <Clock className="h-3 w-3 mr-1" /> {new Date(r.updated_at).toLocaleDateString(t('common.language') === 'vi' ? 'vi-VN' : 'en-US')}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
