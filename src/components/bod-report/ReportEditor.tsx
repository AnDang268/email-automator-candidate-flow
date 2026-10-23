import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  FileText,
  Copy,
  ArrowRight,
  CheckSquare,
  Square,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { fetchDynamicBudgetData } from "./budgetHelper";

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
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedTaskIdsToImport, setSelectedTaskIdsToImport] = useState<string[]>([]);

  // 1. QUERY: Fetch dynamic KPI definitions from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config-editor"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();

      if (error || !data) return null;
      return JSON.parse(data.value);
    },
  });

  // Fetch full report data including tasks
  const { data: report, isLoading } = useQuery({
    queryKey: ["bod-report-detail", reportId],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .select(
          `
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*),
          feedback:bod_report_feedback(*)
        `,
        )
        .eq("id", reportId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const resolvedKpis =
    report?.department_id === "CTY"
      ? configData?.CTY || [
          {
            id: "cty-kpi-1",
            code: "CTY-1",
            objective: "Doanh thu thuần",
            perspective: "Tài chính",
            weightText: "40%",
            weight: 0.4,
          },
          {
            id: "cty-kpi-2",
            code: "CTY-2",
            objective: "Tăng tỷ lệ lợi nhuận",
            perspective: "Tài chính",
            weightText: "0%",
            weight: 0.0,
          },
          {
            id: "cty-kpi-3",
            code: "CTY-3",
            objective: "Tăng doanh thu sp mới",
            perspective: "Tài chính",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "cty-kpi-4",
            code: "CTY-4",
            objective: "Quyền phân phối Michelin & NTN",
            perspective: "Khách hàng",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "cty-kpi-5",
            code: "CTY-5",
            objective: "Tăng doanh thu bình quân mỗi KH",
            perspective: "Khách hàng",
            weightText: "0%",
            weight: 0.0,
          },
          {
            id: "cty-kpi-6",
            code: "CTY-6",
            objective: "Phát triển thị kênh công nghiệp",
            perspective: "Khách hàng",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "cty-kpi-7",
            code: "CTY-7",
            objective: "Tăng chất lượng sản phẩm cung cấp",
            perspective: "Khách hàng",
            weightText: "0%",
            weight: 0.0,
          },
          {
            id: "cty-kpi-8",
            code: "CTY-8",
            objective: "Cải tiến hệ thống CRM",
            perspective: "Quy trình nội bộ",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "cty-kpi-9",
            code: "CTY-9",
            objective: "Tăng tỷ lệ tự động hóa quy trình",
            perspective: "Quy trình nội bộ",
            weightText: "10%",
            weight: 0.1,
          },
          {
            id: "cty-kpi-10",
            code: "CTY-10",
            objective: "Nâng cao năng lực lãnh đạo",
            perspective: "Học hỏi & Phát triển",
            weightText: "10%",
            weight: 0.1,
          },
          {
            id: "cty-kpi-11",
            code: "CTY-11",
            objective: "Nâng cao năng lực triển khai dự án",
            perspective: "Học hỏi & Phát triển",
            weightText: "10%",
            weight: 0.1,
          },
          {
            id: "cty-kpi-12",
            code: "CTY-12",
            objective: "Đáp ứng đủ nguồn nhân lực",
            perspective: "Học hỏi & Phát triển",
            weightText: "10%",
            weight: 0.1,
          },
        ]
      : configData?.IT || [
          {
            id: "it-kpi-1",
            code: "IT-1",
            objective: "Kiểm soát hiệu quả chi phí IT",
            perspective: "Tài chính",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "it-kpi-2",
            code: "IT-2",
            objective: "Cải tiến hệ thống CRM",
            perspective: "Khách hàng",
            weightText: "20%",
            weight: 0.2,
          },
          {
            id: "it-kpi-3",
            code: "IT-3",
            objective: "Nâng cao hiệu quả quản lý & vận hành Kho",
            perspective: "Quy trình nội bộ",
            weightText: "20%",
            weight: 0.2,
          },
          {
            id: "it-kpi-4",
            code: "IT-4",
            objective: "Nâng cao hiệu quả hoạt động mua hàng",
            perspective: "Quy trình nội bộ",
            weightText: "25%",
            weight: 0.25,
          },
          {
            id: "it-kpi-5",
            code: "IT-5",
            objective: "Nâng cao kỹ năng phân tích với Machine Learning.",
            perspective: "Học hỏi & Phát triển",
            weightText: "5%",
            weight: 0.05,
          },
          {
            id: "it-kpi-6",
            code: "IT-6",
            objective: "Nâng cao năng lực ứng dụng Automation cho đội ngũ",
            perspective: "Học hỏi & Phát triển",
            weightText: "25%",
            weight: 0.25,
          },
        ];

  // Fetch budget data for IT-1 progress calculation (5 nguồn chi phí, lọc theo quý của báo cáo)
  const { data: budgetData } = useQuery({
    queryKey: ["bsc-budget-summary-editor", report?.year, report?.quarter],
    enabled: !!report?.year,
    refetchOnWindowFocus: false,
    queryFn: () =>
      fetchDynamicBudgetData(report.year, `Q${report.quarter || 1}`),
  });

  // Fetch reports of this department for other quarters
  const { data: departmentReports } = useQuery({
    queryKey: ["bod-department-reports", report?.department_id, report?.year],
    enabled: !!report?.department_id && !!report?.year,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .select("id, quarter")
        .eq("department_id", report.department_id)
        .eq("year", report.year);
      if (error) throw error;
      return data;
    },
  });

  const getKpiProgress = (kpiId: string, kpiTasks: any[]) => {
    if (kpiId === "it-kpi-1") {
      const overspent = budgetData
        ? Math.max(0, budgetData.actualSpent - budgetData.totalPlanned)
        : 0;
      const overspentRate = budgetData
        ? overspent / (budgetData.totalPlanned || 1)
        : 0;
      const isOk = overspentRate <= 0.05;

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const selYear = report?.year || 2026;

      let calculatedPct = 0;
      if (selYear < currentYear) {
        if (report?.quarter === 1) calculatedPct = 25;
        else if (report?.quarter === 2) calculatedPct = 50;
        else if (report?.quarter === 3) calculatedPct = 75;
        else calculatedPct = 100;
      } else if (selYear === currentYear) {
        const isQ1Completed = currentMonth > 3;
        const isQ2Completed = currentMonth > 6;
        const isQ3Completed = currentMonth > 9;

        if (report?.quarter === 1) calculatedPct = isQ1Completed ? 25 : 0;
        else if (report?.quarter === 2) calculatedPct = isQ2Completed ? 50 : 0;
        else if (report?.quarter === 3) calculatedPct = isQ3Completed ? 75 : 0;
        else if (report?.quarter === 4) calculatedPct = 0;
      }

      return isOk ? calculatedPct : 0;
    }

    if (kpiTasks.length === 0) return 0;
    return Math.round(
      kpiTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / kpiTasks.length,
    );
  };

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
      // 1. Kiểm tra bản nháp chưa lưu từ localStorage (phòng ngừa rủi ro mất dữ liệu)
      let localDraft: any = null;
      try {
        const saved = localStorage.getItem(`bod_report_draft_${reportId}`);
        if (saved) localDraft = JSON.parse(saved);
      } catch (e) {
        console.warn("Failed to parse local draft", e);
      }

      setReportData((prev: any) => {
        // Nếu người dùng đã gõ nội dung trong phiên hiện tại, không ghi đè mất
        if (prev && (prev.summary || prev.challenges || prev.solutions)) {
          return prev;
        }
        return {
          summary: report.summary || localDraft?.summary || "",
          challenges: report.challenges || localDraft?.challenges || "",
          solutions: report.solutions || localDraft?.solutions || "",
        };
      });
    }
  }, [report, reportId]);

  // Mutation to update report details
  const updateMutation = useMutation({
    mutationFn: async (updatedFields: any) => {
      try {
        const { data, error } = await supabase
          .from("bod_quarterly_reports")
          .update(updatedFields)
          .eq("id", reportId)
          .select();
        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error("Không thể lưu bản ghi vào hệ thống. Vui lòng kiểm tra quyền truy cập!");
        }
        try {
          localStorage.removeItem(`bod_report_draft_${reportId}`);
        } catch {}
        return data[0];
      } catch (err: any) {
        console.error("Error updating report:", err);
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["bod-report-detail", reportId],
      });
      queryClient.invalidateQueries({
        queryKey: ["manager-bod-reports"],
      });
      toast({
        title: t("common.success"),
        description: t("bodReport.successReportSaved"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("bodReport.errorReportSaved"),
        description: error.message || t("bodReport.errorReportSaved"),
        variant: "destructive",
      });
    },
  });

  // Task mutations
  const addTaskMutation = useMutation({
    mutationFn: async (task: any) => {
      // Pick only valid columns to avoid DB errors due to non-existent columns
      const dbTask = {
        title: task.title,
        progress: task.progress || 0,
        status: task.status || "TODO",
        report_id: reportId,
        description: task.description || "",
        kpi_id: task.kpi_id || null,
      };

      const { data, error } = await supabase
        .from("bod_quarterly_tasks")
        .insert([dbTask])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["bod-report-detail", reportId],
      });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
    },
    onError: (error: any) => {
      toast({
        title: t("common.error"),
        description: `Lỗi thêm nhiệm vụ: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("bod_quarterly_tasks")
        .delete()
        .eq("id", taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["bod-report-detail", reportId],
      });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      toast({
        title: t("common.success"),
        description: t("bodReport.successTaskDeleted"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("common.error"),
        description: t("bodReport.errorTaskDeleted", {
          message: error.message,
        }),
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({
      taskId,
      updates,
    }: {
      taskId: string;
      updates: any;
    }) => {
      const { error } = await supabase
        .from("bod_quarterly_tasks")
        .update(updates)
        .eq("id", taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["bod-report-detail", reportId],
      });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
    },
    onError: (error: any) => {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const prevQuarterNum = (report?.quarter || 1) - 1;
  const { data: previousReportData } = useQuery({
    queryKey: [
      "bod-previous-quarter-tasks",
      report?.department_id,
      report?.year,
      prevQuarterNum,
    ],
    enabled: !!report?.department_id && !!report?.year && prevQuarterNum >= 1,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .select(`
          id, quarter, year, status,
          tasks:bod_quarterly_tasks(*)
        `)
        .eq("department_id", report.department_id)
        .eq("year", report.year)
        .eq("quarter", prevQuarterNum)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  const importTasksMutation = useMutation({
    mutationFn: async (taskIds: string[]) => {
      const prevTasks = previousReportData?.tasks || [];
      const tasksToCopy = prevTasks.filter((t: any) => taskIds.includes(t.id));

      if (tasksToCopy.length === 0) return [];

      const newTasks = tasksToCopy.map((t: any) => ({
        report_id: reportId,
        title: t.title,
        description: t.description || "",
        progress: t.progress || 0,
        status: t.status === "COMPLETED" ? "TODO" : (t.status || "TODO"),
        kpi_id: t.kpi_id || null,
        owner_id: t.owner_id || null,
        quarter: report?.quarter || 3,
        priority: t.priority || "MEDIUM",
      }));

      const { data, error } = await supabase
        .from("bod_quarterly_tasks")
        .insert(newTasks)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["bod-report-detail", reportId],
      });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      setIsImportModalOpen(false);
      setSelectedTaskIdsToImport([]);
      toast({
        title: t("common.success"),
        description: `Đã kế thừa thành công ${data?.length || 0} nhiệm vụ từ Quý ${prevQuarterNum} sang Quý ${report?.quarter || 3}!`,
      });
    },
    onError: (err: any) => {
      toast({
        title: t("common.error"),
        description: `Không thể sao chép nhiệm vụ: ${err.message}`,
        variant: "destructive",
      });
    },
  });

  if (isLoading)
    return (
      <div className="h-64 flex items-center justify-center animate-pulse">
        {t("bodReport.loadingReportDetail")}
      </div>
    );
  if (!report) return <div>{t("bodReport.reportNotFound")}</div>;

  const handleSave = () => {
    updateMutation.mutate(reportData);
  };

  const handleSubmit = () => {
    updateMutation.mutate({
      ...reportData,
      status: "SUBMITTED",
      submitted_at: new Date().toISOString(),
    });
    toast({
      title: t("common.success"),
      description: t("bodReport.successReportSubmitted"),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-10 bg-white/80 backdrop-blur-md py-4 border-b border-slate-100">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="rounded-full"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900">
                {t("bodReport.reportDetails")}
              </h2>
              <Badge variant="outline">{report.status}</Badge>
            </div>
            <p className="text-slate-500 font-medium">
              {t("bodReport.quarterLabel", {
                quarter: report.quarter,
                year: report.year,
              })}{" "}
              • {report.department?.name}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            onClick={handleSave}
            disabled={updateMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" />
            {t("bodReport.saveDraft")}
          </Button>
          <Button
            className="gradient-navy hover:opacity-95 text-white-force font-heading"
            onClick={handleSubmit}
            disabled={updateMutation.isPending}
          >
            <Send className="h-4 w-4 mr-2" />
            {t("bodReport.submitToBOD")}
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
                {t("bodReport.reportContent")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="summary" className="font-bold text-slate-700">
                  {t("bodReport.mainActivitySummary")}
                </Label>
                <Textarea
                  id="summary"
                  placeholder={t("bodReport.mainActivitySummaryPlaceholder")}
                  className="min-h-[150px] resize-none focus:ring-blue-500"
                  value={reportData?.summary || ""}
                  onChange={(e) => {
                    const updated = { ...reportData, summary: e.target.value };
                    setReportData(updated);
                    try {
                      localStorage.setItem(`bod_report_draft_${reportId}`, JSON.stringify(updated));
                    } catch {}
                  }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label
                    htmlFor="challenges"
                    className="font-bold text-slate-700 text-orange-700"
                  >
                    {t("bodReport.challenges")}
                  </Label>
                  <Textarea
                    id="challenges"
                    placeholder={t("bodReport.challengesPlaceholder")}
                    className="min-h-[120px] resize-none border-orange-100 focus:ring-orange-500"
                    value={reportData?.challenges || ""}
                    onChange={(e) => {
                      const updated = {
                        ...reportData,
                        challenges: e.target.value,
                      };
                      setReportData(updated);
                      try {
                        localStorage.setItem(`bod_report_draft_${reportId}`, JSON.stringify(updated));
                      } catch {}
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="solutions"
                    className="font-bold text-slate-700 text-green-700"
                  >
                    {t("bodReport.solutions")}
                  </Label>
                  <Textarea
                    id="solutions"
                    placeholder={t("bodReport.solutionsPlaceholder")}
                    className="min-h-[120px] resize-none border-green-100 focus:ring-green-500"
                    value={reportData?.solutions || ""}
                    onChange={(e) => {
                      const updated = {
                        ...reportData,
                        solutions: e.target.value,
                      };
                      setReportData(updated);
                      try {
                        localStorage.setItem(`bod_report_draft_${reportId}`, JSON.stringify(updated));
                      } catch {}
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          {/* KPI và Nhiệm vụ WBS Section */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-250 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 font-heading">
                  <LayoutList className="h-5 w-5 text-accent" />
                  Đánh giá các KPI & Nhiệm vụ WBS của Quý
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Quản lý 6 KPI chính của Quý và các nhiệm vụ phân rã công việc
                  (WBS) tương ứng.
                </p>
              </div>

              {prevQuarterNum >= 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const prevTasks = previousReportData?.tasks || [];
                    // Mặc định chọn các task chưa hoàn thành (progress < 100% hoặc status != COMPLETED)
                    const incompleteIds = prevTasks
                      .filter(
                        (t: any) =>
                          t.status !== "COMPLETED" || (t.progress || 0) < 100,
                      )
                      .map((t: any) => t.id);
                    setSelectedTaskIdsToImport(
                      incompleteIds.length > 0
                        ? incompleteIds
                        : prevTasks.map((t: any) => t.id),
                    );
                    setIsImportModalOpen(true);
                  }}
                  className="h-8 text-xs font-semibold gap-1.5 border-dashed border-accent/60 text-accent hover:bg-accent/10 shrink-0 font-sans"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Kế thừa nhiệm vụ từ Quý {prevQuarterNum}
                </Button>
              )}
            </div>

            <div className="space-y-8">
              {[
                "Tài chính",
                "Khách hàng",
                "Quy trình nội bộ",
                "Học hỏi & Phát triển",
              ].map((pers) => {
                const kpisInPers = resolvedKpis.filter(
                  (kpi) => kpi.perspective === pers,
                );
                if (kpisInPers.length === 0) return null;

                return (
                  <div key={pers} className="space-y-4 text-left">
                    <h3 className="text-xs font-black text-primary uppercase tracking-widest border-l-4 border-accent pl-3 py-1 bg-slate-100 dark:bg-slate-900/60 rounded font-heading">
                      {pers}
                    </h3>
                    <div className="grid grid-cols-1 gap-6">
                      {kpisInPers.map((kpi: any) => {
                        // Filter WBS tasks for this KPI
                        const kpiTasks = localTasks.filter((t: any) => {
                          const taskKpiId = t.kpi_id || t.kpiId;
                          if (taskKpiId === kpi.id) return true;

                          const match = t.title.match(/^(\d+\.\d+)/);
                          const codeStr = match ? match[1] : "";
                          if (report?.department_id === "CTY") {
                            const kpiNumMatch = kpi.id.match(/\d+/);
                            const kpiNum = kpi.code
                              ? kpi.code.split("-")[1]
                              : kpiNumMatch
                                ? kpiNumMatch[0]
                                : "";
                            if (kpiNum && codeStr.startsWith(`${kpiNum}.`))
                              return true;
                          } else {
                            if (
                              kpi.id === "it-kpi-4" &&
                              codeStr.startsWith("1.")
                            )
                              return true;
                            if (
                              kpi.id === "it-kpi-3" &&
                              codeStr.startsWith("2.")
                            )
                              return true;
                            if (
                              kpi.id === "it-kpi-2" &&
                              codeStr.startsWith("3.")
                            )
                              return true;
                            if (
                              kpi.id === "it-kpi-5" &&
                              codeStr.startsWith("5.")
                            )
                              return true;
                            if (
                              kpi.id === "it-kpi-6" &&
                              codeStr.startsWith("4.")
                            )
                              return true;
                          }
                          return false;
                        });

                        // Calculate next task index for title prefix
                        const nextNum = kpiTasks.length + 1;
                        let taskPrefix = "";
                        if (report?.department_id === "CTY") {
                          const kpiNumMatch = kpi.id.match(/\d+/);
                          const kpiNum = kpi.code
                            ? kpi.code.split("-")[1]
                            : kpiNumMatch
                              ? kpiNumMatch[0]
                              : "";
                          taskPrefix = kpiNum ? `${kpiNum}.${nextNum}` : "";
                        } else {
                          taskPrefix =
                            kpi.id === "it-kpi-4"
                              ? `1.${nextNum}`
                              : kpi.id === "it-kpi-3"
                                ? `2.${nextNum}`
                                : kpi.id === "it-kpi-2"
                                  ? `3.${nextNum}`
                                  : kpi.id === "it-kpi-6"
                                    ? `4.${nextNum}`
                                    : kpi.id === "it-kpi-5"
                                      ? `5.${nextNum}`
                                      : "";
                        }

                        // Calculate progress of this KPI
                        const kpiProgress = getKpiProgress(kpi.id, kpiTasks);

                        return (
                          <Card
                            key={kpi.id}
                            className="card-executive bg-surface border border-border rounded-xl overflow-hidden hover:shadow-md transition-all"
                          >
                            <CardHeader className="border-b border-border bg-slate-50/50 dark:bg-slate-900/20 py-4 px-6">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-start gap-3">
                                  <Badge className="gradient-navy font-extrabold text-[10px] text-white-force px-2.5 py-0.5 rounded-full uppercase tracking-wider font-heading shrink-0 mt-0.5">
                                    {kpi.code ||
                                      kpi.id
                                        .replace("it-kpi-", "IT-")
                                        .toUpperCase()}
                                  </Badge>
                                  <div className="text-left">
                                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-heading">
                                      {kpi.objective}
                                    </h4>
                                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-semibold font-sans">
                                      <span>
                                        Tỷ trọng năm:{" "}
                                        {kpi.weightText ||
                                          `${(kpi.weight * 100).toFixed(0)}%`}
                                      </span>
                                      <span>•</span>
                                      <span>
                                        Đang liên kết {kpiTasks.length} nhiệm vụ
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-sans">
                                      Tiến độ thực tế
                                    </span>
                                    <span className="text-sm font-extrabold text-accent font-heading">
                                      {kpiProgress}%
                                    </span>
                                  </div>

                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs font-semibold"
                                    onClick={() =>
                                      addTaskMutation.mutate({
                                        title: `${taskPrefix} Nhiệm vụ mới`,
                                        progress: 0,
                                        status: "TODO",
                                        description: "Chưa có kết quả ghi nhận",
                                        kpi_id: kpi.id,
                                      })
                                    }
                                  >
                                    <Plus className="h-3.5 w-3.5 mr-1" />
                                    Thêm nhiệm vụ WBS
                                  </Button>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="p-0">
                              {kpiTasks.length > 0 ? (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                  {kpiTasks.map((task: any) => (
                                    <div
                                      key={task.id}
                                      className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors group"
                                    >
                                      <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 space-y-3">
                                          <div className="flex items-center gap-2">
                                            {task.status === "COMPLETED" ? (
                                              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                                            ) : (
                                              <Circle className="h-5 w-5 text-slate-300 dark:text-slate-700" />
                                            )}
                                            <Input
                                              defaultValue={task.title}
                                              className="h-8 border-none bg-transparent font-medium p-0 focus-visible:ring-0 text-slate-800 dark:text-slate-200 w-full"
                                              onBlur={(e) => {
                                                if (
                                                  e.target.value !== task.title
                                                ) {
                                                  updateTaskMutation.mutate({
                                                    taskId: task.id,
                                                    updates: {
                                                      title: e.target.value,
                                                    },
                                                  });
                                                }
                                              }}
                                            />
                                          </div>
                                          <div className="flex items-center gap-4 w-full">
                                            <div className="flex-1 max-w-[250px]">
                                              <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 mb-1.5 font-sans font-semibold">
                                                <span>
                                                  {t("bodReport.taskProgress")}
                                                </span>
                                                <span className="font-sans num font-bold text-accent">
                                                  {task.progress}%
                                                </span>
                                              </div>
                                              <Slider
                                                value={[task.progress]}
                                                min={0}
                                                max={100}
                                                step={5}
                                                onValueChange={(vals) => {
                                                  setLocalTasks((prev) =>
                                                    prev.map((t) =>
                                                      t.id === task.id
                                                        ? {
                                                            ...t,
                                                            progress: vals[0],
                                                          }
                                                        : t,
                                                    ),
                                                  );
                                                }}
                                                onValueCommit={(vals) => {
                                                  const progress = vals[0];
                                                  const status =
                                                    progress === 100
                                                      ? "COMPLETED"
                                                      : progress > 0
                                                        ? "IN_PROGRESS"
                                                        : "TODO";
                                                  setLocalTasks((prev) =>
                                                    prev.map((t) =>
                                                      t.id === task.id
                                                        ? {
                                                            ...t,
                                                            progress,
                                                            status,
                                                          }
                                                        : t,
                                                    ),
                                                  );
                                                  updateTaskMutation.mutate({
                                                    taskId: task.id,
                                                    updates: {
                                                      progress,
                                                      status,
                                                    },
                                                  });
                                                }}
                                                className="accent-accent cursor-pointer py-1"
                                              />
                                            </div>
                                            <Badge
                                              className={`text-[10px] h-5 font-bold font-sans text-white border-none shrink-0 ${
                                                task.status === "COMPLETED"
                                                  ? "bg-emerald-600 hover:bg-emerald-600"
                                                  : task.status ===
                                                      "IN_PROGRESS"
                                                    ? "bg-amber-500 hover:bg-amber-500"
                                                    : "bg-slate-500 hover:bg-slate-500"
                                              }`}
                                            >
                                              {task.status === "COMPLETED"
                                                ? "COMPLETED"
                                                : task.status === "IN_PROGRESS"
                                                  ? "IN PROGRESS"
                                                  : "TODO"}
                                            </Badge>
                                          </div>

                                          {/* Compact Form for WBS Task Metadata */}
                                          {(() => {
                                            const match =
                                              task.title.match(/^(\d+\.\d+)/);
                                            const taskCode = match
                                              ? match[1]
                                              : "";

                                            let taskKpiId =
                                              task.kpi_id || task.kpiId || "";
                                            if (!taskKpiId) {
                                              if (
                                                report?.department_id === "CTY"
                                              ) {
                                                const codeMatch =
                                                  taskCode.split(".")[0];
                                                const matchKpi =
                                                  resolvedKpis.find(
                                                    (k: any) =>
                                                      k.code ===
                                                      `CTY-${codeMatch}`,
                                                  );
                                                if (matchKpi)
                                                  taskKpiId = matchKpi.id;
                                              } else {
                                                const desc = (
                                                  task.description ||
                                                  task.deliverable ||
                                                  ""
                                                ).toLowerCase();
                                                const title = (
                                                  task.title || ""
                                                ).toLowerCase();
                                                if (
                                                  desc.includes("[kpi 6") ||
                                                  title.includes("n8n") ||
                                                  title.includes(
                                                    "automation",
                                                  ) ||
                                                  desc.includes("n8n") ||
                                                  desc.includes("automation")
                                                ) {
                                                  taskKpiId = "it-kpi-6";
                                                } else if (
                                                  desc.includes("[kpi 5") ||
                                                  title.includes(
                                                    "machine learning",
                                                  ) ||
                                                  title.includes("ml") ||
                                                  desc.includes(
                                                    "machine learning",
                                                  ) ||
                                                  desc.includes("ml")
                                                ) {
                                                  taskKpiId = "it-kpi-5";
                                                } else if (
                                                  desc.includes("[kpi 4")
                                                ) {
                                                  taskKpiId = "it-kpi-4";
                                                } else if (
                                                  desc.includes("[kpi 3")
                                                ) {
                                                  taskKpiId = "it-kpi-3";
                                                } else if (
                                                  desc.includes("[kpi 2")
                                                ) {
                                                  taskKpiId = "it-kpi-2";
                                                } else if (
                                                  desc.includes("[kpi 1")
                                                ) {
                                                  taskKpiId = "it-kpi-1";
                                                } else if (taskCode) {
                                                  if (taskCode.startsWith("1."))
                                                    taskKpiId = "it-kpi-4";
                                                  else if (
                                                    taskCode.startsWith("2.")
                                                  )
                                                    taskKpiId = "it-kpi-3";
                                                  else if (
                                                    taskCode.startsWith("3.")
                                                  )
                                                    taskKpiId = "it-kpi-2";
                                                  else if (
                                                    taskCode.startsWith("4.")
                                                  )
                                                    taskKpiId = "it-kpi-6";
                                                  else if (
                                                    taskCode.startsWith("5.")
                                                  )
                                                    taskKpiId = "it-kpi-5";
                                                }
                                              }
                                            }
                                            if (!taskKpiId) {
                                              taskKpiId =
                                                resolvedKpis[0]?.id ||
                                                "it-kpi-2";
                                            }

                                            return (
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                                                <div className="space-y-1">
                                                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                                    Mã công việc
                                                  </label>
                                                  <Input
                                                    defaultValue={taskCode}
                                                    placeholder="Ví dụ: 4.2"
                                                    className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                                    onBlur={(e) => {
                                                      const newCode =
                                                        e.target.value.trim();
                                                      if (
                                                        newCode !== taskCode
                                                      ) {
                                                        const cleanTitle =
                                                          task.title
                                                            .replace(
                                                              /^(\d+\.\d+)\s*/,
                                                              "",
                                                            )
                                                            .trim();
                                                        const newTitle = newCode
                                                          ? `${newCode} ${cleanTitle}`
                                                          : cleanTitle;
                                                        updateTaskMutation.mutate(
                                                          {
                                                            taskId: task.id,
                                                            updates: {
                                                              title: newTitle,
                                                            },
                                                          },
                                                        );
                                                      }
                                                    }}
                                                  />
                                                </div>

                                                <div className="space-y-1">
                                                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                                    KPI Liên kết
                                                  </label>
                                                  <select
                                                    value={taskKpiId}
                                                    className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                                    onChange={(e) => {
                                                      const targetKpiId =
                                                        e.target.value;
                                                      const codeMatch =
                                                        task.title.match(
                                                          /^(\d+)\.(\d+)/,
                                                        );
                                                      const cleanTitle =
                                                        task.title
                                                          .replace(
                                                            /^(\d+\.\d+)\s*/,
                                                            "",
                                                          )
                                                          .trim();
                                                      const subCode = codeMatch
                                                        ? codeMatch[2]
                                                        : "1";

                                                      let prefix = "";
                                                      if (
                                                        report?.department_id ===
                                                        "CTY"
                                                      ) {
                                                        const kpiNumMatch =
                                                          targetKpiId.match(
                                                            /\d+/,
                                                          );
                                                        const kpiNum =
                                                          kpiNumMatch
                                                            ? kpiNumMatch[0]
                                                            : "";
                                                        prefix = kpiNum || "1";
                                                      } else {
                                                        if (
                                                          targetKpiId ===
                                                          "it-kpi-4"
                                                        )
                                                          prefix = "1";
                                                        else if (
                                                          targetKpiId ===
                                                          "it-kpi-3"
                                                        )
                                                          prefix = "2";
                                                        else if (
                                                          targetKpiId ===
                                                          "it-kpi-2"
                                                        )
                                                          prefix = "3";
                                                        else if (
                                                          targetKpiId ===
                                                          "it-kpi-6"
                                                        )
                                                          prefix = "4";
                                                        else if (
                                                          targetKpiId ===
                                                          "it-kpi-5"
                                                        )
                                                          prefix = "5";
                                                        else prefix = "1";
                                                      }

                                                      const newTitle = prefix
                                                        ? `${prefix}.${subCode} ${cleanTitle}`
                                                        : cleanTitle;
                                                      updateTaskMutation.mutate(
                                                        {
                                                          taskId: task.id,
                                                          updates: {
                                                            title: newTitle,
                                                            kpi_id: targetKpiId,
                                                          },
                                                        },
                                                      );
                                                    }}
                                                  >
                                                    {resolvedKpis.map(
                                                      (k: any) => (
                                                        <option
                                                          key={k.id}
                                                          value={k.id}
                                                        >
                                                          {k.code ||
                                                            k.id.toUpperCase()}
                                                          : {k.objective}
                                                        </option>
                                                      ),
                                                    )}
                                                  </select>
                                                </div>

                                                <div className="space-y-1 sm:col-span-2">
                                                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                                    Sản phẩm bàn giao (Mô tả đầu
                                                    ra cam kết)
                                                  </label>
                                                  <Input
                                                    defaultValue={
                                                      task.description || ""
                                                    }
                                                    placeholder="Ví dụ: Nghiệm thu phần mềm golive thực tế"
                                                    className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200"
                                                    onBlur={(e) => {
                                                      if (
                                                        e.target.value !==
                                                        (task.description || "")
                                                      ) {
                                                        updateTaskMutation.mutate(
                                                          {
                                                            taskId: task.id,
                                                            updates: {
                                                              description:
                                                                e.target.value,
                                                            },
                                                          },
                                                        );
                                                      }
                                                    }}
                                                  />
                                                </div>

                                                <div className="space-y-1">
                                                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                                    Phụ trách
                                                  </label>
                                                  <Input
                                                    defaultValue={
                                                      task.owner_id ||
                                                      task.owner ||
                                                      ""
                                                    }
                                                    placeholder="Ví dụ: IT & Vendor"
                                                    className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                                    onBlur={(e) => {
                                                      if (
                                                        e.target.value !==
                                                        (task.owner_id || "")
                                                      ) {
                                                        updateTaskMutation.mutate(
                                                          {
                                                            taskId: task.id,
                                                            updates: {
                                                              owner_id:
                                                                e.target.value,
                                                            },
                                                          },
                                                        );
                                                      }
                                                    }}
                                                  />
                                                </div>

                                                <div className="space-y-1">
                                                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                                    Kỳ thực hiện WBS
                                                  </label>
                                                  <select
                                                    value={
                                                      task.quarter
                                                        ? `Q${task.quarter}`
                                                        : report?.quarter
                                                          ? `Q${report.quarter}`
                                                          : "Q3"
                                                    }
                                                    className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                                    onChange={(e) => {
                                                      const qNum =
                                                        parseInt(
                                                          e.target.value.replace(
                                                            "Q",
                                                            "",
                                                          ),
                                                          10,
                                                        ) ||
                                                        report?.quarter ||
                                                        3;
                                                      updateTaskMutation.mutate(
                                                        {
                                                          taskId: task.id,
                                                          updates: {
                                                            quarter: qNum,
                                                          },
                                                        },
                                                      );
                                                    }}
                                                  >
                                                    <option value="Q1">
                                                      Quý 1 (Q1)
                                                    </option>
                                                    <option value="Q2">
                                                      Quý 2 (Q2)
                                                    </option>
                                                    <option value="Q3">
                                                      Quý 3 (Q3)
                                                    </option>
                                                    <option value="Q4">
                                                      Quý 4 (Q4)
                                                    </option>
                                                  </select>
                                                </div>
                                              </div>
                                            );
                                          })()}
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="opacity-0 group-hover:opacity-100 h-8 w-8 text-slate-400 hover:text-red-500 rounded-full"
                                          onClick={() =>
                                            deleteTaskMutation.mutate(task.id)
                                          }
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="py-6 text-center text-slate-400 text-xs italic">
                                  Chưa có nhiệm vụ WBS nào liên kết với KPI này
                                  cho Quý {report?.quarter || 1}.
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Other/Unassigned Tasks (if any) */}
            {(() => {
              const unassignedTasks = localTasks.filter((t: any) => {
                const taskKpiId = t.kpi_id || t.kpiId;
                if (taskKpiId) {
                  return !resolvedKpis.some((k: any) => k.id === taskKpiId);
                }

                const match = t.title.match(/^(\d+\.\d+)/);
                const code = match ? match[1] : "";
                return !(
                  code.startsWith("1.") ||
                  code.startsWith("2.") ||
                  code.startsWith("3.") ||
                  code.startsWith("4.") ||
                  code.startsWith("5.")
                );
              });

              if (unassignedTasks.length === 0) return null;

              return (
                <Card className="card-executive bg-surface border border-red-200 dark:border-red-900/40 rounded-xl overflow-hidden">
                  <CardHeader className="border-b border-red-100 bg-red-50/20 py-4 px-6">
                    <div className="flex items-center justify-between text-left">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <h4 className="text-sm font-bold text-red-800 dark:text-red-400 font-heading">
                          Nhiệm vụ chưa phân loại (Không khớp KPI chính)
                        </h4>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {unassignedTasks.map((task: any) => (
                        <div
                          key={task.id}
                          className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors group"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 space-y-3">
                              <div className="flex items-center gap-2">
                                {task.status === "COMPLETED" ? (
                                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                                ) : (
                                  <Circle className="h-5 w-5 text-slate-300 dark:text-slate-700" />
                                )}
                                <Input
                                  defaultValue={task.title}
                                  className="h-8 border-none bg-transparent font-medium p-0 focus-visible:ring-0 text-slate-800 dark:text-slate-200 w-full"
                                  onBlur={(e) => {
                                    if (e.target.value !== task.title) {
                                      updateTaskMutation.mutate({
                                        taskId: task.id,
                                        updates: { title: e.target.value },
                                      });
                                    }
                                  }}
                                />
                              </div>
                              <div className="flex items-center gap-4 w-full">
                                <div className="flex-1 max-w-[250px]">
                                  <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 mb-1.5 font-sans font-semibold">
                                    <span>{t("bodReport.taskProgress")}</span>
                                    <span className="font-sans num font-bold text-accent">
                                      {task.progress}%
                                    </span>
                                  </div>
                                  <Slider
                                    value={[task.progress]}
                                    min={0}
                                    max={100}
                                    step={5}
                                    onValueChange={(vals) => {
                                      setLocalTasks((prev) =>
                                        prev.map((t) =>
                                          t.id === task.id
                                            ? { ...t, progress: vals[0] }
                                            : t,
                                        ),
                                      );
                                    }}
                                    onValueCommit={(vals) => {
                                      const progress = vals[0];
                                      const status =
                                        progress === 100
                                          ? "COMPLETED"
                                          : progress > 0
                                            ? "IN_PROGRESS"
                                            : "TODO";
                                      setLocalTasks((prev) =>
                                        prev.map((t) =>
                                          t.id === task.id
                                            ? { ...t, progress, status }
                                            : t,
                                        ),
                                      );
                                      updateTaskMutation.mutate({
                                        taskId: task.id,
                                        updates: { progress, status },
                                      });
                                    }}
                                    className="accent-accent cursor-pointer py-1"
                                  />
                                </div>
                                <Badge
                                  className={`text-[10px] h-5 font-bold font-sans text-white border-none shrink-0 ${
                                    task.status === "COMPLETED"
                                      ? "bg-emerald-600 hover:bg-emerald-600"
                                      : task.status === "IN_PROGRESS"
                                        ? "bg-amber-500 hover:bg-amber-500"
                                        : "bg-slate-500 hover:bg-slate-500"
                                  }`}
                                >
                                  {task.status === "COMPLETED"
                                    ? "COMPLETED"
                                    : task.status === "IN_PROGRESS"
                                      ? "IN PROGRESS"
                                      : "TODO"}
                                </Badge>
                              </div>

                              {/* Compact Form for WBS Task Metadata */}
                              {(() => {
                                const match = task.title.match(/^(\d+\.\d+)/);
                                const taskCode = match ? match[1] : "";

                                let taskKpiId = task.kpi_id || task.kpiId || "";
                                if (!taskKpiId) {
                                  const desc = (
                                    task.description ||
                                    task.deliverable ||
                                    ""
                                  ).toLowerCase();
                                  const title = (
                                    task.title || ""
                                  ).toLowerCase();
                                  if (
                                    desc.includes("[kpi 6") ||
                                    title.includes("n8n") ||
                                    title.includes("automation") ||
                                    desc.includes("n8n") ||
                                    desc.includes("automation")
                                  ) {
                                    taskKpiId = "it-kpi-6";
                                  } else if (
                                    desc.includes("[kpi 5") ||
                                    title.includes("machine learning") ||
                                    title.includes("ml") ||
                                    desc.includes("machine learning") ||
                                    desc.includes("ml")
                                  ) {
                                    taskKpiId = "it-kpi-5";
                                  } else if (desc.includes("[kpi 4")) {
                                    taskKpiId = "it-kpi-4";
                                  } else if (desc.includes("[kpi 3")) {
                                    taskKpiId = "it-kpi-3";
                                  } else if (desc.includes("[kpi 2")) {
                                    taskKpiId = "it-kpi-2";
                                  } else if (desc.includes("[kpi 1")) {
                                    taskKpiId = "it-kpi-1";
                                  } else if (taskCode) {
                                    if (taskCode.startsWith("1."))
                                      taskKpiId = "it-kpi-4";
                                    else if (taskCode.startsWith("2."))
                                      taskKpiId = "it-kpi-3";
                                    else if (taskCode.startsWith("3."))
                                      taskKpiId = "it-kpi-2";
                                    else if (taskCode.startsWith("4."))
                                      taskKpiId = "it-kpi-6";
                                    else if (taskCode.startsWith("5."))
                                      taskKpiId = "it-kpi-5";
                                  }
                                }
                                if (!taskKpiId) {
                                  taskKpiId = "it-kpi-2";
                                }

                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                        Mã công việc
                                      </label>
                                      <Input
                                        defaultValue={taskCode}
                                        placeholder="Ví dụ: 4.2"
                                        className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                        onBlur={(e) => {
                                          const newCode = e.target.value.trim();
                                          if (newCode !== taskCode) {
                                            const cleanTitle = task.title
                                              .replace(/^(\d+\.\d+)\s*/, "")
                                              .trim();
                                            const newTitle = newCode
                                              ? `${newCode} ${cleanTitle}`
                                              : cleanTitle;
                                            updateTaskMutation.mutate({
                                              taskId: task.id,
                                              updates: { title: newTitle },
                                            });
                                          }
                                        }}
                                      />
                                    </div>

                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                        KPI Liên kết
                                      </label>{" "}
                                      <select
                                        value={taskKpiId}
                                        className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                        onChange={(e) => {
                                          const targetKpiId = e.target.value;
                                          const codeMatch =
                                            task.title.match(/^(\d+)\.(\d+)/);
                                          const cleanTitle = task.title
                                            .replace(/^(\d+\.\d+)\s*/, "")
                                            .trim();
                                          const subCode = codeMatch
                                            ? codeMatch[2]
                                            : "1";

                                          let prefix = "";
                                          if (report?.department_id === "CTY") {
                                            const kpiNumMatch =
                                              targetKpiId.match(/\d+/);
                                            const kpiNum = kpiNumMatch
                                              ? kpiNumMatch[0]
                                              : "";
                                            prefix = kpiNum || "1";
                                          } else {
                                            if (targetKpiId === "it-kpi-4")
                                              prefix = "1";
                                            else if (targetKpiId === "it-kpi-3")
                                              prefix = "2";
                                            else if (targetKpiId === "it-kpi-2")
                                              prefix = "3";
                                            else if (targetKpiId === "it-kpi-6")
                                              prefix = "4";
                                            else if (targetKpiId === "it-kpi-5")
                                              prefix = "5";
                                            else prefix = "1";
                                          }

                                          const newTitle = prefix
                                            ? `${prefix}.${subCode} ${cleanTitle}`
                                            : cleanTitle;
                                          updateTaskMutation.mutate({
                                            taskId: task.id,
                                            updates: {
                                              title: newTitle,
                                              kpi_id: targetKpiId,
                                            },
                                          });
                                        }}
                                      >
                                        {resolvedKpis.map((k) => (
                                          <option key={k.id} value={k.id}>
                                            {k.code || k.id.toUpperCase()}:{" "}
                                            {k.objective}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                        Sản phẩm bàn giao (Mô tả đầu ra cam kết)
                                      </label>
                                      <Input
                                        defaultValue={task.description || ""}
                                        placeholder="Ví dụ: Nghiệm thu phần mềm golive thực tế"
                                        className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200"
                                        onBlur={(e) => {
                                          if (
                                            e.target.value !==
                                            (task.description || "")
                                          ) {
                                            updateTaskMutation.mutate({
                                              taskId: task.id,
                                              updates: {
                                                description: e.target.value,
                                              },
                                            });
                                          }
                                        }}
                                      />
                                    </div>

                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                        Phụ trách
                                      </label>
                                      <Input
                                        defaultValue={
                                          task.owner_id || task.owner || ""
                                        }
                                        placeholder="Ví dụ: IT & Vendor"
                                        className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 text-slate-800 dark:text-slate-200"
                                        onBlur={(e) => {
                                          if (
                                            e.target.value !==
                                            (task.owner_id || "")
                                          ) {
                                            updateTaskMutation.mutate({
                                              taskId: task.id,
                                              updates: {
                                                owner_id: e.target.value,
                                              },
                                            });
                                          }
                                        }}
                                      />
                                    </div>

                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                                        Quý thực hiện
                                      </label>
                                      <select
                                        value={
                                          report?.quarter
                                            ? `Q${report.quarter}`
                                            : "Q1"
                                        }
                                        className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                        onChange={(e) => {
                                          const qVal = parseInt(
                                            e.target.value.replace("Q", ""),
                                          );
                                          const targetReport =
                                            departmentReports?.find(
                                              (r) => r.quarter === qVal,
                                            );
                                          if (targetReport) {
                                            updateTaskMutation.mutate({
                                              taskId: task.id,
                                              updates: {
                                                report_id: targetReport.id,
                                              },
                                            });
                                          }
                                        }}
                                      >
                                        <option value="Q1">Quý 1 (Q1)</option>
                                        <option value="Q2">Quý 2 (Q2)</option>
                                        <option value="Q3">Quý 3 (Q3)</option>
                                        <option value="Q4">Quý 4 (Q4)</option>
                                      </select>
                                    </div>
                                  </div>
                                );
                              })()}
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
                  </CardContent>
                </Card>
              );
            })()}
          </div>
        </div>

        {/* Sidebar Context (Feedback, History) */}
        <div className="space-y-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-orange-600" />
                {t("bodReport.feedbackFromBOD")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.feedback && report.feedback.length > 0 ? (
                <div className="space-y-4">
                  {report.feedback.map((fb: any) => (
                    <div
                      key={fb.id}
                      className="p-3 rounded-lg bg-orange-50 border border-orange-100 text-sm"
                    >
                      <p className="text-orange-900 leading-relaxed">
                        {fb.content}
                      </p>
                      <p className="text-[10px] text-orange-600 mt-2 font-medium">
                        BOD Admin •{" "}
                        {new Date(fb.created_at).toLocaleDateString(
                          t("common.language") === "vi" ? "vi-VN" : "en-US",
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center py-6 text-center text-slate-400">
                  <Clock className="h-8 w-8 mb-2 opacity-20" />
                  <p className="text-xs">{t("bodReport.noFeedbackYet")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-900 text-white border-none shadow-lg">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
                {t("bodReport.importantNotes")}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-slate-300 text-sm leading-relaxed">
              <ul className="list-disc pl-4 space-y-2">
                <li>{t("bodReport.note1")}</li>
                <li>{t("bodReport.note2")}</li>
                <li>{t("bodReport.note3")}</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal kế thừa nhiệm vụ từ Quý trước */}
      <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold font-heading flex items-center gap-2 text-primary">
              <Copy className="h-5 w-5 text-accent" />
              Kế thừa công việc / Action Plan từ Quý {prevQuarterNum} sang Quý {report?.quarter || 3}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Chọn các đầu việc từ Quý {prevQuarterNum} cần tiếp tục theo dõi, hoàn thiện hoặc chuyển tiếp sang Quý {report?.quarter || 3}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 py-2 pr-1">
            {!previousReportData?.tasks || previousReportData.tasks.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground italic">
                Chưa có nhiệm vụ nào được ghi nhận ở Quý {prevQuarterNum}.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/80 text-muted-foreground">
                  <span>
                    Tổng cộng: <b>{previousReportData.tasks.length}</b> nhiệm vụ ở Quý {prevQuarterNum} (Đã chọn: <b>{selectedTaskIdsToImport.length}</b>)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[11px] px-2"
                      onClick={() =>
                        setSelectedTaskIdsToImport(
                          previousReportData.tasks.map((t: any) => t.id),
                        )
                      }
                    >
                      Chọn tất cả
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[11px] px-2 text-muted-foreground"
                      onClick={() => setSelectedTaskIdsToImport([])}
                    >
                      Bỏ chọn
                    </Button>
                  </div>
                </div>

                <div className="divide-y divide-border/60 border rounded-lg bg-surface/50 max-h-[45vh] overflow-y-auto">
                  {previousReportData.tasks.map((t: any) => {
                    const isSelected = selectedTaskIdsToImport.includes(t.id);
                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          setSelectedTaskIdsToImport((prev) =>
                            isSelected
                              ? prev.filter((id) => id !== t.id)
                              : [...prev, t.id],
                          );
                        }}
                        className={`p-3 text-xs flex items-start gap-3 cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-accent/5 dark:bg-accent/10"
                            : "hover:bg-slate-50 dark:hover:bg-slate-900/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="mt-0.5 rounded border-slate-300 text-accent focus:ring-accent h-4 w-4 shrink-0 pointer-events-none"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-primary">{t.title}</span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${
                                t.status === "COMPLETED"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : t.status === "IN_PROGRESS"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-slate-50 text-slate-600 border-slate-200"
                              }`}
                            >
                              {t.status} • {t.progress || 0}%
                            </Badge>
                          </div>
                          {t.description && (
                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                              {t.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-border flex items-center justify-between sm:justify-between">
            <span className="text-[11px] text-muted-foreground italic">
              * Nhiệm vụ khi sao chép sang sẽ được đặt kỳ thực hiện là Quý {report?.quarter || 3}.
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsImportModalOpen(false)}
                className="h-8 text-xs"
              >
                Hủy
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={
                  selectedTaskIdsToImport.length === 0 ||
                  importTasksMutation.isPending
                }
                onClick={() =>
                  importTasksMutation.mutate(selectedTaskIdsToImport)
                }
                className="h-8 text-xs gradient-navy text-white-force font-semibold gap-1.5"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                Sao chép {selectedTaskIdsToImport.length} việc vào Quý {report?.quarter || 3}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
