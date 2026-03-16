import { useState } from 'react';
import { 
  Dialog,
  DialogContent,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ChevronRight, 
  ChevronLeft, 
  Send, 
  Eye, 
  FileEdit, 
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Globe,
  Lock,
  Plus,
  Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { wikiPortalService } from '@/services/wikiPortalService';
import { docSignService } from '@/services/docSignService';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

interface WikiDocComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: any) => void;
  initialData?: any;
}

const DOCUMENT_TEMPLATES = [
  {
    id: 'announcement',
    name: 'Thông báo',
    title: 'THÔNG BÁO',
    subject: 'V/v: [Nội dung trích yếu]',
    recipients: 'Toàn thể nhân viên Công ty TNHH Kiên Thành Tín',
    content: '<p>Căn cứ tình hình hoạt động của Công ty và nhu cầu quản lý...</p><p><b>Công ty TNHH Kiên Thành Tín thông báo:</b></p><p>1. [Nội dung thứ nhất]</p><p>2. [Nội dung thứ hai]</p><p>Trân trọng.</p>'
  },
  {
    id: 'decision',
    name: 'Quyết định',
    title: 'QUYẾT ĐỊNH',
    subject: 'V/v: [Quyết định công việc / Nhân sự]',
    recipients: 'Các Phòng/Ban và cá nhân có liên quan',
    content: '<p style="text-align: center;"><b>GIÁM ĐỐC CÔNG TY TNHH KIÊN THÀNH TÍN</b></p><p>- Căn cứ Điều lệ Công ty TNHH Kiên Thành Tín;</p><p>- Căn cứ nhu cầu thực tế và năng lực cán bộ;</p><p style="text-align: center;"><b>QUYẾT ĐỊNH:</b></p><p><b>Điều 1:</b> [Nội dung quyết định]</p><p><b>Điều 2:</b> Các bộ phận và cá nhân có tên tại Điều 1 chịu trách nhiệm thi hành quyết định này.</p>'
  },
  {
    id: 'policy',
    name: 'Quy định / Chính sách',
    title: 'QUY ĐỊNH',
    subject: 'V/v: [Ban hành quy định chính sách mới]',
    recipients: 'Toàn thể CBNV Công ty',
    content: '<p>Để đảm bảo tính thống nhất và chuyên nghiệp trong vận hành...</p><p><b>I. QUY CHẾ CHUNG</b></p><p>1. [Nội dung]</p><p><b>II. QUY TRÌNH THỰC HIỆN</b></p><p>1. [Bước 1]</p><p>2. [Bước 2]</p>'
  }
];



export function WikiDocComposer({
  open,
  onOpenChange,
  initialData
}: Omit<WikiDocComposerProps, 'onSave'>) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(null);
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

  const [signers, setSigners] = useState<any[]>(initialData?.signers || [
    { name: 'Ngụy Kim Thanh', role: 'Giám đốc', email: 'thanhnx@kienthanhtin.com' }
  ]);

  const steps = [
    { id: 1, name: 'Soạn thảo', icon: FileEdit },
    { id: 2, name: 'Xem trước A4', icon: Eye },
    { id: 3, name: 'Gửi trình ký', icon: UserPlus },
    { id: 4, name: 'Phát hành Wiki', icon: Globe },
  ];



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
      if (!documentId) {
        const result = await docSignService.createDocument({
          title: formData.title,
          doc_number: formData.docNumber,
          subject: formData.subject,
          recipients: formData.recipients,
          category: formData.category,
          content_html: formData.content
        });
        if (result.success && result.data) {
          setDocumentId(result.data.id);
          await docSignService.addSigners(result.data.id, signers.map(s => ({
            signer_name: s.name,
            signer_role: s.role,
            signer_email: s.email
          })));
        }
      }
    } catch (error) {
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
        toast({ title: "Thành công", description: "Đã bắt đầu quy trình trình ký" });
        setStep(4);
      }
    } catch (error) {
      toast({ title: "Lỗi", description: "Không thể gửi trình ký", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePublishToWiki = async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const docResult = await docSignService.getDocumentById(documentId);
      if (!docResult.success || !docResult.data) {
        throw new Error(docResult.error || "Không tìm thấy văn bản DocSign");
      }
      const doc = docResult.data;
      const wikiResult = await wikiPortalService.createPost({
        title: doc.title,
        summary: doc.subject,
        content: { html: doc.content_html || '' },
        category: doc.category as any,
        tags: formData.wikiTags,
        is_public: formData.wikiScope === 'public',
        docsign_id: doc.id,
        published_at: new Date().toISOString()
      });
      if (!wikiResult.success) {
        throw new Error(wikiResult.error || "Lỗi khi tạo bài viết Wiki");
      }
      toast({ 
        title: "Thành công", 
        description: "Văn bản đã được phê duyệt và phát hành lên Wiki Portal" 
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({ 
        title: "Lỗi", 
        description: error.message || "Không thể phát hành văn bản", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const [inputMode, setInputMode] = useState<'compose' | 'paste' | 'upload'>('compose');
  const [zoom, setZoom] = useState(0.65);

  // const addTag = () => { // Removed unused function
  //   if (formData.newTag && !formData.wikiTags.includes(formData.newTag)) {
  //     setFormData({
  //       ...formData,
  //       wikiTags: [...formData.wikiTags, formData.newTag],
  //       newTag: ''
  //     });
  //   }
  // };

  // const removeTag = (tag: string) => { // Removed unused function
  //   setFormData({
  //     ...formData,
  //     wikiTags: formData.wikiTags.filter((t: string) => t !== tag)
  //   });
  // };

  const addSigner = () => {
    setSigners([...signers, { name: '', role: '', email: '' }]);
    toast({ title: "Đã thêm hàng người ký", description: "Vui lòng nhập thông tin người phê duyệt" });
  };

  const removeSigner = (idx: number) => {
    setSigners(signers.filter((_, i) => i !== idx));
  };





  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed inset-0 z-50 max-w-none w-full h-[100dvh] m-0 rounded-none border-none flex flex-col p-0 overflow-hidden bg-white shadow-none transform-none translate-x-0 translate-y-0 top-0 left-0 outline-none">
        {/* TOPBAR (Redesigned) */}
        <div className="h-14 min-h-[56px] border-b flex items-center px-5 gap-4 bg-white shrink-0 z-50">
          <span className="font-bold text-[15px] text-red-700 tracking-tight shrink-0">DocSign — KTT</span>
          <div className="w-[1px] h-5 bg-gray-200" />
          <span className="text-[13px] font-medium text-gray-600 truncate mr-auto">
            {step === 1 ? 'Soạn thảo tài liệu' : step === 2 ? 'Xem trước A4' : step === 3 ? 'Gửi trình ký' : 'Phát hành Wiki'}
          </span>
          
          <div className="flex items-center gap-1 sm:gap-2">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center">
                <button 
                  onClick={() => step > s.id && setStep(s.id)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all shrink-0",
                    step === s.id ? "bg-gray-50 text-blue-700 border border-blue-100" : 
                    step > s.id ? "text-green-600 cursor-pointer" : "text-gray-400 opacity-50 pointer-events-none"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded-full flex items-center justify-center text-[9px]",
                    step === s.id ? "bg-blue-600 text-white" : 
                    step > s.id ? "bg-green-600 text-white" : "bg-gray-200 text-gray-500"
                  )}>
                    {step > s.id ? <CheckCircle2 className="w-3 h-3" /> : s.id}
                  </div>
                  <span className="hidden md:inline">{s.name}</span>
                </button>
                {i < steps.length - 1 && <div className="w-2 sm:w-4 h-[1px] bg-gray-100 mx-1 shrink-0" />}
              </div>
            ))}
          </div>
          <button onClick={() => onOpenChange(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors ml-2">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex bg-[#f8fafc]">
          {step === 1 && (
            <div className="flex-1 flex overflow-hidden">
              {/* MAIN EDITOR AREA */}
              <div className="flex-1 flex flex-col overflow-hidden p-5">
                <div className="flex border-b mb-4">
                  <button 
                    onClick={() => setInputMode('compose')}
                    className={cn(
                      "px-6 py-3 text-[12px] font-medium border-b-2 transition-all",
                      inputMode === 'compose' ? "text-blue-700 border-blue-700" : "text-gray-500 border-transparent hover:text-gray-700"
                    )}
                  >
                    Soạn thảo trực tiếp
                  </button>
                  <button 
                    onClick={() => setInputMode('paste')}
                    className={cn(
                      "px-6 py-3 text-[12px] font-medium border-b-2 transition-all",
                      inputMode === 'paste' ? "text-blue-700 border-blue-700" : "text-gray-500 border-transparent hover:text-gray-700"
                    )}
                  >
                    Paste từ Word
                  </button>
                  <button 
                    onClick={() => setInputMode('upload')}
                    className={cn(
                      "px-6 py-3 text-[12px] font-medium border-b-2 transition-all",
                      inputMode === 'upload' ? "text-blue-700 border-blue-700" : "text-gray-500 border-transparent hover:text-gray-700"
                    )}
                  >
                    Upload DOCX / PDF
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 bg-white rounded-xl border shadow-sm">
                  {inputMode === 'compose' ? (
                    <RichTextEditor 
                      content={formData.content} 
                      onChange={html => setFormData({...formData, content: html})}
                      minHeight="calc(100vh - 280px)"
                    />
                  ) : inputMode === 'paste' ? (
                    <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                      <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-4">
                        <FileEdit className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2">Dán nội dung từ Word</h3>
                      <p className="text-sm text-gray-500 max-w-sm">Nhấn Ctrl+V để dán nội dung. Hệ thống sẽ tự động làm sạch và chuẩn hóa định dạng theo A4.</p>
                      <Button variant="outline" className="mt-6" onClick={() => setInputMode('compose')}>Chuyển sang soạn thảo</Button>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-gray-100 m-4 rounded-xl">
                      <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4">
                        <Send className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2">Kéo thả hoặc chọn file</h3>
                      <p className="text-sm text-gray-500">Hỗ trợ .docx, .doc, .pdf (Tối đa 10MB)</p>
                      <Button variant="outline" className="mt-6">Chọn file tài liệu</Button>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDEBAR (320px) */}
              <div className="w-[320px] shrink-0 border-l bg-white flex flex-col overflow-hidden">
                <ScrollArea className="flex-1">
                  <div className="p-5 space-y-6">
                    <div className="space-y-4">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">Thông tin tài liệu</h4>
                      
                      <div className="space-y-2">
                        <Label className="text-[12px] font-semibold text-gray-700">Loại văn bản</Label>
                        <Select value={formData.category} onValueChange={v => setFormData({...formData, category: v as any})}>
                          <SelectTrigger className="h-9 text-[13px] bg-gray-50/50">
                            <SelectValue placeholder="Chọn loại" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="announcement">Thông báo</SelectItem>
                            <SelectItem value="decision">Quyết định</SelectItem>
                            <SelectItem value="policy">Quy định / Chính sách</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[12px] font-semibold text-gray-700">Số văn bản</Label>
                        <Input 
                          value={formData.docNumber} 
                          onChange={e => setFormData({...formData, docNumber: e.target.value})}
                          className="h-9 text-[13px] bg-gray-50/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[12px] font-semibold text-gray-700">Tiêu đề</Label>
                        <Input 
                          value={formData.title} 
                          onChange={e => setFormData({...formData, title: e.target.value})}
                          className="h-9 text-[13px] bg-gray-50/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[12px] font-semibold text-gray-700">V/v (Trích yếu)</Label>
                        <Input 
                          value={formData.subject} 
                          onChange={e => setFormData({...formData, subject: e.target.value})}
                          className="h-9 text-[13px] bg-gray-50/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[12px] font-semibold text-gray-700">Kính gửi</Label>
                        <Input 
                          value={formData.recipients} 
                          onChange={e => setFormData({...formData, recipients: e.target.value})}
                          className="h-9 text-[13px] bg-gray-50/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">Người ký phê duyệt</h4>
                      <div className="space-y-2">
                        {signers.map((s, idx) => (
                          <div key={idx} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg border border-gray-100 group relative">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                              {s.name ? s.name.split(' ').pop()?.substring(0,2).toUpperCase() : idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] font-bold text-gray-900 truncate">{s.name || "Chưa nhập tên"}</div>
                              <div className="text-[10px] text-gray-400 truncate uppercase">{s.role || "Chức vụ"}</div>
                            </div>
                            <button 
                              onClick={() => removeSigner(idx)}
                              className="w-6 h-6 rounded-full bg-red-50 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <button 
                          onClick={addSigner}
                          className="w-full h-9 border border-dashed border-gray-200 rounded-lg text-[12px] text-gray-500 hover:bg-gray-50 transition-colors mt-2 flex items-center justify-center gap-2"
                        >
                          <Plus className="w-3 h-3" /> Thêm người ký
                        </button>
                      </div>
                    </div>
                  </div>
                </ScrollArea>

                <div className="p-5 border-t bg-gray-50">
                  <Button 
                    onClick={handleNext} 
                    disabled={loading}
                    className="w-full bg-[#1e293b] hover:bg-[#334155] text-white h-11 text-[13px] font-bold transition-all"
                  >
                    {loading ? "Đang xử lý..." : "Xem trước A4 →"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {(step === 2 || step === 3) && (
            <div className="flex-1 flex overflow-hidden">
              {/* PREVIEW AREA */}
              <div className="flex-1 overflow-y-auto bg-slate-500 p-8 flex flex-col items-center scrollbar-hide">
                <div className="flex items-center gap-4 mb-6 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 self-start lg:self-center">
                  <span className="text-[11px] text-white/70">Thu phóng:</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setZoom(Math.max(0.4, zoom - 0.1))} className="w-7 h-7 bg-white/20 hover:bg-white/30 text-white rounded text-sm">-</button>
                    <span className="text-[12px] text-white font-bold min-w-[32px] text-center">{Math.round(zoom * 100)}%</span>
                    <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))} className="w-7 h-7 bg-white/20 hover:bg-white/30 text-white rounded text-sm">+</button>
                  </div>
                </div>
                
                <div 
                  className="bg-white shadow-2xl origin-top transition-transform duration-200"
                  style={{ 
                    transform: `scale(${zoom})`,
                    width: '210mm', 
                    minHeight: '297mm', 
                    padding: '28mm 18mm 20mm 25mm', // Strict Administrative margins
                    fontFamily: '"Times New Roman", Times, serif',
                    color: '#000',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '25px', tableLayout: 'fixed' }}>
                    <tbody>
                      <tr>
                        <td style={{ border: '1pt solid #111', width: '21%', textAlign: 'center', padding: '10px' }}>
                          <img src="/logo-ktt-do.png" style={{ maxHeight: '60px', width: 'auto', margin: '0 auto' }} alt="Logo" />
                        </td>
                        <td style={{ border: '1pt solid #111', width: '41%', padding: '12px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '13pt', lineHeight: '1.2', textTransform: 'uppercase' }}>CÔNG TY TNHH<br/>KIÊN THÀNH TÍN</div>
                          <div style={{ borderTop: '0.5pt solid #111', width: '40%', margin: '8px auto 0' }}></div>
                        </td>
                        <td style={{ border: '1pt solid #111', width: '38%', padding: '0', fontSize: '9pt', verticalAlign: 'top' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                              <tr>
                                <td style={{ borderBottom: '1pt solid #111', padding: '6px 12px' }}>Số hiệu: <strong>{formData.docNumber}</strong></td>
                              </tr>
                              <tr>
                                <td style={{ borderBottom: '1pt solid #111', padding: '6px 12px' }}>Loại TL: {formData.category === 'announcement' ? 'Thông báo' : formData.category === 'decision' ? 'Quyết định' : 'Chính sách'}</td>
                              </tr>
                              <tr>
                                <td style={{ padding: '6px 12px' }}>Ngày ký: {new Date().toLocaleDateString('vi-VN')}</td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div style={{ textAlign: 'center', marginBottom: '35px', marginTop: '20px' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16pt', textTransform: 'uppercase', marginBottom: '8px' }}>{formData.title}</div>
                    <div style={{ fontStyle: 'italic', fontSize: '12pt' }}>V/v: {formData.subject}</div>
                  </div>
                  <div style={{ marginBottom: '25px', fontSize: '12pt', fontWeight: 'bold' }}>Kính gửi: {formData.recipients}</div>
                  <div className="doc-preview-content" style={{ fontSize: '12pt', lineHeight: '1.65', textAlign: 'justify' }} dangerouslySetInnerHTML={{ __html: formData.content }} />
                  <div style={{ marginTop: '60px', display: 'grid', gridTemplateColumns: '1fr 1fr', pageBreakInside: 'avoid' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>Nơi nhận:</div>
                      <div style={{ fontSize: '10pt', color: '#333', marginTop: '8px' }}>- Như trên;<br/>- Lưu: P. HCNS.</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>{signers[0]?.role || 'GIÁM ĐỐC'}</div>
                      <div style={{ height: '90px' }} />
                      <div style={{ fontWeight: 'bold', fontSize: '12pt' }}>{signers[0]?.name || 'Ngụy Kim Thanh'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar for Step 2/3 */}
              <div className="w-[320px] shrink-0 border-l bg-white flex flex-col p-5 space-y-6">
                <div className="space-y-4">
                  <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">Kiểm tra tài liệu</h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100 text-[12px] text-green-700">
                      <CheckCircle2 className="w-4 h-4" /> <span>Header chuẩn Audit v2.1</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100 text-[12px] text-green-700">
                      <CheckCircle2 className="w-4 h-4" /> <span>Lề chuẩn 28/18/25mm</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100 text-[12px] text-amber-700">
                      <AlertCircle className="w-4 h-4" /> <span>Chưa có chữ ký thực</span>
                    </div>
                  </div>
                </div>

                {step === 3 && (
                  <div className="space-y-4 pt-6 border-t">
                    <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">Gửi trình ký</h4>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-bold uppercase text-gray-400">Thời hạn</Label>
                        <Select value={formData.expiryDays} onValueChange={v => setFormData({...formData, expiryDays: v})}>
                          <SelectTrigger className="h-9 bg-gray-50/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">3 ngày</SelectItem>
                            <SelectItem value="7">7 ngày</SelectItem>
                            <SelectItem value="14">14 ngày</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl space-y-2">
                        <p className="text-[11px] text-blue-700 font-bold uppercase tracking-tight">Quy trình thông báo</p>
                        <p className="text-[11px] text-blue-600 leading-relaxed italic">Hệ thống sẽ gửi email có link ký online cho các nhân sự đã thiết lập.</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-auto space-y-3">
                  <Button variant="outline" onClick={handlePrev} className="w-full h-11 text-[13px] font-bold">← Quay lại sửa</Button>
                  {step === 2 ? (
                    <Button onClick={handleNext} className="w-full bg-[#1e293b] hover:bg-[#334155] text-white h-11 text-[13px] font-bold">Tiếp tục: Gửi trình ký →</Button>
                  ) : (
                    <Button onClick={handleSubmitToSign} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-11 text-[13px] font-bold">GỬI TRÌNH KÝ NGAY</Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex-1 flex overflow-hidden">
               {/* Final Success Screen (Full screen centered) */}
               <div className="flex-1 flex flex-col items-center justify-center p-12 overflow-y-auto">
                 <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border p-12 text-center space-y-8 scale-110">
                   <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                     <CheckCircle2 className="w-10 h-10" />
                   </div>
                   <div className="space-y-2">
                     <h2 className="text-2xl font-black text-gray-900">Đã gửi thành công!</h2>
                     <p className="text-sm text-gray-500">Tài liệu <strong>{formData.docNumber}</strong> đang chờ phê duyệt từ {signers.length} người ký.</p>
                   </div>
                   
                   <div className="p-5 bg-gray-50 rounded-2xl border text-left space-y-4">
                     <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-400">Quản lý hiển thị</h3>
                     {/* Wiki scope buttons */}
                     <div className="grid grid-cols-2 gap-2">
                        <Button 
                          variant={formData.wikiScope === 'internal' ? 'default' : 'outline'}
                          onClick={() => setFormData({...formData, wikiScope: 'internal'})}
                          className="gap-2 h-10 text-[12px]"
                        >
                          <Lock className="w-4 h-4" /> Nội bộ
                        </Button>
                        <Button 
                          variant={formData.wikiScope === 'public' ? 'default' : 'outline'}
                          onClick={() => setFormData({...formData, wikiScope: 'public'})}
                          className="gap-2 h-10 text-[12px]"
                        >
                          <Globe className="w-4 h-4" /> Công khai
                        </Button>
                      </div>
                   </div>

                   <Button 
                    onClick={handlePublishToWiki} 
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 h-14 text-lg font-bold shadow-lg shadow-green-100"
                   >
                     {loading ? "Đang xử lý..." : "THIẾT LẬP WIKI PORTAL"}
                   </Button>
                   <Button variant="ghost" className="w-full text-gray-400" onClick={() => onOpenChange(false)}>Đóng trình soạn thảo</Button>
                 </div>
               </div>
            </div>
          )}

          {/* Sidebar Info (Hidden on mobile and during Step 1) */}
          <div className={cn(
            "w-80 border-l bg-white p-6 space-y-6 hidden xl:block",
            step === 1 && "xl:hidden" // Hide on step 1 to give more space to editor
          )}>
            <div className="space-y-3">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Trạng thái thực thi</h4>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <span className="text-xs font-bold uppercase">{step === 4 ? "Sẵn sàng phát hành" : "Đang soạn thảo / Thiết lập"}</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Thuộc tính A4</h4>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-400">Khổ giấy</span>
                  <span className="font-bold text-gray-700">A4 (Portrait)</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-400">Typography</span>
                  <span className="font-bold text-gray-700">Times New Roman</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-400">Line Height</span>
                  <span className="font-bold text-gray-700">1.65 (Standard)</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-400">Audit Ratio</span>
                  <span className="font-bold text-indigo-600 underline decoration-indigo-200 underline-offset-4">21% : 41% : 38%</span>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Người ký phê duyệt</h4>
              <ScrollArea className="h-48 pr-2">
                <div className="space-y-3">
                  {signers.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500 border">
                        {idx + 1}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-gray-800 text-xs truncate">{s.name || "Chưa nhập tên"}</span>
                        <span className="text-[10px] text-gray-400 truncate uppercase tracking-tighter">{s.role || "Chức vụ"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t bg-white sticky bottom-0 z-10 flex items-center justify-between sm:justify-between shadow-[0_-4px_10px_-5px_rgba(0,0,0,0.05)]">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all font-medium">Bỏ qua & Đóng</Button>
          <div className="flex gap-3">
            {step > 1 && step < 4 && (
              <Button variant="outline" onClick={handlePrev} className="gap-2 border-gray-300 h-11 px-6 font-semibold">
                <ChevronLeft className="w-4 h-4" /> Quay lại
              </Button>
            )}
            {step === 1 && (
              <Button onClick={handleNext} disabled={loading} className="gap-2 bg-blue-600 hover:bg-blue-700 h-11 px-6 font-bold shadow-md shadow-blue-200">
                Lưu & Xem A4 <ChevronRight className="w-4 h-4" />
              </Button>
            )}
            {step === 2 && (
              <Button onClick={handleNext} className="gap-2 bg-blue-600 hover:bg-blue-700 h-11 px-6 font-bold shadow-md shadow-blue-200">
                Tiếp tục thiết lập người ký <ChevronRight className="w-4 h-4" />
              </Button>
            )}
            {step === 3 && (
              <Button onClick={handleSubmitToSign} disabled={loading} className="gap-2 bg-indigo-600 hover:bg-indigo-700 h-11 px-8 font-bold shadow-md shadow-indigo-200">
                {loading ? "Đang gửi..." : "GỬI TRÌNH KÝ NGAY"} <Send className="w-4 h-4" />
              </Button>
            )}
            {step === 4 && (
              <Button onClick={() => onOpenChange(false)} variant="outline" className="h-11 px-6">Đóng trình soạn thảo</Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
