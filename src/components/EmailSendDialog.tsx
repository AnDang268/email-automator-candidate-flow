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
import { EnhancedEmailTemplateService, EmailTemplate } from "@/services/enhancedEmailTemplateService";
import { RealEmailService } from "@/services/realEmailService";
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

  const { toast } = useToast();
  const emailTemplateService = new EnhancedEmailTemplateService();

  // Load email templates when dialog opens
  useEffect(() => {
    if (open) {
      loadEmailTemplates();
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
        console.log("📧 isActive values:", result.data.map(t => ({ code: t.code, isActive: t.isActive, type: typeof t.isActive })));

        // Filter templates to only show active templates (remove category filter since it doesn't exist in database)
        const activeTemplates = result.data.filter(
          template => template.isActive === true
        );
        console.log("📧 Filtered active recruitment templates count:", activeTemplates.length);
        console.log("📧 Filtered active recruitment templates:", activeTemplates);

        if (activeTemplates.length === 0) {
          console.warn("⚠️ No active recruitment templates found!");
          console.log("🔧 Using fallback hardcoded templates for testing...");

          // Fallback templates for immediate testing
          const fallbackTemplates = [
            {
              id: 'fallback-interview',
              name: 'Thư mời phỏng vấn (Fallback)',
              code: 'TEMPLATE_INTERVIEW_INVITATION',
              subject: 'Thư mời phỏng vấn - {{candidateName}} | {{position}}',
              textContent: 'Xin chào {{candidateName}},\n\nChúng tôi mời bạn tham gia phỏng vấn cho vị trí {{position}}.\n\nTrân trọng,\nPhòng Nhân sự',
              htmlContent: '<p>Xin chào {{candidateName}},</p><p>Chúng tôi mời bạn tham gia phỏng vấn cho vị trí {{position}}.</p><p>Trân trọng,<br>Phòng Nhân sự</p>',
              variables: [],
              category: 'recruitment',
              isActive: true
            },
            {
              id: 'fallback-accept',
              name: 'Thư mời nhận việc (Fallback)',
              code: 'TEMPLATE_JOB_OFFER',
              subject: 'CHÚC MỪNG {{candidateTitle}} {{candidateName}} - Kiên Thành Tín',
              textContent: 'THƯ MỜI NHẬN VIỆC\n════════════════════════════════════════════════════════════════════════════════\nCÔNG TY TNHH KIÊN THÀNH TÍN\n\nCHÚC MỪNG {{candidateTitle}} {{candidateName}}\n\nKính gửi: {{candidateTitle}} {{candidateName}},\n\nBộ phận Hành chính – Nhân sự thay mặt CÔNG TY TNHH KIÊN THÀNH TÍN trân trọng gửi lời "Chúc mừng" đến {{candidateTitle}} vì đã được Ban Phỏng vấn đánh giá cao về kỹ năng, thái độ và sự phù hợp với tiêu chí tuyển dụng cho vị trí:\n\n>>> {{position}} <<<',
              htmlContent: '<p>Chúc mừng {{candidateName}},</p><p>Bạn đã được chấp nhận cho vị trí {{position}}.</p><p>Trân trọng,<br>Phòng Nhân sự</p>',
              variables: [],
              category: 'recruitment',
              isActive: true
            },
            {
              id: 'fallback-reject',
              name: 'Thư từ chối (Fallback)',
              code: 'TEMPLATE_POLITE_REJECTION',
              subject: 'Kết quả ứng tuyển - {{candidateName}} | {{position}}',
              textContent: 'Xin chào {{candidateName}},\n\nCảm ơn bạn đã ứng tuyển vị trí {{position}}. Rất tiếc lần này chúng tôi không thể chọn bạn.\n\nTrân trọng,\nPhòng Nhân sự',
              htmlContent: '<p>Xin chào {{candidateName}},</p><p>Cảm ơn bạn đã ứng tuyển vị trí {{position}}. Rất tiếc lần này chúng tôi không thể chọn bạn.</p><p>Trân trọng,<br>Phòng Nhân sự</p>',
              variables: [],
              category: 'recruitment',
              isActive: true
            }
          ];

          console.log("📧 Using fallback templates:", fallbackTemplates);
          setEmailTemplates(fallbackTemplates as any[]);
        } else {
          setEmailTemplates(activeTemplates);
        }
      } else {
        console.error('❌ Failed to load email templates:', result.error);
        console.error('❌ Full result object:', result);
        console.error('❌ Service call details - success:', result.success, 'data:', result.data);
        toast({
          title: "Lỗi tải templates",
          description: `Không thể tải danh sách template email: ${result.error || 'Unknown error'}`,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('❌ Error loading email templates:', error);
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể kết nối đến hệ thống email",
        variant: "destructive"
      });
    } finally {
      setLoadingTemplates(false);
    }
  };

  const getStatusBasedTemplate = () => {
    if (!candidate?.application?.status) return null;

    const statusTemplateMap: Record<string, string> = {
      'PENDING': 'TEMPLATE_APPLICATION_RECEIVED', // Application received acknowledgment
      'INTERVIEW': 'TEMPLATE_INTERVIEW_INVITATION',
      'ACCEPT': 'TEMPLATE_JOB_OFFER',
      'REJECT': 'TEMPLATE_POLITE_REJECTION'
    };

    const templateCode = statusTemplateMap[candidate.application.status];
    return emailTemplates.find(template => template.code === templateCode);
  };

  const suggestedTemplate = getStatusBasedTemplate();

  const handleSendEmail = async () => {
    if (!candidate || !selectedTemplateId) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn template email",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsLoading(true);

      const selectedTemplate = emailTemplates.find(t => t.id === selectedTemplateId);
      if (!selectedTemplate) {
        throw new Error("Template không tồn tại");
      }

      // Prepare email variables
      const variables: Record<string, string> = {
        candidateName: candidate.full_name,
        candidateTitle: "Anh/Chị",
        position: candidate.application?.position || "N/A",
        companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
        interviewDate: candidate.application?.interview_date ?
          new Date(candidate.application.interview_date).toLocaleDateString('vi-VN') :
          new Date().toLocaleDateString('vi-VN'),
        interviewTime: candidate.application?.interview_time || "14:00",
        interviewLocation: candidate.application?.interview_location || "66 An Dương Vương, P. An Lạc, TP. HCM",
        interviewer: candidate.application?.interviewer || "Bộ phận Nhân sự",
        contactPerson: "Hr Team",
        contactPhone: "0919 534 349",
        hrManagerName: "HR Manager",
        hrManagerTitle: "Trưởng phòng Nhân sự",
        companyEmail: "nhansu@kienthanhtin.com",
        companyPhone: "0919 534 349",
        companyWebsite: "www.kienthanhtin.com",
        startDate: candidate.application?.start_date ?
          new Date(candidate.application.start_date).toLocaleDateString('vi-VN') :
          new Date().toLocaleDateString('vi-VN'),
        startTime: "08:00",
        workLocation: "Văn phòng Kiên Thành Tín, 66 An Dương Vương, P. An Lạc, TP. HCM",
        salary: candidate.application?.salary || "Thỏa thuận",
        fullName: candidate.full_name,
        department: candidate.application?.department || "N/A",
        manager: candidate.application?.manager || "N/A"
      };

      // Use the enhanced email template service to process the template properly
      let subject = '';
      let emailContent = '';

      if (selectedTemplate.id.startsWith('fallback-')) {
        // For fallback templates, use manual processing
        subject = selectedTemplate.subject || '';
        emailContent = selectedTemplate.textContent || selectedTemplate.htmlContent || '';

        // Replace variables in subject and content with proper regex escaping
        Object.entries(variables).forEach(([key, value]) => {
          const placeholder = `{{${key}}}`;
          const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(escapedPlaceholder, 'g');
          subject = subject.replace(regex, value || '');
          emailContent = emailContent.replace(regex, value || '');
        });
      } else {
        // For database templates, use the proper service method
        const processResult = await emailTemplateService.processTemplate(
          selectedTemplate.id,
          variables
        );

        if (!processResult.success || !processResult.data) {
          throw new Error(`Template processing failed: ${processResult.error}`);
        }

        subject = processResult.data.subject;
        emailContent = processResult.data.textBody; // Use textBody for plain text email
      }

      // Ensure we have complete email content
      if (!emailContent || emailContent.trim().length === 0) {
        throw new Error("Template content is empty or invalid");
      }

      console.log("📧 Final email content preview:", {
        subjectLength: subject.length,
        contentLength: emailContent.length,
        contentPreview: emailContent.substring(0, 200) + (emailContent.length > 200 ? '...' : '')
      });

      console.log("📧 Sending email via production API with database template:", {
        to: candidate.email,
        template: selectedTemplate.code,
        variables: Object.keys(variables).length
      });

      // Send email via production API with database template
      const response = await fetch('/api/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: candidate.email,
          template: selectedTemplate.code,
          templateData: variables
        })
      });

      const sendResult = await response.json();

      if (!response.ok) {
        throw new Error(sendResult.message || 'API request failed');
      }

      if (sendResult.success) {
        // Update candidate notes with email sent information
        const currentNotes = candidate.application?.notes || "";
        const emailSentNote = `[${new Date().toLocaleString('vi-VN')}] Đã gửi email template: ${selectedTemplate.name}`;
        const updatedNotes = currentNotes ?
          `${currentNotes}\n${emailSentNote}` :
          emailSentNote;

        if (candidate.application?.id) {
          await supabase
            .from('applications')
            .update({
              notes: updatedNotes,
              updated_at: new Date().toISOString()
            })
            .eq('id', candidate.application.id);
        }

        toast({
          title: "Email đã được gửi",
          description: `Đã gửi email cho ${candidate.full_name} thành công`,
        });

        onUpdate();
        onOpenChange(false);
      } else {
        throw new Error(sendResult.error || "Gửi email thất bại");
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        title: "Lỗi gửi email",
        description: error instanceof Error ? error.message : "Không thể gửi email. Vui lòng thử lại.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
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
                <div><strong>Họ tên:</strong> {candidate.full_name}</div>
                <div><strong>Email:</strong> {candidate.email}</div>
                <div><strong>Vị trí:</strong> {candidate.application?.position || "N/A"}</div>
                <div><strong>Trạng thái:</strong>
                  <Badge className="ml-2">
                    {candidate.application?.status === 'PENDING' ? 'Chờ xử lý' :
                     candidate.application?.status === 'INTERVIEW' ? 'Phỏng vấn' :
                     candidate.application?.status === 'ACCEPT' ? 'Chấp nhận' :
                     candidate.application?.status === 'REJECT' ? 'Từ chối' : 'N/A'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {suggestedTemplate && (
            <div className="grid gap-2">
              <Label>Template được đề xuất</Label>
              <div className="p-3 border border-blue-200 bg-blue-50 rounded-md">
                <div className="text-sm">
                  <Badge variant="secondary" className="mb-2">Đề xuất</Badge>
                  <div><strong>{suggestedTemplate.name}</strong></div>
                  <div className="text-muted-foreground">{suggestedTemplate.subject}</div>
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
                <SelectValue placeholder={loadingTemplates ? "Đang tải..." : "Chọn template email"} />
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-md z-50">
                {emailTemplates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    <div>
                      <div className="font-medium">{template.name}</div>
                      <div className="text-xs text-muted-foreground">{template.subject}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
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