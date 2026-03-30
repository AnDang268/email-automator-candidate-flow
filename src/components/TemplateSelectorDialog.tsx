import { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { docSignService, DocSignTemplate } from '@/services/docSignService';
import { FileText, Search, Check, ChevronRight, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TemplateSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contextTag?: string; // e.g., 'asset', 'hr'
  initialData?: any; // Data to pre-fill (e.g., employee details)
  onSuccess?: (docId: string) => void;
}

export default function TemplateSelectorDialog({
  open,
  onOpenChange,
  contextTag,
  initialData = {},
  onSuccess
}: TemplateSelectorDialogProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<'select' | 'fill'>('select');
  const [templates, setTemplates] = useState<DocSignTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<DocSignTemplate | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (open) {
      loadTemplates();
      setStep('select');
      setSelectedTemplate(null);
      setFormData(initialData);
    }
  }, [open, contextTag, initialData]);

  const loadTemplates = async () => {
    setLoading(true);
    const result = await docSignService.getTemplates(undefined, contextTag);
    if (result.success && result.data) {
      setTemplates(result.data);
    }
    setLoading(false);
  };

  const handleSelectTemplate = (template: DocSignTemplate) => {
    setSelectedTemplate(template);
    // Initialize form with initialData + template defaults
    const initialForm: any = { ...initialData };
    template.field_definitions?.forEach((field: any) => {
      if (initialData[field.key]) {
        initialForm[field.key] = initialData[field.key];
      } else if (field.defaultValue) {
        initialForm[field.key] = field.defaultValue;
      }
    });
    setFormData(initialForm);
    setStep('fill');
  };

  const handleGenerate = async () => {
    if (!selectedTemplate) return;

    setLoading(true);
    try {
      const result = await docSignService.createFromTemplate(
        selectedTemplate.id,
        formData,
        {
          title: `${selectedTemplate.name} - ${new Date().toLocaleDateString('vi-VN')}`,
          category: selectedTemplate.category
        }
      );

      if (result.success && result.data) {
        toast({
          title: "Thành công",
          description: "Tài liệu đã được tạo từ mẫu."
        });
        onOpenChange(false);
        if (onSuccess) onSuccess(result.data.id);
      } else {
        throw new Error(result.error || "Không thể tạo tài liệu");
      }
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>
            {step === 'select' ? 'Chọn biểu mẫu' : `Điền thông tin: ${selectedTemplate?.name}`}
          </DialogTitle>
          <DialogDescription>
            {step === 'select' 
              ? 'Chọn mẫu tài liệu bạn muốn sử dụng để ký hoặc in.' 
              : 'Kiểm tra và hoàn thiện các trường dữ liệu dưới đây.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {step === 'select' ? (
            <div className="p-6 pt-4 flex flex-col gap-4 h-full">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input 
                  placeholder="Tìm kiếm mẫu..." 
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <ScrollArea className="flex-1 -mx-2 px-2">
                <div className="grid grid-cols-1 gap-2 pb-4">
                  {loading ? (
                    <div className="py-20 text-center text-slate-400">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                      Đang tải danh sách mẫu...
                    </div>
                  ) : filteredTemplates.length > 0 ? (
                    filteredTemplates.map(template => (
                      <Card 
                        key={template.id} 
                        className="cursor-pointer hover:bg-slate-50 transition-colors border-slate-200"
                        onClick={() => handleSelectTemplate(template)}
                      >
                        <CardContent className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-bold text-sm text-slate-900">{template.name}</h4>
                              <div className="flex gap-2 mt-1">
                                <Badge variant="outline" className="text-[10px] py-0 h-4 uppercase tracking-tighter">
                                  {template.category}
                                </Badge>
                                {template.is_system && (
                                  <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 text-[10px] py-0 h-4 uppercase tracking-tighter">
                                    Hệ thống
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300" />
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="py-20 text-center text-slate-400 italic">
                      Không tìm thấy mẫu nào phù hợp.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          ) : (
            <ScrollArea className="flex-1 p-6 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6">
                {selectedTemplate?.field_definitions?.map((field: any) => (
                  <div key={field.key} className="space-y-2">
                    <Label className="text-xs font-bold text-slate-600 uppercase tracking-tighter">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </Label>
                    <Input 
                      value={formData[field.key] || ''} 
                      onChange={(e) => setFormData({...formData, [field.key]: e.target.value})}
                      placeholder={`Nhập ${field.label}...`}
                    />
                  </div>
                ))}
                
                {(!selectedTemplate?.field_definitions || selectedTemplate.field_definitions.length === 0) && (
                  <div className="col-span-2 py-10 text-center text-slate-400 italic">
                    Mẫu này không có trường dữ liệu cần điền. Bạn có thể chốt để tạo tài liệu ngay.
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </div>

        <DialogFooter className="p-6 bg-slate-50 border-t">
          {step === 'fill' && (
            <Button 
              variant="outline" 
              onClick={() => setStep('select')}
              disabled={loading}
            >
              Quay lại
            </Button>
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
            Đóng
          </Button>
          {step === 'fill' && (
            <Button onClick={handleGenerate} disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Xác nhận tạo
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
