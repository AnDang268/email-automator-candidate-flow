import React, { useState, useEffect } from "react";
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
import { usePermissions, Role, UserPermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import {
  Users,
  Shield,
  Settings,
  Save,
  Plus,
  Edit,
  Trash2,
  Eye,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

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
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isEditRoleDialogOpen, setIsEditRoleDialogOpen] = useState(false);
  const [newRoleData, setNewRoleData] = useState<Partial<Role>>({});

  useEffect(() => {
    fetchData();
  }, []);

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

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch users with their roles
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

      if (usersError) throw usersError;

      // Fetch roles
      const { data: rolesData, error: rolesError } = await supabase
        .from("roles")
        .select("*")
        .order("role_name");

      if (rolesError) throw rolesError;

      setRoles(rolesData || []);

      // Combine users with role data
      const usersWithRoles = (usersData || []).map((user) => ({
        ...user,
        role: rolesData?.find((role) => role.role_code === user.role_code),
      }));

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
  };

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

      const { data, error } = await supabase.from("roles").upsert(dataToSave);

      if (error) {
        console.error("❌ Database error:", error);
        throw error;
      }

      console.log("✅ Role saved successfully:", data);

      toast({
        title: "Thành công",
        description: "Đã lưu role thành công",
      });

      setIsEditRoleDialogOpen(false);
      setNewRoleData({});
      fetchData();
    } catch (error) {
      console.error("💥 Error saving role:", error);
      toast({
        title: "Lỗi",
        description: `Không thể lưu role: ${error.message || 'Unknown error'}`,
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
    const role = roles.find((r) => r.role_code === roleCode);
    const badgeClasses = {
      super_admin: "badge-super-admin",
      hr_admin: "badge-hr-admin",
      hr_manager: "badge-hr-admin",
      hr_staff: "badge-hr-staff",
      viewer: "bg-gray-100 text-gray-800",
    };

    const displayNames = {
      super_admin: "👑 Super Admin",
      hr_admin: "🛡️ HR Admin",
      hr_manager: "👨‍💼 HR Manager",
      hr_staff: "👥 HR Staff",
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
          role?.role_name ||
          roleCode}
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
    const isChecked = Boolean(resourcePermissions?.[action as keyof Permission]);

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

  // Enhanced permission change handler
  const handlePermissionChange = (
    resource: string,
    action: string,
    value: boolean,
  ) => {
    console.log("🔄 Permission change:", { resource, action, value });

    setNewRoleData((prev) => {
      // Create a default permissions structure
      const defaultPermissions: UserPermissions = {
        candidates: { view: false, add: false, edit: false, delete: false },
        applications: { view: false, add: false, edit: false, delete: false },
        users: { view: false, add: false, edit: false, delete: false },
        email_templates: {
          view: false,
          add: false,
          edit: false,
          delete: false,
        },
        email_logs: { view: false, add: false, edit: false, delete: false },
        reports: { view: false, add: false, edit: false, delete: false },
        talent_pool: { view: false, add: false, edit: false, delete: false },
        system: { view: false, add: false, edit: false, delete: false },
        vote_show: { view: false, add: false, edit: false, delete: false },
      };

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

  // Admin check for Super Admin only
  const isAdmin = profile?.role_code === "super_admin";

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Quản lý phân quyền
          </h1>
          <p className="text-muted-foreground">
            Quản lý roles và permissions của người dùng trong hệ thống
          </p>
        </div>
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Người dùng
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Roles & Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý người dùng</CardTitle>
            </CardHeader>
            <CardContent>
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
                  {users.map((user) => (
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
                                key={role.role_code}
                                value={role.role_code}
                              >
                                {role.role_name}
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
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Quản lý Roles</CardTitle>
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
                        permissions: {
                          candidates: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          applications: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          users: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          email_templates: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          email_logs: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          reports: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          talent_pool: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          system: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                          vote_show: {
                            view: false,
                            add: false,
                            edit: false,
                            delete: false,
                          },
                        },
                      });
                    }}
                    disabled={!isAdmin}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm Role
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
                      <h4 className="font-semibold">Permissions</h4>
                      <div className="grid gap-4">
                        {[
                          "candidates",
                          "applications", 
                          "users",
                          "email_templates",
                          "reports",
                          "talent_pool",
                          "system",
                          "vote_show",
                        ].map((resource) => (
                          <Card key={resource}>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm capitalize">
                                {resource.replace("_", " ")}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-4 gap-2">
                                {["view", "add", "edit", "delete"].map(
                                  (action) => (
                                    <div
                                      key={action}
                                      className="flex items-center space-x-2"
                                    >
                                      <Label
                                        htmlFor={`${resource}_${action}`}
                                        className="text-xs"
                                      >
                                        {action}
                                      </Label>
                                      <PermissionSwitch
                                        resource={resource}
                                        action={action}
                                        permissions={
                                          newRoleData.permissions as UserPermissions || null
                                        }
                                        onChange={handlePermissionChange}
                                      />
                                    </div>
                                  ),
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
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
            <CardContent>
              <div className="grid gap-4">
                {roles.map((role) => (
                  <Card key={role.id}>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-base">
                          {role.role_name}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {role.description}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getRoleBadge(role.role_code)}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRole(role);
                            const defaultPermissions: UserPermissions = {
                              candidates: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              applications: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              users: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              email_templates: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              email_logs: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              reports: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              talent_pool: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              system: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                              vote_show: {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                              },
                            };
                            setNewRoleData({
                              ...role,
                              permissions:
                                role.permissions || defaultPermissions,
                            });
                            setIsEditRoleDialogOpen(true);
                          }}
                          disabled={!isAdmin}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PermissionManagement;
