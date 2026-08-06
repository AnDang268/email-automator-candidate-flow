/**
 * 📧 Bulk Email Dialog Component
 *
 * Component để gửi email hàng loạt cho nhiều ứng viên
 * sử dụng template từ database
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Send,
  Loader2,
  Eye,
  Mail,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { UnifiedEmailService } from "@/services/unifiedEmailService";
import { companyInfoService } from "@/services/companyInfoService";
import { EmailConfigService } from "@/services/emailConfigService";
import { supabase } from "@/integrations/supabase/client";

interface BulkEmailDialogProps {
  candidates: CandidateWithApplication[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

interface EmailTemplate {
  template_code: string;
  template_name: string;
  subject_template: string;
  body_template: string;
  is_active: boolean;
}

interface SendResult {
  candidate: CandidateWithApplication;
  success: boolean;
  message: string;
}

export function BulkEmailDialog({
  candidates,
  open,
  onOpenChange,
  onComplete,
}: BulkEmailDialogProps) {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [subject, setSubject] = useState("");
  const [emailContent, setEmailContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sendResults, setSendResults] = useState<SendResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [smtpAccounts, setSmtpAccounts] = useState<any[]>([]);
  const [selectedSenderEmail, setSelectedSenderEmail] = useState<string>("");
  const { toast } = useToast();

  const loadSMTPAccounts = async () => {
    try {
      const accounts = await EmailConfigService.getSMTPAccounts();
      const activeAccounts = accounts.filter(acc => acc.is_active);
      setSmtpAccounts(activeAccounts);
      
      const defaultAcc = activeAccounts.find(acc => acc.is_default) || activeAccounts[0];
      if (defaultAcc) {
        setSelectedSenderEmail(defaultAcc.smtp_from_email || defaultAcc.smtp_username || "");
      }
    } catch (error) {
      console.error("Error loading SMTP accounts:", error);
    }
  };

  // Load email templates
  useEffect(() => {
    if (open) {
      loadTemplates();
      loadSMTPAccounts();
    }
  }, [open]);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select(
          "template_code, template_name, subject_template, body_template, is_active",
        )
        .eq("is_active", true)
        .order("template_name");

      if (error) throw error;
      console.log("📧 Loaded templates:", data);
      setTemplates(data || []);
    } catch (error) {
      console.error("Error loading templates:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách template",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle template selection
  const handleTemplateSelect = (templateCode: string) => {
    const template = templates.find((t) => t.template_code === templateCode);
    if (template) {
      setSelectedTemplate(templateCode);
      setSubject(template.subject_template);
      setEmailContent(template.body_template);
    }
  };

  // Process template variables for each candidate
  const processEmailContent = async (
    content: string,
    candidate: CandidateWithApplication,
  ): Promise<string> => {
    // Determine candidate title based on gender
    let candidateTitle = "Anh/Chị";
    if (candidate.gender) {
      if (
        candidate.gender.toLowerCase() === "nam" ||
        candidate.gender.toLowerCase() === "male"
      ) {
        candidateTitle = "Anh";
      } else if (
        candidate.gender.toLowerCase() === "nữ" ||
        candidate.gender.toLowerCase() === "nu" ||
        candidate.gender.toLowerCase() === "female"
      ) {
        candidateTitle = "Chị";
      }
    }

    // 🎯 Get dynamic company variables from database
    const companyResult = await companyInfoService.getEmailVariables();

    // Default fallback values if service fails - complete variables to avoid undefined
    const defaultVariables = {
      companyName: "",
      contactPerson: "Trần Thúy Ngọc",
      contactPhone: "0919 534 349",
      companyEmail: "nhansu@kienthanhtin.com",
      companyWebsite: "www.kienthanhtin.com",
      companyAddress: "66 An Dương Vương, P. An Lạc, Quận 6, TP. HCM",
      hrManagerName: "Trần Thúy Ngọc",
      hrManagerTitle: "Nhân viên Nhân sự hành chính",
      companyTaxCode: "0316371367",
      companyPhone: "0919 534 349",
      supportPhone: "0919 534 349",
      supportEmail: "nhansu@kienthanhtin.com",
      startDate: "",
      salaryOffer: "",
      jobBenefits: "Lương cạnh tranh, bảo hiểm xã hội đầy đủ",
      interviewTime: "10:00 AM",
      interviewLocation: "Văn phòng công ty",
      interviewer: "Ban phỏng vấn",
    };

    const companyVariables =
      companyResult.success && companyResult.data
        ? companyResult.data
        : defaultVariables;

    const variables: Record<string, string> = {
      candidateName: candidate.full_name,
      candidateTitle: candidateTitle,
      position: candidate.application?.position || "Ứng viên",
      // Use dynamic company data from company_contacts table
      ...companyVariables,
    };

    let processedContent = content;
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      // Use replace with global flag and escape special regex characters
      processedContent = processedContent.replace(
        new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
        value,
      );
    });

    return processedContent;
  };

  // 🎯 Send bulk emails using UnifiedEmailService for consistent formatting
  const handleSendBulkEmails = async () => {
    if (!selectedTemplate || !subject.trim() || !emailContent.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn template và nhập đầy đủ thông tin",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    setSendProgress(0);
    setSendResults([]);
    setShowResults(false);

    console.log(
      "🎯 BulkEmailDialog: Using UnifiedEmailService for consistent formatting",
    );

    try {
      // 🎯 Use UnifiedEmailService.sendBulkEmails for consistent formatting
      // Signature: (candidates, templateCode, customContent?, customSubject?)
      const bulkResult = await UnifiedEmailService.sendBulkEmails(
        candidates,
        selectedTemplate,
        emailContent, // Pass email body as customContent
        subject, // Pass subject as customSubject
        selectedSenderEmail,
      );

      if (bulkResult.success) {
        // Convert results to SendResult format
        const results: SendResult[] = bulkResult.results.map((result) => ({
          candidate: {
            email: result.candidate.email,
            full_name: result.candidate.full_name,
            application: candidates.find(
              (c) => c.email === result.candidate.email,
            )?.application,
          } as CandidateWithApplication,
          success: result.success,
          message: result.message,
        }));

        setSendResults(results);
        setShowResults(true);

        const { successful, failed } = bulkResult.summary;

        toast({
          title: "Hoàn thành gửi email hàng loạt",
          description: `✅ Thành công: ${successful} | ❌ Thất bại: ${failed}`,
        });

        // Update progress to 100%
        setSendProgress(100);
        onComplete();
      } else {
        throw new Error("Bulk email sending failed");
      }
    } catch (error) {
      console.error("❌ BulkEmailDialog error:", error);
      toast({
        title: "Lỗi gửi email hàng loạt",
        description:
          error instanceof Error
            ? error.message
            : "Không thể gửi email hàng loạt",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const successCount = sendResults.filter((r) => r.success).length;
  const failCount = sendResults.filter((r) => !r.success).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>📧 Gửi Email Hàng Loạt</span>
          </DialogTitle>
          <DialogDescription>
            Gửi email sử dụng template cho {candidates.length} ứng viên đã chọn
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Candidate List Summary */}
          <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-md">
            <Users className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium">
              {candidates.length} ứng viên được chọn
            </span>
            <Badge variant="outline">
              {candidates
                .map((c) => c.full_name)
                .join(", ")
                .slice(0, 50)}
              {candidates.length > 3 ? "..." : ""}
            </Badge>
          </div>

          {/* Sender Selection */}
          {smtpAccounts.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="senderEmail">Gửi từ (Người gửi) *</Label>
              <Select
                value={selectedSenderEmail}
                onValueChange={setSelectedSenderEmail}
              >
                <SelectTrigger id="senderEmail">
                  <SelectValue placeholder="Chọn email người gửi" />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-md z-[60]">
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

          {/* Template Selection */}
          <div className="space-y-2">
            <Label htmlFor="template">Template Email *</Label>
            <Select
              value={selectedTemplate}
              onValueChange={handleTemplateSelect}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn template email" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template) => (
                  <SelectItem
                    key={template.template_code}
                    value={template.template_code}
                  >
                    {template.template_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Tiêu đề email *</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Nhập tiêu đề email"
            />
          </div>

          {/* Email Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Nội dung email *</Label>
            <Textarea
              id="content"
              value={emailContent}
              onChange={(e) => setEmailContent(e.target.value)}
              placeholder="Nội dung email sẽ được tự động thay thế variables cho từng ứng viên"
              className="min-h-[120px]"
            />
            <div className="text-xs text-muted-foreground">
              Variables có sẵn: {"{candidateName}"}, {"{position}"},{" "}
              {"{companyName}"}, {"{contactPerson}"}
            </div>
          </div>

          {/* Progress */}
          {isSending && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Đang gửi email...</span>
                <span className="text-sm">{Math.round(sendProgress)}%</span>
              </div>
              <Progress value={sendProgress} />
            </div>
          )}

          {/* Results */}
          {showResults && (
            <div className="space-y-2">
              <Separator />
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Kết quả gửi email</h4>
                <div className="flex space-x-2">
                  <Badge
                    variant="default"
                    className="bg-green-100 text-green-800"
                  >
                    ✅ {successCount}
                  </Badge>
                  <Badge variant="destructive">❌ {failCount}</Badge>
                </div>
              </div>

              <ScrollArea className="h-32 w-full border rounded-md p-2">
                {sendResults.map((result, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-1 text-sm"
                  >
                    <span>{result.candidate.full_name}</span>
                    <div className="flex items-center space-x-1">
                      {result.success ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span
                        className={
                          result.success ? "text-green-600" : "text-red-600"
                        }
                      >
                        {result.message}
                      </span>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {showResults ? "Đóng" : "Hủy"}
          </Button>

          {!showResults && (
            <Button
              onClick={handleSendBulkEmails}
              disabled={
                !selectedTemplate ||
                !subject.trim() ||
                !emailContent.trim() ||
                isSending
              }
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang gửi...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  📧 Gửi {candidates.length} Email
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
