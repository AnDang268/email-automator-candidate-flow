import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { 
  Plus, 
  Send, 
  Edit, 
  CheckCircle2, 
  Clock,
  FileText
} from "lucide-react";
import {
  EnhancedDialog,
  FormContainer,
  FormSection,
  FormField,
} from "@/components/ui/enhanced-dialog";

import { ReportEditor } from "@/components/bod-report/ReportEditor";

export const ManagerReportView = () => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);


  // Fetch Manager's reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ['manager-bod-reports'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Check if user is admin
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      const isAdmin = profile?.role === 'admin';

      let query = supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .order('year', { ascending: false })
        .order('quarter', { ascending: false });

      if (!isAdmin) {
        query = query.eq('manager_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  // Create report mutation
  const createReportMutation = useMutation({
    mutationFn: async (newReport: any) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's department from profile
      const { data: profile } = await supabase.from('profiles').select('department').eq('id', user.id).single();
      const departmentName = profile?.department || 'IT'; // Default to IT if not set

      // Resolve department code from departments table
      const { data: departmentRecord } = await supabase
        .from('departments')
        .select('code')
        .or(`name.eq."${departmentName}",code.eq."${departmentName}"`)
        .maybeSingle();

      const departmentCode = departmentRecord?.code;

      if (!departmentCode) {
        throw new Error(t('bodReport.errorDeptNotFound', { name: departmentName }));
      }

      // Check if report already exists for this year/quarter/department
      const { data: existingReport } = await supabase
        .from('bod_quarterly_reports')
        .select('id')
        .eq('year', newReport.year)
        .eq('quarter', newReport.quarter)
        .eq('department_id', departmentCode)
        .maybeSingle();

      if (existingReport) {
        throw new Error(t('bodReport.errorReportExists', { quarter: newReport.quarter, year: newReport.year }));
      }

      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .insert([{
          ...newReport,
          manager_id: user.id,
          department_id: departmentCode,
          status: 'DRAFT'
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manager-bod-reports'] });
      setIsCreateDialogOpen(false);
      toast({ title: t('common.success'), description: t('bodReport.successReportCreated') });
    },
    onError: (error: any) => {
      toast({ 
        title: t('common.error'), 
        description: error.message || t('common.error'),
        variant: "destructive"
      });
    }
  });

  // If we are editing, show the editor instead
  if (editingReportId) {
    return <ReportEditor reportId={editingReportId} onBack={() => setEditingReportId(null)} />;
  }

  if (isLoading) return <div className="h-64 flex items-center justify-center animate-pulse bg-slate-50 rounded-xl">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xl text-purple-900">{t('bodReport.manageDeptReports')}</CardTitle>
            <CardDescription className="text-purple-700/70">{t('bodReport.manageDeptReportsDesc')}</CardDescription>
          </div>
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-purple-600 hover:bg-purple-700 shadow-md transition-all hover:scale-105"
          >
            <Plus className="h-4 w-4 mr-2" />
            {t('bodReport.newReport')}
          </Button>
        </CardHeader>
      </Card>

      {reports && reports.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {reports.map((report) => (
            <Card key={report.id} className="hover:shadow-md transition-shadow border-slate-200">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg">{t('bodReport.quarterLabel', { quarter: report.quarter, year: report.year })}</h4>
                      <p className="text-sm text-slate-500 font-medium">{report.department?.name || t('bodReport.unknownDept')}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-slate-400 font-medium">{t('common.status')}</p>
                      <Badge variant={report.status === 'COMPLETED' ? 'default' : 'secondary'} className="mt-1">
                        {report.status}
                      </Badge>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="border-slate-200 hover:bg-slate-50"
                      onClick={() => setEditingReportId(report.id)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      {t('bodReport.details')}
                    </Button>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                      <Send className="h-4 w-4 mr-2" />
                      {t('bodReport.submitApproval')}
                    </Button>
                  </div>
                </div>

                {/* Quick stats for tasks */}
                <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 rounded-lg bg-slate-50 flex items-center space-x-3">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{t('bodReport.tasks')}</p>
                      <p className="text-sm font-bold text-slate-700">{report.tasks?.length || 0}</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 flex items-center space-x-3">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{t('bodReport.statusCompleted')}</p>
                      <p className="text-sm font-bold text-slate-700">{report.tasks?.filter((t: any) => t.status === 'COMPLETED').length || 0}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-dashed border-slate-300 rounded-2xl">
          <FileText className="h-16 w-16 mx-auto mb-4 text-slate-200" />
          <h3 className="text-xl font-bold text-slate-700">{t('bodReport.noReportsYet')}</h3>
          <p className="text-slate-500 max-w-sm mx-auto mt-2">
            {t('bodReport.noReportsYetDesc')}
          </p>
        </div>
      )}

      {/* Create Dialog */}
      <EnhancedDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        title={t('bodReport.createNewReport')}
        description={t('bodReport.createNewReportDesc')}
      >
        <FormContainer onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          createReportMutation.mutate({
            year: parseInt(formData.get('year') as string),
            quarter: parseInt(formData.get('quarter') as string),
          });
        }}>
          <FormSection title={t('bodReport.basicInfo')}>
            <div className="grid grid-cols-2 gap-4">
              <FormField label={t('bodReport.year')}>
                <Input name="year" type="number" defaultValue={new Date().getFullYear()} required />
              </FormField>
              <FormField label={t('bodReport.quarter')}>
                <Input name="quarter" type="number" min="1" max="4" defaultValue={Math.floor(new Date().getMonth() / 3) + 1} required />
              </FormField>
            </div>
          </FormSection>
          <div className="flex justify-end space-x-3 mt-6">
            <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={createReportMutation.isPending}>{t('bodReport.createReport')}</Button>
          </div>
        </FormContainer>
      </EnhancedDialog>
    </div>
  );
};
