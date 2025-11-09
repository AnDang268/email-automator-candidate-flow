import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Check,
  Code,
  Eye,
  FileText,
  Search,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeEmailHTML } from "@/utils/htmlSanitizer";
import { EmailTemplate } from "@/types/database";
import { useToast } from "@/hooks/use-toast";
import {
  getEmailTemplateContent,
  getEmailSubjectTemplate,
  getEmailTemplateHTML,
} from "@/utils/emailTemplateContent";

type EditingState = {
  id: string;
  data: {
    template_code?: string;
    template_name?: string;
    subject?: string;
    subject_template?: string;
    content?: string;
    body_template?: string;
    is_active: boolean;
  };
};

// Utility functions for converting between plaintext and HTML
const convertPlaintextToHTML = (plaintext: string): string => {
  try {
    if (!plaintext || typeof plaintext !== 'string') return "";

    let html = plaintext;

    // BULLETPROOF CLEANUP - Fix all template issues at runtime

    // 1. Remove any existing HTML tags completely
    html = html.replace(/<[^>]*>/g, '');

    // 2. COMPREHENSIVE "Liên hệ" REMOVAL - ALL patterns
    html = html.replace(/\r?\n\r?\nLiên hệ:[\s\S]*$/g, ''); // At end with line breaks
    html = html.replace(/\r?\nLiên hệ:[\s\S]*$/g, ''); // At end with single break
    html = html.replace(/Liên hệ:[\s\S]*$/g, ''); // At very end
    html = html.replace(/Liên hệ:[^}]*nhansu@kienthanhtin\.com[^}]*www\.kienthanhtin\.com/g, ''); // Full contact section
    html = html.replace(/Liên hệ:[^}]*Email:[^}]*Điện thoại:[^}]*Website:[^}]*/g, ''); // Contact with pipes

    // 3. Fix wrong contact variables and info
    html = html.replace(/{{contactPerson}}\s*–\s*{{contactPhone}}/g, 'Trần Thùy Ngọc – 0919 534 349');
    html = html.replace(/Hr Team\s*–\s*0123456789/g, 'Trần Thùy Ngọc – 0919 534 349');
    html = html.replace(/{{interviewLocation}}/g, '66 An Dương Vương, P. An Lạc, TP. HCM');

    // 4. Remove ALL separator lines and decorations
    html = html.replace(/^[═\-_*]+$/gm, '');
    html = html.replace(/^[│┌┐└┘├┤┬┴┼]+$/gm, '');

    // 5. Normalize line breaks
    html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

    // 6. Auto-bold ALL variables {{}} per hr_email_rules_updated.md
    html = html.replace(/\{\{([^}]+)\}\}/g, '<strong>{{$1}}</strong>');

    // 7. Bold other important text but remove ** markers
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 8. Bold company name when it appears
    html = html.replace(/(Công ty TNHH Kiên Thành Tín|CÔNG TY TNHH KIÊN THÀNH TÍN|Kiên Thành Tín)/g, '<strong>$1</strong>');

    // 9. Convert to simple HTML with natural line breaks
    html = html
      .replace(/\n\n/g, '<br><br>')  // Double line breaks for paragraphs
      .replace(/\n/g, '<br>');       // Single line breaks

    // 10. Enhanced signature replacement with NEW KTT RED LOGO and full-width natural layout
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN<\/strong>)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/logo-ktt-do.png" alt="Kiên Thành Tín Logo" style="width: 80px; color: #000000;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000000 !important;"><strong style="color: #000000 !important;">Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong style="color: #000000 !important;">0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #000000 !important; text-decoration: underline;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong style="color: #000000 !important;">CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // Also match the plain text version
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/logo-ktt-do.png" alt="Kiên Thành Tín Logo" style="width: 80px; color: #000000;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000000 !important;"><strong style="color: #000000 !important;">Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong style="color: #000000 !important;">0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #000000 !important; text-decoration: underline;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong style="color: #000000 !important;">CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // 11. FINAL "Liên hệ" cleanup after HTML conversion
    html = html.replace(/<br><br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/<br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:<br>[\s\S]*$/g, '');

    // 12. Clean up multiple consecutive breaks
    html = html.replace(/(<br>){3,}/g, '<br><br>');

    // 13. Ensure proper bullet point indentation with forced black color
    html = html.replace(/(\s{3})([•-]) (.+)/g, '<div style="margin-left: 20px; color: #000000 !important;">$2 $3</div>');

    // 14. AGGRESSIVE color fixing - Force ALL text to be black
    html = html.replace(/color:\s*[^;!]+;/g, 'color: #000000 !important;');
    html = html.replace(/color:\s*[^;!]+!important;/g, 'color: #000000 !important;');

    // 15. Force black color on all remaining elements
    html = html.replace(/<(strong|span|div|p|td|th|a)([^>]*?)>/g, (match, tag, attrs) => {
      // Remove existing color styles and add black
      const cleanAttrs = attrs.replace(/color:\s*[^;"]+;?/g, '');
      const styleMatch = cleanAttrs.match(/style="([^"]*)"/);
      if (styleMatch) {
        const existingStyle = styleMatch[1];
        const newStyle = `${existingStyle}${existingStyle.endsWith(';') ? '' : ';'} color: #000000 !important;`;
        return `<${tag}${cleanAttrs.replace(/style="[^"]*"/, `style="${newStyle}"`)}>`;
      } else {
        return `<${tag}${cleanAttrs} style="color: #000000 !important;">`;
      }
    });

    // 16. Wrap in natural email layout - NO max-width constraint for mobile-friendly emails
    return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000 !important;">${html}</div>`;
  } catch (error) {
    console.error('Error in convertPlaintextToHTML:', error);
    return `<p>${plaintext}</p>`; // Return simple HTML if conversion fails
  }
};

const convertHTMLToPlaintext = (html: string): string => {
  try {
    if (!html || typeof html !== 'string') return "";
    
    // Remove HTML tags and convert to plaintext
    let plaintext = html
      .replace(/<style[^>]*>.*?<\/style>/gs, '') // Remove style tags
      .replace(/<script[^>]*>.*?<\/script>/gs, '') // Remove script tags
      .replace(/<br\s*\/?>/gi, '\n') // Convert <br> to newlines
      .replace(/<\/p>/gi, '\n\n') // Convert </p> to double newlines
      .replace(/<[^>]*>/g, '') // Remove all HTML tags
      .replace(/&nbsp;/g, ' ') // Replace non-breaking spaces
      .replace(/&amp;/g, '&') // Decode HTML entities
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    // Clean up extra spaces and newlines
    plaintext = plaintext
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');

    return plaintext;
  } catch (error) {
    console.error('Error in convertHTMLToPlaintext:', error);
    return html; // Return original if conversion fails
  }
};

const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

export function EmailTemplateManager() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingInline, setEditingInline] = useState<EditingState | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<string | null>(null);
  
  // Search and pagination states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  
  const { toast } = useToast();

  const [createFormData, setCreateFormData] = useState({
    template_code: "",
    subject: "",
    content: "",
    is_active: true,
  });

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      console.log("Fetching email templates...");

      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      console.log("Templates fetched:", data);
      setTemplates(data || []);
    } catch (error) {
      console.error("Error fetching templates:", error);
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

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const resetCreateForm = useCallback(() => {
    setCreateFormData({
      template_code: "",
      subject: "",
      content: "",
      is_active: true,
    });
  }, []);

  const handleCreate = async () => {
    try {
      // Map form data to database schema
      const templateData = {
        template_code: createFormData.template_code,
        template_name: createFormData.template_code.replace(/_/g, ' '), // Generate name from code
        subject_template: createFormData.subject,
        body_template: createFormData.content,
        category: 'candidate_communication',
        is_active: createFormData.is_active,
      };

      const { error } = await supabase
        .from("email_templates")
        .insert([templateData]);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Tạo mẫu email mới thành công.",
      });

      resetCreateForm();
      setIsCreateDialogOpen(false);
      fetchTemplates();
    } catch (error: unknown) {
      console.error("Error creating template:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi tạo mẫu",
        description: errorMessage || "Không thể tạo mẫu email mới.",
        variant: "destructive",
      });
    }
  };

  const startInlineEdit = (template: EmailTemplate) => {
    console.log('🔧 Starting edit for template:', template);
    setEditingInline({
      id: template.id,
      data: {
        template_code: template.template_code,
        name: template.name,
        subject: template.subject_template, // Map subject_template to subject
        content: template.body_template,    // Map body_template to content
        subject_template: template.subject_template,
        body_template: template.body_template,
        is_active: template.is_active ?? false,
      },
    });
  };

  const cancelInlineEdit = () => {
    setEditingInline(null);
  };

  const saveInlineEdit = async () => {
    if (!editingInline) return;

    try {
      console.log('💾 Saving template update:', editingInline.data);

      // Only send database fields, not UI helper fields
      const dbData = {
        template_code: editingInline.data.template_code,
        name: editingInline.data.name,
        subject_template: editingInline.data.subject_template,
        body_template: editingInline.data.body_template,
        is_active: editingInline.data.is_active,
      };

      const { error } = await supabase
        .from("email_templates")
        .update(dbData)
        .eq("id", editingInline.id);

      if (error) {
        console.error('❌ Database update error:', error);
        throw error;
      }

      // Update local state with database fields only
      setTemplates((prevTemplates) =>
        prevTemplates.map((template) =>
          template.id === editingInline.id
            ? {
                ...template,
                ...dbData,
                updated_at: new Date().toISOString(),
              }
            : template,
        ),
      );

      toast({
        title: "Thành công",
        description: "Cập nhật mẫu email thành công.",
      });

      setEditingInline(null);
    } catch (error: unknown) {
      console.error("Error updating template:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi cập nhật",
        description: errorMessage || "Không thể cập nhật mẫu email.",
        variant: "destructive",
      });
    }
  };

  const updateEditingData = (
    field: keyof EditingState["data"],
    value: string | boolean,
  ) => {
    if (!editingInline) return;

    const updatedData = {
      ...editingInline.data,
      [field]: value,
    };

    // Sync related fields to maintain consistency
    if (field === 'subject') {
      updatedData.subject_template = value as string;
    } else if (field === 'content') {
      updatedData.body_template = value as string;
    } else if (field === 'subject_template') {
      updatedData.subject = value as string;
    } else if (field === 'body_template') {
      updatedData.content = value as string;
    }

    setEditingInline({
      ...editingInline,
      data: updatedData,
    });
  };

  const handleUpdateToHTML = (template: EmailTemplate) => {
    try {
      // First try to get predefined HTML template by code
      let htmlContent = getEmailTemplateHTML(template.template_code);
      const subjectContent = getEmailSubjectTemplate(template.template_code);

      // If no predefined template found, convert current content to HTML
      if (!htmlContent && (template.content || template.body_template)) {
        const currentContent = template.body_template || template.content || "";
        // Convert plaintext to basic HTML
        htmlContent = convertPlaintextToHTML(currentContent);
      }

      // If still no content, try to get from predefined plaintext and convert
      if (!htmlContent) {
        const plaintextContent = getEmailTemplateContent(template.template_code);
        if (plaintextContent) {
          htmlContent = convertPlaintextToHTML(plaintextContent);
        }
      }

      if (htmlContent) {
        setEditingInline({
          id: template.id,
          data: {
            template_code: template.template_code,
            template_name: template.template_name,
            subject_template: subjectContent || template.subject_template || template.subject,
            body_template: htmlContent,
            is_active: template.is_active ?? false,
          },
        });

        toast({
          title: "Đã cập nhật",
          description: "Template đã được cập nhật sang HTML format",
        });
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể chuyển đổi template sang HTML. Template code không tìm thấy.",
          variant: "destructive",
        });
      }
    } catch (error: unknown) {
      console.error("Error updating to HTML:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error during HTML conversion';
      toast({
        title: "Lỗi chuyển đổi HTML",
        description: `Không thể chuyển đổi sang HTML: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const handlePreviewHTML = (template: EmailTemplate) => {
    // First try to get predefined HTML template by code
    let htmlContent = getEmailTemplateHTML(template.template_code);
    
    // If no predefined template, try to use current body_template or content
    if (!htmlContent) {
      const currentContent = template.body_template || template.content || "";
      if (currentContent.includes('<html>') || currentContent.includes('<div>') || currentContent.includes('<p>')) {
        // Already HTML format
        htmlContent = currentContent;
      } else if (currentContent) {
        // Convert plaintext to HTML for preview
        htmlContent = convertPlaintextToHTML(currentContent);
      }
    }

    // If still no content, try to get from predefined plaintext and convert
    if (!htmlContent) {
      const plaintextContent = getEmailTemplateContent(template.template_code);
      if (plaintextContent) {
        htmlContent = convertPlaintextToHTML(plaintextContent);
      }
    }

    if (htmlContent) {
      setPreviewTemplate(htmlContent);
    } else {
      toast({
        title: "Lỗi",
        description: "Không có nội dung để preview",
        variant: "destructive",
      });
    }
  };

  const handleConvertToPlaintext = (template: EmailTemplate) => {
    try {
      // First try to get predefined plaintext template by code
      let plaintextContent = getEmailTemplateContent(template.template_code);
      const subjectContent = getEmailSubjectTemplate(template.template_code);

      // If no predefined template found, convert current content to plaintext
      if (!plaintextContent && (template.content || template.body_template)) {
        const currentContent = template.body_template || template.content || "";
        // Convert HTML to plaintext
        plaintextContent = convertHTMLToPlaintext(currentContent);
      }

      if (plaintextContent) {
        setEditingInline({
          id: template.id,
          data: {
            template_code: template.template_code,
            template_name: template.template_name,
            subject_template: subjectContent || template.subject_template || template.subject,
            body_template: plaintextContent,
            is_active: template.is_active ?? false,
          },
        });

        toast({
          title: "Đã chuyển đổi",
          description: "Template đã được chuyển về plaintext format",
        });
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể chuyển đổi template sang plaintext",
          variant: "destructive",
        });
      }
    } catch (error: unknown) {
      console.error("Error converting to plaintext:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error during conversion';
      toast({
        title: "Lỗi chuyển đổi",
        description: `Không thể chuyển đổi sang plaintext: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (template: EmailTemplate) => {
    if (!confirm("Bạn có chắc chắn muốn xóa mẫu email này?")) return;

    try {
      const { error } = await supabase
        .from("email_templates")
        .delete()
        .eq("id", template.id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Xóa mẫu email thành công.",
      });

      setTemplates((prevTemplates) =>
        prevTemplates.filter((t) => t.id !== template.id),
      );
    } catch (error: unknown) {
      console.error("Error deleting template:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi xóa mẫu",
        description: errorMessage || "Không thể xóa mẫu email.",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async (
    template: EmailTemplate,
    isActive: boolean,
  ) => {
    try {
      const { error } = await supabase
        .from("email_templates")
        .update({ is_active: isActive })
        .eq("id", template.id);

      if (error) throw error;

      // Update local state
      setTemplates((prevTemplates) =>
        prevTemplates.map((t) =>
          t.id === template.id
            ? {
                ...t,
                is_active: isActive,
                updated_at: new Date().toISOString(),
              }
            : t,
        ),
      );

      toast({
        title: "Thành công",
        description: `${isActive ? "Kích hoạt" : "Vô hiệu hóa"} mẫu email thành công.`,
      });
    } catch (error: unknown) {
      console.error("Error toggling template status:", error);
      toast({
        title: "Lỗi cập nhật",
        description: "Không thể thay đổi trạng thái mẫu email.",
        variant: "destructive",
      });
    }
  };

  const CreateTemplateDialog = () => (
    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Tạo mẫu mới
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo mẫu email mới</DialogTitle>
          <DialogDescription>Tạo mẫu email mới cho hệ thống</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="create_template_code">Mã mẫu</Label>
            <Input
              id="create_template_code"
              value={createFormData.template_code}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  template_code: e.target.value,
                }))
              }
              placeholder="VD: TEMPLATE_INTERVIEW_INVITATION"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="create_subject_template">Tiêu đề email</Label>
            <Input
              id="create_subject_template"
              value={createFormData.subject}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  subject: e.target.value,
                }))
              }
              placeholder="VD: Thư mời phỏng vấn - {{position}}"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="create_body_template">Nội dung email</Label>
            <Textarea
              id="create_body_template"
              value={createFormData.content}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  content: e.target.value,
                }))
              }
              placeholder="Nhập nội dung email (có thể sử dụng {{variable}} để thay thế động)"
              rows={8}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="create_is_active"
              checked={createFormData.is_active}
              onCheckedChange={(checked) =>
                setCreateFormData((prev) => ({ ...prev, is_active: checked }))
              }
            />
            <Label htmlFor="create_is_active">Kích hoạt mẫu</Label>
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button
            variant="outline"
            onClick={() => {
              setIsCreateDialogOpen(false);
              resetCreateForm();
            }}
          >
            <X className="h-4 w-4 mr-2" />
            Hủy
          </Button>
          <Button onClick={handleCreate}>
            <Save className="h-4 w-4 mr-2" />
            Tạo mẫu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  // Filter logic
  const filteredTemplates = templates.filter((template) => {
    // Search filter
    const matchesSearch = !searchTerm || 
      template.template_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.template_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.subject?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && template.is_active) ||
      (statusFilter === 'inactive' && !template.is_active);
    
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const paginateData = <T,>(data: T[], page: number, perPage: number = itemsPerPage) => {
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
      hasPrev: page > 1
    };
  };

  const paginatedTemplates = paginateData(filteredTemplates, currentPage);

  return (
    <>
      {/* HTML Preview Dialog */}
      {previewTemplate && (
        <Dialog
          open={!!previewTemplate}
          onOpenChange={() => setPreviewTemplate(null)}
        >
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Preview Email Template</DialogTitle>
              <DialogDescription>
                Xem trước template email HTML
              </DialogDescription>
            </DialogHeader>
            <div className="border rounded-lg overflow-hidden">
              <div
                dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(previewTemplate) }}
                className="max-h-96 overflow-y-auto"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setPreviewTemplate(null)}
              >
                Đóng
              </Button>
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(previewTemplate);
                  toast({
                    title: "Đã copy",
                    description: "HTML đã được copy vào clipboard",
                  });
                }}
              >
                Copy HTML
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Quản lý mẫu email</CardTitle>
              <CardDescription>
                Tạo và quản lý các mẫu email tự động cho hệ thống. Nhấn vào tên
                mẫu để chỉnh sửa nhanh.
              </CardDescription>
            </div>
            <CreateTemplateDialog />
          </div>
        </CardHeader>

        <CardContent>
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Input
                  placeholder="Tìm kiếm template code, tên mẫu..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('all')}
                className="min-h-[40px]"
              >
                Tất cả ({templates.length})
              </Button>
              <Button
                variant={statusFilter === 'active' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('active')}
                className="min-h-[40px]"
              >
                Hoạt động ({templates.filter(t => t.is_active).length})
              </Button>
              <Button
                variant={statusFilter === 'inactive' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('inactive')}
                className="min-h-[40px]"
              >
                Không hoạt động ({templates.filter(t => !t.is_active).length})
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">Đang tải...</div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm || statusFilter !== 'all' 
                ? 'Không tìm thấy mẫu email nào phù hợp với bộ lọc'
                : 'Chưa có mẫu email nào. Tạo mẫu đầu tiên!'
              }
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedTemplates.items.map((template) => {
                const isEditing = editingInline?.id === template.id;

                return (
                  <Card
                    key={template.id}
                    className={`transition-all ${isEditing ? "ring-2 ring-blue-500" : ""}`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          {isEditing ? (
                            <div className="flex-1 space-y-2">
                              <Input
                                value={editingInline.data.template_code}
                                onChange={(e) =>
                                  updateEditingData(
                                    "template_code",
                                    e.target.value,
                                  )
                                }
                                className="font-semibold"
                                placeholder="Mã mẫu"
                              />
                            </div>
                          ) : (
                            <div>
                              <CardTitle
                                className="text-lg cursor-pointer hover:text-blue-600 transition-colors"
                                onClick={() => startInlineEdit(template)}
                              >
                                {template.template_code}
                              </CardTitle>
                              <div className="flex items-center space-x-2 mt-1">
                                <code className="text-sm bg-muted px-2 py-1 rounded">
                                  {template.template_code}
                                </code>
                                <Badge
                                  variant={
                                    template.is_active ? "default" : "secondary"
                                  }
                                >
                                  {template.is_active ? "Hoạt động" : "Vô hiệu"}
                                </Badge>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center space-x-2">
                          {isEditing ? (
                            <>
                              <Button size="sm" onClick={saveInlineEdit}>
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={cancelInlineEdit}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Switch
                                checked={template.is_active}
                                onCheckedChange={(checked) =>
                                  handleToggleActive(template, checked)
                                }
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePreviewHTML(template)}
                                title="Xem preview HTML"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUpdateToHTML(template)}
                                title="Cập nhật sang HTML"
                              >
                                <Code className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleConvertToPlaintext(template)
                                }
                                title="Chuyển về Plaintext"
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => startInlineEdit(template)}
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
                            </>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0">
                      <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="details" className="border-none">
                          <AccordionTrigger className="py-2 hover:no-underline">
                            <span className="text-sm text-muted-foreground">
                              Xem chi tiết mẫu email
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-4">
                            <div className="grid gap-4">
                              <div>
                                <Label className="text-sm font-medium text-muted-foreground">
                                  Tiêu đề email
                                </Label>
                                {isEditing ? (
                                  <Input
                                    value={editingInline.data.subject}
                                    onChange={(e) =>
                                      updateEditingData(
                                        "subject",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Tiêu đề email"
                                    className="mt-1"
                                  />
                                ) : (
                                  <p className="mt-1 p-2 bg-muted rounded-md text-sm">
                                    {template.subject || "Chưa có tiêu đề"}
                                  </p>
                                )}
                              </div>

                              <div>
                                <Label className="text-sm font-medium text-muted-foreground">
                                  Nội dung email
                                </Label>
                                {isEditing ? (
                                  <Textarea
                                    value={editingInline.data.content}
                                    onChange={(e) =>
                                      updateEditingData(
                                        "content",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Nội dung email"
                                    rows={6}
                                    className="mt-1"
                                  />
                                ) : (
                                  <div className="mt-1 p-3 bg-muted rounded-md text-sm whitespace-pre-wrap max-h-40 overflow-y-auto">
                                    {template.content || "Chưa có nội dung"}
                                  </div>
                                )}
                              </div>

                              {isEditing && (
                                <div className="flex items-center space-x-2">
                                  <Switch
                                    checked={editingInline.data.is_active}
                                    onCheckedChange={(checked) =>
                                      updateEditingData("is_active", checked)
                                    }
                                  />
                                  <Label>Kích hoạt mẫu</Label>
                                </div>
                              )}

                              <div className="text-xs text-muted-foreground">
                                Ngày tạo:{" "}
                                {new Date(
                                  template.created_at || "",
                                ).toLocaleDateString("vi-VN")}
                                {template.updated_at && (
                                  <>
                                    {" "}
                                    • Cập nhật:{" "}
                                    {new Date(
                                      template.updated_at,
                                    ).toLocaleDateString("vi-VN")}
                                  </>
                                )}
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </CardContent>
                  </Card>
                );
              })}
              
              {/* Pagination Controls */}
              {paginatedTemplates.totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 p-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Hiển thị {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, paginatedTemplates.totalItems)} 
                    trong tổng số {paginatedTemplates.totalItems} mẫu email
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={!paginatedTemplates.hasPrev}
                      className="min-h-[40px]"
                    >
                      Trước
                    </Button>
                    
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, paginatedTemplates.totalPages) }, (_, i) => {
                        const pageNum = i + 1;
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="min-h-[40px] min-w-[40px]"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                      {paginatedTemplates.totalPages > 5 && (
                        <>
                          <span className="px-2 text-muted-foreground">...</span>
                          <Button
                            variant={currentPage === paginatedTemplates.totalPages ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(paginatedTemplates.totalPages)}
                            className="min-h-[40px] min-w-[40px]"
                          >
                            {paginatedTemplates.totalPages}
                          </Button>
                        </>
                      )}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(paginatedTemplates.totalPages, prev + 1))}
                      disabled={!paginatedTemplates.hasNext}
                      className="min-h-[40px]"
                    >
                      Sau
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* HTML Preview Dialog */}
      {previewTemplate && (
        <Dialog
          open={!!previewTemplate}
          onOpenChange={() => setPreviewTemplate(null)}
        >
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Preview HTML Template</DialogTitle>
              <DialogDescription>Xem trước template HTML</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-gray-50">
                <div
                  dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(previewTemplate) }}
                  className="prose max-w-none"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(previewTemplate);
                    toast({
                      title: "Đã copy",
                      description: "HTML đã được copy vào clipboard",
                    });
                  }}
                >
                  Copy HTML
                </Button>
                <Button onClick={() => setPreviewTemplate(null)}>Đóng</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <CreateTemplateDialog />
    </>
  );
}
