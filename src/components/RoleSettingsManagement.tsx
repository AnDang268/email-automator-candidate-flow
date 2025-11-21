import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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
  Copy,
  RefreshCw,
} from "lucide-react";

interface Role {
  code: string;
  name: string;
  description: string;
  permissions: Record<string, boolean | string>;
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

const RoleSettingsManagement: React.FC = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  // Data
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleGroups, setRoleGroups] = useState<RoleGroup[]>([]);
  const [templates, setTemplates] = useState<RoleTemplate[]>([]);

  // Dialog states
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
            template_data: Array.isArray(t.template_data)
              ? t.template_data
              : [],
          })) as RoleTemplate[]
        );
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
    fetchData();
  }, [fetchData]);

  // Open create template dialog
  const openCreateDialog = () => {
    setEditingTemplate(null);
    setTemplateForm({
      name: "",
      description: "",
      is_public: true,
      selectedRoles: [],
    });
    setTemplateDialog(true);
  };

  // Open edit template dialog
  const openEditDialog = (template: RoleTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      description: template.description || "",
      is_public: template.is_public ?? true,
      selectedRoles: template.template_data || [],
    });
    setTemplateDialog(true);
  };

  // Toggle role selection
  const toggleRoleSelection = (roleCode: string) => {
    const exists = templateForm.selectedRoles.find(
      (r) => r.role_code === roleCode
    );
    if (exists) {
      setTemplateForm({
        ...templateForm,
        selectedRoles: templateForm.selectedRoles.filter(
          (r) => r.role_code !== roleCode
        ),
      });
    } else {
      setTemplateForm({
        ...templateForm,
        selectedRoles: [
          ...templateForm.selectedRoles,
          { role_code: roleCode, is_primary: false },
        ],
      });
    }
  };

  // Toggle primary role
  const togglePrimaryRole = (roleCode: string) => {
    setTemplateForm({
      ...templateForm,
      selectedRoles: templateForm.selectedRoles.map((r) => ({
        ...r,
        is_primary: r.role_code === roleCode ? !r.is_primary : false,
      })),
    });
  };

  // Save template
  const saveTemplate = async () => {
    if (!templateForm.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên template",
        variant: "destructive",
      });
      return;
    }

    if (templateForm.selectedRoles.length === 0) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn ít nhất một role",
        variant: "destructive",
      });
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
        const { error } = await supabase
          .from("role_templates")
          .update(data)
          .eq("id", editingTemplate.id);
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
      toast({
        title: "Lỗi",
        description: "Không thể lưu template",
        variant: "destructive",
      });
    }
  };

  // Delete template
  const deleteTemplate = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa template này?")) return;

    try {
      const { error } = await supabase
        .from("role_templates")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Thành công", description: "Đã xóa template" });
      fetchData();
    } catch (error) {
      console.error("Error deleting template:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa template",
        variant: "destructive",
      });
    }
  };

  // Export settings
  const exportSettings = async () => {
    try {
      const exportData = {
        version: "1.0",
        exportedAt: new Date().toISOString(),
        roles: roles,
        roleGroups: roleGroups,
        templates: templates,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `role-settings-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: "Thành công",
        description: "Đã xuất cài đặt ra file JSON",
      });
    } catch (error) {
      console.error("Error exporting:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xuất cài đặt",
        variant: "destructive",
      });
    }
  };

  // Import settings
  const importSettings = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.version || !data.templates) {
        throw new Error("Invalid file format");
      }

      // Import templates
      let imported = 0;
      for (const template of data.templates) {
        const { error } = await supabase.from("role_templates").upsert(
          {
            id: template.id,
            name: template.name,
            description: template.description,
            is_public: template.is_public,
            template_data: template.template_data,
          },
          { onConflict: "id" }
        );
        if (!error) imported++;
      }

      toast({
        title: "Thành công",
        description: `Đã import ${imported} templates`,
      });
      fetchData();
    } catch (error) {
      console.error("Error importing:", error);
      toast({
        title: "Lỗi",
        description: "File không hợp lệ hoặc không thể import",
        variant: "destructive",
      });
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Button onClick={openCreateDialog}>
            <Plus className="w-4 h-4 mr-2" />
            Tạo Template
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportSettings}>
            <Download className="w-4 h-4 mr-2" />
            Export JSON
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" />
            Import JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={importSettings}
            className="hidden"
          />
        </div>
      </div>

      {/* Templates Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileJson className="w-5 h-5" />
            Role Templates ({templates.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {templates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileJson className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Chưa có template nào</p>
              <Button className="mt-4" onClick={openCreateDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Tạo template đầu tiên
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên Template</TableHead>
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
                      <TableCell className="text-gray-500 max-w-xs truncate">
                        {template.description || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {template.template_data.slice(0, 3).map((rd) => {
                            const role = roles.find((r) => r.code === rd.role_code);
                            return (
                              <Badge
                                key={rd.role_code}
                                variant={rd.is_primary ? "default" : "secondary"}
                                className="text-xs"
                              >
                                {role?.name || rd.role_code}
                                {rd.is_primary && " ★"}
                              </Badge>
                            );
                          })}
                          {template.template_data.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{template.template_data.length - 3}
                            </Badge>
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
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(template)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteTemplate(template.id)}
                          >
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

      {/* Available Roles Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách Roles có sẵn</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <Badge key={role.code} variant="outline">
                {role.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Template Dialog */}
      <Dialog open={templateDialog} onOpenChange={setTemplateDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? "Sửa Template" : "Tạo Template mới"}
            </DialogTitle>
            <DialogDescription>
              Tạo bộ quyền mẫu để áp dụng nhanh cho người dùng
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tên Template *</Label>
              <Input
                value={templateForm.name}
                onChange={(e) =>
                  setTemplateForm({ ...templateForm, name: e.target.value })
                }
                placeholder="VD: HR Manager Template"
              />
            </div>

            <div className="space-y-2">
              <Label>Mô tả</Label>
              <Textarea
                value={templateForm.description}
                onChange={(e) =>
                  setTemplateForm({ ...templateForm, description: e.target.value })
                }
                placeholder="Mô tả về template này..."
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                checked={templateForm.is_public}
                onCheckedChange={(checked) =>
                  setTemplateForm({ ...templateForm, is_public: checked })
                }
              />
              <Label>Public (mọi người có thể sử dụng)</Label>
            </div>

            <div className="space-y-2">
              <Label>Chọn Roles *</Label>
              <div className="border rounded-lg p-4 space-y-3 max-h-64 overflow-y-auto">
                {roles.map((role) => {
                  const isSelected = templateForm.selectedRoles.some(
                    (r) => r.role_code === role.code
                  );
                  const isPrimary = templateForm.selectedRoles.find(
                    (r) => r.role_code === role.code
                  )?.is_primary;

                  return (
                    <div
                      key={role.code}
                      className="flex items-center justify-between p-2 rounded hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleRoleSelection(role.code)}
                        />
                        <div>
                          <p className="font-medium">{role.name}</p>
                          <p className="text-xs text-gray-500">{role.code}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <Button
                          variant={isPrimary ? "default" : "outline"}
                          size="sm"
                          onClick={() => togglePrimaryRole(role.code)}
                        >
                          {isPrimary ? "★ Primary" : "Set Primary"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
              {templateForm.selectedRoles.length > 0 && (
                <p className="text-sm text-gray-500">
                  Đã chọn: {templateForm.selectedRoles.length} roles
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setTemplateDialog(false)}>
              Hủy
            </Button>
            <Button onClick={saveTemplate}>
              {editingTemplate ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RoleSettingsManagement;
