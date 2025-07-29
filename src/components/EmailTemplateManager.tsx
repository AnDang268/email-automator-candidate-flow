import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit, Trash2, Save, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EmailTemplate } from "@/types/database";
import { useToast } from "@/hooks/use-toast";

export function EmailTemplateManager() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isEditingInProgress, setIsEditingInProgress] = useState(false);
  const isEditingRef = useRef(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    template_name: '',
    template_code: '',
    subject_template: '',
    body_template: '',
    is_active: true,
  });

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching email templates...');
      
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      console.log('Templates fetched:', data);
      setTemplates(data || []);
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách template",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const resetForm = useCallback(() => {
    setFormData({
      template_name: '',
      template_code: '',
      subject_template: '',
      body_template: '',
      is_active: true,
    });
  }, []);

  const handleCreate = async () => {
    try {
      const { error } = await supabase
        .from('email_templates')
        .insert([formData]);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Tạo mẫu email mới thành công.",
      });

      resetForm();
      setIsCreateDialogOpen(false);
      fetchTemplates();
    } catch (error: any) {
      console.error('Error creating template:', error);
      toast({
        title: "Lỗi tạo mẫu",
        description: error.message || "Không thể tạo mẫu email mới.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = useCallback((template: EmailTemplate) => {
    if (isEditingInProgress || isEditDialogOpen || isEditingRef.current) return;
    
    // Use flushSync to batch all state updates and prevent flickering
    isEditingRef.current = true;
    flushSync(() => {
      setIsEditingInProgress(true);
      setEditingTemplate(template);
      setFormData({
        template_name: template.template_name,
        template_code: template.template_code,
        subject_template: template.subject_template,
        body_template: template.body_template,
        is_active: template.is_active,
      });
      setIsEditDialogOpen(true);
      setIsEditingInProgress(false);
    });
    isEditingRef.current = false;
  }, [isEditingInProgress, isEditDialogOpen]);

  const handleUpdate = useCallback(async () => {
    if (!editingTemplate) return;

    try {
      const { error } = await supabase
        .from('email_templates')
        .update(formData)
        .eq('id', editingTemplate.id);

      if (error) throw error;

      // Optimistically update the templates state instead of refetching
      setTemplates(prevTemplates => prevTemplates.map(template => 
        template.id === editingTemplate.id 
          ? { 
              ...template, 
              template_name: formData.template_name,
              template_code: formData.template_code,
              subject_template: formData.subject_template,
              body_template: formData.body_template,
              is_active: formData.is_active,
              updated_at: new Date().toISOString() 
            }
          : template
      ));

      toast({
        title: "Thành công",
        description: "Cập nhật mẫu email thành công.",
      });

      handleCloseEditDialog();
    } catch (error: any) {
      console.error('Error updating template:', error);
      toast({
        title: "Lỗi cập nhật",
        description: error.message || "Không thể cập nhật mẫu email.",
        variant: "destructive",
      });
    }
  }, [editingTemplate, formData, toast]);

  const handleCloseEditDialog = useCallback(() => {
    // Batch all state cleanup to prevent flickering
    flushSync(() => {
      setIsEditDialogOpen(false);
      setEditingTemplate(null);
      setIsEditingInProgress(false);
      isEditingRef.current = false;
      resetForm();
    });
  }, [resetForm]);

  const handleCloseCreateDialog = useCallback(() => {
    setIsCreateDialogOpen(false);
    resetForm();
  }, [resetForm]);

  const handleDelete = async (template: EmailTemplate) => {
    if (!confirm('Bạn có chắc chắn muốn xóa mẫu email này?')) return;

    try {
      const { error } = await supabase
        .from('email_templates')
        .delete()
        .eq('id', template.id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Xóa mẫu email thành công.",
      });

      fetchTemplates();
    } catch (error: any) {
      console.error('Error deleting template:', error);
      toast({
        title: "Lỗi xóa mẫu",
        description: error.message || "Không thể xóa mẫu email.",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async (template: EmailTemplate, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('email_templates')
        .update({ is_active: isActive })
        .eq('id', template.id);

      if (error) throw error;

      // Optimistically update the templates state instead of refetching
      setTemplates(prevTemplates => prevTemplates.map(t => 
        t.id === template.id 
          ? { ...t, is_active: isActive, updated_at: new Date().toISOString() }
          : t
      ));

      toast({
        title: "Thành công",
        description: `${isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} mẫu email thành công.`,
      });
    } catch (error: any) {
      console.error('Error toggling template status:', error);
      toast({
        title: "Lỗi cập nhật",
        description: "Không thể thay đổi trạng thái mẫu email.",
        variant: "destructive",
      });
    }
  };

  const TemplateDialog = ({ isEdit = false }: { isEdit?: boolean }) => (
    <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Sửa mẫu email' : 'Tạo mẫu email mới'}</DialogTitle>
        <DialogDescription>
          {isEdit ? 'Chỉnh sửa thông tin mẫu email' : 'Tạo mẫu email mới cho hệ thống'}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        <div className="grid gap-2">
          <Label htmlFor="template_name">Tên mẫu</Label>
          <Input
            id="template_name"
            value={formData.template_name}
            onChange={(e) => setFormData(prev => ({ ...prev, template_name: e.target.value }))}
            placeholder="VD: Thư mời phỏng vấn"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="template_code">Mã mẫu</Label>
          <Input
            id="template_code"
            value={formData.template_code}
            onChange={(e) => setFormData(prev => ({ ...prev, template_code: e.target.value }))}
            placeholder="VD: TEMPLATE_INTERVIEW_INVITATION"
            disabled={isEdit}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="subject_template">Tiêu đề email</Label>
          <Input
            id="subject_template"
            value={formData.subject_template}
            onChange={(e) => setFormData(prev => ({ ...prev, subject_template: e.target.value }))}
            placeholder="VD: Thư mời phỏng vấn - {{position}}"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="body_template">Nội dung email</Label>
          <Textarea
            id="body_template"
            value={formData.body_template}
            onChange={(e) => setFormData(prev => ({ ...prev, body_template: e.target.value }))}
            placeholder="Nhập nội dung email (có thể sử dụng {{variable}} để thay thế động)"
            rows={8}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
          />
          <Label htmlFor="is_active">Kích hoạt mẫu</Label>
        </div>
      </div>

      <div className="flex justify-end space-x-2">
        <Button 
          variant="outline" 
          onClick={isEdit ? handleCloseEditDialog : handleCloseCreateDialog}
        >
          <X className="h-4 w-4 mr-2" />
          Hủy
        </Button>
        <Button onClick={isEdit ? handleUpdate : handleCreate}>
          <Save className="h-4 w-4 mr-2" />
          {isEdit ? 'Cập nhật' : 'Tạo mẫu'}
        </Button>
      </div>
    </DialogContent>
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Quản lý mẫu email</CardTitle>
            <CardDescription>
              Tạo và quản lý các mẫu email tự động cho hệ thống
            </CardDescription>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Tạo mẫu mới
              </Button>
            </DialogTrigger>
            <TemplateDialog />
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="text-center py-8">Đang tải...</div>
        ) : templates.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Chưa có mẫu email nào. Tạo mẫu đầu tiên!
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên mẫu</TableHead>
                <TableHead>Mã mẫu</TableHead>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead>Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates.map((template) => (
                <TableRow key={template.id}>
                  <TableCell className="font-medium">{template.template_name}</TableCell>
                  <TableCell>
                    <code className="text-sm bg-muted px-1 py-0.5 rounded">
                      {template.template_code}
                    </code>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {template.subject_template}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={template.is_active}
                        onCheckedChange={(checked) => handleToggleActive(template, checked)}
                      />
                      <Badge variant={template.is_active ? "default" : "secondary"}>
                        {template.is_active ? 'Hoạt động' : 'Vô hiệu'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(template.created_at || '').toLocaleDateString('vi-VN')}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isEditDialogOpen || isEditingInProgress}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleEdit(template);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(template)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Edit Dialog */}
      <Dialog 
        open={isEditDialogOpen} 
        onOpenChange={(open) => {
          if (!open) {
            handleCloseEditDialog();
          }
        }}
      >
        <TemplateDialog isEdit={true} />
      </Dialog>
    </Card>
  );
}