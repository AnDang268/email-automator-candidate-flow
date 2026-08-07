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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { Mail, Loader2, Send } from "lucide-react";
import {
  EnhancedEmailTemplateService,
  EmailTemplate,
} from "@/services/enhancedEmailTemplateService";
import { UnifiedEmailService } from "@/services/unifiedEmailService";
import { companyInfoService } from "@/services/companyInfoService";
import { EmailConfigService } from "@/services/emailConfigService";
import { supabase } from "@/integrations/supabase/client";

interface EmailSendDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function EmailSendDialog({
  candidate,
  open,
  onOpenChange,
  onUpdate,
}: EmailSendDialogProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [customMessage, setCustomMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [smtpAccounts, setSmtpAccounts] = useState<any[]>([]);
  const [selectedSenderEmail, setSelectedSenderEmail] = useState<string>("");

  const { toast } = useToast();
  const emailTemplateService = new EnhancedEmailTemplateService();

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

  // Load email templates when dialog opens
  useEffect(() => {
    if (open) {
      loadEmailTemplates();
      loadSMTPAccounts();
    }
  }, [open]);

  // Reset form when candidate changes
  useEffect(() => {
    if (candidate) {
      setSelectedTemplateId("");
      setCustomMessage("");
    }
  }, [candidate]);

  const loadEmailTemplates = async () => {
    try {
      setLoadingTemplates(true);
      console.log("🔍 Loading email templates...");

      const result = await emailTemplateService.getAllTemplates();
      console.log("📧 Template service result:", result);

      if (result.success && result.data) {
        console.log("📧 Raw templates count:", result.data.length);
        console.log("📧 Raw templates:", result.data);
        console.log("📧 First template structure:", result.data[0]);
        console.log(
          "📧 isActive values:",
          result.data.map((t) => ({
            code: t.code,
            isActive: t.isActive,
            type: typeof t.isActive,
          })),
        );

        // Service already returns only active candidate templates, no need for additional filtering
        console.log(
          "📧 Service returned candidate templates:",
          result.data.length,
        );
        console.log(
          "📧 Template codes:",
          result.data.map((t) => t.code),
        );

        const candidateTemplates = result.data; // Service already filters for us
        console.log(
          "✅ Ready to use candidate templates:",
          candidateTemplates.length,
        );

        if (candidateTemplates.length === 0) {
          console.warn("⚠️ No active recruitment templates found in database!");
          toast({
            title: "Không tìm thấy email templates",
            description:
              "Vui lòng thêm email templates vào database trước khi gửi email. Xem docs/EMAIL_SYSTEM.md để biết thêm chi tiết.",
            variant: "destructive",
          });
          setEmailTemplates([]);
        } else {
          setEmailTemplates(candidateTemplates);
        }
      } else {
        console.error("❌ Failed to load email templates:", result.error);
        console.error("❌ Full result object:", result);
        console.error(
          "❌ Service call details - success:",
          result.success,
          "data:",
          result.data,
        );
        toast({
          title: "Lỗi tải templates",
          description: `Không thể tải danh sách template email: ${result.error || "Unknown error"}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error loading email templates:", error);
      console.error(
        "❌ Error stack:",
        error instanceof Error ? error.stack : "No stack",
      );
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể kết nối đến hệ thống email",
        variant: "destructive",
      });
    } finally {
      setLoadingTemplates(false);
    }
  };

  const getStatusBasedTemplate = () => {
    if (!candidate?.application?.status) return null;

    const statusTemplateMap: Record<string, string> = {
      PENDING: "TEMPLATE_APPLICATION_RECEIVED", // Application received acknowledgment
      INTERVIEW: "TEMPLATE_INTERVIEW_INVITATION",
      ACCEPT: "TEMPLATE_JOB_OFFER",
      REJECT: "TEMPLATE_POLITE_REJECTION",
    };

    const templateCode = statusTemplateMap[candidate.application.status];
    return emailTemplates.find((template) => template.code === templateCode);
  };

  // 🛡️ Helper helper to safely render any value to string
  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    if (typeof value === "object") {
      if (Object.keys(value).length === 0) return ""; // Recursion safety for empty objects
      try {
        return JSON.stringify(value);
      } catch (e) {
        return "[Complex Data]";
      }
    }
    return String(value);
  };

  const suggestedTemplate = getStatusBasedTemplate();
  const activeTemplate = emailTemplates.find(
    (t) => t.id === selectedTemplateId,
  );

  // 🎯 Send email using UnifiedEmailService for consistent formatting
  const handleSendEmail = async () => {
    if (!candidate || !selectedTemplateId) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn template email",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);

      const selectedTemplate = activeTemplate;
      if (!selectedTemplate) {
        throw new Error("Template không tồn tại");
      }

      console.log(
        "🎯 EmailSendDialog: Using UnifiedEmailService for consistent formatting",
      );

      // Prepare variables with proper gender handling
      const candidateTitle =
        candidate.gender === "nam"
          ? "Anh"
          : candidate.gender === "nữ"
            ? "Chị"
            : "Anh/Chị";

      // 🎯 Lấy thông tin công ty và HR từ database động - REQUIRED
      const companyVariablesResult =
        await companyInfoService.getEmailVariables();
      if (!companyVariablesResult.success) {
        toast({
          title: "Lỗi cấu hình",
          description:
            "Không thể lấy thông tin công ty từ database. Vui lòng kiểm tra cấu hình.",
          variant: "destructive",
        });
        return;
      }
      const baseCompanyVariables = companyVariablesResult.data!;

      // 📋 Variables theo HR_Email_Templates_KTT.md (OFFICIAL) + Dynamic company info
      const variables: Record<string, string> = {
        candidateName: candidate.full_name,
        candidateTitle,
        position: candidate.application?.position || "N/A",

        // Interview details (cho TEMPLATE_INTERVIEW_INVITATION)
        interviewDate: candidate.application?.interview_date
          ? new Date(candidate.application.interview_date).toLocaleDateString(
              "vi-VN",
            )
          : "",
        interviewLocation:
          candidate.application?.interview_location ||
          baseCompanyVariables.interviewLocation,
        interviewer:
          candidate.application?.interviewer ||
          baseCompanyVariables.hrManagerTitle,

        // Work details (cho TEMPLATE_JOB_OFFER & TEMPLATE_WELCOME)
        startDate: candidate.application?.start_date
          ? new Date(candidate.application.start_date).toLocaleDateString(
              "vi-VN",
            )
          : "",
        department: candidate.application?.department || "N/A",
        manager:
          candidate.application?.hr_handler ||
          baseCompanyVariables.hrManagerTitle,

        // Dynamic company & contact info từ database
        ...baseCompanyVariables,

        // Additional fields
        salaryOffer:
          candidate.application?.salary_offer?.toString() || "Thỏa thuận",
      };

      // Override signature variables if custom sender is selected
      const selectedAccount = smtpAccounts.find(acc => (acc.smtp_from_email || acc.smtp_username) === selectedSenderEmail);
      if (selectedAccount) {
        variables.hrManagerName = selectedAccount.smtp_from_name || variables.hrManagerName;
        variables.contactPerson = selectedAccount.smtp_from_name || variables.contactPerson;
        variables.companyEmail = selectedAccount.smtp_from_email || selectedAccount.smtp_username || variables.companyEmail;
        variables.supportEmail = selectedAccount.smtp_from_email || selectedAccount.smtp_username || variables.supportEmail;
      }

      console.log(
        "📧 Using dynamic company variables:",
        Object.keys(baseCompanyVariables),
      );

      // 🎯 Use UnifiedEmailService for consistent formatting
      const result = await UnifiedEmailService.sendUnifiedEmail({
        to: candidate.email,
        candidateName: candidate.full_name,
        templateCode: selectedTemplate.code,
        variables,
        customContent: customMessage.trim() ? customMessage : undefined,
        senderEmail: selectedSenderEmail,
      });

      if (result.success) {
        // Update candidate notes with email sent information
        const currentNotes = candidate.application?.notes || "";
        const emailSentNote = `[${new Date().toLocaleString("vi-VN")}] Đã gửi email template: ${selectedTemplate.name}`;
        const updatedNotes = currentNotes
          ? `${currentNotes}\n${emailSentNote}`
          : emailSentNote;

        if (candidate.application?.id) {
          await supabase
            .from("applications")
            .update({
              notes: updatedNotes,
              updated_at: new Date().toISOString(),
            })
            .eq("id", candidate.application.id);
        }

        toast({
          title: "Email đã được gửi",
          description: `Đã gửi email cho ${candidate.full_name} thành công`,
        });

        onUpdate();
        onOpenChange(false);
      } else {
        throw new Error(result.message || "Gửi email thất bại");
      }
    } catch (error) {
      console.error("❌ EmailSendDialog error:", error);
      toast({
        title: "Lỗi gửi email",
        description:
          error instanceof Error
            ? error.message
            : "Không thể gửi email. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-w-[95vw]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Gửi email cho ứng viên</span>
            <Badge variant="outline">{candidate.full_name}</Badge>
          </DialogTitle>
          <DialogDescription>
            Chọn template email phù hợp với trạng thái hiện tại của ứng viên.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Thông tin ứng viên</Label>
            <div className="p-3 bg-muted rounded-md">
              <div className="text-sm">
                <div>
                  <strong>Họ tên:</strong> {candidate.full_name}
                </div>
                <div>
                  <strong>Email:</strong> {candidate.email}
                </div>
                <div>
                  <strong>Vị trí:</strong>{" "}
                  {candidate.application?.position || "N/A"}
                </div>
                <div>
                  <strong>Trạng thái:</strong>
                  <Badge className="ml-2">
                    {candidate.application?.status === "PENDING"
                      ? "Chờ xử lý"
                      : candidate.application?.status === "INTERVIEW"
                        ? "Phỏng vấn"
                        : candidate.application?.status === "ACCEPT"
                          ? "Chấp nhận"
                          : candidate.application?.status === "REJECT"
                            ? "Từ chối"
                            : "N/A"}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Sender Selection */}
          {smtpAccounts.length > 0 && (
            <div className="grid gap-2">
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

          {suggestedTemplate && (
            <div className="grid gap-2">
              <Label>Template được đề xuất</Label>
              <div className="p-3 border border-blue-200 bg-blue-50 rounded-md">
                <div className="text-sm">
                  <Badge variant="secondary" className="mb-2">
                    Đề xuất
                  </Badge>
                  <div>
                    <strong>{safeRender(suggestedTemplate.name)}</strong>
                  </div>
                  <div className="text-muted-foreground">
                    {safeRender(suggestedTemplate.subject)}
                  </div>
                </div>
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={() => setSelectedTemplateId(suggestedTemplate.id)}
                >
                  Chọn template này
                </Button>
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="template">Chọn template email *</Label>
            <Select
              value={selectedTemplateId}
              onValueChange={setSelectedTemplateId}
              disabled={loadingTemplates}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    loadingTemplates ? "Đang tải..." : "Chọn template email"
                  }
                >
                  {activeTemplate
                    ? safeRender(activeTemplate.name)
                    : loadingTemplates
                      ? "Đang tải..."
                      : "Chọn template email"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-md z-50">
                {emailTemplates.map((template) => (
                  <SelectItem
                    key={template.id}
                    value={template.id}
                    textValue={safeRender(template.name)}
                  >
                    <div>
                      <div className="font-medium">
                        {safeRender(template.name)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {safeRender(template.subject)}
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Email Preview Section */}
          {selectedTemplateId && activeTemplate && (
            <div className="grid gap-2 border rounded-md p-4 bg-slate-50 mt-1">
              <Label className="text-sm font-semibold text-slate-700">
                Xem trước nội dung (Preview):
              </Label>
              <div className="text-sm bg-white p-3 rounded border shadow-sm">
                <div className="border-b pb-2 mb-2">
                  <span className="font-semibold text-slate-600 mr-2">
                    Tiêu đề:
                  </span>
                  <span className="text-slate-900">
                    {safeRender(activeTemplate.subject)}
                  </span>
                </div>
                <div className="text-sm text-slate-800 whitespace-pre-wrap h-auto max-h-[300px] overflow-y-auto font-mono text-xs">
                  {safeRender(
                    activeTemplate.textContent || activeTemplate.htmlContent,
                  )}
                </div>
              </div>
              <p className="text-[10px] text-slate-400 italic text-right">
                {
                  "* Các biến trong ngoặc {{}} sẽ được tự động thay thế bằng thông tin thật khi gửi."
                }
              </p>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="custom-message">Ghi chú thêm (tùy chọn)</Label>
            <Textarea
              id="custom-message"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Thêm ghi chú hoặc tùy chỉnh nội dung email..."
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={handleSendEmail}
            disabled={!selectedTemplateId || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang gửi...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Gửi Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
