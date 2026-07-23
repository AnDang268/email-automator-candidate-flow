/**
 * 📅 Interview Scheduling Dialog
 *
 * Dialog for scheduling next interview round when evaluation is accepted
 * Auto-suggests interviewer based on round and department
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Video,
  User,
  Loader2,
  Mail,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { vi } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { EvaluationStage } from "@/types/evaluation";
import { InterviewSchedulingService } from "@/services/interviewSchedulingService";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface ExistingInterviewSchedule {
  id: string;
  interview_round: string;
  scheduled_date: string;
  scheduled_time: string;
  interviewer_name: string;
  status: string;
}

interface InterviewerOption {
  id: string;
  interviewer_code: string;
  full_name: string;
  position_title: string;
  email: string;
  phone?: string;
  department_name?: string;
  pendingInterviews?: number;
}

interface InterviewSchedulingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  candidateName: string;
  position: string;
  currentStage: string; // Support dynamic stages from routing templates
  nextStage: string; // Support dynamic stages from routing templates
  departmentId?: string;
  routingTemplateId?: string; // Optional routing template ID for accurate interviewer selection
  onScheduled?: () => void;
  // Pre-fill from evaluation
  defaultDate?: Date;
  defaultInterviewerId?: string;
}

const STAGE_LABELS: Record<EvaluationStage, string> = {
  screening: "Sàng lọc CV",
  interview_r1: "Phỏng vấn vòng 1",
  interview_r2: "Phỏng vấn vòng 2",
  final_decision: "Quyết định cuối cùng",
};

const LOCATION_OPTIONS = [
  { value: "office", label: "Văn phòng Công ty" },
  { value: "google_meet", label: "Google Meet" },
  { value: "zoom", label: "Zoom" },
  { value: "microsoft_teams", label: "Microsoft Teams" },
  { value: "other", label: "Khác" },
];

const DURATION_OPTIONS = [
  { value: "30", label: "30 phút" },
  { value: "45", label: "45 phút" },
  { value: "60", label: "60 phút" },
  { value: "90", label: "90 phút" },
  { value: "120", label: "120 phút" },
];

export function InterviewSchedulingDialog({
  open,
  onOpenChange,
  candidateId,
  candidateName,
  position,
  currentStage,
  nextStage,
  departmentId,
  routingTemplateId,
  onScheduled,
  defaultDate,
  defaultInterviewerId,
}: InterviewSchedulingDialogProps) {
  const [loading, setLoading] = useState(false);
  const [loadingInterviewers, setLoadingInterviewers] = useState(false);

  // Form state - initialize with defaults
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    defaultDate,
  );
  const [selectedTime, setSelectedTime] = useState("14:00");
  const [duration, setDuration] = useState("60");
  const [locationType, setLocationType] = useState<
    "office" | "google_meet" | "zoom" | "microsoft_teams" | "other"
  >("office");
  const [locationDetails, setLocationDetails] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [selectedInterviewer, setSelectedInterviewer] = useState<string>(
    defaultInterviewerId || "",
  );
  const [notes, setNotes] = useState("");

  // Email notification settings
  const [sendInterviewerEmail, setSendInterviewerEmail] = useState(true);
  const [sendCandidateEmail, setSendCandidateEmail] = useState(false); // Default OFF - HR sends manually

  // Interviewers list
  const [interviewers, setInterviewers] = useState<InterviewerOption[]>([]);

  // Existing interviews for this candidate
  const [existingInterviews, setExistingInterviews] = useState<
    ExistingInterviewSchedule[]
  >([]);
  const [loadingExisting, setLoadingExisting] = useState(false);

  // Update form when defaults change (e.g., from evaluation)
  useEffect(() => {
    if (defaultDate) {
      setSelectedDate(defaultDate);
      // Extract time from date if available
      const hours = defaultDate.getHours();
      const minutes = defaultDate.getMinutes();
      if (hours > 0 || minutes > 0) {
        setSelectedTime(
          `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
        );
      }
    }
  }, [defaultDate]);

  useEffect(() => {
    if (defaultInterviewerId) {
      setSelectedInterviewer(defaultInterviewerId);
    }
  }, [defaultInterviewerId]);

  // 🐛 FIX: Reset email checkboxes when dialog opens
  // This ensures checkboxes are always in the correct default state
  useEffect(() => {
    if (open) {
      setSendInterviewerEmail(true); // Always default to sending to interviewer
      setSendCandidateEmail(false); // Default OFF for candidate (HR sends manually)
    }
  }, [open]);

  // Load existing interviews for this candidate
  const loadExistingInterviews = async () => {
    setLoadingExisting(true);
    try {
      console.log(
        "[InterviewSchedulingDialog] Loading existing interviews for candidate:",
        candidateId,
      );

      const { data, error } = await supabase
        .from("interview_schedules")
        .select(
          "id, interview_round, scheduled_date, scheduled_time, interviewer_name, status",
        )
        .eq("candidate_id", candidateId)
        .in("status", ["scheduled", "confirmed", "rescheduled"])
        .order("scheduled_date", { ascending: true });

      if (error) {
        console.error(
          "[InterviewSchedulingDialog] Error loading existing interviews:",
          error,
        );
        toast.error("Không thể tải danh sách lịch phỏng vấn hiện có");
      } else {
        console.log(
          "[InterviewSchedulingDialog] Found existing interviews:",
          data,
        );
        setExistingInterviews(data || []);
      }
    } catch (error) {
      console.error(
        "[InterviewSchedulingDialog] Exception loading existing interviews:",
        error,
      );
    } finally {
      setLoadingExisting(false);
    }
  };

  // Load suggested interviewers when dialog opens
  useEffect(() => {
    if (open) {
      loadSuggestedInterviewers();
      loadExistingInterviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, nextStage, departmentId, routingTemplateId, candidateId]);

  // Cancel an existing interview
  const handleCancelInterview = async (interviewId: string) => {
    if (!confirm("Bạn có chắc muốn hủy lịch phỏng vấn này?")) return;

    try {
      const { error } = await supabase
        .from("interview_schedules")
        .update({
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
          cancellation_reason: "Replaced by new schedule",
        })
        .eq("id", interviewId);

      if (error) throw error;

      toast.success("Đã hủy lịch phỏng vấn");
      loadExistingInterviews(); // Reload list
    } catch (error) {
      console.error("Error canceling interview:", error);
      toast.error("Không thể hủy lịch phỏng vấn");
    }
  };

  const loadSuggestedInterviewers = async () => {
    setLoadingInterviewers(true);
    try {
      console.log("[InterviewSchedulingDialog] Loading interviewers for:", {
        nextStage,
        departmentId,
        routingTemplateId,
      });

      // Call interviewSchedulingService.getSuggestedInterviewers()
      // Now accepts any stage name (phone_interview, interview_r1, etc.)
      // Pass routingTemplateId for accurate interviewer selection from routing template
      const result = await InterviewSchedulingService.getSuggestedInterviewers(
        nextStage, // String stage name from routing templates
        departmentId,
        routingTemplateId || undefined, // Pass routingTemplateId for department-specific rules
      );

      console.log("[InterviewSchedulingDialog] Service result:", {
        success: result.success,
        dataCount: result.data?.length || 0,
        error: result.error,
        sampleData: result.data?.slice(0, 2),
      });

      if (result.success && result.data) {
        setInterviewers(result.data);

        // Auto-select first interviewer (least busy)
        if (result.data.length > 0) {
          setSelectedInterviewer(result.data[0].id);
          console.log(
            "[InterviewSchedulingDialog] Auto-selected:",
            result.data[0].full_name,
          );
        } else {
          console.warn("[InterviewSchedulingDialog] No interviewers returned");
          toast.warning(
            "Không tìm thấy người phỏng vấn phù hợp. Vui lòng kiểm tra cấu hình.",
          );
        }
      } else {
        console.error(
          "[InterviewSchedulingDialog] Service error:",
          result.error,
        );
        toast.error(result.error || "Không thể tải danh sách người phỏng vấn");
      }
    } catch (error) {
      console.error("[InterviewSchedulingDialog] Exception:", error);
      toast.error("Không thể tải danh sách người phỏng vấn");
    } finally {
      setLoadingInterviewers(false);
    }
  };

  const handleSchedule = async () => {
    // Validation
    if (!selectedDate) {
      toast.error("Vui lòng chọn ngày phỏng vấn");
      return;
    }

    if (!selectedTime) {
      toast.error("Vui lòng chọn giờ phỏng vấn");
      return;
    }

    if (!selectedInterviewer) {
      toast.error("Vui lòng chọn người phỏng vấn");
      return;
    }

    if (
      (locationType === "google_meet" ||
        locationType === "zoom" ||
        locationType === "microsoft_teams") &&
      !meetingLink
    ) {
      toast.error("Vui lòng nhập link họp online");
      return;
    }

    if (locationType === "other" && !locationDetails) {
      toast.error("Vui lòng nhập địa điểm cụ thể");
      return;
    }

    setLoading(true);
    try {
      const interviewer = interviewers.find(
        (i) => i.id === selectedInterviewer,
      );
      if (!interviewer) throw new Error("Interviewer not found");

      // Get candidate email and phone and gender
      const { data: candidateData } = await supabase
        .from("candidates")
        .select("email, phone, gender")
        .eq("id", candidateId)
        .single();

      if (!candidateData?.email) {
        throw new Error("Candidate email not found");
      }

      // Call interviewSchedulingService.scheduleInterview()
      console.log(
        "[InterviewSchedulingDialog] Calling scheduleInterview with:",
        {
          candidateId,
          candidateName,
          candidateEmail: candidateData.email,
          position,
          interviewRound: nextStage,
          scheduledDate: selectedDate,
          scheduledTime: selectedTime,
          interviewerId: interviewer.id,
          interviewerName: interviewer.full_name,
        },
      );

      const result = await InterviewSchedulingService.scheduleInterview({
        candidateId,
        candidateName,
        candidateEmail: candidateData.email,
        candidatePhone: candidateData.phone || undefined,
        candidateGender: candidateData.gender || undefined,
        position,
        interviewRound: nextStage, // Now supports any stage from routing templates
        scheduledDate: selectedDate,
        scheduledTime: selectedTime,
        durationMinutes: parseInt(duration),
        locationType,
        location:
          locationType === "office" ? "Văn phòng Công ty" : locationDetails,
        meetingLink: meetingLink || undefined,
        interviewerId: interviewer.id,
        interviewerName: interviewer.full_name,
        interviewerEmail: interviewer.email,
        interviewerPhone: interviewer.phone,
        interviewerRole: interviewer.position_title,
        notes: notes || undefined,
        // Email notification config
        emailConfig: {
          sendToInterviewer: sendInterviewerEmail,
          sendToCandidate: sendCandidateEmail,
        },
      });

      console.log(
        "[InterviewSchedulingDialog] scheduleInterview result:",
        result,
      );

      if (!result.success) {
        const errorMsg = result.error || "Unknown error from service";
        console.error(
          "[InterviewSchedulingDialog] Service returned error:",
          errorMsg,
        );
        throw new Error(errorMsg);
      }

      toast.success(
        `Đã lên lịch phỏng vấn ${STAGE_LABELS[nextStage as EvaluationStage] || nextStage}`,
      );

      // Show email notification status
      const emailsSent = [];
      if (sendInterviewerEmail) emailsSent.push(interviewer.full_name);
      if (sendCandidateEmail) emailsSent.push(candidateName);

      if (emailsSent.length > 0) {
        toast.info(`Email mời đã được gửi đến: ${emailsSent.join(", ")}`);
      } else {
        toast.info("Không gửi email thông báo (đã tắt)");
      }

      // Reset form
      resetForm();

      // Callback
      onScheduled?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error scheduling interview:", error);
      toast.error(
        error instanceof Error ? error.message : "Không thể tạo lịch phỏng vấn",
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedDate(undefined);
    setSelectedTime("14:00");
    setDuration("60");
    setLocationType("office");
    setLocationDetails("");
    setMeetingLink("");
    setSelectedInterviewer("");
    setNotes("");
  };

  const selectedInterviewerData = interviewers.find(
    (i) => i.id === selectedInterviewer,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Lên lịch {STAGE_LABELS[nextStage as EvaluationStage] || nextStage}
          </DialogTitle>
          <DialogDescription>
            Ứng viên: <strong>{candidateName}</strong> | Vị trí:{" "}
            <strong>{position}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Existing Interviews Warning */}
        {loadingExisting && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground my-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang kiểm tra lịch phỏng vấn hiện có...
          </div>
        )}
        {!loadingExisting && existingInterviews.length > 0 && (
          <Alert variant="destructive" className="my-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-semibold">Ứng viên đã có lịch phỏng vấn:</p>
                <div className="space-y-2">
                  {existingInterviews.map((interview) => (
                    <div
                      key={interview.id}
                      className="flex items-center justify-between bg-white/10 p-2 rounded"
                    >
                      <div className="text-sm">
                        <span className="font-medium">
                          {STAGE_LABELS[
                            interview.interview_round as EvaluationStage
                          ] || interview.interview_round}
                        </span>
                        <span className="mx-2">|</span>
                        <span>
                          {new Date(
                            interview.scheduled_date,
                          ).toLocaleDateString("vi-VN")}{" "}
                          lúc {interview.scheduled_time}
                        </span>
                        <span className="mx-2">|</span>
                        <span>{interview.interviewer_name}</span>
                        <Badge variant="outline" className="ml-2 text-xs">
                          {interview.status}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancelInterview(interview.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Hủy
                      </Button>
                    </div>
                  ))}
                </div>
                <p className="text-sm mt-2">
                  Vui lòng hủy lịch cũ trước khi tạo mới để tránh trùng lặp.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6 py-4">
          {/* Interviewer Selection */}
          <div className="space-y-2">
            <Label htmlFor="interviewer" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Người phỏng vấn
            </Label>
            {loadingInterviewers ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải danh sách người phỏng vấn...
              </div>
            ) : (
              <>
                <Select
                  value={selectedInterviewer}
                  onValueChange={setSelectedInterviewer}
                >
                  <SelectTrigger id="interviewer">
                    <SelectValue placeholder="Chọn người phỏng vấn" />
                  </SelectTrigger>
                  <SelectContent>
                    {interviewers.map((interviewer) => (
                      <SelectItem key={interviewer.id} value={interviewer.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>
                            {interviewer.full_name} -{" "}
                            {interviewer.position_title}
                          </span>
                          {interviewer.pendingInterviews !== undefined && (
                            <span className="text-xs text-muted-foreground ml-2">
                              ({interviewer.pendingInterviews} PV pending)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedInterviewerData && (
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>📧 {selectedInterviewerData.email}</p>
                    {selectedInterviewerData.phone && (
                      <p>📱 {selectedInterviewerData.phone}</p>
                    )}
                    {selectedInterviewerData.department_name && (
                      <p>🏢 {selectedInterviewerData.department_name}</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Ngày phỏng vấn
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate
                      ? format(selectedDate, "dd/MM/yyyy", { locale: vi })
                      : "Chọn ngày"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                    locale={vi}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Giờ phỏng vấn
              </Label>
              <Input
                id="time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
              />
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="duration">Thời lượng</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger id="duration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location Type */}
          <div className="space-y-2">
            <Label htmlFor="location-type" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Hình thức phỏng vấn
            </Label>
            <Select value={locationType} onValueChange={setLocationType}>
              <SelectTrigger id="location-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCATION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Meeting Link or Location Details */}
          {(locationType === "google_meet" ||
            locationType === "zoom" ||
            locationType === "microsoft_teams") && (
            <div className="space-y-2">
              <Label htmlFor="meeting-link" className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                Link họp online
              </Label>
              <Input
                id="meeting-link"
                type="url"
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
              />
            </div>
          )}

          {locationType === "other" && (
            <div className="space-y-2">
              <Label htmlFor="location-details">Địa điểm cụ thể</Label>
              <Input
                id="location-details"
                placeholder="Nhập địa điểm phỏng vấn"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
              />
            </div>
          )}

          {/* Email Notification Settings */}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-blue-500" />
              <Label className="text-sm font-medium">Gửi email thông báo</Label>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="send-interviewer-email"
                  checked={sendInterviewerEmail}
                  onCheckedChange={(checked) =>
                    setSendInterviewerEmail(checked === true)
                  }
                />
                <Label
                  htmlFor="send-interviewer-email"
                  className="text-sm font-normal cursor-pointer"
                >
                  Gửi email cho <strong>người phỏng vấn</strong>
                  <span className="text-xs text-muted-foreground ml-1">
                    (thông báo phân công)
                  </span>
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="send-candidate-email"
                  checked={sendCandidateEmail}
                  onCheckedChange={(checked) =>
                    setSendCandidateEmail(checked === true)
                  }
                />
                <Label
                  htmlFor="send-candidate-email"
                  className="text-sm font-normal cursor-pointer"
                >
                  Gửi email cho <strong>ứng viên</strong>
                  <span className="text-xs text-muted-foreground ml-1">
                    (mời phỏng vấn)
                  </span>
                </Label>
              </div>
            </div>

            {!sendInterviewerEmail && !sendCandidateEmail && (
              <p className="text-xs text-orange-600 pl-6">
                ⚠️ Không gửi email nào. Bạn sẽ cần thông báo thủ công.
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Ghi chú (tùy chọn)</Label>
            <Textarea
              id="notes"
              placeholder="Ghi chú thêm cho người phỏng vấn..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button onClick={handleSchedule} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Lên lịch{" "}
            {sendInterviewerEmail || sendCandidateEmail ? "và gửi email" : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
