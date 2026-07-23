import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import AddUserDialog from "@/components/AddUserDialog";
import EditUserDialog from "@/components/EditUserDialog";
import { CreateUserFromEmployeeDialog } from "@/components/CreateUserFromEmployeeDialog";
import {
  Mail,
  KeyRound,
  UserCog,
  Lock,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Shield,
  Trash2,
  Edit,
  Search,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { AuthEmailService } from "@/services/authEmailService";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import DeleteUserDialog from "@/components/DeleteUserDialog";
import { UserPermissionOverrideDialog } from "@/components/UserPermissionOverrideDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  role_code?: string;
  is_active: boolean;
  created_at: string;
  phone?: string;
  department?: string;
  position?: string;
  employee_code?: string;
  office_location?: string;
  manager_id?: string;
  job_title?: string;
  team?: string;
  hire_date?: string;
  employment_status?: string;
}

// Column configurations for resizable table
const tableColumns = [
  { key: "index", minWidth: 50, defaultWidth: 60 },
  { key: "email", minWidth: 200, defaultWidth: 250 },
  { key: "full_name", minWidth: 150, defaultWidth: 180 },
  { key: "role", minWidth: 120, defaultWidth: 150 },
  { key: "status", minWidth: 100, defaultWidth: 120 },
  { key: "created_at", minWidth: 100, defaultWidth: 130 },
  { key: "actions", minWidth: 250, defaultWidth: 300 },
];

const UserManagement = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<Set<string>>(new Set()); // Track updating profiles
  const [currentUserRoleCode, setCurrentUserRoleCode] = useState<string>("");

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter, statusFilter]);

  const { user } = useAuth();
  const { can, fetchUserPermissions } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } =
    useResizableColumns({
      columns: tableColumns,
      storageKey: "user-management-column-widths",
    });

  // Filtered Profiles
  const filteredProfiles = profiles.filter((profile) => {
    // Search Filter
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      profile.email?.toLowerCase().includes(searchLower) ||
      profile.full_name?.toLowerCase().includes(searchLower) ||
      profile.role_code?.toLowerCase().includes(searchLower) ||
      profile.role?.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;

    // Role Filter
    if (roleFilter !== "all") {
      if (
        roleFilter === "admin" &&
        profile.role !== "admin" &&
        profile.role_code !== "super_admin" &&
        profile.role_code !== "hr_admin"
      )
        return false;
      if (
        roleFilter === "user" &&
        (profile.role === "admin" ||
          profile.role_code === "super_admin" ||
          profile.role_code === "hr_admin")
      )
        return false;
    }

    // Status Filter
    if (statusFilter !== "all") {
      const isActive = statusFilter === "active";
      if (profile.is_active !== isActive) return false;
    }

    return true;
  });

  const totalPages = Math.ceil(filteredProfiles.length / pageSize);
  const paginatedProfiles = filteredProfiles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: "users",
    columns: [
      { key: "email", label: "Email" },
      { key: "full_name", label: "Họ tên" },
      { key: "role_code", label: "Mã quyền" },
      { key: "role", label: "Quyền" },
      { key: "is_active", label: "Hoạt động", format: formatters.boolean },
      { key: "created_at", label: "Ngày tạo", format: formatters.date },
    ],
  });

  // State for UserPermissionOverrideDialog
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState<{
    id: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    fetchProfiles();
    fetchCurrentUserRole();
  }, []);

  const fetchCurrentUserRole = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("role_code")
        .eq("id", user.id)
        .single();

      if (!error && data) {
        setCurrentUserRoleCode(data.role_code || "");
      }
    } catch (error) {
      console.error("Error fetching current user role:", error);
    }
  };

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          `
          id, email, full_name, role, role_code, is_active, created_at,
          phone, department, position, employee_code, office_location,
          manager_id, job_title, team, hire_date, employment_status
        `,
        )
        .eq("is_system_user", true) // Only show system users (accounts)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Lỗi khi tải danh sách người dùng");
        return;
      }

      setProfiles(data || []);
    } catch (error) {
      toast.error("Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    // Prevent concurrent requests
    if (updating.has(userId)) {
      toast.warning("Đang cập nhật, vui lòng chờ...");
      return;
    }

    try {
      setUpdating((prev) => new Set(prev).add(userId));

      // First try the RPC function
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "toggle_user_status_safe",
        {
          user_id: userId,
          new_status: !currentStatus,
        },
      );

      if (rpcError || (rpcData && !rpcData.success)) {
        console.warn(
          "RPC failed, trying direct update:",
          rpcError || rpcData?.error,
        );

        // Fallback to direct database update
        const { error: updateError } = await supabase
          .from("profiles")
          .update({
            is_active: !currentStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);

        if (updateError) {
          console.error("Direct update failed:", updateError);
          toast.error(
            "Không thể cập nhật trạng thái người dùng: " + updateError.message,
          );
          return;
        }

        toast.info("Đã cập nhật trạng thái (quyền hạn chế)");
      }

      // Update local state immediately for better UX
      setProfiles(
        profiles.map((profile) =>
          profile.id === userId
            ? { ...profile, is_active: !currentStatus }
            : profile,
        ),
      );

      toast.success(
        `Đã ${!currentStatus ? "kích hoạt" : "vô hiệu hóa"} người dùng`,
      );
    } catch (error) {
      console.error("Exception in toggleUserStatus:", error);
      toast.error("Có lỗi xảy ra khi cập nhật trạng thái");
    } finally {
      setUpdating((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    // Prevent concurrent requests
    if (updating.has(userId)) {
      toast.warning("Đang cập nhật, vui lòng chờ...");
      return;
    }

    // Validation: prevent self-role change if needed
    if (userId === user?.id) {
      toast.error("Không thể thay đổi quyền của chính mình");
      return;
    }

    try {
      setUpdating((prev) => new Set(prev).add(userId));

      // Update user role using RPC to avoid trigger issues
      const role_code = newRole === "admin" ? "super_admin" : "user";
      const { data, error } = await supabase.rpc("update_user_role_safe", {
        user_id: userId,
        new_role: newRole,
        new_role_code: role_code,
      });

      if (error) {
        console.error("Update user role RPC error:", error);
        toast.error("Không thể cập nhật quyền người dùng");
        return;
      }

      // Check if RPC function returned success
      if (data && !data.success) {
        console.error("RPC function failed:", data.error);
        toast.error("Lỗi: " + data.error);
        return;
      }

      // Update local state
      setProfiles(
        profiles.map((profile) =>
          profile.id === userId ? { ...profile, role: newRole } : profile,
        ),
      );

      toast.success(
        `Đã cập nhật quyền thành ${newRole === "admin" ? "Admin" : "User"}`,
      );
    } catch (error) {
      console.error("Exception in updateUserRole:", error);
      toast.error("Có lỗi xảy ra khi cập nhật quyền");
    } finally {
      setUpdating((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const sendActivationEmail = async (email: string) => {
    try {
      // Find user profile to get full name
      const profile = profiles.find((p) => p.email === email);
      if (!profile) {
        toast.error("Không tìm thấy thông tin người dùng");
        return;
      }

      // Generate activation token
      const activationToken =
        Math.random().toString(36).substring(2) + Date.now().toString(36);

      // Use new AuthEmailService for production email sending
      const success = await AuthEmailService.sendActivationEmail(
        email,
        profile.full_name || profile.email,
        activationToken,
      );

      if (!success) {
        toast.error("❌ Không thể gửi email kích hoạt. Vui lòng thử lại.");
      }
      // Success toast is handled inside AuthEmailService
    } catch (error) {
      console.error("Error sending activation email:", error);
      toast.error(
        "Lỗi khi gửi email kích hoạt: " +
          (error instanceof Error ? error.message : "Unknown error"),
      );
    }
  };

  const sendPasswordResetEmail = async (email: string) => {
    try {
      // Find user profile to confirm they exist
      const profile = profiles.find((p) => p.email === email);
      if (!profile) {
        toast.error("Không tìm thấy thông tin người dùng");
        return;
      }

      // Confirm action with user
      const confirmReset = window.confirm(
        `Bạn có chắc chắn muốn gửi email đặt lại mật khẩu cho:\n\n${profile.full_name || "User"} (${email})\n\nEmail sẽ được gửi đến hộp thư của người dùng.`,
      );

      if (!confirmReset) {
        return;
      }

      toast.info("Đang gửi email đặt lại mật khẩu...");

      // Use AuthEmailService to send password reset email
      const success = await AuthEmailService.sendPasswordResetEmail(email);

      if (!success) {
        // Error toast is already handled in AuthEmailService
        console.warn("Password reset email not sent for:", email);
      }
      // Success toast is handled inside AuthEmailService
    } catch (error) {
      console.error("Error sending password reset email:", error);
      toast.error(
        "Lỗi khi gửi email đặt lại mật khẩu: " +
          (error instanceof Error ? error.message : "Unknown error"),
      );
    }
  };

  // Open permission dialog for a user
  const openPermissionDialog = (userId: string, email: string) => {
    setSelectedUserForPermissions({ id: userId, email });
    setPermissionDialogOpen(true);
  };

  // Handle permission changes - refresh current user's permissions if it's them
  const handlePermissionsChanged = async () => {
    // Always refresh the permission list for the current user
    if (fetchUserPermissions && user?.id === selectedUserForPermissions?.id) {
      await fetchUserPermissions();
      toast.success("Quyền của bạn đã được cập nhật");
    }
  };

  // Check if current user has admin permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="flex items-center justify-center p-6 h-screen">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6 h-screen">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex flex-col gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Left group: Search, Status tabs, and Role filter */}
          <div className="flex flex-1 flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-wrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm người dùng (tên, email, quyền)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10 bg-white border-slate-200 focus-visible:ring-primary focus-visible:ring-offset-0 min-h-0"
              />
            </div>

            {/* Status Segmented Control */}
            <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/50 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Tất cả trạng thái
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "active"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Đang hoạt động
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("inactive")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "inactive"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Vô hiệu hóa
              </button>
            </div>

            {/* Role Filter dropdown */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-44 h-10 bg-white border-slate-200">
                <SelectValue placeholder="Tất cả quyền hạn" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả quyền hạn</SelectItem>
                <SelectItem value="admin">Admin / Quản trị</SelectItem>
                <SelectItem value="user">User / Nhân viên</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Right group: Export and Addition buttons */}
          <div className="flex items-center gap-2 flex-wrap self-end xl:self-auto">
            <TableActionButtons
              onExportCSV={() => exportCSV(filteredProfiles)}
              onExportExcel={() => exportExcel(filteredProfiles)}
              onExportJSON={() => exportJSON(filteredProfiles)}
              onResetColumns={resetColumnWidths}
              showImport={false}
            />
            <CreateUserFromEmployeeDialog onUserCreated={fetchProfiles} />
            <AddUserDialog onUserAdded={fetchProfiles} />
          </div>
        </div>
      </div>

      {/* Table Panel */}
      <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
        <div className="overflow-x-auto relative w-full border-b">
          <Table>
            <TableHeader className="sticky top-0 z-20 bg-background shadow-sm ring-1 ring-border">
              <TableRow>
                <ResizableTableHead
                  columnKey="index"
                  width={columnWidths.index || 60}
                  minWidth={50}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "index"}
                >
                  STT
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="email"
                  width={columnWidths.email}
                  minWidth={200}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "email"}
                >
                  Email
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="full_name"
                  width={columnWidths.full_name}
                  minWidth={150}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "full_name"}
                >
                  Họ tên
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="role"
                  width={columnWidths.role}
                  minWidth={120}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "role"}
                >
                  Quyền
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="status"
                  width={columnWidths.status}
                  minWidth={100}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "status"}
                >
                  Trạng thái
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="created_at"
                  width={columnWidths.created_at}
                  minWidth={100}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "created_at"}
                >
                  Ngày tạo
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="actions"
                  width={columnWidths.actions}
                  minWidth={250}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "actions"}
                >
                  Thao tác
                </ResizableTableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedProfiles.length > 0 ? (
                paginatedProfiles.map((profile, idx) => (
                  <TableRow key={profile.id}>
                    <TableCell className="font-mono text-xs text-slate-400">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      {profile.email}
                    </TableCell>
                    <TableCell>
                      {profile.full_name || "Chưa cập nhật"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          profile.role === "admin" ||
                          profile.role_code === "super_admin" ||
                          profile.role_code === "hr_admin"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {profile.role_code
                          ? profile.role_code === "super_admin"
                            ? "👑 Super Admin"
                            : profile.role_code === "hr_admin"
                              ? "🛡️ HR Admin"
                              : profile.role_code === "hr_staff"
                                ? "👥 HR Staff"
                                : profile.role_code === "vote_admin"
                                  ? "🗳️ Vote Admin"
                                  : "👀 User"
                          : profile.role === "admin"
                            ? "Admin"
                            : "User"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          id={`user-status-${profile.id}`}
                          checked={profile.is_active}
                          onCheckedChange={() =>
                            toggleUserStatus(profile.id, profile.is_active)
                          }
                          disabled={
                            updating.has(profile.id) || profile.id === user?.id
                          }
                          aria-label={`Bật/tắt trạng thái hoạt động cho ${profile.full_name || profile.email}`}
                          className="data-[state=checked]:bg-emerald-600 scale-90"
                        />
                        <span
                          className={`text-xs font-semibold ${profile.is_active ? "text-emerald-600" : "text-slate-400"}`}
                        >
                          {profile.is_active ? "Hoạt động" : "Vô hiệu"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {new Date(profile.created_at).toLocaleDateString("vi-VN")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {profile.id === user?.id ? (
                          <>
                            <ChangePasswordDialog
                              userId={profile.id}
                              userEmail={profile.email}
                              userName={profile.full_name || profile.email}
                              onPasswordChanged={fetchProfiles}
                              trigger={
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1.5 text-primary border-primary/20 hover:bg-primary/5 text-xs font-medium"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                  Đổi mật khẩu
                                </Button>
                              }
                            />
                            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                              Bản thân
                            </span>
                          </>
                        ) : (
                          <>
                            <EditUserDialog
                              profile={profile}
                              onUserUpdated={fetchProfiles}
                              trigger={
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs font-medium border-slate-200 hover:bg-slate-50"
                                >
                                  <Edit className="w-3.5 h-3.5 mr-1" />
                                  Sửa
                                </Button>
                              }
                            />
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-slate-500 hover:text-slate-900 rounded-md"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                  <span className="sr-only">Thao tác khác</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    const currentRole =
                                      profile.role_code || profile.role;
                                    const isAdmin =
                                      currentRole === "super_admin" ||
                                      currentRole === "admin";
                                    updateUserRole(
                                      profile.id,
                                      isAdmin ? "user" : "admin",
                                    );
                                  }}
                                  disabled={updating.has(profile.id)}
                                  className="cursor-pointer gap-2 py-2"
                                >
                                  <Shield className="w-4 h-4 text-slate-500" />
                                  <span>
                                    {(() => {
                                      const currentRole =
                                        profile.role_code || profile.role;
                                      const isAdmin =
                                        currentRole === "super_admin" ||
                                        currentRole === "admin";
                                      return isAdmin
                                        ? "Hạ quyền xuống User"
                                        : "Nâng quyền lên Admin";
                                    })()}
                                  </span>
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onSelect={() =>
                                    openPermissionDialog(
                                      profile.id,
                                      profile.email,
                                    )
                                  }
                                  disabled={updating.has(profile.id)}
                                  className="cursor-pointer gap-2 py-2"
                                >
                                  <UserCog className="w-4 h-4 text-slate-500" />
                                  <span>Cấu hình quyền chi tiết</span>
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  onSelect={() =>
                                    sendActivationEmail(profile.email)
                                  }
                                  disabled={updating.has(profile.id)}
                                  className="cursor-pointer gap-2 py-2"
                                >
                                  <Mail className="w-4 h-4 text-slate-500" />
                                  <span>Gửi email kích hoạt</span>
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onSelect={() =>
                                    sendPasswordResetEmail(profile.email)
                                  }
                                  disabled={updating.has(profile.id)}
                                  className="cursor-pointer gap-2 py-2"
                                >
                                  <KeyRound className="w-4 h-4 text-slate-500" />
                                  <span>Gửi link reset mật khẩu</span>
                                </DropdownMenuItem>

                                <ChangePasswordDialog
                                  userId={profile.id}
                                  userEmail={profile.email}
                                  userName={profile.full_name || profile.email}
                                  onPasswordChanged={fetchProfiles}
                                  trigger={
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                      className="cursor-pointer gap-2 py-2 w-full text-left"
                                    >
                                      <Lock className="w-4 h-4 text-slate-500" />
                                      <span>Đặt mật khẩu mới</span>
                                    </DropdownMenuItem>
                                  }
                                />

                                {currentUserRoleCode === "super_admin" && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DeleteUserDialog
                                      userId={profile.id}
                                      userEmail={profile.email}
                                      userName={
                                        profile.full_name || profile.email
                                      }
                                      onUserDeleted={fetchProfiles}
                                      trigger={
                                        <DropdownMenuItem
                                          onSelect={(e) => e.preventDefault()}
                                          className="cursor-pointer gap-2 py-2 text-red-600 focus:text-red-700 focus:bg-red-50"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                          <span>Xóa người dùng</span>
                                        </DropdownMenuItem>
                                      }
                                    />
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </>
                        )}
                      </div>
                      {profile.id === user?.id && (
                        <div className="mt-1">
                          <span className="text-xs text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">
                            Bản thân
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                      <p>Không tìm thấy người dùng nào phù hợp.</p>
                      <Button
                        variant="link"
                        onClick={() => {
                          setSearchTerm("");
                          setRoleFilter("all");
                          setStatusFilter("all");
                        }}
                      >
                        Xóa bộ lọc
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t">
            <div className="text-xs text-muted-foreground">
              Hiển thị{" "}
              <span className="font-semibold text-foreground">
                {(currentPage - 1) * pageSize + 1}
              </span>{" "}
              đến{" "}
              <span className="font-semibold text-foreground">
                {Math.min(currentPage * pageSize, filteredProfiles.length)}
              </span>{" "}
              trong số{" "}
              <span className="font-semibold text-foreground">
                {filteredProfiles.length}
              </span>{" "}
              người dùng
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center px-3 text-sm font-medium">
                {currentPage} / {totalPages}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* User Permission Override Dialog */}
      {selectedUserForPermissions && (
        <UserPermissionOverrideDialog
          userId={selectedUserForPermissions.id}
          userEmail={selectedUserForPermissions.email}
          open={permissionDialogOpen}
          onOpenChange={setPermissionDialogOpen}
          onPermissionsChanged={handlePermissionsChanged}
        />
      )}
    </div>
  );
};

export default UserManagement;
