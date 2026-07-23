import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Progress } from "../../components/ui/progress";
import { Link, useNavigate } from "react-router-dom";
import {
  Trophy,
  Users,
  Vote,
  BarChart3,
  Settings,
  Eye,
  Plus,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { usePermissions } from "../../hooks/usePermissions";
import { VoteActService } from "../../services/voting/voteActService";
import { VoteJudgeService } from "../../services/voting/voteJudgeService";
import { VoteScoringService } from "../../services/voting/voteScoringService";
import { VotingPeriodStatus } from "../../components/voting/VotingPeriodStatus";
import { VoteDataInitializer } from "../../services/voting/voteDataInitializer";
import { useToast } from "../../hooks/use-toast";
import { PageHeader, StatsCard } from "../../components/ui/responsive-layout";
import type {
  VoteActScoreSummary,
  VoteJudgeScoringProgress,
  VoteAct,
  VoteJudge,
} from "../../types/voting";

const ImprovedVotingDashboard: React.FC = () => {
  const { can } = usePermissions();
  const { toast } = useToast();
  const isAdmin = can.canManageVoteShow();

  const [isInitializing, setIsInitializing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const navigate = useNavigate();

  React.useEffect(() => {
    document.title = "Voting Dashboard - HR Management";
    const meta =
      document.querySelector('meta[name="description"]') ||
      document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute(
      "content",
      "Voting system dashboard with leaderboard and statistics",
    );
    document.head.appendChild(meta);
  }, []);

  const {
    data: leaderboard,
    isLoading: loadingLeaderboard,
    error: leaderboardError,
  } = useQuery<VoteActScoreSummary[]>({
    queryKey: ["vote_leaderboard", refreshKey],
    queryFn: VoteActService.getLeaderboard,
    retry: 2,
    retryDelay: 1000,
  });

  const { data: stats, error: statsError } = useQuery<{
    total_scores: number;
    max_possible_scores: number;
    completion_rate: number;
  }>({
    queryKey: ["vote_stats", refreshKey],
    queryFn: VoteScoringService.getScoringStats,
    retry: 2,
    retryDelay: 1000,
  });

  const {
    data: judgeProgress,
    isLoading: loadingProgress,
    error: progressError,
  } = useQuery<VoteJudgeScoringProgress[]>({
    queryKey: ["judge_progress", refreshKey],
    queryFn: VoteScoringService.getJudgeScoringProgress,
    retry: 2,
    retryDelay: 1000,
  });

  const { data: acts, error: actsError } = useQuery<VoteAct[]>({
    queryKey: ["vote_acts_count", refreshKey],
    queryFn: VoteActService.fetchAll,
    retry: 2,
    retryDelay: 1000,
  });

  const { data: judges, error: judgesError } = useQuery<VoteJudge[]>({
    queryKey: ["vote_judges_count", refreshKey],
    queryFn: VoteJudgeService.fetchAll,
    retry: 2,
    retryDelay: 1000,
  });

  const { data: dataStatus, isLoading: loadingStatus } = useQuery<{
    hasSettings: boolean;
    actsCount: number;
    judgesCount: number;
    scoresCount: number;
  }>({
    queryKey: ["voting_data_status", refreshKey],
    queryFn: VoteDataInitializer.checkVotingDataStatus,
    retry: 1,
  });

  const hasData =
    dataStatus?.hasSettings &&
    dataStatus?.actsCount > 0 &&
    dataStatus?.judgesCount > 0;

  const hasErrors =
    leaderboardError || statsError || progressError || actsError || judgesError;

  const handleInitializeData = async () => {
    setIsInitializing(true);
    try {
      const result = await VoteDataInitializer.initializeVotingData();

      if (result.success) {
        toast({
          title: "Khởi tạo thành công",
          description: result.message,
        });

        setRefreshKey((prev) => prev + 1);
      } else {
        toast({
          title: "Lỗi khởi tạo",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể khởi tạo dữ liệu: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    toast({
      title: "Đang làm mới",
      description: "Cập nhật dữ liệu mới nhất...",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Bảng điều khiển Voting"
        description="Thống kê kết quả bình chọn và chấm điểm thời gian thực"
        badge="VOTING"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Voting", href: "/voting" },
        ]}
        actions={
          <>
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/voting/admin")}
                className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Settings className="h-4 w-4 mr-2" />
                Quản lý
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/dashboard")}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Về Dashboard chính
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
          </>
        }
      />

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="space-y-8 py-8">
          <VotingPeriodStatus showDetails={true} />

          {hasErrors && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                  <div>
                    <CardTitle className="text-red-800">
                      Lỗi tải dữ liệu
                    </CardTitle>
                    <CardDescription className="text-red-700">
                      Có lỗi xảy ra khi tải dữ liệu voting. Vui lòng thử lại.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={handleRefresh}
                  variant="outline"
                  className="border-red-300 text-red-700"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Thử lại
                </Button>
              </CardContent>
            </Card>
          )}

          {!hasData && !loadingStatus && isAdmin && (
            <Card className="border-amber-200/60 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-950/10 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 shrink-0" />
                  <div>
                    <CardTitle className="text-amber-900 dark:text-amber-300 text-base font-semibold">
                      Hệ thống voting chưa được khởi tạo
                    </CardTitle>
                    <CardDescription className="text-amber-700/80 dark:text-amber-400/80 text-sm mt-1">
                      Chưa có dữ liệu cuộc thi. Vui lòng khởi tạo dữ liệu mẫu để
                      bắt đầu sử dụng hệ thống voting.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-4">
                  <Button
                    onClick={handleInitializeData}
                    disabled={isInitializing}
                    variant="outline"
                    className="bg-white dark:bg-slate-900 border-amber-500 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                  >
                    {isInitializing ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-700 dark:border-amber-400 border-t-transparent mr-2" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    {isInitializing
                      ? "Đang khởi tạo..."
                      : "Khởi tạo dữ liệu mẫu"}
                  </Button>
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    Sẽ tạo: 5 tiết mục, 5 giám khảo, cấu hình cuộc thi và điểm
                    mẫu.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard
              title="Tiết mục"
              value={acts?.length || 0}
              description="Tổng số tiết mục tham gia"
              icon={<Vote className="h-4.5 w-4.5" />}
            />
            <StatsCard
              title="Giám khảo"
              value={judges?.length || 0}
              description="Tổng số giám khảo được mời"
              icon={<Users className="h-4.5 w-4.5" />}
            />
            <StatsCard
              title="Điểm đã chấm"
              value={stats?.total_scores || 0}
              description={`Trên tổng số ${stats?.max_possible_scores || 0} lượt`}
              icon={<BarChart3 className="h-4.5 w-4.5" />}
            />
            <StatsCard
              title="Tiến độ"
              value={`${stats?.completion_rate || 0}%`}
              description="Hoàn thành chấm điểm"
              icon={<Trophy className="h-4.5 w-4.5" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-600" />
                      Bảng xếp hạng
                    </CardTitle>
                    <CardDescription>
                      Kết quả tính điểm theo thời gian thực
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/voting/results">
                      <Eye className="w-4 h-4 mr-2" />
                      Chi tiết
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingLeaderboard ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="h-12 bg-gray-100 rounded animate-pulse"
                      />
                    ))}
                  </div>
                ) : leaderboard && leaderboard.length > 0 ? (
                  <div className="space-y-3">
                    {leaderboard
                      .slice(0, 5)
                      .map((act: VoteActScoreSummary, index: number) => (
                        <div
                          key={act.act_id}
                          className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                            index === 0
                              ? "bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200 shadow-sm"
                              : index === 1
                                ? "bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200"
                                : index === 2
                                  ? "bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200"
                                  : "bg-gray-50/50 border-gray-100 hover:bg-gray-50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                index === 0
                                  ? "bg-yellow-500 text-white shadow-md"
                                  : index === 1
                                    ? "bg-gray-400 text-white"
                                    : index === 2
                                      ? "bg-orange-500 text-white"
                                      : "bg-blue-100 text-blue-600"
                              }`}
                            >
                              {index + 1}
                            </div>
                            <div>
                              <div className="font-medium text-sm">
                                {act.act_name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {act.judge_count} giám khảo • Performance
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-sm">
                              {act.average_score.toFixed(1)} điểm
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Trung bình
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Trophy className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <p className="font-medium">Chưa có kết quả bình chọn</p>
                    <p className="text-sm">Kết quả sẽ hiển thị khi có điểm</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Tiến độ giám khảo
                </CardTitle>
                <CardDescription>
                  Theo dõi tiến độ chấm điểm của từng giám khảo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingProgress ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="space-y-2">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                        <div className="h-2 bg-gray-100 rounded animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : (judgeProgress?.length ?? 0) > 0 ? (
                  <div className="space-y-4">
                    {judgeProgress
                      ?.slice(0, 6)
                      .map((judge: VoteJudgeScoringProgress) => (
                        <div key={judge.judge_id} className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {judge.judge_name}
                              </span>
                              <Badge
                                variant={
                                  judge.completion_percentage === 100
                                    ? "default"
                                    : "secondary"
                                }
                                className="text-xs"
                              >
                                {judge.scored_acts}/{judge.total_acts}
                              </Badge>
                            </div>
                            <span
                              className={`font-medium ${
                                judge.completion_percentage === 100
                                  ? "text-green-600"
                                  : judge.completion_percentage > 50
                                    ? "text-blue-600"
                                    : "text-orange-600"
                              }`}
                            >
                              {judge.completion_percentage}%
                            </span>
                          </div>
                          <Progress
                            value={judge.completion_percentage}
                            className="h-2"
                          />
                        </div>
                      ))}

                    {(judgeProgress?.length ?? 0) > 6 && (
                      <div className="text-center pt-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link to="/voting/admin">
                            Xem tất cả ({judgeProgress?.length})
                          </Link>
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <p className="font-medium">Chưa có giám khảo nào</p>
                    {isAdmin && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        asChild
                      >
                        <Link to="/voting/admin">
                          <Plus className="w-4 h-4 mr-2" />
                          Thêm giám khảo
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {isAdmin && hasData && (
            <Card>
              <CardHeader>
                <CardTitle>Quản lý nhanh</CardTitle>
                <CardDescription>
                  Các chức năng quản lý thường dùng
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button
                    variant="outline"
                    asChild
                    className="h-auto flex-col p-4"
                  >
                    <Link to="/voting/admin">
                      <Settings className="w-6 h-6 mb-2" />
                      <span>Cấu hình</span>
                    </Link>
                  </Button>

                  <Button
                    variant="outline"
                    asChild
                    className="h-auto flex-col p-4"
                  >
                    <Link to="/voting/results">
                      <BarChart3 className="w-6 h-6 mb-2" />
                      <span>Kết quả</span>
                    </Link>
                  </Button>

                  <Button
                    variant="outline"
                    asChild
                    className="h-auto flex-col p-4"
                  >
                    <Link to="/voting/judges">
                      <Users className="w-6 h-6 mb-2" />
                      <span>Giám khảo</span>
                    </Link>
                  </Button>

                  <Button
                    variant="outline"
                    asChild
                    className="h-auto flex-col p-4"
                  >
                    <Link to="/voting/acts">
                      <Vote className="w-6 h-6 mb-2" />
                      <span>Tiết mục</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {hasData && !isAdmin && (
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="py-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-green-900">
                      Hệ thống hoạt động tốt
                    </h3>
                    <p className="text-sm text-green-700 mt-1">
                      Voting system đang chạy bình thường. Bạn có thể xem kết
                      quả và theo dõi tiến độ.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImprovedVotingDashboard;
