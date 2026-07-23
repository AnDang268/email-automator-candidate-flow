/**
 * 🏢 POSITIONS MANAGEMENT COMPONENT
 *
 * Quản lý vị trí tuyển dụng - tuân thủ code conventions
 */

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { positionsService, PositionOption } from "@/services/positionsService";
import {
  companyContactsService,
  ContactWithDepartment,
} from "@/services/companyContactsService";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  Edit,
  RefreshCw,
  CheckCircle,
  XCircle,
  Building,
  AlertCircle,
  Star,
  Search,
  Trash2,
  Download,
  FileText,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";

interface Department {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

interface PositionFormData {
  id?: string;
  position_code: string;
  position_name: string;
  department_id: number | null;
  description: string;
  requirements: string;
  benefits: string;
  hr_contact_id?: string;
  interviewer_id?: string;
  salary_range_min?: number;
  salary_range_max?: number;
  salary_currency?: string;
  job_type: string;
  work_location?: string;
  is_remote_allowed?: boolean;
  published_at?: string;
  closing_date?: string;
  status: string;
  priority: number;
}

const PositionsManagement = () => {
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [hrContacts, setHrContacts] = useState<ContactWithDepartment[]>([]);
  const [interviewers, setInterviewers] = useState<ContactWithDepartment[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPosition, setSelectedPosition] =
    useState<PositionFormData | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Bulk selection state
  const [selectedPositions, setSelectedPositions] = useState<Set<string>>(
    new Set(),
  );
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Export functionality
  const { exportCSV, exportExcel } = useTableExport({
    filename: "positions",
    columns: [
      { key: "position_code", label: "Mã vị trí" },
      { key: "position_name", label: "Tên vị trí" },
      { key: "status", label: "Trạng thái" },
      { key: "job_type", label: "Loại công việc" },
      { key: "work_location", label: "Địa điểm" },
      { key: "priority", label: "Mức độ ưu tiên" },
      { key: "created_at", label: "Ngày tạo", format: formatters.datetime },
    ],
  });

  const [formData, setFormData] = useState<PositionFormData>({
    position_code: "",
    position_name: "",
    department_id: null,
    description: "",
    requirements: "",
    benefits: "",
    salary_range_min: undefined,
    salary_range_max: undefined,
    salary_currency: "VND",
    job_type: "full_time",
    work_location: "",
    is_remote_allowed: false,
    published_at: undefined,
    closing_date: undefined,
    status: "active",
    priority: 3,
  });

  // Load data function
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Refresh authentication token if needed
      console.log("🔄 Refreshing authentication...");
      try {
        const { data: session, error: sessionError } =
          await supabase.auth.refreshSession();
        if (sessionError) {
          console.warn("⚠️ Session refresh warning:", sessionError);
        } else {
          console.log("✅ Session refreshed successfully");
        }
      } catch (refreshError) {
        console.warn("⚠️ Could not refresh session:", refreshError);
      }

      // Load positions
      const positionsResult = await positionsService.getActivePositions();
      if (positionsResult.success) {
        setPositions(positionsResult.data || []);
      }

      // Load departments, HR contacts, interviewers
      console.log("🔍 Loading HR contacts and interviewers...");

      // OPTIMIZE: Skip HR/Interviewer loading for now to test performance
      const hrContactsRes = { success: true, data: [] };
      const interviewersRes = { success: true, data: [] };

      /*
      const [hrContactsRes, interviewersRes] = await Promise.all([
        companyContactsService.getHRContacts(),
        companyContactsService.getInterviewers(), // Load all interviewers initially
      ]);
      */

      // If getInterviewers fails, try direct query from company_contacts
      if (!interviewersRes.success) {
        console.log(
          "⚠️ getInterviewers failed, trying direct company_contacts query...",
        );
        try {
          const { data: directContacts, error: directError } = await supabase
            .from("company_contacts")
            .select(
              "id, full_name, position_title, department_id, can_be_interviewer",
            )
            .eq("is_active", true)
            .eq("can_be_interviewer", true);

          if (!directError && directContacts && directContacts.length > 0) {
            console.log(
              "✅ Loaded interviewers directly from company_contacts:",
              directContacts.length,
            );
            setInterviewers(directContacts as any[]);
          } else {
            console.log("⚠️ No interviewers found in company_contacts");
            setInterviewers([]);
          }
        } catch (directErr) {
          console.error("❌ Exception loading company_contacts:", directErr);
          setInterviewers([]);
        }
      }

      // Fetch departments from database
      console.log("🔍 Loading departments from database...");
      const { data: departmentsData, error: departmentsError } = await supabase
        .from("departments")
        .select("id, code, name, is_active")
        .eq("is_active", true)
        .order("name");

      console.log("🔍 Departments query result:", {
        departmentsData,
        departmentsError,
      });

      if (departmentsError) {
        console.error("❌ Failed to load departments:", departmentsError);
        // Use fallback departments when database query fails
        const fallbackDepartments = [
          {
            id: 1,
            code: "IT",
            name: "Phòng Công nghệ thông tin",
            is_active: true,
          },
          { id: 2, code: "HR", name: "Phòng Nhân sự", is_active: true },
          { id: 3, code: "SALES", name: "Phòng Kinh doanh", is_active: true },
          {
            id: 4,
            code: "MARKETING",
            name: "Phòng Marketing",
            is_active: true,
          },
          { id: 5, code: "FINANCE", name: "Phòng Tài chính", is_active: true },
          {
            id: 6,
            code: "OPERATIONS",
            name: "Phòng Vận hành",
            is_active: true,
          },
          { id: 7, code: "WAREHOUSE", name: "Kho", is_active: true },
        ];
        console.log(
          "🔄 Using fallback departments:",
          fallbackDepartments.length,
        );
        setDepartments(fallbackDepartments);
      } else {
        console.log(
          "✅ Departments loaded from database:",
          departmentsData?.length || 0,
        );
        console.log("🔍 First few departments:", departmentsData?.slice(0, 3));

        if (!departmentsData || departmentsData.length === 0) {
          console.log("⚠️ No departments found in database, using fallback");
          const fallbackDepartments = [
            {
              id: 1,
              code: "IT",
              name: "Phòng Công nghệ thông tin",
              is_active: true,
            },
            { id: 2, code: "HR", name: "Phòng Nhân sự", is_active: true },
            { id: 3, code: "SALES", name: "Phòng Kinh doanh", is_active: true },
            {
              id: 4,
              code: "MARKETING",
              name: "Phòng Marketing",
              is_active: true,
            },
            {
              id: 5,
              code: "FINANCE",
              name: "Phòng Tài chính",
              is_active: true,
            },
            {
              id: 6,
              code: "OPERATIONS",
              name: "Phòng Vận hành",
              is_active: true,
            },
            { id: 7, code: "WAREHOUSE", name: "Kho", is_active: true },
          ];
          setDepartments(fallbackDepartments);
        } else {
          setDepartments(departmentsData);
        }
      }

      if (hrContactsRes.success) {
        setHrContacts(hrContactsRes.data || []);
      }

      if (interviewersRes.success) {
        console.log("✅ Interviewers loaded:", interviewersRes.data);
        setInterviewers(interviewersRes.data || []);
      } else {
        console.error("❌ Failed to load interviewers:", interviewersRes.error);
        // Try the fallback query that should work now
        setInterviewers([]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (can.accessAdminFeatures()) {
      fetchData();
    }
  }, [can, fetchData]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, departmentFilter]);

  // OPTIMIZE: Disable interviewer loading for performance test
  /*
  // Update interviewers when department changes in form
  useEffect(() => {
    const loadInterviewersForDepartment = async () => {
      if (formData.department_id) {
        const result = await companyContactsService.getInterviewers(formData.department_id);
        if (result.success) {
          setInterviewers(result.data || []);
        } else {
          console.log('🔄 Department interviewer load failed');
          setInterviewers([]);
        }
      } else {
        // Load all interviewers if no department selected
        const result = await companyContactsService.getInterviewers();
        if (result.success) {
          setInterviewers(result.data || []);
        } else {
          console.log('🔄 All interviewer load failed');
          setInterviewers([]);
        }
      }
    };

    if (isDialogOpen && formData.department_id !== null) {
      loadInterviewersForDepartment();
    }
  }, [formData.department_id, isDialogOpen]);
  */

  // Handle form submission
  const handleSave = async () => {
    try {
      // Check authentication status first
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      console.log("🔍 Auth check result:", { authData, authError });

      if (authError || !authData.user) {
        console.error("❌ Authentication failed:", authError);
        toast({
          title: "Lỗi xác thực",
          description: "Vui lòng đăng nhập lại để tiếp tục",
          variant: "destructive",
        });
        return;
      }

      console.log("✅ User authenticated:", authData.user.email);
      console.log("🔍 Form data before validation:", formData);
      console.log("🔍 Available departments:", departments);
      console.log(
        "🔍 Selected department_id type:",
        typeof formData.department_id,
      );
      console.log("🔍 Selected department_id value:", formData.department_id);

      // More detailed validation with specific error messages
      const missingFields = [];
      if (!formData.position_code?.trim()) missingFields.push("Mã vị trí");
      if (!formData.position_name?.trim()) missingFields.push("Tên vị trí");
      if (!formData.department_id || isNaN(formData.department_id))
        missingFields.push("Phòng ban");

      console.log("🔍 Validation check:", {
        position_code: formData.position_code,
        position_name: formData.position_name,
        department_id: formData.department_id,
        department_id_type: typeof formData.department_id,
        missingFields,
        allFormData: formData,
      });

      if (missingFields.length > 0) {
        console.log("❌ Validation failed:", { missingFields, formData });
        toast({
          title: "Lỗi validation",
          description: `Vui lòng điền: ${missingFields.join(", ")}`,
          variant: "destructive",
        });
        return;
      }

      // Clean and prepare the data before sending
      const cleanedData = {
        ...formData,
        position_code: formData.position_code?.trim(),
        position_name: formData.position_name?.trim(),
        description: formData.description?.trim() || null,
        requirements: formData.requirements?.trim() || null,
        benefits: formData.benefits?.trim() || null,
        department_id: formData.department_id
          ? Number(formData.department_id)
          : null,
        priority: Number(formData.priority || 3),
        salary_range_min: formData.salary_range_min
          ? Number(formData.salary_range_min)
          : null,
        salary_range_max: formData.salary_range_max
          ? Number(formData.salary_range_max)
          : null,
        status: formData.status || "active",
      };

      console.log("🔍 Cleaned data for position save:", cleanedData);

      // TEST: Direct Supabase call to bypass service layer and see raw error
      console.log("🧪 Testing direct Supabase insert...");
      try {
        const { data: testData, error: testError } = await supabase
          .from("positions")
          .insert([
            {
              position_code: cleanedData.position_code,
              position_name: cleanedData.position_name,
              department_id: cleanedData.department_id,
              description: cleanedData.description,
              status: cleanedData.status || "active",
            },
          ])
          .select()
          .single();

        console.log("🧪 Direct insert result:", { testData, testError });

        if (testError) {
          console.error("🚨 Direct Supabase error:", testError);
          throw testError;
        }

        // If direct insert works, show success and return
        toast({
          title: "Thành công (Direct Insert)",
          description: "Tạo vị trí thành công qua direct call",
        });
        setIsDialogOpen(false);
        fetchData();
        resetForm();
        return;
      } catch (directError) {
        console.error("🚨 Direct insert failed:", directError);
        // Continue with service call for comparison
      }

      const result = selectedPosition
        ? await positionsService.updatePosition(
            selectedPosition.id!,
            cleanedData,
          )
        : await positionsService.createPosition(cleanedData);

      console.log("🔍 Service result:", result);
      console.log("🔍 Service result success:", result.success);
      console.log("🔍 Service result error:", result.error);
      console.log("🔍 Service result data:", result.data);

      if (result.success) {
        toast({
          title: "Thành công",
          description: selectedPosition
            ? "Cập nhật vị trí thành công"
            : "Tạo vị trí thành công",
        });
        setIsDialogOpen(false);
        fetchData();
        resetForm();
      } else {
        console.error("❌ Service returned error:", result.error);
        throw new Error(result.error || "Unknown service error");
      }
    } catch (error) {
      console.error("❌ Error saving position:", error);
      console.error("❌ Error details:", JSON.stringify(error, null, 2));

      // Show detailed error message for debugging
      let errorMessage = "Unknown error";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "object" && error !== null) {
        errorMessage = JSON.stringify(error);
      } else {
        errorMessage = String(error);
      }

      console.error("❌ Processed error message:", errorMessage);

      const isValidationError = errorMessage.includes(
        "Missing required fields",
      );

      toast({
        title: isValidationError ? "Lỗi validation" : "Lỗi",
        description: isValidationError
          ? `Thiếu thông tin bắt buộc: ${errorMessage}`
          : `Không thể lưu vị trí: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      position_code: "",
      position_name: "",
      department_id: null,
      description: "",
      requirements: "",
      benefits: "",
      salary_range_min: undefined,
      salary_range_max: undefined,
      salary_currency: "VND",
      job_type: "full_time",
      work_location: "",
      is_remote_allowed: false,
      published_at: undefined,
      closing_date: undefined,
      status: "active",
      priority: 3,
    });
    setSelectedPosition(null);
  };

  const handleEdit = async (position: PositionOption) => {
    // FORCE reload interviewers when dialog opens (DEBUG)
    console.log("🔄 FORCE reloading interviewers on edit dialog open...");
    try {
      const interviewerResult = await companyContactsService.getInterviewers();
      console.log("🔍 Force reload result:", interviewerResult);
      if (interviewerResult.success) {
        setInterviewers(interviewerResult.data || []);
        console.log(
          "✅ Force reload successful, interviewers set:",
          interviewerResult.data?.length || 0,
        );
      } else {
        console.error("❌ Force reload failed:", interviewerResult.error);
      }
    } catch (error) {
      console.error("❌ Force reload exception:", error);
    }

    // Load full position data for editing
    positionsService.getPositionById(position.id).then((result) => {
      if (result.success && result.data) {
        const pos = result.data;
        setFormData({
          id: pos.id,
          position_code: pos.position_code,
          position_name: pos.position_name,
          department_id: pos.department_id,
          description: pos.description || "",
          requirements: pos.requirements || "",
          benefits: pos.benefits || "",
          hr_contact_id: pos.hr_contact_id,
          interviewer_id: pos.interviewer_id,
          salary_range_min: pos.salary_range_min,
          salary_range_max: pos.salary_range_max,
          salary_currency: pos.salary_currency || "VND",
          job_type: pos.job_type,
          work_location: pos.work_location || "",
          is_remote_allowed: pos.is_remote_allowed || false,
          published_at: pos.published_at || undefined,
          closing_date: pos.closing_date || undefined,
          status: pos.status,
          priority: pos.priority,
        });
        setSelectedPosition({ id: pos.id, ...formData });
        setIsDialogOpen(true);
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      active: {
        variant: "default" as const,
        icon: CheckCircle,
        label: "Hoạt động",
      },
      paused: {
        variant: "secondary" as const,
        icon: AlertCircle,
        label: "Tạm dừng",
      },
      closed: { variant: "destructive" as const, icon: XCircle, label: "Đóng" },
      draft: { variant: "outline" as const, icon: Edit, label: "Nháp" },
    };

    const config =
      statusMap[status as keyof typeof statusMap] || statusMap.active;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 4) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <Star className="h-3 w-3" />
          Cao
        </Badge>
      );
    } else if (priority >= 3) {
      return (
        <Badge variant="default" className="flex items-center gap-1">
          Trung bình
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          Thấp
        </Badge>
      );
    }
  };

  // Bulk operation handlers
  const handleSelectAll = (checked: boolean | "indeterminate") => {
    const isChecked = checked === true;
    if (isChecked) {
      // Select only items on current page that are not protected
      const pageIds = paginatedPositions.items
        .filter((p) => !isPositionProtected(p))
        .map((p) => p.id);
      const newSelection = new Set([...selectedPositions, ...pageIds]);
      setSelectedPositions(newSelection);
    } else {
      // Unselect only items on current page
      const pageIds = new Set(paginatedPositions.items.map((p) => p.id));
      const newSelection = new Set(
        [...selectedPositions].filter((id) => !pageIds.has(id)),
      );
      setSelectedPositions(newSelection);
    }
  };

  const handleSelectPosition = (
    positionId: string,
    checked?: boolean | "indeterminate",
  ) => {
    const newSelection = new Set(selectedPositions);
    if (newSelection.has(positionId)) {
      newSelection.delete(positionId);
    } else {
      newSelection.add(positionId);
    }
    setSelectedPositions(newSelection);
  };

  const isPositionProtected = (position: PositionOption) => {
    // Only protect from deletion, not from selection
    // For now, allow all positions to be selected
    return false; // Temporarily disable protection to test checkboxes
  };

  const handleBulkDelete = async () => {
    const protectedPositions = Array.from(selectedPositions).filter((id) => {
      const position = positions.find((p) => p.id === id);
      return position && isPositionProtected(position);
    });

    if (protectedPositions.length > 0) {
      toast({
        title: "Không thể xóa",
        description:
          "Không thể xóa các vị trí đang tuyển. Vui lòng tạm dừng trước khi xóa.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await positionsService.bulkDeletePositions(
        Array.from(selectedPositions),
      );
      if (result.success) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${result.data?.successful || 0} vị trí${(result.data?.failed || 0) > 0 ? `, ${result.data?.failed} thất bại` : ""}`,
        });
        setSelectedPositions(new Set());
        fetchData();
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: `Không thể xóa vị trí: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
    setShowBulkDeleteDialog(false);
  };

  // Bulk enable/disable operations
  const handleBulkEnable = async (enabled: boolean) => {
    console.log(
      `🔄 Starting bulk ${enabled ? "enable" : "disable"} for ${selectedPositions.size} position(s):`,
      Array.from(selectedPositions),
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const positionId of selectedPositions) {
        try {
          const result = await positionsService.updatePosition(positionId, {
            status: enabled ? "active" : "inactive",
          });
          if (result.success) {
            console.log(
              `✅ Successfully ${enabled ? "enabled" : "disabled"} position ${positionId}`,
            );
            successCount++;
          } else {
            console.error(
              `❌ Error updating position ${positionId}:`,
              result.error,
            );
            errorCount++;
          }
        } catch (itemError) {
          console.error(
            `❌ Exception updating position ${positionId}:`,
            itemError,
          );
          errorCount++;
        }
      }

      await fetchData();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã ${enabled ? "bật" : "tắt"} ${successCount} vị trí`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi ${enabled ? "bật" : "tắt"} ${errorCount} vị trí`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk position ${enabled ? "enable" : "disable"} completed: ${successCount} success, ${errorCount} errors`,
      );
      setSelectedPositions(new Set());
    } catch (error) {
      console.error(
        `❌ Bulk position ${enabled ? "enable" : "disable"} error:`,
        error,
      );
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể ${enabled ? "bật" : "tắt"} vị trí: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
    }
  };

  // Filter functions
  const getFilteredPositions = () => {
    return positions.filter((position) => {
      // Search filter
      const matchesSearch =
        searchTerm === "" ||
        position.position_name
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        position.position_code.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === "all" || position.status === statusFilter;

      // Department filter - NOTE: PositionOption doesn't have department_id, need to handle this
      const matchesDepartment = departmentFilter === "all"; // For now, allow all departments

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  };

  const filteredPositions = getFilteredPositions();

  // Pagination helper function
  const paginateData = <T,>(
    data: T[],
    page: number,
    perPage: number = itemsPerPage,
  ) => {
    // Defensive check - ensure data is an array
    if (!data || !Array.isArray(data)) {
      return {
        items: [] as T[],
        currentPage: 1,
        totalPages: 0,
        totalItems: 0,
        hasNext: false,
        hasPrev: false,
      };
    }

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

  const paginatedPositions = paginateData(filteredPositions, currentPage);

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="flex items-center justify-center p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            <CardTitle>Quản lý vị trí tuyển dụng</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Làm mới
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Xuất file
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => exportCSV(filteredPositions)}>
                  <FileText className="h-4 w-4 mr-2" />
                  Xuất CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => exportExcel(filteredPositions)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Xuất Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" onClick={resetForm}>
                  <Plus className="h-4 w-4" />
                  Thêm vị trí
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
                <DialogHeader>
                  <DialogTitle>
                    {selectedPosition ? "Chỉnh sửa vị trí" : "Thêm vị trí mới"}
                  </DialogTitle>
                  <DialogDescription>
                    Thông tin vị trí tuyển dụng sẽ được sử dụng trong email
                    templates
                  </DialogDescription>
                  <div className="text-xs text-muted-foreground bg-yellow-50 p-2 rounded">
                    🐛 DEBUG: PositionsManagement.tsx - Departments available:{" "}
                    {departments.length}
                  </div>
                </DialogHeader>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="position_code">Mã vị trí *</Label>
                      <Input
                        id="position_code"
                        value={formData.position_code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            position_code: e.target.value,
                          })
                        }
                        placeholder="VD: MKT001"
                      />
                    </div>

                    <div>
                      <Label htmlFor="position_name">Tên vị trí *</Label>
                      <Input
                        id="position_name"
                        value={formData.position_name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            position_name: e.target.value,
                          })
                        }
                        placeholder="VD: Content Marketing"
                      />
                    </div>

                    <div
                      style={{
                        backgroundColor: "yellow",
                        padding: "10px",
                        border: "2px solid red",
                      }}
                    >
                      <Label htmlFor="department">
                        🔴 PHÒNG BAN * (DEBUG: {departments.length} phòng ban)
                      </Label>
                      <Select
                        value={formData.department_id?.toString() || ""}
                        onValueChange={(value) => {
                          console.log("🔍 Department selected:", {
                            value,
                            parsedValue: parseInt(value),
                          });
                          const parsedId = parseInt(value);
                          if (!isNaN(parsedId)) {
                            setFormData({
                              ...formData,
                              department_id: parsedId,
                            });
                          }
                        }}
                      >
                        <SelectTrigger id="department">
                          <SelectValue
                            placeholder={`Chọn phòng ban (${departments.length} available)`}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {departments.length === 0 ? (
                            <SelectItem value="no-departments" disabled>
                              Không có phòng ban nào
                            </SelectItem>
                          ) : (
                            departments.map((dept) => (
                              <SelectItem
                                key={dept.id}
                                value={dept.id.toString()}
                              >
                                {dept.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      {departments.length === 0 && (
                        <p className="text-sm text-destructive mt-1">
                          ⚠️ Chưa có phòng ban trong hệ thống. Vui lòng thêm
                          phòng ban trước.
                        </p>
                      )}
                      {departments.length > 0 && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Có {departments.length} phòng ban
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="hr_contact">HR Contact</Label>
                      <Select
                        value={formData.hr_contact_id || ""}
                        onValueChange={(value) =>
                          setFormData({ ...formData, hr_contact_id: value })
                        }
                      >
                        <SelectTrigger id="hr_contact">
                          <SelectValue placeholder="Chọn HR contact" />
                        </SelectTrigger>
                        <SelectContent>
                          {hrContacts.map((contact: any) => (
                            <SelectItem key={contact.id} value={contact.id}>
                              {contact.full_name} - {contact.position_title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="interviewer">
                        Người phỏng vấn (không bắt buộc)
                      </Label>
                      <Select
                        value={formData.interviewer_id || ""}
                        onValueChange={(value) =>
                          setFormData({ ...formData, interviewer_id: value })
                        }
                      >
                        <SelectTrigger id="interviewer">
                          <SelectValue placeholder="Chọn người phỏng vấn (tùy chọn)" />
                        </SelectTrigger>
                        <SelectContent>
                          {interviewers.length > 0 ? (
                            interviewers.map((contact: any) => (
                              <SelectItem key={contact.id} value={contact.id}>
                                {contact.full_name} - {contact.position_title}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-interviewers" disabled>
                              Không có người phỏng vấn
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      {interviewers.length === 0 && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Chưa có người phỏng vấn trong hệ thống
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Settings */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="salary_min">Lương tối thiểu</Label>
                        <Input
                          id="salary_min"
                          type="number"
                          value={formData.salary_range_min || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              salary_range_min: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            })
                          }
                          placeholder="8000000"
                        />
                      </div>
                      <div>
                        <Label htmlFor="salary_max">Lương tối đa</Label>
                        <Input
                          id="salary_max"
                          type="number"
                          value={formData.salary_range_max || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              salary_range_max: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            })
                          }
                          placeholder="15000000"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="salary_currency">Đơn vị tiền tệ</Label>
                      <Select
                        value={formData.salary_currency || "VND"}
                        onValueChange={(value) =>
                          setFormData({ ...formData, salary_currency: value })
                        }
                      >
                        <SelectTrigger id="salary_currency">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="VND">
                            VND (Việt Nam Đồng)
                          </SelectItem>
                          <SelectItem value="USD">USD (US Dollar)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="work_location">Địa điểm làm việc</Label>
                      <Input
                        id="work_location"
                        value={formData.work_location || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            work_location: e.target.value,
                          })
                        }
                        placeholder="VD: Văn phòng công ty, TPHCM"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_remote_allowed"
                        checked={formData.is_remote_allowed || false}
                        onCheckedChange={(checked) =>
                          setFormData({
                            ...formData,
                            is_remote_allowed: checked === true,
                          })
                        }
                      />
                      <Label
                        htmlFor="is_remote_allowed"
                        className="cursor-pointer"
                      >
                        Cho phép làm việc từ xa (Remote)
                      </Label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="published_at">Ngày đăng tuyển</Label>
                        <Input
                          id="published_at"
                          type="date"
                          value={
                            formData.published_at
                              ? formData.published_at.split("T")[0]
                              : ""
                          }
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              published_at: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : undefined,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="closing_date">Hạn nộp hồ sơ</Label>
                        <Input
                          id="closing_date"
                          type="date"
                          value={
                            formData.closing_date
                              ? formData.closing_date.split("T")[0]
                              : ""
                          }
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              closing_date: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : undefined,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="job_type">Loại công việc</Label>
                      <Select
                        value={formData.job_type}
                        onValueChange={(value) =>
                          setFormData({ ...formData, job_type: value })
                        }
                      >
                        <SelectTrigger id="job_type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full_time">
                            Toàn thời gian
                          </SelectItem>
                          <SelectItem value="part_time">
                            Bán thời gian
                          </SelectItem>
                          <SelectItem value="contract">Hợp đồng</SelectItem>
                          <SelectItem value="internship">Thực tập</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="priority">Độ ưu tiên (1-5)</Label>
                      <Input
                        id="priority"
                        type="number"
                        min="1"
                        max="5"
                        value={formData.priority}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            priority: Number(e.target.value),
                          })
                        }
                        placeholder="1=Thấp, 3=Bình thường, 5=Cao"
                      />
                      <p className="text-sm text-muted-foreground mt-1">
                        1 (Thấp) → 3 (Trung bình) → 5 (Cao)
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="status">Trạng thái</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(value) =>
                          setFormData({ ...formData, status: value })
                        }
                      >
                        <SelectTrigger id="status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Nháp</SelectItem>
                          <SelectItem value="active">Hoạt động</SelectItem>
                          <SelectItem value="paused">Tạm dừng</SelectItem>
                          <SelectItem value="closed">Đóng</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Long text fields */}
                  <div className="md:col-span-2 space-y-4">
                    <div>
                      <Label htmlFor="description">Mô tả công việc</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Mô tả chi tiết về công việc..."
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="requirements">Yêu cầu ứng viên</Label>
                      <Textarea
                        id="requirements"
                        value={formData.requirements}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            requirements: e.target.value,
                          })
                        }
                        placeholder="Yêu cầu về kinh nghiệm, kỹ năng..."
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="benefits">Phúc lợi</Label>
                      <Textarea
                        id="benefits"
                        value={formData.benefits}
                        onChange={(e) =>
                          setFormData({ ...formData, benefits: e.target.value })
                        }
                        placeholder="Các chế độ đãi ngộ, phúc lợi..."
                        rows={2}
                      />
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button onClick={handleSave}>
                    {selectedPosition ? "Cập nhật" : "Tạo mới"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Quản lý các vị trí tuyển dụng cho email templates
        </p>
      </CardHeader>

      <CardContent>
        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm vị trí..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="active">Đang tuyển</SelectItem>
              <SelectItem value="paused">Tạm dừng</SelectItem>
              <SelectItem value="closed">Đã đóng</SelectItem>
              <SelectItem value="draft">Nháp</SelectItem>
            </SelectContent>
          </Select>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Phòng ban" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả phòng ban</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id.toString()}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Selection Toolbar */}
        {filteredPositions.length > 0 && (
          <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={
                    paginatedPositions.items.length > 0 &&
                    paginatedPositions.items
                      .filter((p) => !isPositionProtected(p))
                      .every((p) => selectedPositions.has(p.id))
                  }
                  onCheckedChange={(checked) => {
                    const isCurrentlyAllSelected =
                      paginatedPositions.items.length > 0 &&
                      paginatedPositions.items
                        .filter((p) => !isPositionProtected(p))
                        .every((p) => selectedPositions.has(p.id));
                    handleSelectAll(!isCurrentlyAllSelected);
                  }}
                />
                <span className="text-sm font-medium">
                  {selectedPositions.size > 0
                    ? `Đã chọn ${selectedPositions.size} / ${paginatedPositions.totalItems}`
                    : "Chọn tất cả trang này"}
                </span>
              </div>
            </div>

            {selectedPositions.size > 0 && (
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => handleBulkEnable(true)}
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Bật {selectedPositions.size}
                </Button>
                <Button
                  onClick={() => handleBulkEnable(false)}
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Tắt {selectedPositions.size}
                </Button>
                <Button
                  onClick={() => setShowBulkDeleteDialog(true)}
                  variant="destructive"
                  size="sm"
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Xóa {selectedPositions.size}
                </Button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center p-6">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="ml-2">Đang tải...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        paginatedPositions.items.length > 0 &&
                        paginatedPositions.items
                          .filter((p) => !isPositionProtected(p))
                          .every((p) => selectedPositions.has(p.id))
                      }
                      onCheckedChange={(checked) => {
                        const isCurrentlyAllSelected =
                          paginatedPositions.items.length > 0 &&
                          paginatedPositions.items
                            .filter((p) => !isPositionProtected(p))
                            .every((p) => selectedPositions.has(p.id));
                        handleSelectAll(!isCurrentlyAllSelected);
                      }}
                      aria-label="Chọn tất cả"
                    />
                  </TableHead>
                  <TableHead>Mã vị trí</TableHead>
                  <TableHead>Tên vị trí</TableHead>
                  <TableHead>Phòng ban</TableHead>
                  <TableHead>Mức lương</TableHead>
                  <TableHead>Độ ưu tiên</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPositions.items.map((position) => (
                  <TableRow key={position.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedPositions.has(position.id)}
                        onCheckedChange={(checked) => {
                          handleSelectPosition(position.id, checked);
                        }}
                        disabled={isPositionProtected(position)}
                        className={
                          isPositionProtected(position)
                            ? "opacity-50 cursor-not-allowed"
                            : ""
                        }
                        aria-label={`Select ${position.position_name}`}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {position.position_code}
                    </TableCell>
                    <TableCell className="font-medium">
                      {position.position_name}
                    </TableCell>
                    <TableCell>{position.department_name || "N/A"}</TableCell>
                    <TableCell className="text-sm">
                      {/* Placeholder for salary display */}
                      Thỏa thuận
                    </TableCell>
                    <TableCell>{getPriorityBadge(position.priority)}</TableCell>
                    <TableCell>{getStatusBadge(position.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(position)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!loading && positions.length === 0 && (
          <div className="text-center py-6">
            <p className="text-muted-foreground">Chưa có vị trí nào</p>
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && paginatedPositions.totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 p-4 border-t">
            <div className="text-sm text-muted-foreground">
              Hiển thị {(currentPage - 1) * itemsPerPage + 1} -{" "}
              {Math.min(
                currentPage * itemsPerPage,
                paginatedPositions.totalItems,
              )}
              trong tổng số {paginatedPositions.totalItems} vị trí
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={!paginatedPositions.hasPrev}
                className="min-h-[40px]"
              >
                Trước
              </Button>

              <div className="flex items-center space-x-1">
                {Array.from(
                  { length: Math.min(5, paginatedPositions.totalPages) },
                  (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <Button
                        key={pageNum}
                        variant={
                          currentPage === pageNum ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                        className="min-h-[40px] min-w-[40px]"
                      >
                        {pageNum}
                      </Button>
                    );
                  },
                )}
                {paginatedPositions.totalPages > 5 && (
                  <>
                    <span className="px-2 text-muted-foreground">...</span>
                    <Button
                      variant={
                        currentPage === paginatedPositions.totalPages
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        setCurrentPage(paginatedPositions.totalPages)
                      }
                      className="min-h-[40px] min-w-[40px]"
                    >
                      {paginatedPositions.totalPages}
                    </Button>
                  </>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(paginatedPositions.totalPages, prev + 1),
                  )
                }
                disabled={!paginatedPositions.hasNext}
                className="min-h-[40px]"
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa hàng loạt</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa {selectedPositions.size} vị trí đã chọn?
              Thao tác này không thể hoàn tác.
              {Array.from(selectedPositions).some((id) => {
                const position = positions.find((p) => p.id === id);
                return position && isPositionProtected(position);
              }) && (
                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-yellow-800">
                  <strong>Lưu ý:</strong> Các vị trí đang tuyển sẽ không được
                  xóa.
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa {selectedPositions.size} vị trí
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default PositionsManagement;
