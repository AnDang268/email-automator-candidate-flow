import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { 
  ChevronLeft, 
  Save, 
  Send, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle,
  Clock,
  LayoutList,
  MessageSquare,
  AlertTriangle,
  FileText
} from "lucide-react";
import { ErrorBoundary } from "@/components/ErrorBoundary";

interface ReportEditorProps {
  reportId: string;
  onBack: () => void;
}

export const ReportEditor = (props: ReportEditorProps) => {
  return (
    <ErrorBoundary>
      <ReportEditorContent {...props} />
    </ErrorBoundary>
  );
};

const ReportEditorContent = ({ reportId, onBack }: ReportEditorProps) => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [reportData, setReportData] = useState<any>(null);
  const [localTasks, setLocalTasks] = useState<any[]>([]);

  // Fetch full report data including tasks
  const { data: report, isLoading } = useQuery({
    queryKey: ['bod-report-detail', reportId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*),
          feedback:bod_report_feedback(*)
        `)
        .eq('id', reportId)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  useEffect(() => {
    if (report?.tasks) {
      // Sort tasks by code/title to keep order stable
      const sorted = [...report.tasks].sort((a, b) => {
        return (a.code || a.title || "").localeCompare(b.code || b.title || "");
      });
      setLocalTasks(sorted);
    }
  }, [report]);

  useEffect(() => {
    if (report) {
      setReportData({
        summary: report.summary || '',
        challenges: report.challenges || '',
        solutions: report.solutions || ''
      });
    }
  }, [report]);

  // Mutation to update report details
  const updateMutation = useMutation({
    mutationFn: async (updatedFields: any) => {
      try {
        const { error } = await supabase
          .from('bod_quarterly_reports')
          .update(updatedFields)
          .eq('id', reportId);
        if (error) throw error;
      } catch (err: any) {
        console.error("Error updating report:", err);
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bod-report-detail', reportId] });
      toast({ title: t('common.success'), description: t('bodReport.successReportSaved') });
    },
    onError: (error: any) => {
      toast({ 
        title: t('bodReport.errorReportSaved'), 
        description: error.message || t('bodReport.errorReportSaved'), 
        variant: "destructive" 
      });
    }
  });

  // Task mutations
  const addTaskMutation = useMutation({
    mutationFn: async (task: any) => {
      const { data, error } = await supabase
        .from('bod_quarterly_tasks')
        .insert([{ ...task, report_id: reportId }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bod-report-detail', reportId] });
      queryClient.invalidateQueries({ queryKey: ['bod-reports'] });
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from('bod_quarterly_tasks')
        .delete()
        .eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bod-report-detail', reportId] });
      queryClient.invalidateQueries({ queryKey: ['bod-reports'] });
      toast({ title: t('common.success'), description: t('bodReport.successTaskDeleted') });
    },
    onError: (error: any) => {
      toast({ 
        title: t('common.error'), 
        description: t('bodReport.errorTaskDeleted', { message: error.message }), 
        variant: "destructive" 
      });
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, updates }: { taskId: string, updates: any }) => {
      const { error } = await supabase
        .from('bod_quarterly_tasks')
        .update(updates)
        .eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bod-report-detail', reportId] });
      queryClient.invalidateQueries({ queryKey: ['bod-reports'] });
    },
    onError: (error: any) => {
      toast({ 
        title: t('common.error'), 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  if (isLoading) return <div className="h-64 flex items-center justify-center animate-pulse">{t('bodReport.loadingReportDetail')}</div>;
  if (!report) return <div>{t('bodReport.reportNotFound')}</div>;

  const handleSave = () => {
    updateMutation.mutate(reportData);
  };

  const handleSubmit = () => {
    updateMutation.mutate({ 
      ...reportData, 
      status: 'SUBMITTED', 
      submitted_at: new Date().toISOString() 
    });
    toast({ title: t('common.success'), description: t('bodReport.successReportSubmitted') });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-10 bg-white/80 backdrop-blur-md py-4 border-b border-slate-100">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900">{t('bodReport.reportDetails')}</h2>
              <Badge variant="outline">{report.status}</Badge>
            </div>
            <p className="text-slate-500 font-medium">{t('bodReport.quarterLabel', { quarter: report.quarter, year: report.year })} • {report.department?.name}</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" onClick={handleSave} disabled={updateMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {t('bodReport.saveDraft')}
          </Button>
          <Button className="gradient-navy hover:opacity-95 text-white font-heading" onClick={handleSubmit} disabled={updateMutation.isPending}>
            <Send className="h-4 w-4 mr-2" />
            {t('bodReport.submitToBOD')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="card-executive bg-surface border border-border rounded-xl">
            <CardHeader className="border-b border-border bg-surface-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                {t('bodReport.reportContent')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="summary" className="font-bold text-slate-700">{t('bodReport.mainActivitySummary')}</Label>
                <Textarea 
                  id="summary" 
                  placeholder={t('bodReport.mainActivitySummaryPlaceholder')}
                  className="min-h-[150px] resize-none focus:ring-blue-500"
                  value={reportData?.summary}
                  onChange={(e) => setReportData({...reportData, summary: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="challenges" className="font-bold text-slate-700 text-orange-700">{t('bodReport.challenges')}</Label>
                  <Textarea 
                    id="challenges" 
                    placeholder={t('bodReport.challengesPlaceholder')}
                    className="min-h-[120px] resize-none border-orange-100 focus:ring-orange-500"
                    value={reportData?.challenges}
                    onChange={(e) => setReportData({...reportData, challenges: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="solutions" className="font-bold text-slate-700 text-green-700">{t('bodReport.solutions')}</Label>
                  <Textarea 
                    id="solutions" 
                    placeholder={t('bodReport.solutionsPlaceholder')}
                    className="min-h-[120px] resize-none border-green-100 focus:ring-green-500"
                    value={reportData?.solutions}
                    onChange={(e) => setReportData({...reportData, solutions: e.target.value})}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Task Management Section */}
          <Card className="card-executive bg-surface border border-border rounded-xl overflow-hidden">
            <CardHeader className="border-b border-border bg-surface-2 flex flex-row items-center justify-between py-4 px-6">
              <CardTitle className="text-lg flex items-center gap-2">
                <LayoutList className="h-5 w-5 text-primary" />
                {t('bodReport.focusTasks', { count: localTasks.length })}
              </CardTitle>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => addTaskMutation.mutate({ 
                  title: t('bodReport.newTask'), 
                  progress: 0, 
                  status: 'TODO' 
                })}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('bodReport.addTask')}
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {localTasks && localTasks.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {localTasks.map((task: any) => (
                    <div key={task.id} className="p-4 hover:bg-slate-50/50 transition-colors group">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-2">
                            {task.status === 'COMPLETED' ? 
                              <CheckCircle2 className="h-5 w-5 text-green-500" /> : 
                              <Circle className="h-5 w-5 text-slate-300" />
                            }
                            <Input 
                              defaultValue={task.title} 
                              className="h-8 border-none bg-transparent font-medium p-0 focus-visible:ring-0 text-slate-800"
                              onBlur={(e) => {
                                if (e.target.value !== task.title) {
                                  updateTaskMutation.mutate({ 
                                    taskId: task.id, 
                                    updates: { title: e.target.value } 
                                  });
                                }
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-4 w-full">
                            <div className="flex-1 max-w-[250px]">
                              <div className="flex justify-between text-[10px] text-slate-400 mb-1.5 font-sans font-semibold">
                                <span>{t('bodReport.taskProgress')}</span>
                                <span className="font-sans num font-bold text-accent">{task.progress}%</span>
                              </div>
                              <Slider 
                                value={[task.progress]} 
                                min={0} 
                                max={100} 
                                step={5}
                                onValueChange={(vals) => {
                                  setLocalTasks(prev => 
                                    prev.map(t => t.id === task.id ? { ...t, progress: vals[0] } : t)
                                  );
                                }}
                                onValueCommit={(vals) => {
                                  const progress = vals[0];
                                  const status = progress === 100 ? 'COMPLETED' : (progress > 0 ? 'IN_PROGRESS' : 'TODO');
                                  setLocalTasks(prev => 
                                    prev.map(t => t.id === task.id ? { ...t, progress, status } : t)
                                  );
                                  updateTaskMutation.mutate({ 
                                    taskId: task.id, 
                                    updates: { progress, status } 
                                  });
                                }}
                                className="accent-accent cursor-pointer py-1"
                              />
                            </div>
                            <Badge 
                              variant={task.status === 'COMPLETED' ? 'default' : 'secondary'} 
                              className="text-[10px] h-5 font-bold font-sans"
                            >
                              {task.status}
                            </Badge>
                          </div>

                          {/* Compact Form for WBS Task Metadata */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Mã công việc</label>
                              <Input 
                                defaultValue={task.code || ""} 
                                placeholder="Ví dụ: 4.2"
                                className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                onBlur={(e) => {
                                  if (e.target.value !== (task.code || "")) {
                                    updateTaskMutation.mutate({ 
                                      taskId: task.id, 
                                      updates: { code: e.target.value } 
                                    });
                                  }
                                }}
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">KPI Liên kết</label>
                              <select 
                                defaultValue={task.kpi_id || "it-kpi-1"}
                                className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                onChange={(e) => {
                                  updateTaskMutation.mutate({ 
                                    taskId: task.id, 
                                    updates: { kpi_id: e.target.value } 
                                  });
                                }}
                              >
                                <option value="it-kpi-1">IT-1: Kiểm soát chi phí IT</option>
                                <option value="it-kpi-2">IT-2: Cải tiến CRM</option>
                                <option value="it-kpi-3">IT-3: Quản lý Kho</option>
                                <option value="it-kpi-4">IT-4: Hoạt động mua hàng</option>
                                <option value="it-kpi-5">IT-5: Phân tích ML</option>
                                <option value="it-kpi-6">IT-6: Đào tạo N8N & Auto</option>
                              </select>
                            </div>

                            <div className="space-y-1 sm:col-span-2">
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Sản phẩm bàn giao (Mô tả đầu ra cam kết)</label>
                              <Input 
                                defaultValue={task.description || ""} 
                                placeholder="Ví dụ: Nghiệm thu phần mềm golive thực tế"
                                className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200"
                                onBlur={(e) => {
                                  if (e.target.value !== (task.description || "")) {
                                    updateTaskMutation.mutate({ 
                                      taskId: task.id, 
                                      updates: { description: e.target.value } 
                                    });
                                  }
                                }}
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Phụ trách</label>
                              <Input 
                                defaultValue={task.owner || ""} 
                                placeholder="Ví dụ: IT & Vendor"
                                className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                onBlur={(e) => {
                                  if (e.target.value !== (task.owner || "")) {
                                    updateTaskMutation.mutate({ 
                                      taskId: task.id, 
                                      updates: { owner: e.target.value } 
                                    });
                                  }
                                }}
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Quý thực hiện</label>
                              <select 
                                defaultValue={task.quarter || "Q1"}
                                className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                onChange={(e) => {
                                  updateTaskMutation.mutate({ 
                                    taskId: task.id, 
                                    updates: { quarter: e.target.value } 
                                  });
                                }}
                              >
                                <option value="Q1">Quý 1 (Q1)</option>
                                <option value="Q2">Quý 2 (Q2)</option>
                                <option value="Q3">Quý 3 (Q3)</option>
                                <option value="Q4">Quý 4 (Q4)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 h-8 w-8 text-slate-400 hover:text-red-500 rounded-full"
                          onClick={() => deleteTaskMutation.mutate(task.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">
                  {t('bodReport.noTasksYet')}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Context (Feedback, History) */}
        <div className="space-y-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-orange-600" />
                {t('bodReport.feedbackFromBOD')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.feedback && report.feedback.length > 0 ? (
                <div className="space-y-4">
                  {report.feedback.map((fb: any) => (
                    <div key={fb.id} className="p-3 rounded-lg bg-orange-50 border border-orange-100 text-sm">
                      <p className="text-orange-900 leading-relaxed">{fb.content}</p>
                      <p className="text-[10px] text-orange-600 mt-2 font-medium">BOD Admin • {new Date(fb.created_at).toLocaleDateString(t('common.language') === 'vi' ? 'vi-VN' : 'en-US')}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center py-6 text-center text-slate-400">
                  <Clock className="h-8 w-8 mb-2 opacity-20" />
                  <p className="text-xs">{t('bodReport.noFeedbackYet')}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-900 text-white border-none shadow-lg">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
                {t('bodReport.importantNotes')}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-slate-300 text-sm leading-relaxed">
              <ul className="list-disc pl-4 space-y-2">
                <li>{t('bodReport.note1')}</li>
                <li>{t('bodReport.note2')}</li>
                <li>{t('bodReport.note3')}</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
