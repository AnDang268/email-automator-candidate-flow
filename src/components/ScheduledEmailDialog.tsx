/**
 * Scheduled Email Dialog
 *
 * Dialog to schedule or edit scheduled emails for candidates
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { Calendar, Loader2, Clock } from "lucide-react";
import {
  EnhancedEmailTemplateService,
  EmailTemplate,
} from "@/services/enhancedEmailTemplateService";
import {
  ScheduledEmailService,
  ScheduledEmail,
} from "@/services/scheduledEmailService";
import { companyInfoService } from "@/services/companyInfoService";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ScheduledEmailDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
  existingSchedule?: ScheduledEmail | null; // For editing
}

export function ScheduledEmailDialog({
  candidate,
  open,
  onOpenChange,
  onUpdate,
  existingSchedule,
}: ScheduledEmailDialogProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [priority, setPriority] = useState<number>(5);
  const [isLoading, setIsLoading] = useState(false);
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  const { toast } = useToast();
  const emailTemplateService = new EnhancedEmailTemplateService();

  const isEditMode = !!existingSchedule;

  // Load email templates
  useEffect(() => {
    if (open) {
      loadEmailTemplates();
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (existingSchedule && open) {
      // Find template by code
      const template = emailTemplates.find(
        (t) => t.code === existingSchedule.template_code,
      );
      if (template) {
        setSelectedTemplateId(template.id);
      }

      // Parse scheduled time
      const scheduledDateTime = new Date(existingSchedule.scheduled_send_time);
      const dateStr = scheduledDateTime.toISOString().split("T")[0];
      const timeStr = scheduledDateTime.toTimeString().slice(0, 5);

      setScheduledDate(dateStr);
      setScheduledTime(timeStr);
      setPriority(existingSchedule.priority || 5);
    }
  }, [existingSchedule, open, emailTemplates]);

  // Reset form when candidate changes
  useEffect(() => {
    if (!existingSchedule && candidate) {
      setSelectedTemplateId("");
      setScheduledDate("");
      setScheduledTime("");
      setPriority(5);
    }
  }, [candidate, existingSchedule]);

  const loadEmailTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const result = await emailTemplateService.getAllTemplates();

      if (result.success && result.data) {
        setEmailTemplates(result.data);
      } else {
        toast({
          title: "Lỗi tải templates",
          description: result.error || "Không thể tải danh sách template email",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error loading email templates:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể kết nối đến hệ thống email",
        variant: "destructive",
      });
    } finally {
      setLoadingTemplates(false);
    }
  };

  const handleScheduleEmail = async () => {
    if (!candidate || !selectedTemplateId || !scheduledDate || !scheduledTime) {
      toast({
        title: "Lỗi",
        description: "Vui lòng điền đầy đủ thông tin",
        variant: "destructive",
      });
      return;
    }

    // Validate scheduled time is in the future
    const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
    if (scheduledDateTime <= new Date()) {
      toast({
        title: "Lỗi",
        description: "Thời gian gửi phải là thời điểm trong tương lai",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);

      const selectedTemplate = emailTemplates.find(
        (t) => t.id === selectedTemplateId,
      );
      if (!selectedTemplate) {
        throw new Error("Template không tồn tại");
      }

      // Prepare variables
      const candidateTitle =
        candidate.gender === "nam"
          ? "Anh"
          : candidate.gender === "nữ"
            ? "Chị"
            : "Anh/Chị";

      // Get company variables
      const companyVariablesResult =
        await companyInfoService.getEmailVariables();
      if (!companyVariablesResult.success) {
        toast({
          title: "Lỗi cấu hình",
          description: "Không thể lấy thông tin công ty từ database",
          variant: "destructive",
        });
        return;
      }
      const baseCompanyVariables = companyVariablesResult.data!;

      const variables: Record<string, string> = {
        candidateName: candidate.full_name,
        candidateTitle,
        position: candidate.application?.position || "N/A",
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
        startDate: candidate.application?.start_date
          ? new Date(candidate.application.start_date).toLocaleDateString(
              "vi-VN",
            )
          : "",
        department: candidate.application?.department || "N/A",
        manager:
          candidate.application?.manager || baseCompanyVariables.hrManagerTitle,
        ...baseCompanyVariables,
        salaryOffer:
          candidate.application?.salary_offer?.toString() || "Thỏa thuận",
      };

      let result;
      if (isEditMode && existingSchedule) {
        // Update existing scheduled email
        result = await ScheduledEmailService.updateScheduledEmail(
          existingSchedule.id,
          {
            template_code: selectedTemplate.code,
            scheduled_send_time: scheduledDateTime,
            priority,
            template_variables: variables,
          },
        );
      } else {
        // Create new scheduled email
        result = await ScheduledEmailService.scheduleEmail({
          recipient_email: candidate.email,
          recipient_name: candidate.full_name,
          template_code: selectedTemplate.code,
          template_variables: variables,
          scheduled_send_time: scheduledDateTime,
          priority,
          candidate_id: candidate.id,
          related_entity_type: "candidate",
          related_entity_id: candidate.id,
        });
      }

      if (result.success) {
        toast({
          title: isEditMode
            ? "Đã cập nhật lịch gửi email"
            : "Đã đặt lịch gửi email",
          description: `Email sẽ được gửi cho ${candidate.full_name} vào ${scheduledDateTime.toLocaleString("vi-VN")}`,
        });

        onUpdate();
        onOpenChange(false);
      } else {
        throw new Error(result.error || "Đặt lịch gửi email thất bại");
      }
    } catch (error) {
      console.error("❌ Error scheduling email:", error);
      toast({
        title: "Lỗi đặt lịch email",
        description:
          error instanceof Error
            ? error.message
            : "Không thể đặt lịch email. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!candidate) return null;

  const minDateTime = new Date();
  minDateTime.setHours(minDateTime.getHours() + 1); // Minimum 1 hour from now
  const minDate = minDateTime.toISOString().split("T")[0];
  const minTime = minDateTime.toTimeString().slice(0, 5);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-w-[95vw]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>
              {isEditMode ? "Chỉnh sửa lịch gửi email" : "Đặt lịch gửi email"}
            </span>
            <Badge variant="outline">{candidate.full_name}</Badge>
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Cập nhật thông tin lịch gửi email đã đặt"
              : "Đặt lịch gửi email tự động cho ứng viên vào thời gian trong tương lai"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Candidate Info */}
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

          {/* Template Selection */}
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
                />
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-md z-50">
                {emailTemplates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    <div>
                      <div className="font-medium">{template.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {template.subject}
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date & Time Selection */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="scheduled-date">Ngày gửi *</Label>
              <Input
                id="scheduled-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={minDate}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="scheduled-time">Giờ gửi *</Label>
              <Input
                id="scheduled-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>
          </div>

          {/* Priority */}
          <div className="grid gap-2">
            <Label htmlFor="priority">Độ ưu tiên</Label>
            <Select
              value={priority.toString()}
              onValueChange={(value) => setPriority(parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-md z-50">
                <SelectItem value="1">1 - Cao nhất</SelectItem>
                <SelectItem value="3">3 - Cao</SelectItem>
                <SelectItem value="5">5 - Trung bình</SelectItem>
                <SelectItem value="7">7 - Thấp</SelectItem>
                <SelectItem value="10">10 - Thấp nhất</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Preview Info */}
          {scheduledDate && scheduledTime && (
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertDescription>
                Email sẽ được gửi vào:{" "}
                <strong>
                  {new Date(`${scheduledDate}T${scheduledTime}`).toLocaleString(
                    "vi-VN",
                  )}
                </strong>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={handleScheduleEmail}
            disabled={
              !selectedTemplateId ||
              !scheduledDate ||
              !scheduledTime ||
              isLoading
            }
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isEditMode ? "Đang cập nhật..." : "Đang đặt lịch..."}
              </>
            ) : (
              <>
                <Calendar className="mr-2 h-4 w-4" />
                {isEditMode ? "Cập nhật lịch" : "Đặt lịch gửi"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
