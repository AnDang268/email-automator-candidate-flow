import React, { useState, useEffect, useCallback } from "react";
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
} from "lucide-react";
import {
  Dialog,
  DialogContent,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

const EnhancedPermissionManagement: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // State for data
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [roleTemplates, setRoleTemplates] = useState<RoleTemplate[]>([]);
  const [users, setUsers] = useState<Array<{
    id: string;
    email: string;
    full_name?: string;
    is_active: boolean;
  }>>([]);

  // State for dialogs and forms
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [newRoleDialog, setNewRoleDialog] = useState(false);
  const [copyTemplateDialog, setCopyTemplateDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");

  // Fetch all data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch role groups
      const { data: groupsData, error: groupsError } = await supabase
        .from('role_groups')
        .select('*')
        .order('name');

      if (groupsError) throw groupsError;
      setRoleGroups(groupsData || []);

      // Fetch roles  
      const { data: rolesData, error: rolesError } = await supabase
        .from('roles')
        .select('*')
        .order('sort_order', { ascending: false });

      if (rolesError) throw rolesError;
      setRoles(rolesData || []);

      // Fetch user roles using helper function
      const { data: userRolesData, error: userRolesError } = await supabase
        .rpc('get_all_user_roles');

      if (userRolesError) throw userRolesError;
      setUserRoles(userRolesData || []);

      // Fetch role templates
      const { data: templatesData, error: templatesError } = await supabase
        .from('role_templates')
        .select('*')
        .order('name');

      if (templatesError) throw templatesError;
      setRoleTemplates(templatesData || []);

      // Fetch users
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('id, email, full_name, is_active')
        .eq('is_active', true)
        .order('email');

      if (usersError) throw usersError;
      setUsers(usersData || []);

    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu phân quyền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Add role to user
  const addRoleToUser = async (userId: string, roleCode: string, groupId?: string, isPrimary = false) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role_code: roleCode,
          role_group_id: groupId,
          is_primary: isPrimary,
          notes: 'Added via management interface'
        });

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã thêm quyền cho người dùng",
      });

      fetchData();
    } catch (error) {
      console.error('Error adding role:', error);
      toast({
        title: "Lỗi",
        description: "Không thể thêm quyền",
        variant: "destructive",
      });
    }
  };

  // Copy role template to user
  const copyTemplateToUser = async (templateId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .rpc('copy_role_template', {
          template_id: templateId,
          target_user_id: userId
        });

      if (error) throw error;

      if (data?.success) {
        toast({
          title: "Thành công",
          description: `Đã áp dụng template với ${data.roles_applied} quyền`,
        });
        fetchData();
      } else {
        throw new Error(data?.error || 'Copy failed');
      }
    } catch (error) {
      console.error('Error copying template:', error);
      toast({
        title: "Lỗi",
        description: "Không thể copy template",
        variant: "destructive",
      });
    }
  };

  // Remove role from user
  const removeUserRole = async (userId: string, roleCode: string) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role_code', roleCode);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa quyền",
      });

      fetchData();
    } catch (error) {
      console.error('Error removing role:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa quyền",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Get role icon based on group
  const getRoleIcon = (groupName: string) => {
    switch (groupName) {
      case 'Quản trị hệ thống': return Crown;
      case 'Nhân sự': return Users;
      case 'Ứng viên': return UserCheck;
      default: return Eye;
    }
  };

  // Group users by email for display
  const groupedUsers = userRoles.reduce((acc: Record<string, {
    user_id: string;
    user_email: string;
    user_name: string;
    roles: UserRole[];
  }>, userRole) => {
    if (!acc[userRole.user_email]) {
      acc[userRole.user_email] = {
        user_id: userRole.user_id,
        user_email: userRole.user_email,
        user_name: userRole.user_name || userRole.user_email,
        roles: []
      };
    }
    acc[userRole.user_email].roles.push(userRole);
    return acc;
  }, {});

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý phân quyền nâng cao</h1>
          <p className="text-gray-600 mt-2">Quản lý roles, nhóm quyền và templates</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchData} variant="outline" disabled={loading}>
            {loading ? "Đang tải..." : "Làm mới"}
          </Button>
          <Dialog open={copyTemplateDialog} onOpenChange={setCopyTemplateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Copy className="w-4 h-4 mr-2" />
                Copy Template
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Copy Role Template</DialogTitle>
                <DialogDescription>
                  Áp dụng template quyền cho người dùng
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Chọn người dùng</Label>
                  <Select value={selectedUser} onValueChange={setSelectedUser}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn người dùng" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name || user.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Chọn template</Label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn template" />
                    </SelectTrigger>
                    <SelectContent>
                      {roleTemplates.map(template => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={() => {
                    if (selectedUser && selectedTemplate) {
                      copyTemplateToUser(selectedTemplate, selectedUser);
                      setCopyTemplateDialog(false);
                      setSelectedUser("");
                      setSelectedTemplate("");
                    }
                  }}
                  disabled={!selectedUser || !selectedTemplate}
                  className="w-full"
                >
                  Áp dụng Template
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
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

        {/* Users Tab */}
        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý người dùng và quyền</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.values(groupedUsers).map((userGroup) => (
                  <div key={userGroup.user_email} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium">{userGroup.user_name}</h3>
                        <p className="text-sm text-gray-600">{userGroup.user_email}</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => {
                            setSelectedUser(userGroup.user_id);
                            setCopyTemplateDialog(true);
                          }}>
                            <Copy className="w-4 h-4 mr-2" />
                            Áp dụng Template
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setSelectedUser(userGroup.user_id);
                            setNewRoleDialog(true);
                          }}>
                            <Plus className="w-4 h-4 mr-2" />
                            Thêm quyền
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      {userGroup.roles.map((role: UserRole, index: number) => {
                        const Icon = getRoleIcon(role.role_group_name);
                        return (
                          <div key={index} className="flex items-center gap-1">
                            <Badge 
                              variant={role.is_primary ? "default" : "secondary"}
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
                              onClick={() => removeUserRole(userGroup.user_id, role.role_code)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        );
                      })}
                      {userGroup.roles.length === 0 && (
                        <span className="text-sm text-gray-500">Chưa có quyền</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles">
          <Card>
            <CardHeader>
              <CardTitle>Danh sách Roles & Quyền</CardTitle>
            </CardHeader>
            <CardContent>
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
                    const group = roleGroups.find(g => g.id === role.role_group_id);
                    return (
                      <TableRow key={role.code}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge style={{ backgroundColor: role.color }} className="text-white">
                              {role.name}
                            </Badge>
                            <code className="text-xs bg-gray-100 px-1 rounded">
                              {role.code}
                            </code>
                          </div>
                        </TableCell>
                        <TableCell>
                          {group && (
                            <Badge variant="outline" style={{ borderColor: group.color }}>
                              {group.name}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {role.description}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {Object.entries(role.permissions || {}).slice(0, 3).map(([key, value]) => (
                              <Badge key={key} variant="outline" className="text-xs">
                                {key}: {String(value)}
                              </Badge>
                            ))}
                            {Object.keys(role.permissions || {}).length > 3 && (
                              <span className="text-xs text-gray-500">
                                +{Object.keys(role.permissions || {}).length - 3} more
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Groups Tab */}
        <TabsContent value="groups">
          <Card>
            <CardHeader>
              <CardTitle>Nhóm quyền</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roleGroups.map((group) => (
                  <Card key={group.id} className="border-l-4" style={{ borderLeftColor: group.color }}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{group.name}</CardTitle>
                        {group.is_system && (
                          <Badge variant="secondary" className="text-xs">System</Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600 mb-3">{group.description}</p>
                      <div className="flex flex-wrap gap-1">
                        {roles
                          .filter(role => role.role_group_id === group.id)
                          .map(role => (
                            <Badge key={role.code} variant="outline" className="text-xs">
                              {role.name}
                            </Badge>
                          ))
                        }
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Role Templates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roleTemplates.map((template) => (
                  <Card key={template.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{template.name}</CardTitle>
                        {template.is_public && (
                          <Badge variant="secondary" className="text-xs">Public</Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                      <div className="space-y-2">
                        <div className="text-xs font-medium">Roles trong template:</div>
                        <div className="flex flex-wrap gap-1">
                          {template.template_data.map((roleData, index) => {
                            const role = roles.find(r => r.code === roleData.role_code);
                            return (
                              <Badge key={index} variant="outline" className="text-xs">
                                {role?.name || roleData.role_code}
                                {roleData.is_primary && ' (Chính)'}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                      <Button 
                        className="w-full mt-3" 
                        size="sm"
                        onClick={() => {
                          setSelectedTemplate(template.id);
                          setCopyTemplateDialog(true);
                        }}
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Sử dụng Template
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Role Dialog */}
      <Dialog open={newRoleDialog} onOpenChange={setNewRoleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm quyền cho người dùng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Chọn role</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map(role => (
                    <SelectItem key={role.code} value={role.code}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Chọn nhóm quyền</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nhóm" />
                </SelectTrigger>
                <SelectContent>
                  {roleGroups.map(group => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="primary" />
              <Label htmlFor="primary">Đặt làm quyền chính</Label>
            </div>
            <Button className="w-full">Thêm quyền</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EnhancedPermissionManagement;