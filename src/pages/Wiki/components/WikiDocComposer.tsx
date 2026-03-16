import { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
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

const DocThumbnail = ({ type }: { type: string }) => (
  <div className="w-full aspect-[1/1.414] bg-white border border-gray-200 shadow-sm relative overflow-hidden group-hover:border-blue-300 transition-colors">
    {/* Mock Header Block */}
    <div className="p-1 space-y-0.5 border-b bg-gray-50/50">
      <div className="flex gap-0.5">
        <div className="w-2 h-2 bg-gray-200 rounded-sm" />
        <div className="flex-1 h-2 bg-gray-100 rounded-sm" />
        <div className="w-3 h-2 bg-gray-200 rounded-sm" />
      </div>
    </div>
    {/* Mock Content Lines */}
    <div className="p-2 space-y-1">
      <div className="w-2/3 h-1 bg-gray-100 rounded-full mx-auto" />
      <div className="w-1/2 h-0.5 bg-gray-50 rounded-full mx-auto" />
      <div className="space-y-0.5 pt-2">
        <div className="w-full h-0.5 bg-gray-100 rounded-full" />
        <div className="w-full h-0.5 bg-gray-100 rounded-full" />
        <div className="w-4/5 h-0.5 bg-gray-100 rounded-full" />
      </div>
    </div>
    {/* Type Overlay */}
    <div className="absolute inset-0 flex items-center justify-center bg-blue-600/0 group-hover:bg-blue-600/5 transition-colors">
      <span className="text-[8px] font-black text-blue-600 opacity-0 group-hover:opacity-100 uppercase tracking-tighter">Sử dụng</span>
    </div>
  </div>
);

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

  const applyTemplate = (tpl: typeof DOCUMENT_TEMPLATES[0]) => {
    setFormData({
      ...formData,
      title: tpl.title,
      subject: tpl.subject,
      recipients: tpl.recipients,
      category: tpl.id as any,
      content: tpl.content
    });
    // Trigger scroll to form on mobile or smaller screens if needed
    toast({ title: "Đã áp dụng mẫu", description: `Đã tự động điền cấu trúc ${tpl.name}` });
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

  const addTag = () => {
    if (formData.newTag && !formData.wikiTags.includes(formData.newTag)) {
      setFormData({
        ...formData,
        wikiTags: [...formData.wikiTags, formData.newTag],
        newTag: ''
      });
    }
  };

  const removeTag = (tag: string) => {
    setFormData({
      ...formData,
      wikiTags: formData.wikiTags.filter((t: string) => t !== tag)
    });
  };

  const renderStepIcon = (s: typeof steps[0]) => {
    const isActive = step === s.id;
    const isDone = step > s.id;
    return (
      <div className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-medium transition-all shrink-0",
        isActive ? "bg-blue-50 text-blue-700 border border-blue-200" : 
        isDone ? "text-green-600" : "text-gray-400"
      )}>
        <div className={cn(
          "w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[10px]",
          isActive ? "bg-blue-600 text-white" : 
          isDone ? "bg-green-600 text-white" : "bg-gray-200 text-gray-500"
        )}>
          {isDone ? <CheckCircle2 className="w-3 h-3" /> : s.id}
        </div>
        <span className="hidden sm:inline">{s.name}</span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed inset-0 z-50 max-w-none w-full h-[100dvh] m-0 rounded-none border-none flex flex-col p-0 overflow-hidden bg-white shadow-none transform-none translate-x-0 translate-y-0 top-0 left-0">
        <DialogHeader className="px-6 py-4 border-b flex-row items-center justify-between space-y-0 bg-white sticky top-0 z-10">
          <div className="flex flex-col">
            <DialogTitle className="text-lg font-bold text-red-700 uppercase tracking-tight">DocSign — Hệ thống trình ký KTT</DialogTitle>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-medium">Audit v2.1 Compliance</p>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar max-w-[50%] sm:max-w-none">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center">
                {renderStepIcon(s)}
                {i < steps.length - 1 && <div className="w-2 sm:w-4 h-[1px] bg-gray-200 mx-0.5 sm:mx-1 shrink-0" />}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex bg-gray-50">
          {/* Main Content Area */}
          <div className="flex-1 min-w-0 overflow-y-auto">
            <div className="min-h-full p-4 sm:p-8 w-full">
              {step === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10 max-w-[1600px] mx-auto w-full">
                  {/* Left Sidebar: Template Selection (Strictly for Pickers) */}
                  <div className="w-[260px] min-w-[260px] space-y-4 lg:sticky lg:top-0 h-fit max-h-[calc(100vh-180px)] overflow-hidden flex flex-col">
                    <div className="flex items-center gap-2 px-1">
                      <Label className="text-[10px] uppercase font-black text-blue-600 tracking-wider">Mẫu văn bản chuẩn</Label>
                      <div className="h-[1px] flex-1 bg-blue-100" />
                    </div>
                    
                    <ScrollArea className="flex-1 pr-3">
                      <div className="space-y-3 pb-4">
                        {DOCUMENT_TEMPLATES.map(tpl => (
                          <button
                            key={tpl.id}
                            onClick={() => applyTemplate(tpl)}
                            className={cn(
                              "w-full flex gap-3 p-3 rounded-xl border-2 transition-all group text-left",
                              formData.category === tpl.id 
                                ? "bg-blue-50 border-blue-500 ring-2 ring-blue-100" 
                                : "bg-white border-transparent hover:border-blue-200 hover:bg-gray-50/50"
                            )}
                          >
                            <div className="w-16 shrink-0">
                              <DocThumbnail type={tpl.id} />
                            </div>
                            <div className="flex flex-col justify-center min-w-0">
                              <span className={cn(
                                "font-bold text-sm truncate",
                                formData.category === tpl.id ? "text-blue-700" : "text-gray-700"
                              )}>
                                {tpl.name}
                              </span>
                              <span className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-tighter">Audit compliant</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </ScrollArea>
                    
                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 space-y-2 mt-auto">
                      <div className="flex items-center gap-2 text-amber-700">
                        <AlertCircle className="w-3 h-3" />
                        <span className="text-[10px] font-bold uppercase">Lưu ý Layout</span>
                      </div>
                      <p className="text-[10px] text-amber-800 leading-relaxed italic">
                        Toàn bộ mẫu được thiết lập sẵn lề 28/18/20/20 & tỷ lệ Header 21/41/38 theo Audit v2.1.
                      </p>
                    </div>
                  </div>

                  {/* Right Panel: Content Configuration */}
                  <div className="flex-1 min-w-0 space-y-6">
                    <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border space-y-8">
                      <div className="flex items-center gap-3 pb-2 border-b">
                        <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                          <FileEdit className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-xl font-bold text-gray-900 truncate">Thiết lập nội dung</h2>
                          <p className="text-sm text-gray-500">Cấu hình thông tin hành chính và soạn thảo chi tiết</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label className="text-gray-700 font-semibold">Tiêu đề văn bản</Label>
                          <Input 
                            value={formData.title} 
                            onChange={e => setFormData({...formData, title: e.target.value})}
                            placeholder="VD: QUYẾT ĐỊNH, THÔNG BÁO..."
                            className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-700 font-semibold">Số hiệu</Label>
                          <Input 
                            value={formData.docNumber} 
                            onChange={e => setFormData({...formData, docNumber: e.target.value})}
                            placeholder="VD: TB/01/2026/KTT"
                            className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-gray-700 font-semibold">Về việc (Trích yếu)</Label>
                        <Input 
                          value={formData.subject} 
                          onChange={e => setFormData({...formData, subject: e.target.value})}
                          placeholder="Nội dung tóm tắt của văn bản"
                          className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-gray-700 font-semibold">Kính gửi</Label>
                        <Input 
                          value={formData.recipients} 
                          onChange={e => setFormData({...formData, recipients: e.target.value})}
                          className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                        />
                      </div>

                      <div className="space-y-3 pt-2">
                        <Label className="text-gray-700 font-semibold flex items-center justify-between">
                          Nội dung văn bản
                          <span className="text-[10px] font-normal text-blue-500 italic">Dán (Ctrl+V) để giữ định dạng Word</span>
                        </Label>
                        <RichTextEditor 
                          content={formData.content} 
                          onChange={html => setFormData({...formData, content: html})}
                          minHeight="500px"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex justify-center">
                  {/* A4 Preview Container */}
                  <div 
                    className="bg-white shadow-2xl origin-top print:shadow-none"
                    style={{ 
                      width: '210mm', 
                      minHeight: '297mm', 
                      padding: '20mm 15mm 20mm 25mm',
                      fontFamily: '"Times New Roman", Times, serif',
                      color: '#000'
                    }}
                  >
                    {/* HEADER TABLE (Strict Audit v2.1/2.3 - 21/41/38) */}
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

                    {/* TITLE BLOCK */}
                    <div style={{ textAlign: 'center', marginBottom: '35px', marginTop: '20px' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '16pt', textTransform: 'uppercase', marginBottom: '8px' }}>{formData.title}</div>
                      <div style={{ fontStyle: 'italic', fontSize: '12pt' }}>V/v: {formData.subject}</div>
                    </div>

                    {/* RECIPIENTS */}
                    <div style={{ marginBottom: '25px', fontSize: '12pt', fontWeight: 'bold' }}>
                      Kính gửi: {formData.recipients}
                    </div>

                    {/* BODY CONTENT */}
                    <div 
                      className="doc-preview-content"
                      style={{ fontSize: '12pt', lineHeight: '1.65', textAlign: 'justify' }}
                      dangerouslySetInnerHTML={{ __html: formData.content }}
                    />

                    {/* SIGNATURE BLOCK */}
                    <div style={{ marginTop: '60px', display: 'grid', gridTemplateColumns: '1fr 1fr', pageBreakInside: 'avoid' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>Nơi nhận:</div>
                        <div style={{ fontSize: '10pt', color: '#333', marginTop: '8px' }}>- Như trên;<br/>- Lưu: P. HCNS.</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>{signers[0]?.role || 'GIÁM ĐỐC'}</div>
                        <div style={{ height: '90px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}>
                          <span style={{ fontSize: '9pt', color: '#999', fontStyle: 'italic' }}>(Vùng ký tay)</span>
                        </div>
                        <div style={{ fontWeight: 'bold', fontSize: '12pt' }}>{signers[0]?.name || 'Ngụy Kim Thanh'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="max-w-4xl mx-auto space-y-8 w-full">
                  <div className="bg-white rounded-2xl shadow-sm border p-8 space-y-6">
                    <div className="flex items-center gap-3 pb-2 border-b">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                        <UserPlus className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">Thiết lập người ký</h2>
                        <p className="text-sm text-gray-500">Người ký sẽ nhận được link qua email để thực hiện ký online</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {signers.map((s, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border-2 border-indigo-50 bg-indigo-50/30 group">
                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            <div className="space-y-1">
                              <Label className="text-xs font-bold text-indigo-700">Họ tên</Label>
                              <Input 
                                value={s.name} 
                                onChange={e => {
                                  const newSigners = [...signers];
                                  newSigners[idx].name = e.target.value;
                                  setSigners(newSigners);
                                }}
                                className="bg-white"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs font-bold text-indigo-700">Chức vụ</Label>
                              <Input 
                                value={s.role} 
                                onChange={e => {
                                  const newSigners = [...signers];
                                  newSigners[idx].role = e.target.value;
                                  setSigners(newSigners);
                                }}
                                className="bg-white"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs font-bold text-indigo-700">Email nhận trình ký</Label>
                              <Input 
                                value={s.email} 
                                onChange={e => {
                                  const newSigners = [...signers];
                                  newSigners[idx].email = e.target.value;
                                  setSigners(newSigners);
                                }}
                                className="bg-white"
                              />
                            </div>
                          </div>
                          <div className="flex items-end pb-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => setSigners(signers.filter((_, i) => i !== idx))}
                              className="text-red-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      <Button 
                        variant="outline" 
                        onClick={() => setSigners([...signers, { name: '', role: '', email: '' }])}
                        className="w-full border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50 h-12"
                      >
                        <Plus className="w-4 h-4 mr-2" /> Thêm người ký (Đồng phê duyệt)
                      </Button>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label className="font-bold">Hạn ký văn bản</Label>
                        <Select value={formData.expiryDays} onValueChange={v => setFormData({...formData, expiryDays: v})}>
                          <SelectTrigger className="h-11">
                            <SelectValue placeholder="Chọn thời hạn" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">3 ngày làm việc</SelectItem>
                            <SelectItem value="7">7 ngày làm việc</SelectItem>
                            <SelectItem value="14">14 ngày làm việc</SelectItem>
                            <SelectItem value="30">30 ngày làm việc</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                        <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                        <p className="text-xs text-amber-800 leading-tight">Sau khi gửi trình ký, văn bản sẽ bị khóa chỉnh sửa để đảm bảo tính toàn vẹn của hồ sơ điện tử.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="max-w-4xl mx-auto space-y-8 w-full">
                  <div className="bg-white rounded-2xl shadow-sm border p-12 text-center space-y-6">
                    <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Văn bản đã hoàn tất thiết lập!</h2>
                      <p className="text-gray-500 mt-2">Toàn bộ thông tin đã sẵn sàng để phát hành lên Wiki sau khi có đầy đủ chữ ký duyệt.</p>
                    </div>

                    <div className="max-w-md mx-auto p-6 bg-gray-50 rounded-2xl space-y-4 text-left border">
                      <h3 className="font-bold text-gray-900 border-b pb-2">Thiết lập hiển thị Wiki</h3>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs uppercase font-bold text-gray-500">Phạm vi hiển thị</Label>
                          <div className="grid grid-cols-2 gap-2">
                            <Button 
                              variant={formData.wikiScope === 'internal' ? 'default' : 'outline'}
                              onClick={() => setFormData({...formData, wikiScope: 'internal'})}
                              className="gap-2 h-10"
                            >
                              <Lock className="w-4 h-4" /> Nội bộ
                            </Button>
                            <Button 
                              variant={formData.wikiScope === 'public' ? 'default' : 'outline'}
                              onClick={() => setFormData({...formData, wikiScope: 'public'})}
                              className="gap-2 h-10"
                            >
                              <Globe className="w-4 h-4" /> Công khai
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs uppercase font-bold text-gray-500">Tags tài liệu</Label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {formData.wikiTags.map((tag: string) => (
                              <div key={tag} className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs flex items-center gap-1 group">
                                {tag}
                                <button onClick={() => removeTag(tag)} className="hover:text-red-500">×</button>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                              value={formData.newTag} 
                              onChange={e => setFormData({...formData, newTag: e.target.value})}
                              placeholder="Nhấn Enter để thêm tag"
                              onKeyDown={e => e.key === 'Enter' && addTag()}
                              className="h-9 text-sm"
                            />
                            <Button onClick={addTag} size="sm" variant="secondary">Thêm</Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6">
                      <Button 
                        size="lg" 
                        onClick={handlePublishToWiki} 
                        disabled={loading}
                        className="bg-green-600 hover:bg-green-700 h-14 px-10 text-lg font-bold shadow-lg shadow-green-200"
                      >
                        {loading ? "Đang xử lý..." : "PHÁT HÀNH LÊN WIKI"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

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
                {loading ? "Đang lưu..." : "Lưu & Xem A4"} <ChevronRight className="w-4 h-4" />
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
