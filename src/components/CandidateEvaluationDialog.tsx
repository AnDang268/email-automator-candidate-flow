import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Send,
  Calendar,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { InterviewSchedulingDialog } from "./InterviewSchedulingDialog";
import {
  RoutingTemplateService,
  type StageOption,
} from "@/services/routingTemplateService";
import { CalendarEventService } from "@/services/calendarEventService";

interface CandidateEvaluationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  candidateName?: string;
  position?: string;
  applicationId?: string | null;
  departmentId?: string;
  defaultStage?: string;
  onEvaluationSaved?: () => void;
}

type EvaluationType = "accept" | "reject" | "hold" | "forward";

export function CandidateEvaluationDialog({
  open,
  onOpenChange,
  candidateId,
  candidateName = "ứng viên",
  position = "",
  applicationId = null,
  departmentId,
  defaultStage = "screening",
  onEvaluationSaved,
}: CandidateEvaluationDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Interview scheduling dialog state
  const [showInterviewScheduling, setShowInterviewScheduling] = useState(false);
  const [savedEvaluationId, setSavedEvaluationId] = useState<string | null>(
    null,
  );

  // Candidate data fetched from database
  const [fetchedPosition, setFetchedPosition] = useState<string>("");

  // Routing template context
  const [routingTemplateId, setRoutingTemplateId] = useState<string | null>(
    null,
  );

  // Dynamic stage options from routing template
  const [stageOptions, setStageOptions] = useState<StageOption[]>([]);
  const [isLoadingStages, setIsLoadingStages] = useState(true);

  // Form state
  const [evaluationStage, setEvaluationStage] = useState<string>(defaultStage);
  const [evaluationType, setEvaluationType] =
    useState<EvaluationType>("accept");

  // Ratings (1-5)
  const [overallRating, setOverallRating] = useState<number>(3);
  const [technicalRating, setTechnicalRating] = useState<number>(3);
  const [culturalFitRating, setCulturalFitRating] = useState<number>(3);
  const [communicationRating, setCommunicationRating] = useState<number>(3);

  // Feedback
  const [strengths, setStrengths] = useState<string>("");
  const [weaknesses, setWeaknesses] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [decisionReason, setDecisionReason] = useState<string>("");

  // Dates
  const [evaluationDate, setEvaluationDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [nextInterviewDate, setNextInterviewDate] = useState<string>("");

  // Fetch candidate position when dialog opens
  useEffect(() => {
    if (open && candidateId) {
      const fetchCandidateData = async () => {
        try {
          const { data, error } = await supabase
            .from("candidates")
            .select("position")
            .eq("id", candidateId)
            .single();

          if (!error && data) {
            setFetchedPosition(data.position || "");
          }
        } catch (err) {
          console.error(
            "[EvaluationDialog] Error fetching candidate position:",
            err,
          );
        }
      };

      fetchCandidateData();
    }
  }, [open, candidateId]);

  // Load stage options when dialog opens
  useEffect(() => {
    if (open && candidateId) {
      loadStageOptions();
    }
  }, [open, candidateId]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setEvaluationStage(defaultStage);
      setEvaluationType("accept");
      setOverallRating(3);
      setTechnicalRating(3);
      setCulturalFitRating(3);
      setCommunicationRating(3);
      setStrengths("");
      setWeaknesses("");
      setNotes("");
      setDecisionReason("");
      setEvaluationDate(new Date().toISOString().split("T")[0]);
      setNextInterviewDate("");
    }
  }, [open, defaultStage]);

  const loadStageOptions = async () => {
    setIsLoadingStages(true);
    try {
      console.log(
        "📊 [EvaluationDialog] Loading stage options for candidate:",
        candidateId,
      );

      // First get the routing template to store template_id
      const templateResult =
        await RoutingTemplateService.getCandidateRoutingTemplate(candidateId);
      if (templateResult.success && templateResult.data) {
        console.log(
          "📊 [EvaluationDialog] Found routing template:",
          templateResult.data.name,
          "ID:",
          templateResult.data.id,
        );
        setRoutingTemplateId(templateResult.data.id);
      }

      const result =
        await RoutingTemplateService.getCandidateStageOptions(candidateId);

      if (result.success && result.data) {
        console.log(
          "✅ [EvaluationDialog] Loaded",
          result.data.length,
          "stage options",
        );
        setStageOptions(result.data);

        // Auto-detect next stage based on last evaluation
        const { data: lastEvaluation } = await supabase
          .from("candidate_evaluations")
          .select("evaluation_stage, evaluation_type")
          .eq("candidate_id", candidateId)
          .order("evaluated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (
          lastEvaluation &&
          (lastEvaluation.evaluation_type === "accept" ||
            lastEvaluation.evaluation_type === "forward")
        ) {
          // Find the next stage after the last evaluation
          const lastStageOption = result.data.find(
            (s: StageOption) => s.value === lastEvaluation.evaluation_stage,
          );
          if (lastStageOption?.nextStage) {
            const nextStageExists = result.data.some(
              (s: StageOption) => s.value === lastStageOption.nextStage,
            );
            if (nextStageExists) {
              console.log(
                "📊 [EvaluationDialog] Auto-selecting next stage:",
                lastStageOption.nextStage,
                "after:",
                lastEvaluation.evaluation_stage,
              );
              setEvaluationStage(lastStageOption.nextStage);
            }
          }
        } else {
          console.log(
            "📊 [EvaluationDialog] No previous accepted evaluation, using default:",
            defaultStage,
          );
        }
      } else {
        console.warn(
          "⚠️ [EvaluationDialog] Failed to load stage options:",
          result.error,
        );
        // Fallback is already set in the service
        setStageOptions(result.data || []);
      }
    } catch (error) {
      console.error(
        "❌ [EvaluationDialog] Error loading stage options:",
        error,
      );
    } finally {
      setIsLoadingStages(false);
    }
  };

  const handleSubmit = async () => {
    console.log(
      "📊 [EvaluationDialog] Submitting evaluation for candidate:",
      candidateId,
    );
    setIsSubmitting(true);

    try {
      // Check for duplicate evaluation (same candidate + stage within last hour)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { data: recentEval, error: checkError } = await supabase
        .from("candidate_evaluations")
        .select("id, evaluated_at")
        .eq("candidate_id", candidateId)
        .eq("evaluation_stage", evaluationStage)
        .gte("evaluated_at", oneHourAgo)
        .order("evaluated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (recentEval && !checkError) {
        const evalTime = new Date(recentEval.evaluated_at).toLocaleString(
          "vi-VN",
        );
        toast({
          title: "⚠️ Đánh giá trùng lặp",
          description: `Đã có đánh giá cho giai đoạn ${evaluationStage} lúc ${evalTime}. Vui lòng chờ 1 giờ hoặc chọn giai đoạn khác.`,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("User not authenticated");
      }

      // Get user profile for evaluator info
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      // Map profile role to valid evaluator_role
      // Valid values: 'hr', 'interviewer', 'manager', 'director'
      const mapToEvaluatorRole = (
        profileRole: string | null | undefined,
      ): "hr" | "interviewer" | "manager" | "director" => {
        if (!profileRole) return "hr";

        const normalizedRole = profileRole.toLowerCase().trim();

        // Map common role names to valid evaluator roles
        if (
          normalizedRole === "admin" ||
          normalizedRole === "hr" ||
          normalizedRole === "recruiter"
        ) {
          return "hr";
        }
        if (
          normalizedRole === "interviewer" ||
          normalizedRole === "technical_interviewer"
        ) {
          return "interviewer";
        }
        if (
          normalizedRole === "manager" ||
          normalizedRole === "hiring_manager"
        ) {
          return "manager";
        }
        if (
          normalizedRole === "director" ||
          normalizedRole === "ceo" ||
          normalizedRole === "cto"
        ) {
          return "director";
        }

        // Default fallback
        return "hr";
      };

      // Parse strengths/weaknesses (split by newline or comma)
      const strengthsArray = strengths
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      const weaknessesArray = weaknesses
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      // Parse evaluation date (user-selected, not current time)
      const evaluatedAtTimestamp = evaluationDate
        ? new Date(evaluationDate).toISOString()
        : new Date().toISOString();

      // Parse next interview date (optional)
      const nextInterviewTimestamp = nextInterviewDate
        ? new Date(nextInterviewDate).toISOString()
        : null;

      // Create evaluation record
      const evaluationData = {
        candidate_id: candidateId,
        application_id: applicationId,
        evaluation_stage: evaluationStage,
        evaluation_type: evaluationType,
        overall_rating: overallRating,
        technical_rating: technicalRating,
        cultural_fit_rating: culturalFitRating,
        communication_rating: communicationRating,
        strengths: strengthsArray.length > 0 ? strengthsArray : null,
        weaknesses: weaknessesArray.length > 0 ? weaknessesArray : null,
        notes: notes.trim() || null,
        decision_reason: decisionReason.trim() || null,
        evaluator_id: user.id,
        evaluator_name: profile?.full_name || user.email || "Unknown",
        evaluator_role: mapToEvaluatorRole(profile?.role),
        evaluated_at: evaluatedAtTimestamp,
        next_interview_date: nextInterviewTimestamp,
        is_final: evaluationStage === "final_decision",
      };

      console.log("💾 [EvaluationDialog] Saving evaluation:", evaluationData);

      const { data: savedEvaluation, error: insertError } = await supabase
        .from("candidate_evaluations")
        .insert(evaluationData)
        .select()
        .single();

      if (insertError) {
        console.error(
          "❌ [EvaluationDialog] Error saving evaluation:",
          insertError,
        );
        throw insertError;
      }

      console.log("✅ [EvaluationDialog] Evaluation saved successfully");

      toast({
        title: "✅ Đánh giá đã lưu",
        description: `Đã lưu đánh giá cho ${candidateName}`,
      });

      // Check if interview scheduling is required based on dynamic stages
      const currentStageOption = stageOptions.find(
        (s) => s.value === evaluationStage,
      );
      const nextStageOption = currentStageOption?.nextStage
        ? stageOptions.find((s) => s.value === currentStageOption.nextStage)
        : null;

      // Show InterviewSchedulingDialog if:
      // 1. Evaluation is accept/forward (candidate passes)
      // 2. There is a next stage defined
      // 3. Next stage requires interviewer OR next stage info is unknown (default to true for safety)
      // Note: We want to ALWAYS open InterviewSchedulingDialog for interviews unless explicitly set to false
      const nextStageRequiresInterviewer = nextStageOption?.requiresInterviewer;
      const shouldScheduleInterview =
        (evaluationType === "accept" || evaluationType === "forward") &&
        currentStageOption?.nextStage &&
        nextStageRequiresInterviewer !== false; // Default to TRUE unless explicitly FALSE

      console.log("📅 [EvaluationDialog] Schedule interview check:", {
        evaluationType,
        currentStage: evaluationStage,
        nextStage: currentStageOption?.nextStage,
        nextStageOption: nextStageOption
          ? {
              value: nextStageOption.value,
              label: nextStageOption.label,
              requiresInterviewer: nextStageOption.requiresInterviewer,
            }
          : "NOT FOUND",
        nextStageRequiresInterviewer,
        shouldScheduleInterview,
        stageOptionsCount: stageOptions.length,
      });

      if (shouldScheduleInterview && currentStageOption?.nextStage) {
        // User will schedule interview via dialog, which will create calendar event
        // Don't auto-create here to avoid duplicates
        console.log(
          "📅 [EvaluationDialog] Opening InterviewSchedulingDialog - will create calendar there",
        );
        setSavedEvaluationId(savedEvaluation.id);
        setShowInterviewScheduling(true);
        onOpenChange(false);
        return;
      }

      // Auto-create calendar event ONLY if not opening InterviewSchedulingDialog
      // This is for cases where next interview date is set but no interviewer is required
      if (
        nextInterviewTimestamp &&
        (evaluationType === "accept" || evaluationType === "forward")
      ) {
        console.log(
          "📅 [EvaluationDialog] Auto-creating calendar event (no scheduling dialog)",
        );
        try {
          const nextDate = new Date(nextInterviewTimestamp);
          const nextStageName =
            currentStageOption?.nextStage || "Phỏng vấn tiếp theo";

          // Create calendar event for the next interview
          const calendarResult = await CalendarEventService.createEvent({
            title: `Phỏng vấn ${nextStageName} - ${candidateName || "Ứng viên"}`,
            description: `Lịch phỏng vấn ${nextStageName} cho ứng viên ${candidateName || ""}\nVị trí: ${position || "Chưa xác định"}\n\nTự động tạo từ đánh giá ngày ${new Date().toLocaleDateString("vi-VN")}\n\nĐánh giá ID: ${savedEvaluation.id}\nGiai đoạn hiện tại: ${evaluationStage}\nKết quả: ${evaluationType}\nCandidate ID: ${candidateId}\nApplication ID: ${applicationId || "N/A"}`,
            event_type: "interview",
            start_date: nextDate.toISOString().split("T")[0],
            start_time: "09:00", // Default time
            end_date: nextDate.toISOString().split("T")[0],
            end_time: "10:00", // Default 1 hour
            all_day: false,
            location: "Chưa xác định - cần cập nhật",
            status: "scheduled",
            related_entity_type: "candidate_evaluation",
            related_entity_id: savedEvaluation.id,
          });

          if (calendarResult.success) {
            console.log(
              "✅ [EvaluationDialog] Calendar event created:",
              calendarResult.data?.id,
            );
            toast({
              title: "📅 Đã thêm lịch phỏng vấn",
              description: `Đã tự động thêm lịch phỏng vấn ${nextStageName} vào ngày ${nextDate.toLocaleDateString("vi-VN")}`,
            });
          } else {
            console.warn(
              "⚠️ [EvaluationDialog] Failed to create calendar event:",
              calendarResult.error,
            );
          }
        } catch (calendarError) {
          console.error(
            "❌ [EvaluationDialog] Error creating calendar event:",
            calendarError,
          );
          // Don't fail the whole operation, just log the error
        }
      }

      // 🔄 AUTO-SYNC: Update Application Status
      await syncApplicationStatus(
        evaluationType,
        evaluationStage,
        decisionReason,
      );

      // Call callback if provided
      onEvaluationSaved?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save evaluation:", error);
      toast({
        title: "❌ Lỗi lưu đánh giá",
        description:
          error instanceof Error ? error.message : "Vui lòng thử lại",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 🔄 AUTO-SYNC: Update Application Status based on Evaluation
   * This ensures the candidate board reflects the evaluation result
   */
  const syncApplicationStatus = async (
    evalType: EvaluationType,
    stage: string,
    evalReason: string | null,
  ) => {
    try {
      console.log("🔄 [EvaluationDialog] Syncing application status...", {
        evalType,
        stage,
      });

      let targetStatus: "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT" | null =
        null;
      let decisionReason = evalReason;

      // Determine target status
      if (evalType === "reject") {
        targetStatus = "REJECT";
      } else if (evalType === "accept" || evalType === "forward") {
        if (stage === "final_decision") {
          targetStatus = "ACCEPT";
        } else {
          // If moving forward but not final, ensure status is INTERVIEW (if currently PENDING)
          // Or keep it as INTERVIEW
          targetStatus = "INTERVIEW";
        }
      }

      if (!targetStatus) {
        console.log(
          "ℹ️ [EvaluationDialog] No status change needed for type:",
          evalType,
        );
        return;
      }

      // Check current status first to avoid redundant updates?
      // IntelligentUpdateService handles diffing, so we can just call it.

      const { IntelligentUpdateService } = await import(
        "@/services/intelligentUpdateService"
      );

      // We need to fetch current application data to preserve other fields?
      // IntelligentUpdateService.intelligentUpdate merges/patches.

      // Construct minimal update data
      // We don't have all fields here (like department, position), but the service
      // should ideally handle partial updates or we fetch them first.
      // Looking at IntelligentUpdateService, it fetches existing app first.
      // Whatever we pass in ApplicationFormData overrides.
      // But ApplicationFormData requires all fields? Let's check the type.
      // It seems ApplicationFormData requires status, position, etc.

      // Let's get existing data first to be safe and fill required fields
      const existingApp =
        await IntelligentUpdateService.getExistingApplication(candidateId);

      if (!existingApp) {
        console.warn(
          "⚠️ [EvaluationDialog] No existing application found to sync status",
        );
        return;
      }

      // Prepare update data
      const updateData: any = {
        status: targetStatus,
        position: existingApp.position, // Required field
        department: existingApp.department,
        status_reason: decisionReason, // Maybe map to decision_reason if REJECT
      };

      if (targetStatus === "REJECT" && decisionReason) {
        updateData.decision_reason = decisionReason;
      }

      // For ACCEPT, we might need start_date/salary if not present, but let's leave them as is

      console.log(
        "🔄 [EvaluationDialog] Calling IntelligentUpdateService:",
        updateData,
      );

      const result = await IntelligentUpdateService.intelligentUpdate(
        candidateId,
        updateData,
        // We assume the user has permission since they could evaluate
        {
          applications: { edit: true, status_change: true },
        } as any,
      );

      if (result.success) {
        console.log(
          "✅ [EvaluationDialog] Application status synced to:",
          targetStatus,
        );
        toast({
          title: "Đã cập nhật trạng thái",
          description: `Hồ sơ ứng viên đã chuyển sang: ${targetStatus}`,
        });
      } else {
        console.warn(
          "⚠️ [EvaluationDialog] Failed to sync status:",
          result.message,
        );
      }
    } catch (error) {
      console.error("❌ [EvaluationDialog] Error syncing status:", error);
    }
  };

  // Star rating component
  const StarRating = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (value: number) => void;
  }) => (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="focus:outline-none transition-colors"
          >
            <Star
              className={`h-6 w-6 ${
                star <= value
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">{value}/5</span>
      </div>
    </div>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[820px] max-h-[95vh] h-full sm:h-[850px] overflow-hidden flex flex-col">
          <DialogHeader className="sticky top-0 bg-white z-10 pb-4">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Star className="h-6 w-6 text-yellow-500" />
              Đánh giá ứng viên: {candidateName}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Evaluation Stage */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Giai đoạn đánh giá</Label>
              {isLoadingStages ? (
                <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tải các vòng phỏng vấn...
                </div>
              ) : (
                <RadioGroup
                  value={evaluationStage}
                  onValueChange={setEvaluationStage}
                >
                  {stageOptions.map((stage) => (
                    <div key={stage.value} className="flex items-center gap-3">
                      <RadioGroupItem value={stage.value} id={stage.value} />
                      <Label
                        htmlFor={stage.value}
                        className="cursor-pointer font-normal"
                      >
                        {stage.label}
                        {stage.isFinalStage && (
                          <span className="ml-2 text-xs text-blue-600">
                            (Vòng cuối)
                          </span>
                        )}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              )}
            </div>

            {/* Evaluation Type */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Quyết định</Label>
              <RadioGroup
                value={evaluationType}
                onValueChange={(value) =>
                  setEvaluationType(value as EvaluationType)
                }
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="accept" id="accept" />
                  <Label
                    htmlFor="accept"
                    className="cursor-pointer flex items-center gap-2"
                  >
                    <ThumbsUp className="h-4 w-4 text-green-500" />
                    Chấp nhận / Chuyển giai đoạn tiếp theo
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="reject" id="reject" />
                  <Label
                    htmlFor="reject"
                    className="cursor-pointer flex items-center gap-2"
                  >
                    <ThumbsDown className="h-4 w-4 text-red-500" />
                    Từ chối
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="hold" id="hold" />
                  <Label
                    htmlFor="hold"
                    className="cursor-pointer flex items-center gap-2"
                  >
                    <Clock className="h-4 w-4 text-orange-500" />
                    Tạm giữ / Xem xét sau
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="forward" id="forward" />
                  <Label
                    htmlFor="forward"
                    className="cursor-pointer flex items-center gap-2"
                  >
                    <Send className="h-4 w-4 text-blue-500" />
                    Chuyển tiếp cho người khác
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Dates */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Thông tin thời gian
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="evaluation_date">Ngày đánh giá</Label>
                  <Input
                    id="evaluation_date"
                    type="date"
                    value={evaluationDate}
                    onChange={(e) => setEvaluationDate(e.target.value)}
                    className="w-full"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Ngày thực hiện đánh giá này
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="next_interview_date">
                    Ngày phỏng vấn tiếp theo (nếu có)
                  </Label>
                  <Input
                    id="next_interview_date"
                    type="date"
                    value={nextInterviewDate}
                    onChange={(e) => setNextInterviewDate(e.target.value)}
                    className="w-full"
                    min={evaluationDate}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lịch phỏng vấn vòng kế tiếp (nếu accept)
                  </p>
                </div>
              </div>
            </div>

            {/* Ratings */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-sm">Đánh giá chi tiết</h3>

              <StarRating
                label="Đánh giá tổng thể"
                value={overallRating}
                onChange={setOverallRating}
              />

              <StarRating
                label="Kỹ năng chuyên môn"
                value={technicalRating}
                onChange={setTechnicalRating}
              />

              <StarRating
                label="Phù hợp văn hóa công ty"
                value={culturalFitRating}
                onChange={setCulturalFitRating}
              />

              <StarRating
                label="Kỹ năng giao tiếp"
                value={communicationRating}
                onChange={setCommunicationRating}
              />
            </div>

            {/* Feedback */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-sm">Nhận xét chi tiết</h3>

              <div className="space-y-2">
                <Label htmlFor="strengths">Điểm mạnh</Label>
                <Textarea
                  id="strengths"
                  placeholder="Ví dụ: Kinh nghiệm tốt, Kỹ năng giao tiếp tốt, ..."
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  rows={2}
                />
                <p className="text-xs text-muted-foreground">
                  Mỗi điểm mạnh một dòng hoặc ngăn cách bằng dấu phẩy
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="weaknesses">Điểm yếu</Label>
                <Textarea
                  id="weaknesses"
                  placeholder="Ví dụ: Thiếu kinh nghiệm leadership, ..."
                  value={weaknesses}
                  onChange={(e) => setWeaknesses(e.target.value)}
                  rows={2}
                />
                <p className="text-xs text-muted-foreground">
                  Mỗi điểm yếu một dòng hoặc ngăn cách bằng dấu phẩy
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Ghi chú</Label>
                <Textarea
                  id="notes"
                  placeholder="Thông tin bổ sung, quan sát trong buổi phỏng vấn..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="decision_reason">Lý do quyết định</Label>
                <Textarea
                  id="decision_reason"
                  placeholder="Giải thích tại sao chấp nhận/từ chối/giữ lại ứng viên này..."
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t pt-4 mt-auto">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : "Lưu đánh giá"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Interview Scheduling Dialog */}
      {showInterviewScheduling && savedEvaluationId && (
        <InterviewSchedulingDialog
          open={showInterviewScheduling}
          onOpenChange={(open) => {
            setShowInterviewScheduling(open);
            if (!open) {
              // Reset state when closing
              setSavedEvaluationId(null);
              onEvaluationSaved?.();
            }
          }}
          candidateId={candidateId}
          candidateName={candidateName}
          position={fetchedPosition || position}
          currentStage={evaluationStage}
          nextStage={
            stageOptions.find((s) => s.value === evaluationStage)?.nextStage ||
            "interview_r1"
          }
          departmentId={departmentId}
          routingTemplateId={routingTemplateId || undefined}
          onScheduled={() => {
            setShowInterviewScheduling(false);
            setSavedEvaluationId(null);
            onEvaluationSaved?.();
          }}
          // Pre-fill from evaluation form
          defaultDate={
            nextInterviewDate ? new Date(nextInterviewDate) : undefined
          }
        />
      )}
    </>
  );
}
