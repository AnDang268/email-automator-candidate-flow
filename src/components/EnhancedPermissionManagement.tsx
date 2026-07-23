import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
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
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Users,
  Shield,
  Copy,
  Plus,
  Edit,
  Trash2,
  Crown,
  UserCheck,
  Eye,
  MoreHorizontal,
  Tag,
  ChevronDown,
  ChevronRight,
  Info,
  Maximize2,
  Minimize2,
  Grid3x3,
  Lock,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import {
  Dialog,
  DialogContent,
  ScrollableDialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
// Collapsible removed as it's unused

// Helper component for indeterminate checkboxes
interface IndeterminateCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  title?: string;
}

const IndeterminateCheckbox: React.FC<IndeterminateCheckboxProps> = ({
  checked,
  indeterminate = false,
  onChange,
  className,
  title,
}) => {
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={checkboxRef}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className={className}
      title={title}
    />
  );
};

interface RoleGroup {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  is_system: boolean;
}

interface Role {
  code: string;
  name: string;
  description: string;
  permissions: Record<string, boolean | string>;
  role_group_id?: string;
  color: string;
}

interface UserRole {
  user_id: string;
  user_email: string;
  user_name: string;
  role_code: string;
  role_name: string;
  role_group_name: string;
  is_primary: boolean;
  is_active: boolean;
}

interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  template_data: Array<{
    role_code: string;
    is_primary: boolean;
  }>;
  is_public: boolean;
}

// Interfaces for Granular Permissions
interface PermissionMetadata {
  ui_label?: string;
  ui_order?: number;
  [key: string]: unknown;
}

interface GranularTabConfig {
  label: string;
  actions?: string[];
}

interface GranularPageConfig {
  label: string;
  actions?: string[];
  tabs?: Record<string, GranularTabConfig>;
}

interface GranularModuleConfig {
  label: string;
  pages?: Record<string, GranularPageConfig>;
}

interface UserRoleWithRelations {
  user_id: string;
  role_code: string;
  is_primary: boolean;
  is_active: boolean;
  profiles?: {
    email: string;
    full_name: string;
  };
  roles?: {
    name: string;
    role_group_id: string;
  };
  role_groups?: {
    name: string;
  };
}

// Permission category labels (moved from component)
const categoryLabels: Record<string, string> = {
  users: "Người dùng",
  candidates: "Ứng viên",
  applications: "Đơn ứng tuyển",
  email_templates: "Email Templates",
  email_logs: "Email Logs",
  reports: "Báo cáo",
  talent_pool: "Talent Pool",
  system: "Hệ thống",
  vote_show: "Vote Show",
  email_automation: "Email Automation",
  assets: "Tài sản",
  contracts: "Hợp đồng",
  network: "Mạng lưới",
  user_resources: "Tài nguyên người dùng",
  analytics: "Thống kê",
  evaluation: "Đánh giá",
  calendar: "Lịch",
  routing_templates: "Routing Templates",
  master_data: "Master Data",
  company_wiki: "Wiki Công ty",
  employees: "Nhân viên",
  bulk_printing: "Tiện ích in QR",
  mobile_scanner: "Mobile Scanner",
};

const EnhancedPermissionManagement: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // State for data
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);

  // DYNAMIC PERMISSION STRUCTURE - loaded from database (not hardcoded!)
  const [granularPermissionStructure, setGranularPermissionStructure] =
    useState<Record<string, GranularModuleConfig>>({});
  const [roleTemplates, setRoleTemplates] = useState<RoleTemplate[]>([]);
  const [users, setUsers] = useState<
    Array<{
      id: string;
      email: string;
      full_name?: string;
      is_active: boolean;
      role_code?: string;
    }>
  >([]);

  // Filter state
  const [userFilter, setUserFilter] = useState<string>("all");
  const [openUserFilterCombobox, setOpenUserFilterCombobox] = useState(false);

  // Memoized filtered users list
  const filteredUsers = useMemo(() => {
    if (userFilter === "all") return users;
    return users.filter((user) => user.id === userFilter);
  }, [users, userFilter]);

  // State for dialogs and forms
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [newRoleDialog, setNewRoleDialog] = useState(false);
  const [copyTemplateDialog, setCopyTemplateDialog] = useState(false);
  const [sourceUser, setSourceUser] = useState<string>("");
  const [targetUser, setTargetUser] = useState<string>("");

  // State for new role assignment
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [setPrimaryRole, setSetPrimaryRole] = useState(false);

  // State for edit role dialog
  const [editRoleDialog, setEditRoleDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editRoleForm, setEditRoleForm] = useState({
    code: "",
    name: "",
    description: "",
    role_group_id: "",
  });
  const [isCreatingRole, setIsCreatingRole] = useState(false);
  const [editRolePermissions, setEditRolePermissions] = useState<
    Record<string, any>
  >({});

  // State for collapsible sections in dialog
  // const [collapsedBasicModules, setCollapsedBasicModules] = useState<Set<string>>(new Set());
  const [collapsedGranularModules, setCollapsedGranularModules] = useState<
    Set<string>
  >(new Set());
  const [editDialogTab, setEditDialogTab] = useState<string>("info"); // "info" | "basic" | "granular"

  // Permission category labels (Vietnamese translations)
  // Moved outside component to avoid dependency issues

  // ✅ Granular permission structure - NOW LOADED DYNAMICALLY FROM DATABASE!
  // No more hardcoding! Structure comes from get_permission_structure() RPC
  // This will be populated in useEffect below

  // Dynamic permission categories - fetched from existing roles permissions
  const [permissionCategories, setPermissionCategories] = useState<
    Array<{ key: string; label: string }>
  >([]);

  const permissionActions = [
    { key: "view", label: "Xem" },
    { key: "add", label: "Thêm" },
    { key: "edit", label: "Sửa" },
    { key: "delete", label: "Xóa" },
  ];

  // Extract permission categories from roles data - NOW DYNAMIC
  useEffect(() => {
    const fetchDynamicCategories = async () => {
      try {
        console.log("🔄 Fetching dynamic permission categories...");
        const { data, error } = await supabase
          .from("permissions")
          .select("code, name, metadata")
          .eq("level", 0)
          .eq("is_active", true);

        if (error) throw error;

        if (data) {
          const categories = data
            .sort((a, b) => {
              // Sort by ui_order if available, otherwise alpha
              const orderA =
                (a.metadata as PermissionMetadata)?.ui_order ?? 999;
              const orderB =
                (b.metadata as PermissionMetadata)?.ui_order ?? 999;
              if (orderA !== orderB) return orderA - orderB;
              return a.code.localeCompare(b.code);
            })
            .map((p) => {
              const metadata = p.metadata as PermissionMetadata;
              return {
                key: p.code,
                // Prioritize UI Label from DB, then fallback to translation map, then raw name
                label: metadata?.ui_label || categoryLabels[p.code] || p.name,
              };
            });

          console.log("✅ Loaded dynamic categories:", categories.length);
          setPermissionCategories(categories);
        }
      } catch (err) {
        console.error("Error loading permission categories:", err);
        // Fallback to basic list if DB fails (prevent white screen)
        const fallback = [
          "users",
          "candidates",
          "bulk_printing",
          "mobile_scanner",
        ].map((k) => ({ key: k, label: categoryLabels[k] || k }));
        setPermissionCategories(fallback);
      }
    };

    fetchDynamicCategories();
  }, []); // Run once on mount

  // 🚀 LOAD DYNAMIC PERMISSION STRUCTURE FROM DATABASE
  useEffect(() => {
    const loadPermissionStructure = async () => {
      try {
        console.log("🔄 Loading permission structure from RPC...");
        const { data, error } = await supabase.rpc("get_permission_structure");

        if (error) {
          console.error("❌ Failed to load permission structure:", error);
          toast({
            title: "Lỗi",
            description: `Không thể tải cấu trúc phân quyền: ${error.message}`,
            variant: "destructive",
          });
          return;
        }

        console.log("📦 RPC returned data:", data);
        console.log("📊 Data type:", typeof data);
        console.log(
          "🔢 Number of modules:",
          data ? Object.keys(data).length : 0,
        );

        if (data && typeof data === "object") {
          console.log("✅ Loaded dynamic permission structure from database");
          console.log("📋 Modules found:", Object.keys(data).join(", "));
          setGranularPermissionStructure(data);
        } else {
          console.warn("⚠️ RPC returned empty or invalid data:", data);
          toast({
            title: "Cảnh báo",
            description:
              "Không tìm thấy cấu trúc phân quyền nào trong database",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("💥 Error loading permission structure:", error);
        toast({
          title: "Lỗi",
          description: "Lỗi khi tải cấu trúc phân quyền",
          variant: "destructive",
        });
      }
    };

    loadPermissionStructure();
  }, [toast]); // Load once on mount

  // ✅ BASIC_MODULES: Show ALL modules in basic section (with view/add/edit/delete checkboxes)
  // Modules with granular permissions will ALSO appear in the detailed section below
  const basicCategories = useMemo(() => {
    // Return ALL categories for basic permissions table
    return permissionCategories;
  }, [permissionCategories]);

  // No granularCategories needed if unused.

  // Loading state for permission structure
  const isStructureLoaded = Object.keys(granularPermissionStructure).length > 0;

  // Debug logging for structure state
  useEffect(() => {
    console.log("🔍 Structure state changed:");
    console.log("  - isStructureLoaded:", isStructureLoaded);
    console.log(
      "  - granularPermissionStructure keys:",
      Object.keys(granularPermissionStructure),
    );
    console.log("  - Full structure:", granularPermissionStructure);
  }, [granularPermissionStructure, isStructureLoaded]);

  // State for role group dialog
  const [groupDialog, setGroupDialog] = useState(false);
  const [editingGroup, setEditingGroup] = useState<RoleGroup | null>(null);
  const [groupForm, setGroupForm] = useState({
    name: "",
    description: "",
    color: "#3B82F6",
  });

  // Handler for role selection to avoid deep nesting
  const handleRoleSelection = useCallback(
    (roleCode: string, checked: boolean) => {
      if (checked) {
        setSelectedRoles([...selectedRoles, roleCode]);
      } else {
        setSelectedRoles(selectedRoles.filter((r) => r !== roleCode));
      }
    },
    [selectedRoles],
  );

  // Handler for removing selected roles
  const handleRemoveSelectedRole = useCallback(
    (roleCode: string) => {
      setSelectedRoles(selectedRoles.filter((r) => r !== roleCode));
    },
    [selectedRoles],
  );

  // Helper functions to process API responses
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const processApiResponses = useCallback(
    (responses: PromiseSettledResult<any>[]) => {
      const [
        groupsResponse,
        rolesResponse,
        userRolesResponse,
        templatesResponse,
        usersResponse,
      ] = responses;

      // Process role groups
      if (
        groupsResponse.status === "fulfilled" &&
        !groupsResponse.value.error
      ) {
        setRoleGroups(groupsResponse.value.data || []);
      }

      // Process roles
      if (rolesResponse.status === "fulfilled" && !rolesResponse.value.error) {
        setRoles(rolesResponse.value.data || []);
      }

      // Process user roles
      if (
        userRolesResponse.status === "fulfilled" &&
        !userRolesResponse.value.error
      ) {
        const rawData = userRolesResponse.value.data || [];
        // Process user roles inline to avoid dependency issue
        if (
          rawData.length > 0 &&
          (rawData[0] as UserRoleWithRelations).profiles
        ) {
          // Direct query format - transform it
          const transformedData = rawData.map((ur: UserRoleWithRelations) => ({
            user_id: ur.user_id,
            user_email: ur.profiles?.email || "",
            user_name: ur.profiles?.full_name || "",
            role_code: ur.role_code,
            role_name: ur.roles?.name || "",
            role_group_name: ur.role_groups?.name || "",
            is_primary: ur.is_primary,
            is_active: ur.is_active,
          }));
          setUserRoles(transformedData);
        } else {
          // RPC format - use directly
          setUserRoles(rawData as UserRole[]);
        }
      }

      // Process role templates
      if (
        templatesResponse.status === "fulfilled" &&
        !templatesResponse.value.error
      ) {
        setRoleTemplates(templatesResponse.value.data || []);
      }

      // Process users
      if (usersResponse.status === "fulfilled" && !usersResponse.value.error) {
        setUsers(usersResponse.value.data || []);
      }
    },
    [],
  );

  const setFallbackData = useCallback(() => {
    setRoleGroups([
      {
        id: "1",
        name: "Quản trị hệ thống",
        description: "Nhóm quyền quản trị cấp cao",
        color: "#DC2626",
        icon: "⚡",
        is_system: true,
      },
      {
        id: "2",
        name: "Nhân sự",
        description: "Nhóm quyền cho bộ phận nhân sự",
        color: "#059669",
        icon: "👥",
        is_system: true,
      },
      {
        id: "3",
        name: "Ứng viên",
        description: "Nhóm quyền cho ứng viên",
        color: "#7C3AED",
        icon: "👤",
        is_system: true,
      },
    ]);

    setRoles([
      {
        code: "super_admin",
        name: "Super Administrator",
        description: "Quyền tối cao",
        permissions: {},
        role_group_id: "1",
        color: "#DC2626",
      },
      {
        code: "admin",
        name: "Administrator",
        description: "Quản trị viên",
        permissions: {},
        role_group_id: "1",
        color: "#DC2626",
      },
      {
        code: "hr_admin",
        name: "HR Administrator",
        description: "Quản trị nhân sự",
        permissions: {},
        role_group_id: "2",
        color: "#059669",
      },
    ]);

    setUsers([]);
    setUserRoles([]);
    setRoleTemplates([]);

    toast({
      title: "Cảnh báo",
      description: "Đang sử dụng dữ liệu mẫu do không kết nối được database",
      variant: "destructive",
    });
  }, [toast]);

  // Fetch all data with optimized parallel requests
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Run all requests in parallel for better performance
      const responses = await Promise.allSettled([
        supabase.from("role_groups").select("*").order("name"),
        supabase
          .from("roles")
          .select("*")
          .order("sort_order", { ascending: false }),
        supabase.rpc("get_all_user_roles").then((r) =>
          r.error
            ? supabase
                .from("user_roles")
                .select(
                  `
            user_id, role_code, is_primary, is_active,
            profiles!user_roles_user_id_fkey(email, full_name),
            roles!user_roles_role_code_fkey(name, role_group_id),
            role_groups!roles_role_group_id_fkey(name)
          `,
                )
                .eq("is_active", true)
            : r,
        ),
        supabase.from("role_templates").select("*").order("name"),
        supabase
          .from("profiles")
          .select("id, email, full_name, is_active, role_code")
          .order("email"),
      ]);

      // 🔧 FIX: Load permissions from relational table for each role
      if (responses[1].status === "fulfilled" && responses[1].value.data) {
        const rolesData = responses[1].value.data;
        console.log(`📋 Loading permissions for ${rolesData.length} roles...`);

        // Load permissions for all roles in parallel
        const permissionsPromises = rolesData.map((role) =>
          supabase.rpc("get_role_permissions_relational", {
            p_role_code: role.code,
          }),
        );

        const permissionsResults =
          await Promise.allSettled(permissionsPromises);

        // Merge permissions into roles data
        rolesData.forEach((role, index) => {
          if (
            permissionsResults[index].status === "fulfilled" &&
            permissionsResults[index].value.data
          ) {
            const permissions = permissionsResults[index].value.data;
            role.permissions = permissions;
            const permKeys = Object.keys(permissions);
            console.log(
              `✅ Role ${role.code}: loaded ${permKeys.length} top-level permissions (${permKeys.join(", ")})`,
            );
          } else {
            role.permissions = {};
            console.warn(`⚠️ Role ${role.code}: no permissions loaded`);
          }
        });

        console.log(
          "✅ Loaded permissions from relational table for all roles",
        );
      }

      processApiResponses(responses);
    } catch (error) {
      console.error("Error fetching data:", error);
      setFallbackData();
    } finally {
      setLoading(false);
    }
  }, [processApiResponses, setFallbackData]);

  // Add role to user
  const addRoleToUser = async (
    userId: string,
    roleCode: string,
    groupId?: string,
    isPrimary = false,
  ) => {
    try {
      const { error } = await supabase.from("user_roles").insert({
        user_id: userId,
        role_code: roleCode,
        role_group_id: groupId,
        is_primary: isPrimary,
        notes: "Added via management interface",
      });

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã thêm quyền cho người dùng",
      });

      fetchData();
    } catch (error) {
      console.error("Error adding role:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thêm quyền",
        variant: "destructive",
      });
    }
  };

  // Copy role template to user
  const handleCopyTemplateToUser = async (
    templateId: string,
    userId: string,
  ) => {
    try {
      const { data, error } = await supabase.rpc("copy_role_template", {
        template_id: templateId,
        target_user_id: userId,
      });

      if (error) throw error;

      if (data?.success) {
        toast({
          title: "Thành công",
          description: `Đã áp dụng template với ${data.roles_applied} quyền`,
        });
        fetchData();
      } else {
        throw new Error(data?.error || "Copy failed");
      }
    } catch (error) {
      console.error("Error copying template:", error);
      toast({
        title: "Lỗi",
        description: "Không thể copy template",
        variant: "destructive",
      });
    }
  };

  // Remove role from user
  const removeUserRole = async (userId: string, roleCode: string) => {
    if (!confirm("Bạn có chắc muốn xóa quyền này của người dùng?")) return;
    try {
      console.log(`Removing role ${roleCode} from user ${userId}`);
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role_code", roleCode);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa quyền của người dùng",
      });

      fetchData();
    } catch (error) {
      console.error("Error removing user role:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa quyền",
        variant: "destructive",
      });
    }
  };

  // Copy all roles from one user to another
  const copyUserRoles = async (fromUserId: string, toUserId: string) => {
    try {
      // Get source user's roles
      const sourceUserRoles = userRoles.filter(
        (ur) => ur.user_id === fromUserId,
      );

      if (sourceUserRoles.length === 0) {
        toast({
          title: "Thông báo",
          description: "Người dùng nguồn không có quyền nào để copy",
          variant: "destructive",
        });
        return;
      }

      // Add each role to target user
      let copiedCount = 0;
      for (const role of sourceUserRoles) {
        try {
          await addRoleToUser(toUserId, role.role_code, undefined, false);
          copiedCount++;
        } catch (error) {
          console.warn(`Failed to copy role ${role.role_code}:`, error);
        }
      }

      if (copiedCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã copy ${copiedCount} quyền thành công`,
        });
        fetchData();
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể copy quyền nào",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error copying user roles:", error);
      toast({
        title: "Lỗi",
        description: "Không thể copy quyền người dùng",
        variant: "destructive",
      });
    }
  };

  // Add multiple roles to user
  const addMultipleRoles = async () => {
    if (!selectedUser || selectedRoles.length === 0) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn người dùng và ít nhất một quyền",
        variant: "destructive",
      });
      return;
    }

    try {
      let addedCount = 0;
      for (const roleCode of selectedRoles) {
        try {
          await addRoleToUser(
            selectedUser,
            roleCode,
            selectedGroup && selectedGroup !== "none"
              ? selectedGroup
              : undefined,
            setPrimaryRole && addedCount === 0, // Only first role can be primary
          );
          addedCount++;
        } catch (error) {
          console.warn(`Failed to add role ${roleCode}:`, error);
        }
      }

      if (addedCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã thêm ${addedCount} quyền thành công`,
        });

        // Reset form
        setSelectedRoles([]);
        setSelectedGroup("");
        setSetPrimaryRole(false);
        setNewRoleDialog(false);

        fetchData();
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể thêm quyền nào",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error adding multiple roles:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thêm quyền",
        variant: "destructive",
      });
    }
  };

  // Open group dialog (create or edit)
  const openGroupDialog = (group?: RoleGroup) => {
    if (group) {
      setEditingGroup(group);
      setGroupForm({
        name: group.name,
        description: group.description,
        color: group.color,
      });
    } else {
      setEditingGroup(null);
      setGroupForm({ name: "", description: "", color: "#3B82F6" });
    }
    setGroupDialog(true);
  };

  // Save group (create or update)
  const saveGroup = async () => {
    if (!groupForm.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên nhóm",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingGroup) {
        const { error } = await supabase
          .from("role_groups")
          .update({
            name: groupForm.name,
            description: groupForm.description,
            color: groupForm.color,
          })
          .eq("id", editingGroup.id);
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã cập nhật nhóm quyền" });
      } else {
        const { error } = await supabase.from("role_groups").insert({
          name: groupForm.name,
          description: groupForm.description,
          color: groupForm.color,
          icon: "📁",
          is_system: false,
        });
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã tạo nhóm quyền mới" });
      }
      setGroupDialog(false);
      fetchData();
    } catch (error) {
      console.error("Error saving group:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu nhóm quyền",
        variant: "destructive",
      });
    }
  };

  // Delete group
  const deleteGroup = async (groupId: string) => {
    if (!confirm("Bạn có chắc muốn xóa nhóm quyền này?")) return;
    try {
      const { error } = await supabase
        .from("role_groups")
        .delete()
        .eq("id", groupId);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã xóa nhóm quyền" });
      fetchData();
    } catch (error) {
      console.error("Error deleting group:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa nhóm quyền",
        variant: "destructive",
      });
    }
  };

  // Remove role from group (set role_group_id to null)
  const removeRoleFromGroup = async (roleCode: string) => {
    try {
      const { error } = await supabase
        .from("roles")
        .update({ role_group_id: null })
        .eq("code", roleCode);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã xóa role khỏi nhóm" });
      fetchData();
    } catch (error) {
      console.error("Error removing role from group:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa role khỏi nhóm",
        variant: "destructive",
      });
    }
  };

  // Add role to group
  const addRoleToGroup = async (roleCode: string, groupId: string) => {
    try {
      const { error } = await supabase
        .from("roles")
        .update({ role_group_id: groupId })
        .eq("code", roleCode);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã thêm role vào nhóm" });
      fetchData();
    } catch (error) {
      console.error("Error adding role to group:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thêm role vào nhóm",
        variant: "destructive",
      });
    }
  };

  // Helper functions for collapsible sections
  /* 
  const toggleBasicModule = (moduleKey: string) => {
    ... 
  };
  */

  const toggleGranularModule = (moduleKey: string) => {
    setCollapsedGranularModules((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(moduleKey)) {
        newSet.delete(moduleKey);
      } else {
        newSet.add(moduleKey);
      }
      return newSet;
    });
  };

  // const expandAllBasic = () => setCollapsedBasicModules(new Set());
  // const collapseAllBasic = () => {
  //   const allKeys = basicCategories.map(cat => cat.key);
  //   setCollapsedBasicModules(new Set(allKeys));
  // };

  const expandAllGranular = () => setCollapsedGranularModules(new Set());
  const collapseAllGranular = () => {
    const allKeys = Object.keys(granularPermissionStructure);
    setCollapsedGranularModules(new Set(allKeys));
  };

  // Open edit role dialog
  const openEditRoleDialog = useCallback(
    (role?: Role) => {
      // Reset collapsed state and tab
      // setCollapsedBasicModules(new Set(basicCategories.map(cat => cat.key)));
      setCollapsedGranularModules(
        new Set(Object.keys(granularPermissionStructure)),
      );
      setEditDialogTab("info");

      if (role) {
        // EDIT MODE
        console.log("🔍 Opening edit dialog for role:", role.code);
        setEditingRole(role);
        setIsCreatingRole(false);
        setEditRoleForm({
          code: role.code,
          name: role.name,
          description: role.description,
          role_group_id: role.role_group_id || "",
        });

        // Prepare permissions (clone existing)
        const perms: Record<string, Record<string, boolean>> = JSON.parse(
          JSON.stringify(role.permissions || {}),
        );

        // Initialize basic structures if missing
        // CRITICAL FIX: Always ensure category exists in perms, regardless of granular structure
        // This prevents crashes in the Basic tab if a module exists in structure but has no pages
        permissionCategories.forEach((cat) => {
          if (!perms[cat.key] || typeof perms[cat.key] !== "object") {
            perms[cat.key] = {};
          }
        });

        setEditRolePermissions(perms);
      } else {
        // CREATE MODE
        console.log("✨ Opening create role dialog");
        setEditingRole(null);
        setIsCreatingRole(true);
        setEditRoleForm({
          code: "",
          name: "",
          description: "",
          role_group_id: "",
        });
        // Initialize basic structures for new role to prevent crashes
        const initialPerms: Record<string, Record<string, boolean>> = {};
        permissionCategories.forEach((cat) => {
          initialPerms[cat.key] = {};
        });
        setEditRolePermissions(initialPerms);
      }

      setEditRoleDialog(true);
    },
    [granularPermissionStructure, permissionCategories],
  );

  // Check if role code exists
  const checkRoleCodeExists = (code: string) => {
    return roles.some((r) => r.code === code);
  };

  // Save edited/new role
  const saveEditedRole = async () => {
    // Validation
    if (!editRoleForm.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên Role",
        variant: "destructive",
      });
      return;
    }

    if (isCreatingRole) {
      if (!editRoleForm.code.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập mã Role (Code)",
          variant: "destructive",
        });
        return;
      }
      if (checkRoleCodeExists(editRoleForm.code)) {
        toast({
          title: "Lỗi",
          description: "Mã Role đã tồn tại, vui lòng chọn mã khác",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      const targetRoleCode = isCreatingRole
        ? editRoleForm.code
        : editingRole?.code;
      if (!targetRoleCode) return;

      console.log("💾 Saving role:", targetRoleCode);

      if (isCreatingRole) {
        // INSERT new role
        const { error: insertError } = await supabase.from("roles").insert({
          code: editRoleForm.code,
          name: editRoleForm.name,
          description: editRoleForm.description,
          role_group_id: editRoleForm.role_group_id || null,
          color: "#6366f1", // Default indigo
        });

        if (insertError) throw insertError;
        toast({
          title: "Thành công",
          description: `Đã tạo role mới: ${targetRoleCode}`,
        });
      } else {
        // UPDATE existing role
        const { error: updateError } = await supabase
          .from("roles")
          .update({
            name: editRoleForm.name,
            description: editRoleForm.description,
            role_group_id: editRoleForm.role_group_id || null,
          })
          .eq("code", targetRoleCode);

        if (updateError) throw updateError;
        toast({
          title: "Thành công",
          description: "Đã cập nhật thông tin role",
        });
      }

      // Save permissions (for both Create and Update)
      const { error: rpcError } = await supabase.rpc(
        "update_role_permissions",
        {
          p_role_code: targetRoleCode,
          p_permissions: editRolePermissions,
        },
      );

      if (rpcError) {
        console.error("❌ Failed to update permissions:", rpcError);
        // If creating, we might warn that role was created but perms failed
        if (isCreatingRole) {
          toast({
            title: "Cảnh báo",
            description: "Đã tạo Role nhưng lỗi cập nhật phân quyền",
            variant: "destructive",
          });
        }
        throw rpcError;
      }

      setEditRoleDialog(false);
      setEditingRole(null);
      setIsCreatingRole(false);
      fetchData();
    } catch (error) {
      console.error("❌ Error saving role:", error);
      toast({
        title: "Lỗi",
        description: isCreatingRole
          ? "Không thể tạo role mới"
          : "Không thể cập nhật role",
        variant: "destructive",
      });
    }
  };

  // Toggle permission for a category - IMPROVED WITH GRANULAR CASCADING
  const togglePermission = (category: string, action: string) => {
    setEditRolePermissions((prev) => {
      const newPerms = JSON.parse(JSON.stringify(prev));
      const newValue = !prev[category]?.[action];

      // 1. Set the basic permission
      if (!newPerms[category]) newPerms[category] = {};
      newPerms[category][action] = newValue;

      // 2. Cascade to granular structure if it exists
      const moduleConfig = granularPermissionStructure[
        category
      ] as GranularModuleConfig;
      if (moduleConfig) {
        console.log(
          `🔗 Cascading basic action "${action}" to granular module "${category}" = ${newValue}`,
        );

        // Help map standard basic actions to granular actions if needed
        // e.g. 'add' in UI might map to 'create' in some granular schemas
        const targetActions = [action];
        if (action === "add") targetActions.push("create");

        Object.entries(moduleConfig.pages || {}).forEach(
          ([pageKey, pageConfig]) => {
            if (!pageConfig) return;

            // Page level actions
            pageConfig.actions?.forEach((a) => {
              if (targetActions.includes(a)) {
                if (!newPerms[category][pageKey])
                  newPerms[category][pageKey] = {};
                newPerms[category][pageKey][a] = newValue;
              }
            });

            // Tab level actions
            Object.entries(pageConfig.tabs || {}).forEach(
              ([tabKey, tabConfig]) => {
                tabConfig.actions?.forEach((a) => {
                  if (targetActions.includes(a)) {
                    if (!newPerms[category][pageKey])
                      newPerms[category][pageKey] = {};
                    if (!newPerms[category][pageKey][tabKey])
                      newPerms[category][pageKey][tabKey] = {};
                    newPerms[category][pageKey][tabKey][a] = newValue;
                  }
                });
              },
            );
          },
        );
      }

      return newPerms;
    });
  };

  // Toggle all permissions for a category (Basic table) - IMPROVED WITH CASCADING
  const toggleAllForCategory = (category: string, value: boolean) => {
    setEditRolePermissions((prev) => {
      const newPerms = JSON.parse(JSON.stringify(prev));

      // 1. Set standard 4 actions
      newPerms[category] = {
        ...(newPerms[category] || {}),
        view: value,
        add: value,
        edit: value,
        delete: value,
      };

      // 2. Cascade to granular structure if it exists
      const moduleConfig = granularPermissionStructure[
        category
      ] as GranularModuleConfig;
      if (moduleConfig) {
        console.log(
          `🔗 Cascading "All" toggle to granular module "${category}" = ${value}`,
        );

        Object.entries(moduleConfig.pages || {}).forEach(
          ([pageKey, pageConfig]) => {
            if (!pageConfig) return;

            // Page level actions
            pageConfig.actions?.forEach((a) => {
              if (["view", "add", "edit", "delete", "create"].includes(a)) {
                if (!newPerms[category][pageKey])
                  newPerms[category][pageKey] = {};
                newPerms[category][pageKey][a] = value;
              }
            });

            // Tab level actions
            Object.entries(pageConfig.tabs || {}).forEach(
              ([tabKey, tabConfig]) => {
                tabConfig.actions?.forEach((a) => {
                  if (["view", "add", "edit", "delete", "create"].includes(a)) {
                    if (!newPerms[category][pageKey])
                      newPerms[category][pageKey] = {};
                    if (!newPerms[category][pageKey][tabKey])
                      newPerms[category][pageKey][tabKey] = {};
                    newPerms[category][pageKey][tabKey][a] = value;
                  }
                });
              },
            );
          },
        );
      }

      return newPerms;
    });
  };

  // Helper function to get nested permission value
  const getNestedPermission = (path: string): boolean => {
    if (!path) return false;
    const parts = path.split(".");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let current: any = editRolePermissions;
    for (const part of parts) {
      if (current === undefined || current === null) return false;
      current = current[part];
    }
    return typeof current === "boolean" ? current : false;
  };

  // Helper function to set nested permission value
  const setNestedPermission = useCallback((path: string, value: boolean) => {
    if (!path) return;
    const parts = path.split(".");
    setEditRolePermissions((prev) => {
      // CRITICAL FIX: Deep clone to avoid mutation issues
      const newPerms = JSON.parse(JSON.stringify(prev));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let current: any = newPerms;

      // Navigate to the parent of the target property
      for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]] || typeof current[parts[i]] !== "object") {
          current[parts[i]] = {};
        }
        current = current[parts[i]];
      }

      // Set the final property
      current[parts[parts.length - 1]] = value;

      console.log(`✅ Set ${path} = ${value}`);
      return newPerms;
    });
  }, []);

  // Toggle all permissions for a module (cascade to all pages, tabs, actions)
  const toggleModulePermissions = (moduleKey: string, value: boolean) => {
    const moduleConfig = granularPermissionStructure[
      moduleKey
    ] as GranularModuleConfig;
    if (!moduleConfig) {
      // Fallback for basic modules (no granular structure)
      toggleAllForCategory(moduleKey, value);
      return;
    }

    // Collect all permission paths in this module
    const allPaths: string[] = [];

    Object.entries(moduleConfig.pages || {}).forEach(
      ([pageKey, pageConfig]: [string, GranularPageConfig]) => {
        if (!pageConfig) return;
        // Page-level actions
        if (pageConfig.actions) {
          pageConfig.actions.forEach((action: string) => {
            allPaths.push(`${moduleKey}.${pageKey}.${action}`);
          });
        }

        // Tab-level actions
        if (pageConfig.tabs) {
          Object.entries(pageConfig.tabs || {}).forEach(
            ([tabKey, tabConfig]: [string, GranularTabConfig]) => {
              if (tabConfig.actions) {
                tabConfig.actions.forEach((action: string) => {
                  allPaths.push(`${moduleKey}.${pageKey}.${tabKey}.${action}`);
                });
              }
            },
          );
        }
      },
    );

    console.log(
      `🔄 Toggling module ${moduleKey} to ${value}. Found ${allPaths.length} permission paths`,
    );

    // CRITICAL FIX: Preserve all other module permissions when toggling
    setEditRolePermissions((prev) => {
      // Deep clone to avoid mutation
      const newPerms = JSON.parse(JSON.stringify(prev));

      if (value) {
        // Enable all permissions - create nested structure
        allPaths.forEach((path) => {
          const parts = path.split(".");
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let current: any = newPerms;

          for (let i = 0; i < parts.length; i++) {
            if (i === parts.length - 1) {
              // Last element is the action
              current[parts[i]] = true;
            } else {
              // Intermediate levels
              if (!current[parts[i]] || typeof current[parts[i]] !== "object") {
                current[parts[i]] = {};
              }
              current = current[parts[i]];
            }
          }
        });
      } else {
        // Disable module - remove the module key entirely
        delete newPerms[moduleKey];
      }

      return newPerms;
    });
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-open role edit dialog from URL params (e.g., ?role=admin)
  useEffect(() => {
    if (roles.length === 0) return; // Wait for roles to load

    const params = new URLSearchParams(window.location.search);
    const roleCode = params.get("role");

    if (roleCode) {
      const role = roles.find((r) => r.code === roleCode);
      if (role) {
        // Auto-open the edit dialog for this role
        openEditRoleDialog(role);

        // Clean up URL param after opening
        const url = new URL(window.location.href);
        url.searchParams.delete("role");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [roles, openEditRoleDialog]); // Run when roles are loaded

  // Get role icon based on group
  const getRoleIcon = (groupName: string) => {
    switch (groupName) {
      case "Quản trị hệ thống":
        return Crown;
      case "Nhân sự":
        return Users;
      case "Ứng viên":
        return UserCheck;
      default:
        return Eye;
    }
  };

  // Group users by email for display
  const groupedUsers = userRoles.reduce(
    (
      acc: Record<
        string,
        {
          user_id: string;
          user_email: string;
          user_name: string;
          roles: UserRole[];
        }
      >,
      userRole,
    ) => {
      if (!acc[userRole.user_email]) {
        acc[userRole.user_email] = {
          user_id: userRole.user_id,
          user_email: userRole.user_email,
          user_name: userRole.user_name || userRole.user_email,
          roles: [],
        };
      }
      acc[userRole.user_email].roles.push(userRole);
      return acc;
    },
    {},
  );

  return (
    <div className="container mx-auto py-4 space-y-6">
      <Tabs defaultValue="users" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <TabsList className="grid grid-cols-4 w-full sm:max-w-xl">
            <TabsTrigger value="users">
              <Users className="w-4 h-4 mr-2" />
              Người dùng
            </TabsTrigger>
            <TabsTrigger value="roles">
              <Shield className="w-4 h-4 mr-2" />
              Roles & Quyền
            </TabsTrigger>
            <TabsTrigger value="groups">
              <Tag className="w-4 h-4 mr-2" />
              Nhóm quyền
            </TabsTrigger>
            <TabsTrigger value="templates">
              <Copy className="w-4 h-4 mr-2" />
              Templates
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={fetchData}
              variant="outline"
              disabled={loading}
              className="h-9 text-xs font-semibold cursor-pointer"
            >
              {loading ? "Đang tải..." : "Làm mới"}
            </Button>
            <Dialog
              open={copyTemplateDialog}
              onOpenChange={setCopyTemplateDialog}
            >
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="h-9 text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 mr-2" />
                  Copy Template
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Copy Roles Between Users</DialogTitle>
                  <DialogDescription>
                    Copy tất cả quyền từ một người dùng sang người dùng khác
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Từ người dùng (nguồn)</Label>
                    <Select value={sourceUser} onValueChange={setSourceUser}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn người dùng nguồn" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(groupedUsers).map((userGroup) => (
                          <SelectItem
                            key={userGroup.user_id}
                            value={userGroup.user_id}
                          >
                            <div className="flex items-center gap-2">
                              <span>{userGroup.user_name}</span>
                              <Badge variant="outline" className="text-xs">
                                {userGroup.roles.length} roles
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Đến người dùng (đích)</Label>
                    <Select value={targetUser} onValueChange={setTargetUser}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn người dùng đích" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name || user.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {sourceUser && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <Label className="text-sm font-medium">
                        Quyền sẽ được copy:
                      </Label>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {userRoles
                          .filter((ur) => ur.user_id === sourceUser)
                          .map((role) => (
                            <Badge
                              key={`${role.user_id}-${role.role_code}`}
                              variant="outline"
                              className="text-xs"
                            >
                              {role.role_name}
                              {role.is_primary && " (Chính)"}
                            </Badge>
                          ))}
                      </div>
                    </div>
                  )}
                  <Button
                    onClick={() => {
                      if (sourceUser && targetUser) {
                        copyUserRoles(sourceUser, targetUser);
                        setCopyTemplateDialog(false);
                        setSourceUser("");
                        setTargetUser("");
                      }
                    }}
                    disabled={
                      !sourceUser || !targetUser || sourceUser === targetUser
                    }
                    className="w-full cursor-pointer font-semibold"
                  >
                    Copy Roles
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Users Tab */}
        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold text-slate-800">
                Danh sách tài khoản ({users.length})
              </CardTitle>
              <div className="flex items-center gap-2">
                <Popover
                  open={openUserFilterCombobox}
                  onOpenChange={setOpenUserFilterCombobox}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openUserFilterCombobox}
                      className="w-[300px] justify-between"
                    >
                      {userFilter === "all"
                        ? "Tất cả người dùng"
                        : users.find((user) => user.id === userFilter)
                            ?.full_name ||
                          users.find((user) => user.id === userFilter)?.email ||
                          "Chọn người dùng..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0">
                    <Command>
                      <CommandInput placeholder="Tìm người dùng..." />
                      <CommandList>
                        <CommandEmpty>Không tìm thấy người dùng.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="all"
                            onSelect={() => {
                              setUserFilter("all");
                              setOpenUserFilterCombobox(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                userFilter === "all"
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            Tất cả người dùng
                          </CommandItem>
                          {users.map((user) => (
                            <CommandItem
                              key={user.id}
                              value={user.full_name || user.email}
                              onSelect={() => {
                                setUserFilter(user.id);
                                setOpenUserFilterCombobox(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  userFilter === user.id
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              <div className="flex flex-col">
                                <span>{user.full_name || "Chưa đặt tên"}</span>
                                <span className="text-xs text-muted-foreground">
                                  {user.email}
                                </span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>
                      {userFilter === "all"
                        ? "Không có người dùng nào"
                        : "Không tìm thấy người dùng phù hợp"}
                    </p>
                    {userFilter !== "all" && (
                      <Button
                        variant="link"
                        onClick={() => setUserFilter("all")}
                        className="mt-2"
                      >
                        Xóa bộ lọc
                      </Button>
                    )}
                  </div>
                ) : (
                  filteredUsers.map((user) => {
                    const userRolesList = userRoles.filter(
                      (ur) => ur.user_id === user.id,
                    );
                    return (
                      <div key={user.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <div className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                              {user.full_name || user.email}
                            </div>
                            <p className="text-sm text-gray-600">
                              {user.email}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedUser(user.id);
                                  setCopyTemplateDialog(true);
                                }}
                              >
                                <Copy className="w-4 h-4 mr-2" />
                                Áp dụng Template
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedUser(user.id);
                                  setNewRoleDialog(true);
                                }}
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Thêm quyền
                              </DropdownMenuItem>
                              {userRolesList.length > 0 && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSourceUser(user.id);
                                    setCopyTemplateDialog(true);
                                  }}
                                >
                                  <Users className="w-4 h-4 mr-2" />
                                  Copy roles từ user này
                                </DropdownMenuItem>
                              )}
                              <ChangePasswordDialog
                                userId={user.id}
                                userEmail={user.email}
                                userName={user.full_name || user.email}
                                onPasswordChanged={fetchData}
                                trigger={
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                  >
                                    <Lock className="w-4 h-4 mr-2" />
                                    Đổi mật khẩu
                                  </DropdownMenuItem>
                                }
                              />
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {userRolesList.map((role: UserRole) => {
                            const Icon = getRoleIcon(role.role_group_name);
                            return (
                              <div
                                key={`${role.user_id}-${role.role_code}`}
                                className="flex items-center gap-1"
                              >
                                <Badge
                                  variant={
                                    role.is_primary ? "default" : "secondary"
                                  }
                                  className="flex items-center gap-1"
                                >
                                  <Icon className="w-3 h-3" />
                                  {role.role_name}
                                  {role.is_primary && (
                                    <span className="text-xs">(Chính)</span>
                                  )}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={() =>
                                    removeUserRole(user.id, role.role_code)
                                  }
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            );
                          })}
                          {userRolesList.length === 0 &&
                            (user.role_code ? (
                              <Badge
                                variant="outline"
                                className="text-blue-600 border-blue-300 bg-blue-50"
                              >
                                <Shield className="w-3 h-3 mr-1" />
                                {user.role_code === "super_admin"
                                  ? "👑 Super Admin"
                                  : user.role_code === "hr_admin"
                                    ? "🛡️ HR Admin"
                                    : user.role_code === "hr_staff"
                                      ? "👥 HR Staff"
                                      : user.role_code === "vote_admin"
                                        ? "🗳️ Vote Admin"
                                        : user.role_code}
                                <span className="ml-1 text-xs opacity-70">
                                  (Mặc định - Không có quyền)
                                </span>
                              </Badge>
                            ) : (
                              <span className="text-sm text-gray-500 italic">
                                Chưa có quyền - click menu để thêm
                              </span>
                            ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Danh sách Roles & Quyền</CardTitle>
              <Button
                onClick={() => openEditRoleDialog()}
                size="sm"
                className="bg-primary text-primary-foreground"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tạo Role Mới
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Nhóm</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>Quyền</TableHead>
                      <TableHead>Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roles.map((role) => {
                      const group = roleGroups.find(
                        (g) => g.id === role.role_group_id,
                      );
                      return (
                        <TableRow key={role.code}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                style={{ backgroundColor: role.color }}
                                className="text-white"
                              >
                                {role.name}
                              </Badge>
                              <code className="text-xs bg-gray-100 px-1 rounded">
                                {role.code}
                              </code>
                            </div>
                          </TableCell>
                          <TableCell>
                            {group && (
                              <Badge
                                variant="outline"
                                style={{ borderColor: group.color }}
                              >
                                {group.name}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {role.description}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(role.permissions || {})
                                .slice(0, 3)
                                .map(([key, value]) => {
                                  // If value is an object (granular perms), show its key count
                                  const displayValue =
                                    typeof value === "object" && value !== null
                                      ? `${Object.keys(value).length} quyền chi tiết`
                                      : String(value);
                                  return (
                                    <Badge
                                      key={key}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {key}: {displayValue}
                                    </Badge>
                                  );
                                })}
                              {Object.keys(role.permissions || {}).length >
                                3 && (
                                <span className="text-xs text-gray-500">
                                  +
                                  {Object.keys(role.permissions || {}).length -
                                    3}{" "}
                                  more
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditRoleDialog(role)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Groups Tab */}
        <TabsContent value="groups">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Nhóm quyền ({roleGroups.length} nhóm)</CardTitle>
              <Button onClick={() => openGroupDialog()} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Tạo nhóm mới
              </Button>
            </CardHeader>
            <CardContent>
              {roleGroups.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Tag className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Chưa có nhóm quyền nào</p>
                  <Button onClick={() => openGroupDialog()} className="mt-4">
                    <Plus className="w-4 h-4 mr-2" />
                    Tạo nhóm đầu tiên
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roleGroups.map((group) => (
                    <Card
                      key={group.id}
                      className="border-l-4"
                      style={{ borderLeftColor: group.color }}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">
                            {group.name}
                          </CardTitle>
                          <div className="flex items-center gap-1">
                            {group.is_system && (
                              <Badge variant="secondary" className="text-xs">
                                System
                              </Badge>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openGroupDialog(group)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            {!group.is_system && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteGroup(group.id)}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 mb-3">
                          {group.description}
                        </p>

                        {/* Roles in this group */}
                        <div className="mb-3">
                          <Label className="text-xs font-medium text-gray-500">
                            Roles trong nhóm:
                          </Label>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {roles
                              .filter((role) => role.role_group_id === group.id)
                              .map((role) => (
                                <div
                                  key={role.code}
                                  className="flex items-center"
                                >
                                  <Badge
                                    variant="outline"
                                    className="text-xs pr-1"
                                  >
                                    {role.name}
                                    <button
                                      onClick={() =>
                                        removeRoleFromGroup(role.code)
                                      }
                                      className="ml-1 text-red-500 hover:text-red-700"
                                      title="Xóa khỏi nhóm"
                                    >
                                      ×
                                    </button>
                                  </Badge>
                                </div>
                              ))}
                            {roles.filter(
                              (role) => role.role_group_id === group.id,
                            ).length === 0 && (
                              <span className="text-xs text-gray-400 italic">
                                Chưa có role
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Add role to group */}
                        <div>
                          <Label className="text-xs font-medium text-gray-500">
                            Thêm role:
                          </Label>
                          <Select
                            onValueChange={(val) =>
                              addRoleToGroup(val, group.id)
                            }
                          >
                            <SelectTrigger className="h-8 text-xs mt-1">
                              <SelectValue placeholder="Chọn role để thêm..." />
                            </SelectTrigger>
                            <SelectContent>
                              {roles
                                .filter(
                                  (role) => role.role_group_id !== group.id,
                                )
                                .map((role) => (
                                  <SelectItem key={role.code} value={role.code}>
                                    {role.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>
                Role Templates ({roleTemplates.length} template)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {roleTemplates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Copy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Chưa có template nào</p>
                  <p className="text-sm">
                    Templates giúp gán nhanh nhiều quyền cho người dùng
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roleTemplates.map((template) => (
                    <Card key={template.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {template.name}
                          </CardTitle>
                          {template.is_public && (
                            <Badge variant="secondary" className="text-xs">
                              Public
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 mb-3">
                          {template.description}
                        </p>
                        <div className="space-y-2">
                          <div className="text-xs font-medium">
                            Roles trong template:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {template.template_data.map((roleData) => {
                              const role = roles.find(
                                (r) => r.code === roleData.role_code,
                              );
                              return (
                                <Badge
                                  key={roleData.role_code}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {role?.name || roleData.role_code}
                                  {roleData.is_primary && " (Chính)"}
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                        <Button
                          className="w-full mt-3"
                          size="sm"
                          onClick={() =>
                            handleCopyTemplateToUser(template.id, selectedUser)
                          }
                          disabled={!selectedUser}
                        >
                          <Copy className="w-4 h-4 mr-2" />
                          Sử dụng Template
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Multiple Roles Dialog */}
      <Dialog open={newRoleDialog} onOpenChange={setNewRoleDialog}>
        <ScrollableDialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Thêm quyền cho người dùng</DialogTitle>
            <DialogDescription>
              Chọn một hoặc nhiều quyền để thêm cho người dùng
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Selected User Display */}
            {selectedUser && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <Label className="text-sm font-medium">
                  Người dùng được chọn:
                </Label>
                <div className="mt-1">
                  {users.find((u) => u.id === selectedUser)?.full_name ||
                    users.find((u) => u.id === selectedUser)?.email}
                </div>
              </div>
            )}

            {/* Role Selection by Groups */}
            <div>
              <Label className="text-base font-medium">
                Chọn quyền theo nhóm:
              </Label>
              <div className="mt-3 space-y-4">
                {roleGroups.map((group) => {
                  const groupRoles = roles.filter(
                    (r) => r.role_group_id === group.id,
                  );
                  return (
                    <div key={group.id} className="border rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: group.color }}
                        />
                        <Label className="font-medium">{group.name}</Label>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {groupRoles.length} roles
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                            onClick={() => {
                              const groupRoleCodes = groupRoles.map(
                                (r) => r.code,
                              );
                              const allSelected = groupRoleCodes.every((code) =>
                                selectedRoles.includes(code),
                              );

                              if (allSelected) {
                                // Deselect all
                                setSelectedRoles((prev) =>
                                  prev.filter(
                                    (code) => !groupRoleCodes.includes(code),
                                  ),
                                );
                              } else {
                                // Select all (union)
                                setSelectedRoles((prev) =>
                                  Array.from(
                                    new Set([...prev, ...groupRoleCodes]),
                                  ),
                                );
                              }
                            }}
                          >
                            {groupRoles.every((r) =>
                              selectedRoles.includes(r.code),
                            )
                              ? "Bỏ chọn"
                              : "Chọn hết"}
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {groupRoles.map((role) => (
                          <div
                            key={role.code}
                            className="flex items-center space-x-2"
                          >
                            <input
                              type="checkbox"
                              id={role.code}
                              checked={selectedRoles.includes(role.code)}
                              onChange={(e) =>
                                handleRoleSelection(role.code, e.target.checked)
                              }
                              className="rounded"
                            />
                            <Label
                              htmlFor={role.code}
                              className="text-sm cursor-pointer"
                            >
                              {role.name}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Roles Display */}
            {selectedRoles.length > 0 && (
              <div className="p-3 bg-green-50 rounded-lg">
                <Label className="text-sm font-medium">
                  Quyền được chọn ({selectedRoles.length}):
                </Label>
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedRoles.map((roleCode) => {
                    const role = roles.find((r) => r.code === roleCode);
                    return (
                      <Badge
                        key={roleCode}
                        variant="outline"
                        className="text-xs"
                      >
                        {role?.name || roleCode}
                        <button
                          onClick={() => handleRemoveSelectedRole(roleCode)}
                          className="ml-1 text-red-500 hover:text-red-700"
                        >
                          ×
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Group and Primary Role Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Nhóm quyền (tùy chọn)</Label>
                <Select
                  value={selectedGroup || "none"}
                  onValueChange={setSelectedGroup}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn nhóm" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không chọn nhóm</SelectItem>
                    {roleGroups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2 pt-6">
                <Switch
                  id="primary"
                  checked={setPrimaryRole}
                  onCheckedChange={setSetPrimaryRole}
                />
                <Label htmlFor="primary">
                  Đặt role đầu tiên làm quyền chính
                </Label>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setNewRoleDialog(false);
                  setSelectedRoles([]);
                  setSelectedGroup("");
                  setSetPrimaryRole(false);
                }}
                className="flex-1"
              >
                Hủy
              </Button>
              <Button
                onClick={addMultipleRoles}
                disabled={selectedRoles.length === 0}
                className="flex-1"
              >
                Thêm {selectedRoles.length} quyền
              </Button>
            </div>
          </div>
        </ScrollableDialogContent>
      </Dialog>

      {/* Edit Role Dialog - IMPROVED WITH TABS */}
      <Dialog open={editRoleDialog} onOpenChange={setEditRoleDialog}>
        <DialogContent className="max-w-7xl h-[90vh] flex flex-col p-0 overflow-hidden gap-0">
          {/* Sticky Header Section */}
          <Tabs
            value={editDialogTab}
            onValueChange={setEditDialogTab}
            className="flex flex-col w-full h-full overflow-hidden"
          >
            <div className="flex-none border-b bg-white z-20">
              <DialogHeader className="p-6 pb-2">
                <DialogTitle className="flex items-center gap-2 text-xl">
                  {isCreatingRole ? (
                    <Plus className="w-6 h-6 text-green-600" />
                  ) : (
                    <Shield className="w-6 h-6 text-blue-600" />
                  )}
                  {isCreatingRole
                    ? "Tạo Role Mới"
                    : `Chỉnh sửa Role: ${editingRole?.code}`}
                </DialogTitle>
                <DialogDescription>
                  {isCreatingRole
                    ? "Tạo role mới và thiết lập phân quyền"
                    : "Cập nhật thông tin và phân quyền cho role này"}
                </DialogDescription>
              </DialogHeader>

              {/* TABS NAVIGATION - Sticky below header */}
              <div className="px-6 pb-2">
                <TabsList className="grid w-full grid-cols-3 h-10">
                  <TabsTrigger
                    value="info"
                    onClick={() => setEditDialogTab("info")}
                    data-state={
                      editDialogTab === "info" ? "active" : "inactive"
                    }
                    className="flex items-center gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700"
                  >
                    <Info className="w-4 h-4" />
                    Thông tin chung
                  </TabsTrigger>
                  <TabsTrigger
                    value="basic"
                    onClick={() => setEditDialogTab("basic")}
                    data-state={
                      editDialogTab === "basic" ? "active" : "inactive"
                    }
                    className="flex items-center gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700"
                  >
                    <Shield className="w-4 h-4" />
                    Phân quyền cơ bản ({basicCategories.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="granular"
                    onClick={() => setEditDialogTab("granular")}
                    data-state={
                      editDialogTab === "granular" ? "active" : "inactive"
                    }
                    className="flex items-center gap-2 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700"
                  >
                    <Grid3x3 className="w-4 h-4" />
                    Phân quyền chi tiết (
                    {Object.keys(granularPermissionStructure).length})
                  </TabsTrigger>
                </TabsList>
              </div>
            </div>

            {/* MAIN SCROLLABLE CONTENT AREA */}
            <div className="flex-1 overflow-y-auto bg-gray-50/50 p-6">
              {/* TAB CONTENT: Info */}
              <TabsContent value="info" className="mt-0 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>
                      Mã Role (Code) <span className="text-red-500">*</span>
                    </Label>
                    <input
                      type="text"
                      className={`w-full mt-1 px-3 py-2 border rounded-md ${!isCreatingRole ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""}`}
                      value={editRoleForm.code}
                      onChange={(e) => {
                        // Only allow creating snake_case codes
                        if (isCreatingRole) {
                          const val = e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9_]/g, "_");
                          setEditRoleForm({ ...editRoleForm, code: val });
                        }
                      }}
                      placeholder="e.g. printing_staff"
                      disabled={!isCreatingRole}
                    />
                    {isCreatingRole && (
                      <p className="text-xs text-gray-500 mt-1">
                        Mã role là duy nhất, dùng ký tự thường và gạch dưới.
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>
                      Tên hiển thị <span className="text-red-500">*</span>
                    </Label>
                    <input
                      type="text"
                      className="w-full mt-1 px-3 py-2 border rounded-md"
                      value={editRoleForm.name}
                      onChange={(e) =>
                        setEditRoleForm({
                          ...editRoleForm,
                          name: e.target.value,
                        })
                      }
                      placeholder="e.g. Nhân viên In ấn"
                    />
                  </div>
                  <div>
                    <Label>Nhóm quyền</Label>
                    <Select
                      value={editRoleForm.role_group_id || "none"}
                      onValueChange={(val) =>
                        setEditRoleForm({
                          ...editRoleForm,
                          role_group_id: val === "none" ? "" : val,
                        })
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Chọn nhóm" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Không có nhóm</SelectItem>
                        {roleGroups.map((group) => (
                          <SelectItem key={group.id} value={group.id}>
                            {group.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Mô tả</Label>
                  <textarea
                    className="w-full mt-1 px-3 py-2 border rounded-md"
                    rows={2}
                    value={editRoleForm.description}
                    onChange={(e) =>
                      setEditRoleForm({
                        ...editRoleForm,
                        description: e.target.value,
                      })
                    }
                  />
                </div>
              </TabsContent>

              {/* TAB CONTENT: Basic Permissions */}
              <TabsContent value="basic" className="mt-0 space-y-4 p-1 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <Label className="text-base font-semibold">
                      Phân quyền cơ bản
                    </Label>
                    <p className="text-sm text-gray-500 mt-1">
                      {basicCategories.length} modules với 4 actions: View, Add,
                      Edit, Delete
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Select ALL basic permissions - MERGE MODE WITH CASCADING
                        setEditRolePermissions((prev) => {
                          const newPerms = JSON.parse(JSON.stringify(prev));
                          basicCategories.forEach((cat) => {
                            const catKey = cat.key;
                            // 1. Basic actions
                            newPerms[catKey] = {
                              ...(newPerms[catKey] || {}),
                              view: true,
                              add: true,
                              edit: true,
                              delete: true,
                            };

                            // 2. Cascade
                            const moduleConfig = granularPermissionStructure[
                              catKey
                            ] as GranularModuleConfig;
                            if (moduleConfig) {
                              Object.entries(moduleConfig.pages || {}).forEach(
                                ([pKey, pConfig]) => {
                                  if (!pConfig) return;
                                  pConfig.actions?.forEach((a) => {
                                    if (
                                      [
                                        "view",
                                        "add",
                                        "edit",
                                        "delete",
                                        "create",
                                      ].includes(a)
                                    ) {
                                      if (!newPerms[catKey][pKey])
                                        newPerms[catKey][pKey] = {};
                                      newPerms[catKey][pKey][a] = true;
                                    }
                                  });
                                  Object.entries(pConfig.tabs || {}).forEach(
                                    ([tKey, tConfig]) => {
                                      tConfig.actions?.forEach((a) => {
                                        if (
                                          [
                                            "view",
                                            "add",
                                            "edit",
                                            "delete",
                                            "create",
                                          ].includes(a)
                                        ) {
                                          if (!newPerms[catKey][pKey])
                                            newPerms[catKey][pKey] = {};
                                          if (!newPerms[catKey][pKey][tKey])
                                            newPerms[catKey][pKey][tKey] = {};
                                          newPerms[catKey][pKey][tKey][a] =
                                            true;
                                        }
                                      });
                                    },
                                  );
                                },
                              );
                            }
                          });
                          return newPerms;
                        });
                      }}
                    >
                      <div className="flex items-center">
                        <div className="relative flex items-center justify-center w-4 h-4 mr-1 border rounded bg-primary text-primary-foreground">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-3 h-3"
                          >
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        </div>
                        Chọn tất cả
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Deselect ALL basic permissions - MERGE MODE (set to false) WITH CASCADING
                        setEditRolePermissions((prev) => {
                          const newPerms = JSON.parse(JSON.stringify(prev));
                          basicCategories.forEach((cat) => {
                            const catKey = cat.key;
                            // 1. Basic actions
                            newPerms[catKey] = {
                              ...(newPerms[catKey] || {}),
                              view: false,
                              add: false,
                              edit: false,
                              delete: false,
                            };

                            // 2. Cascade
                            const moduleConfig = granularPermissionStructure[
                              catKey
                            ] as GranularModuleConfig;
                            if (moduleConfig) {
                              Object.entries(moduleConfig.pages || {}).forEach(
                                ([pKey, pConfig]) => {
                                  if (!pConfig) return;
                                  pConfig.actions?.forEach((a) => {
                                    if (
                                      [
                                        "view",
                                        "add",
                                        "edit",
                                        "delete",
                                        "create",
                                      ].includes(a)
                                    ) {
                                      if (!newPerms[catKey][pKey])
                                        newPerms[catKey][pKey] = {};
                                      newPerms[catKey][pKey][a] = false;
                                    }
                                  });
                                  Object.entries(pConfig.tabs || {}).forEach(
                                    ([tKey, tConfig]) => {
                                      tConfig.actions?.forEach((a) => {
                                        if (
                                          [
                                            "view",
                                            "add",
                                            "edit",
                                            "delete",
                                            "create",
                                          ].includes(a)
                                        ) {
                                          if (!newPerms[catKey][pKey])
                                            newPerms[catKey][pKey] = {};
                                          if (!newPerms[catKey][pKey][tKey])
                                            newPerms[catKey][pKey][tKey] = {};
                                          newPerms[catKey][pKey][tKey][a] =
                                            false;
                                        }
                                      });
                                    },
                                  );
                                },
                              );
                            }
                          });
                          return newPerms;
                        });
                      }}
                    >
                      <div className="flex items-center">
                        <div className="w-4 h-4 mr-1 border rounded border-primary"></div>
                        Bỏ tất cả
                      </div>
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-100 sticky top-0 z-10 shadow-sm">
                        <TableHead className="w-40 bg-gray-100">
                          Chức năng
                        </TableHead>
                        {permissionActions.map((action) => (
                          <TableHead
                            key={action.key}
                            className="text-center w-20 bg-gray-100"
                          >
                            <div className="flex flex-col items-center gap-1">
                              <span>{action.label}</span>
                              <input
                                type="checkbox"
                                className="w-4 h-4 rounded cursor-pointer"
                                checked={
                                  basicCategories.length > 0 &&
                                  basicCategories.every((cat) => {
                                    const isBasicChecked =
                                      editRolePermissions[cat.key]?.[
                                        action.key
                                      ] === true;
                                    if (isBasicChecked) return true;

                                    const moduleConfig =
                                      granularPermissionStructure[
                                        cat.key
                                      ] as GranularModuleConfig;
                                    if (!moduleConfig) return false;

                                    const targetActions = [action.key];
                                    if (action.key === "add")
                                      targetActions.push("create");

                                    let isGranularChecked = false;
                                    Object.entries(
                                      moduleConfig.pages || {},
                                    ).forEach(([pageKey, pageConfig]) => {
                                      if (isGranularChecked) return;
                                      pageConfig.actions?.forEach((a) => {
                                        if (
                                          targetActions.includes(a) &&
                                          editRolePermissions[cat.key]?.[
                                            pageKey
                                          ]?.[a]
                                        )
                                          isGranularChecked = true;
                                      });
                                      Object.entries(
                                        pageConfig.tabs || {},
                                      ).forEach(([tabKey, tabConfig]) => {
                                        if (isGranularChecked) return;
                                        tabConfig.actions?.forEach((a) => {
                                          if (
                                            targetActions.includes(a) &&
                                            editRolePermissions[cat.key]?.[
                                              pageKey
                                            ]?.[tabKey]?.[a]
                                          )
                                            isGranularChecked = true;
                                        });
                                      });
                                    });
                                    return isGranularChecked;
                                  })
                                }
                                onChange={(e) => {
                                  const isChecked = e.target.checked;
                                  setEditRolePermissions((prev) => {
                                    const newPerms = JSON.parse(
                                      JSON.stringify(prev),
                                    );
                                    basicCategories.forEach((cat) => {
                                      const catKey = cat.key;
                                      if (!newPerms[catKey])
                                        newPerms[catKey] = {};
                                      newPerms[catKey][action.key] = isChecked;

                                      const moduleConfig =
                                        granularPermissionStructure[
                                          catKey
                                        ] as GranularModuleConfig;
                                      if (moduleConfig) {
                                        const targetActions = [action.key];
                                        if (action.key === "add")
                                          targetActions.push("create");

                                        Object.entries(
                                          moduleConfig.pages || {},
                                        ).forEach(([pKey, pConfig]) => {
                                          if (!pConfig) return;
                                          pConfig.actions?.forEach((a) => {
                                            if (targetActions.includes(a)) {
                                              if (!newPerms[catKey][pKey])
                                                newPerms[catKey][pKey] = {};
                                              newPerms[catKey][pKey][a] =
                                                isChecked;
                                            }
                                          });
                                          Object.entries(
                                            pConfig.tabs || {},
                                          ).forEach(([tKey, tConfig]) => {
                                            tConfig.actions?.forEach((a) => {
                                              if (targetActions.includes(a)) {
                                                if (!newPerms[catKey][pKey])
                                                  newPerms[catKey][pKey] = {};
                                                if (
                                                  !newPerms[catKey][pKey][tKey]
                                                )
                                                  newPerms[catKey][pKey][tKey] =
                                                    {};
                                                newPerms[catKey][pKey][tKey][
                                                  a
                                                ] = isChecked;
                                              }
                                            });
                                          });
                                        });
                                      }
                                    });
                                    return newPerms;
                                  });
                                }}
                              />
                            </div>
                          </TableHead>
                        ))}
                        <TableHead className="text-center w-24">
                          Tất cả
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {basicCategories.map((cat) => (
                        <TableRow key={cat.key}>
                          <TableCell className="font-medium">
                            {cat.label}
                          </TableCell>
                          {permissionActions.map((action) => {
                            // IMPROVED CHECK: Check if the basic action OR any related granular action is enabled
                            const isBasicChecked =
                              editRolePermissions[cat.key]?.[action.key] ===
                              true;

                            // For granular modules, we also check if any child permission is enabled
                            let isGranularChecked = false;
                            const moduleConfig = granularPermissionStructure[
                              cat.key
                            ] as GranularModuleConfig;

                            if (moduleConfig) {
                              const targetActions = [action.key];
                              if (action.key === "add")
                                targetActions.push("create");

                              // Check all pages/tabs
                              Object.entries(moduleConfig.pages || {}).forEach(
                                ([pageKey, pageConfig]) => {
                                  if (isGranularChecked) return;

                                  // Page level
                                  pageConfig.actions?.forEach((a) => {
                                    if (
                                      targetActions.includes(a) &&
                                      editRolePermissions[cat.key]?.[pageKey]?.[
                                        a
                                      ]
                                    ) {
                                      isGranularChecked = true;
                                    }
                                  });

                                  // Tab level
                                  Object.entries(pageConfig.tabs || {}).forEach(
                                    ([tabKey, tabConfig]) => {
                                      if (isGranularChecked) return;
                                      tabConfig.actions?.forEach((a) => {
                                        if (
                                          targetActions.includes(a) &&
                                          editRolePermissions[cat.key]?.[
                                            pageKey
                                          ]?.[tabKey]?.[a]
                                        ) {
                                          isGranularChecked = true;
                                        }
                                      });
                                    },
                                  );
                                },
                              );
                            }

                            const isChecked =
                              isBasicChecked || isGranularChecked;

                            // Check if there are OTHER granular permissions in this category
                            // that are not part of the standard 4 actions
                            const catPerms = editRolePermissions[cat.key] || {};
                            const hasOtherPerms = Object.keys(catPerms).some(
                              (k) =>
                                !["view", "add", "edit", "delete"].includes(
                                  k,
                                ) && catPerms[k] === true,
                            );

                            return (
                              <TableCell
                                key={action.key}
                                className="text-center"
                              >
                                <input
                                  type="checkbox"
                                  className={cn(
                                    "w-4 h-4 rounded",
                                    action.key === "view" &&
                                      !isChecked &&
                                      hasOtherPerms
                                      ? "accent-purple-500 opacity-70"
                                      : "",
                                  )}
                                  checked={isChecked}
                                  onChange={() =>
                                    togglePermission(cat.key, action.key)
                                  }
                                  title={
                                    action.key === "view" &&
                                    !isChecked &&
                                    hasOtherPerms
                                      ? "Có quyền chi tiết khác trong module này"
                                      : ""
                                  }
                                />
                              </TableCell>
                            );
                          })}
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs"
                              onClick={() => {
                                const allChecked = permissionActions.every(
                                  (a) => {
                                    const isBasicChecked =
                                      editRolePermissions[cat.key]?.[a.key] ===
                                      true;
                                    if (isBasicChecked) return true;

                                    const moduleConfig =
                                      granularPermissionStructure[
                                        cat.key
                                      ] as GranularModuleConfig;
                                    if (!moduleConfig) return false;

                                    const targetActions = [a.key];
                                    if (a.key === "add")
                                      targetActions.push("create");

                                    let isGranularChecked = false;
                                    Object.entries(
                                      moduleConfig.pages || {},
                                    ).forEach(([pageKey, pageConfig]) => {
                                      if (isGranularChecked) return;
                                      pageConfig.actions?.forEach((act) => {
                                        if (
                                          targetActions.includes(act) &&
                                          editRolePermissions[cat.key]?.[
                                            pageKey
                                          ]?.[act]
                                        )
                                          isGranularChecked = true;
                                      });
                                      Object.entries(
                                        pageConfig.tabs || {},
                                      ).forEach(([tabKey, tabConfig]) => {
                                        if (isGranularChecked) return;
                                        tabConfig.actions?.forEach((act) => {
                                          if (
                                            targetActions.includes(act) &&
                                            editRolePermissions[cat.key]?.[
                                              pageKey
                                            ]?.[tabKey]?.[act]
                                          )
                                            isGranularChecked = true;
                                        });
                                      });
                                    });
                                    return isGranularChecked;
                                  },
                                );
                                toggleAllForCategory(cat.key, !allChecked);
                              }}
                            >
                              {permissionActions.every((a) => {
                                const isBasicChecked =
                                  editRolePermissions[cat.key]?.[a.key] ===
                                  true;
                                if (isBasicChecked) return true;

                                const moduleConfig =
                                  granularPermissionStructure[
                                    cat.key
                                  ] as GranularModuleConfig;
                                if (!moduleConfig) return false;

                                const targetActions = [a.key];
                                if (a.key === "add")
                                  targetActions.push("create");

                                let isGranularChecked = false;
                                Object.entries(
                                  moduleConfig.pages || {},
                                ).forEach(([pageKey, pageConfig]) => {
                                  if (isGranularChecked) return;
                                  pageConfig.actions?.forEach((act) => {
                                    if (
                                      targetActions.includes(act) &&
                                      editRolePermissions[cat.key]?.[pageKey]?.[
                                        act
                                      ]
                                    )
                                      isGranularChecked = true;
                                  });
                                  Object.entries(pageConfig.tabs || {}).forEach(
                                    ([tabKey, tabConfig]) => {
                                      if (isGranularChecked) return;
                                      tabConfig.actions?.forEach((act) => {
                                        if (
                                          targetActions.includes(act) &&
                                          editRolePermissions[cat.key]?.[
                                            pageKey
                                          ]?.[tabKey]?.[act]
                                        )
                                          isGranularChecked = true;
                                      });
                                    },
                                  );
                                });
                                return isGranularChecked;
                              })
                                ? "Bỏ hết"
                                : "Chọn hết"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* TAB CONTENT: Granular Permissions */}
              <TabsContent value="granular" className="mt-0 space-y-4 p-1 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <Label className="text-lg font-bold">
                      Phân quyền chi tiết theo Pages & Tabs
                    </Label>
                    <p className="text-sm text-gray-500 mt-1">
                      {Object.keys(granularPermissionStructure).length} modules
                      với pages/tabs chi tiết
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={expandAllGranular}
                    >
                      <Maximize2 className="w-4 h-4 mr-1" />
                      Mở tất cả
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={collapseAllGranular}
                    >
                      <Minimize2 className="w-4 h-4 mr-1" />
                      Đóng tất cả
                    </Button>
                  </div>
                </div>

                {/* Loading state */}
                {!isStructureLoaded && (
                  <div className="text-center py-8 text-gray-500">
                    <div className="animate-pulse">
                      Đang tải cấu trúc phân quyền...
                    </div>
                  </div>
                )}

                {/* Granular Permissions for All Modules */}
                {isStructureLoaded &&
                  Object.entries(granularPermissionStructure)
                    .filter(
                      ([_moduleKey, moduleConfig]: [
                        string,
                        GranularModuleConfig,
                      ]) => {
                        // Only show modules that have actual pages with content
                        // CRITICAL FIX: Add safety checks for moduleConfig
                        return (
                          moduleConfig &&
                          typeof moduleConfig === "object" &&
                          moduleConfig.pages &&
                          Object.keys(moduleConfig.pages).length > 0
                        );
                      },
                    )
                    .map(([moduleKey, moduleConfig]) => {
                      // Check if any permission exists for this module
                      // Fix: Calculate full/partial/none checked for module
                      const allPermissionPaths: string[] = [];
                      // Safe iteration
                      Object.entries(moduleConfig.pages || {}).forEach(
                        ([pageKey, pageConfig]: [
                          string,
                          GranularPageConfig,
                        ]) => {
                          if (!pageConfig) return;

                          if (
                            pageConfig.actions &&
                            Array.isArray(pageConfig.actions)
                          ) {
                            pageConfig.actions.forEach((action: string) => {
                              allPermissionPaths.push(
                                `${moduleKey}.${pageKey}.${action}`,
                              );
                            });
                          }
                          if (
                            pageConfig.tabs &&
                            typeof pageConfig.tabs === "object"
                          ) {
                            Object.entries(pageConfig.tabs || {}).forEach(
                              ([tabKey, tabConfig]: [
                                string,
                                GranularTabConfig,
                              ]) => {
                                if (
                                  tabConfig &&
                                  tabConfig.actions &&
                                  Array.isArray(tabConfig.actions)
                                ) {
                                  tabConfig.actions.forEach(
                                    (action: string) => {
                                      allPermissionPaths.push(
                                        `${moduleKey}.${pageKey}.${tabKey}.${action}`,
                                      );
                                    },
                                  );
                                }
                              },
                            );
                          }
                        },
                      );

                      const checkedCount = allPermissionPaths.filter((path) =>
                        getNestedPermission(path),
                      ).length;
                      const hasAnyPermission = checkedCount > 0;
                      const isFullyChecked =
                        checkedCount === allPermissionPaths.length &&
                        allPermissionPaths.length > 0;
                      const isIndeterminate =
                        hasAnyPermission && !isFullyChecked;
                      const isCollapsed =
                        collapsedGranularModules.has(moduleKey);

                      return (
                        <div key={moduleKey} className="space-y-4 mb-6">
                          <div className="flex items-center justify-between gap-2 bg-purple-50 border border-purple-200 rounded-lg p-3">
                            <div
                              className="flex items-center gap-2 cursor-pointer"
                              onClick={() => toggleGranularModule(moduleKey)}
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-5 h-5 text-gray-500" />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-gray-500" />
                              )}
                              <Shield className="w-5 h-5 text-purple-600" />
                              <Label className="text-base font-semibold cursor-pointer">
                                {moduleConfig.label}
                              </Label>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-600">
                                Bật module (chọn tất cả):
                              </span>
                              <IndeterminateCheckbox
                                className="w-5 h-5 rounded cursor-pointer"
                                title={
                                  isFullyChecked
                                    ? "Bỏ chọn tất cả permissions trong module này"
                                    : "Chọn tất cả permissions trong module này"
                                }
                                checked={isFullyChecked}
                                indeterminate={isIndeterminate}
                                onChange={(e) => {
                                  toggleModulePermissions(
                                    moduleKey,
                                    e.target.checked,
                                  );
                                }}
                              />
                            </div>
                          </div>

                          {!isCollapsed && (
                            <div className="border rounded-lg overflow-hidden bg-white">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-gray-100 sticky top-0 z-10 shadow-sm">
                                    <TableHead className="w-48 font-semibold bg-gray-100">
                                      Page / Tab
                                    </TableHead>
                                    <TableHead className="text-center w-20 bg-gray-100">
                                      <div className="flex flex-col items-center gap-1">
                                        <span>Xem</span>
                                        <input
                                          type="checkbox"
                                          className="w-4 h-4 rounded cursor-pointer"
                                          checked={Object.entries(
                                            moduleConfig.pages || {},
                                          ).every(([pageKey, pageConfig]) => {
                                            if (!pageConfig) return true;
                                            const pageActions =
                                              pageConfig.actions?.includes(
                                                "view",
                                              )
                                                ? [
                                                    getNestedPermission(
                                                      `${moduleKey}.${pageKey}.view`,
                                                    ),
                                                  ]
                                                : [];
                                            const tabActions = Object.entries(
                                              pageConfig.tabs || {},
                                            ).map(([tabKey, tabConfig]) =>
                                              tabConfig.actions?.includes(
                                                "view",
                                              )
                                                ? getNestedPermission(
                                                    `${moduleKey}.${pageKey}.${tabKey}.view`,
                                                  )
                                                : true,
                                            );
                                            return [
                                              ...pageActions,
                                              ...tabActions,
                                            ].every(Boolean);
                                          })}
                                          onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            const allPaths: string[] = [];
                                            Object.entries(
                                              moduleConfig.pages || {},
                                            ).forEach(
                                              ([pageKey, pageConfig]: [
                                                string,
                                                GranularPageConfig,
                                              ]) => {
                                                if (!pageConfig) return;
                                                if (
                                                  pageConfig.actions?.includes(
                                                    "view",
                                                  )
                                                ) {
                                                  allPaths.push(
                                                    `${moduleKey}.${pageKey}.view`,
                                                  );
                                                }
                                                if (pageConfig.tabs) {
                                                  Object.entries(
                                                    pageConfig.tabs || {},
                                                  ).forEach(
                                                    ([tabKey, tabConfig]: [
                                                      string,
                                                      GranularTabConfig,
                                                    ]) => {
                                                      if (
                                                        tabConfig.actions?.includes(
                                                          "view",
                                                        )
                                                      ) {
                                                        allPaths.push(
                                                          `${moduleKey}.${pageKey}.${tabKey}.view`,
                                                        );
                                                      }
                                                    },
                                                  );
                                                }
                                              },
                                            );

                                            // Update all in ONE go
                                            setEditRolePermissions((prev) => {
                                              const newPerms = JSON.parse(
                                                JSON.stringify(prev),
                                              );
                                              allPaths.forEach((path) => {
                                                const parts = path.split(".");
                                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                let current: any = newPerms;
                                                for (
                                                  let i = 0;
                                                  i < parts.length - 1;
                                                  i++
                                                ) {
                                                  if (
                                                    !current[parts[i]] ||
                                                    typeof current[parts[i]] !==
                                                      "object"
                                                  )
                                                    current[parts[i]] = {};
                                                  current = current[parts[i]];
                                                }
                                                current[
                                                  parts[parts.length - 1]
                                                ] = isChecked;
                                              });
                                              return newPerms;
                                            });
                                          }}
                                        />
                                      </div>
                                    </TableHead>
                                    <TableHead className="text-center w-20">
                                      <div className="flex flex-col items-center gap-1">
                                        <span>Thêm</span>
                                        <input
                                          type="checkbox"
                                          className="w-4 h-4 rounded cursor-pointer"
                                          checked={Object.entries(
                                            moduleConfig.pages || {},
                                          ).every(([pageKey, pageConfig]) => {
                                            if (!pageConfig) return true;
                                            const pageActions =
                                              pageConfig.actions?.includes(
                                                "add",
                                              )
                                                ? [
                                                    getNestedPermission(
                                                      `${moduleKey}.${pageKey}.add`,
                                                    ),
                                                  ]
                                                : [];
                                            const tabActions = Object.entries(
                                              pageConfig.tabs || {},
                                            ).map(([tabKey, tabConfig]) =>
                                              tabConfig.actions?.includes("add")
                                                ? getNestedPermission(
                                                    `${moduleKey}.${pageKey}.${tabKey}.add`,
                                                  )
                                                : true,
                                            );
                                            return [
                                              ...pageActions,
                                              ...tabActions,
                                            ].every(Boolean);
                                          })}
                                          onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            const allPaths: string[] = [];
                                            Object.entries(
                                              moduleConfig.pages || {},
                                            ).forEach(
                                              ([pageKey, pageConfig]: [
                                                string,
                                                GranularPageConfig,
                                              ]) => {
                                                if (!pageConfig) return;
                                                if (
                                                  pageConfig.actions?.includes(
                                                    "add",
                                                  )
                                                ) {
                                                  allPaths.push(
                                                    `${moduleKey}.${pageKey}.add`,
                                                  );
                                                }
                                                if (pageConfig.tabs) {
                                                  Object.entries(
                                                    pageConfig.tabs || {},
                                                  ).forEach(
                                                    ([tabKey, tabConfig]: [
                                                      string,
                                                      GranularTabConfig,
                                                    ]) => {
                                                      if (
                                                        tabConfig.actions?.includes(
                                                          "add",
                                                        )
                                                      ) {
                                                        allPaths.push(
                                                          `${moduleKey}.${pageKey}.${tabKey}.add`,
                                                        );
                                                      }
                                                    },
                                                  );
                                                }
                                              },
                                            );

                                            setEditRolePermissions((prev) => {
                                              const newPerms = JSON.parse(
                                                JSON.stringify(prev),
                                              );
                                              allPaths.forEach((path) => {
                                                const parts = path.split(".");
                                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                let current: any = newPerms;
                                                for (
                                                  let i = 0;
                                                  i < parts.length - 1;
                                                  i++
                                                ) {
                                                  if (
                                                    !current[parts[i]] ||
                                                    typeof current[parts[i]] !==
                                                      "object"
                                                  )
                                                    current[parts[i]] = {};
                                                  current = current[parts[i]];
                                                }
                                                current[
                                                  parts[parts.length - 1]
                                                ] = isChecked;
                                              });
                                              return newPerms;
                                            });
                                          }}
                                        />
                                      </div>
                                    </TableHead>
                                    <TableHead className="text-center w-20">
                                      <div className="flex flex-col items-center gap-1">
                                        <span>Sửa</span>
                                        <input
                                          type="checkbox"
                                          className="w-4 h-4 rounded cursor-pointer"
                                          checked={Object.entries(
                                            moduleConfig.pages || {},
                                          ).every(([pageKey, pageConfig]) => {
                                            if (!pageConfig) return true;
                                            const pageActions =
                                              pageConfig.actions?.includes(
                                                "edit",
                                              )
                                                ? [
                                                    getNestedPermission(
                                                      `${moduleKey}.${pageKey}.edit`,
                                                    ),
                                                  ]
                                                : [];
                                            const tabActions = Object.entries(
                                              pageConfig.tabs || {},
                                            ).map(([tabKey, tabConfig]) =>
                                              tabConfig.actions?.includes(
                                                "edit",
                                              )
                                                ? getNestedPermission(
                                                    `${moduleKey}.${pageKey}.${tabKey}.edit`,
                                                  )
                                                : true,
                                            );
                                            return [
                                              ...pageActions,
                                              ...tabActions,
                                            ].every(Boolean);
                                          })}
                                          onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            const allPaths: string[] = [];
                                            Object.entries(
                                              moduleConfig.pages || {},
                                            ).forEach(
                                              ([pageKey, pageConfig]: [
                                                string,
                                                GranularPageConfig,
                                              ]) => {
                                                if (!pageConfig) return;
                                                if (
                                                  pageConfig.actions?.includes(
                                                    "edit",
                                                  )
                                                ) {
                                                  allPaths.push(
                                                    `${moduleKey}.${pageKey}.edit`,
                                                  );
                                                }
                                                if (pageConfig.tabs) {
                                                  Object.entries(
                                                    pageConfig.tabs || {},
                                                  ).forEach(
                                                    ([tabKey, tabConfig]: [
                                                      string,
                                                      GranularTabConfig,
                                                    ]) => {
                                                      if (
                                                        tabConfig.actions?.includes(
                                                          "edit",
                                                        )
                                                      ) {
                                                        allPaths.push(
                                                          `${moduleKey}.${pageKey}.${tabKey}.edit`,
                                                        );
                                                      }
                                                    },
                                                  );
                                                }
                                              },
                                            );

                                            setEditRolePermissions((prev) => {
                                              const newPerms = JSON.parse(
                                                JSON.stringify(prev),
                                              );
                                              allPaths.forEach((path) => {
                                                const parts = path.split(".");
                                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                let current: any = newPerms;
                                                for (
                                                  let i = 0;
                                                  i < parts.length - 1;
                                                  i++
                                                ) {
                                                  if (
                                                    !current[parts[i]] ||
                                                    typeof current[parts[i]] !==
                                                      "object"
                                                  )
                                                    current[parts[i]] = {};
                                                  current = current[parts[i]];
                                                }
                                                current[
                                                  parts[parts.length - 1]
                                                ] = isChecked;
                                              });
                                              return newPerms;
                                            });
                                          }}
                                        />
                                      </div>
                                    </TableHead>
                                    <TableHead className="text-center w-20">
                                      <div className="flex flex-col items-center gap-1">
                                        <span>Xóa</span>
                                        <input
                                          type="checkbox"
                                          className="w-4 h-4 rounded cursor-pointer"
                                          checked={Object.entries(
                                            moduleConfig.pages || {},
                                          ).every(([pageKey, pageConfig]) => {
                                            if (!pageConfig) return true;
                                            const pageActions =
                                              pageConfig.actions?.includes(
                                                "delete",
                                              )
                                                ? [
                                                    getNestedPermission(
                                                      `${moduleKey}.${pageKey}.delete`,
                                                    ),
                                                  ]
                                                : [];
                                            const tabActions = Object.entries(
                                              pageConfig.tabs || {},
                                            ).map(([tabKey, tabConfig]) =>
                                              tabConfig.actions?.includes(
                                                "delete",
                                              )
                                                ? getNestedPermission(
                                                    `${moduleKey}.${pageKey}.${tabKey}.delete`,
                                                  )
                                                : true,
                                            );
                                            return [
                                              ...pageActions,
                                              ...tabActions,
                                            ].every(Boolean);
                                          })}
                                          onChange={(e) => {
                                            const isChecked = e.target.checked;
                                            const allPaths: string[] = [];
                                            Object.entries(
                                              moduleConfig.pages || {},
                                            ).forEach(
                                              ([pageKey, pageConfig]: [
                                                string,
                                                GranularPageConfig,
                                              ]) => {
                                                if (!pageConfig) return;
                                                if (
                                                  pageConfig.actions?.includes(
                                                    "delete",
                                                  )
                                                ) {
                                                  allPaths.push(
                                                    `${moduleKey}.${pageKey}.delete`,
                                                  );
                                                }
                                                if (pageConfig.tabs) {
                                                  Object.entries(
                                                    pageConfig.tabs || {},
                                                  ).forEach(
                                                    ([tabKey, tabConfig]: [
                                                      string,
                                                      GranularTabConfig,
                                                    ]) => {
                                                      if (
                                                        tabConfig.actions?.includes(
                                                          "delete",
                                                        )
                                                      ) {
                                                        allPaths.push(
                                                          `${moduleKey}.${pageKey}.${tabKey}.delete`,
                                                        );
                                                      }
                                                    },
                                                  );
                                                }
                                              },
                                            );

                                            setEditRolePermissions((prev) => {
                                              const newPerms = JSON.parse(
                                                JSON.stringify(prev),
                                              );
                                              allPaths.forEach((path) => {
                                                const parts = path.split(".");
                                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                let current: any = newPerms;
                                                for (
                                                  let i = 0;
                                                  i < parts.length - 1;
                                                  i++
                                                ) {
                                                  if (
                                                    !current[parts[i]] ||
                                                    typeof current[parts[i]] !==
                                                      "object"
                                                  )
                                                    current[parts[i]] = {};
                                                  current = current[parts[i]];
                                                }
                                                current[
                                                  parts[parts.length - 1]
                                                ] = isChecked;
                                              });
                                              return newPerms;
                                            });
                                          }}
                                        />
                                      </div>
                                    </TableHead>
                                    <TableHead className="text-center w-24">
                                      Khác
                                    </TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {Object.entries(
                                    (moduleConfig as GranularModuleConfig)
                                      .pages || {},
                                  ).map(
                                    ([pageKey, pageConfig]: [
                                      string,
                                      GranularPageConfig,
                                    ]) => {
                                      if (!pageConfig) return null; // Safety check
                                      const hasTabs =
                                        pageConfig.tabs &&
                                        Object.keys(pageConfig.tabs).length > 0;
                                      const actionLabels: Record<
                                        string,
                                        string
                                      > = {
                                        view: "Xem",
                                        add: "Thêm",
                                        edit: "Sửa",
                                        delete: "Xóa",
                                        export: "Export",
                                        import: "Import",
                                        invite: "Mời",
                                        reorder: "Sắp xếp",
                                        sync: "Đồng bộ",
                                        assign: "Phân bổ",
                                        create: "Tạo",
                                      };

                                      return (
                                        <React.Fragment key={pageKey}>
                                          {/* Page row */}
                                          <TableRow
                                            className={
                                              hasTabs ? "bg-blue-50" : ""
                                            }
                                          >
                                            <TableCell className="font-medium">
                                              {hasTabs && (
                                                <span className="mr-2">📄</span>
                                              )}
                                              {pageConfig.label}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {pageConfig.actions?.includes(
                                                "view",
                                              ) && (
                                                <input
                                                  type="checkbox"
                                                  className="w-4 h-4 rounded"
                                                  checked={getNestedPermission(
                                                    `${moduleKey}.${pageKey}.view`,
                                                  )}
                                                  onChange={(e) =>
                                                    setNestedPermission(
                                                      `${moduleKey}.${pageKey}.view`,
                                                      e.target.checked,
                                                    )
                                                  }
                                                />
                                              )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {pageConfig.actions?.includes(
                                                "add",
                                              ) && (
                                                <input
                                                  type="checkbox"
                                                  className="w-4 h-4 rounded"
                                                  checked={getNestedPermission(
                                                    `${moduleKey}.${pageKey}.add`,
                                                  )}
                                                  onChange={(e) =>
                                                    setNestedPermission(
                                                      `${moduleKey}.${pageKey}.add`,
                                                      e.target.checked,
                                                    )
                                                  }
                                                />
                                              )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {pageConfig.actions?.includes(
                                                "edit",
                                              ) && (
                                                <input
                                                  type="checkbox"
                                                  className="w-4 h-4 rounded"
                                                  checked={getNestedPermission(
                                                    `${moduleKey}.${pageKey}.edit`,
                                                  )}
                                                  onChange={(e) =>
                                                    setNestedPermission(
                                                      `${moduleKey}.${pageKey}.edit`,
                                                      e.target.checked,
                                                    )
                                                  }
                                                />
                                              )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {pageConfig.actions?.includes(
                                                "delete",
                                              ) && (
                                                <input
                                                  type="checkbox"
                                                  className="w-4 h-4 rounded"
                                                  checked={getNestedPermission(
                                                    `${moduleKey}.${pageKey}.delete`,
                                                  )}
                                                  onChange={(e) =>
                                                    setNestedPermission(
                                                      `${moduleKey}.${pageKey}.delete`,
                                                      e.target.checked,
                                                    )
                                                  }
                                                />
                                              )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {pageConfig.actions &&
                                                pageConfig.actions
                                                  .filter(
                                                    (a: string) =>
                                                      ![
                                                        "view",
                                                        "add",
                                                        "edit",
                                                        "delete",
                                                      ].includes(a),
                                                  )
                                                  .map((action: string) => (
                                                    <label
                                                      key={action}
                                                      className="inline-flex items-center gap-1 text-xs mr-2"
                                                    >
                                                      <input
                                                        type="checkbox"
                                                        className="w-3.5 h-3.5 rounded"
                                                        checked={getNestedPermission(
                                                          `${moduleKey}.${pageKey}.${action}`,
                                                        )}
                                                        onChange={(e) =>
                                                          setNestedPermission(
                                                            `${moduleKey}.${pageKey}.${action}`,
                                                            e.target.checked,
                                                          )
                                                        }
                                                      />
                                                      <span>
                                                        {actionLabels[action]}
                                                      </span>
                                                    </label>
                                                  ))}
                                            </TableCell>
                                          </TableRow>

                                          {/* Tab rows */}
                                          {hasTabs &&
                                            Object.entries(
                                              pageConfig.tabs || {},
                                            ).map(
                                              ([tabKey, tabConfig]: [
                                                string,
                                                GranularTabConfig,
                                              ]) => (
                                                <TableRow
                                                  key={`${pageKey}-${tabKey}`}
                                                  className="bg-gray-50"
                                                >
                                                  <TableCell className="pl-8 text-sm text-gray-700">
                                                    <span className="mr-2">
                                                      ↳
                                                    </span>
                                                    {tabConfig.label}
                                                  </TableCell>
                                                  {[
                                                    "view",
                                                    "add",
                                                    "edit",
                                                    "delete",
                                                  ].map((action) => (
                                                    <TableCell
                                                      className="text-center"
                                                      key={action}
                                                    >
                                                      {tabConfig.actions?.includes(
                                                        action,
                                                      ) && (
                                                        <input
                                                          type="checkbox"
                                                          className="w-4 h-4 rounded"
                                                          checked={getNestedPermission(
                                                            `${moduleKey}.${pageKey}.${tabKey}.${action}`,
                                                          )}
                                                          onChange={(e) =>
                                                            setNestedPermission(
                                                              `${moduleKey}.${pageKey}.${tabKey}.${action}`,
                                                              e.target.checked,
                                                            )
                                                          }
                                                        />
                                                      )}
                                                    </TableCell>
                                                  ))}
                                                  <TableCell className="text-center">
                                                    {tabConfig.actions &&
                                                      tabConfig.actions
                                                        .filter(
                                                          (a: string) =>
                                                            ![
                                                              "view",
                                                              "add",
                                                              "edit",
                                                              "delete",
                                                            ].includes(a),
                                                        )
                                                        .map(
                                                          (action: string) => (
                                                            <label
                                                              key={action}
                                                              className="inline-flex items-center gap-1 text-xs mr-2"
                                                            >
                                                              <input
                                                                type="checkbox"
                                                                className="w-3.5 h-3.5 rounded"
                                                                checked={getNestedPermission(
                                                                  `${moduleKey}.${pageKey}.${tabKey}.${action}`,
                                                                )}
                                                                onChange={(e) =>
                                                                  setNestedPermission(
                                                                    `${moduleKey}.${pageKey}.${tabKey}.${action}`,
                                                                    e.target
                                                                      .checked,
                                                                  )
                                                                }
                                                              />
                                                              <span>
                                                                {
                                                                  actionLabels[
                                                                    action
                                                                  ]
                                                                }
                                                              </span>
                                                            </label>
                                                          ),
                                                        )}
                                                  </TableCell>
                                                </TableRow>
                                              ),
                                            )}
                                        </React.Fragment>
                                      );
                                    },
                                  )}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </div>
                      );
                    })}
              </TabsContent>
            </div>

            {/* Footer with action buttons - Sticky at bottom */}
            <div className="flex-none p-4 bg-white border-t z-20 flex gap-2">
              <Button
                variant="outline"
                onClick={() => setEditRoleDialog(false)}
                className="flex-1"
              >
                Hủy
              </Button>
              <Button onClick={saveEditedRole} className="flex-1">
                Lưu thay đổi
              </Button>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Group Dialog */}
      <Dialog open={groupDialog} onOpenChange={setGroupDialog}>
        <ScrollableDialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGroup ? "Chỉnh sửa nhóm quyền" : "Tạo nhóm quyền mới"}
            </DialogTitle>
            <DialogDescription>
              {editingGroup
                ? "Cập nhật thông tin nhóm quyền"
                : "Tạo một nhóm quyền mới để phân loại các roles"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tên nhóm</Label>
              <input
                type="text"
                className="w-full mt-1 px-3 py-2 border rounded-md"
                placeholder="VD: Quản trị hệ thống"
                value={groupForm.name}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Mô tả</Label>
              <textarea
                className="w-full mt-1 px-3 py-2 border rounded-md"
                rows={2}
                placeholder="Mô tả ngắn về nhóm quyền này"
                value={groupForm.description}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, description: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Màu sắc</Label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  className="w-12 h-10 border rounded cursor-pointer"
                  value={groupForm.color}
                  onChange={(e) =>
                    setGroupForm({ ...groupForm, color: e.target.value })
                  }
                />
                <input
                  type="text"
                  className="flex-1 px-3 py-2 border rounded-md"
                  value={groupForm.color}
                  onChange={(e) =>
                    setGroupForm({ ...groupForm, color: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setGroupDialog(false)}
                className="flex-1"
              >
                Hủy
              </Button>
              <Button onClick={saveGroup} className="flex-1">
                {editingGroup ? "Lưu thay đổi" : "Tạo nhóm"}
              </Button>
            </div>
          </div>
        </ScrollableDialogContent>
      </Dialog>
    </div>
  );
};

export default EnhancedPermissionManagement;
