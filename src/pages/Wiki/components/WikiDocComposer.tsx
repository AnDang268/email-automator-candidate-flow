import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Button 
} from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Paperclip,
  Plus,
  Minus,
  FileText,
  Layout,
  Table,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { docSignService } from '@/services/docSignService';
import { wikiPortalService, WikiCategory } from '@/services/wikiPortalService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDropzone } from 'react-dropzone';
import mammoth from 'mammoth';
import DOMPurify from 'dompurify';
import { cn } from '@/lib/utils';
import { configService } from '@/services/configService';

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
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(initialData?.id || null);
  const [wikiPostId, setWikiPostId] = useState<string | null>(initialData?.wiki_post_id || null);
  const [formData, setFormData] = useState({
    ...initialData,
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
    attachments: [] as { name: string, url: string, path: string }[],
    auto_publish: initialData?.auto_publish ?? false,
    is_pdf_doc: initialData?.is_pdf_doc ?? false,
    pdf_url: initialData?.pdf_url || null,
    is_raw_html: initialData?.is_raw_html ?? (initialData?.signing_config as any)?.is_raw_html ?? false,
    signing_config: {
      show_header: (initialData?.signing_config as any)?.show_header ?? true,
      show_title: (initialData?.signing_config as any)?.show_title ?? true,
      show_recipients: (initialData?.signing_config as any)?.show_recipients ?? true,
      show_footer_noi_nhan: (initialData?.signing_config as any)?.show_footer_noi_nhan ?? true,
      show_pagination: (initialData?.signing_config as any)?.show_pagination ?? true,
      show_signer_block: (initialData?.signing_config as any)?.show_signer_block ?? true,
      orientation: (initialData?.signing_config as any)?.orientation ?? 'portrait',
      papersize: (initialData?.signing_config as any)?.papersize ?? 'A4',
      is_full_width: (initialData?.signing_config as any)?.is_full_width ?? false,
      show_signing_date: (initialData?.signing_config as any)?.show_signing_date ?? false,
      signing_location: (initialData?.signing_config as any)?.signing_location || 'TP. Hồ Chí Minh',
      require_scroll: (initialData?.signing_config as any)?.require_scroll ?? false,
      require_consent: (initialData?.signing_config as any)?.require_consent ?? true,
      hide_excel_headers: (initialData?.signing_config as any)?.hide_excel_headers ?? false,
    }
  });

  const [signers, setSigners] = useState<any[]>(
    initialData?.signers?.length 
      ? initialData.signers.map((s: any) => ({
          id: s.id,
          name: s.signer_name || s.name,
          role: s.signer_role || s.role,
          email: s.signer_email || s.email,
          status: s.status || 'pending',
          signature_data: s.signature_data,
          signature_url: s.signature_url,
          signed_at: s.signed_at,
          method: s.method,
          consent_given: s.consent_given
        }))
      : [
          { name: 'Ngụy Kim Thanh', role: 'Giám đốc', email: 'thanhnx@kienthanhtin.com' }
        ]
  );

  const [companyInfo, setCompanyInfo] = useState({
    name: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
    subName: 'Silent Rotation - Super Solution',
    logoUrl: '/logo-ktt-do.png'
  });

  useEffect(() => {
    const loadCompanyConfig = async () => {
      try {
        const [info] = await Promise.all([
          configService.getCompanyInfo()
        ]);
        setCompanyInfo({
          name: info.name,
          subName: 'Silent Rotation - Super Solution',
          logoUrl: '/logo-ktt.png'
        });
      } catch (err) {
        console.error('Error loading company info:', err);
      }
    };
    loadCompanyConfig();
  }, []);

  const [employees, setEmployees] = useState<any[]>([]);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [zoom, setZoom] = useState(0.65);
  const [isEditingRawHtml, setIsEditingRawHtml] = useState(false);
  const [isEditingContent, setIsEditingContent] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (previewRef.current && isEditingContent) {
      previewRef.current.focus();
    }
  }, [isEditingContent]);

  const handleContentBlur = () => {
    if (previewRef.current && isEditingContent) {
      setFormData((prev: any) => ({ 
        ...prev, 
        content: previewRef.current?.innerHTML || prev.content 
      }));
    }
  };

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
      let docId = documentId;
      const docPayload: any = {
        title: formData.title,
        doc_number: formData.docNumber,
        subject: formData.subject,
        recipients: formData.recipients,
        category: formData.category,
        content_html: formData.content,
        auto_publish: formData.auto_publish,
        is_pdf_doc: formData.is_pdf_doc,
        pdf_url: formData.pdf_url,
        is_raw_html: formData.is_raw_html,
        signing_config: {
          ...formData.signing_config,
          is_raw_html: formData.is_raw_html ?? false
        }
      };

      if (!docId) {
        const result = await docSignService.createDocument(docPayload);
        if (result.success && result.data) {
          docId = result.data.id;
          setDocumentId(docId);
          await docSignService.addSigners(docId, signers.map((s: any) => ({
            signer_name: s.name,
            signer_role: s.role,
            signer_email: s.email,
            status: s.status,
            signature_data: s.signature_data,
            signature_url: s.signature_url,
            signed_at: s.signed_at,
            method: s.method,
            consent_given: s.consent_given
          })));
        }
      } else {
        await docSignService.updateDocument(docId, docPayload);
        await docSignService.updateSigners(docId, signers.map((s: any) => ({
          id: s.id,
          signer_name: s.name,
          signer_role: s.role,
          signer_email: s.email,
          status: s.status,
          signature_data: s.signature_data,
          signature_url: s.signature_url,
          signed_at: s.signed_at,
          method: s.method,
          consent_given: s.consent_given
        })));
      }

      if (docId) {
        const displayTitle = formData.title === 'THÔNG BÁO' && formData.subject 
          ? formData.subject 
          : formData.title;

        const wikiData = {
          title: displayTitle,
          summary: formData.subject || `Tài liệu trình ký: ${formData.docNumber}`,
          content: { html: formData.content },
          category: formData.category as WikiCategory,
          is_public: false,
          docsign_id: docId,
          tags: formData.wikiTags,
          attachment_urls: formData.attachments.map((a: any) => a.url),
          attachment_paths: formData.attachments.map((a: any) => a.path)
        };

        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, wikiData);
        } else {
          const { data: existingPost } = await supabase
            .from('company_wiki_posts')
            .select('id')
            .eq('docsign_id', docId)
            .maybeSingle();

          if (existingPost) {
            setWikiPostId(existingPost.id);
            await wikiPortalService.updatePost(existingPost.id, wikiData);
          } else {
            const wikiResult = await wikiPortalService.createPostUnconstrained(wikiData);
            if (wikiResult.success && wikiResult.data) {
              setWikiPostId(wikiResult.data.id);
            }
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
        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, {
            summary: `Đang trình ký: ${formData.docNumber}`,
            is_important: true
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
  };

  const renderPreviewSigningDate = () => {
    if (!formData.signing_config?.show_signing_date) return null;
    
    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const location = formData.signing_config?.signing_location || 'TP. Hồ Chí Minh';
    
    return (
      <div className="text-right my-6 font-serif italic text-[12pt] text-slate-700">
        {location}, ngày {day} tháng {month} năm {year}
      </div>
    );
  };

  const renderPreviewSignatureBlock = () => (
    <div className={cn(
      "grid gap-x-12 gap-y-12",
      (formData.signing_config?.orientation === 'landscape' || signers.length > 2) ? "grid-cols-2" : "grid-cols-1"
    )} style={{ width: '100%' }}>
      {signers.map((s: any, idx) => (
         <div key={idx} className={cn(
            "flex flex-col items-center text-center page-break-inside-avoid",
            signers.length === 1 ? "ml-auto w-1/2" : ""
          )}>
            <p className="text-[11pt] font-bold text-slate-800 uppercase mb-2 min-h-[24px]">
              {s.role || 'PHÊ DUYỆT'}
            </p>
            
            <div className="w-full min-h-[120px] flex flex-col items-center justify-center relative py-2">
              {s.signed_at ? (
                <div className="flex flex-col items-center justify-center min-h-[60px] relative">
                  {(s.signature_data?.startsWith('data:image') || s.signature_url) ? (
                    <img 
                      src={s.signature_url || s.signature_data} 
                      className="h-12 w-auto object-contain mix-blend-multiply" 
                      alt="Signature" 
                      style={{ maxHeight: '70px', maxWidth: '180px' }}
                    />
                  ) : (
                    <div style={{ fontFamily: '"Great Vibes", cursive', fontSize: '18pt', color: '#1e40af', lineHeight: 1 }} className="pt-2">
                      {s.signature_data?.startsWith('type:') ? s.signature_data.split('type:')[1] : s.signer_name || s.name}
                    </div>
                  )}
                  <div className="text-[7pt] text-green-600 font-bold mt-1 opacity-70">
                    ✓ ĐÃ KÝ DIGITAL {new Date(s.signed_at).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              ) : (
                <div className="w-4/5 h-16 border-b border-dashed border-slate-200 flex items-center justify-center">
                  <span className="text-slate-200 text-[9px] uppercase font-bold tracking-widest">(Chờ ký duyệt)</span>
                </div>
              )}
            </div>
            <p className="text-[11pt] font-bold text-slate-900 mt-1">{s.name}</p>
         </div>
      ))}
    </div>
  );

  const removeSigner = (idx: number) => {
    setSigners(signers.filter((_, i) => i !== idx));
  };

  const updateSigner = (idx: number, data: any) => {
    const newSigners = [...signers];
    newSigners[idx] = { ...newSigners[idx], ...data };
    setSigners(newSigners);
  };

  const updateSigningConfig = (newConfig: any) => {
    setFormData((prev: any) => ({
      ...prev,
      signing_config: {
        ...(prev.signing_config || {}),
        ...newConfig
      }
    }));
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await wikiPortalService.uploadPDF(file);
      if (result.success && result.data) {
        const newAttachment = {
          name: file.name,
          url: result.data.url,
          path: result.data.path
        };
        setFormData((prev: any) => ({
          ...prev,
          attachments: [...(prev.attachments || []), newAttachment]
        }));
      }
    } catch (error) {
      console.error('Error uploading attachment:', error);
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      attachments: prev.attachments.filter((_: any, i: number) => i !== idx)
    }));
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
      } else if (file.name.endsWith('.pdf')) {
        const result = await wikiPortalService.uploadPDF(file);
        if (result.success && result.data) {
           const useAsMain = formData.content.length < 50 || window.confirm(`Sử dụng file "${file.name}" làm văn bản chính?`);
           const uploadData = result.data as any;
           if (useAsMain) {
             setFormData((prev: any) => ({ 
               ...prev, 
               is_pdf_doc: true, 
               pdf_url: uploadData.url,
               is_raw_html: false,
               title: file.name.replace('.pdf', '').toUpperCase()
             }));
           } else {
             const newAttachment = { name: file.name, url: uploadData.url, path: uploadData.path };
             setFormData((prev: any) => ({ ...prev, attachments: [...(prev.attachments || []), newAttachment] }));
           }
        }
      } else if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
        const text = await file.text();
        const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        const bodyContent = bodyMatch ? bodyMatch[1] : text;
        const rawStyles = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
          .map(m => m[1]).join('\n');

        const scopeClass = `html-import-${Date.now()}`;
        const scopedStyle = rawStyles
          .replace(/\.ritz\b/g, `.${scopeClass} .ritz`)
          .replace(/\.waffle\b/g, `.${scopeClass} .waffle`)
          .replace(/\.grid-container\b/g, `.${scopeClass} .grid-container`)
          + `
          .${scopeClass} .ritz .waffle tr:first-child, 
          .${scopeClass} .ritz .waffle td:first-child,
          .${scopeClass} .ritz .waffle th:first-child { display: none !important; }
          `;

        const wrappedHtml = `
          <div class="${scopeClass}" style="overflow-x:auto;width:100%;font-family:Times New Roman,serif">
            <style>${scopedStyle}</style>
            ${bodyContent}
          </div>`;

        const cleanHtml = DOMPurify.sanitize(wrappedHtml, {
          ADD_TAGS: ['style'],
          ADD_ATTR: ['class', 'style', 'colspan', 'rowspan', 'dir', 'id', 'cellspacing', 'cellpadding', 'width', 'height', 'valign', 'align'],
          FORCE_BODY: false
        });

        setFormData((prev: any) => ({
          ...prev,
          content: cleanHtml,
          is_raw_html: true,
          is_pdf_doc: false,
          pdf_url: null,
          signing_config: {
            ...prev.signing_config,
            show_header: false,
            show_title: false,
            show_recipients: false,
            show_footer_noi_nhan: false,
            hide_excel_headers: true,
          },
          title: prev.title || file.name.replace(/\.(html|htm)$/, '').replace(/-/g, ' ').toUpperCase()
        }));
      }
    } catch (error) {
      console.error('File import error:', error);
    } finally {
      setUploading(false);
    }
  }, [formData.content]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    validator: (file) => {
      const name = file.name.toLowerCase();
      if (name.endsWith('.html') || name.endsWith('.htm') || name.endsWith('.docx') || name.endsWith('.pdf')) {
        return null;
      }
      return { code: 'unsupported-type', message: 'Hỗ trợ .docx, .pdf, .html' };
    },
    multiple: false
  });

  return (
    <div id="wiki-composer-root" className="fixed inset-0 z-[40] w-full h-[100dvh] flex flex-col p-0 overflow-hidden bg-white outline-none">
      <style>{`
        @media print {
          body { visibility: hidden !important; background: white !important; margin: 0 !important; }
          .print-hidden, .print-static-footer { display: none !important; }
          .print-container { visibility: visible !important; display: block !important; position: static !important; width: 100% !important; margin: 0 !important; }
          @page { size: A4; margin: 15mm 15mm 20mm 25mm; }
          .print-footer { position: fixed; bottom: 0; left: 0; right: 0; display: flex !important; justify-content: space-between; padding: 8mm 15mm; border-top: 0.1pt solid #eee; }
          .page-number-counter::after { counter-increment: page; content: "Trang " counter(page); }
        }
        .wiki-content-view td, .wiki-content-view th { position: relative; }
        .wiki-content-view[contenteditable="true"] td, .wiki-content-view[contenteditable="true"] th { border: 1px dotted #ccc !important; min-width: 40px; }
      `}</style>

      {/* TOPBAR */}
      <div className="h-[64px] min-h-[64px] border-b flex items-center px-6 bg-white shrink-0 z-50 justify-between print-hidden">
        <div className="flex items-center gap-6">
          <span className="font-black text-[18px] text-red-700 tracking-tighter">KTT DocSign</span>
          <div className="hidden sm:block w-[1px] h-4 bg-gray-200 mx-2" />
          <span className="hidden sm:block text-[14px] font-medium text-gray-500">
            {step === 1 ? 'Soạn thảo' : step === 2 ? 'Xem trước' : 'Gửi trình ký'}
          </span>
        </div>
        
        <div className="flex items-center gap-4 flex-1 justify-end">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center shrink-0">
                <div 
                  onClick={() => step > s.id && setStep(s.id)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all",
                    step === s.id ? "bg-[#2563eb] text-white" : step > s.id ? "bg-white text-gray-800 cursor-pointer" : "text-gray-400"
                  )}
                >
                  <span className="text-[11px] whitespace-nowrap">{s.name}</span>
                </div>
                {i < steps.length - 1 && <div className="w-4 h-[1px] bg-gray-100 mx-1" />}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={async () => { await handleSaveDraft(); onOpenChange(false); }} disabled={loading}>
              {loading ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <RotateCcw className="w-3 h-3 mr-2" />}
              LƯU & ĐÓNG
            </Button>
            <Button variant="outline" size="sm" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              {isSidebarOpen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="rounded-full"><X className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row bg-[#f8fafc] overflow-hidden min-h-0 relative">
        {/* MAIN AREA */}
        <div className="flex-[2] flex flex-col min-w-0 bg-[#f8fafc] lg:border-r border-gray-100 overflow-hidden relative">
          {step === 1 && (
            <div className="flex-1 flex flex-col overflow-hidden p-6 gap-6">
              <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                {formData.is_pdf_doc ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-50">
                    <Paperclip className="w-10 h-10 text-red-600 mb-4" />
                    <h3 className="text-xl font-bold mb-2">Chế độ ký trực tiếp trên PDF</h3>
                    <p className="text-slate-500 mb-6 text-center max-w-md">Đang sử dụng file PDF làm nội dung chính.</p>
                    <div className="flex gap-4">
                      <Button variant="outline" onClick={() => setFormData((prev: any) => ({ ...prev, is_pdf_doc: false, pdf_url: null }))}>GỠ FILE</Button>
                      <Button onClick={() => setStep(2)}>XEM TRƯỚC <Eye className="w-4 h-4 ml-2" /></Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    {formData.is_raw_html ? (
                      <div className="flex-1 overflow-hidden flex flex-col bg-slate-100 p-4 sm:p-10">
                         <div className="mb-4 flex items-center gap-2">
                           <Button size="sm" variant={!isEditingRawHtml ? "default" : "outline"} onClick={() => setIsEditingRawHtml(false)}>XEM TRƯỚC</Button>
                           <Button size="sm" variant={isEditingRawHtml ? "default" : "outline"} onClick={() => setIsEditingRawHtml(true)}>SOURCE CODE</Button>
                           <Button size="sm" variant={isEditingContent ? "default" : "outline"} onClick={() => setIsEditingContent(!isEditingContent)}>EDIT TRỰC TIẾP</Button>
                         </div>
                         <div className="flex-1 overflow-auto flex justify-center">
                           {isEditingRawHtml ? (
                             <textarea
                               className="w-full h-full p-6 font-mono text-sm bg-slate-900 text-indigo-100 rounded-xl"
                               value={formData.content}
                               onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                             />
                           ) : (
                             <div 
                               ref={previewRef}
                               contentEditable={isEditingContent}
                               onBlur={handleContentBlur}
                               className={cn(
                                 "bg-white shadow-xl p-[15mm] wiki-content-view outline-none transition-all mx-auto",
                                 formData.signing_config?.is_full_width ? "w-full min-h-screen" : (
                                   formData.signing_config?.papersize === 'A2' ? (formData.signing_config?.orientation === 'landscape' ? "w-[594mm]" : "w-[420mm]") :
                                   formData.signing_config?.papersize === 'A3' ? (formData.signing_config?.orientation === 'landscape' ? "w-[420mm]" : "w-[297mm]") :
                                   (formData.signing_config?.orientation === 'landscape' ? "w-[297mm]" : "w-[210mm]")
                                 )
                               )}
                               style={{ fontFamily: 'Times New Roman, serif' }}
                               dangerouslySetInnerHTML={{ __html: formData.content }} 
                             />
                           )}
                         </div>
                      </div>
                    ) : (
                      <RichTextEditor content={formData.content} onChange={(content) => setFormData({ ...formData, content })} />
                    )}
                  </div>
                )}
              </div>
              
              {!formData.is_pdf_doc && !formData.is_raw_html && (
                <div {...getRootProps()} className="p-4 border-2 border-dashed rounded-xl text-center bg-white hover:border-blue-500 cursor-pointer">
                  <input {...getInputProps()} />
                  <p className="text-sm text-gray-500">Kéo thả file .DOCX, .HTML hoặc .PDF vào đây</p>
                </div>
              )}
            </div>
          )}

          {(step === 2 || step === 3) && (
            <div className="flex-1 flex flex-col overflow-auto bg-slate-50 p-6 items-center bg-white relative">
              <style>{`
                ${(formData.signing_config as any)?.hide_excel_headers ? `.wiki-content-view tr:first-child, .wiki-content-view td:first-child { display: none !important; }` : ''}
                .wiki-content-view table { border-collapse: collapse !important; width: 100% !important; }
                .wiki-content-view td, .wiki-content-view th { border: 1px solid #000 !important; }
              `}</style>

              <div className="absolute top-6 right-6 z-10 flex flex-col gap-2 print-hidden">
                <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(z + 0.1, 1.5))}><Plus className="w-4 h-4" /></Button>
                <div className="text-[10px] font-bold text-center text-gray-400">{Math.round(zoom * 100)}%</div>
                <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(z - 0.1, 0.4))}><Minus className="w-4 h-4" /></Button>
                <Button onClick={() => window.print()} className="bg-slate-900 text-white">IN / TẢI PDF</Button>
              </div>

              <div 
                className="bg-white shadow-2xl mx-auto origin-top transition-all duration-300 print:shadow-none print:transform-none print:!w-full print-container"
                style={{ 
                  width: formData.signing_config?.is_full_width ? '100%' : (
                    formData.signing_config?.papersize === 'A2' ? (formData.signing_config?.orientation === 'landscape' ? '594mm' : '420mm') :
                    formData.signing_config?.papersize === 'A3' ? (formData.signing_config?.orientation === 'landscape' ? '420mm' : '297mm') :
                    (formData.signing_config?.orientation === 'landscape' ? '297mm' : '210mm')
                  ),
                  minHeight: '297mm',
                  padding: '10mm 15mm 25mm 25mm',
                  transform: `scale(${zoom})`,
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                {!formData.is_pdf_doc ? (
                  <>
                    {formData.signing_config?.show_header !== false && (
                      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px' }}>
                        <tbody>
                          <tr>
                            <td style={{ border: '1pt solid #000', width: '20%', textAlign: 'center', padding: '10px' }}><img src={companyInfo.logoUrl} style={{ maxHeight: '60px' }} alt="Logo" /></td>
                            <td style={{ border: '1pt solid #000', width: '30%', padding: '10px' }}><strong>{companyInfo.name}</strong></td>
                            <td style={{ border: '1pt solid #000', width: '50%', padding: '5px' }}>
                               <p>SỐ: {formData.docNumber}</p>
                               <p>NGÀY: {new Date().toLocaleDateString('vi-VN')}</p>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    <h1 style={{ fontSize: '18pt', fontWeight: 'bold', textAlign: 'center', margin: '30px 0' }}>{formData.title}</h1>
                    {formData.signing_config?.show_recipients !== false && <div className="mb-6 font-bold text-[12pt]">Kính gửi: {formData.recipients}</div>}
                    <div className="prose max-w-none text-[12pt] flex-1 text-justify wiki-content-view" dangerouslySetInnerHTML={{ __html: formData.content }} />
                    {renderPreviewSigningDate()}
                    <div className="mt-10">{renderPreviewSignatureBlock()}</div>
                  </>
                ) : (
                  <iframe src={formData.pdf_url} className="w-full h-full min-h-[800px] border-none" />
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white">
              <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
              <h2 className="text-2xl font-bold mb-2">Hoàn tất!</h2>
              <p className="text-gray-500 mb-8">Mã hồ sơ: #{formData.docNumber}</p>
              <Button onClick={() => onOpenChange(false)}>XONG</Button>
            </div>
          )}
        </div>

        {/* SIDEBAR */}
        {isSidebarOpen && (
          <div className="lg:w-[320px] shrink-0 bg-white border-l border-gray-100 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-8">
                {step === 1 && (
                  <>
                    <div className="space-y-4">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Thông tin chung</h4>
                      <div className="space-y-2">
                        <Label className="text-xs">Tiêu đề</Label>
                        <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="h-9 text-xs" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Khổ giấy</Label>
                        <div className="flex gap-2">
                          {['A4', 'A3', 'A2'].map(sz => (
                            <Button key={sz} variant={formData.signing_config?.papersize === sz ? "default" : "outline"} size="sm" onClick={() => updateSigningConfig({papersize: sz})} className="h-7 text-[10px]">{sz}</Button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Hướng</Label>
                        <div className="flex gap-2">
                          <Button variant={formData.signing_config?.orientation === 'portrait' ? "default" : "outline"} size="sm" onClick={() => updateSigningConfig({orientation: 'portrait'})} className="h-7 text-[10px]">DỌC</Button>
                          <Button variant={formData.signing_config?.orientation === 'landscape' ? "default" : "outline"} size="sm" onClick={() => updateSigningConfig({orientation: 'landscape'})} className="h-7 text-[10px]">NGANG</Button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Hiển thị</h4>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="flex flex-col gap-2">
                            <Label className="text-[10px] uppercase font-bold text-slate-400">Ngày ký</Label>
                            <Switch checked={formData.signing_config?.show_signing_date} onCheckedChange={val => updateSigningConfig({show_signing_date: val})} />
                         </div>
                         <div className="flex flex-col gap-2">
                            <Label className="text-[10px] uppercase font-bold text-slate-400">Rộng toàn màn hình</Label>
                            <Switch checked={formData.signing_config?.is_full_width} onCheckedChange={val => updateSigningConfig({is_full_width: val})} />
                         </div>
                      </div>
                      {formData.signing_config?.show_signing_date && (
                        <Input value={formData.signing_config?.signing_location} onChange={e => updateSigningConfig({signing_location: e.target.value})} placeholder="TP. Hồ Chí Minh" className="h-8 text-xs" />
                      )}
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Người ký</h4>
                      <div className="space-y-3">
                        {signers.map((s, idx) => (
                          <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                            <Input value={s.name} onChange={e => updateSigner(idx, {name: e.target.value})} className="h-8 text-xs" placeholder="Họ tên" />
                            <Input value={s.role} onChange={e => updateSigner(idx, {role: e.target.value})} className="h-8 text-[11px]" placeholder="Chức danh" />
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={addSigner} className="w-full text-[10px] h-8">+ THÊM NGƯỜI KÝ</Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>

            <div className="p-6 border-t bg-white">
              <Button onClick={handleNext} className="w-full bg-[#1e293b] hover:bg-[#334155] text-white font-bold h-11">
                {step === 1 ? 'XEM TRƯỚC →' : step === 2 ? 'TIẾP TỤC →' : 'GỬI TRÌNH KÝ'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
