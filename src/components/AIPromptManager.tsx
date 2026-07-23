import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AIPromptService } from "@/services/aiPromptService";
import type {
  AIExtractionPrompt,
  CreateAIPromptDTO,
  AIPromptFieldType,
} from "@/types/aiPrompt";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  ChevronUp,
  ChevronDown,
  FileText,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface AIPromptManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type EditMode = "none" | "create" | "edit";

const FIELD_TYPE_OPTIONS: Array<{ value: AIPromptFieldType; label: string }> = [
  { value: "string", label: "Văn bản" },
  { value: "number", label: "Số" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Số điện thoại" },
  { value: "date", label: "Ngày tháng" },
];

export function AIPromptManager({ open, onOpenChange }: AIPromptManagerProps) {
  const { toast } = useToast();
  const [prompts, setPrompts] = useState<AIExtractionPrompt[]>([]);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState<EditMode>("none");
  const [editingPrompt, setEditingPrompt] =
    useState<Partial<AIExtractionPrompt> | null>(null);

  useEffect(() => {
    if (open) {
      loadPrompts();
    }
  }, [open]);

  const loadPrompts = async () => {
    setLoading(true);
    try {
      const data = await AIPromptService.getAllPrompts();
      setPrompts(data);
    } catch (error) {
      console.error("Error loading prompts:", error);
      toast({
        variant: "destructive",
        title: "Lỗi tải prompts",
        description: "Không thể tải danh sách prompts",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditMode("create");
    setEditingPrompt({
      field_name: "",
      display_name: "",
      prompt_template: "",
      field_type: "string",
      is_required: false,
      is_active: true,
      priority: prompts.length,
    });
  };

  const handleEdit = (prompt: AIExtractionPrompt) => {
    setEditMode("edit");
    setEditingPrompt({ ...prompt });
  };

  const handleCancelEdit = () => {
    setEditMode("none");
    setEditingPrompt(null);
  };

  const handleSave = async () => {
    if (!editingPrompt) return;

    try {
      if (editMode === "create") {
        await AIPromptService.createPrompt(editingPrompt as CreateAIPromptDTO);
        toast({
          title: "Thành công",
          description: "Đã tạo prompt mới",
        });
      } else {
        await AIPromptService.updatePrompt(editingPrompt as any);
        toast({
          title: "Thành công",
          description: "Đã cập nhật prompt",
        });
      }

      await loadPrompts();
      handleCancelEdit();
    } catch (error) {
      console.error("Error saving prompt:", error);
      toast({
        variant: "destructive",
        title: "Lỗi lưu prompt",
        description: "Không thể lưu prompt",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa prompt này?")) return;

    try {
      await AIPromptService.deletePrompt(id);
      toast({
        title: "Thành công",
        description: "Đã xóa prompt",
      });
      await loadPrompts();
    } catch (error) {
      console.error("Error deleting prompt:", error);
      toast({
        variant: "destructive",
        title: "Lỗi xóa prompt",
        description: "Không thể xóa prompt",
      });
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      await AIPromptService.togglePromptActive(id, isActive);
      toast({
        title: "Thành công",
        description: isActive ? "Đã kích hoạt prompt" : "Đã tắt prompt",
      });
      await loadPrompts();
    } catch (error) {
      console.error("Error toggling prompt:", error);
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: "Không thể thay đổi trạng thái prompt",
      });
    }
  };

  const handleMovePriority = async (
    prompt: AIExtractionPrompt,
    direction: "up" | "down",
  ) => {
    const currentIndex = prompts.findIndex((p) => p.id === prompt.id);
    if (currentIndex === -1) return;

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= prompts.length) return;

    const updates = [
      { id: prompt.id, priority: prompts[targetIndex].priority },
      { id: prompts[targetIndex].id, priority: prompt.priority },
    ];

    try {
      await AIPromptService.updatePromptPriorities(updates);
      await loadPrompts();
    } catch (error) {
      console.error("Error updating priority:", error);
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: "Không thể thay đổi thứ tự",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Quản lý AI Extraction Prompts
          </DialogTitle>
          <DialogDescription>
            Cấu hình các prompts cho AI để trích xuất thông tin từ CV chính xác
            hơn
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Đang tải prompts...
          </div>
        ) : editMode !== "none" ? (
          <EditPromptForm
            prompt={editingPrompt}
            onChange={setEditingPrompt}
            onSave={handleSave}
            onCancel={handleCancelEdit}
            mode={editMode}
          />
        ) : (
          <>
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-muted-foreground">
                Tổng số prompts: <strong>{prompts.length}</strong>
                {" | "}
                Đang hoạt động:{" "}
                <strong>{prompts.filter((p) => p.is_active).length}</strong>
              </p>
              <Button onClick={handleCreate} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Thêm Prompt
              </Button>
            </div>

            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Thứ tự</TableHead>
                    <TableHead className="w-32">Field Name</TableHead>
                    <TableHead className="w-40">Tên hiển thị</TableHead>
                    <TableHead>Prompt Template</TableHead>
                    <TableHead className="w-24 text-center">Loại</TableHead>
                    <TableHead className="w-24 text-center">Bắt buộc</TableHead>
                    <TableHead className="w-24 text-center">
                      Trạng thái
                    </TableHead>
                    <TableHead className="w-32 text-center">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prompts.map((prompt, index) => (
                    <TableRow key={prompt.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-medium">
                            {prompt.priority}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-5 w-5 p-0"
                              onClick={() => handleMovePriority(prompt, "up")}
                              disabled={index === 0}
                            >
                              <ChevronUp className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-5 w-5 p-0"
                              onClick={() => handleMovePriority(prompt, "down")}
                              disabled={index === prompts.length - 1}
                            >
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {prompt.field_name}
                      </TableCell>
                      <TableCell className="font-medium">
                        {prompt.display_name}
                      </TableCell>
                      <TableCell>
                        <div className="max-w-md truncate text-sm text-muted-foreground">
                          {prompt.prompt_template}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-xs bg-secondary px-2 py-1 rounded">
                          {
                            FIELD_TYPE_OPTIONS.find(
                              (o) => o.value === prompt.field_type,
                            )?.label
                          }
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {prompt.is_required ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                        ) : (
                          <XCircle className="h-4 w-4 text-gray-400 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={prompt.is_active}
                          onCheckedChange={(checked) =>
                            handleToggleActive(prompt.id, checked)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(prompt)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(prompt.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface EditPromptFormProps {
  prompt: Partial<AIExtractionPrompt> | null;
  onChange: (prompt: Partial<AIExtractionPrompt>) => void;
  onSave: () => void;
  onCancel: () => void;
  mode: "create" | "edit";
}

function EditPromptForm({
  prompt,
  onChange,
  onSave,
  onCancel,
  mode,
}: EditPromptFormProps) {
  if (!prompt) return null;

  const updateField = (field: keyof AIExtractionPrompt, value: any) => {
    onChange({ ...prompt, [field]: value });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="field_name">Field Name *</Label>
          <Input
            id="field_name"
            value={prompt.field_name || ""}
            onChange={(e) => updateField("field_name", e.target.value)}
            placeholder="full_name, email, experience_years..."
            disabled={mode === "edit"}
          />
          <p className="text-xs text-muted-foreground">
            Tên trường trong database (không thể sửa sau khi tạo)
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="display_name">Tên hiển thị *</Label>
          <Input
            id="display_name"
            value={prompt.display_name || ""}
            onChange={(e) => updateField("display_name", e.target.value)}
            placeholder="Tên đầy đủ, Email..."
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prompt_template">Prompt Template *</Label>
        <Textarea
          id="prompt_template"
          value={prompt.prompt_template || ""}
          onChange={(e) => updateField("prompt_template", e.target.value)}
          placeholder="Trích xuất [FIELD] từ CV. Yêu cầu:..."
          rows={8}
          className="font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Prompt gửi cho AI. Viết chi tiết để AI extract chính xác.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="example_input">Ví dụ Input</Label>
          <Textarea
            id="example_input"
            value={prompt.example_input || ""}
            onChange={(e) => updateField("example_input", e.target.value)}
            placeholder='CV có text: "Họ và tên: Nguyễn Văn A"'
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="example_output">Ví dụ Output</Label>
          <Textarea
            id="example_output"
            value={prompt.example_output || ""}
            onChange={(e) => updateField("example_output", e.target.value)}
            placeholder="Nguyễn Văn A"
            rows={3}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="field_type">Loại dữ liệu *</Label>
          <Select
            value={prompt.field_type}
            onValueChange={(value) =>
              updateField("field_type", value as AIPromptFieldType)
            }
          >
            <SelectTrigger id="field_type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FIELD_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="priority">Thứ tự ưu tiên</Label>
          <Input
            id="priority"
            type="number"
            value={prompt.priority || 0}
            onChange={(e) => updateField("priority", parseInt(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">Số nhỏ = ưu tiên cao</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="validation_regex">Regex Validation</Label>
          <Input
            id="validation_regex"
            value={prompt.validation_regex || ""}
            onChange={(e) => updateField("validation_regex", e.target.value)}
            placeholder="^[A-Z].*"
          />
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Switch
            id="is_required"
            checked={prompt.is_required || false}
            onCheckedChange={(checked) => updateField("is_required", checked)}
          />
          <Label htmlFor="is_required">Trường bắt buộc</Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="is_active"
            checked={prompt.is_active !== false}
            onCheckedChange={(checked) => updateField("is_active", checked)}
          />
          <Label htmlFor="is_active">Kích hoạt</Label>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          <X className="h-4 w-4 mr-2" />
          Hủy
        </Button>
        <Button onClick={onSave}>
          <Save className="h-4 w-4 mr-2" />
          {mode === "create" ? "Tạo Prompt" : "Lưu thay đổi"}
        </Button>
      </div>
    </div>
  );
}
