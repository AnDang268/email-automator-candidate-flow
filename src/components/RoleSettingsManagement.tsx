import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  Edit,
  Trash2,
  Download,
  Upload,
  FileJson,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";

interface Role {
  code: string;
  name: string;
  description: string;
  permissions: Record<string, Record<string, boolean>>;
  role_group_id?: string;
  color: string;
}

interface RoleGroup {
  id: string;
  name: string;
  description: string;
  color: string;
}

interface RoleTemplate {
  id: string;
  name: string;
  description: string | null;
  template_data: Array<{ role_code: string; is_primary: boolean }>;
  is_public: boolean | null;
  created_at: string | null;
}

// Permission modules config
const PERMISSION_MODULES = [
  { key: "candidates", label: "Ứng viên", actions: ["view", "add", "edit", "delete", "export", "import"] },
  { key: "applications", label: "Đơn ứng tuyển", actions: ["view", "add", "edit", "delete", "status_change"] },
  { key: "users", label: "Người dùng", actions: ["view", "add", "edit", "delete", "role_change"] },
  { key: "email_templates", label: "Email Templates", actions: ["view", "add", "edit", "delete"] },
  { key: "talent_pool", label: "Talent Pool", actions: ["view", "add", "edit", "delete"] },
  { key: "vote_show", label: "Voting", actions: ["view", "add", "edit", "delete"] },
  { key: "system", label: "Hệ thống", actions: ["settings", "admin_features"] },
];

const RoleSettingsManagement: React.FC = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("roles");

  // Data
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [templates, setTemplates] = useState<RoleTemplate[]>([]);

  // Role Dialog states
  const [roleDialog, setRoleDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleForm, setRoleForm] = useState({
    code: "",
    name: "",
    description: "",
    color: "#3B82F6",
    role_group_id: "",
    permissions: {} as Record<string, Record<string, boolean>>,
  });

  // Template Dialog states
  const [templateDialog, setTemplateDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RoleTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState({
    name: "",
    description: "",
    is_public: true,
    selectedRoles: [] as Array<{ role_code: string; is_primary: boolean }>,
  });

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, groupsRes, templatesRes] = await Promise.all([
        supabase.from("roles").select("*").order("name"),
        supabase.from("role_groups").select("*").order("name"),
        supabase.from("role_templates").select("*").order("name"),
      ]);

      if (rolesRes.data) setRoles(rolesRes.data);
      if (groupsRes.data) setRoleGroups(groupsRes.data);
      if (templatesRes.data) {
        setTemplates(
          templatesRes.data.map((t) => ({
            ...t,
            template_data: Array.isArray(t.template_data) ? t.template_data : [],
          })) as RoleTemplate[]
        );
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({ title: "Lỗi", description: "Không thể tải dữ liệu", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ==================== ROLE CRUD ====================
  const openCreateRoleDialog = () => {
    setEditingRole(null);
    setRoleForm({
      code: "",
      name: "",
      description: "",
      color: "#3B82F6",
      role_group_id: "",
      permissions: {},
    });
    setRoleDialog(true);
  };

  const openEditRoleDialog = (role: Role) => {
    setEditingRole(role);
    setRoleForm({
      code: role.code,
      name: role.name,
      description: role.description || "",
      color: role.color || "#3B82F6",
      role_group_id: role.role_group_id || "",
      permissions: (role.permissions as Record<string, Record<string, boolean>>) || {},
    });
    setRoleDialog(true);
  };

  const togglePermission = (module: string, action: string) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [module]: {
          ...prev.permissions[module],
          [action]: !prev.permissions[module]?.[action],
        },
      },
    }));
  };

  const toggleAllModulePermissions = (module: string, actions: string[]) => {
    const allEnabled = actions.every((a) => roleForm.permissions[module]?.[a]);
    setRoleForm((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [module]: Object.fromEntries(actions.map((a) => [a, !allEnabled])),
      },
    }));
  };

  const saveRole = async () => {
    if (!roleForm.code.trim() || !roleForm.name.trim()) {
      toast({ title: "Lỗi", description: "Vui lòng nhập mã và tên role", variant: "destructive" });
      return;
    }

    try {
      const data = {
        code: roleForm.code.trim().toLowerCase().replace(/\s+/g, "_"),
        name: roleForm.name.trim(),
        description: roleForm.description.trim() || null,
        color: roleForm.color,
        role_group_id: roleForm.role_group_id || null,
        permissions: roleForm.permissions,
      };

      if (editingRole) {
        const { error } = await supabase.from("roles").update(data).eq("code", editingRole.code);
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã cập nhật role" });
      } else {
        const { error } = await supabase.from("roles").insert(data);
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã tạo role mới" });
      }

      setRoleDialog(false);
      fetchData();
    } catch (error: unknown) {
      console.error("Error saving role:", error);
      const errorMessage = error instanceof Error ? error.message : "Không thể lưu role";
      toast({ title: "Lỗi", description: errorMessage, variant: "destructive" });
    }
  };

  const deleteRole = async (code: string) => {
    if (!confirm(`Bạn có chắc muốn xóa role "${code}"? Hành động này không thể hoàn tác.`)) return;

    try {
      const { error } = await supabase.from("roles").delete().eq("code", code);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã xóa role" });
      fetchData();
    } catch (error) {
      console.error("Error deleting role:", error);
      toast({ title: "Lỗi", description: "Không thể xóa role (có thể đang được sử dụng)", variant: "destructive" });
    }
  };

  // ==================== TEMPLATE CRUD ====================
  const openCreateTemplateDialog = () => {
    setEditingTemplate(null);
    setTemplateForm({ name: "", description: "", is_public: true, selectedRoles: [] });
    setTemplateDialog(true);
  };

  const openEditTemplateDialog = (template: RoleTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      description: template.description || "",
      is_public: template.is_public ?? true,
      selectedRoles: template.template_data || [],
    });
    setTemplateDialog(true);
  };

  const toggleRoleSelection = (roleCode: string) => {
    const exists = templateForm.selectedRoles.find((r) => r.role_code === roleCode);
    if (exists) {
      setTemplateForm({
        ...templateForm,
        selectedRoles: templateForm.selectedRoles.filter((r) => r.role_code !== roleCode),
      });
    } else {
      setTemplateForm({
        ...templateForm,
        selectedRoles: [...templateForm.selectedRoles, { role_code: roleCode, is_primary: false }],
      });
    }
  };

  const togglePrimaryRole = (roleCode: string) => {
    setTemplateForm({
      ...templateForm,
      selectedRoles: templateForm.selectedRoles.map((r) => ({
        ...r,
        is_primary: r.role_code === roleCode ? !r.is_primary : false,
      })),
    });
  };

  const saveTemplate = async () => {
    if (!templateForm.name.trim()) {
      toast({ title: "Lỗi", description: "Vui lòng nhập tên template", variant: "destructive" });
      return;
    }
    if (templateForm.selectedRoles.length === 0) {
      toast({ title: "Lỗi", description: "Vui lòng chọn ít nhất một role", variant: "destructive" });
      return;
    }

    try {
      const data = {
        name: templateForm.name.trim(),
        description: templateForm.description.trim() || null,
        is_public: templateForm.is_public,
        template_data: templateForm.selectedRoles,
      };

      if (editingTemplate) {
        const { error } = await supabase.from("role_templates").update(data).eq("id", editingTemplate.id);
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã cập nhật template" });
      } else {
        const { error } = await supabase.from("role_templates").insert(data);
        if (error) throw error;
        toast({ title: "Thành công", description: "Đã tạo template mới" });
      }

      setTemplateDialog(false);
      fetchData();
    } catch (error) {
      console.error("Error saving template:", error);
      toast({ title: "Lỗi", description: "Không thể lưu template", variant: "destructive" });
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa template này?")) return;
    try {
      const { error } = await supabase.from("role_templates").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã xóa template" });
      fetchData();
    } catch (error) {
      console.error("Error deleting template:", error);
      toast({ title: "Lỗi", description: "Không thể xóa template", variant: "destructive" });
    }
  };

  // ==================== EXPORT / IMPORT ====================
  const exportSettings = async () => {
    try {
      const exportData = {
        version: "1.0",
        exportedAt: new Date().toISOString(),
        roles,
        roleGroups,
        templates,
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `role-settings-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Thành công", description: "Đã xuất cài đặt ra file JSON" });
    } catch (error) {
      console.error("Error exporting:", error);
      toast({ title: "Lỗi", description: "Không thể xuất cài đặt", variant: "destructive" });
    }
  };

  const importSettings = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data.version) throw new Error("Invalid file format");

      let importedRoles = 0;
      let importedTemplates = 0;

      // Import roles
      if (data.roles?.length) {
        for (const role of data.roles) {
          const { error } = await supabase.from("roles").upsert(
            { code: role.code, name: role.name, description: role.description, color: role.color, permissions: role.permissions },
            { onConflict: "code" }
          );
          if (!error) importedRoles++;
        }
      }

      // Import templates
      if (data.templates?.length) {
        for (const template of data.templates) {
          const { error } = await supabase.from("role_templates").upsert(
            { id: template.id, name: template.name, description: template.description, is_public: template.is_public, template_data: template.template_data },
            { onConflict: "id" }
          );
          if (!error) importedTemplates++;
        }
      }

      toast({ title: "Thành công", description: `Đã import ${importedRoles} roles, ${importedTemplates} templates` });
      fetchData();
    } catch (error) {
      console.error("Error importing:", error);
      toast({ title: "Lỗi", description: "File không hợp lệ", variant: "destructive" });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportSettings}>
            <Download className="w-4 h-4 mr-2" />
            Export JSON
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" />
            Import JSON
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={importSettings} className="hidden" />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Roles ({roles.length})
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <FileJson className="w-4 h-4" />
            Templates ({templates.length})
          </TabsTrigger>
        </TabsList>

        {/* ROLES TAB */}
        <TabsContent value="roles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Quản lý Roles</CardTitle>
              <Button onClick={openCreateRoleDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Tạo Role
              </Button>
            </CardHeader>
            <CardContent>
              {roles.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Chưa có role nào</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã</TableHead>
                        <TableHead>Tên</TableHead>
                        <TableHead>Mô tả</TableHead>
                        <TableHead>Nhóm</TableHead>
                        <TableHead>Màu</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {roles.map((role) => {
                        const group = roleGroups.find((g) => g.id === role.role_group_id);
                        return (
                          <TableRow key={role.code}>
                            <TableCell className="font-mono text-sm">{role.code}</TableCell>
                            <TableCell className="font-medium">{role.name}</TableCell>
                            <TableCell className="text-gray-500 max-w-xs truncate">{role.description || "-"}</TableCell>
                            <TableCell>{group?.name || "-"}</TableCell>
                            <TableCell>
                              <div className="w-6 h-6 rounded" style={{ backgroundColor: role.color || "#ccc" }} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="ghost" size="sm" onClick={() => openEditRoleDialog(role)}>
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => deleteRole(role.code)}>
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TEMPLATES TAB */}
        <TabsContent value="templates">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Role Templates</CardTitle>
              <Button onClick={openCreateTemplateDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Tạo Template
              </Button>
            </CardHeader>
            <CardContent>
              {templates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileJson className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Chưa có template nào</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tên</TableHead>
                        <TableHead>Mô tả</TableHead>
                        <TableHead>Roles</TableHead>
                        <TableHead>Public</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {templates.map((template) => (
                        <TableRow key={template.id}>
                          <TableCell className="font-medium">{template.name}</TableCell>
                          <TableCell className="text-gray-500 max-w-xs truncate">{template.description || "-"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {template.template_data.slice(0, 3).map((rd) => {
                                const role = roles.find((r) => r.code === rd.role_code);
                                return (
                                  <Badge key={rd.role_code} variant={rd.is_primary ? "default" : "secondary"} className="text-xs">
                                    {role?.name || rd.role_code}
                                    {rd.is_primary && " ★"}
                                  </Badge>
                                );
                              })}
                              {template.template_data.length > 3 && (
                                <Badge variant="outline" className="text-xs">+{template.template_data.length - 3}</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={template.is_public ? "default" : "outline"}>
                              {template.is_public ? "Public" : "Private"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm" onClick={() => openEditTemplateDialog(template)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => deleteTemplate(template.id)}>
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ROLE DIALOG */}
      <Dialog open={roleDialog} onOpenChange={setRoleDialog}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRole ? "Sửa Role" : "Tạo Role mới"}</DialogTitle>
            <DialogDescription>Cấu hình role và permissions chi tiết</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mã Role *</Label>
                <Input
                  value={roleForm.code}
                  onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })}
                  placeholder="vd: hr_manager"
                  disabled={!!editingRole}
                />
              </div>
              <div className="space-y-2">
                <Label>Tên hiển thị *</Label>
                <Input
                  value={roleForm.name}
                  onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                  placeholder="vd: HR Manager"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Mô tả</Label>
              <Textarea
                value={roleForm.description}
                onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                placeholder="Mô tả về role này..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nhóm quyền</Label>
                <Select value={roleForm.role_group_id || "none"} onValueChange={(v) => setRoleForm({ ...roleForm, role_group_id: v === "none" ? "" : v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn nhóm..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">-- Không chọn --</SelectItem>
                    {roleGroups.map((g) => (
                      <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Màu</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={roleForm.color}
                    onChange={(e) => setRoleForm({ ...roleForm, color: e.target.value })}
                    className="w-16 h-10 p-1"
                  />
                  <Input value={roleForm.color} onChange={(e) => setRoleForm({ ...roleForm, color: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Permissions Grid */}
            <div className="space-y-2">
              <Label>Phân quyền chi tiết</Label>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="w-40">Module</TableHead>
                      <TableHead className="text-center">Tất cả</TableHead>
                      {["view", "add", "edit", "delete", "export", "import", "status_change", "role_change", "settings", "admin_features"].map((a) => (
                        <TableHead key={a} className="text-center text-xs">{a}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PERMISSION_MODULES.map((mod) => (
                      <TableRow key={mod.key}>
                        <TableCell className="font-medium">{mod.label}</TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={mod.actions.every((a) => roleForm.permissions[mod.key]?.[a])}
                            onCheckedChange={() => toggleAllModulePermissions(mod.key, mod.actions)}
                          />
                        </TableCell>
                        {["view", "add", "edit", "delete", "export", "import", "status_change", "role_change", "settings", "admin_features"].map((action) => (
                          <TableCell key={action} className="text-center">
                            {mod.actions.includes(action) ? (
                              <Checkbox
                                checked={!!roleForm.permissions[mod.key]?.[action]}
                                onCheckedChange={() => togglePermission(mod.key, action)}
                              />
                            ) : (
                              <span className="text-gray-300">-</span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialog(false)}>Hủy</Button>
            <Button onClick={saveRole}>{editingRole ? "Cập nhật" : "Tạo mới"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TEMPLATE DIALOG */}
      <Dialog open={templateDialog} onOpenChange={setTemplateDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? "Sửa Template" : "Tạo Template mới"}</DialogTitle>
            <DialogDescription>Tạo bộ quyền mẫu để áp dụng nhanh cho người dùng</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tên Template *</Label>
              <Input
                value={templateForm.name}
                onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                placeholder="VD: HR Manager Template"
              />
            </div>
            <div className="space-y-2">
              <Label>Mô tả</Label>
              <Textarea
                value={templateForm.description}
                onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
                placeholder="Mô tả..."
                rows={2}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={templateForm.is_public}
                onCheckedChange={(checked) => setTemplateForm({ ...templateForm, is_public: checked })}
              />
              <Label>Public (mọi người có thể sử dụng)</Label>
            </div>
            <div className="space-y-2">
              <Label>Chọn Roles *</Label>
              <div className="border rounded-lg p-4 space-y-3 max-h-64 overflow-y-auto">
                {roles.map((role) => {
                  const isSelected = templateForm.selectedRoles.some((r) => r.role_code === role.code);
                  const isPrimary = templateForm.selectedRoles.find((r) => r.role_code === role.code)?.is_primary;
                  return (
                    <div key={role.code} className="flex items-center justify-between p-2 rounded hover:bg-gray-50">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={isSelected} onCheckedChange={() => toggleRoleSelection(role.code)} />
                        <div>
                          <p className="font-medium">{role.name}</p>
                          <p className="text-xs text-gray-500">{role.code}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <Button variant={isPrimary ? "default" : "outline"} size="sm" onClick={() => togglePrimaryRole(role.code)}>
                          {isPrimary ? "★ Primary" : "Set Primary"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
              {templateForm.selectedRoles.length > 0 && (
                <p className="text-sm text-gray-500">Đã chọn: {templateForm.selectedRoles.length} roles</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setTemplateDialog(false)}>Hủy</Button>
            <Button onClick={saveTemplate}>{editingTemplate ? "Cập nhật" : "Tạo mới"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RoleSettingsManagement;
