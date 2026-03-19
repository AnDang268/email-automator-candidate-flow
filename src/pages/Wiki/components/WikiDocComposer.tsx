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
  Table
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
  const [step, setStep] = useState(1);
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
    // is_raw_html: read from top-level OR from signing_config JSONB (set by docPayload on save)
    is_raw_html: initialData?.is_raw_html ?? (initialData?.signing_config as any)?.is_raw_html ?? false,
    signing_config: {
      show_header: (initialData?.signing_config as any)?.show_header ?? true,
      show_title: (initialData?.signing_config as any)?.show_title ?? true,
      show_recipients: (initialData?.signing_config as any)?.show_recipients ?? true,
      show_footer_noi_nhan: (initialData?.signing_config as any)?.show_footer_noi_nhan ?? true,
      show_pagination: (initialData?.signing_config as any)?.show_pagination ?? true,
      show_signer_block: (initialData?.signing_config as any)?.show_signer_block ?? true,
      orientation: (initialData?.signing_config as any)?.orientation ?? 'portrait',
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
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (previewRef.current && isEditingContent) {
      // Auto-focus when entering edit mode
      previewRef.current.focus();
    }
  }, [isEditingContent]);

  const handleContentBlur = () => {
    if (previewRef.current && isEditingContent) {
      setFormData(prev => ({ 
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
      // 1. Create/Update DocSign Document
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
        // Always store is_raw_html in signing_config (JSONB column - always exists)
        signing_config: {
          is_raw_html: formData.is_raw_html ?? false,
          require_scroll: formData.signing_config?.require_scroll ?? false,
          require_consent: formData.signing_config?.require_consent ?? true,
          show_header: formData.signing_config?.show_header ?? true,
          show_title: formData.signing_config?.show_title ?? true,
          show_recipients: formData.signing_config?.show_recipients ?? true,
          show_footer_noi_nhan: formData.signing_config?.show_footer_noi_nhan ?? true,
          show_pagination: formData.signing_config?.show_pagination ?? true,
          show_signer_block: formData.signing_config?.show_signer_block ?? true,
          orientation: formData.signing_config?.orientation ?? 'portrait',
          hide_excel_headers: formData.signing_config?.hide_excel_headers ?? false,
        }
        // NOTE: is_raw_html top-level column requires migration 20260318000000 to be run on Supabase
        // Do NOT add it here to avoid DB 400 error if migration is not yet applied.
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
        // UPDATE existing document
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

      // 2. Create/Update Wiki Post Placeholder (to show in Admin)
      if (docId) {
        // Use subject as title if generic "THÔNG BÁO" provided
        const displayTitle = formData.title === 'THÔNG BÁO' && formData.subject 
          ? formData.subject 
          : formData.title;

        const wikiData = {
          title: displayTitle,
          summary: formData.subject || `Tài liệu trình ký: ${formData.docNumber}`,
          content: { html: formData.content },
          category: formData.category as WikiCategory,
          is_public: false, // Stay as draft in Wiki until published
          docsign_id: docId,
          tags: formData.wikiTags,
          attachment_urls: formData.attachments.map((a: any) => a.url),
          attachment_paths: formData.attachments.map((a: any) => a.path)
        };

        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, wikiData);
        } else {
          // If editing a DocSign doc, maybe it already has a WikiPost?
          const { data: existingPost } = await supabase
            .from('company_wiki_posts')
            .select('id')
            .eq('docsign_id', docId)
            .maybeSingle();

          if (existingPost) {
            setWikiPostId(existingPost.id);
            await wikiPortalService.updatePost(existingPost.id, wikiData);
          } else {
            const wikiResult = await wikiPortalService.createPost(wikiData);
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
        // Update Wiki Post status if it exists
        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, {
            summary: `Đang trình ký: ${formData.docNumber}`,
            is_important: true // Mark as important so it's visible easily
          });
        }
        
        toast({ 
          title: "Thành công", 
          description: documentId ? "Đã cập nhật và tiếp tục quy trình trình ký" : "Đã bắt đầu quy trình trình ký" 
        });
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
                  {/* Priority: Drawn Image (data:image or signature_url) > Typed Text */}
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
        toast({ title: "Đã đính kèm", description: `File ${file.name} đã được tải lên thành công.` });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Error uploading attachment:', error);
      toast({ title: "Lỗi tải lên", description: "Không thể tải lên file đính kèm.", variant: "destructive" });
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

  // ─── Word / File Import Handlers ───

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
        toast({ title: "Tải file DOCX thành công", description: "Nội dung đã được thêm vào cuối trình soạn thảo." });
      } else if (file.name.endsWith('.pdf')) {
        const result = await wikiPortalService.uploadPDF(file);
        if (result.success && result.data) {
           // Proactively ask or just set as main if editor is empty
           const useAsMain = formData.content.length < 50 || window.confirm(`Bạn có muốn sử dụng file "${file.name}" này làm VĂN BẢN KÝ CHÍNH không? \n\n(Nếu chọn OK, trình soạn thảo sẽ bị ẩn đi và file PDF này sẽ là nội dung chính của tài liệu)`);
           const uploadData = result.data as any;
           if (useAsMain) {
             setFormData((prev: any) => ({ 
               ...prev, 
               is_pdf_doc: true, 
               pdf_url: uploadData.url,
               is_raw_html: false, // Ensure raw HTML mode is off
               title: file.name.replace('.pdf', '').toUpperCase() // Auto set title from file name
             }));
             toast({ title: "Đã thiết lập PDF làm văn bản chính", description: "Khổ giấy và nội dung sẽ được tải từ file PDF này." });
           } else {
             // Treat as attachment
             const newAttachment = { name: file.name, url: uploadData.url, path: uploadData.path };
             setFormData((prev: any) => ({ ...prev, attachments: [...(prev.attachments || []), newAttachment] }));
             toast({ title: "Đã thêm đính kèm", description: `File PDF đã được thêm vào danh sách đính kèm.` });
           }
        }
      } else if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
        // HTML file import (e.g. Google Sheets export) - use content as-is
        const text = await file.text();

        // Extract <body> content and all <style> blocks
        const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        const bodyContent = bodyMatch ? bodyMatch[1] : text;
        const rawStyles = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
          .map(m => m[1]).join('\n');

        // Scope CSS to a unique container class so it doesn't bleed into the page
        const scopeClass = `html-import-${Date.now()}`;
        const scopedStyle = rawStyles
          .replace(/\.ritz\b/g, `.${scopeClass} .ritz`)
          .replace(/\.waffle\b/g, `.${scopeClass} .waffle`)
          .replace(/\.grid-container\b/g, `.${scopeClass} .grid-container`)
          // Targeted rules to hide Excel/Google Sheets headers (A,B,C... and 1,2,3...)
          + `
          .${scopeClass} .ritz .waffle tr:first-child, 
          .${scopeClass} .ritz .waffle td:first-child,
          .${scopeClass} .ritz .waffle th:first-child { display: none !important; }
          .${scopeClass} table tr:first-child td[class*="column-header"],
          .${scopeClass} table td[class*="row-header"] { display: none !important; }
          /* Generic spreadsheet export hiding */
          .${scopeClass} .t-plus-header, .${scopeClass} .t-column-header, .${scopeClass} .t-row-header { display: none !important; }
          `;

        // Wrap in scoped container with overflow-x for wide tables
        // IMPORTANT: The <style> MUST be inside a container that the editor treats as the "content"
        const wrappedHtml = `
          <div class="${scopeClass}" style="overflow-x:auto;width:100%;font-family:Times New Roman,serif">
            <style>${scopedStyle}</style>
            ${bodyContent}
          </div>`;

        // Sanitize but preserve table structure and styles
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
              show_signer_block: true,
              show_pagination: true,
              hide_excel_headers: true, // Default to true for HTML imports
            },
          title: prev.title || file.name.replace(/\.(html|htm)$/, '').replace(/-/g, ' ').toUpperCase()
        }));
        toast({ 
          title: "Đã nhập file HTML", 
          description: `Đã tải nội dung từ ${file.name}. Layout gốc được giữ nguyên.`
        });
      }
    } catch (error) {
      console.error('File import error:', error);
      toast({ title: "Lỗi nhập file", description: "Không thể xử lý file này.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }, [toast, formData.content]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    // Do NOT specify 'accept' - Windows often sends .html with non-standard MIME types
    // Use validator ONLY to filter by file extension
    validator: (file) => {
      const name = file.name.toLowerCase();
      if (name.endsWith('.html') || name.endsWith('.htm') || name.endsWith('.docx') || name.endsWith('.pdf')) {
        return null; // valid
      }
      return { code: 'unsupported-type', message: 'Chỉ hỗ trợ .docx, .pdf, .html' };
    },
    multiple: false
  });

  return (
    <div id="wiki-composer-root" className="fixed inset-0 z-[40] w-full h-[100dvh] flex flex-col p-0 overflow-hidden bg-white outline-none">
      <style>{`
        @media print {
          body { 
            visibility: hidden !important; 
            background: white !important; 
            counter-reset: page 0;
            margin: 0 !important;
            padding: 0 !important;
          }
          .print-hidden, .print-static-footer { display: none !important; visibility: hidden !important; }
          
          .print-container { 
            visibility: visible !important; 
            display: block !important;
            position: static !important;
            width: 100% !important; 
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            background: white !important;
          }
          
          @page { 
            size: A4;
            margin: 15mm 15mm 20mm 25mm; 
          }
          
          @page:first {
            margin-top: 10mm;
          }
          .shadow-2xl, .shadow-xl, .shadow-lg { shadow: none !important; box-shadow: none !important; }
          .bg-slate-100, .bg-slate-200, .bg-slate-50, .bg-[#cbd5e1]/30 { background: white !important; }
          .page-break-before { page-break-before: always; }
          
          /* Auto page numbering */
          .print-footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            display: flex !important;
            justify-content: space-between;
            align-items: center;
            font-size: 8pt;
            color: #94a3b8;
            border-top: 0.1pt solid #eee;
            padding: 8mm 15mm;
            z-index: 9999;
            background: white !important;
          }
          .page-number-counter::after {
            counter-increment: page;
            content: "Trang " counter(page);
          }
          
          .doc-id-counter::before {
             content: "Mã hồ sơ: " attr(data-doc-id);
             font-family: sans-serif;
          }
          
          /* Prevent text cutting */
          p, tr, li, h1, h2, h3 { 
            page-break-inside: avoid; 
          }
        }

        /* 📊 Spreadsheet Resizing Helper Classes */
        .wiki-content-view td, .wiki-content-view th {
          position: relative;
        }

        .wiki-content-view[contenteditable="true"] table {
          border-collapse: collapse;
        }

        .wiki-content-view[contenteditable="true"] td, 
        .wiki-content-view[contenteditable="true"] th {
          border: 1px dotted #ccc !important;
          min-width: 40px;
          resize: horizontal;
          overflow: auto;
        }

        /* Hover effect when in direct edit mode */
        .wiki-content-view[contenteditable="true"] *:hover {
          outline: 1px dashed #22c55e;
          background-color: rgba(34, 197, 94, 0.02);
        }
      `}</style>
        {/* TOPBAR */}
        <div className="h-[64px] min-h-[64px] border-b flex items-center px-6 bg-white shrink-0 z-50 justify-between print-hidden">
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
              <div className="flex gap-2">
                 <Button 
                   variant="outline" 
                   size="sm" 
                   className="h-9 px-4 text-[12px] font-bold border-gray-200 text-gray-600 hover:bg-gray-50"
                   onClick={async () => {
                     await handleSaveDraft();
                     onOpenChange(false);
                   }}
                   disabled={loading}
                 >
                   {loading ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <RotateCcw className="w-3 h-3 mr-2" />}
                   LƯU BẢN NHÁP & ĐÓNG
                 </Button>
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
              <div className="flex-1 flex flex-col overflow-hidden p-6 gap-6">
                <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
                  {formData.is_pdf_doc ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-50">
                      <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mb-4">
                        <Paperclip className="w-10 h-10 text-red-600" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-800 mb-2">Chế độ ký trực tiếp trên PDF</h3>
                      <p className="text-slate-500 mb-6 text-center max-w-md">
                        Bạn đang sử dụng file <span className="font-bold text-slate-700">{formData.title}.pdf</span> làm nội dung chính. 
                        Trình soạn thảo văn bản đã được tạm ẩn.
                      </p>
                      <div className="flex gap-4">
                        <Button 
                          variant="outline" 
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => setFormData((prev: any) => ({ ...prev, is_pdf_doc: false, pdf_url: null }))}
                        >
                          <Trash2 className="w-4 h-4 mr-2" /> GỠ FILE & QUAY LẠI SOẠN THẢO
                        </Button>
                        <Button 
                          variant="default"
                          className="bg-indigo-600 hover:bg-indigo-700"
                          onClick={() => setStep(2)}
                        >
                          XEM TRƯỚC VĂN BẢN <Eye className="w-4 h-4 ml-2" />
                        </Button>
                      </div>

                      {/* Display Settings for PDF Mode */}
                      <div className="mt-8 w-full max-w-md p-4 bg-white border border-slate-200 rounded-xl space-y-4">
                         <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                           <RotateCcw className="w-3 h-3" /> Cài đặt hiển thị (Cho in/tải PDF)
                         </h4>
                         <div className="flex items-center justify-between">
                            <Label className="text-xs text-slate-600">Khổ giấy</Label>
                            <div className="flex bg-slate-100 p-1 rounded-lg">
                               <Button 
                                 size="sm" 
                                 variant={formData.signing_config?.orientation !== 'landscape' ? 'secondary' : 'ghost'} 
                                 className="h-7 text-[10px] px-3 font-bold"
                                 onClick={() => setFormData({
                                   ...formData,
                                   signing_config: { ...formData.signing_config, orientation: 'portrait' }
                                 })}
                               >DỌC</Button>
                               <Button 
                                 size="sm" 
                                 variant={formData.signing_config?.orientation === 'landscape' ? 'secondary' : 'ghost'} 
                                 className="h-7 text-[10px] px-3 font-bold"
                                 onClick={() => setFormData({
                                   ...formData,
                                   signing_config: { ...formData.signing_config, orientation: 'landscape' }
                                 })}
                               >NGANG</Button>
                            </div>
                         </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col min-h-0">
                      {formData.is_raw_html ? (
                        /* HTML Import Preview or Editor */
                        <div className="flex-1 overflow-hidden flex flex-col bg-slate-100 p-4 sm:p-10">
                           <div className="mb-4 flex items-center justify-between">
                             <div className="flex items-center gap-2">
                               <Button 
                                 size="sm" 
                                 variant={!isEditingRawHtml ? "default" : "outline"}
                                 className="h-8 text-[11px] font-bold"
                                 onClick={() => setIsEditingRawHtml(false)}
                               >
                                 <Eye className="w-3.5 h-3.5 mr-1.5" /> XEM TRƯỚC
                               </Button>
                               <Button 
                                 size="sm" 
                                 variant={isEditingRawHtml ? "default" : "outline"}
                                 className="h-8 text-[11px] font-bold"
                                 onClick={() => setIsEditingRawHtml(true)}
                               >
                                 <FileText className="w-3.5 h-3.5 mr-1.5" /> SỬA MÃ HTML (SOURCE CODE)
                               </Button>
                                <Button 
                                  size="sm" 
                                  variant={isEditingContent ? "default" : "outline"}
                                  className={cn(
                                    "h-8 text-[11px] font-bold border-[#22c55e]/30 text-[#166534] hover:bg-[#f0fdf4] transition-all",
                                    isEditingContent ? "bg-[#22c55e] text-white hover:bg-[#16a34a] shadow-sm" : "bg-[#f0fdf4]/50"
                                  )}
                                  onClick={() => setIsEditingContent(!isEditingContent)}
                                >
                                  <Layout className="w-3.5 h-3.5 mr-1.5" /> CHỈNH SỬA TRỰC TIẾP (EXCEL)
                                </Button>
                             </div>
                             {isEditingRawHtml && (
                               <p className="text-[10px] text-amber-600 font-bold bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                                 CHẾ ĐỘ CHỈNH SỬA MÃ NGUỒN - CẨN THẬN KHI XÓA CÁC THẺ STYLE
                               </p>
                             )}
                           </div>
                           
                           <div className="flex-1 overflow-auto flex justify-center">
                             {isEditingRawHtml ? (
                               <textarea
                                 className="w-full h-full p-6 font-mono text-sm bg-slate-900 text-indigo-100 rounded-xl shadow-inner outline-none focus:ring-2 focus:ring-indigo-500/20"
                                 value={formData.content}
                                 onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                 spellCheck={false}
                               />
                             ) : (
                               <div 
                                 ref={previewRef}
                                 contentEditable={isEditingContent}
                                 onBlur={handleContentBlur}
                                 className={cn(
                                   "bg-white shadow-xl p-[15mm] wiki-content-view outline-none transition-all",
                                   formData.signing_config?.orientation === 'landscape' ? "w-[297mm] min-h-[210mm]" : "w-[210mm] min-h-[297mm]",
                                   isEditingContent && "ring-4 ring-green-400/30 overflow-x-auto"
                                 )}
                                 style={{ 
                                   fontFamily: 'Times New Roman, serif',
                                   // Inject dynamic styles for "Excel-like" resizing and editing
                                   ...(isEditingContent ? { 
                                     cursor: 'cell', 
                                   } : {})
                                 }}
                                 dangerouslySetInnerHTML={{ __html: formData.content }} 
                               />
                             )}
                           </div>
                        </div>
                      ) : (
                        <RichTextEditor
                          content={formData.content}
                          onChange={(content) => setFormData({ ...formData, content })}
                          placeholder="Nhập nội dung văn bản tại đây..."
                        />
                      )}
                      
                      {/* Flexible Template Config Toggles */}
                      <div className="p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                        {[
                          { id: 'show_header', label: 'Bảng Header' },
                          { id: 'show_title', label: 'Tiêu đề' },
                          { id: 'show_recipients', label: 'Kính gửi' },
                          { id: 'show_footer_noi_nhan', label: 'Nơi nhận' },
                          { id: 'show_signer_block', label: 'Khối ký' },
                          { id: 'show_pagination', label: 'Số trang in' },
                          { id: 'hide_excel_headers', label: 'Ẩn cột/dòng Excel' },
                        ].map((item) => (
                          <div key={item.id} className="flex flex-col gap-2">
                             <Label className="text-[10px] uppercase font-bold text-slate-400 truncate">{item.label}</Label>
                             <Switch 
                               checked={(formData.signing_config as any)?.[item.id] !== false}
                               onCheckedChange={(val) => setFormData({
                                 ...formData,
                                 signing_config: { ...formData.signing_config, [item.id]: val }
                               })}
                             />
                          </div>
                        ))}
                        {/* Orientation Toggle in Editor Mode too */}
                        <div className="flex flex-col gap-2">
                           <Label className="text-[10px] uppercase font-bold text-slate-400">Khổ giấy</Label>
                           <Button 
                             size="sm" 
                             variant="outline" 
                             className="h-8 text-[9px] font-black uppercase tracking-tighter"
                             onClick={() => setFormData((prev: any) => ({
                               ...prev,
                               signing_config: { 
                                 ...prev.signing_config, 
                                 orientation: prev.signing_config?.orientation === 'landscape' ? 'portrait' : 'landscape' 
                               }
                             }))}
                           >
                              {formData.signing_config?.orientation === 'landscape' ? 'NGANG' : 'DỌC'}
                           </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* File Import Dropzone */}
                {!formData.is_pdf_doc && !formData.is_raw_html && (
                  <div {...getRootProps()} className={cn(
                    "p-4 border-2 border-dashed rounded-xl text-center transition-all cursor-pointer",
                    isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300 bg-white"
                  )}>
                    <input {...getInputProps()} />
                    <div className="flex items-center justify-center gap-3">
                      {uploading ? <Loader2 className="w-5 h-5 animate-spin text-blue-600" /> : <UploadCloud className="w-5 h-5 text-gray-400" />}
                      <p className="text-sm text-gray-600">
                        {uploading ? "Đang xử lý tài liệu..." : "Hỗ trợ nhập .DOCX (soạn thảo), .PDF (ký trực tiếp), .HTML (biểu mẫu / Google Sheets)"}
                      </p>
                    </div>
                  </div>
                )}

                {/* HTML mode active indicator - compact */}
                {formData.is_raw_html && (
                  <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span>Nội dung từ file HTML — template KTT đã tắt</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div {...getRootProps()}>
                        <input {...getInputProps()} />
                        <button className="text-[11px] text-blue-600 hover:text-blue-800 font-medium underline">
                          {uploading ? 'Đang tải...' : 'Thay file khác'}
                        </button>
                      </div>
                      <span className="text-slate-300">|</span>
                      <button 
                        className="text-[11px] text-slate-500 hover:text-slate-800 underline"
                        onClick={() => setFormData((p: any) => ({ ...p, is_raw_html: false, content: '' }))}
                      >
                        Dùng template KTT
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2 & 3: Preview */}
            {(step === 2 || step === 3) && (
              <div className="flex-1 flex flex-col overflow-hidden items-center relative group/zoom bg-white">
                <style>{`
                  /* Spreadsheet UI hiding (A, B, C... and 1, 2, 3...) */
                  ${(formData.signing_config as any)?.hide_excel_headers ? `
                  .wiki-content-view .ritz .waffle tr:first-child, 
                  .wiki-content-view .ritz .waffle td:first-child,
                  .wiki-content-view .ritz .waffle th:first-child { display: none !important; }
                  .wiki-content-view table tr:first-child td[class*="column-header"],
                  .wiki-content-view table td[class*="row-header"] { display: none !important; }
                  
                  /* Generic Spreadsheet hiding */
                  .wiki-content-view table > tbody > tr:first-child,
                  .wiki-content-view table > tr:first-child { display: none !important; }
                  .wiki-content-view table td:first-child,
                  .wiki-content-view table th:first-child { display: none !important; }
                  ` : ''}

                  .wiki-content-view table { 
                    border-collapse: collapse !important; 
                    border-spacing: 0 !important;
                    width: 100% !important;
                    table-layout: auto !important;
                  }
                  .wiki-content-view table td, .wiki-content-view table th { 
                    border: 1px solid #000 !important; 
                  }

                  /* Wide "Ghi chú" column support for landscape reports */
                  ${(formData.signing_config as any)?.papersize === 'A2' ? `
                    .wiki-content-view table td:last-child, 
                    .wiki-content-view table th:last-child {
                      min-width: 350px !important;
                      width: auto !important;
                    }
                  ` : ''}

                  .wiki-content-view .t-plus-header, .wiki-content-view .t-column-header, .wiki-content-view .t-row-header { display: none !important; }

                `}</style>
                <div className="absolute top-6 right-6 z-10 flex flex-col gap-2 print-hidden">
                  <div className="bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl p-1.5 shadow-xl flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => setZoom(z => Math.min(z + 0.1, 1.5))}><Plus className="w-4 h-4" /></Button>
                    <div className="h-4 flex items-center justify-center text-[10px] font-bold text-gray-400">{Math.round(zoom * 100)}%</div>
                    <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => setZoom(z => Math.max(z - 0.1, 0.4))}><Minus className="w-4 h-4" /></Button>
                  </div>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold gap-2 shadow-xl"
                    onClick={() => window.print()}
                  >
                    <UploadCloud className="w-4 h-4" /> IN / TẢI PDF
                  </Button>
                </div>

                <div className="flex-1 w-full overflow-auto p-4 sm:p-12 scrollbar-hide py-16">
                  {/* A4 Page Container */}
                  <div 
                    className="bg-white shadow-[0_20px_50px_rgba(0,0,0,0.15)] mx-auto origin-top transition-all duration-300 print:shadow-none print:m-0 print:transform-none print:!p-0 print:!w-full print-container"
                    style={{ 
                      width: formData.is_pdf_doc ? '100%' : (
                        (formData.signing_config as any)?.papersize === 'A2'
                        ? ((formData.signing_config as any)?.orientation === 'landscape' ? '594mm' : '420mm')
                        : (formData.signing_config as any)?.papersize === 'A3' 
                        ? (formData.signing_config?.orientation === 'landscape' ? '420mm' : '297mm')
                        : (formData.signing_config?.orientation === 'landscape' ? '297mm' : '210mm')
                      ),
                      maxWidth: formData.is_pdf_doc ? '1000px' : 'none',
                      minHeight: formData.is_pdf_doc ? 'auto' : (
                        (formData.signing_config as any)?.papersize === 'A2'
                        ? ((formData.signing_config as any)?.orientation === 'landscape' ? '420mm' : '594mm')
                        : (formData.signing_config as any)?.papersize === 'A3' 
                        ? (formData.signing_config?.orientation === 'landscape' ? '297mm' : '420mm')
                        : (formData.signing_config?.orientation === 'landscape' ? '210mm' : '297mm')
                      ),
                      padding: formData.is_pdf_doc ? '0' : '10mm 15mm 25mm 25mm',
                      transform: `scale(${zoom})`,
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >
                    {!formData.is_pdf_doc ? (
                      <>
                        {/* HEADER TABLE - ẩn nếu config tắt */}
                        {formData.signing_config?.show_header !== false && (
                          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px', marginTop: '-10px', tableLayout: 'fixed' }}>
                          <tbody>
                            <tr>
                              <td style={{ border: '1pt solid #111', width: '21%', textAlign: 'center', padding: '8px' }}>
                                <img src={companyInfo.logoUrl} style={{ maxHeight: '55px', width: 'auto', margin: '0 auto', objectFit: 'contain' }} alt="Logo" />
                              </td>
                              <td style={{ border: '1pt solid #111', width: '30%', padding: '8px', verticalAlign: 'middle' }}>
                                <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2px', lineHeight: '1.2', textAlign: 'left' }}>{companyInfo.name}</div>
                                <div style={{ fontSize: '9pt', color: '#555', fontStyle: 'italic', opacity: 0.8, textAlign: 'left' }}>{companyInfo.subName}</div>
                              </td>
                              <td style={{ border: '1pt solid #111', width: '49%', padding: '0' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                  <tbody>
                                    <tr>
                                      <td style={{ borderBottom: '1pt solid #111', padding: '5px 8px', width: '40%', fontSize: '9pt', fontWeight: 'bold', backgroundColor: '#f9fafb' }}>SỐ HIỆU / DOC NO.</td>
                                      <td style={{ borderBottom: '1pt solid #111', padding: '5px 8px', fontSize: '10pt' }}>{formData.docNumber || "VĂN BẢN MỚI"}</td>
                                    </tr>
                                    <tr>
                                      <td style={{ borderBottom: '1pt solid #111', padding: '5px 8px', fontSize: '9pt', fontWeight: 'bold', backgroundColor: '#f9fafb' }}>NGÀY KÝ / DATE</td>
                                      <td style={{ borderBottom: '1pt solid #111', padding: '5px 8px', fontSize: '10pt' }}>
                                        {formData.completed_at || formData.completedAt
                                          ? new Date(formData.completed_at || formData.completedAt).toLocaleDateString('vi-VN') 
                                          : new Date(formData.created_at || Date.now()).toLocaleDateString('vi-VN')}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td style={{ padding: '5px 8px', fontSize: '9pt', fontWeight: 'bold', backgroundColor: '#f9fafb' }}>LOẠI / TYPE</td>
                                      <td style={{ padding: '5px 8px', fontSize: '10pt' }}>{formData.category?.toUpperCase()}</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        )}

                        {/* Title - ẩn nếu config tắt */}
                        {formData.signing_config?.show_title !== false && (
                        <div style={{ textAlign: 'center', marginBottom: '35px', marginTop: '40px' }} className="page-break-inside-avoid">
                           <h1 style={{ fontSize: '18pt', fontWeight: 'bold', textTransform: 'uppercase', margin: '0 0 8px 0', letterSpacing: '0.02em', color: '#0f172a' }}>{formData.title}</h1>
                           {formData.subject && (
                             <p style={{ fontSize: '12pt', fontStyle: 'italic', margin: 0, color: '#334155' }}>V/v: {formData.subject}</p>
                           )}
                        </div>
                        )}

                        {/* Recipients - ẩn nếu config tắt */}
                        {formData.signing_config?.show_recipients !== false && (
                        <div className="mb-6">
                          <p className="text-[12pt] font-bold text-slate-800">Kính gửi: <span className="font-medium">{formData.recipients}</span></p>
                        </div>
                        )}

                        {/* Content */}
                        <div className="flex flex-col flex-1">
                          {formData.content.includes('[[SIGNATURES]]') ? (
                            <>
                              <div 
                                className="prose prose-slate max-w-none text-[12pt] leading-[1.6] text-justify wiki-content-view"
                                dangerouslySetInnerHTML={{ __html: formData.content.split('[[SIGNATURES]]')[0] }} 
                              />
                              <div className="my-10 print:my-10">
                                {renderPreviewSignatureBlock()}
                              </div>
                              <div 
                                className="prose prose-slate max-w-none text-[12pt] leading-[1.6] text-justify wiki-content-view"
                                dangerouslySetInnerHTML={{ __html: formData.content.split('[[SIGNATURES]]')[1] || '' }} 
                              />
                            </>
                          ) : (
                            <div 
                              className="prose prose-slate max-w-none text-[12pt] leading-[1.6] text-justify wiki-content-view flex-1"
                              dangerouslySetInnerHTML={{ __html: formData.content }} 
                            />
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="flex-1 w-full bg-slate-200 min-h-[600px] flex flex-col relative">
                        {/* PDF VIEWER */}
                        <iframe 
                          src={`${formData.pdf_url}#toolbar=0&navpanes=0&scrollbar=1`}
                          className="w-full flex-1 min-h-[800px] border-none shadow-inner"
                          title="PDF Content"
                        />
                        <div className="absolute top-0 right-0 p-2 bg-red-600 text-white text-[10px] font-bold rounded-bl-lg animate-pulse">
                          BẢN GỐC PDF
                        </div>
                      </div>
                    )}

                    {/* Pagination Footer for Print - Common for both modes if enabled */}
                    {formData.signing_config?.show_pagination !== false && (
                      <div className="print-footer hidden print:block mt-auto pt-10">
                        <div className="flex justify-between items-center px-2 py-4 border-t border-slate-100 text-[9pt] text-slate-400">
                          <span>Hệ thống ký số KTT DocSign</span>
                          <span className="page-number-counter font-bold"></span>
                          <span>{documentId?.substring(0,8).toUpperCase() || "DRAFT"}</span>
                        </div>
                      </div>
                    )}

                    {/* Signature Group - Footer version (only if not internal) */}
                    {!formData.is_pdf_doc && 
                     formData.signing_config?.show_signer_block !== false && 
                     !formData.content.includes('[[SIGNATURES]]') && (
                    <div className="mt-10 flex flex-col gap-8 page-break-inside-avoid">
                      {/* Recipients List - ẩn nếu config tắt */}
                      {formData.signing_config?.show_footer_noi_nhan !== false && (
                        <div className="text-[11pt] text-slate-600 space-y-0.5 opacity-80">
                          <p className="font-bold underline uppercase tracking-tight text-[10pt]">Nơi nhận:</p>
                          <p>- Như trên;</p>
                          <p>- Lưu: P. HCNS.</p>
                        </div>
                      )}

                      {/* Signers Grid */}
                      {renderPreviewSignatureBlock()}
                    </div>
                    )}

                    {/* Footer / Page Number - Static preview */}
                    <div className="absolute bottom-8 left-0 right-0 px-[25mm] flex justify-between items-end text-[8pt] text-slate-400 font-medium print-static-footer">
                      <div className="space-y-0.5">
                        <p className="uppercase tracking-widest text-[7pt] font-black text-slate-200">KTT DocSign Secure</p>
                        <p>Mã hồ sơ: {formData.docNumber}</p>
                      </div>
                      <div className="text-right">
                        <p>Trang 1/1</p>
                        <p className="text-[6pt] italic">Tài liệu nội bộ - Bảo mật</p>
                      </div>
                    </div>

                    {/* Fixed Print Footer for Auto Page Numbers */}
                    <div className="hidden print:flex print-footer items-center justify-between">
                       <div className="text-[7pt] opacity-50 font-sans tracking-tight">Mã hồ sơ: {formData.docNumber}</div>
                       <span className="page-number-counter font-bold"></span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Success */}
            {step === 4 && (
              <div className="flex-1 flex flex-col justify-center items-center bg-white print-hidden">
                  <div className="max-w-2xl w-full px-8">
                    <div className="bg-white rounded-[32px] p-10 shadow-2xl shadow-indigo-100/50 border border-slate-100 relative overflow-hidden">
                      {/* Decorative elements */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-12 -mt-12 opacity-50 blur-2xl"></div>
                      <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-50 rounded-full -ml-8 -mb-8 opacity-50 blur-2xl"></div>
                      
                      <div className="relative z-10 text-center space-y-8">
                        <div className="relative inline-block">
                          <div className="w-24 h-24 bg-gradient-to-tr from-green-500 to-emerald-400 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-green-200">
                            <CheckCircle2 className="w-12 h-12" />
                          </div>
                          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white rounded-full shadow-sm flex items-center justify-center">
                            <div className="w-5 h-5 bg-green-500 rounded-full"></div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Gửi trình ký hoàn tất!</h2>
                          <p className="text-slate-500 text-lg">Hệ thống đã chuẩn bị xong hồ sơ mã số <span className="font-bold text-indigo-600">#{formData.docNumber}</span></p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-4">
                          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                            <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Người ký hiện tại</h5>
                            <p className="text-sm font-bold text-slate-700">{signers[0]?.name}</p>
                            <p className="text-[10px] text-slate-400">{signers[0]?.email}</p>
                          </div>
                          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                            <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Thời hạn hiệu lực</h5>
                            <p className="text-sm font-bold text-slate-700">{formData.expiryDays} ngày</p>
                            <p className="text-[10px] text-slate-400">Tự động hủy sau thời hạn</p>
                          </div>
                        </div>

                        <div className="p-6 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 flex items-start gap-4 text-left">
                          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center shrink-0">
                            <Globe className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-indigo-900">Email đã được gửi cho ban phê duyệt</p>
                            <p className="text-[11px] text-indigo-600/80 leading-relaxed">
                              Người ký sẽ nhận được link truy cập portal ký duyệt an toàn. Bạn có thể theo dõi tiến độ thời gian thực tại 
                              <a href="/wiki/admin" className="underline font-black ml-1">Quản trị Wiki</a>.
                            </p>
                          </div>
                        </div>

                        <div className="pt-4">
                          <Button 
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white h-14 text-sm font-bold rounded-2xl shadow-xl shadow-slate-200 transition-all active:scale-[0.98]" 
                            onClick={() => onOpenChange(false)}
                          >
                            XONG - QUAY LẠI TRANG CHỦ
                          </Button>
                        </div>
                      </div>
                    </div>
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

                      {/* Layout Controls - Added per User Request */}
                      <div className="space-y-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Khổ giấy</Label>
                          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
                            <Button 
                              variant={formData.signing_config?.papersize === 'A4' || !formData.signing_config?.papersize ? 'secondary' : 'ghost'} 
                              size="sm" 
                              className={cn("h-6 text-[9px] px-2 font-bold", (formData.signing_config?.papersize === 'A4' || !formData.signing_config?.papersize) ? "bg-white shadow-sm" : "")} 
                              onClick={() => updateSigningConfig({ papersize: 'A4' })}
                            >A4</Button>
                            <Button 
                              variant={formData.signing_config?.papersize === 'A3' ? 'secondary' : 'ghost'} 
                              size="sm" 
                              className={cn("h-6 text-[9px] px-2 font-bold", formData.signing_config?.papersize === 'A3' ? "bg-white shadow-sm" : "")} 
                              onClick={() => updateSigningConfig({ papersize: 'A3' })}
                            >A3</Button>
                            <Button 
                              variant={(formData.signing_config as any)?.papersize === 'A2' ? 'secondary' : 'ghost'} 
                              size="sm" 
                              className={cn("h-6 text-[9px] px-2 font-bold", (formData.signing_config as any)?.papersize === 'A2' ? "bg-white shadow-sm" : "")} 
                              onClick={() => updateSigningConfig({ papersize: 'A2' })}
                            >A2</Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Hướng giấy</Label>
                          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
                            <Button 
                              variant={formData.signing_config?.orientation === 'portrait' || !formData.signing_config?.orientation ? 'secondary' : 'ghost'} 
                              size="sm" 
                              className={cn("h-6 text-[9px] px-2 font-bold", (formData.signing_config?.orientation === 'portrait' || !formData.signing_config?.orientation) ? "bg-white shadow-sm" : "")} 
                              onClick={() => updateSigningConfig({ orientation: 'portrait' })}
                            >DỌC</Button>
                            <Button 
                              variant={formData.signing_config?.orientation === 'landscape' ? 'secondary' : 'ghost'} 
                              size="sm" 
                              className={cn("h-6 text-[9px] px-2 font-bold", formData.signing_config?.orientation === 'landscape' ? "bg-white shadow-sm" : "")} 
                              onClick={() => updateSigningConfig({ orientation: 'landscape' })}
                            >NGANG</Button>
                          </div>
                        </div>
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

                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Tài liệu đính kèm</h4>
                        <Label htmlFor="attachment-upload" className="cursor-pointer">
                          <div className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition-colors">
                            <Plus className="w-3 h-3" /> Thêm file
                          </div>
                          <input 
                            id="attachment-upload" 
                            type="file" 
                            className="hidden" 
                            onChange={handleAttachFile}
                            disabled={uploading}
                          />
                        </Label>
                      </div>
                      
                      <div className="space-y-2">
                        {formData.attachments?.length > 0 ? (
                          formData.attachments.map((file: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-100 rounded-lg group">
                              <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="text-[11px] font-medium text-slate-600 truncate">{file.name}</span>
                              </div>
                              <button 
                                onClick={() => removeAttachment(idx)}
                                className="w-5 h-5 flex items-center justify-center text-slate-300 hover:text-red-500 transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-4 border border-dashed border-slate-100 rounded-lg">
                            <p className="text-[10px] text-slate-400 italic">Chưa có file đính kèm</p>
                          </div>
                        )}
                        {uploading && (
                          <div className="flex items-center justify-center gap-2 py-2">
                            <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                            <span className="text-[10px] text-slate-400">Đang tải lên...</span>
                          </div>
                        )}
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
                      <>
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

                        <div className="space-y-4 pt-4 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label className="text-[12px] font-bold text-slate-700">Tự động đăng Wiki</Label>
                              <p className="text-[10px] text-slate-400 leading-tight">Chuyển từ Draft sang Public khi hoàn thành tất cả chữ ký.</p>
                            </div>
                            <Switch 
                              checked={formData.auto_publish}
                              onCheckedChange={(checked) => setFormData({ ...formData, auto_publish: checked })}
                            />
                          </div>
                        </div>
                      </>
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
