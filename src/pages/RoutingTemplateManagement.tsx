/**
 * 🎯 Routing Template Management Page
 *
 * Admin page to manage interview routing templates
 * - View all routing templates
 * - Create new templates
 * - Edit existing templates
 * - Delete templates (with warning)
 * - Manage interview rounds within templates
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Building2,
  List,
  Loader2,
  AlertTriangle
} from 'lucide-react';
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
import { CreateRoutingTemplateDialog } from '@/components/routing-templates/CreateRoutingTemplateDialog';
import { EditRoutingTemplateDialog } from '@/components/routing-templates/EditRoutingTemplateDialog';
import type { RoutingTemplate } from '@/services/routingTemplateService';

interface TemplateWithStats extends RoutingTemplate {
  rounds_count?: number;
  candidates_count?: number;
  department_name?: string;
}

export default function RoutingTemplateManagement() {
  const [templates, setTemplates] = useState<TemplateWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateWithStats | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<TemplateWithStats | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      console.log('📊 Loading routing templates...');

      // Get templates with department names
      const { data: templatesData, error: templatesError } = await supabase
        .from('routing_templates')
        .select(`
          *,
          departments!routing_templates_department_id_fkey (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false });

      if (templatesError) throw templatesError;

      // Get rounds count for each template
      const { data: roundsData, error: roundsError } = await supabase
        .from('interview_routing_rules')
        .select('routing_template_id, id')
        .eq('is_active', true);

      if (roundsError) throw roundsError;

      // Get candidates count for each template
      const { data: candidatesData, error: candidatesError } = await supabase
        .from('candidates')
        .select('routing_template_id, id');

      if (candidatesError) throw candidatesError;

      // Combine data
      const templatesWithStats: TemplateWithStats[] = (templatesData || []).map(template => {
        const roundsCount = roundsData?.filter(r => r.routing_template_id === template.id).length || 0;
        const candidatesCount = candidatesData?.filter(c => c.routing_template_id === template.id).length || 0;
        const departmentName = (template.departments as any)?.name || null;

        return {
          ...template,
          rounds_count: roundsCount,
          candidates_count: candidatesCount,
          department_name: departmentName
        };
      });

      setTemplates(templatesWithStats);
      console.log('✅ Loaded', templatesWithStats.length, 'routing templates');
    } catch (error) {
      console.error('❌ Error loading templates:', error);
      toast.error('Không thể tải danh sách routing templates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!templateToDelete) return;

    try {
      console.log('🗑️ Deleting template:', templateToDelete.id);

      // Check if template is being used
      if (templateToDelete.candidates_count && templateToDelete.candidates_count > 0) {
        toast.error(
          `Không thể xóa! Template này đang được sử dụng bởi ${templateToDelete.candidates_count} ứng viên.`,
          { duration: 5000 }
        );
        setTemplateToDelete(null);
        return;
      }

      const { error } = await supabase
        .from('routing_templates')
        .delete()
        .eq('id', templateToDelete.id);

      if (error) throw error;

      toast.success('Đã xóa routing template');
      loadTemplates();
    } catch (error) {
      console.error('❌ Error deleting template:', error);
      toast.error('Không thể xóa routing template');
    } finally {
      setTemplateToDelete(null);
    }
  };

  const handleDeactivate = async (template: TemplateWithStats) => {
    try {
      const { error } = await supabase
        .from('routing_templates')
        .update({ is_active: !template.is_active })
        .eq('id', template.id);

      if (error) throw error;

      toast.success(template.is_active ? 'Đã vô hiệu hóa template' : 'Đã kích hoạt template');
      loadTemplates();
    } catch (error) {
      console.error('❌ Error updating template:', error);
      toast.error('Không thể cập nhật trạng thái');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Đang tải routing templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Routing Templates</h1>
          <p className="text-muted-foreground mt-1">
            Cấu hình quy trình phỏng vấn cho từng phòng ban
          </p>
        </div>
        <Button onClick={() => setIsCreating(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Tạo Template Mới
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tổng Templates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{templates.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Templates Đang Hoạt Động
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {templates.filter(t => t.is_active).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tổng Vòng Phỏng Vấn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {templates.reduce((sum, t) => sum + (t.rounds_count || 0), 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Templates List */}
      <div className="grid grid-cols-1 gap-4">
        {templates.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <List className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Chưa có routing template</h3>
              <p className="text-muted-foreground text-center mb-4">
                Tạo routing template đầu tiên để cấu hình quy trình phỏng vấn
              </p>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Tạo Template Mới
              </Button>
            </CardContent>
          </Card>
        ) : (
          templates.map((template) => (
            <Card key={template.id} className={!template.is_active ? 'opacity-60' : ''}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CardTitle>{template.name}</CardTitle>
                      {!template.is_active && (
                        <Badge variant="secondary">Vô hiệu hóa</Badge>
                      )}
                      {template.department_id === null && (
                        <Badge variant="outline">Mặc định</Badge>
                      )}
                    </div>
                    <CardDescription>{template.description}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTemplate(template);
                        setIsEditing(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeactivate(template)}
                    >
                      {template.is_active ? 'Vô hiệu hóa' : 'Kích hoạt'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTemplateToDelete(template)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4 text-sm">
                  {template.department_name && (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Phòng ban:</span>
                      <Badge variant="outline">{template.department_name}</Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <List className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Số vòng:</span>
                    <Badge>{template.rounds_count || 0} vòng</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Ứng viên đang dùng:</span>
                    <Badge variant="secondary">{template.candidates_count || 0}</Badge>
                  </div>
                  {template.position_pattern && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Pattern:</span>
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                        {template.position_pattern}
                      </code>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Create Dialog */}
      <CreateRoutingTemplateDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        onSuccess={() => {
          setIsCreating(false);
          loadTemplates();
        }}
      />

      {/* Edit Dialog */}
      {selectedTemplate && (
        <EditRoutingTemplateDialog
          open={isEditing}
          onOpenChange={setIsEditing}
          template={selectedTemplate}
          onSuccess={() => {
            setIsEditing(false);
            setSelectedTemplate(null);
            loadTemplates();
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!templateToDelete} onOpenChange={(open) => !open && setTemplateToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Xác nhận xóa Routing Template
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn xóa template "{templateToDelete?.name}"?
              {templateToDelete?.candidates_count && templateToDelete.candidates_count > 0 ? (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 font-semibold">
                    ⚠️ Không thể xóa! Template này đang được sử dụng bởi {templateToDelete.candidates_count} ứng viên.
                  </p>
                  <p className="text-red-600 text-sm mt-1">
                    Vui lòng chuyển ứng viên sang template khác trước khi xóa.
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm">
                    Tất cả các vòng phỏng vấn trong template này cũng sẽ bị xóa.
                    Hành động này không thể hoàn tác.
                  </p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={templateToDelete?.candidates_count && templateToDelete.candidates_count > 0}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
