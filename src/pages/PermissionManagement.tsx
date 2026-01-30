import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions, Role, UserPermissions, Permission, getPermissionCategories, generateCompletePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import { PermissionSystemHealthChecker } from "@/utils/permissionSystemHealth";
import {
  Users,
  Shield,
  Save,
  Plus,
  Edit,
  CheckCircle,
  Zap,
  Settings,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTableExport } from "@/hooks/useTableExport";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { formatters } from "@/utils/tableExport";
import { BulkAssignRoleDialog } from "@/components/permissions/BulkAssignRoleDialog";

interface Profile {
  id: string;
  email: string;
  role_code: string;
  is_active: boolean;
  created_at: string;
  role?: Role;
}

const PermissionManagement = () => {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();

  const [users, setUsers] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isEditRoleDialogOpen, setIsEditRoleDialogOpen] = useState(false);
  const [newRoleData, setNewRoleData] = useState<Partial<Role>>({});

  // Bulk Assign State
  const [isBulkAssignOpen, setIsBulkAssignOpen] = useState(false);
  const [roleToAssign, setRoleToAssign] = useState<Role | null>(null);

  // Users Tab Filters & Pagination State
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
  const [userPage, setUserPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Roles Tab Filters & Pagination State
  const [roleSearch, setRoleSearch] = useState("");
  const [rolePage, setRolePage] = useState(1);

  // Export functionality for Users
  const usersExport = useTableExport({
    filename: 'nguoi-dung',
    columns: [
      { key: 'email', label: 'Email' },
      { key: 'role_code', label: 'Mã quyền' },
      { key: 'is_active', label: 'Trạng thái', format: formatters.boolean },
      { key: 'created_at', label: 'Ngày tạo', format: formatters.datetime },
    ]
  });

  // Export functionality for Roles
  const rolesExport = useTableExport({
    filename: 'quyen-han',
    columns: [
      { key: 'role_code', label: 'Mã quyền' },
      { key: 'role_name', label: 'Tên quyền' },
      { key: 'description', label: 'Mô tả' },
      { key: 'is_active', label: 'Trạng thái', format: formatters.boolean },
    ]
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔄 Starting to fetch permission data...");

      // Fetch users with their roles
      console.log("📊 Fetching users from profiles table...");
      const { data: usersData, error: usersError } = await supabase
        .from("profiles")
        .select(
          `
          id,
          email,
          role_code,
          is_active,
          created_at
        `,
        )
        .order("email");

      if (usersError) {
        console.error("❌ Error fetching users:", usersError);
        throw usersError;
      }
      console.log("✅ Users data loaded:", usersData?.length || 0, "users");

      // Enhanced roles fetching with better error handling
      console.log("📋 Fetching roles from database...");
      // First attempt - standard approach with explicit column selection
      const roleResult = await supabase
        .from("roles")
        .select("id, code, name, role_code, role_name, description, permissions, is_active, created_at, updated_at");

      const rolesData = roleResult.data;
      const rolesError = roleResult.error;

      if (rolesError) {
        console.warn("⚠️ Roles table access issue:", rolesError);
      } else {
        console.log("✅ Roles data loaded:", rolesData?.length || 0, "roles");
      }

      if (rolesError) {
        console.warn("🔧 Using fallback roles due to database issue:", rolesError);
        // Enhanced fallback roles with comprehensive structure
        const fallbackRoles = [
          {
            id: '1',
            code: 'super_admin',
            name: 'Super Admin',
            role_code: 'super_admin',
            role_name: 'Super Admin',
            description: 'Toàn quyền hệ thống',
            is_active: true,
            permissions: {
              candidates: { view: true, add: true, edit: true, delete: true },
              applications: { view: true, add: true, edit: true, delete: true },
              users: { view: true, add: true, edit: true, delete: true },
              email_templates: { view: true, add: true, edit: true, delete: true },
              reports: { view: true, add: true, edit: true, delete: true },
              talent_pool: { view: true, add: true, edit: true, delete: true },
              system: { view: true, add: true, edit: true, delete: true },
              vote_show: { view: true, add: true, edit: true, delete: true }
            }
          },
          {
            id: '2',
            code: 'hr_admin',
            name: 'HR Admin',
            role_code: 'hr_admin',
            role_name: 'HR Admin',
            description: 'Quản trị HR',
            is_active: true,
            permissions: {
              candidates: { view: true, add: true, edit: true, delete: false },
              applications: { view: true, add: true, edit: true, delete: false },
              users: { view: true, add: false, edit: true, delete: false },
              email_templates: { view: true, add: true, edit: true, delete: false },
              reports: { view: true, add: false, edit: false, delete: false },
              talent_pool: { view: true, add: true, edit: true, delete: false },
              system: { view: false, add: false, edit: false, delete: false },
              vote_show: { view: true, add: true, edit: true, delete: false }
            }
          },
          {
            id: '3',
            code: 'hr_staff',
            name: 'HR Staff',
            role_code: 'hr_staff',
            role_name: 'HR Staff',
            description: 'Nhân viên HR',
            is_active: true,
            permissions: {
              candidates: { view: true, add: true, edit: true, delete: false },
              applications: { view: true, add: true, edit: true, delete: false },
              users: { view: true, add: false, edit: false, delete: false },
              email_templates: { view: true, add: false, edit: false, delete: false },
              reports: { view: true, add: false, edit: false, delete: false },
              talent_pool: { view: true, add: true, edit: false, delete: false },
              system: { view: false, add: false, edit: false, delete: false },
              vote_show: { view: true, add: false, edit: false, delete: false }
            }
          },
          {
            id: '4',
            code: 'user',
            name: 'User',
            role_code: 'user',
            role_name: 'User',
            description: 'Người dùng cơ bản',
            is_active: true,
            permissions: {
              candidates: { view: true, add: false, edit: false, delete: false },
              applications: { view: true, add: false, edit: false, delete: false },
              users: { view: false, add: false, edit: false, delete: false },
              email_templates: { view: false, add: false, edit: false, delete: false },
              reports: { view: false, add: false, edit: false, delete: false },
              talent_pool: { view: false, add: false, edit: false, delete: false },
              system: { view: false, add: false, edit: false, delete: false },
              vote_show: { view: true, add: false, edit: false, delete: false },
              email_logs: { view: false, add: false, edit: false, delete: false }
            }
          }
        ];
        console.log("📋 Fallback roles created:", fallbackRoles.length);
        setRoles(fallbackRoles as Role[]);
      } else {
        console.log("📋 Setting roles from database:", rolesData?.length || 0);
        setRoles(rolesData || []);
      }

      // Get the final roles data (either from DB or fallback)
      const finalRolesData = rolesError ?
        [
          {
            id: '1',
            code: 'super_admin',
            name: 'Super Admin',
            role_code: 'super_admin',
            role_name: 'Super Admin',
            description: 'Full system access',
            is_active: true,
            permissions: {
              candidates: { view: true, add: true, edit: true, delete: true },
              applications: { view: true, add: true, edit: true, delete: true },
              users: { view: true, add: true, edit: true, delete: true },
              email_templates: { view: true, add: true, edit: true, delete: true },
              email_logs: { view: true, add: true, edit: true, delete: true },
              reports: { view: true, add: true, edit: true, delete: true },
              talent_pool: { view: true, add: true, edit: true, delete: true },
              system: { view: true, add: true, edit: true, delete: true },
              analytics: { view: true, add: true, edit: true, delete: true }
            }
          },
          {
            id: '2',
            code: 'hr_admin',
            name: 'HR Admin',
            role_code: 'hr_admin',
            role_name: 'HR Admin',
            description: 'HR administration',
            is_active: true,
            permissions: {
              candidates: { view: true, add: true, edit: true, delete: true },
              applications: { view: true, add: true, edit: true, delete: false },
              users: { view: true, add: false, edit: false, delete: false },
              email_templates: { view: true, add: true, edit: true, delete: false },
              email_logs: { view: true, add: false, edit: false, delete: false },
              reports: { view: true, add: true, edit: false, delete: false },
              talent_pool: { view: true, add: true, edit: true, delete: false },
              system: { view: false, add: false, edit: false, delete: false },
              analytics: { view: true, add: false, edit: false, delete: false }
            }
          }
        ] :
        (rolesData || []);

      // Combine users with role data - handle different column names
      const usersWithRoles = (usersData || []).map((user) => {
        const matchingRole = finalRolesData.find((role) =>
          (role.role_code && role.role_code === user.role_code) ||
          (role.code && role.code === user.role_code) ||
          role.code === user.role_code
        );

        console.log(`👤 User ${user.email}: role_code="${user.role_code}", matched role:`, matchingRole?.name || 'No match');

        return {
          ...user,
          role: matchingRole,
        };
      });

      setUsers(usersWithRoles);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu phân quyền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Derived data for Users
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = user.email?.toLowerCase().includes(userSearch.toLowerCase());
      const matchesStatus = userStatusFilter === 'all' ? true :
        userStatusFilter === 'active' ? user.is_active : !user.is_active;
      const matchesRole = userRoleFilter === 'all' ? true : user.role_code === userRoleFilter;
      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [users, userSearch, userStatusFilter, userRoleFilter]);

  const paginatedUsers = useMemo(() => {
    const startIndex = (userPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredUsers, userPage]);

  const userTotalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);

  // Derived data for Roles
  const filteredRoles = useMemo(() => {
    return roles.filter(role => {
      const searchLower = roleSearch.toLowerCase();
      const nameMatch = (role.role_name || (role as any).name || '').toLowerCase().includes(searchLower);
      const codeMatch = (role.role_code || (role as any).code || '').toLowerCase().includes(searchLower);
      return nameMatch || codeMatch;
    });
  }, [roles, roleSearch]);

  const paginatedRoles = useMemo(() => {
    const startIndex = (rolePage - 1) * ITEMS_PER_PAGE;
    return filteredRoles.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredRoles, rolePage]);

  const roleTotalPages = Math.ceil(filteredRoles.length / ITEMS_PER_PAGE);

  // Reset user page when filters change
  useEffect(() => {
    setUserPage(1);
  }, [userSearch, userStatusFilter, userRoleFilter]);

  // Reset role page when filters change
  useEffect(() => {
    setRolePage(1);
  }, [roleSearch]);

  // Check if current user can access this page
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

  const updateUserRole = async (userId: string, newRoleCode: string) => {
    try {
      console.log("🔄 Updating user role:", { userId, newRoleCode });

      const { error } = await supabase
        .from("profiles")
        .update({ role_code: newRoleCode })
        .eq("id", userId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã cập nhật quyền người dùng",
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error("Error updating user role:", error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật quyền người dùng",
        variant: "destructive",
      });
    }
  };

  const toggleUserStatus = async (userId: string, isActive: boolean) => {
    try {
      console.log("🔄 Toggling user status:", { userId, isActive });

      const { error } = await supabase
        .from("profiles")
        .update({ is_active: isActive })
        .eq("id", userId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã ${isActive ? "kích hoạt" : "vô hiệu hóa"} người dùng`,
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error("Error updating user status:", error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật trạng thái người dùng",
        variant: "destructive",
      });
    }
  };

  const handleBulkAssign = async (userIds: string[], roleCode: string) => {
    try {
      console.log("🔄 Bulk assigning role:", { roleCode, userCount: userIds.length });

      const { error } = await supabase
        .from("profiles")
        .update({ role_code: roleCode })
        .in("id", userIds);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã thêm ${userIds.length} người dùng vào nhóm.`,
      });

      setIsBulkAssignOpen(false);
      fetchData();
    } catch (error: any) {
      console.error("Bulk assign error:", error);
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const saveRole = async () => {
    try {
      console.log("🔄 saveRole called with:", newRoleData);

      if (!newRoleData.role_code || !newRoleData.role_name) {
        console.log("❌ Validation failed:", {
          role_code: newRoleData.role_code,
          role_name: newRoleData.role_name
        });
        toast({
          title: "Lỗi",
          description: "Vui lòng điền đầy đủ thông tin role",
          variant: "destructive",
        });
        return;
      }

      console.log("💾 Saving role to database:", newRoleData);

      const dataToSave = {
        ...newRoleData,
        permissions: newRoleData.permissions || {},
        is_active: true,
      };

      console.log("📤 Data being sent to database:", dataToSave);

      let result;
      if (selectedRole && selectedRole.id) {
        // Update existing role
        result = await supabase
          .from("roles")
          .update(dataToSave)
          .eq("id", selectedRole.id);
      } else {
        // Insert new role
        result = await supabase.from("roles").insert(dataToSave);
      }

      const { data, error } = result;

      if (error) {
        console.error("❌ Database error:", error);
        throw error;
      }

      console.log("✅ Role saved successfully:", data);

      // ⭐ CRITICAL: Force sync permissions from JSONB to relational tables
      // This ensures the sidebar and permission checks work correctly
      if (newRoleData.role_code) {
        console.log("🔄 Syncing permissions to relational tables...");
        const { data: syncResult, error: syncError } = await supabase
          .rpc('update_role_permissions_from_jsonb', {
            p_role_code: newRoleData.role_code,
            p_permissions: dataToSave.permissions
          });

        if (syncError) {
          console.error("⚠️ Warning: Failed to sync permissions:", syncError);
          toast({
            title: "Cảnh báo",
            description: "Role đã lưu nhưng sync permissions gặp lỗi. Hãy refresh trang.",
            variant: "destructive",
          });
        } else {
          console.log("✅ Permissions synced to relational tables:", syncResult);
        }
      }

      toast({
        title: "Thành công",
        description: selectedRole ? "Đã cập nhật role thành công" : "Đã tạo role mới thành công",
      });

      setIsEditRoleDialogOpen(false);
      setNewRoleData({});
      setSelectedRole(null);
      fetchData();
    } catch (error) {
      console.error("💥 Error saving role:", error);
      toast({
        title: "Lỗi",
        description: `Không thể lưu role: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? "default" : "destructive"}>
      {isActive ? "Hoạt động" : "Vô hiệu"}
    </Badge>
  );

  const getRoleBadge = (roleCode: string) => {
    const role = roles.find((r) =>
      r.role_code === roleCode
    );

    const badgeClasses = {
      super_admin: "bg-purple-100 text-purple-800",
      hr_admin: "bg-blue-100 text-blue-800",
      hr_manager: "bg-blue-100 text-blue-800",
      hr_staff: "bg-green-100 text-green-800",
      vote_admin: "bg-pink-100 text-pink-800",
      user: "bg-gray-100 text-gray-800",
      viewer: "bg-gray-100 text-gray-800",
    };

    const displayNames = {
      super_admin: "👑 Super Admin",
      hr_admin: "🛡️ HR Admin",
      hr_manager: "👨‍💼 HR Manager",
      hr_staff: "👥 HR Staff",
      vote_admin: "🗳️ Vote Admin",
      user: "👤 User",
      viewer: "👀 Viewer",
    };

    return (
      <Badge
        className={
          badgeClasses[roleCode as keyof typeof badgeClasses] ||
          "bg-gray-100 text-gray-800"
        }
      >
        {displayNames[roleCode as keyof typeof displayNames] ||
          (role as Role & { role_name?: string; name?: string })?.role_name ||
          (role as Role & { role_name?: string; name?: string })?.name ||
          roleCode ||
          'Unknown Role'}
      </Badge>
    );
  };

  // Simplified permission switch that always works
  const PermissionSwitch = ({
    resource,
    action,
    permissions,
    onChange,
  }: {
    resource: string;
    action: string;
    permissions: UserPermissions | null;
    onChange: (resource: string, action: string, value: boolean) => void;
  }) => {
    // Safe access to permissions with proper typing
    const resourcePermissions = permissions?.[resource as keyof UserPermissions];
    const isChecked = Boolean((resourcePermissions as any)?.[action]);

    console.log(`🔍 PermissionSwitch ${resource}.${action}:`, {
      permissions,
      resourcePermissions,
      isChecked,
      action,
      resource
    });

    return (
      <Switch
        checked={isChecked}
        onCheckedChange={(checked) => {
          console.log(`🔄 Switch change ${resource}.${action}:`, checked);
          onChange(resource, action, checked);
        }}
      />
    );
  };

  // Enhanced permission change handler - supports all categories dynamically
  const handlePermissionChange = (
    resource: string,
    action: string,
    value: boolean,
  ) => {
    console.log("🔄 Permission change:", { resource, action, value });

    setNewRoleData((prev) => {
      // Use generateDefaultPermissions to ensure all categories exist
      const defaultPermissions = generateDefaultPermissions();

      // Create a deep copy of current permissions
      const currentPermissions = prev.permissions || defaultPermissions;

      // Ensure the resource exists in permissions
      const resourcePermissions = currentPermissions[resource as keyof UserPermissions] ||
        { view: false, add: false, edit: false, delete: false };

      const updatedPermissions = {
        ...currentPermissions,
        [resource]: {
          ...resourcePermissions,
          [action]: value,
        },
      };

      console.log("📝 Updated permissions:", updatedPermissions);

      return {
        ...prev,
        permissions: updatedPermissions,
      };
    });
  };

  // Toggle all permissions for a category (parent checkbox)
  const toggleAllCategoryPermissions = (resource: string) => {
    setNewRoleData((prev) => {
      const defaultPermissions = generateDefaultPermissions();
      const currentPermissions = prev.permissions || defaultPermissions;
      const resourcePermissions = currentPermissions[resource as keyof UserPermissions] ||
        { view: false, add: false, edit: false, delete: false };

      // Determine valid keys for this resource (boolean values only)
      const validKeys = Object.keys(resourcePermissions).filter(key =>
        typeof (resourcePermissions as any)[key] === 'boolean'
      );

      // Determine if currently all valid (boolean) keys are true
      const allEnabled = validKeys.every(
        (key) => (resourcePermissions as any)[key] === true
      );

      // Toggle value
      const newValue = !allEnabled;

      const updatedResourcePerms = { ...resourcePermissions };

      // Update all boolean keys
      validKeys.forEach(key => {
        (updatedResourcePerms as any)[key] = newValue;
      });

      const updatedPermissions = {
        ...currentPermissions,
        [resource]: updatedResourcePerms
      };

      console.log(`🔄 Toggle all for ${resource}:`, newValue);

      return {
        ...prev,
        permissions: updatedPermissions,
      };
    });
  };

  // Check if all actions in a category are enabled
  const areAllActionsEnabled = (resource: string, permissions: UserPermissions | null): boolean => {
    if (!permissions) return false;
    const resourcePermissions = permissions[resource as keyof UserPermissions];
    if (!resourcePermissions) return false;

    // Check all boolean keys
    const validKeys = Object.keys(resourcePermissions).filter(key =>
      typeof (resourcePermissions as any)[key] === 'boolean'
    );

    return validKeys.every(
      (action) => (resourcePermissions as any)[action]
    );
  };

  // Check if any action in a category is enabled
  const isAnyActionEnabled = (resource: string, permissions: UserPermissions | null): boolean => {
    if (!permissions) return false;
    const resourcePermissions = permissions[resource as keyof UserPermissions];
    if (!resourcePermissions) return false;

    // Check all boolean keys
    const validKeys = Object.keys(resourcePermissions).filter(key =>
      typeof (resourcePermissions as any)[key] === 'boolean'
    );

    return validKeys.some(
      (action) => (resourcePermissions as any)[action]
    );
  };

  // Admin check - allow hr_admin and super_admin to edit permissions
  const isAdmin = profile?.role_code === "super_admin" || profile?.role_code === "hr_admin";

  // DYNAMIC: Auto-detect all permission categories from UserPermissions interface
  // This mapping provides labels and icons for each category
  const CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
    candidates: { label: "Ứng viên", icon: "👥" },
    applications: { label: "Đơn ứng tuyển", icon: "📋" },
    users: { label: "Người dùng", icon: "👤" },
    email_templates: { label: "Email Templates", icon: "📧" },
    email_logs: { label: "Email Logs", icon: "📝" },
    reports: { label: "Báo cáo", icon: "📊" },
    talent_pool: { label: "Talent Pool", icon: "🎯" },
    system: { label: "Hệ thống", icon: "⚙️" },
    vote_show: { label: "Vote Show", icon: "🗳️" },
    email_automation: { label: "Email Automation", icon: "🤖" },
    assets: { label: "Tài sản", icon: "💼" },
    contracts: { label: "Hợp đồng", icon: "📄" },
    network: { label: "Network", icon: "🌐" },
    user_resources: { label: "Tài nguyên User", icon: "📦" },
    analytics: { label: "Analytics", icon: "📈" },
    evaluation: { label: "Đánh giá", icon: "⭐" },
    calendar: { label: "Lịch", icon: "📅" },
    routing_templates: { label: "Routing Templates", icon: "🔀" },
    master_data: { label: "Danh mục", icon: "🗂️" },
    bulk_printing: { label: "In Tem QR", icon: "🖨️" },
    google_sheets: { label: "Google Sheets", icon: "📑" },
    excel_import: { label: "Excel Import", icon: "📥" },
    migrations: { label: "Migrations", icon: "🔄" },
    system_debug: { label: "System Debug", icon: "🐛" },
  };

  // DYNAMIC: Get all categories directly from usePermissions utility
  // When you add a new category in usePermissions.tsx, it will automatically appear here
  const getAllPermissionCategories = useCallback(() => {
    // Get categories from the single source of truth
    const categoryKeys = getPermissionCategories();

    // Map keys to objects with labels and icons
    return categoryKeys.map(key => ({
      key,
      label: CATEGORY_LABELS[key]?.label || key.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
      icon: CATEGORY_LABELS[key]?.icon || "📁",
    }));
  }, []);

  const ALL_PERMISSION_CATEGORIES = getAllPermissionCategories();

  // Generate default permissions using the utility function
  const generateDefaultPermissions = useCallback((): UserPermissions => {
    return generateCompletePermissions(false);
  }, []);

  // Health check and fix functions
  const handleHealthCheck = async () => {
    try {
      setLoading(true);
      const health = await PermissionSystemHealthChecker.checkHealth();
      const report = PermissionSystemHealthChecker.formatHealthReport(health);

      console.log("Permission System Health Report:", report);

      toast({
        title: "Chẩn đoán hoàn thành",
        description: "Kiểm tra console để xem báo cáo chi tiết",
      });

      if (health.issues.length > 0) {
        toast({
          title: `Phát hiện ${health.issues.length} vấn đề`,
          description: `${health.issues.slice(0, 2).join(', ')}${health.issues.length > 2 ? '...' : ''}`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Hệ thống khỏe mạnh",
          description: "Không phát hiện vấn đề nào",
        });
      }
    } catch (error) {
      console.error("Health check error:", error);
      toast({
        title: "Lỗi chẩn đoán",
        description: "Không thể kiểm tra tình trạng hệ thống",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFixPermissionSystem = async () => {
    try {
      setLoading(true);
      const result = await PermissionSystemHealthChecker.fixPermissionSystem();

      if (result.success) {
        toast({
          title: "Sửa chữa thành công",
          description: result.message,
        });

        // Refresh data after fixing
        fetchData();
      } else {
        toast({
          title: "Sửa chữa thất bại",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Fix permission system error:", error);
      toast({
        title: "Lỗi sửa chữa",
        description: "Không thể sửa chữa hệ thống phân quyền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      <div className="flex justify-between items-center mb-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center gap-3 text-primary">
            <Shield className="h-8 w-8 text-accent" />
            Quản lý phân quyền
          </h1>
          <p className="text-muted-foreground text-lg">
            Quản lý roles và permissions của người dùng trong hệ thống
          </p>
        </div>

        {isAdmin && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleHealthCheck}
              disabled={loading}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Chẩn đoán hệ thống
            </Button>
            <Button
              variant="secondary"
              onClick={handleFixPermissionSystem}
              disabled={loading}
            >
              <Zap className="h-4 w-4 mr-2" />
              Sửa chữa hệ thống
            </Button>
          </div>
        )}
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="enhanced-tabs-list">
          <TabsTrigger value="users" className="enhanced-tab-trigger">
            <Users className="h-4 w-4" />
            👥 Người dùng
          </TabsTrigger>
          <TabsTrigger value="roles" className="enhanced-tab-trigger">
            <Settings className="h-4 w-4" />
            ⚙️ Roles & Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card className="hr-card fade-in">
            <CardHeader className="hr-card-header">
              <CardTitle className="hr-card-title">👥 Quản lý người dùng</CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                Chọn role cho mỗi user. Để chỉnh sửa quyền chi tiết của từng role, vui lòng chuyển sang tab "⚙️ Roles & Permissions"
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4 mb-4 items-end">
                <div className="flex-1 space-y-2">
                  <Label>Tìm kiếm email</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Nhập email để tìm..."
                      className="pl-9"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="w-full md:w-40 space-y-2">
                  <Label>Trạng thái</Label>
                  <Select value={userStatusFilter} onValueChange={(value: any) => setUserStatusFilter(value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả</SelectItem>
                      <SelectItem value="active">Đang hoạt động</SelectItem>
                      <SelectItem value="inactive">Vô hiệu hóa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full md:w-48 space-y-2">
                  <Label>Lọc theo Role</Label>
                  <Select value={userRoleFilter} onValueChange={setUserRoleFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả Role</SelectItem>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={role.role_code || ''}>
                          {role.role_name || role.role_code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <TableActionButtons
                    onExportCSV={() => usersExport.exportCSV(filteredUsers)}
                    onExportExcel={() => usersExport.exportExcel(filteredUsers)}
                    showImport={false}
                    showResetColumns={false}
                  />
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                    <TableHead>Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Không tìm thấy người dùng nào phù hợp
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{getRoleBadge(user.role_code)}</TableCell>
                        <TableCell>{getStatusBadge(user.is_active)}</TableCell>
                        <TableCell>
                          {new Date(user.created_at).toLocaleDateString("vi-VN")}
                        </TableCell>
                        <TableCell className="space-x-2">
                          <Select
                            value={user.role_code}
                            onValueChange={(value) =>
                              updateUserRole(user.id, value)
                            }
                            disabled={!isAdmin}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.map((role) => (
                                <SelectItem
                                  key={role.role_code || role.id}
                                  value={role.role_code || ''}
                                >
                                  {role.role_name || role.role_code || ''}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              toggleUserStatus(user.id, !user.is_active)
                            }
                            disabled={!isAdmin}
                          >
                            {user.is_active ? "Vô hiệu" : "Kích hoạt"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {userTotalPages > 1 && (
                <div className="flex items-center justify-between mt-4 border-t pt-4">
                  <p className="text-sm text-muted-foreground">
                    Hiển thị {((userPage - 1) * ITEMS_PER_PAGE) + 1} đến {Math.min(userPage * ITEMS_PER_PAGE, filteredUsers.length)} trong số {filteredUsers.length} người dùng
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUserPage(p => Math.max(1, p - 1))}
                      disabled={userPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Trước
                    </Button>
                    <div className="flex items-center gap-1 overflow-x-auto max-w-[200px] sm:max-w-none">
                      {Array.from({ length: userTotalPages }, (_, i) => i + 1).map((p) => (
                        <Button
                          key={p}
                          variant={userPage === p ? "default" : "outline"}
                          size="sm"
                          className="w-8 shrink-0"
                          onClick={() => setUserPage(p)}
                        >
                          {p}
                        </Button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUserPage(p => Math.min(userTotalPages, p + 1))}
                      disabled={userPage === userTotalPages}
                    >
                      Sau
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Card className="hr-card fade-in">
            <CardHeader className="hr-card-header">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="hr-card-title">⚙️ Quản lý Roles & Permissions</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Nhấp vào nút "Chỉnh sửa quyền" bên phải mỗi role để phân quyền chi tiết
                  </p>
                </div>
                <Dialog
                  open={isEditRoleDialogOpen}
                  onOpenChange={setIsEditRoleDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button
                      onClick={() => {
                        setSelectedRole(null);
                        setNewRoleData({
                          role_code: "",
                          role_name: "",
                          description: "",
                          permissions: generateDefaultPermissions(),
                        });
                      }}
                      disabled={!isAdmin}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm Role Mới
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedRole ? "Chỉnh sửa Role" : "Thêm Role mới"}
                      </DialogTitle>
                      <DialogDescription>
                        Cấu hình chi tiết permissions cho role
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="role_code">Mã Role</Label>
                          <Input
                            id="role_code"
                            value={newRoleData.role_code || ""}
                            onChange={(e) =>
                              setNewRoleData({
                                ...newRoleData,
                                role_code: e.target.value,
                              })
                            }
                            placeholder="e.g., hr_staff"
                          />
                        </div>
                        <div>
                          <Label htmlFor="role_name">Tên Role</Label>
                          <Input
                            id="role_name"
                            value={newRoleData.role_name || ""}
                            onChange={(e) =>
                              setNewRoleData({
                                ...newRoleData,
                                role_name: e.target.value,
                              })
                            }
                            placeholder="e.g., HR Staff"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="description">Mô tả</Label>
                        <Textarea
                          id="description"
                          value={newRoleData.description || ""}
                          onChange={(e) =>
                            setNewRoleData({
                              ...newRoleData,
                              description: e.target.value,
                            })
                          }
                          placeholder="Mô tả role và quyền hạn"
                        />
                      </div>

                      <div className="space-y-4">
                        <h4 className="font-semibold">Permissions ({ALL_PERMISSION_CATEGORIES.length} nhóm quyền)</h4>
                        <div className="grid gap-3 max-h-[400px] overflow-y-auto pr-2">
                          {ALL_PERMISSION_CATEGORIES.map((category) => {
                            const allEnabled = areAllActionsEnabled(category.key, newRoleData.permissions as UserPermissions || null);
                            const anyEnabled = isAnyActionEnabled(category.key, newRoleData.permissions as UserPermissions || null);

                            return (
                              <Card key={category.key} className="border-l-4 border-l-primary/30">
                                <CardHeader className="pb-2 py-3">
                                  <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm flex items-center gap-2">
                                      <span>{category.icon}</span>
                                      <span>{category.label}</span>
                                      <span className="text-xs text-muted-foreground">({category.key})</span>
                                    </CardTitle>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-gray-600">Chọn tất cả:</span>
                                      <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded cursor-pointer"
                                        title={allEnabled ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                                        checked={allEnabled}
                                        ref={(input) => {
                                          if (input) {
                                            input.indeterminate = anyEnabled && !allEnabled;
                                          }
                                        }}
                                        onChange={() => toggleAllCategoryPermissions(category.key)}
                                      />
                                    </div>
                                  </div>
                                </CardHeader>
                                <CardContent className="py-2">
                                  <div className="grid grid-cols-4 gap-3">
                                    {/* Dynamically render all boolean permission keys */}
                                    {Object.keys((newRoleData.permissions as any)?.[category.key] || {})
                                      .filter(key => {
                                        const val = ((newRoleData.permissions as any)?.[category.key] as any)?.[key];
                                        return typeof val === 'boolean';
                                      })
                                      .sort((a, b) => {
                                        const order: any = { view: 1, add: 2, edit: 3, delete: 4, export: 5, import: 6 };
                                        const qa = order[a] || 99;
                                        const qb = order[b] || 99;
                                        return qa - qb;
                                      })
                                      .map((action) => (
                                        <div
                                          key={action}
                                          className="flex items-center space-x-2"
                                        >
                                          <PermissionSwitch
                                            resource={category.key}
                                            action={action}
                                            permissions={
                                              newRoleData.permissions as any
                                            }
                                            onChange={handlePermissionChange}
                                          />
                                          <Label
                                            htmlFor={`${category.key}_${action}`}
                                            className="text-xs capitalize"
                                          >
                                            {action}
                                          </Label>
                                        </div>
                                      ))}
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            console.log("🔄 Cancel button clicked");
                            setIsEditRoleDialogOpen(false);
                          }}
                        >
                          Hủy
                        </Button>
                        <Button
                          onClick={() => {
                            console.log("🔄 Save button clicked");
                            saveRole();
                          }}
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Lưu
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4 mb-4 items-end">
                <div className="flex-1 space-y-2">
                  <Label>Tìm kiếm Role</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Nhập tên hoặc mã role để tìm..."
                      className="pl-9"
                      value={roleSearch}
                      onChange={(e) => setRoleSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <TableActionButtons
                    onExportCSV={() => rolesExport.exportCSV(filteredRoles)}
                    onExportExcel={() => rolesExport.exportExcel(filteredRoles)}
                    showImport={false}
                    showResetColumns={false}
                  />
                </div>
              </div>

              <div className="grid gap-4">
                {paginatedRoles.length === 0 ? (
                  <Card className="p-8 text-center text-muted-foreground">
                    Không tìm thấy role nào phù hợp
                  </Card>
                ) : (
                  paginatedRoles.map((role) => (
                    <Card key={role.id}>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-base">
                            {(role as Role & { role_name?: string; name?: string }).role_name || (role as Role & { role_name?: string; name?: string }).name || role.role_code}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">
                            {role.description || 'No description available'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getRoleBadge(role.role_code || '')}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRoleToAssign(role);
                              setIsBulkAssignOpen(true);
                            }}
                            disabled={!isAdmin}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Gán thành viên
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              setSelectedRole(role);
                              // Merge existing role permissions with all default categories
                              // This ensures new categories appear even if role doesn't have them yet
                              const defaultPerms = generateDefaultPermissions();
                              const existingPerms = role.permissions || {};
                              const mergedPerms: any = { ...defaultPerms };

                              // Override defaults with existing permissions
                              Object.keys(existingPerms).forEach(key => {
                                if (mergedPerms[key] && (existingPerms as any)[key]) {
                                  mergedPerms[key] = {
                                    ...mergedPerms[key],
                                    ...((existingPerms as any)[key] as any)
                                  };
                                }
                              });

                              setNewRoleData({
                                ...role,
                                permissions: mergedPerms as UserPermissions,
                              });
                              setIsEditRoleDialogOpen(true);
                            }}
                            disabled={!isAdmin}
                            className="bg-primary text-primary-foreground hover:bg-primary/90"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Chỉnh sửa quyền
                          </Button>
                        </div>
                      </CardHeader>
                    </Card>
                  ))
                )}
              </div>

              {roleTotalPages > 1 && (
                <div className="flex items-center justify-between mt-4 border-t pt-4">
                  <p className="text-sm text-muted-foreground">
                    Hiển thị {((rolePage - 1) * ITEMS_PER_PAGE) + 1} đến {Math.min(rolePage * ITEMS_PER_PAGE, filteredRoles.length)} trong số {filteredRoles.length} quyên hạn
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRolePage(p => Math.max(1, p - 1))}
                      disabled={rolePage === 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Trước
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: roleTotalPages }, (_, i) => i + 1).map((p) => (
                        <Button
                          key={p}
                          variant={rolePage === p ? "default" : "outline"}
                          size="sm"
                          className="w-8"
                          onClick={() => setRolePage(p)}
                        >
                          {p}
                        </Button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRolePage(p => Math.min(roleTotalPages, p + 1))}
                      disabled={rolePage === roleTotalPages}
                    >
                      Sau
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {roleToAssign && (
          <BulkAssignRoleDialog
            open={isBulkAssignOpen}
            onOpenChange={setIsBulkAssignOpen}
            targetRole={{
              code: roleToAssign.role_code,
              name: (roleToAssign as any).role_name || (roleToAssign as any).name || roleToAssign.role_code
            }}
            allUsers={users}
            onConfirm={handleBulkAssign}
          />
        )}
      </Tabs>
    </div >
  );
};

export default PermissionManagement;
