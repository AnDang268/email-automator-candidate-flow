import { useState } from 'react';
import { 
  Button 
} from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Eye, 
  FileEdit, 
  UserPlus,
  CheckCircle2,
  Globe,
  Trash2,
  RotateCcw,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { docSignService } from '@/services/docSignService';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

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
    <div id="wiki-composer-root" className="fixed inset-0 z-[100] w-full h-[100dvh] flex flex-col p-0 overflow-hidden bg-white outline-none">
        
        {/* TOPBAR (Prototype Fidelity) */}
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
            {/* Step Pills (Pill style with horizontal scroll if needed) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mask-fade-right py-1 flex-nowrap">
              {steps.map((s, i) => (
                <div key={s.id} className="flex items-center group shrink-0">
                  <div 
                    onClick={() => step > s.id && setStep(s.id)}
                    className={cn(
                      "flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full border transition-all pointer-events-none",
                      step === s.id ? "bg-[#2563eb] text-white border-[#2563eb] font-bold" : 
                      step > s.id ? "bg-white text-gray-800 border-gray-300 font-bold pointer-events-auto cursor-pointer hover:border-gray-400" : 
                      "bg-white text-gray-400 border-gray-100 font-medium"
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
                   onClick={() => {
                     console.log("Closing composer...");
                     onOpenChange(false);
                   }}
                 >
                   <X className="w-5 h-5" />
                 </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row bg-[#f8fafc] overflow-hidden min-h-0 relative">
          {/* MAIN AREA (Left - Editor col) */}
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
                      {inputMode === 'compose' ? (
                        <div className="flex-1 overflow-hidden h-full">
                          <RichTextEditor 
                            content={formData.content} 
                            onChange={html => setFormData({...formData, content: html})}
                            minHeight="100%"
                          />
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center p-12 text-center text-gray-400 italic">
                          Tính năng đang được phát triển nâng cao...
                        </div>
                      )}
                    </div>
                </div>
              </div>
            )}

            {/* Step 2 & 3: Preview */}
            {(step === 2 || step === 3) && (
              <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-300">
                  <div className="flex-1 overflow-y-auto bg-slate-500/10 p-4 sm:p-12 flex flex-col items-center scrollbar-hide relative group">
                    {/* Zoom controls float */}
                    <div className="absolute top-6 left-6 flex items-center gap-3 bg-white/90 backdrop-blur shadow-sm p-1.5 rounded-lg border z-10">
                      <button onClick={() => setZoom(Math.max(0.4, zoom - 0.1))} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded">-</button>
                      <span className="text-xs font-bold min-w-[40px] text-center">{Math.round(zoom * 100)}%</span>
                      <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded">+</button>
                    </div>

                    <div 
                      className="bg-white shadow-2xl origin-top transition-transform duration-300 mb-20"
                      style={{ 
                        transform: `scale(${zoom})`,
                        width: '210mm', 
                        minHeight: '297mm', 
                        padding: '28mm 18mm 20mm 25mm',
                        fontFamily: '"Times New Roman", Times, serif',
                        color: '#000'
                      }}
                    >
                      {/* A4 Content same as before but refined styles */}
                      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '25px' }}>
                        <tbody>
                          <tr>
                            <td style={{ border: '0.75pt solid #111', width: '21%', textAlign: 'center', padding: '10px' }}>
                              <div className="bg-red-50 text-red-600 font-bold p-2 rounded text-[10px]">LOGO</div>
                            </td>
                            <td style={{ border: '0.75pt solid #111', width: '41%', padding: '12px', textAlign: 'center' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '13pt', lineHeight: '1.2' }}>CÔNG TY TNHH<br/>KIÊN THÀNH TÍN</div>
                              <div style={{ borderTop: '0.5pt solid #111', width: '40%', margin: '8px auto 0' }}></div>
                            </td>
                            <td style={{ border: '0.75pt solid #111', width: '38%', padding: '0', fontSize: '9pt' }}>
                              <div style={{ borderBottom: '0.75pt solid #111', padding: '6px 12px' }}>Số hiệu: <strong>{formData.docNumber}</strong></div>
                              <div style={{ borderBottom: '0.75pt solid #111', padding: '6px 12px' }}>Loại TL: {formData.category === 'announcement' ? 'Thông báo' : formData.category === 'decision' ? 'Quyết định' : 'Chính sách'}</div>
                              <div style={{ padding: '6px 12px' }}>Ngày ký: {new Date().toLocaleDateString('vi-VN')}</div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div style={{ textAlign: 'center', marginBottom: '35px', marginTop: '30px' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '16pt', textTransform: 'uppercase' }}>{formData.title}</div>
                        <div style={{ fontStyle: 'italic', fontSize: '12pt', marginTop: '10px' }}>V/v: {formData.subject}</div>
                      </div>
                      <div style={{ marginBottom: '25px', fontSize: '12pt', fontWeight: 'bold' }}>Kính gửi: {formData.recipients}</div>
                      <div className="prose prose-sm max-w-none" style={{ fontSize: '12pt', lineHeight: '1.65', textAlign: 'justify' }} dangerouslySetInnerHTML={{ __html: formData.content || '<p>&nbsp;</p>' }} />
                      <div style={{ marginTop: '80px', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>Nơi nhận:</div>
                          <div style={{ fontSize: '10pt', color: '#666', marginTop: '10px' }}>- Như trên;<br/>- Lưu: P. HCNS.</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>{signers[0]?.role || 'GIÁM ĐỐC'}</div>
                          <div style={{ height: '100px' }} />
                          <div style={{ fontWeight: 'bold', fontSize: '12pt' }}>{signers[0]?.name || 'Ngụy Kim Thanh'}</div>
                        </div>
                      </div>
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
                    </div>
                    <Button className="w-full bg-[#1e293b] h-12" onClick={() => onOpenChange(false)}>Quay lại Wiki Portal</Button>
                  </div>
              </div>
            )}
          </div>

          {/* SIDEBAR (Right - Fixed width) */}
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
                      <div className="space-y-3">
                        {signers.map((s, idx) => (
                          <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50/80 rounded-xl border border-gray-100 group relative">
                            <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] font-bold border border-blue-100">
                              {s.name ? s.name.split(' ').pop()?.substring(0,2).toUpperCase() : idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[13px] font-bold text-gray-900 truncate flex items-center gap-1.5">
                                {s.name || "Chưa nhập"}
                                <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 shadow-[0_0_5px_rgba(250,204,21,0.5)]" />
                              </div>
                              <div className="text-[10px] text-gray-500 truncate uppercase mt-0.5">{s.role || "Chức vụ"} — Ký duyệt</div>
                            </div>
                            <button onClick={() => removeSigner(idx)} className="w-7 h-7 rounded-full text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button 
                          onClick={addSigner}
                          className="w-full h-10 border border-dashed border-gray-200 rounded-xl text-[12px] text-gray-400 hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                        >
                          + Thêm người ký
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




