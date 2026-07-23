import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Plus,
  Edit,
  Trash2,
  Upload,
  Download,
  Search,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { EmployeeImportService } from "@/services/employeeImportService";
import { CreateEmployeeFromCandidateDialog } from "@/components/CreateEmployeeFromCandidateDialog";
import { positionsService, PositionOption } from "@/services/positionsService";
import { ImportExportService } from "@/services/importExportService";
import { EmployeeAssetDetailDialog } from "@/components/EmployeeAssetDetailDialog";

import { PageHeader } from "./ui/responsive-layout";
import { employeeService } from "@/services/employeeService";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Employee {
  id: string;
  employee_code?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  position?: string;
  department?: string;
  team?: string;
  office_location?: string;
  hire_date?: string;
  employment_status?: string;
  is_system_user?: boolean;
  signature_url?: string;
  created_at?: string;
}

export function EmployeeManagement() {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState<Partial<Employee>>({});
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [deleteSignature, setDeleteSignature] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [positions, setPositions] = useState<PositionOption[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  // Bulk selection state
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(
    new Set(),
  );

  // Sorting state
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  // Asset detail state
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);

  const { toast } = useToast();

  const employeeImportService = new EmployeeImportService();

  useEffect(() => {
    loadEmployees();
    loadDepartments();
    loadPositions();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [searchTerm, selectedDepartment, selectedStatus, employees, sortConfig]);

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (error) {
        console.error("Error loading departments:", error);
        // Fallback to default departments if table doesn't exist or has no data
        setDepartments([]);
        return;
      }

      setDepartments(data || []);
    } catch (error) {
      console.error("Error loading departments:", error);
      setDepartments([]);
    }
  };

  const loadPositions = async () => {
    try {
      const result = await positionsService.getActivePositions();
      if (result.success && result.data) {
        setPositions(result.data);
      } else {
        setPositions([]);
      }
    } catch (error) {
      console.error("Error loading positions:", error);
      setPositions([]);
    }
  };

  const loadEmployees = async () => {
    setLoading(true);
    try {
      // Query employees table instead of profiles
      const { data, error } = await supabase
        .from("employees")
        .select(
          `
          *,
          user:user_id (
            id,
            email,
            role,
            is_active
          )
        `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Transform data to match Employee interface
      const transformedData =
        data?.map((emp) => ({
          ...emp,
          is_system_user: !!emp.user_id, // Has user account if user_id is set
        })) || [];

      setEmployees(transformedData);
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: t(
          "employees.loadError",
          "Không thể tải danh sách nhân viên",
        ),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = [...employees]; // Create a copy

    // Filter by search term
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (emp) =>
          emp.full_name?.toLowerCase().includes(lowerSearch) ||
          emp.email?.toLowerCase().includes(lowerSearch) ||
          emp.employee_code?.toLowerCase().includes(lowerSearch) ||
          emp.department?.toLowerCase().includes(lowerSearch) ||
          emp.position?.toLowerCase().includes(lowerSearch),
      );
    }

    // Filter by department
    if (selectedDepartment && selectedDepartment !== "all") {
      filtered = filtered.filter(
        (emp) =>
          emp.department?.toLowerCase().trim() ===
          selectedDepartment.toLowerCase().trim(),
      );
    }

    // Filter by status
    if (selectedStatus && selectedStatus !== "all") {
      filtered = filtered.filter(
        (emp) => (emp.employment_status || "ACTIVE") === selectedStatus,
      );
    }

    // Apply sorting
    if (sortConfig) {
      filtered.sort((a, b) => {
        // Handle nested properties or special cases if needed, but for now simple property access
        const key = sortConfig.key as keyof Employee;
        const aValue = a[key] ?? "";
        const bValue = b[key] ?? "";

        if (aValue < bValue) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }

    setFilteredEmployees(filtered);
    // Reset to page 1 whenever filters change
    setCurrentPage(1);
  };

  const handleSort = (key: string) => {
    setSortConfig(
      (current: { key: string; direction: "asc" | "desc" } | null) => {
        if (current?.key === key) {
          return {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          };
        }
        return { key, direction: "asc" };
      },
    );
  };

  const renderSortableHeader = (label: string, key: string) => {
    const isSorted = sortConfig?.key === key;
    return (
      <TableHead
        className="cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => handleSort(key)}
      >
        <div className="flex items-center gap-1">
          {label}
          {isSorted ? (
            sortConfig.direction === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowDown className="h-4 w-4" />
            )
          ) : (
            <ArrowUpDown className="h-4 w-4 opacity-0 group-hover:opacity-50" />
          )}
        </div>
      </TableHead>
    );
  };

  // Pagination helper
  const paginateData = <T,>(
    data: T[],
    page: number,
    perPage: number = itemsPerPage,
  ) => {
    const startIndex = (page - 1) * perPage;
    const endIndex = startIndex + perPage;
    const paginatedItems = data.slice(startIndex, endIndex);
    const totalPages = Math.ceil(data.length / perPage);

    return {
      items: paginatedItems,
      currentPage: page,
      totalPages,
      totalItems: data.length,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  };

  const paginatedEmployees = paginateData<Employee>(
    filteredEmployees,
    currentPage,
  );

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedEmployees.size === 0) {
      toast({
        title: t("common.error"),
        description: t(
          "employees.selectAtLeastOne",
          "Vui lòng chọn ít nhất một nhân viên",
        ),
        variant: "destructive",
      });
      return;
    }

    const confirmed = window.confirm(
      t("employees.confirmBulkDelete", { count: selectedEmployees.size }),
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from("employees")
        .delete()
        .in("id", Array.from(selectedEmployees));

      if (error) throw error;

      toast({
        title: t("common.success"),
        description: t(
          "employees.deleteSuccessCount",
          `Đã xóa ${selectedEmployees.size} nhân viên`,
        ),
      });

      setSelectedEmployees(new Set());
      loadEmployees();
    } catch (error) {
      console.error("Error bulk deleting employees:", error);
      toast({
        title: t("common.error"),
        description: t("employees.deleteError", "Không thể xóa nhân viên"),
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    if (!formData.full_name) {
      toast({
        title: t("common.error"),
        description: t("employees.fullNameRequired", "Họ tên là bắt buộc"),
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      let finalSignatureUrl = editingEmployee?.signature_url;

      if (deleteSignature) {
        finalSignatureUrl = null as any;
      } else if (signatureFile) {
        const idToUse = editingEmployee?.id || "new_temp";
        const uploadResult = await employeeService.uploadSignature(
          signatureFile,
          idToUse,
        );
        if (uploadResult.success && uploadResult.data) {
          finalSignatureUrl = uploadResult.data.url;
        }
      }

      // Remove computed/joined fields that don't exist in employees table
      const { is_system_user, user, ...cleanFormData } = formData as any;
      const submissionData = {
        ...cleanFormData,
        signature_url: finalSignatureUrl,
      };

      if (editingEmployee) {
        // Update employee
        const { error } = await supabase
          .from("employees")
          .update(submissionData)
          .eq("id", editingEmployee.id);

        if (error) throw error;

        toast({
          title: t("common.success"),
          description: t("employees.saveSuccess"),
        });
      } else {
        // Create new employee (source = 'MANUAL')
        const { error } = await supabase.from("employees").insert([
          {
            ...submissionData,
            source: "MANUAL",
          },
        ]);

        if (error) throw error;

        toast({
          title: t("common.success"),
          description: t("employees.addSuccess"),
        });
      }

      setShowDialog(false);
      setEditingEmployee(null);
      setFormData({});
      setSignatureFile(null);
      setDeleteSignature(false);
      loadEmployees();
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const employee = employees.find((e) => e.id === id);
    if (
      !confirm(
        t("employees.confirmDeleteSingle", { name: employee?.full_name || "" }),
      )
    )
      return;

    try {
      const { error } = await supabase.from("employees").delete().eq("id", id);

      if (error) throw error;

      toast({
        title: t("common.success"),
        description: t("employees.deleteSuccess"),
      });

      loadEmployees();
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn file để import",
        variant: "destructive",
      });
      return;
    }

    try {
      // Parse CSV
      const employeeData = await employeeImportService.parseCSV(importFile);

      // Import
      const result = await employeeImportService.importEmployees(employeeData);

      toast({
        title: result.success
          ? t("common.success")
          : t("employees.importWarning", "Hoàn thành với lỗi"),
        description: t("employees.importSuccess", { summary: result.summary }),
        variant: result.success ? "default" : "destructive",
      });

      if (result.errors.length > 0) {
        console.log("Import errors:", result.errors);
      }

      setShowImportDialog(false);
      setImportFile(null);
      loadEmployees();
    } catch (error: any) {
      toast({
        title: t("employees.importError", "Lỗi import"),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData(employee);
    setShowDialog(true);
  };

  const openNewDialog = () => {
    setEditingEmployee(null);
    setFormData({
      employment_status: "ACTIVE",
      department: "IT",
    });
    setShowDialog(true);
  };

  const downloadTemplate = () => {
    // Create CSV template
    const headers = [
      "employee_code",
      "full_name",
      "email",
      "phone",
      "position",
      "department",
      "team",
      "office_location",
      "hire_date",
      "employment_status",
    ];
    const exampleRow = [
      "NV001",
      "Nguyễn Văn A",
      "nguyenvana@company.com",
      "0912345678",
      "Developer",
      "IT",
      "Backend Team",
      "Hà Nội",
      "2024-01-15",
      "ACTIVE",
    ];

    const csvContent = [headers.join(","), exampleRow.join(",")].join("\n");

    // Create blob and download
    const blob = new Blob(["\ufeff" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "employee_import_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: t("employees.templateDownloadSuccess", "Tải template thành công"),
      description: t(
        "employees.templateDownloaded",
        "File mẫu đã được tải xuống",
      ),
    });
  };

  const getStatusBadge = (status?: string) => {
    const variants: any = {
      ACTIVE: {
        variant: "default",
        label: t("employees.statusActive", "Đang làm"),
      },
      INACTIVE: {
        variant: "secondary",
        label: t("employees.statusInactive", "Không hoạt động"),
      },
      ON_LEAVE: {
        variant: "outline",
        label: t("employees.statusOnLeave", "Nghỉ phép"),
      },
      TERMINATED: {
        variant: "destructive",
        label: t("employees.statusTerminated", "Đã nghỉ"),
      },
    };

    const config = variants[status || "ACTIVE"] || variants.ACTIVE;

    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="page-container flex flex-col h-screen overflow-hidden bg-[#fafafa]">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full flex-shrink-0">
        <PageHeader
          title={t("employees.title")}
          description={t("employees.description")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard"), href: "/" },
            { label: t("sidebar.menu.Nhân viên"), href: "/employees" },
          ]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadEmployees}
                className="header-action-button"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {t("employees.refreshBtn")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="header-action-button"
                onClick={() => {
                  ImportExportService.exportEmployees(
                    employees,
                    "danh_sach_nhan_vien",
                  );
                  toast({
                    title: t("common.success"),
                    description: t(
                      "employees.exporting",
                      "Đang tải xuống danh sách nhân viên...",
                    ),
                  });
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                {t("employees.exportExcel")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="header-action-button"
                onClick={downloadTemplate}
              >
                <Download className="h-4 w-4 mr-2" />
                {t("employees.downloadTemplate")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="header-action-button"
                onClick={() => setShowImportDialog(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                {t("employees.importCsv")}
              </Button>
              <CreateEmployeeFromCandidateDialog
                onEmployeeCreated={loadEmployees}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={openNewDialog}
                className="header-action-button"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("employees.addEmployee")}
              </Button>
            </div>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1400px] space-y-6">
          {/* Search & Filters Section - Redesigned using Grid for better control */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="sm:col-span-2 lg:col-span-2 relative group-focus-within:ring-2 group-focus-within:ring-red-500/20 rounded-xl transition-all">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400 group-focus-within:text-red-500 transition-colors" />
              </div>
              <Input
                placeholder={t("employees.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-12 h-12 text-base bg-gray-50 hover:bg-white focus:bg-white border-gray-200 focus:border-red-500 focus:ring-0 rounded-xl transition-all shadow-sm"
              />
            </div>

            <div className="col-span-1 flex items-center gap-3">
              <Select
                value={selectedDepartment}
                onValueChange={setSelectedDepartment}
              >
                <SelectTrigger className="w-full h-12 bg-gray-50 hover:bg-white focus:bg-white border-gray-200 focus:border-red-500 focus:ring-0 rounded-xl transition-all shadow-sm">
                  <span className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-400" />
                    <SelectValue placeholder={t("employees.allDepartments")} />
                  </span>
                </SelectTrigger>
                <SelectContent className="rounded-xl border-gray-200 shadow-2xl">
                  <SelectItem value="all" className="font-medium">
                    🌍 {t("employees.allDepartments")}
                  </SelectItem>
                  {departments.map((dept: any) => (
                    <SelectItem key={dept.id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-1 flex items-center gap-3">
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-full h-12 bg-gray-50 hover:bg-white focus:bg-white border-gray-200 focus:border-red-500 focus:ring-0 rounded-xl transition-all shadow-sm">
                  <span className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-400" />
                    <SelectValue
                      placeholder={t(
                        "employees.allStatuses",
                        "Tất cả trạng thái",
                      )}
                    />
                  </span>
                </SelectTrigger>
                <SelectContent className="rounded-xl border-gray-200 shadow-2xl">
                  <SelectItem value="all" className="font-medium">
                    💼 {t("employees.allStatuses", "Tất cả trạng thái")}
                  </SelectItem>
                  <SelectItem value="ACTIVE">Đang làm</SelectItem>
                  <SelectItem value="INACTIVE">Không hoạt động</SelectItem>
                  <SelectItem value="ON_LEAVE">Nghỉ phép</SelectItem>
                  <SelectItem value="TERMINATED">Đã nghỉ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-1 sm:col-span-2 lg:col-span-1 flex items-center gap-2">
              <Button
                variant="outline"
                onClick={loadEmployees}
                className="flex-1 h-12 rounded-xl border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all font-medium"
              >
                <RefreshCw
                  className={cn("h-4 w-4 mr-2", loading && "animate-spin")}
                />
                {t("employees.refreshBtn")}
              </Button>
            </div>
          </div>

          {/* Table Toolbar (Bulk Actions) */}
          {selectedEmployees.size > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
                  {selectedEmployees.size}
                </div>
                <span className="text-sm font-medium text-blue-900">
                  {t("employees.selectedCount", {
                    count: selectedEmployees.size,
                  })}
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedEmployees(new Set())}
                  className="bg-white"
                >
                  {t("employees.deselect")}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleBulkDelete}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  {t("employees.deletePermanent")}
                </Button>
              </div>
            </div>
          )}

          {/* Table Container */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {loading ? (
              <div className="text-center py-20">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-red-600 border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
                <p className="mt-4 text-gray-500 font-medium">
                  {t("common.loading")}
                </p>
              </div>
            ) : (
              <>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={
                              paginatedEmployees.items.length > 0 &&
                              paginatedEmployees.items.every((emp) =>
                                selectedEmployees.has(emp.id),
                              )
                            }
                            onCheckedChange={(checked) => {
                              if (checked) {
                                const allIds = new Set([
                                  ...Array.from(selectedEmployees),
                                  ...paginatedEmployees.items.map(
                                    (emp) => emp.id,
                                  ),
                                ]);
                                setSelectedEmployees(allIds);
                              } else {
                                const newSet = new Set(selectedEmployees);
                                paginatedEmployees.items.forEach((emp) =>
                                  newSet.delete(emp.id),
                                );
                                setSelectedEmployees(newSet);
                              }
                            }}
                          />
                        </TableHead>
                        {renderSortableHeader(
                          t("employees.employeeCode"),
                          "employee_code",
                        )}
                        {renderSortableHeader(
                          t("employees.fullName"),
                          "full_name",
                        )}
                        {renderSortableHeader(t("common.email"), "email")}
                        {renderSortableHeader(t("common.phone"), "phone")}
                        {renderSortableHeader(t("common.position"), "position")}
                        {renderSortableHeader(
                          t("common.department"),
                          "department",
                        )}
                        {renderSortableHeader(
                          t("common.status"),
                          "employment_status",
                        )}
                        {renderSortableHeader(
                          t("employees.accountStatus"),
                          "is_system_user",
                        )}
                        <TableHead>{t("common.actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedEmployees.items.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={10}
                            className="text-center text-muted-foreground"
                          >
                            {t(
                              "employees.emptyEmployees",
                              "Không có nhân viên nào",
                            )}
                          </TableCell>
                        </TableRow>
                      ) : (
                        paginatedEmployees.items.map((employee) => (
                          <TableRow key={employee.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedEmployees.has(employee.id)}
                                onCheckedChange={(checked) => {
                                  const newSet = new Set(selectedEmployees);
                                  if (checked) {
                                    newSet.add(employee.id);
                                  } else {
                                    newSet.delete(employee.id);
                                  }
                                  setSelectedEmployees(newSet);
                                }}
                              />
                            </TableCell>
                            <TableCell className="font-mono">
                              {employee.employee_code || "-"}
                            </TableCell>
                            <TableCell className="font-medium">
                              {employee.full_name || "-"}
                            </TableCell>
                            <TableCell>{employee.email || "-"}</TableCell>
                            <TableCell>{employee.phone || "-"}</TableCell>
                            <TableCell>{employee.position || "-"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {employee.department || "-"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(employee.employment_status)}
                            </TableCell>
                            <TableCell>
                              {employee.is_system_user ? (
                                <Badge
                                  variant="default"
                                  className="bg-green-600"
                                >
                                  ✓ {t("employees.hasAccount")}
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  - {t("employees.noAccount")}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-blue-600 border-blue-200 hover:bg-blue-50"
                                  onClick={() => setDetailEmployee(employee)}
                                  title={t("employees.statsTitle")}
                                >
                                  {t("employees.statsTitle")}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEditDialog(employee)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDelete(employee.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Controls */}
                {paginatedEmployees.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {t("common.page", "Trang")}{" "}
                      {paginatedEmployees.currentPage} /{" "}
                      {paginatedEmployees.totalPages} (
                      {t("common.showing", "Hiển thị")}{" "}
                      {paginatedEmployees.items.length} /{" "}
                      {paginatedEmployees.totalItems}{" "}
                      {t("sidebar.menu.Nhân viên", "nhân viên")})
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={!paginatedEmployees.hasPrev}
                      >
                        {t("common.previous", "Trước")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((p) =>
                            Math.min(p + 1, paginatedEmployees.totalPages),
                          )
                        }
                        disabled={!paginatedEmployees.hasNext}
                      >
                        {t("common.next", "Tiếp")}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-4 text-sm text-muted-foreground">
                  {t("employees.totalItems", "Tổng số")}:{" "}
                  {paginatedEmployees.totalItems}{" "}
                  {t("sidebar.menu.Nhân viên", "nhân viên")}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingEmployee
                ? t("employees.editEmployee")
                : t("employees.addNewEmployee")}
            </DialogTitle>
            <DialogDescription>
              {t("employees.fillInformation")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{t("employees.employeeCode")}</Label>
              <Input
                value={formData.employee_code || ""}
                onChange={(e) =>
                  setFormData({ ...formData, employee_code: e.target.value })
                }
                placeholder="NV001"
              />
            </div>
            <div>
              <Label>{t("employees.fullName")} *</Label>
              <Input
                value={formData.full_name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div>
              <Label>{t("common.email")}</Label>
              <Input
                type="email"
                value={formData.email || ""}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="nva@company.com"
              />
            </div>
            <div>
              <Label>{t("common.phone")}</Label>
              <Input
                value={formData.phone || ""}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="0901234567"
              />
            </div>
            <div>
              <Label>{t("common.position")}</Label>
              <Select
                value={formData.position}
                onValueChange={(value) =>
                  setFormData({ ...formData, position: value })
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("employees.selectPosition", "Chọn chức vụ")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {positions.map((pos: PositionOption) => (
                    <SelectItem key={pos.id} value={pos.position_name}>
                      {pos.position_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("common.department")}</Label>
              <Select
                value={formData.department}
                onValueChange={(value) =>
                  setFormData({ ...formData, department: value })
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t(
                      "employees.selectDepartment",
                      "Chọn bộ phận",
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept: any) => (
                    <SelectItem key={dept.id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("employees.team")}</Label>
              <Input
                value={formData.team || ""}
                onChange={(e) =>
                  setFormData({ ...formData, team: e.target.value })
                }
                placeholder="Engineering"
              />
            </div>
            <div>
              <Label>{t("common.status")}</Label>
              <Select
                value={formData.employment_status}
                onValueChange={(value) =>
                  setFormData({ ...formData, employment_status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">
                    {t("employees.statusActive")}
                  </SelectItem>
                  <SelectItem value="ON_LEAVE">
                    {t("employees.statusOnLeave")}
                  </SelectItem>
                  <SelectItem value="INACTIVE">
                    {t("employees.statusInactive")}
                  </SelectItem>
                  <SelectItem value="TERMINATED">
                    {t("employees.statusTerminated")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>{t("employees.signatureLabel")}</Label>
              <div className="mt-2 space-y-4">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setSignatureFile(file);
                    setDeleteSignature(false);
                  }}
                />
                {(formData.signature_url || signatureFile) &&
                  !deleteSignature && (
                    <div className="relative w-48 h-24 border rounded bg-white overflow-hidden group">
                      <img
                        src={
                          signatureFile
                            ? URL.createObjectURL(signatureFile)
                            : formData.signature_url
                        }
                        alt="Signature Preview"
                        className="w-full h-full object-contain"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => {
                          setDeleteSignature(true);
                          setSignatureFile(null);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                {deleteSignature && (
                  <p className="text-sm text-destructive">
                    {t("employees.signatureWillBeDeleted")}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("employees.signatureDesc")}
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? t("common.saving") : t("common.saveChanges")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EmployeeAssetDetailDialog
        open={!!detailEmployee}
        onOpenChange={(open) => !open && setDetailEmployee(null)}
        employee={detailEmployee}
      />

      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("employees.importTitle")}</DialogTitle>
            <DialogDescription>{t("employees.importDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="file"
              accept=".csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
            />
            {importFile && (
              <p className="text-sm text-muted-foreground">
                {t("employees.fileSelected", { name: importFile.name })}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowImportDialog(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button onClick={handleImport} disabled={!importFile}>
              <Upload className="h-4 w-4 mr-2" />
              {t("employees.importCsv")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
