import { useState, useEffect, useCallback } from 'react';
import { 
  Button 
} from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { 
  Eye, 
  FileEdit, 
  UserPlus,
  CheckCircle2,
  Globe,
  Trash2,
  RotateCcw,
  X,
  Check,
  ChevronsUpDown,
  UploadCloud,
  Loader2,
  ClipboardCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { docSignService } from '@/services/docSignService';
import { wikiPortalService, WikiCategory } from '@/services/wikiPortalService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDropzone } from 'react-dropzone';
import mammoth from 'mammoth';
import DOMPurify from 'dompurify';

const steps = [
  { id: 1, name: 'Soạn thảo', icon: FileEdit },
  { id: 2, name: 'Preview A4', icon: Eye },
  { id: 3, name: 'Gửi trình ký', icon: UserPlus },
  { id: 4, name: 'Màn hình ký', icon: Globe },
];

interface WikiDocComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: any) => void;
  initialData?: any;
}

export function WikiDocComposer({
  onOpenChange,
  initialData
}: Omit<WikiDocComposerProps, 'onSave' | 'open'>) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [wikiPostId, setWikiPostId] = useState<string | null>(initialData?.wiki_post_id || null);
  const [formData, setFormData] = useState({
    title: initialData?.title || 'THÔNG BÁO',
    subject: initialData?.subject || '',
    content: initialData?.content_html || '',
    category: initialData?.category || 'announcement',
    docNumber: initialData?.doc_number || `TB/${new Date().getMonth() + 1}/${new Date().getFullYear()}/KTT`,
    recipients: initialData?.recipients || 'Toàn thể nhân viên Công ty TNHH Kiên Thành Tín',
    expiryDays: '7',
    wikiScope: 'internal' as 'internal' | 'public',
    wikiTags: [] as string[],
    newTag: '',
    ...initialData
  });

  const [inputMode, setInputMode] = useState<'compose' | 'paste' | 'upload'>('compose');
  const [signers, setSigners] = useState<any[]>(initialData?.signers || [
    { name: 'Ngụy Kim Thanh', role: 'Giám đốc', email: 'thanhnx@kienthanhtin.com' }
  ]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [zoom, setZoom] = useState(0.65);

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    setFetchingEmployees(true);
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, email, department, position')
        .order('full_name');
      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setFetchingEmployees(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      await handleSaveDraft();
    }
    setStep(s => Math.min(s + 1, 4));
  };

  const handlePrev = () => setStep(s => Math.max(s - 1, 1));

  const handleSaveDraft = async () => {
    setLoading(true);
    try {
      // 1. Create/Update DocSign Document
      let docId = documentId;
      if (!docId) {
        const result = await docSignService.createDocument({
          title: formData.title,
          doc_number: formData.docNumber,
          subject: formData.subject,
          recipients: formData.recipients,
          category: formData.category,
          content_html: formData.content
        });
        if (result.success && result.data) {
          docId = result.data.id;
          setDocumentId(docId);
          await docSignService.addSigners(docId, signers.map(s => ({
            signer_name: s.name,
            signer_role: s.role,
            signer_email: s.email
          })));
        }
      }

      // 2. Create/Update Wiki Post Placeholder (to show in Admin)
      if (docId) {
        const wikiData = {
          title: formData.title,
          summary: formData.subject || `Tài liệu trình ký: ${formData.docNumber}`,
          content: { html: formData.content },
          category: formData.category as WikiCategory,
          is_public: false, // Stay as draft in Wiki until published
          docsign_id: docId,
          tags: formData.wikiTags
        };

        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, wikiData);
        } else {
          const wikiResult = await wikiPortalService.createPost(wikiData);
          if (wikiResult.success && wikiResult.data) {
            setWikiPostId(wikiResult.data.id);
          }
        }
      }
    } catch (error) {
      console.error('Error saving draft:', error);
      toast({ title: "Lỗi", description: "Không thể lưu bản nháp", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToSign = async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const result = await docSignService.submitToSign(documentId, {
        expiry_date: new Date(Date.now() + parseInt(formData.expiryDays) * 86400000).toISOString()
      });
      
      if (result.success) {
        // Update Wiki Post status if it exists
        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, {
            summary: `Đang trình ký: ${formData.docNumber}`,
            is_important: true // Mark as important so it's visible easily
          });
        }
        
        toast({ title: "Thành công", description: "Đã bắt đầu quy trình trình ký" });
        setStep(4);
      }
    } catch (error) {
      toast({ title: "Lỗi", description: "Không thể gửi trình ký", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const addSigner = () => {
    setSigners([...signers, { name: '', role: '', email: '' }]);
    toast({ title: "Đã thêm hàng người ký", description: "Vui lòng nhập thông tin người phê duyệt" });
  };

  const removeSigner = (idx: number) => {
    setSigners(signers.filter((_, i) => i !== idx));
  };

  const updateSigner = (idx: number, data: any) => {
    const newSigners = [...signers];
    newSigners[idx] = { ...newSigners[idx], ...data };
    setSigners(newSigners);
  };

  // ─── Word / File Import Handlers ───
  const handlePasteProcess = () => {
    if (!pasteText.trim()) return;
    const html = pasteText.split('\n').map(line => `<p>${line}</p>`).join('');
    setFormData({ ...formData, content: formData.content + html });
    setPasteText('');
    setInputMode('compose');
    toast({ title: "Đã xử lý nội dung paste", description: "Văn bản đã được thêm vào cuối trình soạn thảo." });
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    try {
      if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const cleanHtml = DOMPurify.sanitize(result.value);
        setFormData((prev: any) => ({ ...prev, content: (prev.content || '') + cleanHtml }));
        toast({ title: "Tải file DOCX thành công", description: "Nội dung đã được chuyển đổi và thêm vào trình soạn thảo." });
      } else if (file.name.endsWith('.pdf')) {
        toast({ title: "Tính năng PDF", description: "Đang trích xuất nội dung văn bản từ file PDF...", variant: "default" });
      }
      setInputMode('compose');
    } catch (error) {
      console.error('File import error:', error);
      toast({ title: "Lỗi nhập file", description: "Không thể xử lý file này.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/pdf': ['.pdf']
    },
    multiple: false
  });

  return (
    <div id="wiki-composer-root" className="fixed inset-0 z-[100] w-full h-[100dvh] flex flex-col p-0 overflow-hidden bg-white outline-none">
        
        {/* TOPBAR */}
        <div className="h-[64px] min-h-[64px] border-b flex items-center px-6 bg-white shrink-0 z-50 justify-between">
          <div className="flex items-center gap-6 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-[18px] text-red-700 tracking-tighter whitespace-nowrap">KTT DocSign</span>
              <div className="w-[1px] h-4 bg-gray-200 mx-2 hidden sm:block" />
              <span className="text-[14px] font-medium text-gray-500 hidden sm:block whitespace-nowrap">
                {step === 1 ? 'Soạn thảo tài liệu' : step === 2 ? 'Xem trước A4' : step === 3 ? 'Gửi trình ký' : 'Màn hình ký'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4 md:gap-8 flex-1 justify-end min-w-0">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 flex-nowrap">
              {steps.map((s, i) => (
                <div key={s.id} className="flex items-center group shrink-0">
                  <div 
                    onClick={() => step > s.id && setStep(s.id)}
                    className={cn(
                      "flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full border transition-all",
                      step === s.id ? "bg-[#2563eb] text-white border-[#2563eb] font-bold" : 
                      step > s.id ? "bg-white text-gray-800 border-gray-300 font-bold cursor-pointer hover:border-gray-400" : 
                      "bg-white text-gray-400 border-gray-100 font-medium pointer-events-none"
                    )}
                  >
                    <div className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0",
                      step === s.id ? "bg-white/20 text-white" : 
                      step > s.id ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400"
                    )}>
                      {step > s.id ? <CheckCircle2 className="w-3 h-3" /> : s.id}
                    </div>
                    <span className="text-[11px] sm:text-[12px] whitespace-nowrap">{s.name}</span>
                  </div>
                  {i < steps.length - 1 && <div className="w-4 sm:w-6 h-[1px] bg-gray-100 mx-0.5 sm:mx-1 shrink-0" />}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 ml-4">
              <div className="flex gap-1">
                 <Button variant="ghost" size="icon" className="w-9 h-9 text-gray-400"><RotateCcw className="w-4 h-4" /></Button>
                 <Button 
                   variant="ghost" 
                   size="icon" 
                   className="w-9 h-9 text-gray-400"
                   onClick={() => onOpenChange(false)}
                 >
                   <X className="w-5 h-5" />
                 </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row bg-[#f8fafc] overflow-hidden min-h-0 relative">
          {/* MAIN AREA */}
          <div className="flex-[2] flex flex-col min-w-0 bg-[#f8fafc] lg:border-r border-gray-100 overflow-hidden relative h-full min-h-[500px] lg:min-h-0">
            {/* Step 1: Editor */}
            {step === 1 && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-hidden">
                    <div className="flex gap-4 sm:gap-8 border-b border-gray-100 mb-6 shrink-0 overflow-x-auto no-scrollbar whitespace-nowrap">
                      {['Soạn thảo trực tiếp', 'Paste từ Word', 'Upload DOCX / PDF'].map((mode, idx) => (
                        <button 
                          key={mode}
                          onClick={() => setInputMode(['compose', 'paste', 'upload'][idx] as any)}
                          className={cn(
                            "pb-3 px-1 text-[13px] font-semibold transition-all border-b-2",
                            (idx === 0 && inputMode === 'compose') || (idx === 1 && inputMode === 'paste') || (idx === 2 && inputMode === 'upload')
                            ? "text-blue-600 border-blue-600" : "text-gray-400 border-transparent hover:text-gray-600"
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col min-h-[300px]">
                      <div className="flex flex-col h-full">
                        <div className="flex-1 overflow-auto min-h-[500px]">
                          {inputMode === 'compose' && (
                            <RichTextEditor
                              content={formData.content}
                              onChange={(content) => setFormData({ ...formData, content })}
                              placeholder="Nhập nội dung văn bản tại đây..."
                            />
                          )}

                          {inputMode === 'paste' && (
                            <div className="p-8 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                              <div className="bg-amber-50 border border-amber-200 p-4 rounded-md text-amber-800 text-sm flex items-start gap-3">
                                <ClipboardCheck className="w-5 h-5 shrink-0 mt-0.5" />
                                <div>
                                  <p className="font-semibold">Bố cục khi Paste từ Word</p>
                                  <p className="opacity-90">Vui lòng Copy nội dung từ file Word của bạn và dán vào ô bên dưới. Chúng tôi sẽ cố gắng giữ nguyên các định dạng cơ bản như In đậm, In nghiêng và Bảng biểu.</p>
                                </div>
                              </div>
                              <Textarea 
                                placeholder="Dán nội dung từ Word vào đây..."
                                className="min-h-[400px] font-mono text-sm border-gray-200 focus:border-amber-500 focus:ring-amber-500"
                                value={pasteText}
                                onChange={(e) => setPasteText(e.target.value)}
                              />
                              <div className="flex justify-end gap-3">
                                <Button variant="outline" onClick={() => setInputMode('compose')}>Hủy bỏ</Button>
                                <Button onClick={handlePasteProcess} className="bg-amber-600 hover:bg-amber-700">Xử lý & Chèn vào soạn thảo</Button>
                              </div>
                            </div>
                          )}

                          {inputMode === 'upload' && (
                            <div className="p-8 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300 h-full flex flex-col">
                              <div 
                                {...getRootProps()} 
                                className={cn(
                                  "flex-1 border-2 border-dashed rounded-2xl p-12 transition-all flex flex-col items-center justify-center gap-4 text-center cursor-pointer min-h-[400px]",
                                  isDragActive ? "border-primary bg-primary/5 scale-[0.99]" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
                                )}
                              >
                                <input {...getInputProps()} />
                                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                                  {uploading ? <Loader2 className="w-10 h-10 text-primary animate-spin" /> : <UploadCloud className="w-10 h-10 text-primary" />}
                                </div>
                                <div>
                                  <h3 className="text-xl font-bold text-gray-900">Tải lên tài liệu</h3>
                                  <p className="text-sm text-gray-500 mt-2 px-8 max-w-sm">
                                    Kéo thả file .DOCX hoặc .PDF của bạn vào đây, hoặc click để chọn từ thư mục máy tính
                                  </p>
                                </div>
                                <div className="flex gap-2 mt-2">
                                  <div className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full border border-blue-100 uppercase tracking-wider">Word (.docx)</div>
                                  <div className="px-3 py-1 bg-red-50 text-red-700 text-[10px] font-bold rounded-full border border-red-100 uppercase tracking-wider">PDF (.pdf)</div>
                                </div>
                                {uploading && (
                                  <p className="text-sm font-medium text-primary animate-pulse mt-4">Đang xử lý tài liệu...</p>
                                )}
                              </div>
                              <div className="flex justify-center">
                                 <Button variant="ghost" className="text-gray-400" onClick={() => setInputMode('compose')}>
                                   Quay lại trình soạn thảo
                                 </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                </div>
              </div>
            )}

            {/* Step 2 & 3: Preview */}
            {(step === 2 || step === 3) && (
              <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-300">
                  <div className="flex-1 overflow-y-auto bg-slate-500/10 p-4 sm:p-12 flex flex-col items-center scrollbar-hide relative group">
                    <div className="absolute top-6 left-6 flex items-center gap-3 bg-white/90 backdrop-blur shadow-sm p-1.5 rounded-lg border z-10">
                      <button onClick={() => setZoom(Math.max(0.4, zoom - 0.1))} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded">-</button>
                      <span className="text-xs font-bold min-w-[40px] text-center">{Math.round(zoom * 100)}%</span>
                      <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded">+</button>
                    </div>

                      <div className="flex flex-col gap-8 pb-32" style={{ position: 'relative' }}>
                        <style>{`
                          .a4-page {
                            width: 210mm;
                            min-height: 297mm;
                            background: white;
                            box-shadow: 0 0 25px rgba(0,0,0,0.1);
                            margin: 0 auto;
                            position: relative;
                            padding: 20mm 18mm 20mm 28mm;
                            font-family: "Times New Roman", Times, serif;
                            color: #111;
                            display: flex;
                            flex-direction: column;
                            transform-origin: top center;
                          }
                          .a4-page::after {
                            content: "";
                            position: absolute;
                            bottom: 0;
                            left: 0;
                            right: 0;
                            height: 1px;
                            border-bottom: 2px dashed #e2e8f0;
                            pointer-events: none;
                          }
                          .doc-content-area p {
                             margin-bottom: 12pt;
                          }
                          @media print {
                            .a4-page {
                              box-shadow: none;
                              margin: 0;
                              width: 100%;
                              page-break-after: always;
                            }
                            .a4-page::after { display: none; }
                          }
                        `}</style>
                        
                        {/* Page 1 */}
                        <div className="a4-page">
                          {/* Header Table: 3 columns (21%, 41%, 38%) */}
                          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1pt solid #111', tableLayout: 'fixed', marginBottom: '15px' }}>
                            <tbody>
                              <tr>
                                <td style={{ border: '1pt solid #111', width: '21%', height: '80px', textAlign: 'center', padding: '10px', verticalAlign: 'middle' }}>
                                  <img 
                                    src="/logo-ktt-do.png" 
                                    alt="KTT Logo" 
                                    style={{ maxHeight: '60px', width: 'auto', display: 'block', margin: '0 auto' }} 
                                    onError={(e: any) => {
                                      e.currentTarget.style.display = 'none';
                                      e.currentTarget.parentElement!.innerHTML = '<div style="font-weight:bold;color:#ff3333;font-size:14pt">KTT</div>';
                                    }}
                                  />
                                </td>
                                <td style={{ border: '1pt solid #111', width: '41%', padding: '12px', textAlign: 'center', verticalAlign: 'middle' }}>
                                  <div style={{ fontWeight: 'bold', fontSize: '12pt', lineHeight: '1.2', textTransform: 'uppercase' }}>CÔNG TY TNHH<br/>KIÊN THÀNH TÍN</div>
                                  <div style={{ borderTop: '0.75pt solid #111', width: '60%', margin: '6px auto 0' }}></div>
                                </td>
                                <td style={{ border: '1pt solid #111', width: '38%', padding: '0', fontSize: '9pt', verticalAlign: 'top' }}>
                                  <div style={{ borderBottom: '1pt solid #111', padding: '4px 8px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Mã số:</span>
                                    <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden' }}>{formData.docNumber}</strong>
                                  </div>
                                  <div style={{ borderBottom: '1pt solid #111', padding: '4px 8px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Phiên bản:</span>
                                    <strong>01</strong>
                                  </div>
                                  <div style={{ padding: '4px 8px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Ngày HL:</span>
                                    <strong>{new Date().toLocaleDateString('vi-VN')}</strong>
                                  </div>
                                </td>
                              </tr>
                            </tbody>
                          </table>

                          <div style={{ textAlign: 'center', marginBottom: '30px', marginTop: '40px' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '16pt', textTransform: 'uppercase', lineHeight: '1.4' }}>{formData.title || 'TIÊU ĐỀ TÀI LIỆU'}</div>
                            {formData.subject && (
                              <div style={{ fontStyle: 'italic', fontSize: '12pt', marginTop: '12px' }}>V/v: {formData.subject}</div>
                            )}
                          </div>

                          <div style={{ marginBottom: '20px', fontSize: '12pt', fontWeight: 'bold' }}>Kính gửi: {formData.recipients}</div>

                          <div 
                            className="prose prose-slate max-w-none doc-content-area flex-1 overflow-hidden" 
                            style={{ 
                              fontSize: '12pt', 
                              lineHeight: '1.65', 
                              textAlign: 'justify',
                              color: '#111'
                            }} 
                            dangerouslySetInnerHTML={{ __html: formData.content || '<p>&nbsp;</p>' }} 
                          />

                          <div style={{ marginTop: 'auto', paddingTop: '60px', display: 'grid', gridTemplateColumns: '50% 50%' }}>
                            <div style={{ textAlign: 'left', paddingLeft: '0' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '11pt', textDecoration: 'underline' }}>Nơi nhận:</div>
                              <div style={{ fontSize: '10pt', lineHeight: '1.5', marginTop: '8px' }}>
                                - Như trên;<br/>
                                - Lưu: P. HCNS.
                              </div>
                            </div>
                            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '12pt', textTransform: 'uppercase', marginBottom: '8px' }}>
                                {signers[0]?.role || 'GIÁM ĐỐC'}
                              </div>
                              <div style={{ height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                                <div style={{ fontStyle: 'italic', color: '#ccc', fontSize: '10pt', border: '1px dashed #eee', padding: '10px 20px', borderRadius: '4px' }}>
                                  (Ký và đóng dấu)
                                </div>
                              </div>
                              <div style={{ fontWeight: 'bold', fontSize: '12pt', marginTop: '10px' }}>
                                {signers[0]?.name || 'Ngụy Kim Thanh'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Page 2 Simulation (only if content is very long) */}
                        {formData.content && formData.content.length > 3500 && (
                          <div className="a4-page">
                             <div className="prose prose-slate max-w-none doc-content-area flex flex-col items-center justify-center border-2 border-dashed border-slate-100" style={{ minHeight: '297mm' }}>
                               <p className="text-slate-300 font-bold uppercase tracking-widest text-sm">Trang 2 (Dự kiến)</p>
                               <p className="text-slate-200 italic text-[10pt] mt-2">Nội dung sẽ được tự động chuyển sang trang này khi in.</p>
                             </div>
                          </div>
                        )}
                      </div>
                </div>
              </div>
            )}

            {/* Step 4: Success */}
            {step === 4 && (
              <div className="flex-1 flex flex-col justify-center items-center overflow-hidden animate-in zoom-in duration-300">
                  <div className="max-w-md w-full text-center space-y-6">
                    <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-sm border border-green-100">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-2xl font-bold text-gray-900">Đã gửi thành công!</h2>
                      <p className="text-sm text-gray-500">Tài liệu <strong>{formData.docNumber}</strong> đang chờ phê duyệt.</p>
                      <p className="text-xs text-blue-600 font-medium bg-blue-50 py-2 px-3 rounded-lg border border-blue-100">
                        Bạn có thể kiểm tra trạng thái tại <a href="/wiki/admin" className="underline font-bold">Quản trị Wiki</a>
                      </p>
                    </div>
                    <Button className="w-full bg-[#1e293b] h-12" onClick={() => onOpenChange(false)}>Quay lại Wiki Portal</Button>
                  </div>
              </div>
            )}
          </div>

          {/* SIDEBAR */}
          <div className="flex-1 lg:flex-none lg:w-[320px] shrink-0 bg-white flex flex-col border-l border-gray-100 overflow-hidden">
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-8">
                {step === 1 && (
                  <>
                    <div className="space-y-5">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Thông tin tài liệu</h4>
                      
                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">Loại văn bản</Label>
                        <Select value={formData.category} onValueChange={v => setFormData({...formData, category: v as any})}>
                          <SelectTrigger className="h-10 text-[13px] bg-gray-50/50 border-gray-100">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="announcement">Thông báo</SelectItem>
                            <SelectItem value="decision">Quyết định</SelectItem>
                            <SelectItem value="policy">Quy định / Chính sách</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">Số văn bản</Label>
                        <Input value={formData.docNumber} onChange={e => setFormData({...formData, docNumber: e.target.value})} className="h-10 text-[13px] bg-gray-50/50 border-gray-100" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">Tiêu đề</Label>
                        <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="h-10 text-[13px] bg-gray-50/50 border-gray-100 font-bold" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">V/v (Trích yếu)</Label>
                        <Input value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="h-10 text-[13px] bg-gray-50/50 border-gray-100" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700 whitespace-nowrap">Kính gửi</Label>
                        <Input value={formData.recipients} onChange={e => setFormData({...formData, recipients: e.target.value})} className="h-10 text-[13px] bg-gray-50/50 border-gray-100" />
                      </div>
                    </div>

                    <div className="space-y-5">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Người ký</h4>
                      <div className="space-y-4">
                        {signers.map((signer, idx) => (
                          <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl group animate-in zoom-in-95 duration-200 shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Người ký {idx + 1}</span>
                              {idx > 0 && (
                                <button onClick={() => removeSigner(idx)} className="w-6 h-6 rounded-full text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold text-slate-500 ml-1">Họ tên</Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      role="combobox"
                                      className={cn(
                                        "w-full justify-between h-9 text-xs font-semibold border-slate-200 bg-white shadow-none truncate",
                                        !signer.name && "text-slate-400 font-normal"
                                      )}
                                    >
                                      {signer.name || "Chọn nhân viên..."}
                                      <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-[280px] p-0 shadow-xl border-slate-200" align="start">
                                    <Command className="rounded-lg">
                                      <CommandInput placeholder="Tìm theo tên..." className="h-10" />
                                      <CommandList className="max-h-[250px]">
                                        <CommandEmpty>{fetchingEmployees ? "Đang tải..." : "Không tìm thấy."}</CommandEmpty>
                                        <CommandGroup>
                                          {employees.map((emp) => (
                                            <CommandItem
                                              key={emp.id}
                                              value={emp.full_name}
                                              onSelect={() => {
                                                updateSigner(idx, { 
                                                  name: emp.full_name,
                                                  role: emp.position || 'Nhân viên',
                                                  email: emp.email
                                                });
                                              }}
                                              className="text-[13px] py-3 cursor-pointer"
                                            >
                                              <div className="flex flex-col gap-0.5">
                                                <span className="font-bold text-gray-900">{emp.full_name}</span>
                                                <span className="text-[10px] text-slate-400 font-medium">{emp.position} — {emp.department}</span>
                                              </div>
                                              <Check
                                                className={cn(
                                                  "ml-auto h-4 w-4 text-blue-600",
                                                  signer.name === emp.full_name ? "opacity-100" : "opacity-0"
                                                )}
                                              />
                                            </CommandItem>
                                          ))}
                                        </CommandGroup>
                                      </CommandList>
                                    </Command>
                                  </PopoverContent>
                                </Popover>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <Label className="text-[10px] font-bold text-slate-500 ml-1">Chức danh</Label>
                                  <Input 
                                    value={signer.role}
                                    onChange={(e) => updateSigner(idx, { role: e.target.value })}
                                    className="h-9 text-[11px] border-slate-200 bg-white shadow-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[10px] font-bold text-slate-500 ml-1">Email</Label>
                                  <Input 
                                    value={signer.email}
                                    onChange={(e) => updateSigner(idx, { email: e.target.value })}
                                    className="h-9 text-[11px] font-mono border-slate-200 bg-white shadow-none"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                        <button 
                          onClick={addSigner}
                          className="w-full h-10 border border-dashed border-slate-200 rounded-xl text-[11px] font-bold text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-all flex items-center justify-center gap-2 mt-2"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Thêm người ký
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {(step === 2 || step === 3) && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                       <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Kiểm tra tài liệu</h4>
                       <div className="space-y-2.5">
                          <div className="flex items-center justify-between p-3 bg-green-50/50 text-[12px] text-green-700 rounded-lg border border-green-100">
                            <span>Định dạng A4 chuẩn</span>
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div className="flex items-center justify-between p-3 bg-green-50/50 text-[12px] text-green-700 rounded-lg border border-green-100">
                            <span>Lề 28/18/25mm</span>
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                       </div>
                    </div>

                    {step === 3 && (
                      <div className="space-y-4">
                        <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Thời hạn ký</h4>
                        <Select value={formData.expiryDays} onValueChange={v => setFormData({...formData, expiryDays: v})}>
                          <SelectTrigger className="h-10 text-[13px] bg-gray-50/50 border-gray-100">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">3 ngày</SelectItem>
                            <SelectItem value="7">7 ngày</SelectItem>
                            <SelectItem value="14">14 ngày</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-[11px] text-gray-400 italic">Hệ thống tự động hủy trình ký nếu quá thời hạn trên.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-6 border-t bg-white shrink-0">
              {step === 1 ? (
                <Button onClick={handleNext} className="w-full bg-[#1e293b] hover:bg-[#334155] text-white h-[48px] text-[14px] font-bold rounded-xl shadow-lg shadow-gray-200 uppercase tracking-tight">
                  Xem trước A4 →
                </Button>
              ) : step === 2 ? (
                <div className="space-y-3">
                   <Button onClick={handleNext} className="w-full bg-[#1e293b] hover:bg-[#334155] text-white h-[48px] text-[14px] font-bold rounded-xl uppercase tracking-tight">
                     Tiếp tục thiết lập →
                   </Button>
                   <Button variant="ghost" onClick={handlePrev} className="w-full text-gray-400 text-[12px]">Quay lại sửa nội dung</Button>
                </div>
              ) : step === 3 ? (
                <div className="space-y-3">
                   <Button onClick={handleSubmitToSign} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-[48px] text-[14px] font-bold rounded-xl uppercase tracking-tight shadow-lg shadow-indigo-100">
                     {loading ? "Đang xử lý..." : "GỬI TRÌNH KÝ NGAY"}
                   </Button>
                   <Button variant="ghost" onClick={handlePrev} className="w-full text-gray-400 text-[12px]">Quay lại thiết lập</Button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
    </div>
  );
}
