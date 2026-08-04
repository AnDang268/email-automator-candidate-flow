import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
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
  Minimize2,
  Maximize2,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { docSignService } from "@/services/docSignService";
import { wikiPortalService, WikiCategory } from "@/services/wikiPortalService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDropzone } from "react-dropzone";
import mammoth from "mammoth";
import DOMPurify from "dompurify";
import { cn } from "@/lib/utils";
import { configService } from "@/services/configService";

interface WikiDocComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: any) => void;
  initialData?: any;
}

export function WikiDocComposer({
  onOpenChange,
  initialData,
}: Omit<WikiDocComposerProps, "onSave" | "open">) {
  const { toast } = useToast();
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(
    initialData?.id || null,
  );
  const [wikiPostId, setWikiPostId] = useState<string | null>(
    initialData?.wiki_post_id || null,
  );
  const [formData, setFormData] = useState({
    ...initialData,
    title: initialData?.title || "THÔNG BÁO",
    subject: initialData?.subject || "",
    content: initialData?.content_html || "",
    category: initialData?.category || "announcement",
    docNumber:
      initialData?.doc_number ||
      `TB/${new Date().getMonth() + 1}/${new Date().getFullYear()}/KTT`,
    recipients:
      initialData?.recipients ||
      "Toàn thể nhân viên Công ty TNHH Kiên Thành Tín",
    expiryDays: "7",
    wikiScope: "internal" as "internal" | "public",
    wikiTags: [] as string[],
    newTag: "",
    attachments:
      initialData?.attachments ||
      ([] as { name: string; url: string; path: string }[]),
    auto_publish: initialData?.auto_publish ?? false,
    is_pdf_doc: initialData?.is_pdf_doc ?? false,
    pdf_url: initialData?.pdf_url || null,
    is_raw_html:
      initialData?.is_raw_html ??
      (initialData?.signing_config as any)?.is_raw_html ??
      false,
    signing_config: {
      show_header: (initialData?.signing_config as any)?.show_header ?? true,
      show_title: (initialData?.signing_config as any)?.show_title ?? true,
      show_recipients:
        (initialData?.signing_config as any)?.show_recipients ?? true,
      show_footer_noi_nhan:
        (initialData?.signing_config as any)?.show_footer_noi_nhan ?? true,
      show_pagination:
        (initialData?.signing_config as any)?.show_pagination ?? true,
      show_signer_block:
        (initialData?.signing_config as any)?.show_signer_block ?? true,
      orientation:
        (initialData?.signing_config as any)?.orientation ?? "portrait",
      papersize: (initialData?.signing_config as any)?.papersize ?? "A4",
      is_full_width:
        (initialData?.signing_config as any)?.is_full_width ?? false,
      show_signing_date:
        (initialData?.signing_config as any)?.show_signing_date ?? false,
      signing_location:
        (initialData?.signing_config as any)?.signing_location ||
        "TP. Hồ Chí Minh",
      require_scroll:
        (initialData?.signing_config as any)?.require_scroll ?? false,
      require_consent:
        (initialData?.signing_config as any)?.require_consent ?? true,
      hide_excel_headers:
        (initialData?.signing_config as any)?.hide_excel_headers ?? false,
    },
  });

  const [signers, setSigners] = useState<any[]>(
    initialData?.signers?.length
      ? initialData.signers.map((s: any) => ({
          id: s.id,
          signer_name: s.signer_name || s.name,
          signer_role: s.signer_role || s.role,
          signer_email: s.signer_email || s.email,
          status: s.status || "pending",
          signature_data: s.signature_data,
          signature_url: s.signature_url,
          signed_at: s.signed_at,
          method: s.method,
          consent_given: s.consent_given,
        }))
      : [
          {
            signer_name: "Ngụy Kim Thanh",
            signer_role: "Giám đốc",
            signer_email: "thanhnx@kienthanhtin.com",
          },
        ],
  );

  const [companyInfo, setCompanyInfo] = useState({
    name: "CÔNG TY TNHH KIÊN THÀNH TÍN",
    subName: "Silent Rotation - Super Solution",
    logoUrl: "/logo-ktt-do.png",
  });

  const steps = [
    { id: 1, name: "Soạn thảo", icon: FileEdit },
    {
      id: 2,
      name: `Preview ${formData.signing_config?.papersize || "A4"}`,
      icon: Eye,
    },
    { id: 3, name: "Gửi trình ký", icon: UserPlus },
    { id: 4, name: "Màn hình ký", icon: Globe },
  ];

  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const pushToUndo = (content: string) => {
    setUndoStack((prev: string[]) => {
      const newStack = [...prev, content];
      if (newStack.length > 30) return newStack.slice(1);
      return newStack;
    });
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev: string[]) => [...prev, formData.content]);
    setUndoStack((prev: string[]) => prev.slice(0, -1));
    setFormData((prev: any) => ({ ...prev, content: previous }));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev: string[]) => [...prev, formData.content]);
    setRedoStack((prev: string[]) => prev.slice(0, -1));
    setFormData((prev: any) => ({ ...prev, content: next }));
  };

  const loadCompanyConfig = async () => {
    try {
      const info = await configService.getCompanyInfo();
      let logo = "/logo-ktt.png";
      const { data: company } = await supabase
        .from("company_info")
        .select("company_logo_url")
        .eq("code", "KTT")
        .maybeSingle();
      if (company?.company_logo_url) {
        logo = company.company_logo_url;
      }
      setCompanyInfo({
        name: info.name,
        subName: "Silent Rotation - Super Solution",
        logoUrl: logo,
      });
    } catch (err) {
      console.error("Error loading company info:", err);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undoStack, redoStack, formData.content]);

  useEffect(() => {
    loadCompanyConfig();
  }, []);

  // Set document title for PDF filename encoding fix
  useEffect(() => {
    if (formData.title) {
      document.title = formData.title;
    }
  }, [formData.title]);

  const [employees, setEmployees] = useState<any[]>([]);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [zoom, setZoom] = useState(0.65);
  const [isEditingRawHtml, setIsEditingRawHtml] = useState(false);
  const [isEditingContent, setIsEditingContent] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);
  const [tableContextMenu, setTableContextMenu] = useState<{
    x: number;
    y: number;
    visible: boolean;
    cell: HTMLTableCellElement | null;
  }>({ x: 0, y: 0, visible: false, cell: null });

  useEffect(() => {
    if (previewRef.current && isEditingContent) {
      previewRef.current.focus();
    }
  }, [isEditingContent]);

  const handleContentBlur = () => {
    if (previewRef.current && isEditingContent) {
      setFormData((prev: any) => ({
        ...prev,
        content: previewRef.current?.innerHTML || prev.content,
      }));
    }
  };

  const handleTableContextMenu = (e: React.MouseEvent) => {
    if (!isEditingContent) return;
    const target = e.target as HTMLElement;
    const cell = target.closest("td, th") as HTMLTableCellElement;

    if (cell) {
      e.preventDefault();
      setTableContextMenu({
        x: e.clientX,
        y: e.clientY,
        visible: true,
        cell,
      });
    } else {
      setTableContextMenu((prev) => ({ ...prev, visible: false }));
    }
  };

  const closeTableContextMenu = () =>
    setTableContextMenu((prev) => ({ ...prev, visible: false }));

  const deleteRow = () => {
    pushToUndo(formData.content);
    const selection = window.getSelection();
    let rowsToRemove: HTMLTableRowElement[] = [];

    if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer as HTMLElement;
      const table = (
        container.nodeType === Node.ELEMENT_NODE
          ? container
          : container.parentElement
      )?.closest("table");

      if (table) {
        // Collect all TRs that intersect the selection
        const allRows = Array.from(table.querySelectorAll("tr"));
        rowsToRemove = allRows.filter((r) => selection.containsNode(r, true));
      }
    }

    // Fallback: use context menu cell if no selection-based rows found
    if (rowsToRemove.length === 0 && tableContextMenu.cell) {
      const row = tableContextMenu.cell.closest("tr");
      if (row) rowsToRemove = [row];
    }

    if (rowsToRemove.length > 0) {
      rowsToRemove.forEach((r) => r.remove());
      handleContentBlur();
      toast({
        title: "Đã xóa",
        description: `Đã xóa ${rowsToRemove.length} dòng.`,
      });
    }
    closeTableContextMenu();
  };

  const deleteColumn = () => {
    pushToUndo(formData.content);
    const selection = window.getSelection();
    let table: HTMLTableElement | null = null;
    let indicesToRemove = new Set<number>();

    if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer as HTMLElement;
      table = (
        container.nodeType === Node.ELEMENT_NODE
          ? container
          : container.parentElement
      )?.closest("table") as HTMLTableElement;

      if (table) {
        const allCells = Array.from(table.querySelectorAll("td, th"));
        allCells.forEach((c) => {
          if (selection.containsNode(c, true)) {
            indicesToRemove.add((c as HTMLTableCellElement).cellIndex);
          }
        });
      }
    }

    // Fallback: context menu cell
    if (indicesToRemove.size === 0 && tableContextMenu.cell) {
      table = tableContextMenu.cell.closest("table");
      indicesToRemove.add(tableContextMenu.cell.cellIndex);
    }

    if (table && indicesToRemove.size > 0) {
      const sortedIndices = Array.from(indicesToRemove).sort((a, b) => b - a);
      const rows = Array.from(table.rows);
      rows.forEach((row) => {
        sortedIndices.forEach((idx) => {
          if (row.cells[idx]) row.deleteCell(idx);
        });
      });
      handleContentBlur();
      toast({
        title: "Đã xóa",
        description: `Đã xóa ${indicesToRemove.size} cột.`,
      });
    }
    closeTableContextMenu();
  };

  const insertRow = (where: "above" | "below") => {
    if (!tableContextMenu.cell) return;
    const row = tableContextMenu.cell.closest("tr");
    if (row && row.parentElement) {
      pushToUndo(formData.content);
      const parent = row.parentElement as HTMLTableSectionElement;
      const newRow = parent.insertRow(
        where === "above" ? row.rowIndex : row.rowIndex + 1,
      );
      for (let i = 0; i < row.cells.length; i++) {
        const newCell = newRow.insertCell();
        newCell.innerHTML = "&nbsp;";
        // Inherit some styles if needed
        newCell.style.border = "1px solid #000";
      }
      handleContentBlur();
    }
    closeTableContextMenu();
  };

  const insertColumn = (where: "left" | "right") => {
    if (!tableContextMenu.cell) return;
    const table = tableContextMenu.cell.closest("table");
    const cellIndex = tableContextMenu.cell.cellIndex;
    if (table) {
      pushToUndo(formData.content);
      const targetIndex = where === "left" ? cellIndex : cellIndex + 1;
      Array.from(table.rows).forEach((row) => {
        const newCell = row.insertCell(targetIndex);
        newCell.innerHTML = "&nbsp;";
        newCell.style.border = "1px solid #000";
      });
      handleContentBlur();
    }
    closeTableContextMenu();
  };

  const clearCellFormatting = () => {
    if (!tableContextMenu.cell) return;
    tableContextMenu.cell.removeAttribute("style");
    tableContextMenu.cell.className = "";
    handleContentBlur();
    closeTableContextMenu();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (formData.is_raw_html || isEditingContent) {
      // If we are in direct edit mode, we might want to sanitize but keep tables
      const html = e.clipboardData.getData("text/html");
      if (html) {
        e.preventDefault();
        // Simple sanitation: keep tables, tr, td, th, b, i, u, span, div, br
        // For now, let's just insert as is if it's from Excel
        const doc = new DOMParser().parseFromString(html, "text/html");
        const tables = doc.querySelectorAll("table");
        if (tables.length > 0) {
          // It's a table paste
          document.execCommand("insertHTML", false, html);
        } else {
          // Regular text paste
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }
      }
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    setFetchingEmployees(true);
    try {
      const { data, error } = await supabase
        .from("employees")
        .select("id, full_name, email, department, position")
        .order("full_name");
      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error("Error fetching employees:", error);
    } finally {
      setFetchingEmployees(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      await handleSaveDraft();
    } else if (step === 3) {
      await handleSubmitToSign();
      return;
    }
    setStep((s) => Math.min(s + 1, 4));
  };

  const handlePrev = () => setStep((s) => Math.max(s - 1, 1));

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
          is_raw_html: formData.is_raw_html ?? false,
        },
      };

      if (!docId) {
        const result = await docSignService.createDocument(docPayload);
        if (result.success && result.data) {
          docId = result.data.id;
          setDocumentId(docId);
          await docSignService.addSigners(
            docId,
            signers.map((s: any) => ({
              signer_name: s.signer_name,
              signer_role: s.signer_role,
              signer_email: s.signer_email,
              status: s.status,
              signature_data: s.signature_data,
              signature_url: s.signature_url,
              signed_at: s.signed_at,
              method: s.method,
              consent_given: s.consent_given,
            })),
          );
        }
      } else {
        await docSignService.updateDocument(docId, docPayload);
        await docSignService.updateSigners(
          docId,
          signers.map((s: any) => ({
            id: s.id,
            signer_name: s.signer_name,
            signer_role: s.signer_role,
            signer_email: s.signer_email,
            status: s.status,
            signature_data: s.signature_data,
            signature_url: s.signature_url,
            signed_at: s.signed_at,
            method: s.method,
            consent_given: s.consent_given,
          })),
        );
      }

      if (docId) {
        const displayTitle =
          formData.title === "THÔNG BÁO" && formData.subject
            ? formData.subject
            : formData.title;

        const wikiData = {
          title: displayTitle,
          summary:
            formData.subject || `Tài liệu trình ký: ${formData.docNumber}`,
          content: { html: formData.content },
          content_html: formData.content,
          category: formData.category as WikiCategory,
          is_public: false,
          docsign_id: docId,
          tags: formData.wikiTags,
          attachment_urls: (formData.attachments || []).map((a: any) => a.url),
          attachment_paths: (formData.attachments || []).map(
            (a: any) => a.path,
          ),
        };

        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, wikiData);
        } else {
          const { data: existingPost } = await supabase
            .from("company_wiki_posts")
            .select("id")
            .eq("docsign_id", docId)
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
      console.error("Error saving draft:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu bản nháp",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToSign = async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const result = await docSignService.submitToSign(documentId, {
        expiry_date: new Date(
          Date.now() + parseInt(formData.expiryDays) * 86400000,
        ).toISOString(),
      });

      if (result.success) {
        if (wikiPostId) {
          await wikiPortalService.updatePost(wikiPostId, {
            summary: `Đang trình ký: ${formData.docNumber}`,
            is_important: true,
          });
        }

        toast({
          title: "Thành công",
          description: "Đã bắt đầu quy trình trình ký",
        });
        setStep(4);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể gửi trình ký",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addSigner = () => {
    setSigners([
      ...signers,
      { signer_name: "", signer_role: "", signer_email: "" },
    ]);
  };

  const removeSigner = (idx: number) => {
    setSigners(signers.filter((_, i) => i !== idx));
  };

  const formatHTML = () => {
    pushToUndo(formData.content);
    try {
      let html = formData.content;
      let tab = "  ";
      let result = "";
      let indent = "";

      html.split(/>\s*</).forEach((element: string) => {
        if (element.match(/^\/\w/)) {
          indent = indent.substring(tab.length);
        }

        result += indent + "<" + element + ">\r\n";

        if (
          element.match(/^<?\w[^>]*[^\/]$/) &&
          !element.startsWith("input") &&
          !element.startsWith("img") &&
          !element.startsWith("br") &&
          !element.startsWith("hr")
        ) {
          indent += tab;
        }
      });
      setFormData({
        ...formData,
        content: result.substring(1, result.length - 3),
      });
      toast({
        title: "Đã tối ưu mã nguồn",
        description: "HTML has been formatted for readability.",
      });
    } catch (err) {
      toast({
        title: "Lỗi",
        description: "Không thể format mã nguồn này",
        variant: "destructive",
      });
    }
  };

  const removeEmptyRows = () => {
    if (!previewRef.current) return;
    pushToUndo(formData.content);
    const tables = previewRef.current.querySelectorAll("table");
    let removedCount = 0;
    tables.forEach((table) => {
      const rows = Array.from(table.rows);
      for (let i = rows.length - 1; i >= 0; i--) {
        const row = rows[i];
        // Check text content and also common hidden markers
        const textContent =
          row.textContent?.trim().replace(/\u00A0/g, "") || "";
        const isEmpty = textContent.length === 0;
        if (isEmpty && i > 0) {
          row.remove();
          removedCount++;
        }
      }
    });
    if (removedCount > 0) {
      handleContentBlur();
      toast({
        title: "Đã dọn dẹp",
        description: `Đã xóa ${removedCount} dòng trống.`,
      });
    } else {
      toast({
        title: "Thông báo",
        description: "Không tìm thấy dòng trống nào để xóa.",
      });
    }
  };

  const removeEmptyColumns = () => {
    if (!previewRef.current) return;
    pushToUndo(formData.content);
    const tables = previewRef.current.querySelectorAll("table");
    let totalRemoved = 0;

    tables.forEach((table) => {
      if (table.rows.length === 0) return;
      const colCount = table.rows[0].cells.length;
      const indicesToRemove: number[] = [];

      for (let colIdx = 0; colIdx < colCount; colIdx++) {
        let isColumnEmpty = true;
        for (let rowIdx = 0; rowIdx < table.rows.length; rowIdx++) {
          const cell = table.rows[rowIdx].cells[colIdx];
          if (cell) {
            const textContent =
              cell.textContent?.trim().replace(/\u00A0/g, "") || "";
            if (textContent.length > 0) {
              isColumnEmpty = false;
              break;
            }
          }
        }
        if (isColumnEmpty) indicesToRemove.push(colIdx);
      }

      if (indicesToRemove.length > 0) {
        indicesToRemove
          .sort((a, b) => b - a)
          .forEach((idx) => {
            Array.from(table.rows).forEach((row) => {
              if (row.cells[idx]) row.deleteCell(idx);
            });
          });
        totalRemoved += indicesToRemove.length;
      }
    });

    if (totalRemoved > 0) {
      handleContentBlur();
      toast({
        title: "Đã dọn dẹp",
        description: `Đã xóa ${totalRemoved} cột trống.`,
      });
    } else {
      toast({
        title: "Thông báo",
        description: "Không tìm thấy cột trống nào để xóa.",
      });
    }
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
        ...newConfig,
      },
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
          path: result.data.path,
        };
        setFormData((prev: any) => ({
          ...prev,
          attachments: [...(prev.attachments || []), newAttachment],
        }));
      }
    } catch (error) {
      console.error("Error uploading attachment:", error);
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      attachments: (prev.attachments || []).filter(
        (_: any, i: number) => i !== idx,
      ),
    }));
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setUploading(true);
      try {
        if (file.name.endsWith(".docx")) {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          const cleanHtml = DOMPurify.sanitize(result.value);
          setFormData((prev: any) => ({
            ...prev,
            content: (prev.content || "") + cleanHtml,
          }));
        } else if (file.name.endsWith(".pdf")) {
          const result = await wikiPortalService.uploadPDF(file);
          if (result.success && result.data) {
            const useAsMain =
              formData.content.length < 50 ||
              window.confirm(`Sử dụng file "${file.name}" làm văn bản chính?`);
            const uploadData = result.data as any;
            if (useAsMain) {
              setFormData((prev: any) => ({
                ...prev,
                is_pdf_doc: true,
                pdf_url: uploadData.url,
                is_raw_html: false,
                title: file.name.replace(".pdf", "").toUpperCase(),
              }));
            } else {
              const newAttachment = {
                name: file.name,
                url: uploadData.url,
                path: uploadData.path,
              };
              setFormData((prev: any) => ({
                ...prev,
                attachments: [...(prev.attachments || []), newAttachment],
              }));
            }
          }
        } else if (file.name.endsWith(".html") || file.name.endsWith(".htm")) {
          const text = await file.text();
          const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
          const bodyContent = bodyMatch ? bodyMatch[1] : text;
          const rawStyles = [
            ...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),
          ]
            .map((m) => m[1])
            .join("\n");

          const scopeClass = `html-import-${Date.now()}`;
          const scopedStyle =
            rawStyles
              .replace(/\.ritz\b/g, `.${scopeClass} .ritz`)
              .replace(/\.waffle\b/g, `.${scopeClass} .waffle`)
              .replace(
                /\.grid-container\b/g,
                `.${scopeClass} .grid-container`,
              ) +
            `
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
            ADD_TAGS: ["style"],
            ADD_ATTR: [
              "class",
              "style",
              "colspan",
              "rowspan",
              "dir",
              "id",
              "cellspacing",
              "cellpadding",
              "width",
              "height",
              "valign",
              "align",
            ],
            FORCE_BODY: false,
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
            title:
              prev.title ||
              file.name
                .replace(/\.(html|htm)$/, "")
                .replace(/-/g, " ")
                .toUpperCase(),
          }));
        }
      } catch (error) {
        console.error("File import error:", error);
      } finally {
        setUploading(false);
      }
    },
    [formData.content, formData.title],
  );

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    validator: (file) => {
      const name = file.name.toLowerCase();
      if (
        name.endsWith(".html") ||
        name.endsWith(".htm") ||
        name.endsWith(".docx") ||
        name.endsWith(".pdf")
      ) {
        return null;
      }
      return { code: "unsupported-type", message: "Hỗ trợ .docx, .pdf, .html" };
    },
    multiple: false,
  });

  const renderPreviewSigningDate = () => {
    if (!formData.signing_config?.show_signing_date) return null;

    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const location =
      formData.signing_config?.signing_location || "TP. Hồ Chí Minh";

    return (
      <div className="text-right my-2 font-serif italic text-[12pt] text-slate-700">
        {location}, ngày {day} tháng {month} năm {year}
      </div>
    );
  };

  const renderPreviewSignatureBlock = () => (
    <div
      className={cn(
        "grid gap-x-8 gap-y-2",
        signers.length > 1 ? "grid-cols-2" : "grid-cols-1",
      )}
      style={{ width: "100%" }}
    >
      {signers.map((s: any, idx) => (
        <div
          key={idx}
          className={cn(
            "flex flex-col items-center text-center page-break-inside-avoid",
          )}
        >
          <p className="text-[11pt] font-bold text-slate-800 uppercase mb-1 min-h-[20px]">
            {s.signer_role || "PHÊ DUYỆT"}
          </p>

          <div className="w-full min-h-[80px] flex flex-col items-center justify-center relative py-1">
            {s.signed_at ? (
              <div className="flex flex-col items-center justify-center min-h-[60px] relative">
                {s.signature_data?.startsWith("data:image") ||
                s.signature_url ? (
                  <img
                    src={s.signature_url || s.signature_data}
                    className="h-12 w-auto object-contain mix-blend-multiply"
                    alt="Signature"
                    style={{ maxHeight: "70px", maxWidth: "180px" }}
                  />
                ) : (
                  <div
                    style={{
                      fontFamily: '"Great Vibes", cursive',
                      fontSize: "18pt",
                      color: "#1e40af",
                      lineHeight: 1,
                    }}
                    className="pt-2"
                  >
                    {s.signature_data?.startsWith("type:")
                      ? s.signature_data.split("type:")[1]
                      : s.signer_name}
                  </div>
                )}
                <div className="text-[7pt] text-green-600 font-bold mt-1 opacity-70">
                  ✓ ĐÃ KÝ DIGITAL{" "}
                  {new Date(s.signed_at).toLocaleDateString("vi-VN")}
                </div>
              </div>
            ) : (
              <div className="w-4/5 h-16 border-b border-dashed border-slate-200 flex items-center justify-center">
                <span className="text-slate-200 text-[9px] uppercase font-bold tracking-widest">
                  (Chờ ký duyệt)
                </span>
              </div>
            )}
          </div>
          <p className="text-[11pt] font-bold text-slate-900 mt-1">
            {s.signer_name}
          </p>
        </div>
      ))}
    </div>
  );

  return (
    <div
      id="wiki-composer-root"
      className="fixed inset-0 z-[40] w-full h-[100dvh] flex flex-col p-0 overflow-hidden bg-white outline-none"
    >
      <style>{`
        @media print {
          body { visibility: hidden !important; background: white !important; margin: 0 !important; }
          .print-hidden { display: none !important; }
          .print-container { 
            visibility: visible !important; 
            display: block !important; 
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important; 
            margin: 0 !important; 
            padding: 0 !important;
            box-shadow: none !important;
            transform: none !important;
          }
          @page { 
            size: ${formData.signing_config?.papersize || "A4"} ${formData.signing_config?.orientation || "portrait"}; 
            margin: 15mm 15mm 20mm 25mm; 
          }
          .wiki-content-view {
            width: 100% !important;
            padding: 0 !important;
            box-shadow: none !important;
            margin: 0 !important;
          }
          .wiki-content-view table { width: auto !important; min-width: 100% !important; table-layout: auto !important; border-collapse: collapse !important; }
          .wiki-content-view table td, .wiki-content-view table th { border: 1px solid #ccc !important; }
        }
        .wiki-content-view td, .wiki-content-view th { position: relative; border: 1px solid #000 !important; }
        .wiki-content-view[contenteditable="true"] td, .wiki-content-view[contenteditable="true"] th { border: 1px solid #000 !important; min-width: 40px; }
        .wiki-content-view table { border-collapse: collapse !important; width: auto !important; min-width: 100% !important; }
      `}</style>

      {/* TOPBAR */}
      <div className="h-[64px] min-h-[64px] border-b flex items-center px-6 bg-white shrink-0 z-50 justify-between print-hidden">
        <div className="flex items-center gap-6">
          <span className="font-black text-[18px] text-red-700 tracking-tighter">
            KTT DocSign
          </span>
          <div className="hidden sm:block w-[1px] h-4 bg-gray-200 mx-2" />
          <span className="hidden sm:block text-[14px] font-medium text-gray-500">
            {steps.find((s) => s.id === step)?.name || "Văn bản"}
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
                    step === s.id
                      ? "bg-[#2563eb] text-white"
                      : step > s.id
                        ? "bg-white text-gray-800 cursor-pointer"
                        : "text-gray-400",
                  )}
                >
                  <span className="text-[11px] whitespace-nowrap">
                    {s.name}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className="w-4 h-[1px] bg-gray-100 mx-1" />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await handleSaveDraft();
                onOpenChange(false);
              }}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="w-3 h-3 animate-spin mr-2" />
              ) : (
                <RotateCcw className="w-3 h-3 mr-2" />
              )}
              LƯU & ĐÓNG
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              {isSidebarOpen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row bg-[#f8fafc] overflow-hidden min-h-0 relative">
        {/* MAIN AREA */}
        <div className="flex-[2] flex flex-col min-w-0 bg-[#f8fafc] lg:border-r border-gray-100 overflow-hidden relative h-full">
          {step === 1 && (
            <div className="flex-1 flex flex-col overflow-hidden p-6 gap-6 h-full">
              <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                {formData.is_pdf_doc ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-50">
                    <Paperclip className="w-10 h-10 text-red-600 mb-4" />
                    <h3 className="text-xl font-bold mb-2">
                      Chế độ ký trực tiếp trên PDF
                    </h3>
                    <p className="text-slate-500 mb-6 text-center max-w-md">
                      Đang sử dụng file PDF làm nội dung chính.
                    </p>
                    <div className="flex gap-4">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setFormData((prev: any) => ({
                            ...prev,
                            is_pdf_doc: false,
                            pdf_url: null,
                          }))
                        }
                      >
                        GỠ FILE
                      </Button>
                      <Button onClick={() => setStep(2)}>
                        XEM TRƯỚC <Eye className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    {formData.is_raw_html ? (
                      <div className="flex-1 overflow-hidden flex flex-col bg-slate-100 p-4 sm:p-10">
                        <div className="mb-4 flex items-center gap-2">
                          <Button
                            size="sm"
                            variant={!isEditingRawHtml ? "default" : "outline"}
                            onClick={() => setIsEditingRawHtml(false)}
                            className="h-8 text-xs font-bold"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1.5" /> XEM TRƯỚC
                          </Button>
                          <Button
                            size="sm"
                            variant={isEditingRawHtml ? "default" : "outline"}
                            onClick={() => setIsEditingRawHtml(true)}
                            className="h-8 text-xs font-bold"
                          >
                            <FileText className="w-3.5 h-3.5 mr-1.5" /> MÃ NGUỒN
                            HTML
                          </Button>
                          <Button
                            size="sm"
                            variant={isEditingContent ? "default" : "outline"}
                            onClick={() =>
                              setIsEditingContent(!isEditingContent)
                            }
                            className="h-8 text-xs font-bold"
                          >
                            <Layout className="w-3.5 h-3.5 mr-1.5" /> EDIT TRỰC
                            TIẾP (EXCEL)
                          </Button>
                          {step === 1 && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={removeEmptyRows}
                                className="h-8 text-xs font-bold text-orange-600 border-orange-200 bg-orange-50 hover:bg-orange-100"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> XÓA
                                DÒNG TRỐNG
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={removeEmptyColumns}
                                className="h-8 text-xs font-bold text-orange-600 border-orange-200 bg-orange-50 hover:bg-orange-100 ml-2"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> XÓA
                                CỘT TRỐNG
                              </Button>
                            </>
                          )}
                          {isEditingContent && (
                            <>
                              <div className="w-[1px] h-4 bg-slate-200 mx-1" />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleUndo}
                                disabled={undoStack.length === 0}
                                title="Undo (Ctrl+Z)"
                                className="h-8 text-xs font-bold px-2"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleRedo}
                                disabled={redoStack.length === 0}
                                title="Redo (Ctrl+Y)"
                                className="h-8 text-xs font-bold px-2"
                              >
                                <RotateCcw className="w-3.5 h-3.5 scale-x-[-1]" />
                              </Button>
                              <div className="w-[1px] h-4 bg-slate-200 mx-1" />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={deleteRow}
                                className="h-8 text-xs font-bold text-red-600 border-red-200 bg-red-50 hover:bg-red-100"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> XÓA
                                DÒNG
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={deleteColumn}
                                className="h-8 text-xs font-bold text-red-600 border-red-200 bg-red-50 hover:bg-red-100"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> XÓA
                                CỘT
                              </Button>
                            </>
                          )}
                          <div className="flex-1" />
                          {isEditingRawHtml && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={formatHTML}
                              className="h-8 text-xs font-bold text-blue-600 border-blue-200 bg-blue-50/50 hover:bg-blue-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />{" "}
                              FORMAT HTML (LÀM ĐẸP)
                            </Button>
                          )}
                        </div>
                        <div className="flex-1 overflow-auto flex justify-center">
                          {isEditingRawHtml ? (
                            <textarea
                              className="w-full h-full p-6 font-mono text-xs bg-slate-900 text-indigo-100 rounded-xl"
                              value={formData.content}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  content: e.target.value,
                                })
                              }
                            />
                          ) : (
                            <div
                              ref={previewRef}
                              contentEditable={isEditingContent}
                              onBlur={handleContentBlur}
                              onClick={(e) => {
                                if (!isEditingContent) return;
                                const target = e.target as HTMLElement;
                                const cell = target.closest(
                                  "td, th",
                                ) as HTMLTableCellElement;
                                if (cell)
                                  setTableContextMenu((prev) => ({
                                    ...prev,
                                    cell,
                                  }));
                              }}
                              onContextMenu={handleTableContextMenu}
                              onPaste={handlePaste}
                              className={cn(
                                "bg-white shadow-xl p-[15mm] wiki-content-view outline-none transition-all mx-auto overflow-x-auto",
                                formData.signing_config?.is_full_width
                                  ? "w-full min-h-screen"
                                  : formData.signing_config?.papersize === "A2"
                                    ? formData.signing_config?.orientation ===
                                      "landscape"
                                      ? "w-[594mm]"
                                      : "w-[420mm]"
                                    : formData.signing_config?.papersize ===
                                        "A3"
                                      ? formData.signing_config?.orientation ===
                                        "landscape"
                                        ? "w-[420mm]"
                                        : "w-[297mm]"
                                      : formData.signing_config?.orientation ===
                                          "landscape"
                                        ? "w-[297mm]"
                                        : "w-[210mm]",
                              )}
                              style={{ fontFamily: "Times New Roman, serif" }}
                              dangerouslySetInnerHTML={{
                                __html: formData.content,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ) : (
                      <RichTextEditor
                        content={formData.content}
                        onChange={(content) =>
                          setFormData({ ...formData, content })
                        }
                      />
                    )}
                  </div>
                )}
              </div>

              {!formData.is_pdf_doc && !formData.is_raw_html && (
                <div
                  {...getRootProps()}
                  className="p-4 border-2 border-dashed rounded-xl text-center bg-white hover:border-blue-500 cursor-pointer"
                >
                  <input {...getInputProps()} />
                  <div className="flex items-center justify-center gap-3">
                    {uploading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    ) : (
                      <UploadCloud className="w-5 h-5 text-gray-400" />
                    )}
                    <p className="text-sm text-gray-500">
                      Kéo thả file .DOCX, .HTML hoặc .PDF vào đây
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {(step === 2 || step === 3) && (
            <div className="flex-1 flex flex-col overflow-auto p-6 items-center bg-[#f8fafc] relative bg-white">
              <style>{`
                @media print {
                  @page { 
                    size: ${formData.signing_config?.papersize || "A4"} ${formData.signing_config?.orientation || "portrait"};
                    margin: 10mm;
                  }
                  body { visibility: hidden; background: white !important; }
                  .wiki-content-view { 
                    visibility: visible !important; 
                    position: absolute !important; 
                    left: 0 !important; 
                    top: 0 !important; 
                    width: 100% !important; 
                    padding: 0 !important;
                    margin: 0 !important;
                    box-shadow: none !important;
                    transform: none !important;
                    display: block !important;
                  }
                  .print-hidden, .header-actions, .sidebar { display: none !important; }
                  
                  /* Dynamic Table Scaling for Print */
                  .wiki-content-view table { 
                    width: auto !important; 
                    min-width: 100% !important; 
                    max-width: 100% !important; 
                    table-layout: auto !important;
                  }
                }
                ${(formData.signing_config as any)?.hide_excel_headers ? `.wiki-content-view tr:first-child, .wiki-content-view td:first-child { display: none !important; }` : ""}
                .wiki-content-view table { border-collapse: collapse !important; width: auto !important; min-width: 100% !important; border: 1px solid #e2e8f0 !important; }
                .wiki-content-view td, .wiki-content-view th { border: 1px solid #e2e8f0 !important; }
                /* Hide truly empty rows in preview to avoid clutter */
                .wiki-content-view tr:empty { display: none !important; }
              `}</style>

              <div className="absolute top-6 right-6 z-10 flex flex-col gap-2 print-hidden">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setZoom((z) => Math.min(z + 0.1, 1.5))}
                >
                  <Plus className="w-4 h-4" />
                </Button>
                <div className="text-[10px] font-bold text-center text-gray-400">
                  {Math.round(zoom * 100)}%
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setZoom((z) => Math.max(z - 0.1, 0.4))}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => window.print()}
                  className="bg-slate-900 text-white font-bold gap-2"
                >
                  <UploadCloud className="w-4 h-4" /> IN / TẢI PDF
                </Button>
              </div>

              <div
                className="bg-white shadow-[0_20px_50px_rgba(0,0,0,0.15)] mx-auto origin-top transition-all duration-300 print:shadow-none print:transform-none print:!w-full print-container"
                style={{
                  width: formData.signing_config?.is_full_width
                    ? "100%"
                    : formData.signing_config?.papersize === "A2"
                      ? formData.signing_config?.orientation === "landscape"
                        ? "594mm"
                        : "420mm"
                      : formData.signing_config?.papersize === "A3"
                        ? formData.signing_config?.orientation === "landscape"
                          ? "420mm"
                          : "297mm"
                        : formData.signing_config?.orientation === "landscape"
                          ? "297mm"
                          : "210mm",
                  minHeight: formData.signing_config?.is_full_width
                    ? "auto"
                    : formData.signing_config?.papersize === "A2"
                      ? formData.signing_config?.orientation === "landscape"
                        ? "420mm"
                        : "594mm"
                      : formData.signing_config?.papersize === "A3"
                        ? formData.signing_config?.orientation === "landscape"
                          ? "297mm"
                          : "420mm"
                        : formData.signing_config?.orientation === "landscape"
                          ? "210mm"
                          : "297mm",
                  padding: "10mm 15mm 25mm 25mm",
                  transform: `scale(${zoom})`,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {!formData.is_pdf_doc ? (
                  <>
                    {formData.signing_config?.show_header !== false && (
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          marginBottom: "15px",
                        }}
                      >
                        <tbody>
                          <tr>
                            <td
                              style={{
                                border: "1pt solid #111",
                                width: "21%",
                                textAlign: "center",
                                padding: "8px",
                              }}
                            >
                              <img
                                src={companyInfo.logoUrl}
                                style={{ maxHeight: "55px", width: "auto" }}
                                alt="Logo"
                              />
                            </td>
                            <td
                              style={{
                                border: "1pt solid #111",
                                width: "30%",
                                padding: "8px",
                              }}
                            >
                              <div className="text-[11pt] font-bold uppercase">
                                {companyInfo.name}
                              </div>
                              <div className="text-[9pt] italic opacity-70">
                                Silent Rotation - Super Solution
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1pt solid #111",
                                width: "49%",
                                padding: "0",
                              }}
                            >
                              <table
                                style={{
                                  width: "100%",
                                  borderCollapse: "collapse",
                                }}
                              >
                                <tbody>
                                  <tr>
                                    <td
                                      style={{
                                        borderBottom: "1pt solid #111",
                                        padding: "5px 8px",
                                        fontSize: "9pt",
                                        fontWeight: "bold",
                                        backgroundColor: "#f9fafb",
                                      }}
                                    >
                                      SỐ HIỆU / DOC NO.
                                    </td>
                                    <td
                                      style={{
                                        borderBottom: "1pt solid #111",
                                        padding: "5px 8px",
                                        fontSize: "10pt",
                                      }}
                                    >
                                      {formData.docNumber}
                                    </td>
                                  </tr>
                                  <tr>
                                    <td
                                      style={{
                                        borderBottom: "1pt solid #111",
                                        padding: "5px 8px",
                                        fontSize: "9pt",
                                        fontWeight: "bold",
                                        backgroundColor: "#f9fafb",
                                      }}
                                    >
                                      NGÀY KÝ / DATE
                                    </td>
                                    <td
                                      style={{
                                        borderBottom: "1pt solid #111",
                                        padding: "5px 8px",
                                        fontSize: "10pt",
                                      }}
                                    >
                                      {new Date().toLocaleDateString("vi-VN")}
                                    </td>
                                  </tr>
                                  <tr>
                                    <td
                                      style={{
                                        padding: "5px 8px",
                                        fontSize: "9pt",
                                        fontWeight: "bold",
                                        backgroundColor: "#f9fafb",
                                      }}
                                    >
                                      LOẠI / TYPE
                                    </td>
                                    <td
                                      style={{
                                        padding: "5px 8px",
                                        fontSize: "10pt",
                                      }}
                                    >
                                      {formData.category?.toUpperCase()}
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    <h1
                      style={{
                        fontSize: "18pt",
                        fontWeight: "bold",
                        textAlign: "center",
                        margin: "40px 0 30px",
                        textTransform: "uppercase",
                      }}
                    >
                      {formData.title}
                    </h1>
                    {formData.signing_config?.show_recipients !== false && (
                      <div className="mb-6 font-bold text-[12pt] text-slate-800">
                        Kính gửi: {formData.recipients}
                      </div>
                    )}
                    <div
                      className="prose prose-slate max-w-none text-[12pt] flex-1 text-justify wiki-content-view leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: formData.content }}
                    />
                    <div className="mt-8 flex flex-col items-end page-break-inside-avoid">
                      {renderPreviewSigningDate()}
                      <div
                        className={cn(
                          signers.length === 1 ? "w-[50%]" : "w-full",
                        )}
                      >
                        {renderPreviewSignatureBlock()}
                      </div>
                    </div>
                  </>
                ) : (
                  <iframe
                    src={formData.pdf_url}
                    className="w-full h-full min-h-[800px] border-none shadow-inner"
                    title="PDF Preview"
                  />
                )}
              </div>

              {/* Table Context Menu */}
              {tableContextMenu.visible && (
                <div
                  className="fixed z-[9999] bg-white border border-slate-200 shadow-2xl rounded-lg overflow-hidden min-w-[150px] font-inter animate-in fade-in zoom-in duration-100"
                  style={{ top: tableContextMenu.y, left: tableContextMenu.x }}
                  onMouseLeave={closeTableContextMenu}
                >
                  <div className="flex flex-col py-1">
                    <button
                      onClick={() => insertRow("above")}
                      className="px-3 py-1.5 text-xs text-left hover:bg-slate-50 flex items-center gap-2 font-medium"
                    >
                      <span className="w-4 h-4 flex items-center justify-center opacity-50">
                        ⬆️
                      </span>{" "}
                      Thêm dòng trên
                    </button>
                    <button
                      onClick={() => insertRow("below")}
                      className="px-3 py-1.5 text-xs text-left hover:bg-slate-50 flex items-center gap-2 font-medium"
                    >
                      <span className="w-4 h-4 flex items-center justify-center opacity-50">
                        ⬇️
                      </span>{" "}
                      Thêm dòng dưới
                    </button>
                    <Separator className="my-1 mx-2 bg-slate-100" />
                    <button
                      onClick={() => insertColumn("left")}
                      className="px-3 py-1.5 text-xs text-left hover:bg-slate-50 flex items-center gap-2 font-medium"
                    >
                      <span className="w-4 h-4 flex items-center justify-center opacity-50">
                        ⬅️
                      </span>{" "}
                      Thêm cột trái
                    </button>
                    <button
                      onClick={() => insertColumn("right")}
                      className="px-3 py-1.5 text-xs text-left hover:bg-slate-50 flex items-center gap-2 font-medium"
                    >
                      <span className="w-4 h-4 flex items-center justify-center opacity-50">
                        ➡️
                      </span>{" "}
                      Thêm cột phải
                    </button>
                    <Separator className="my-1 mx-2 bg-slate-100" />
                    <button
                      onClick={deleteRow}
                      className="px-3 py-1.5 text-xs text-left hover:bg-red-50 text-red-600 flex items-center gap-2 font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> XÓA DÒNG
                    </button>
                    <button
                      onClick={deleteColumn}
                      className="px-3 py-1.5 text-xs text-left hover:bg-red-50 text-red-600 flex items-center gap-2 font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> XÓA CỘT
                    </button>
                    <Separator className="my-1 mx-2 bg-slate-100" />
                    <button
                      onClick={clearCellFormatting}
                      className="px-3 py-1.5 text-xs text-left hover:bg-slate-50 flex items-center gap-2 font-medium"
                    >
                      <X className="w-3.5 h-3.5 opacity-50" /> Xóa định dạng ô
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white">
              <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
              <h2 className="text-2xl font-bold mb-2">
                Gửi trình ký thành công!
              </h2>
              <p className="text-gray-500 mb-8">
                Mã hồ sơ: #{formData.docNumber}
              </p>
              <Button
                onClick={() => onOpenChange(false)}
                className="bg-slate-900 font-bold px-8"
              >
                XONG
              </Button>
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
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                        Thông tin tài liệu
                      </h4>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">
                          Loại văn bản
                        </Label>
                        <Select
                          value={formData.category}
                          onValueChange={(v) =>
                            setFormData({ ...formData, category: v as any })
                          }
                        >
                          <SelectTrigger className="h-9 text-[12px] bg-gray-50/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="announcement">
                              Thông báo
                            </SelectItem>
                            <SelectItem value="decision">Quyết định</SelectItem>
                            <SelectItem value="policy">
                              Quy định / Chính sách
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">
                          Số văn bản
                        </Label>
                        <Input
                          value={formData.docNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              docNumber: e.target.value,
                            })
                          }
                          className="h-9 text-[12px] bg-gray-50/50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">
                          Tiêu đề
                        </Label>
                        <Input
                          value={formData.title}
                          onChange={(e) =>
                            setFormData({ ...formData, title: e.target.value })
                          }
                          className="h-9 text-[12px] bg-gray-50/50 font-bold"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">
                          V/v (Trích yếu)
                        </Label>
                        <Input
                          value={formData.subject}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              subject: e.target.value,
                            })
                          }
                          className="h-9 text-[12px] bg-gray-50/50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[12px] font-medium text-gray-700">
                          Kính gửi
                        </Label>
                        <Input
                          value={formData.recipients}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              recipients: e.target.value,
                            })
                          }
                          className="h-9 text-[12px] bg-gray-50/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t font-inter">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                        Cấu hình hiển thị
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Đầu trang & Logo
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_header}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_header: val })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Tiêu đề văn bản
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_title}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_title: val })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Nơi nhận / Kính gửi
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_recipients}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_recipients: val })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Khối chữ ký
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_signer_block}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_signer_block: val })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Đánh số trang
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_pagination}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_pagination: val })
                            }
                          />
                        </div>
                        {formData.is_raw_html && (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-2">
                            <Label className="text-xs font-bold text-blue-600 italic">
                              Ẩn header Excel
                            </Label>
                            <Switch
                              checked={
                                formData.signing_config?.hide_excel_headers
                              }
                              onCheckedChange={(val) =>
                                updateSigningConfig({ hide_excel_headers: val })
                              }
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                        Khổ giấy & Layout
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Khổ giấy
                          </Label>
                          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
                            {["A4", "A3", "A2"].map((sz) => (
                              <Button
                                key={sz}
                                variant={
                                  formData.signing_config?.papersize === sz
                                    ? "secondary"
                                    : "ghost"
                                }
                                size="sm"
                                onClick={() =>
                                  updateSigningConfig({ papersize: sz })
                                }
                                className={cn(
                                  "h-6 text-[10px] px-2 font-bold",
                                  formData.signing_config?.papersize === sz &&
                                    "bg-white shadow-sm",
                                )}
                              >
                                {sz}
                              </Button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-slate-500">
                            Hướng giấy
                          </Label>
                          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
                            <Button
                              variant={
                                formData.signing_config?.orientation ===
                                "portrait"
                                  ? "secondary"
                                  : "ghost"
                              }
                              size="sm"
                              onClick={() =>
                                updateSigningConfig({ orientation: "portrait" })
                              }
                              className={cn(
                                "h-6 text-[10px] px-2 font-bold",
                                formData.signing_config?.orientation ===
                                  "portrait" && "bg-white shadow-sm",
                              )}
                            >
                              DỌC
                            </Button>
                            <Button
                              variant={
                                formData.signing_config?.orientation ===
                                "landscape"
                                  ? "secondary"
                                  : "ghost"
                              }
                              size="sm"
                              onClick={() =>
                                updateSigningConfig({
                                  orientation: "landscape",
                                })
                              }
                              className={cn(
                                "h-6 text-[10px] px-2 font-bold",
                                formData.signing_config?.orientation ===
                                  "landscape" && "bg-white shadow-sm",
                              )}
                            >
                              NGANG
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <Label className="text-xs font-bold text-slate-500">
                            Ngày ký
                          </Label>
                          <Switch
                            checked={formData.signing_config?.show_signing_date}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ show_signing_date: val })
                            }
                          />
                        </div>
                        {formData.signing_config?.show_signing_date && (
                          <Input
                            value={formData.signing_config?.signing_location}
                            onChange={(e) =>
                              updateSigningConfig({
                                signing_location: e.target.value,
                              })
                            }
                            placeholder="Địa danh ký (vd: TP. Hồ Chí Minh)"
                            className="h-8 text-xs"
                          />
                        )}
                        <div className="flex items-center justify-between pt-2">
                          <Label className="text-xs font-bold text-slate-500">
                            Rộng toàn màn hình
                          </Label>
                          <Switch
                            checked={formData.signing_config?.is_full_width}
                            onCheckedChange={(val) =>
                              updateSigningConfig({ is_full_width: val })
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                          Người ký
                        </h4>
                        <span
                          className="text-[10px] font-bold text-blue-600 cursor-pointer"
                          onClick={addSigner}
                        >
                          + THÊM
                        </span>
                      </div>
                      <div className="space-y-3">
                        {signers.map((s, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-slate-50 rounded-xl border border-slate-100 group"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[9px] font-black text-slate-400">
                                NGƯỜI KÝ {idx + 1}
                              </span>
                              {idx > 0 && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5 text-slate-300 hover:text-red-500"
                                  onClick={() => removeSigner(idx)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                            <div className="flex-1 space-y-2">
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "w-full h-8 text-xs font-semibold justify-between truncate",
                                      !s.signer_name && "text-slate-400",
                                    )}
                                  >
                                    {s.signer_name || "Chọn nhân viên..."}
                                    <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  className="w-[300px] p-0 z-[60]"
                                  align="start"
                                >
                                  <Command>
                                    <CommandInput
                                      placeholder="Tìm nhân viên..."
                                      className="h-8 text-xs"
                                    />
                                    <CommandList className="max-h-[200px]">
                                      <CommandEmpty className="py-2 text-xs text-center">
                                        Không tìm thấy nhân viên.
                                      </CommandEmpty>
                                      <CommandGroup>
                                        {employees.map((emp) => (
                                          <CommandItem
                                            key={emp.id}
                                            value={emp.full_name}
                                            onSelect={() =>
                                              updateSigner(idx, {
                                                signer_name: emp.full_name,
                                                signer_role: emp.position,
                                                signer_email: emp.email,
                                              })
                                            }
                                            className="text-xs cursor-pointer py-2"
                                          >
                                            <div className="flex flex-col">
                                              <span className="font-semibold">
                                                {emp.full_name}
                                              </span>
                                              <span className="text-[10px] text-slate-500">
                                                {emp.position} - {emp.email}
                                              </span>
                                            </div>
                                            <Check
                                              className={cn(
                                                "ml-auto h-3 w-3 text-blue-600",
                                                s.signer_name === emp.full_name
                                                  ? "opacity-100"
                                                  : "opacity-0",
                                              )}
                                            />
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                              <Input
                                value={s.signer_role}
                                onChange={(e) =>
                                  updateSigner(idx, {
                                    signer_role: e.target.value,
                                  })
                                }
                                className="h-8 text-[10px] bg-white"
                                placeholder="Chức danh"
                              />
                              <Input
                                value={s.signer_email}
                                onChange={(e) =>
                                  updateSigner(idx, {
                                    signer_email: e.target.value,
                                  })
                                }
                                className="h-8 text-[10px] bg-white font-mono"
                                placeholder="Email"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                          Đính kèm
                        </h4>
                        <Label
                          htmlFor="att-upload"
                          className="flex items-center gap-1 text-[10px] font-bold text-blue-600 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> THÊM
                        </Label>
                        <input
                          id="att-upload"
                          type="file"
                          className="hidden"
                          onChange={handleAttachFile}
                        />
                      </div>
                      <div className="space-y-1.5">
                        {(formData.attachments || []).map(
                          (file: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 bg-slate-50 border rounded-lg group"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="h-3 w-3 text-slate-400 shrink-0" />
                                <span className="text-[10px] font-medium truncate">
                                  {file.name}
                                </span>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-4 w-4 text-slate-300 hover:text-red-500"
                                onClick={() => removeAttachment(idx)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ),
                        )}
                        {uploading && (
                          <div className="text-[10px] text-slate-400 italic animate-pulse py-1">
                            Đang tải lên...
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {(step === 2 || step === 3) && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                        Thiết lập nộp hồ sơ
                      </h4>
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Thời hạn ký</Label>
                          <Select
                            value={formData.expiryDays}
                            onValueChange={(v) =>
                              setFormData({ ...formData, expiryDays: v })
                            }
                          >
                            <SelectTrigger className="h-9 text-[12px] bg-gray-50/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="3">3 ngày</SelectItem>
                              <SelectItem value="7">7 ngày</SelectItem>
                              <SelectItem value="14">14 ngày</SelectItem>
                              <SelectItem value="30">30 ngày</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <div className="space-y-0.5">
                            <Label className="text-[12px] font-bold">
                              Tự động đăng Wiki
                            </Label>
                            <div className="text-[10px] text-slate-400">
                              Sau khi hoàn tất tất cả chữ ký
                            </div>
                          </div>
                          <Switch
                            checked={formData.auto_publish}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                auto_publish: checked,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-6 border-t bg-white">
              <Button
                onClick={handleNext}
                disabled={loading}
                className="w-full bg-[#1e293b] hover:bg-[#334155] text-white font-bold h-12 rounded-xl shadow-lg shadow-gray-200"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {step === 1
                  ? "XEM TRƯỚC VĂN BẢN →"
                  : step === 2
                    ? "TIẾP TỤC THIẾT LẬP →"
                    : "GỬI TRÌNH KÝ NGAY"}
              </Button>
              {step > 1 && step < 4 && (
                <Button
                  variant="ghost"
                  onClick={handlePrev}
                  className="w-full mt-2 text-slate-400 text-xs h-8"
                >
                  QUAY LẠI SỬA NỘI DUNG
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
