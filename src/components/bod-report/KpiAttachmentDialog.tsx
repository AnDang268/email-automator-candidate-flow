import { useState, useEffect } from "react";
import { Dialog, FullScreenDialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  FileText, Upload, Trash2, Download, Eye, Loader2, X, ClipboardCheck, 
  FileSpreadsheet, Image as ImageIcon, ExternalLink, HelpCircle
} from "lucide-react";

interface KpiAttachmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface AttachedFile {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedAt: string;
}

export function KpiAttachmentDialog({ open, onOpenChange }: KpiAttachmentDialogProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>("tables");
  const [activeKpiTab, setActiveKpiTab] = useState<string>("it");
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [previewFile, setPreviewFile] = useState<AttachedFile | null>(null);

  // Fetch attachments list on load
  useEffect(() => {
    if (open) {
      fetchAttachments();
      setPreviewFile(null); // Reset preview
    }
  }, [open]);

  const fetchAttachments = async () => {
    try {
      setLoadingFiles(true);
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.attachments")
        .maybeSingle();

      if (error) throw error;

      if (data && data.value) {
        setFiles(typeof data.value === "string" ? JSON.parse(data.value) : data.value);
      } else {
        setFiles([]);
      }
    } catch (err: any) {
      console.error("Fetch attachments error:", err);
    } finally {
      setLoadingFiles(false);
    }
  };

  const uploadFile = async (file: File) => {
    // Size check: limit 10MB
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File quá lớn",
        description: "Vui lòng chọn file dưới 10MB.",
        variant: "destructive"
      });
      return;
    }

    try {
      setUploading(true);
      const ext = file.name.split('.').pop() || "png";
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.]/g, "_");
      const path = `kpi-docs/kpi-doc-${Date.now()}-${sanitizedName}`;

      // Upload file to Supabase Storage company-documents
      const { error: upErr } = await supabase.storage
        .from("company-documents")
        .upload(path, file, { upsert: true });

      if (upErr) throw upErr;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("company-documents")
        .getPublicUrl(path);

      const newFile: AttachedFile = {
        id: `file-${Date.now()}`,
        name: file.name,
        url: urlData.publicUrl,
        type: file.type || getFallbackMimeType(ext),
        size: file.size,
        uploadedAt: new Date().toISOString()
      };

      // Read current and append
      const { data: configRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.attachments")
        .maybeSingle();

      let currentList: AttachedFile[] = [];
      if (configRecord && configRecord.value) {
        currentList = typeof configRecord.value === "string" 
          ? JSON.parse(configRecord.value) 
          : configRecord.value;
      }

      const updatedList = [...currentList, newFile];

      // Update app_config
      const { error: dbErr } = await supabase
        .from("app_config")
        .upsert({
          key: "bsc.attachments",
          value: JSON.stringify(updatedList)
        }, { onConflict: "key" });

      if (dbErr) throw dbErr;

      setFiles(updatedList);
      
      // Auto-preview images/PDFs that are uploaded
      if (newFile.type.startsWith("image/") || newFile.type === "application/pdf") {
        setPreviewFile(newFile);
      }

      toast({
        title: "Tải lên thành công!",
        description: `Đã đính kèm file "${file.name}"`,
        variant: "default"
      });
    } catch (err: any) {
      console.error("Upload file error:", err);
      toast({
        title: "Lỗi tải lên",
        description: err.message || "Không thể tải lên file đính kèm.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    
    await uploadFile(fileList[0]);
    e.target.value = "";
  };

  // Listen to paste event for screenshots
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (!open || activeTab !== "attachments") return;
      
      const items = e.clipboardData?.items;
      if (!items) return;
      
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const file = items[i].getAsFile();
          if (!file) continue;
          
          toast({
            title: "Đang xử lý ảnh từ Clipboard...",
            description: "Hệ thống đang tải ảnh lên máy chủ.",
          });
          
          // Generate a custom name for the pasted screenshot
          const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
          const pastedFile = new File([file], `screenshot_${timestamp}.png`, { type: "image/png" });
          
          await uploadFile(pastedFile);
          break; // Stop after uploading first image in clipboard
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("paste", handlePaste);
    };
  }, [open, activeTab, files]);

  const getFallbackMimeType = (ext: string): string => {
    switch (ext.toLowerCase()) {
      case "pdf": return "application/pdf";
      case "xlsx":
      case "xls": return "application/vnd.ms-excel";
      case "png": return "image/png";
      case "jpg":
      case "jpeg": return "image/jpeg";
      default: return "application/octet-stream";
    }
  };

  const handleFileDelete = async (fileToDelete: AttachedFile) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa file đính kèm "${fileToDelete.name}"?`)) return;

    try {
      // 1. Remove from local list & database list
      const updatedList = files.filter(f => f.id !== fileToDelete.id);

      const { error: dbErr } = await supabase
        .from("app_config")
        .upsert({
          key: "bsc.attachments",
          value: JSON.stringify(updatedList)
        }, { onConflict: "key" });

      if (dbErr) throw dbErr;

      // 2. Try to delete from storage (if it's in our company-documents bucket)
      if (fileToDelete.url.includes("company-documents")) {
        const pathParts = fileToDelete.url.split("/company-documents/");
        if (pathParts.length > 1) {
          const path = pathParts[1];
          await supabase.storage.from("company-documents").remove([path]);
        }
      }

      setFiles(updatedList);
      if (previewFile?.id === fileToDelete.id) {
        setPreviewFile(null);
      }

      toast({
        title: "Đã xóa file đính kèm",
        description: `Đã xóa file "${fileToDelete.name}" thành công.`,
        variant: "default"
      });
    } catch (err: any) {
      console.error("Delete file error:", err);
      toast({
        title: "Lỗi xóa file",
        description: err.message || "Không thể xóa file đính kèm.",
        variant: "destructive"
      });
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FullScreenDialogContent className="overflow-y-auto border-0 rounded-none bg-white dark:bg-[#0B192C] font-sans p-6 md:p-8 flex flex-col w-screen h-screen">
        
        {/* Header Block */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 relative">
          <div>
            <span className="eyebrow text-amber-600 block">TRA CỨU & ĐÍNH KÈM</span>
            <DialogTitle className="text-xl font-bold font-heading text-[#0f1b3d] dark:text-slate-100 mt-1">
              Bản Gốc Chỉ Tiêu & Tài Liệu Đính Kèm
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Tra cứu bảng chỉ tiêu gốc đã ký duyệt hoặc tải lên/xem các tài liệu chứng minh, file Excel và bản chụp.
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="absolute right-0 top-0 h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
            title="Đóng"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Tab switchers */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4 flex-1 flex flex-col">
          <TabsList className="bg-slate-100 dark:bg-slate-800/80 rounded-xl p-1 w-fit border border-slate-200/50 dark:border-slate-700/50 mb-4 shrink-0">
            <TabsTrigger 
              value="tables" 
              className="text-xs font-bold px-4 py-2 rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-[#0f1b3d] data-[state=active]:text-primary dark:data-[state=active]:text-white transition-all cursor-pointer"
            >
              <ClipboardCheck className="h-3.5 w-3.5 mr-1.5" />
              Bảng Số Liệu Gốc
            </TabsTrigger>
            <TabsTrigger 
              value="attachments" 
              className="text-xs font-bold px-4 py-2 rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-[#0f1b3d] data-[state=active]:text-primary dark:data-[state=active]:text-white transition-all cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              Bản Scan & File Đính Kèm ({files.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: ORIGINAL DATA TABLES */}
          <TabsContent value="tables" className="flex-1 overflow-auto outline-none mt-0">
            <Tabs value={activeKpiTab} onValueChange={setActiveKpiTab} className="w-full">
              <div className="flex justify-between items-center mb-4">
                <TabsList className="bg-slate-100/60 dark:bg-slate-800/40 rounded-lg p-0.5 w-fit border border-slate-200/30">
                  <TabsTrigger 
                    value="it" 
                    className="text-xs font-semibold px-3 py-1.5 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-accent cursor-pointer"
                  >
                    Mục Tiêu IT 2026
                  </TabsTrigger>
                  <TabsTrigger 
                    value="cty" 
                    className="text-xs font-semibold px-3 py-1.5 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-accent cursor-pointer"
                  >
                    Mục Tiêu Công Ty 2026
                  </TabsTrigger>
                </TabsList>
                
                <span className="text-[11px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/20 px-2 py-0.5 rounded border border-amber-200/50">
                  Hiệu lực: Năm 2026 (Ký ngày 17/03/2026)
                </span>
              </div>

              {/* Sub-tab 1: IT KPIs */}
              <TabsContent value="it" className="outline-none mt-0">
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-inner">
                  <div className="bg-[#0f1b3d] text-white py-3 px-4 text-center font-heading font-bold text-sm tracking-wider uppercase">
                    MỤC TIÊU PHÒNG IT NĂM 2026
                  </div>
                  
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-[11px] font-sans border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-855 border-b border-slate-200 dark:border-slate-700 text-[#0f1b3d] dark:text-slate-200 font-bold">
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-20">Viễn cảnh</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-6">Stt</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-36">Mục tiêu (objectives)</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-44">KPI (Key Performance Indicator)</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-44">Công thức đo</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-10">ĐVT</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-12">Tỷ trọng</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-14">Chỉ tiêu Năm</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q1</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q2</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q3</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q4</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-24">Trách nhiệm</th>
                          <th className="p-2 w-52">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 text-[11px] leading-snug">
                        {/* KPI 1 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center bg-slate-50/20">Tài chính</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">1</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Kiểm soát hiệu quả chi phí IT</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Chi phí ngoài ngân sách IT năm 2026 không vượt quá 5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Ngân sách ≤ 105%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">IT</td>
                          <td className="p-2 text-slate-500 leading-normal">((CP thực tế - CP ngân sách) / CP ngân sách) * 100</td>
                        </tr>
                        {/* KPI 2 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center">Khách hàng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">2</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Cải tiến hệ thống CRM</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Các tính năng thực tế của CRM so với yêu cầu trong năm 2026</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">20%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">100%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">IT & MKT & KD</td>
                          <td className="p-2 text-slate-500 leading-normal">
                            - ZNS gửi thông báo qua Zalo cho khách hàng<br/>
                            - Cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP trên qua trang web.<br/>
                            - Email marketing qua CRM, Tự động gửi Email/SMS chăm sóc khách hàng<br/>
                            - Báo cáo hiệu quả Chăm sóc Khách hàng
                          </td>
                        </tr>
                        {/* KPI 3 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center" rowSpan={2}>Quy trình nội bộ</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">3</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Nâng cao hiệu quả quản lý & vận hành Kho</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Launching APP kho đúng thời hạn</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Thời gian launching</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">Thời gian</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">20%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-semibold text-slate-500">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold text-emerald-600 bg-emerald-50/10">Tháng 6</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">IT & KHO</td>
                          <td className="p-2 text-slate-500 leading-normal">Launching APP kho đúng thời hạn</td>
                        </tr>
                        {/* KPI 4 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">4</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Nâng cao hiệu quả hoạt động mua hàng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">Phát triển & triển khai APP dự báo mua hàng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Hoàn thành APP đặt hàng & PP đưa vào sử dụng.</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">Ứng dụng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">25%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">1</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold text-emerald-600 bg-emerald-50/10 border-t border-slate-100 dark:border-slate-800">1 (Q4)</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">IT & PP</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">Chi phí APP</td>
                        </tr>
                        {/* KPI 5 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center" rowSpan={2}>Học hỏi & Phát triển</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">5</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Nâng cao kỹ năng phân tích với Machine Learning.</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Nâng cao năng lực phân tích data</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Số lượng khóa học đã hoàn thành</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">Khóa học</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">1</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">IT</td>
                          <td className="p-2 text-slate-500 leading-normal">Chi phí khóa học (nếu có). Dùng để phân tích APP và phân tích project.</td>
                        </tr>
                        {/* KPI 6 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">6</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Nâng cao năng lực ứng dụng Automation cho đội ngũ</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">- 30% quy trình nội bộ được tự động hóa</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">
                            - Tổ chức ≥3 sessions đào tạo N8N trong 2026<br/>
                            - Số lượng Automation được triển khai trong năm 2026
                          </td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">Số buổi</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">25%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">3<br/>6</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">IT & HR</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">
                            - IT không chịu trách nhiệm thay thế hoặc thực hiện nghiệp vụ thay cho phòng ban.<br/>
                            - Trường hợp phòng ban không cung cấp đầy đủ thông tin hoặc không phối hợp test/nghiệm thu, KPI sẽ được điều chỉnh tương ứng theo mức độ hoàn thành phần việc của IT.<br/>
                            - Nếu có phát sinh chi phí trong quá trình thực hiện, thì bộ phận đề xuất chi phí hoặc tìm phương án khác thay thế.
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Footnotes & Signatures section */}
                  <div className="bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 p-6 text-xs text-slate-500">
                    <div className="text-right italic mb-6">
                      Tp.Hồ Chí Minh, ngày 17 tháng 3 năm 2026
                    </div>
                    <div className="grid grid-cols-3 text-center font-bold text-slate-800 dark:text-slate-200">
                      <div>
                        <p className="uppercase text-[10px] text-muted-foreground font-semibold tracking-wider">Phòng Hành chính - Nhân sự</p>
                        <div className="h-16"></div>
                      </div>
                      <div>
                        <p className="uppercase text-[10px] text-muted-foreground font-semibold tracking-wider">Phòng IT</p>
                        <div className="h-16"></div>
                      </div>
                      <div>
                        <p className="uppercase text-[10px] text-amber-600 font-semibold tracking-wider">Giám đốc</p>
                        <div className="h-16"></div>
                        <p className="text-slate-900 dark:text-slate-100 font-heading">Ngụy Kim Thanh</p>
                      </div>
                    </div>
                  </div>

                </div>
              </TabsContent>

              {/* Sub-tab 2: Company KPIs */}
              <TabsContent value="cty" className="outline-none mt-0">
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-inner">
                  <div className="bg-[#1e3a5f] text-white py-3 px-4 text-center font-heading font-bold text-sm tracking-wider uppercase">
                    MỤC TIÊU CÔNG TY NĂM 2026
                  </div>
                  
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-[11px] font-sans border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[#0f1b3d] dark:text-slate-200 font-bold">
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-20">Viễn cảnh</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-6">Stt</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-36">Mục tiêu (objectives)</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-44">KPI (Key Performance Indicator)</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 w-44">Công thức đo</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-10">ĐVT</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-12">Tỷ trọng</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-14">Chỉ tiêu Năm</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q1</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q2</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q3</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-8">Q4</th>
                          <th className="p-2 border-r border-slate-200 dark:border-slate-700 text-center w-24">Trách nhiệm</th>
                          <th className="p-2 w-52">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 text-[11px] leading-snug">
                        {/* KPI 1 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center bg-slate-50/20" rowSpan={2}>Tài chính</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">1</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Doanh thu thuần</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Tổng doanh thu thuần</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Doanh thu thực đạt đến 31/12/2026</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">Tỷ đồng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">40%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">137</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">P. Kinh doanh, Mkt và Mua hàng</td>
                          <td className="p-2 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 2 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">2</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Tăng doanh thu sp mới</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">Doanh thu các sản phẩm mới (thời gian thương mại hóa &lt;12 tháng)</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Doanh thu thực đạt đến 31/12/2026</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">Tỷ đồng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">8</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">P. Kế toán và tất cả</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 3 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center" rowSpan={2}>Khách hàng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">3</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Đạt được quyền phân phối chính thức cho các nhãn hàng quốc tế</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Đạt được quyền phân phối chính thức cho Michelin và NTN</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Số lượng nhãn hàng đạt yêu cầu theo deadline</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">Số nhãn hàng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">2</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">P. Mua hàng</td>
                          <td className="p-2 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 4 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">4</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Phát triển thị kênh công nghiệp</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">Số lượng KH mới nhóm nhà máy gia công chế tạo máy</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Số lượng KH mở mới duy trì việc mua hàng trong tối thiểu 3 tháng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">Số KH</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">8</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">P. Kinh doanh</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 5 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center" rowSpan={2}>Quy trình nội bộ</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">5</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Cải tiến hệ thống CRM</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Các tính năng thực tế của CRM so với yêu cầu trong năm 2026</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">5%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">100%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">Phòng HCNS và tất cả</td>
                          <td className="p-2 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 6 */}
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">6</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Tăng tỷ lệ tự động hóa quy trình</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">30% quy trình nội bộ được tự động hóa</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Tỷ lệ quy trình tự động hóa/Tổng số quy trình</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">10%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">30%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">P. Cung ứng</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 7 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-center" rowSpan={3}>Học hỏi & Phát triển</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">7</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium">Nâng cao năng lực lãnh đạo của nhóm Leaders</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700">Số lượng Leaders xây dựng IDP và tham gia chương trình đào tạo Leadership</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-slate-500">Số lượng thực tế</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">Số lượng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10">10%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold">5</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200">Phòng HCNS và tất cả</td>
                          <td className="p-2 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 8 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">8</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Nâng cao năng lực triển khai dự án</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">Số lượng các DA được triển khai thành công</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Số lượng thực tế</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">Số lượng</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">10%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">5</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">Phòng HCNS và tất cả</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">-</td>
                        </tr>
                        {/* KPI 9 */}
                        <tr className="hover:bg-slate-50/50 bg-slate-50/20 dark:bg-slate-900/10">
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">9</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 font-medium border-t border-slate-100 dark:border-slate-800">Đáp ứng đủ nguồn nhân lực cho mục tiêu phát triển của công ty</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800">Tỷ lệ đáp ứng nhân sự theo yêu cầu</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 border-t border-slate-100 dark:border-slate-800 text-slate-500">Số lượng nhân sự tuyển mới đạt thử việc/Tổng số vị trí cần tuyển theo kế hoạch</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold bg-amber-50/10 border-t border-slate-100 dark:border-slate-800">10%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center num font-bold border-t border-slate-100 dark:border-slate-800">90%</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center border-t border-slate-100 dark:border-slate-800">-</td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-700 text-center font-medium text-slate-800 dark:text-slate-200 border-t border-slate-100 dark:border-slate-800">Phòng HCNS và tất cả</td>
                          <td className="p-2 border-t border-slate-100 dark:border-slate-800 text-slate-500 leading-normal">-</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Footnotes & Signatures section */}
                  <div className="bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 p-6 text-xs text-slate-500">
                    <div className="text-right italic mb-6">
                      Tp.Hồ Chí Minh, ngày 17 tháng 3 năm 2026
                    </div>
                    <div className="grid grid-cols-2 text-center font-bold text-slate-800 dark:text-slate-200">
                      <div>
                        <p className="uppercase text-[10px] text-muted-foreground font-semibold tracking-wider">Phòng Hành chính - Nhân sự</p>
                        <div className="h-16"></div>
                      </div>
                      <div>
                        <p className="uppercase text-[10px] text-amber-600 font-semibold tracking-wider">Giám đốc</p>
                        <div className="h-16"></div>
                        <p className="text-slate-900 dark:text-slate-100 font-heading">Ngụy Kim Thanh</p>
                      </div>
                    </div>
                  </div>

                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* TAB 2: ATTACHMENTS & UPLOADS */}
          <TabsContent value="attachments" className="flex-1 outline-none mt-0 flex flex-col min-h-[450px]">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
              
              {/* Left column: Upload form & attachments list */}
              <div className="lg:col-span-1 border border-slate-100 dark:border-slate-800 p-4 rounded-xl bg-slate-50/30 dark:bg-slate-900/20 flex flex-col">
                <h3 className="text-sm font-bold text-[#0f1b3d] dark:text-slate-200 font-heading mb-3">
                  Tải Lên Tài Liệu Bản Gốc
                </h3>
                
                {/* Upload Trigger Area */}
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg p-6 text-center cursor-pointer transition-colors relative mb-4">
                  <input 
                    type="file" 
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                    accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls"
                  />
                  {uploading ? (
                    <div className="flex flex-col items-center justify-center space-y-2 py-2">
                      <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Đang tải lên...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-2 py-2">
                      <Upload className="h-8 w-8 text-slate-400" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Click, kéo thả file hoặc dán ảnh (Ctrl+V)</p>
                      <p className="text-[10px] text-muted-foreground">PDF, Excel, Ảnh chụp (Tối đa 10MB)</p>
                    </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col min-h-[250px]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Danh Sách File Đính Kèm ({files.length})
                  </h3>

                  {loadingFiles ? (
                    <div className="flex items-center justify-center flex-1">
                      <Loader2 className="h-6 w-6 text-[#1e3a5f] animate-spin" />
                    </div>
                  ) : files.length === 0 ? (
                    <div className="flex flex-col items-center justify-center flex-1 border border-slate-100 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900/40 p-4 text-center text-xs text-muted-foreground">
                      <HelpCircle className="h-8 w-8 text-slate-350 mb-2" />
                      Chưa có tài liệu đính kèm nào được tải lên.
                    </div>
                  ) : (
                    <div className="overflow-y-auto max-h-[350px] space-y-2 pr-1 flex-1">
                      {files.map((file) => {
                        const isImage = file.type.startsWith("image/");
                        const isPdf = file.type === "application/pdf";
                        const isExcel = file.type.includes("sheet") || file.type.includes("excel") || file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
                        
                        return (
                          <div 
                            key={file.id} 
                            onClick={() => (isImage || isPdf) && setPreviewFile(file)}
                            className={`p-3 rounded-lg border text-left flex items-start justify-between cursor-pointer transition-all hover:bg-slate-100/50 dark:hover:bg-slate-800/40 ${
                              previewFile?.id === file.id 
                                ? "border-amber-400 bg-amber-50/10 dark:border-amber-500/50" 
                                : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900"
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              {isPdf ? (
                                <FileText className="h-7 w-7 text-rose-500 shrink-0 mt-0.5" />
                              ) : isExcel ? (
                                <FileSpreadsheet className="h-7 w-7 text-emerald-600 shrink-0 mt-0.5" />
                              ) : isImage ? (
                                <ImageIcon className="h-7 w-7 text-blue-500 shrink-0 mt-0.5" />
                              ) : (
                                <FileText className="h-7 w-7 text-slate-500 shrink-0 mt-0.5" />
                              )}
                              
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200" title={file.name}>
                                  {file.name}
                                </p>
                                <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                                  <span>{formatBytes(file.size)}</span>
                                  <span>•</span>
                                  <span>{new Date(file.uploadedAt).toLocaleDateString("vi-VN")}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 ml-2 shrink-0" onClick={e => e.stopPropagation()}>
                              {(isImage || isPdf) && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setPreviewFile(file)}
                                  className="h-7 w-7 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                  title="Xem nhanh"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                asChild
                                className="h-7 w-7 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                title="Tải xuống"
                              >
                                <a href={file.url} download={file.name} target="_blank" rel="noopener noreferrer">
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleFileDelete(file)}
                                className="h-7 w-7 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Xóa"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right column: Interactive file previewer */}
              <div className="lg:col-span-2 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900/60 p-4 flex flex-col min-h-[400px]">
                {previewFile ? (
                  <div className="flex-1 flex flex-col">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 mb-3 text-xs">
                      <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 truncate">
                        <Eye className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        <span>Xem nhanh: </span>
                        <span className="truncate max-w-[200px] md:max-w-md" title={previewFile.name}>{previewFile.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="h-7 text-[10px] px-2.5 font-bold cursor-pointer" asChild>
                          <a href={previewFile.url} target="_blank" rel="noreferrer" className="flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            Mở tab mới
                          </a>
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setPreviewFile(null)} 
                          className="h-6 w-6 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex-1 bg-white dark:bg-slate-955 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner relative flex items-center justify-center">
                      {previewFile.type.startsWith("image/") ? (
                        <img 
                          src={previewFile.url} 
                          alt={previewFile.name} 
                          className="max-w-full max-h-[480px] object-contain rounded p-2"
                        />
                      ) : previewFile.type === "application/pdf" ? (
                        <iframe 
                          src={`${previewFile.url}#toolbar=0&navpanes=0`} 
                          title={previewFile.name} 
                          className="w-full h-full min-h-[480px]"
                          border="0"
                        />
                      ) : (
                        <div className="text-center p-8 text-muted-foreground flex flex-col items-center justify-center">
                          <AlertCircle className="h-10 w-10 text-amber-500 mb-2" />
                          <p className="text-xs">Định dạng file không hỗ trợ xem trực tiếp.</p>
                          <Button variant="link" size="sm" asChild className="mt-2 text-xs font-bold text-accent cursor-pointer">
                            <a href={previewFile.url} download>Tải về máy để xem</a>
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-450 dark:text-slate-500 bg-white/40 dark:bg-slate-955/20 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
                    <Eye className="h-12 w-12 text-slate-350 mb-3 animate-pulse" />
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Trình Xem Nhanh Tài Liệu</h4>
                    <p className="text-[11px] text-muted-foreground max-w-xs mt-1">
                      Bấm vào biểu tượng con mắt hoặc click chọn file ảnh/PDF bên trái để xem trực tiếp tại đây khi đang báo cáo BOD.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </TabsContent>
        </Tabs>

        {/* Footer actions */}
        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800 mt-6 shrink-0">
          <Button 
            onClick={() => onOpenChange(false)}
            className="gradient-navy hover:opacity-95 text-white text-xs font-bold rounded-lg px-6 h-9 transition-all cursor-pointer"
          >
            Đóng Lại
          </Button>
        </div>

      </FullScreenDialogContent>
    </Dialog>
  );
}
