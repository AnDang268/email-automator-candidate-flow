/**
 * 📊 Candidate Evaluation History Timeline
 *
 * Displays all evaluation rounds for a candidate in timeline format
 * Shows: Screening → Interview R1 → Interview R2 → Final Decision
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Send,
  Calendar,
  Award,
  User,
  CheckCircle2,
  XCircle,
  CircleDot,
  ArrowRight,
  Loader2,
  Trash2,
  CheckSquare,
  Square,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  RoutingTemplateService,
  type StageOption,
} from "@/services/routingTemplateService";
import { EvaluationService } from "@/services/evaluationService";

interface Evaluation {
  id: string;
  evaluation_stage: string;
  evaluation_type: "accept" | "reject" | "hold" | "forward";
  overall_rating: number;
  technical_rating: number;
  cultural_fit_rating: number;
  communication_rating: number;
  strengths: string[] | null;
  weaknesses: string[] | null;
  notes: string | null;
  decision_reason: string | null;
  evaluator_name: string;
  evaluator_role: string;
  evaluated_at: string;
  next_interview_date: string | null;
  is_final: boolean;
}

interface CandidateEvaluationHistoryProps {
  candidateId: string;
  candidateName: string;
  onEvaluate?: (stage: string) => void;
  onRefresh?: () => void;
}

interface StageConfig {
  label: string;
  icon: any;
  color: string;
}

// Fallback stage config for legacy data or when routing template is not available
const FALLBACK_STAGE_CONFIG: Record<string, StageConfig> = {
  screening: {
    label: "Screening (CV Review)",
    icon: User,
    color: "bg-blue-100 text-blue-700 border-blue-300",
  },
  interview_r1: {
    label: "Interview Round 1",
    icon: Award,
    color: "bg-purple-100 text-purple-700 border-purple-300",
  },
  interview_r2: {
    label: "Interview Round 2",
    icon: Star,
    color: "bg-indigo-100 text-indigo-700 border-indigo-300",
  },
  final_decision: {
    label: "Final Decision",
    icon: CheckCircle2,
    color: "bg-green-100 text-green-700 border-green-300",
  },
};

// Color palette for dynamic stages
const STAGE_COLORS = [
  "bg-blue-100 text-blue-700 border-blue-300",
  "bg-purple-100 text-purple-700 border-purple-300",
  "bg-indigo-100 text-indigo-700 border-indigo-300",
  "bg-pink-100 text-pink-700 border-pink-300",
  "bg-green-100 text-green-700 border-green-300",
  "bg-yellow-100 text-yellow-700 border-yellow-300",
  "bg-orange-100 text-orange-700 border-orange-300",
  "bg-red-100 text-red-700 border-red-300",
];

// Icon palette for dynamic stages
const STAGE_ICONS = [User, Award, Star, CheckCircle2, CircleDot, Calendar];

const TYPE_CONFIG = {
  accept: {
    label: "Chấp nhận",
    icon: ThumbsUp,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  reject: {
    label: "Từ chối",
    icon: ThumbsDown,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
  hold: {
    label: "Tạm giữ",
    icon: Clock,
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  forward: {
    label: "Chuyển tiếp",
    icon: Send,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
};

export function CandidateEvaluationHistory({
  candidateId,
  candidateName,
  onEvaluate,
  onRefresh,
}: CandidateEvaluationHistoryProps) {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stageOptions, setStageOptions] = useState<StageOption[]>([]);
  const [stageConfig, setStageConfig] = useState<Record<string, StageConfig>>(
    FALLBACK_STAGE_CONFIG,
  );
  const [isLoadingStages, setIsLoadingStages] = useState(true);

  // Batch delete state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);

  useEffect(() => {
    loadStageOptions();
    fetchEvaluations();
  }, [candidateId]);

  // Reset selection when evaluations change
  useEffect(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }, [evaluations.length]);

  const loadStageOptions = async () => {
    setIsLoadingStages(true);
    try {
      console.log(
        "📊 [EvaluationHistory] Loading stage options for candidate:",
        candidateId,
      );
      const result =
        await RoutingTemplateService.getCandidateStageOptions(candidateId);

      if (result.success && result.data) {
        console.log(
          "✅ [EvaluationHistory] Loaded",
          result.data.length,
          "stage options",
        );
        setStageOptions(result.data);

        // Build dynamic stage config
        const dynamicConfig: Record<string, StageConfig> = {};
        result.data.forEach((stage, index) => {
          dynamicConfig[stage.value] = {
            label: stage.label,
            icon: STAGE_ICONS[index % STAGE_ICONS.length],
            color: STAGE_COLORS[index % STAGE_COLORS.length],
          };
        });
        setStageConfig(dynamicConfig);
      } else {
        console.warn("⚠️ [EvaluationHistory] Using fallback stage config");
        setStageConfig(FALLBACK_STAGE_CONFIG);
      }
    } catch (error) {
      console.error(
        "❌ [EvaluationHistory] Error loading stage options:",
        error,
      );
      setStageConfig(FALLBACK_STAGE_CONFIG);
    } finally {
      setIsLoadingStages(false);
    }
  };

  const fetchEvaluations = async () => {
    setIsLoading(true);
    try {
      console.log(
        "📊 [EvaluationHistory] Fetching evaluations for candidate:",
        candidateId,
      );

      const { data, error } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("evaluated_at", { ascending: true });

      console.log("📊 [EvaluationHistory] Query result:", {
        data,
        error,
        count: data?.length,
      });

      if (error) {
        console.error("❌ [EvaluationHistory] Query error:", error);
        throw error;
      }

      console.log(
        "✅ [EvaluationHistory] Loaded evaluations:",
        data?.length || 0,
      );
      setEvaluations(data || []);
    } catch (error) {
      console.error(
        "❌ [EvaluationHistory] Error fetching evaluations:",
        error,
      );
      toast.error("Không thể tải lịch sử đánh giá");
    } finally {
      setIsLoading(false);
    }
  };

  // Group evaluations by stage dynamically
  const evaluationsByStage: Record<string, Evaluation[]> = {};
  stageOptions.forEach((stage) => {
    evaluationsByStage[stage.value] = evaluations.filter(
      (e) => e.evaluation_stage === stage.value,
    );
  });

  // Also include any evaluations with stages not in the current template (legacy data)
  evaluations.forEach((evaluation) => {
    if (!stageOptions.find((s) => s.value === evaluation.evaluation_stage)) {
      if (!evaluationsByStage[evaluation.evaluation_stage]) {
        evaluationsByStage[evaluation.evaluation_stage] = [];
      }
      evaluationsByStage[evaluation.evaluation_stage].push(evaluation);
    }
  });

  // Determine current stage (for suggesting next evaluation)
  const getCurrentStage = (): string | "completed" => {
    if (!stageOptions.length) return "screening";

    // Find the first stage without evaluations
    for (const stage of stageOptions) {
      if (
        !evaluationsByStage[stage.value] ||
        evaluationsByStage[stage.value].length === 0
      ) {
        return stage.value;
      }
    }

    // All stages completed
    return "completed";
  };

  const currentStage = getCurrentStage();
  const hasAnyEvaluation = evaluations.length > 0;
  const latestEvaluation = evaluations[evaluations.length - 1];

  // Selection helpers
  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAll = () => {
    setSelectedIds(new Set(evaluations.map((e) => e.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === evaluations.length) {
      deselectAll();
    } else {
      selectAll();
    }
  };

  // Batch delete handler
  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;

    setIsDeleting(true);
    try {
      const result = await EvaluationService.batchDeleteEvaluations(
        Array.from(selectedIds),
      );

      if (result.success) {
        toast.success(`Đã xóa ${result.deletedCount} đánh giá thành công`);
        setSelectedIds(new Set());
        setSelectionMode(false);
        fetchEvaluations();
        onRefresh?.();
      } else {
        toast.error("Không thể xóa một số đánh giá");
      }
    } catch (error) {
      console.error("Error deleting evaluations:", error);
      toast.error("Lỗi khi xóa đánh giá");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  if (isLoading || isLoadingStages) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center space-y-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">
            Đang tải lịch sử đánh giá...
          </p>
        </div>
      </div>
    );
  }

  const renderStarRating = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-3 w-3 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{rating}/5</span>
      </div>
    );
  };

  const renderEvaluationCard = (evaluation: Evaluation) => {
    const typeConfig = TYPE_CONFIG[evaluation.evaluation_type];
    const TypeIcon = typeConfig.icon;
    const isSelected = selectedIds.has(evaluation.id);

    return (
      <div
        key={evaluation.id}
        className={`border-l-4 pl-4 py-3 rounded-r-lg ${typeConfig.bgColor} border-l-${typeConfig.color.replace("text-", "")} ${
          isSelected ? "ring-2 ring-red-300" : ""
        } relative`}
      >
        {selectionMode && (
          <div className="absolute top-2 right-2">
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => toggleSelection(evaluation.id)}
              className="data-[state=checked]:bg-red-600 data-[state=checked]:border-red-600"
            />
          </div>
        )}

        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <TypeIcon className={`h-4 w-4 ${typeConfig.color}`} />
            <span className={`font-medium text-sm ${typeConfig.color}`}>
              {typeConfig.label}
            </span>
          </div>
          <span
            className={`text-xs text-muted-foreground ${selectionMode ? "mr-6" : ""}`}
          >
            {new Date(evaluation.evaluated_at).toLocaleDateString("vi-VN")}
          </span>
        </div>

        <div className="space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-xs text-muted-foreground">Tổng thể:</span>
              {renderStarRating(evaluation.overall_rating)}
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Chuyên môn:</span>
              {renderStarRating(evaluation.technical_rating)}
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Văn hóa:</span>
              {renderStarRating(evaluation.cultural_fit_rating)}
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Giao tiếp:</span>
              {renderStarRating(evaluation.communication_rating)}
            </div>
          </div>

          {evaluation.decision_reason && (
            <div className="mt-2 p-2 bg-white/50 rounded text-xs">
              <span className="font-medium">Lý do: </span>
              {evaluation.decision_reason}
            </div>
          )}

          {evaluation.next_interview_date && (
            <div className="flex items-center gap-2 text-xs text-blue-600">
              <Calendar className="h-3 w-3" />
              <span>
                PV tiếp theo:{" "}
                {new Date(evaluation.next_interview_date).toLocaleDateString(
                  "vi-VN",
                )}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <User className="h-3 w-3" />
            <span>
              {evaluation.evaluator_name} ({evaluation.evaluator_role})
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderStageSection = (stageValue: string) => {
    const config = stageConfig[stageValue] || {
      label: stageValue,
      icon: CircleDot,
      color: "bg-gray-100 text-gray-700 border-gray-300",
    };
    const StageIcon = config.icon;
    const stageEvaluations = evaluationsByStage[stageValue] || [];
    const hasEvaluations = stageEvaluations.length > 0;
    const isCompleted = hasEvaluations;
    const isPending = !hasEvaluations;
    const isCurrentNext = currentStage === stageValue && !hasEvaluations;

    return (
      <div key={stageValue} className="space-y-3">
        <div
          className={`flex items-center gap-3 p-4 rounded-lg border-2 ${
            isCompleted
              ? config.color
              : isCurrentNext
                ? "bg-yellow-50 border-yellow-300"
                : "bg-gray-50 border-gray-200"
          }`}
        >
          <div
            className={`p-2 rounded-full ${isCompleted ? "bg-white" : "bg-gray-200"}`}
          >
            <StageIcon
              className={`h-5 w-5 ${isCompleted ? config.color.split(" ")[1] : "text-gray-400"}`}
            />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-sm">{config.label}</h3>
            <p className="text-xs text-muted-foreground">
              {isCompleted
                ? `${stageEvaluations.length} đánh giá`
                : isCurrentNext
                  ? "Chưa đánh giá - Gợi ý tiếp theo"
                  : "Chưa đánh giá"}
            </p>
          </div>
          {isCurrentNext && onEvaluate && (
            <Button
              size="sm"
              onClick={() => onEvaluate(stageValue)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Award className="h-4 w-4 mr-1" />
              Đánh giá ngay
            </Button>
          )}
        </div>

        {hasEvaluations && (
          <div className="ml-8 space-y-2">
            {stageEvaluations.map(renderEvaluationCard)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 p-4">
      {/* Summary Header */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg border">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              Lịch sử đánh giá: {candidateName}
            </h2>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                <span>{evaluations.length} lượt đánh giá</span>
              </div>
              {latestEvaluation && (
                <>
                  <Separator orientation="vertical" className="h-4" />
                  <div className="flex items-center gap-2">
                    <span>Stage hiện tại:</span>
                    <Badge
                      variant="outline"
                      className={
                        stageConfig[latestEvaluation.evaluation_stage]?.color ||
                        "bg-gray-100 text-gray-700"
                      }
                    >
                      {stageConfig[latestEvaluation.evaluation_stage]?.label ||
                        latestEvaluation.evaluation_stage}
                    </Badge>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasAnyEvaluation && (
              <>
                {!selectionMode ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectionMode(true)}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Xóa hàng loạt
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleSelectAll}
                    >
                      {selectedIds.size === evaluations.length ? (
                        <>
                          <Square className="h-4 w-4 mr-1" />
                          Bỏ chọn tất cả
                        </>
                      ) : (
                        <>
                          <CheckSquare className="h-4 w-4 mr-1" />
                          Chọn tất cả ({evaluations.length})
                        </>
                      )}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setIsDeleteDialogOpen(true)}
                      disabled={selectedIds.size === 0}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Xóa ({selectedIds.size})
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectionMode(false);
                        setSelectedIds(new Set());
                      }}
                    >
                      Hủy
                    </Button>
                  </div>
                )}
              </>
            )}

            {currentStage !== "completed" && onEvaluate && !selectionMode && (
              <Button
                onClick={() => onEvaluate(currentStage)}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <Award className="h-4 w-4 mr-2" />
                Đánh giá {stageConfig[currentStage]?.label || currentStage}
              </Button>
            )}
          </div>
        </div>

        {/* Selection indicator */}
        {selectionMode && selectedIds.size > 0 && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-700">
              <Trash2 className="h-4 w-4" />
              <span className="font-medium">
                Đã chọn {selectedIds.size} đánh giá để xóa
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Xác nhận xóa đánh giá
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                Bạn đang chuẩn bị xóa{" "}
                <strong className="text-red-600">{selectedIds.size}</strong>{" "}
                đánh giá.
              </p>
              <p className="text-red-600 font-medium">
                Hành động này không thể hoàn tác. Dữ liệu sẽ bị xóa vĩnh viễn.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBatchDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Xóa {selectedIds.size} đánh giá
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Timeline */}
      <div className="space-y-4">
        <h3 className="font-semibold text-sm text-gray-700">
          Timeline đánh giá
        </h3>

        {stageOptions.length > 0 ? (
          stageOptions.map((stage) => renderStageSection(stage.value))
        ) : (
          // Fallback to hardcoded stages if no routing template
          <>
            {renderStageSection("screening")}
            {renderStageSection("interview_r1")}
            {renderStageSection("interview_r2")}
            {renderStageSection("final_decision")}
          </>
        )}
      </div>

      {/* Empty State */}
      {!hasAnyEvaluation && (
        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed">
          <CircleDot className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-medium text-gray-900 mb-1">Chưa có đánh giá</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Ứng viên này chưa được đánh giá. Hãy bắt đầu với Screening.
          </p>
          {onEvaluate && (
            <Button
              onClick={() => onEvaluate(stageOptions[0]?.value || "screening")}
              className="bg-blue-600"
            >
              <Award className="h-4 w-4 mr-2" />
              Bắt đầu đánh giá
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
