import React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Badge } from "../../components/ui/badge";
import { Separator } from "../../components/ui/separator";
import { toast } from "sonner";
import { Star, Save, RotateCcw, Eye, AlertTriangle } from "lucide-react";
import { VoteJudgeService } from "../../services/voting/voteJudgeService";
import { VoteScoringService } from "../../services/voting/voteScoringService";
import { VoteActService } from "../../services/voting/voteActService";
import { PageHeader } from "../../components/ui/responsive-layout";
import type {
  VoteAct,
  VoteScoringCriteria,
  VoteDetailedScoreWithCriteria,
} from "../../types/voting";

const JudgeScoring: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useParams<{ token: string }>();
  const qc = useQueryClient();

  // Set page metadata
  React.useEffect(() => {
    document.title = "Judge Scoring Interface - Vote Show";
  }, []);

  // State for scoring
  const [selectedActId, setSelectedActId] = React.useState<string>("");
  const [scores, setScores] = React.useState<
    Record<string, { score: number; notes: string }>
  >({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Validate token and get judge info
  const {
    data: tokenData,
    isLoading: loadingToken,
    error: tokenError,
  } = useQuery({
    queryKey: ["judge_token", token],
    queryFn: () =>
      token ? VoteJudgeService.validateTokenForScoring(token) : null,
    enabled: !!token,
  });

  // Fetch acts
  const { data: acts, isLoading: loadingActs } = useQuery<VoteAct[]>({
    queryKey: ["vote_acts"],
    queryFn: VoteActService.fetchAll,
    enabled: !!tokenData?.judge,
  });

  // Fetch scoring criteria
  const { data: criteria, isLoading: loadingCriteria } = useQuery<
    VoteScoringCriteria[]
  >({
    queryKey: ["vote_scoring_criteria"],
    queryFn: VoteScoringService.fetchCriteria,
    enabled: !!tokenData?.judge,
  });

  // Fetch existing scores for selected act
  const { data: existingScores, isLoading: loadingExistingScores } = useQuery<
    VoteDetailedScoreWithCriteria[]
  >({
    queryKey: ["judge_detailed_scores", tokenData?.judge?.id, selectedActId],
    queryFn: async () => {
      if (tokenData?.judge?.id && selectedActId) {
        return await VoteScoringService.fetchJudgeDetailedScores(
          tokenData.judge.id,
          selectedActId,
        );
      }
      return [];
    },
    enabled: !!tokenData?.judge?.id && !!selectedActId,
  });

  // Load existing scores when fetched
  React.useEffect(() => {
    if ((existingScores ?? []).length > 0) {
      const scoreMap: Record<string, { score: number; notes: string }> = {};
      (existingScores ?? []).forEach((score: VoteDetailedScoreWithCriteria) => {
        scoreMap[score.criteria_id] = {
          score: score.score,
          notes: score.notes || "",
        };
      });
      setScores(scoreMap);
    } else if (criteria) {
      // Initialize with empty scores
      const emptyScores: Record<string, { score: number; notes: string }> = {};
      criteria.forEach((criterion: VoteScoringCriteria) => {
        emptyScores[criterion.id] = { score: criterion.min_score, notes: "" };
      });
      setScores(emptyScores);
    }
  }, [existingScores, criteria]);

  // Submit scores mutation
  const submitScoresMutation = useMutation({
    mutationFn: async () => {
      if (!tokenData?.judge?.id || !selectedActId || !criteria) {
        throw new Error("Missing required data");
      }

      const detailedScores = criteria.map((criterion: VoteScoringCriteria) => ({
        criteria_id: criterion.id,
        score: scores[criterion.id]?.score || criterion.min_score,
        notes: scores[criterion.id]?.notes || "",
      }));

      await VoteScoringService.submitDetailedScores(
        tokenData.judge.id,
        selectedActId,
        detailedScores,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["judge_detailed_scores"] });
      toast.success("Đã lưu điểm thành công!");
      // Reset form
      setSelectedActId("");
      setScores({});
    },
    onError: (error) => {
      toast.error("Lỗi lưu điểm: " + (error as Error).message);
    },
  });

  const handleScoreChange = (criteriaId: string, score: number) => {
    setScores((prev) => ({
      ...prev,
      [criteriaId]: { ...prev[criteriaId], score },
    }));
  };

  const handleNotesChange = (criteriaId: string, notes: string) => {
    setScores((prev) => ({
      ...prev,
      [criteriaId]: { ...prev[criteriaId], notes },
    }));
  };

  const calculateTotalScore = () => {
    if (!criteria) return 0;
    return criteria.reduce((total, criterion: VoteScoringCriteria) => {
      const score = scores[criterion.id]?.score || criterion.min_score;
      return total + score * criterion.weight;
    }, 0);
  };

  const isFormValid = () => {
    if (!selectedActId || !criteria) return false;
    return criteria.every((criterion: VoteScoringCriteria) => {
      const score = scores[criterion.id]?.score;
      return (
        score !== undefined &&
        score >= criterion.min_score &&
        score <= criterion.max_score
      );
    });
  };

  const handleSubmit = async () => {
    if (!isFormValid()) {
      toast.error("Vui lòng kiểm tra lại tất cả điểm số");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitScoresMutation.mutateAsync();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle loading and error states
  if (loadingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Đang xác thực...</p>
        </div>
      </div>
    );
  }

  if (tokenError || !tokenData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Lỗi xác thực
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Link không hợp lệ hoặc đã hết hạn. Vui lòng liên hệ admin để được
              cấp link mới.
            </p>
            <Button onClick={() => window.history.back()}>{t("common.back")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const judge = tokenData.judge;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Chấm điểm tiết mục"
        description={`👨‍⚖️ Giám khảo: ${judge.name}`}
        badge="SCORING"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Voting", href: "/voting" },
          { label: "Chấm điểm", href: `/voting/judge/${token}` },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open("/voting/results", "_blank")}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Eye className="h-4 w-4 mr-2" />
              Xem kết quả
            </Button>
          </>
        }
      />

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Act Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-600" />
              Chọn tiết mục
            </CardTitle>
            <CardDescription>
              Chọn tiết mục để chấm điểm theo {criteria?.length || 6} tiêu chí
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingActs ? (
              <div className="text-center py-4">
                Đang tải danh sách tiết mục...
              </div>
            ) : acts && acts.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {acts.map((act: VoteAct) => (
                  <div
                    key={act.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                      selectedActId === act.id
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => setSelectedActId(act.id)}
                  >
                    <div className="font-medium">{act.name}</div>
                    {act.description && (
                      <div className="text-sm text-muted-foreground mt-1">
                        {act.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Star className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p>Chưa có tiết mục nào</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scoring Form */}
        {selectedActId && (
          <Card>
            <CardHeader>
              <CardTitle>Chấm điểm chi tiết</CardTitle>
              <CardDescription>
                Chấm điểm cho tiết mục:{" "}
                <strong>
                  {acts?.find((a: VoteAct) => a.id === selectedActId)?.name}
                </strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {loadingCriteria || loadingExistingScores ? (
                <div className="text-center py-8">
                  Đang tải tiêu chí chấm điểm...
                </div>
              ) : criteria && criteria.length > 0 ? (
                <>
                  {criteria.map(
                    (criterion: VoteScoringCriteria, index: number) => (
                      <div key={criterion.id} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label className="text-base font-medium">
                              {index + 1}. {criterion.name}
                            </Label>
                            {criterion.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {criterion.description}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline">
                            {criterion.min_score} - {criterion.max_score} điểm
                            {criterion.weight !== 1 &&
                              ` (×${criterion.weight})`}
                          </Badge>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <Label htmlFor={`score-${criterion.id}`}>
                              Điểm số ({criterion.min_score}-
                              {criterion.max_score})
                            </Label>
                            <Input
                              id={`score-${criterion.id}`}
                              type="number"
                              min={criterion.min_score}
                              max={criterion.max_score}
                              step="0.5"
                              value={
                                scores[criterion.id]?.score ||
                                criterion.min_score
                              }
                              onChange={(e) =>
                                handleScoreChange(
                                  criterion.id,
                                  parseFloat(e.target.value) ||
                                    criterion.min_score,
                                )
                              }
                              className="text-center font-medium text-lg"
                            />
                          </div>

                          <div>
                            <Label htmlFor={`notes-${criterion.id}`}>
                              Ghi chú (tùy chọn)
                            </Label>
                            <Textarea
                              id={`notes-${criterion.id}`}
                              placeholder="Nhận xét về tiêu chí này..."
                              value={scores[criterion.id]?.notes || ""}
                              onChange={(e) =>
                                handleNotesChange(criterion.id, e.target.value)
                              }
                              rows={2}
                            />
                          </div>
                        </div>

                        {index < criteria.length - 1 && <Separator />}
                      </div>
                    ),
                  )}

                  {/* Total Score Preview */}
                  <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-primary">
                          Tổng điểm dự kiến
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Tính theo công thức: Σ(điểm × trọng số)
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary num">
                          {calculateTotalScore().toFixed(1)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          điểm
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit Actions */}
                  <div className="flex items-center justify-end gap-4 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedActId("");
                        setScores({});
                      }}
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Hủy
                    </Button>

                    <Button
                      onClick={handleSubmit}
                      disabled={!isFormValid() || isSubmitting}
                      className="bg-success text-success-foreground hover:bg-success/90"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? "Đang lưu..." : "Lưu điểm"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>Chưa có tiêu chí chấm điểm</p>
                  <p className="text-sm">
                    Vui lòng liên hệ admin để thiết lập tiêu chí
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-amber-800 flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Hướng dẫn chấm điểm
            </CardTitle>
          </CardHeader>
          <CardContent className="text-amber-700">
            <ul className="space-y-2 text-sm">
              <li>• Chọn tiết mục từ danh sách bên trên</li>
              <li>• Chấm điểm cho từng tiêu chí theo thang điểm quy định</li>
              <li>• Có thể thêm ghi chú cho từng tiêu chí</li>
              <li>• Tổng điểm được tính tự động theo trọng số</li>
              <li>• Có thể chấm lại để cập nhật điểm</li>
              <li>• Link này có hiệu lực trong 7 ngày</li>
            </ul>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default JudgeScoring;
