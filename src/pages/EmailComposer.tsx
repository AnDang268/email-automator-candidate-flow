import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/ui/responsive-layout";
import { RichTextEditor } from "@/components/RichTextEditor";
import { EmployeeSelectionDialog } from "@/components/calendar/EmployeeSelectionDialog";
import { EmailConfigService } from "@/services/emailConfigService";
import { UnifiedEmailService } from "@/services/unifiedEmailService";
import { getPrintTheme } from "@/utils/printTheme";
import {
  Mail, 
  Send, 
  FileText, 
  Paperclip, 
  X, 
  Users, 
  Loader2, 
  AlertCircle, 
  CheckCircle, 
  Code, 
  ChevronLeft,
  FileCode2,
  Trash2
} from "lucide-react";

interface AttachedFile {
  filename: string;
  content: string; // raw Base64 without prefix
  contentType: string;
  size: number;
}

interface SendingLog {
  email: string;
  status: "sending" | "success" | "failed";
  message: string;
}

// Helper to safely convert raw newlines to <br> outside HTML tags
const convertNewlinesToBr = (html: string): string => {
  // Normalize all line breaks to \n first to handle Windows (\r\n) and Mac (\r) line endings
  const normalized = html.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  
  let result = "";
  let inTag = false;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    
    // Check if it's the start of a valid HTML tag to prevent treating literal '<' as tag start
    if (char === "<") {
      const lookahead = normalized.slice(i, i + 10);
      const isTag = /^<\/?([a-zA-Z1-6]+|!DOCTYPE)/i.test(lookahead);
      if (isTag) {
        inTag = true;
      }
    }
    
    if (char === "\n") {
      if (!inTag) {
        result += "<br>";
      } else {
        result += " "; // Keep HTML tags valid by replacing newline with space
      }
    } else {
      result += char;
    }
    
    if (char === ">" && inTag) {
      inTag = false;
    }
  }
  return result;
};

// Helper to convert HTML to plaintext preserving line breaks
const htmlToPlaintext = (html: string): string => {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
};

export default function EmailComposer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [editorMode, setEditorMode] = useState<"richtext" | "html">("richtext");
  const [recipientInput, setRecipientInput] = useState("");
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [richTextContent, setRichTextContent] = useState("");
  const [rawHtmlContent, setRawHtmlContent] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [smtpAccounts, setSmtpAccounts] = useState<any[]>([]);
  const [selectedSenderEmail, setSelectedSenderEmail] = useState<string>("");
  
  // Dialog & state variables
  const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);
  const [loadingConfigs, setLoadingConfigs] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendingLogs, setSendingLogs] = useState<SendingLog[]>([]);
  const [currentSendingIndex, setCurrentSendingIndex] = useState(0);

  // Load SMTP configurations
  useEffect(() => {
    const loadSMTPAccounts = async () => {
      setLoadingConfigs(true);
      try {
        const accounts = await EmailConfigService.getSMTPAccounts();
        const activeAccounts = accounts.filter(acc => acc.is_active);
        setSmtpAccounts(activeAccounts);
        
        const defaultAcc = activeAccounts.find(acc => acc.is_default) || activeAccounts[0];
        if (defaultAcc) {
          setSelectedSenderEmail(defaultAcc.smtp_from_email || defaultAcc.smtp_username || "");
        }
      } catch (error) {
        console.error("Error loading SMTP configs:", error);
        toast({
          title: "Lỗi cấu hình",
          description: "Không thể tải cấu hình tài khoản gửi email",
          variant: "destructive"
        });
      } finally {
        setLoadingConfigs(false);
      }
    };
    loadSMTPAccounts();
  }, [toast]);

  // Load draft from localStorage on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem("email_composer_draft");
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        if (draft.subject) setSubject(draft.subject);
        if (draft.editorMode) setEditorMode(draft.editorMode);
        if (draft.richTextContent) setRichTextContent(draft.richTextContent);
        if (draft.rawHtmlContent) setRawHtmlContent(draft.rawHtmlContent);
        if (draft.recipientInput) setRecipientInput(draft.recipientInput);
        if (draft.selectedRecipients) setSelectedRecipients(draft.selectedRecipients);
        
        toast({
          title: "Đã khôi phục bản nháp",
          description: "Nội dung thư chưa gửi trước đó đã được tải lại tự động."
        });
      } catch (e) {
        console.error("Error parsing saved draft:", e);
      }
    }
  }, [toast]);

  // Auto-save draft on state changes
  useEffect(() => {
    // Avoid saving empty draft immediately on mount or after clear
    if (!subject && !richTextContent && !rawHtmlContent && !recipientInput && selectedRecipients.length === 0) {
      return;
    }
    const draft = {
      subject,
      editorMode,
      richTextContent,
      rawHtmlContent,
      recipientInput,
      selectedRecipients
    };
    localStorage.setItem("email_composer_draft", JSON.stringify(draft));
  }, [subject, editorMode, richTextContent, rawHtmlContent, recipientInput, selectedRecipients]);

  const handleSaveDraft = () => {
    const draft = {
      subject,
      editorMode,
      richTextContent,
      rawHtmlContent,
      recipientInput,
      selectedRecipients
    };
    localStorage.setItem("email_composer_draft", JSON.stringify(draft));
    toast({
      title: "Đã lưu bản nháp",
      description: "Nội dung thư đã được lưu trữ làm bản nháp."
    });
  };

  const handleDeleteDraft = () => {
    localStorage.removeItem("email_composer_draft");
    setSubject("");
    setRichTextContent("");
    setRawHtmlContent("");
    setRecipientInput("");
    setSelectedRecipients([]);
    setAttachedFiles([]);
    toast({
      title: "Đã xóa bản nháp",
      description: "Nội dung soạn thảo đã được xóa sạch."
    });
  };

  const handleCancel = () => {
    navigate(-1);
  };

  // Convert File to Base64 string (raw base64, without data:image/png;base64, prefix)
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const commaIndex = result.indexOf(",");
        const base64Data = commaIndex !== -1 ? result.substring(commaIndex + 1) : result;
        resolve(base64Data);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Handle file uploads
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: AttachedFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File quá lớn",
          description: `Tệp ${file.name} vượt quá giới hạn 10MB`,
          variant: "destructive"
        });
        continue;
      }
      try {
        const base64Content = await fileToBase64(file);
        newFiles.push({
          filename: file.name,
          content: base64Content,
          contentType: file.type || "application/octet-stream",
          size: file.size
        });
      } catch (err) {
        console.error("Error parsing file to base64:", err);
      }
    }

    setAttachedFiles(prev => [...prev, ...newFiles]);
    // Reset file input value
    e.target.value = "";
  };

  // Remove attached file
  const removeAttachment = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, idx) => idx !== index));
  };

  // Validate email address regex
  const isValidEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  // Clean and parse all recipient emails
  const getParsedRecipients = (): string[] => {
    const manualEmails = recipientInput
      .split(/[,;\n]/)
      .map(e => e.trim().toLowerCase())
      .filter(e => e !== "" && isValidEmail(e));
      
    // Combine manual emails with dialog-selected ones, filtering duplicates
    return Array.from(new Set([...manualEmails, ...selectedRecipients]));
  };

  // Send Emails
  const handleSendEmails = async () => {
    const finalRecipients = getParsedRecipients();
    if (finalRecipients.length === 0) {
      toast({
        title: "Thiếu thông tin người nhận",
        description: "Vui lòng nhập hoặc chọn ít nhất một địa chỉ email hợp lệ",
        variant: "destructive"
      });
      return;
    }

    if (!subject.trim()) {
      toast({
        title: "Thiếu tiêu đề",
        description: "Vui lòng nhập tiêu đề email",
        variant: "destructive"
      });
      return;
    }

    const emailBody = editorMode === "richtext" ? richTextContent : rawHtmlContent;
    if (!emailBody.trim()) {
      toast({
        title: "Thiếu nội dung",
        description: "Vui lòng soạn nội dung email",
        variant: "destructive"
      });
      return;
    }

    // Format the HTML content to look beautiful with system theme typography styling
    const printTheme = getPrintTheme();
    const fontHeader = printTheme.fontLink || "";
    const fontFamilyStyle = printTheme.fontFamily;

    const isFullHtml = /<!DOCTYPE html|<html|<body/i.test(emailBody);
    let formattedHtml = emailBody;
    
    if (!isFullHtml) {
      let processedBody = emailBody;
      if (editorMode === "html") {
        processedBody = convertNewlinesToBr(emailBody);
      }
      formattedHtml = `${fontHeader}<div style="font-family: ${fontFamilyStyle}; font-size: 14px; line-height: 1.6; color: #000000;">${processedBody}</div>`;
    }

    console.log("📤 [EmailComposer] Sending prepared HTML:", {
      originalLength: emailBody.length,
      formattedLength: formattedHtml.length,
      hasFontHeader: !!fontHeader,
      fontFamilyStyle,
      isFullHtml,
      formattedHtml
    });

    // Start sending workflow
    setIsSending(true);
    setCurrentSendingIndex(0);
    const initialLogs: SendingLog[] = finalRecipients.map(email => ({
      email,
      status: "sending",
      message: "Đang tự động chuẩn hóa định dạng & chuẩn bị gửi..."
    }));
    setSendingLogs(initialLogs);

    // Converted attachments format for the service
    const formattedAttachments = attachedFiles.map(file => ({
      filename: file.filename,
      content: file.content,
      encoding: "base64",
      contentType: file.contentType
    }));

    // Sequential sending with progress update
    for (let i = 0; i < finalRecipients.length; i++) {
      const email = finalRecipients[i];
      setCurrentSendingIndex(i);
      
      try {
        const result = await UnifiedEmailService.sendEmail({
          to: email,
          subject: subject,
          htmlContent: formattedHtml,
          textContent: htmlToPlaintext(formattedHtml),
          senderEmail: selectedSenderEmail,
          attachments: formattedAttachments.length > 0 ? formattedAttachments : undefined,
          templateCode: "CUSTOM_BROADCAST"
        });

        setSendingLogs(prev => prev.map((log, idx) => {
          if (idx === i) {
            return {
              email,
              status: result.success ? "success" : "failed",
              message: result.success ? "Gửi thành công" : result.message
            };
          }
          return log;
        }));
      } catch (err: any) {
        console.error(`Error sending email to ${email}:`, err);
        setSendingLogs(prev => prev.map((log, idx) => {
          if (idx === i) {
            return {
              email,
              status: "failed",
              message: err?.message || "Lỗi kết nối hoặc gửi mail"
            };
          }
          return log;
        }));
      }
    }

    setIsSending(false);
    localStorage.removeItem("email_composer_draft"); // Clear draft after successful send
    toast({
      title: "Hoàn thành chiến dịch gửi mail",
      description: `Đã gửi xong tới ${finalRecipients.length} hòm thư`
    });
  };

  const allParsedRecipients = getParsedRecipients();
  const progressPercent = sendingLogs.length > 0 
    ? Math.round(((sendingLogs.filter(l => l.status !== "sending").length) / sendingLogs.length) * 100) 
    : 0;

  const successCount = sendingLogs.filter(l => l.status === "success").length;
  const failedCount = sendingLogs.filter(l => l.status === "failed").length;

  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6 bod-report-theme-root">
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-muted-foreground">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Quay lại
        </Button>
      </div>

      <PageHeader
        title="Trình soạn thảo & Gửi Email tự do"
        description="Soạn thảo email với Rich Text hoặc code HTML thô tùy biến cao, đính kèm tệp tin và gửi hàng loạt bất đồng bộ"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Form Composer */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-200/60 py-4 px-6">
              <CardTitle className="text-lg font-bold flex items-center space-x-2 text-slate-800">
                <Mail className="h-5 w-5 text-primary" />
                <span>Nội dung thư</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Sender Select */}
              {smtpAccounts.length > 0 && (
                <div className="space-y-1.5">
                  <Label htmlFor="sender" className="font-semibold text-slate-700">Tài khoản gửi (Sender) *</Label>
                  <Select value={selectedSenderEmail} onValueChange={setSelectedSenderEmail} disabled={isSending}>
                    <SelectTrigger id="sender" className="h-9">
                      <SelectValue placeholder="Chọn tài khoản SMTP người gửi" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border shadow-md">
                      {smtpAccounts.map((account) => (
                        <SelectItem
                          key={account.id || account.smtp_username}
                          value={account.smtp_from_email || account.smtp_username || ""}
                        >
                          {account.smtp_from_name || "HR System"} ({account.smtp_from_email || account.smtp_username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Subject */}
              <div className="space-y-1.5">
                <Label htmlFor="subject" className="font-semibold text-slate-700">Tiêu đề email *</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Nhập tiêu đề thư thông báo..."
                  className="h-9"
                  disabled={isSending}
                />
              </div>

              {/* Content Editor Tab switcher */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label className="font-semibold text-slate-700">Nội dung thư soạn thảo *</Label>
                  <div className="flex bg-slate-100 p-0.5 rounded-lg border text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        if (editorMode === "html" && rawHtmlContent) {
                          setRichTextContent(rawHtmlContent);
                        }
                        setEditorMode("richtext");
                      }}
                      className={`px-3 py-1 rounded-md font-medium transition-all ${
                        editorMode === "richtext" 
                          ? "bg-white text-slate-900 shadow-sm" 
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      disabled={isSending}
                    >
                      Rich Text
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editorMode === "richtext" && richTextContent) {
                          setRawHtmlContent(richTextContent);
                        }
                        setEditorMode("html");
                      }}
                      className={`px-3 py-1 rounded-md font-medium transition-all flex items-center space-x-1 ${
                        editorMode === "html" 
                          ? "bg-white text-slate-900 shadow-sm" 
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      disabled={isSending}
                    >
                      <Code className="h-3 w-3 mr-0.5" />
                      <span>Mã HTML thô</span>
                    </button>
                  </div>
                </div>

                <div className="border rounded-lg overflow-hidden min-h-[420px] bg-white">
                  {editorMode === "richtext" ? (
                    <RichTextEditor
                      content={richTextContent}
                      onChange={setRichTextContent}
                      minHeight="350px"
                    />
                  ) : (
                    <div className="p-4 space-y-2 h-full flex flex-col">
                      <div className="text-xs text-slate-500 flex items-center bg-slate-50 border p-2 rounded">
                        <FileCode2 className="h-4 w-4 mr-2 text-indigo-500 shrink-0" />
                        <span>Dán trực tiếp code HTML email template tại đây. Nhớ nhúng CSS nội dòng (Inline CSS) để hiển thị tốt nhất trên Outlook/Gmail.</span>
                      </div>
                      <Textarea
                        value={rawHtmlContent}
                        onChange={(e) => setRawHtmlContent(e.target.value)}
                        placeholder="<html>&#10;  <body>&#10;    <h1>Thông báo mới</h1>&#10;    <p>Nội dung thư tại đây...</p>&#10;  </body>&#10;</html>"
                        className="font-mono text-xs flex-1 min-h-[380px] focus-visible:ring-1"
                        disabled={isSending}
                      />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between border-t border-slate-200/60 bg-slate-50/50 py-3 px-6">
              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleDeleteDraft}
                  disabled={isSending}
                  className="h-9 text-xs border-slate-200 hover:bg-red-50 hover:text-destructive hover:border-destructive/30"
                >
                  <Trash2 className="h-4 w-4 mr-1.5" />
                  Xóa bản nháp
                </Button>
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={handleSaveDraft}
                  disabled={isSending}
                  className="h-9 text-xs"
                >
                  Lưu bản nháp
                </Button>
              </div>
              <Button 
                type="button" 
                variant="ghost" 
                onClick={handleCancel}
                disabled={isSending}
                className="h-9 text-xs text-muted-foreground hover:text-slate-800"
              >
                Hủy bỏ
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Right column: Recipients & Attachments & Send Action */}
        <div className="space-y-6">
          {/* Recipients Card */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-200/60 py-4 px-6">
              <CardTitle className="text-base font-bold flex items-center justify-between text-slate-800">
                <span className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span>Người nhận ({allParsedRecipients.length})</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEmployeeDialogOpen(true)}
                  className="h-7 text-xs border-slate-200 bg-white"
                  disabled={isSending}
                >
                  <Users className="h-3 w-3 mr-1" />
                  Chọn nhân sự
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="recipients-input" className="text-xs font-semibold text-slate-600">Nhập thủ công hòm thư nhận</Label>
                <Textarea
                  id="recipients-input"
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  placeholder="email1@domain.com, email2@domain.com&#10;(Hỗ trợ ngăn cách bằng dấu phẩy, chấm phẩy hoặc xuống dòng)"
                  className="min-h-[100px] text-xs"
                  disabled={isSending}
                />
              </div>

              {selectedRecipients.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-600 flex justify-between">
                    <span>Đã chọn từ danh sách nhân viên:</span>
                    <button 
                      type="button"
                      onClick={() => setSelectedRecipients([])} 
                      className="text-destructive hover:underline text-[10px]"
                      disabled={isSending}
                    >
                      Xóa tất cả ({selectedRecipients.length})
                    </button>
                  </Label>
                  <div className="flex flex-wrap gap-1 max-h-[120px] overflow-y-auto border p-2 rounded bg-slate-50/50">
                    {selectedRecipients.map((email) => (
                      <Badge key={email} variant="secondary" className="text-[10px] py-0 px-1.5 bg-slate-200/80 hover:bg-slate-200 text-slate-700 flex items-center space-x-1">
                        <span>{email}</span>
                        {!isSending && (
                          <X 
                            className="h-2.5 w-2.5 ml-1 cursor-pointer hover:text-red-500" 
                            onClick={() => setSelectedRecipients(prev => prev.filter(e => e !== email))}
                          />
                        )}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Attachments Card */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-200/60 py-4 px-6">
              <CardTitle className="text-base font-bold flex items-center space-x-2 text-slate-800">
                <Paperclip className="h-4 w-4 text-primary" />
                <span>Đính kèm tệp ({attachedFiles.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50/80 hover:border-slate-300 transition-all">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Paperclip className="w-6 h-6 text-slate-400 mb-1.5" />
                    <p className="text-xs text-slate-500 font-medium">Bấm để tải tệp đính kèm lên</p>
                    <p className="text-[10px] text-slate-400">Tối đa 10MB mỗi file</p>
                  </div>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    onChange={handleFileChange}
                    disabled={isSending}
                  />
                </label>
              </div>

              {attachedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600">Danh sách tệp tin đính kèm:</div>
                  <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                    {attachedFiles.map((file, idx) => (
                      <div key={`${file.filename}-${idx}`} className="flex items-center justify-between p-2 border rounded-md bg-white shadow-xs text-xs">
                        <div className="flex items-center space-x-2 truncate max-w-[80%]">
                          <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                          <span className="truncate font-medium text-slate-700" title={file.filename}>{file.filename}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
                        </div>
                        {!isSending && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-slate-400 hover:text-destructive hover:bg-red-50"
                            onClick={() => removeAttachment(idx)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Send Control Action */}
          <Card className="shadow-md border-primary/20 bg-gradient-to-b from-white to-primary/5">
            <CardContent className="p-6 space-y-4">
              {isSending && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Đang gửi thư: {currentSendingIndex + 1}/{sendingLogs.length}</span>
                    <span>{progressPercent}%</span>
                  </div>
                  <Progress value={progressPercent} className="h-2" />
                </div>
              )}

              {sendingLogs.length > 0 && !isSending && (
                <Alert className={`${failedCount > 0 ? "border-amber-200 bg-amber-50" : "border-green-200 bg-green-50"}`}>
                  <AlertDescription className="text-xs space-y-1">
                    <div className="font-semibold text-slate-800 flex items-center">
                      {failedCount > 0 ? (
                        <>
                          <AlertCircle className="h-4 w-4 text-amber-500 mr-2" />
                          <span>Chiến dịch có lỗi phát sinh</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                          <span>Gửi email thành công!</span>
                        </>
                      )}
                    </div>
                    <div className="text-slate-600">
                      Thành công: <b>{successCount}</b> | Thất bại: <b>{failedCount}</b>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="button"
                onClick={handleSendEmails}
                disabled={isSending || allParsedRecipients.length === 0 || !subject.trim()}
                className="w-full h-11 text-base font-bold shadow-md shadow-primary/20"
              >
                {isSending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Đang gửi ({currentSendingIndex + 1}/{sendingLogs.length})
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Bắt đầu gửi ({allParsedRecipients.length} hòm thư)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sending details logs below */}
      {sendingLogs.length > 0 && (
        <Card className="shadow-sm border-slate-200 mt-6">
          <CardHeader className="bg-slate-50/50 border-b border-slate-200 py-3 px-6">
            <CardTitle className="text-sm font-semibold text-slate-700">Nhật ký trạng thái chi tiết</CardTitle>
          </CardHeader>
          <CardContent className="p-4 max-h-[300px] overflow-y-auto">
            <div className="space-y-1.5">
              {sendingLogs.map((log, idx) => (
                <div key={`${log.email}-${idx}`} className="flex items-center justify-between text-xs py-1 border-b last:border-b-0">
                  <div className="font-mono text-slate-600">{log.email}</div>
                  <div className="flex items-center space-x-2">
                    {log.status === "sending" && (
                      <span className="text-slate-400 flex items-center">
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Đang gửi...
                      </span>
                    )}
                    {log.status === "success" && (
                      <span className="text-green-600 font-medium flex items-center">
                        <CheckCircle className="h-3.5 w-3.5 mr-1" /> {log.message}
                      </span>
                    )}
                    {log.status === "failed" && (
                      <span className="text-destructive font-medium flex items-center" title={log.message}>
                        <AlertCircle className="h-3.5 w-3.5 mr-1" /> {log.message.slice(0, 40)}{log.message.length > 40 ? "..." : ""}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog for selecting employees */}
      <EmployeeSelectionDialog
        open={isEmployeeDialogOpen}
        onOpenChange={setIsEmployeeDialogOpen}
        onSelect={(emails) => setSelectedRecipients(emails)}
        selectedEmails={selectedRecipients}
      />
    </div>
  );
}
