import { useState } from "react";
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
  FileText,
  Building2,
  Users,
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
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [quarterFilter, setQuarterFilter] = useState<string>("ALL");

  // Fetch departments list
  const { data: departments } = useQuery({
    queryKey: ["departments-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("departments")
        .select("*")
        .order("name");
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch Manager's reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ["manager-bod-reports"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      // Check if user is admin
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      const isAdmin = profile?.role === "admin";

      let query = supabase
        .from("bod_quarterly_reports")
        .select(
          `
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `,
        )
        .order("year", { ascending: false })
        .order("quarter", { ascending: false });

      if (!isAdmin) {
        query = query.eq("manager_id", user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const filteredReports =
    reports?.filter((report) => {
      if (deptFilter !== "ALL" && report.department_id !== deptFilter)
        return false;
      if (yearFilter !== "ALL" && report.year.toString() !== yearFilter)
        return false;
      if (
        quarterFilter !== "ALL" &&
        report.quarter.toString() !== quarterFilter
      )
        return false;
      return true;
    }) || [];

  // Create report mutation
  const createReportMutation = useMutation({
    mutationFn: async (newReport: {
      year: number;
      quarter: number;
      department_id: string;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const departmentCode = newReport.department_id;

      // Check if report already exists for this year/quarter/department
      const { data: existingReport } = await supabase
        .from("bod_quarterly_reports")
        .select("id")
        .eq("year", newReport.year)
        .eq("quarter", newReport.quarter)
        .eq("department_id", departmentCode)
        .maybeSingle();

      if (existingReport) {
        throw new Error(
          t("bodReport.errorReportExists", {
            quarter: newReport.quarter,
            year: newReport.year,
          }),
        );
      }

      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .insert([
          {
            year: newReport.year,
            quarter: newReport.quarter,
            department_id: departmentCode,
            manager_id: user.id,
            status: "DRAFT",
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });
      setIsCreateDialogOpen(false);
      toast({
        title: t("common.success"),
        description: t("bodReport.successReportCreated"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("common.error"),
        description: error.message || t("common.error"),
        variant: "destructive",
      });
    },
  });

  // Toggle submit status mutation
  const toggleSubmitMutation = useMutation({
    mutationFn: async ({
      reportId,
      currentStatus,
    }: {
      reportId: string;
      currentStatus: string;
    }) => {
      const newStatus = currentStatus === "SUBMITTED" ? "DRAFT" : "SUBMITTED";
      const { error } = await supabase
        .from("bod_quarterly_reports")
        .update({ status: newStatus })
        .eq("id", reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      toast({
        title: t("common.success"),
        description: "Đã cập nhật trạng thái báo cáo thành công.",
        variant: "default",
      });
    },
    onError: (error: any) => {
      toast({
        title: t("common.error"),
        description: error.message || "Không thể cập nhật trạng thái báo cáo.",
        variant: "destructive",
      });
    },
  });

  // If we are editing, show the editor instead
  if (editingReportId) {
    return (
      <ReportEditor
        reportId={editingReportId}
        onBack={() => setEditingReportId(null)}
      />
    );
  }

  const activeReportDepts = Array.from(
    new Set((reports || []).map((r) => r.department_id).filter(Boolean)),
  );

  const activeReportYears = Array.from(
    new Set((reports || []).map((r) => r.year).filter(Boolean)),
  ).sort((a, b) => b - a);

  if (isLoading)
    return (
      <div className="h-64 flex items-center justify-center animate-pulse bg-slate-50 rounded-xl">
        {t("common.loading")}
      </div>
    );

  return (
    <div className="space-y-6 text-left font-sans">
      <Card className="card-executive relative overflow-hidden p-6 bg-surface border border-border rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="eyebrow block">Báo cáo cấp quản lý</span>
            <CardTitle className="text-lg font-bold text-primary mt-1 font-heading">
              {t("bodReport.manageDeptReports")}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {t("bodReport.manageDeptReportsDesc")}
            </p>
          </div>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="gradient-navy hover:opacity-95 text-white-force font-heading shadow-sm shrink-0"
          >
            <Plus className="h-4 w-4 mr-2 text-white-force" />
            <span className="text-white-force">{t("bodReport.newReport")}</span>
          </Button>
        </div>
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
      </Card>

      {/* Filters Bar */}
      <div className="card-executive p-3.5 flex flex-wrap items-center gap-6 bg-surface border border-border rounded-xl shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Bộ phận:
          </span>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-surface text-primary focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
          >
            <option value="ALL">Tất cả bộ phận</option>
            {activeReportDepts.map((code: string) => {
              const deptMeta = departments?.find((d: any) => d.code === code);
              const label =
                code === "CTY"
                  ? "Cấp Công ty"
                  : deptMeta
                    ? `Phòng ${deptMeta.name}`
                    : `Phòng ${code}`;
              return (
                <option key={code} value={code}>
                  {label}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Năm:
          </span>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-surface text-primary focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
          >
            <option value="ALL">Tất cả năm</option>
            {activeReportYears.map((year: number) => (
              <option key={year} value={year.toString()}>
                Năm {year}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Quý:
          </span>
          <select
            value={quarterFilter}
            onChange={(e) => setQuarterFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-surface text-primary focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
          >
            <option value="ALL">Tất cả quý</option>
            <option value="1">Quý 1</option>
            <option value="2">Quý 2</option>
            <option value="3">Quý 3</option>
            <option value="4">Quý 4</option>
          </select>
        </div>
      </div>

      {filteredReports.length > 0 ? (
        (() => {
          // Group reports by Year & Quarter to support clean group-by dashboard representation
          const groupKeys: string[] = [];
          const groupedReports: Record<string, typeof filteredReports> = {};

          filteredReports.forEach((report) => {
            const key = `Quý ${report.quarter}, Năm ${report.year}`;
            if (!groupedReports[key]) {
              groupedReports[key] = [];
              groupKeys.push(key);
            }
            groupedReports[key].push(report);
          });

          return (
            <div className="space-y-8">
              {groupKeys.map((groupKey) => (
                <div key={groupKey} className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-border/80 pb-2">
                    <span className="text-sm font-extrabold text-primary font-heading tracking-tight flex items-center gap-1.5">
                      <span className="w-1.5 h-3 bg-accent rounded-full inline-block"></span>
                      {groupKey}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] py-0 px-2 font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full border-none"
                    >
                      {groupedReports[groupKey].length} báo cáo
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {groupedReports[groupKey].map((report) => (
                      <Card
                        key={report.id}
                        className="card-executive hover:border-accent/40 bg-surface border border-border rounded-xl transition-all hover:shadow-sm"
                      >
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center space-x-4">
                              <div className="h-12 w-12 rounded-xl bg-primary-soft flex items-center justify-center text-primary border border-primary/10">
                                <FileText className="h-6 w-6" />
                              </div>
                              <div>
                                <h4 className="font-heading font-bold text-primary text-base">
                                  {report.department?.name === "Công ty" ||
                                  report.department?.name === "CTY"
                                    ? "Báo cáo Cấp Công ty"
                                    : `Báo cáo Phòng: ${report.department?.name || t("bodReport.unknownDept")}`}
                                </h4>
                                <div className="mt-1 flex items-center">
                                  {report.department?.name === "Công ty" ||
                                  report.department?.name === "CTY" ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-150 dark:border-blue-900/60 font-sans tracking-wide">
                                      <Building2 className="h-3.5 w-3.5" />
                                      KPI CẤP CÔNG TY
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-150 dark:border-emerald-900/60 font-sans tracking-wide">
                                      <Users className="h-3.5 w-3.5" />
                                      KPI BỘ PHẬN
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-3">
                              <div className="text-right hidden md:block">
                                <span className="eyebrow block">
                                  {t("common.status")}
                                </span>
                                <Badge
                                  className={`mt-1 font-heading text-[10px] tracking-wider uppercase text-white border-none shrink-0 ${
                                    report.status === "COMPLETED"
                                      ? "bg-emerald-600 hover:bg-emerald-600"
                                      : report.status === "SUBMITTED"
                                        ? "bg-indigo-600 hover:bg-indigo-600"
                                        : "bg-slate-500 hover:bg-slate-500"
                                  }`}
                                >
                                  {report.status}
                                </Badge>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-border hover:bg-muted font-heading font-semibold text-xs"
                                onClick={() => setEditingReportId(report.id)}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                {t("bodReport.details")}
                              </Button>
                              <Button
                                size="sm"
                                onClick={() =>
                                  toggleSubmitMutation.mutate({
                                    reportId: report.id,
                                    currentStatus: report.status,
                                  })
                                }
                                disabled={toggleSubmitMutation.isPending}
                                className="gradient-navy hover:opacity-95 text-white-force font-heading font-semibold text-xs"
                              >
                                <Send className="h-4 w-4 mr-2 text-white-force" />
                                <span className="text-white-force">
                                  {report.status === "SUBMITTED"
                                    ? "Hủy gửi duyệt"
                                    : t("bodReport.submitApproval")}
                                </span>
                              </Button>
                            </div>
                          </div>

                          {/* Quick stats for tasks */}
                          <div className="mt-6 pt-6 border-t border-border grid grid-cols-2 md:grid-cols-4 gap-4 font-sans">
                            <div className="p-3 rounded-lg bg-surface-2 flex items-center space-x-3 border border-border/50">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <span className="eyebrow block">
                                  {t("bodReport.tasks")}
                                </span>
                                <p className="text-sm font-bold text-primary mt-0.5 num">
                                  {report.tasks?.length || 0}
                                </p>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-surface-2 flex items-center space-x-3 border border-border/50">
                              <CheckCircle2 className="h-4 w-4 text-success" />
                              <div>
                                <span className="eyebrow block">
                                  {t("bodReport.statusCompleted")}
                                </span>
                                <p className="text-sm font-bold text-success mt-0.5 num">
                                  {report.tasks?.filter(
                                    (t: any) => t.status === "COMPLETED",
                                  ).length || 0}
                                </p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        })()
      ) : (
        <div className="text-center py-20 bg-white border border-dashed border-slate-300 rounded-2xl">
          <FileText className="h-16 w-16 mx-auto mb-4 text-slate-200" />
          <h3 className="text-xl font-bold text-slate-700">
            {t("bodReport.noReportsYet")}
          </h3>
          <p className="text-slate-500 max-w-sm mx-auto mt-2">
            {t("bodReport.noReportsYetDesc")}
          </p>
        </div>
      )}

      {/* Create Dialog */}
      <EnhancedDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        title={t("bodReport.createNewReport")}
        description={t("bodReport.createNewReportDesc")}
      >
        <FormContainer
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            createReportMutation.mutate({
              year: parseInt(formData.get("year") as string),
              quarter: parseInt(formData.get("quarter") as string),
              department_id: formData.get("department_id") as string,
            });
          }}
          loading={createReportMutation.isPending}
          onCancel={() => setIsCreateDialogOpen(false)}
          submitText={t("bodReport.createReport")}
          cancelText={t("common.cancel")}
        >
          <FormSection title={t("bodReport.basicInfo")}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label={t("bodReport.year")}>
                <Input
                  name="year"
                  type="number"
                  defaultValue={new Date().getFullYear()}
                  required
                />
              </FormField>
              <FormField label={t("bodReport.quarter")}>
                <Input
                  name="quarter"
                  type="number"
                  min="1"
                  max="4"
                  defaultValue={Math.floor(new Date().getMonth() / 3) + 1}
                  required
                />
              </FormField>
              <FormField label="Bộ phận / Cấp độ">
                <select
                  name="department_id"
                  className="flex h-10 w-full rounded-md border border-input bg-surface text-slate-800 dark:text-slate-200 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900"
                  required
                >
                  {(
                    departments || [
                      { code: "IT", name: "Phòng IT" },
                      { code: "CTY", name: "Công ty" },
                    ]
                  ).map((dept: any) => (
                    <option key={dept.code} value={dept.code}>
                      {dept.name === "Công ty" || dept.code === "CTY"
                        ? "Cấp Công ty (CTY)"
                        : `Bộ phận: ${dept.name}`}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </FormSection>
        </FormContainer>
      </EnhancedDialog>
    </div>
  );
};
