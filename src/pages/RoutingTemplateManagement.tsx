/**
 * 🎯 Routing Template Management Page
 *
 * Admin page to manage interview routing templates
 * Features:
 * - Search and filter templates
 * - Server-side pagination
 * - Bulk selection and deletion
 * - Create/Edit/Delete templates
 * - Manage interview rounds within templates
 */

import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Building2,
  List,
  Loader2,
  AlertTriangle,
  Search,
  RefreshCw,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CreateRoutingTemplateDialog } from "@/components/routing-templates/CreateRoutingTemplateDialog";
import { EditRoutingTemplateDialog } from "@/components/routing-templates/EditRoutingTemplateDialog";
import {
  RoutingTemplateService,
  type RoutingTemplate,
} from "@/services/routingTemplateService";
import { usePermissions } from "@/hooks/usePermissions";
import { useTableExport } from "@/hooks/useTableExport";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { formatters } from "@/utils/tableExport";

interface TemplateWithStats extends RoutingTemplate {
  rounds_count?: number;
  candidates_count?: number;
  department_name?: string;
}

interface Department {
  id: number;
  name: string;
}

import { PageHeader } from "@/components/ui/responsive-layout";

export default function RoutingTemplateManagement() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const [templates, setTemplates] = useState<TemplateWithStats[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateWithStats | null>(null);
  const [templateToDelete, setTemplateToDelete] =
    useState<TemplateWithStats | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [hasDefaultTemplate, setHasDefaultTemplate] = useState(true); // Default to true to avoid flash

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Filter and search state
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<number | "all">(
    "all",
  );
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Export functionality
  const { exportCSV, exportExcel } = useTableExport({
    filename: "routing-templates",
    columns: [
      { key: "name", label: t("routingTemplates.columns.name") },
      { key: "department_name", label: t("routingTemplates.columns.dept") },
      { key: "rounds_count", label: t("routingTemplates.columns.rounds") },
      {
        key: "is_active",
        label: t("routingTemplates.columns.status"),
        format: formatters.boolean,
      },
      {
        key: "created_at",
        label: t("routingTemplates.columns.createdAt"),
        format: formatters.datetime,
      },
    ],
  });

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadTemplates();
    checkDefaultTemplate();
  }, [page, searchTerm, departmentFilter, activeFilter]);

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select("id, name")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error("❌ Error loading departments:", error);
    }
  };

  const checkDefaultTemplate = async () => {
    try {
      const { count } = await supabase
        .from("routing_templates")
        .select("*", { count: "exact", head: true })
        .is("department_id", null)
        .eq("is_active", true);

      setHasDefaultTemplate(Boolean(count && count > 0));
    } catch (error) {
      console.error("Error checking default template:", error);
    }
  };

  const loadTemplates = useCallback(async () => {
    setIsLoading(true);
    try {
      console.log("📊 Loading routing templates...");

      // Get templates with pagination
      const templatesResult =
        await RoutingTemplateService.getTemplatesPaginated({
          page,
          pageSize,
          sortBy: "created_at",
          sortOrder: "desc",
          searchTerm: searchTerm.trim() || undefined,
          departmentFilter: departmentFilter,
          activeFilter: activeFilter,
        });

      if (!templatesResult.success) {
        throw new Error(templatesResult.error);
      }

      const templatesData = templatesResult.data || [];
      setTotalCount(templatesResult.total || 0);

      // Get department names for templates
      const templateIds = templatesData.map((t) => t.id);

      // Get departments data
      const { data: departmentsData } = await supabase
        .from("departments")
        .select("id, name");

      // Get rounds count for each template
      const { data: roundsData } = await supabase
        .from("interview_routing_rules")
        .select("routing_template_id, id")
        .eq("is_active", true)
        .in("routing_template_id", templateIds);

      // Get candidates count for each template
      const { data: candidatesData } = await supabase
        .from("candidates")
        .select("routing_template_id, id")
        .in("routing_template_id", templateIds);

      // Combine data
      const templatesWithStats: TemplateWithStats[] = templatesData.map(
        (template) => {
          const roundsCount =
            roundsData?.filter((r) => r.routing_template_id === template.id)
              .length || 0;
          const candidatesCount =
            candidatesData?.filter((c) => c.routing_template_id === template.id)
              .length || 0;
          const department = departmentsData?.find(
            (d) => d.id === template.department_id,
          );
          const departmentName = department?.name || null;

          return {
            ...template,
            rounds_count: roundsCount,
            candidates_count: candidatesCount,
            department_name: departmentName,
          };
        },
      );

      setTemplates(templatesWithStats);
      console.log("✅ Loaded", templatesWithStats.length, "routing templates");
    } catch (error) {
      console.error("❌ Error loading templates:", error);
      toast.error(t("hr.errorLoadingDataDesc"));
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, searchTerm, departmentFilter, activeFilter]);

  const handleDelete = async () => {
    if (!templateToDelete) return;

    try {
      console.log("🗑/ Deleting template:", templateToDelete.id);

      // Check if template is being used
      if (
        templateToDelete.candidates_count &&
        templateToDelete.candidates_count > 0
      ) {
        toast.error(
          t("routingTemplates.deleteConfirmUsedError", {
            count: templateToDelete.candidates_count,
          }),
          { duration: 5000 },
        );
        setTemplateToDelete(null);
        return;
      }

      const { error } = await supabase
        .from("routing_templates")
        .delete()
        .eq("id", templateToDelete.id);

      if (error) throw error;

      toast.success(t("hr.deleteSuccess"));
      loadTemplates();
    } catch (error) {
      console.error("❌ Error deleting template:", error);
      toast.error(t("hr.deleteErrorDesc"));
    } finally {
      setTemplateToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    try {
      console.log("🗑/ Bulk deleting templates:", selectedIds);

      const result = await RoutingTemplateService.bulkDeleteTemplates(
        Array.from(selectedIds),
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      if (result.data && result.data.failed.length > 0) {
        toast.error(
          <div>
            <div className="font-semibold">
              {t("common.language") === "vi"
                ? "Không thể xóa một số templates:"
                : "Could not delete some templates:"}
            </div>
            <ul className="mt-2 space-y-1">
              {result.data.failed.map((f) => (
                <li key={f.id} className="text-sm">
                  • {f.name}: {f.reason}
                </li>
              ))}
            </ul>
          </div>,
          { duration: 8000 },
        );
      } else {
        toast.success(result.message || t("hr.deleteSuccess"));
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      loadTemplates();
    } catch (error) {
      console.error("❌ Error bulk deleting templates:", error);
      toast.error(t("hr.deleteErrorDesc"));
    }
  };

  const handleDeactivate = async (template: TemplateWithStats) => {
    try {
      const { error } = await supabase
        .from("routing_templates")
        .update({ is_active: !template.is_active })
        .eq("id", template.id);

      if (error) throw error;

      toast.success(
        template.is_active
          ? t("routingTemplates.toastDeactivated")
          : t("routingTemplates.toastActivated"),
      );
      loadTemplates();
    } catch (error) {
      console.error("❌ Error updating template:", error);
      toast.error(t("common.error"));
    }
  };

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(templates.map((t) => t.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (templateId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(templateId);
    } else {
      newSelected.delete(templateId);
    }
    setSelectedIds(newSelected);
  };

  // Filter change handlers (reset to page 1)
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleDepartmentFilterChange = (value: string) => {
    setDepartmentFilter(value === "all" ? "all" : parseInt(value));
    setPage(1);
  };

  const handleActiveFilterChange = (value: string) => {
    setActiveFilter(value as "all" | "active" | "inactive");
    setPage(1);
  };

  // Calculate statistics
  const stats = {
    total: totalCount,
    active: templates.filter((t) => t.is_active).length,
    totalRounds: templates.reduce((sum, t) => sum + (t.rounds_count || 0), 0),
  };

  // Calculate total pages
  const totalPages = Math.ceil(totalCount / pageSize);

  if (isLoading && page === 1) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("routingTemplates.title")}
          description={t("routingTemplates.description")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard"), href: "/" },
            {
              label: t("sidebar.menu.Routing Templates"),
              href: "/routing-templates",
            },
          ]}
          actions={
            <div className="flex gap-2">
              <Button
                onClick={() => loadTemplates()}
                variant="outline"
                size="sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {t("common.refresh")}
              </Button>
              {can.addRoutingTemplate() && (
                <Button
                  onClick={() => setIsCreating(true)}
                  className="bg-blue-600 hover:bg-blue-700 font-medium"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t("routingTemplates.createBtn")}
                </Button>
              )}
            </div>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto space-y-6">
          {/* Warning if no default template */}
          {!hasDefaultTemplate && !isLoading && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
                <div>
                  <h3 className="font-semibold text-yellow-800">
                    {t("routingTemplates.noDefaultTemplateTitle")}
                  </h3>
                  <p className="text-sm text-yellow-700">
                    {t("routingTemplates.noDefaultTemplateDesc")}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="border-yellow-300 bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
                onClick={() => setIsCreating(true)}
              >
                {t("routingTemplates.createNow")}
              </Button>
            </div>
          )}

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("routingTemplates.stats.total")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("routingTemplates.stats.active")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.active}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("routingTemplates.stats.rounds")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalRounds}</div>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("routingTemplates.searchPlaceholder")}
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Select
                    value={String(departmentFilter)}
                    onValueChange={handleDepartmentFilterChange}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue
                        placeholder={t("routingTemplates.filterDept")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t("routingTemplates.allDepts")}
                      </SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={String(dept.id)}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={activeFilter}
                    onValueChange={handleActiveFilterChange}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue
                        placeholder={t("routingTemplates.filterStatus")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t("routingTemplates.allStatuses")}
                      </SelectItem>
                      <SelectItem value="active">
                        {t("routingTemplates.activeStatus")}
                      </SelectItem>
                      <SelectItem value="inactive">
                        {t("routingTemplates.inactiveStatus")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <TableActionButtons
                  onExportCSV={() => exportCSV(templates)}
                  onExportExcel={() => exportExcel(templates)}
                  showImport={false}
                  showResetColumns={false}
                />
              </div>
            </CardContent>
          </Card>

          {/* Bulk Actions Bar */}
          {selectedIds.size > 0 && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="font-medium">
                      {t("routingTemplates.selectedCount", {
                        count: selectedIds.size,
                      })}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedIds(new Set())}
                    >
                      {t("routingTemplates.deselectBtn")}
                    </Button>
                  </div>
                  {can.deleteRoutingTemplate() && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowBulkDeleteDialog(true)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {t("routingTemplates.deleteSelected")}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Templates Table */}
          <Card>
            <CardHeader>
              <CardTitle>{t("routingTemplates.listTitle")}</CardTitle>
              <CardDescription>
                {t("hr.showingResults", {
                  start: (page - 1) * pageSize + 1,
                  end: Math.min(page * pageSize, totalCount),
                  total: totalCount,
                })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={
                            templates.length > 0 &&
                            selectedIds.size === templates.length
                          }
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.name")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.dept")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.rounds")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.candidates")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.status")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.createdAt")}
                      </TableHead>
                      <TableHead>
                        {t("routingTemplates.columns.actions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templates.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <List className="h-12 w-12 text-muted-foreground" />
                            <p className="text-muted-foreground">
                              {t("routingTemplates.noTemplates")}
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      templates.map((template) => (
                        <TableRow key={template.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.has(template.id)}
                              onCheckedChange={(checked) =>
                                handleSelectRow(template.id, checked as boolean)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {template.name}
                                </span>
                                {template.department_id === null && (
                                  <Badge
                                    variant="secondary"
                                    className="text-xs border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                                  >
                                    {t("routingTemplates.defaultBadge")}
                                  </Badge>
                                )}
                              </div>
                              {template.description && (
                                <div className="text-sm text-muted-foreground line-clamp-1">
                                  {template.description}
                                </div>
                              )}
                              {template.position_pattern && (
                                <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                                  {template.position_pattern}
                                </code>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {template.department_name ? (
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                <span>{template.department_name}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <List className="h-4 w-4 text-muted-foreground" />
                              <Badge>
                                {t("routingTemplates.roundsCount", {
                                  count: template.rounds_count || 0,
                                })}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <Badge variant="secondary">
                                {t("routingTemplates.candidatesCount", {
                                  count: template.candidates_count || 0,
                                })}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            {template.is_active ? (
                              <Badge className="bg-green-100 text-green-800">
                                {t("routingTemplates.activeStatus")}
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                {t("routingTemplates.inactiveStatus")}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {new Date(template.created_at).toLocaleDateString(
                                t("common.language") === "vi"
                                  ? "vi-VN"
                                  : "en-US",
                              )}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {can.editRoutingTemplate() && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTemplate(template);
                                    setIsEditing(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeactivate(template)}
                              >
                                {template.is_active
                                  ? t("routingTemplates.deactivateBtn")
                                  : t("routingTemplates.activateBtn")}
                              </Button>
                              {can.deleteRoutingTemplate() && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setTemplateToDelete(template)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {/* Pagination Controls */}
                {templates.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4 px-4">
                    {/* Left: Result count */}
                    <div className="text-sm text-muted-foreground">
                      {t("hr.showingResults", {
                        start: (page - 1) * pageSize + 1,
                        end: Math.min(page * pageSize, totalCount),
                        total: totalCount,
                      })}
                    </div>

                    {/* Center: Page navigation */}
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className={
                              page === 1
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>

                        {/* Generate page numbers */}
                        {Array.from(
                          { length: Math.min(5, totalPages) },
                          (_, i) => {
                            const startPage = Math.max(1, page - 2);
                            const pageNum = startPage + i;
                            if (pageNum > totalPages) return null;

                            return (
                              <PaginationItem key={pageNum}>
                                <PaginationLink
                                  onClick={() => setPage(pageNum)}
                                  isActive={pageNum === page}
                                  className="cursor-pointer"
                                >
                                  {pageNum}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          },
                        )}

                        <PaginationItem>
                          <PaginationNext
                            onClick={() =>
                              setPage((p) => Math.min(totalPages, p + 1))
                            }
                            className={
                              page === totalPages
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>

                    {/* Right: Page size info */}
                    <div className="text-sm text-muted-foreground">
                      {pageSize} / {t("interviewer.pageText")}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Create Dialog */}
          <CreateRoutingTemplateDialog
            open={isCreating}
            onOpenChange={setIsCreating}
            onSuccess={() => {
              setIsCreating(false);
              loadTemplates();
            }}
            hasDefaultTemplate={hasDefaultTemplate}
          />

          {/* Edit Dialog */}
          {selectedTemplate && (
            <EditRoutingTemplateDialog
              open={isEditing}
              onOpenChange={setIsEditing}
              template={selectedTemplate}
              onSuccess={() => {
                setIsEditing(false);
                setSelectedTemplate(null);
                loadTemplates();
              }}
            />
          )}

          {/* Delete Confirmation Dialog */}
          <AlertDialog
            open={!!templateToDelete}
            onOpenChange={(open) => !open && setTemplateToDelete(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  {t("routingTemplates.deleteConfirmTitle")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("routingTemplates.deleteConfirmDesc", {
                    name: templateToDelete?.name,
                  })}
                  {templateToDelete?.candidates_count &&
                  templateToDelete.candidates_count > 0 ? (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-700 font-semibold">
                        ⚠️{" "}
                        {t("routingTemplates.deleteConfirmUsedError", {
                          count: templateToDelete.candidates_count,
                        })}
                      </p>
                      <p className="text-red-600 text-sm mt-1">
                        {t("routingTemplates.deleteConfirmUsedDetail")}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="text-sm">
                        {t("routingTemplates.deleteConfirmRoundsWarning")}
                      </p>
                    </div>
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-red-600 hover:bg-red-700"
                  disabled={Boolean(
                    templateToDelete?.candidates_count &&
                      templateToDelete.candidates_count > 0,
                  )}
                >
                  {t("common.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Bulk Delete Confirmation Dialog */}
          <AlertDialog
            open={showBulkDeleteDialog}
            onOpenChange={setShowBulkDeleteDialog}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  {t("common.language") === "vi"
                    ? "Xác nhận xóa nhiều Templates"
                    : "Confirm Bulk Delete Templates"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  <div className="space-y-2">
                    <p>
                      {t("common.language") === "vi"
                        ? `Bạn có chắc muốn xóa ${selectedIds.size} templates đã chọn?`
                        : `Are you sure you want to delete ${selectedIds.size} selected templates?`}
                    </p>
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-yellow-800 text-sm">
                        {t("common.language") === "vi"
                          ? "⚠️ Lưu ý: Templates đang được sử dụng bởi ứng viên sẽ không thể xóa."
                          : "⚠️ Note: Templates currently used by candidates cannot be deleted."}
                      </p>
                    </div>
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleBulkDelete}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {t("common.delete")} {selectedIds.size} templates
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
