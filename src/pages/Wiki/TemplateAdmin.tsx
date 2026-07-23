import { useState, useEffect } from "react";
import { docSignService, DocSignTemplate } from "@/services/docSignService";
import * as mammoth from "mammoth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Plus,
  Edit,
  Trash2,
  FileText,
  Save,
  X,
  Code,
  ChevronLeft,
  Loader2,
  Upload,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { RichTextEditor } from "@/components/RichTextEditor";
import { useNavigate } from "react-router-dom";

export default function TemplateAdmin() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<DocSignTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFieldDialogOpen, setIsFieldDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<Partial<DocSignTemplate> | null>(null);
  const [saving, setSaving] = useState(false);

  // Field Editing State
  const [currentField, setCurrentField] = useState<any>({
    key: "",
    label: "",
    type: "text",
    required: false,
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    const result = await docSignService.getTemplates();
    if (result.success && result.data) {
      setTemplates(result.data);
    }
    setLoading(false);
  };

  const handleOpenDialog = (template?: DocSignTemplate) => {
    if (template) {
      setEditingTemplate({ ...template });
    } else {
      setEditingTemplate({
        name: "",
        category: "general",
        description: "",
        content_html: "",
        field_definitions: [],
        context_tags: [],
        is_active: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!editingTemplate?.name || !editingTemplate?.content_html) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên và nội dung mẫu",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      let result;
      if (editingTemplate.id) {
        result = await docSignService.updateTemplate(
          editingTemplate.id,
          editingTemplate,
        );
      } else {
        result = await docSignService.createTemplate(editingTemplate);
      }

      if (result.success) {
        toast({ title: "Thành công", description: "Mẫu đã được lưu" });
        setIsDialogOpen(false);
        loadTemplates();
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (template: DocSignTemplate) => {
    if (!confirm(`Xóa mẫu "${template.name}"?`)) return;

    const result = await docSignService.deleteTemplate(template.id);
    if (result.success) {
      toast({ title: "Đã xóa", description: "Mẫu đã được gỡ bỏ" });
      loadTemplates();
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleAddField = () => {
    if (!currentField.key || !currentField.label) return;

    const newFields = [
      ...(editingTemplate?.field_definitions || []),
      currentField,
    ];
    setEditingTemplate({ ...editingTemplate, field_definitions: newFields });
    setCurrentField({ key: "", label: "", type: "text", required: false });
    setIsFieldDialogOpen(false);
  };

  const handleRemoveField = (index: number) => {
    const newFields = [...(editingTemplate?.field_definitions || [])];
    newFields.splice(index, 1);
    setEditingTemplate({ ...editingTemplate, field_definitions: newFields });
  };

  const handleImportHTML = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      let content = "";
      const isWord = file.name.toLowerCase().endsWith(".docx");
      const isLegacyDoc = file.name.toLowerCase().endsWith(".doc");

      if (isLegacyDoc) {
        throw new Error(
          'Định dạng .doc cũ không được hỗ trợ. Vui lòng mở file bằng Microsoft Word và "Save As" sang định dạng .docx mới nhất.',
        );
      }

      if (isWord) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        console.log("Mammoth conversion result:", result);
        content = result.value;
        if (result.messages.length > 0) {
          console.warn("Mammoth messages:", result.messages);
        }
      } else {
        content = await file.text();
      }

      console.log("Imported content length:", content?.length || 0);

      // Safety check: if content starts with PK (ZIP/DOCX) or OLE2 (Legacy DOC) after conversion/read
      if (
        content &&
        (content.startsWith("PK\u0003\u0004") ||
          content.startsWith("\u00D0\u00CF\u0011\u00E0"))
      ) {
        throw new Error(
          "Dữ liệu file không hợp lệ hoặc bạn đang dùng định dạng .doc cũ. Vui lòng sử dụng file .docx (Word hiện đại).",
        );
      }

      if (!content) return;

      // Extract merge fields using regex {{field_name}} - Supporting Vietnamese and spaces
      const fieldMatches = content.match(/\{\{(.+?)\}\}/g);
      const uniqueFields = Array.from(new Set(fieldMatches || []))
        .map((match) => {
          // Strip out any HTML tags Mammoth might have injected inside the curly braces
          // Example: {{<strong>Name</strong>}} -> Name
          const key = match
            .replace(/\{\{|\}\}/g, "")
            .replace(/<[^>]*>?/gm, "")
            .trim();
          return {
            key,
            label: key
              .replace(/_/g, " ")
              .replace(/\b\w/g, (l) => l.toUpperCase()),
            type: "text",
            required: false,
          };
        })
        .filter((f) => f.key.length > 0);

      // Filter out fields already present
      const existingKeys = (editingTemplate?.field_definitions || []).map(
        (f: any) => f.key,
      );
      const newFields = uniqueFields.filter(
        (f) => !existingKeys.includes(f.key),
      );

      setEditingTemplate((prev) => {
        const base = prev || {
          category: "general",
          description: "",
          context_tags: [],
          is_active: true,
        };

        return {
          ...base,
          content_html: content,
          name: base.name || file.name.replace(/\.[^/.]+$/, ""),
          field_definitions: [...(base.field_definitions || []), ...newFields],
        };
      });

      // If not already in a dialog, open one
      if (!isDialogOpen) {
        setIsDialogOpen(true);
      }

      toast({
        title: isWord ? "Đã import từ Word" : "Đã import HTML",
        description:
          uniqueFields.length > 0
            ? `Tìm thấy ${uniqueFields.length} trường dữ liệu tự động.`
            : "Không tìm thấy trường dữ liệu nào. Bạn có thể thêm thủ công bằng nút (+).",
        variant: uniqueFields.length === 0 ? "default" : "default",
      });

      if (content.length < 50) {
        toast({
          title: "Cảnh báo",
          description:
            "Nội dung import có vẻ quá ngắn. Vui lòng kiểm tra lại file.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Lỗi import",
        description: error.message || "Không thể đọc file",
        variant: "destructive",
      });
    } finally {
      // Reset input so it can be used again for the same file
      e.target.value = "";
    }
  };

  if (loading && templates.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="page-container p-6 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex justify-between items-center mb-8">
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/wiki/admin")}
              className="mb-2"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Quay lại Quản trị Wiki
            </Button>
            <h1 className="text-2xl font-bold text-slate-900">
              Quản lý Thư viện Mẫu
            </h1>
            <p className="text-sm text-slate-500">
              Tạo các biểu mẫu có sẵn trường dữ liệu để ký nhanh
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="file"
              id="template-import"
              accept=".html,.htm,.docx"
              onChange={handleImportHTML}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() =>
                document.getElementById("template-import")?.click()
              }
              className="border-slate-200 hover:bg-slate-100"
            >
              <Upload className="w-4 h-4 mr-2" /> Import File (Word/HTML)
            </Button>
            <Button
              onClick={() => handleOpenDialog()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" /> Tạo mẫu mới
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="border-slate-200 hover:shadow-md transition-shadow"
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenDialog(template)}
                      className="h-8 w-8"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTemplate(template)}
                      className="h-8 w-8 text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="text-lg mt-2 font-bold">
                  {template.name}
                </CardTitle>
                <div className="flex gap-2">
                  <Badge
                    variant="outline"
                    className="text-[10px] uppercase h-5"
                  >
                    {template.category}
                  </Badge>
                  {template.is_system && (
                    <Badge className="bg-slate-100 text-slate-600 border-none text-[10px] uppercase h-5">
                      Hệ thống
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500 line-clamp-2 h-8 mb-4">
                  {template.description || "Chưa có mô tả cho mẫu này."}
                </p>
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                  <span>
                    {template.field_definitions?.length || 0} trường dữ liệu
                  </span>
                  <span>
                    {new Date(template.created_at).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}

          {templates.length === 0 && (
            <div className="col-span-full py-20 text-center text-slate-400 border border-dashed border-slate-200 rounded-3xl bg-white shadow-sm">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Chưa có mẫu nào. Hãy bắt đầu bằng cách tạo mẫu đầu tiên.</p>
            </div>
          )}
        </div>
      </div>

      {/* Editor Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[95vw] w-[1200px] h-[90vh] flex flex-col p-0 overflow-hidden bg-white">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>
              {editingTemplate?.id ? "Chỉnh sửa mẫu" : "Tạo mẫu mới"}
            </DialogTitle>
            <DialogDescription>
              Định nghĩa cấu trúc và nội dung HTML cho mẫu tài liệu.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row p-6 gap-6 min-h-0">
            {/* Form Info */}
            <div className="w-full md:w-1/3 flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar shrink-0 md:shrink border-r md:border-r-0 pb-4 md:pb-0 h-auto md:h-full">
              <div className="space-y-2">
                <Label>Tên mẫu *</Label>
                <Input
                  value={editingTemplate?.name || ""}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      name: e.target.value,
                    })
                  }
                  placeholder="Ví dụ: Biên bản bàn giao tài sản"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Danh mục</Label>
                  <Input
                    value={editingTemplate?.category || ""}
                    onChange={(e) =>
                      setEditingTemplate({
                        ...editingTemplate,
                        category: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2 flex flex-col justify-end">
                  <div className="flex items-center gap-2 pb-2">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={editingTemplate?.is_active || false}
                      onChange={(e) =>
                        setEditingTemplate({
                          ...editingTemplate,
                          is_active: e.target.checked,
                        })
                      }
                    />
                    <Label htmlFor="is_active" className="cursor-pointer">
                      Đang hoạt động
                    </Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Mô tả</Label>
                <Textarea
                  value={editingTemplate?.description || ""}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      description: e.target.value,
                    })
                  }
                  rows={2}
                />
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex items-center justify-between mb-2">
                  <Label className="flex items-center gap-2">
                    <Code className="w-4 h-4" /> Trường dữ liệu (Merge Fields)
                  </Label>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-6 w-6"
                    onClick={() => setIsFieldDialogOpen(true)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 space-y-2 max-h-[300px] overflow-y-auto border border-slate-200">
                  {editingTemplate?.field_definitions?.map(
                    (field: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-white p-2 rounded border border-slate-200 flex items-center justify-between shadow-sm"
                      >
                        <div>
                          <p className="text-[10px] font-bold text-slate-900 leading-tight">
                            {"{{" + field.key + "}}"}
                          </p>
                          <p className="text-[9px] text-slate-500 uppercase tracking-tighter">
                            {field.label}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-red-400"
                          onClick={() => handleRemoveField(idx)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ),
                  )}
                  {(!editingTemplate?.field_definitions ||
                    editingTemplate.field_definitions.length === 0) && (
                    <p className="text-[10px] text-slate-400 italic text-center py-4">
                      Chưa có trường dữ liệu nào.
                    </p>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mt-2">
                  💡 Sử dụng cú pháp <strong>{"{{key}}"}</strong> trong nội dung
                  trình soạn thảo để trộn dữ liệu.
                </p>
              </div>
            </div>

            {/* Content Editor */}
            <div className="flex-1 flex flex-col gap-2 min-h-[500px] md:min-h-0 overflow-hidden">
              <Label className="flex justify-between items-center">
                <span>Nội dung mẫu (HTML)</span>
                <span className="text-[10px] text-slate-400 font-normal italic">
                  Kéo dãn góc dưới để mở rộng
                </span>
              </Label>
              <div className="flex-1 border rounded-lg overflow-hidden border-slate-200 shadow-inner bg-slate-50">
                <RichTextEditor
                  content={editingTemplate?.content_html || ""}
                  onChange={(html) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      content_html: html,
                    })
                  }
                  minHeight="100%"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-slate-100 border-t">
            <Button
              variant="ghost"
              onClick={() => setIsDialogOpen(false)}
              disabled={saving}
            >
              Hủy
            </Button>
            <Button
              onClick={handleSaveTemplate}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 min-w-[120px]"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" /> Lưu mẫu
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Field Editor Dialog */}
      <Dialog open={isFieldDialogOpen} onOpenChange={setIsFieldDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm trường dữ liệu</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Mã trường (Key) - Ví dụ: ho_ten, ngay_sinh</Label>
              <Input
                value={currentField.key}
                onChange={(e) =>
                  setCurrentField({
                    ...currentField,
                    key: e.target.value.replace(/\s+/g, "_").toLowerCase(),
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Nhãn hiển thị (Label)</Label>
              <Input
                value={currentField.label}
                onChange={(e) =>
                  setCurrentField({ ...currentField, label: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="field_required"
                checked={currentField.required}
                onChange={(e) =>
                  setCurrentField({
                    ...currentField,
                    required: e.target.checked,
                  })
                }
              />
              <Label htmlFor="field_required">Bắt buộc nhập</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsFieldDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleAddField} className="bg-blue-600">
              Thêm trường
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
