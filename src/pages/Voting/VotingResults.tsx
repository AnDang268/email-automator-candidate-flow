import React from "react";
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
import { Separator } from "../../components/ui/separator";
import { Link } from "react-router-dom";
import {
  Trophy,
  Star,
  BarChart3,
  ArrowLeft,
  Medal,
  Crown,
  Download,
  FileText,
  FileSpreadsheet,
  FileJson,
  TrendingUp,
} from "lucide-react";
import { VoteScoringService } from "../../services/voting/voteScoringService";
import { usePermissions } from "../../hooks/usePermissions";
import { VoteExportService } from "../../services/voting/voteExportService";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { PageHeader } from "../../components/ui/responsive-layout";
import type { VoteActScoreSummary } from "../../types/voting";

const VotingResults: React.FC = () => {
  // Removed unused user variable
  const { can } = usePermissions();

  // Export state
  const [isExporting, setIsExporting] = React.useState(false);

  // Set page metadata
  React.useEffect(() => {
    document.title = "Kết quả Voting - Bảng xếp hạng";
    const meta =
      document.querySelector('meta[name="description"]') ||
      document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute(
      "content",
      "Kết quả bình chọn chi tiết với bảng xếp hạng và thống kê theo từng tiêu chí",
    );
    document.head.appendChild(meta);
  }, []);

  // Fetch detailed leaderboard
  const {
    data: leaderboard,
    isLoading: loadingLeaderboard,
    error,
  } = useQuery<VoteActScoreSummary[]>({
    queryKey: ["detailed_leaderboard"],
    queryFn: VoteScoringService.getDetailedLeaderboard,
    refetchInterval: 30000, // Refresh every 30 seconds for live results
  });

  // Fetch statistics
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ["scoring_stats"],
    queryFn: VoteScoringService.getScoringStats,
    refetchInterval: 30000,
  });

  // Get rank medal/icon
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-amber-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-slate-400" />;
      case 3:
        return <Medal className="w-6 h-6 text-amber-700" />;
      default:
        return (
          <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center text-sm font-bold num">
            {rank}
          </div>
        );
    }
  };

  const getRankClass = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-white dark:bg-slate-900 border-amber-400 dark:border-amber-500/50 shadow-sm";
      case 2:
        return "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700/50";
      case 3:
        return "bg-white dark:bg-slate-900 border-amber-700/40 dark:border-amber-800/40";
      default:
        return "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800";
    }
  };

  // Export handlers
  const handleExport = async (
    type: "csv" | "detailed" | "progress" | "comprehensive" | "json",
  ) => {
    if (isExporting) return;

    setIsExporting(true);
    const contestName = "Cuoc_thi_tai_nang";

    try {
      switch (type) {
        case "csv":
          await VoteExportService.exportResultsToCSV(contestName);
          toast.success("Đã xuất kết quả CSV thành công");
          break;
        case "detailed":
          await VoteExportService.exportDetailedScoringToCSV(contestName);
          toast.success("Đã xuất bảng điểm chi tiết CSV");
          break;
        case "progress":
          await VoteExportService.exportJudgeProgressToCSV(contestName);
          toast.success("Đã xuất báo cáo tiến độ CSV");
          break;
        case "comprehensive":
          await VoteExportService.exportComprehensiveReport(contestName);
          toast.success("Đã xuất báo cáo tổng hợp CSV");
          break;
        case "json":
          await VoteExportService.exportResultsToJSON(contestName);
          toast.success("Đã xuất dữ liệu JSON");
          break;
      }
    } catch (error) {
      console.error("Export error:", error);
      toast.error(
        `Lỗi xuất dữ liệu: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-8 text-center">
              <div className="text-red-600 mb-4">
                <BarChart3 className="w-12 h-12 mx-auto mb-2" />
                <h3 className="text-lg font-medium">Không thể tải kết quả</h3>
                <p className="text-sm">{(error as Error).message}</p>
              </div>
              <Button variant="outline" asChild>
                <Link to="/voting">Về Dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Kết quả Voting"
        description="Bảng xếp hạng chi tiết theo thời gian thực"
        badge="RESULTS"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Voting", href: "/voting" },
          { label: "Kết quả", href: "/voting/results" },
        ]}
        actions={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  disabled={isExporting}
                  className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {isExporting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                      Đang xuất...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Xuất dữ liệu
                    </>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Xuất kết quả</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleExport("csv")}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Kết quả CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport("detailed")}
                  className="cursor-pointer"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Bảng điểm chi tiết CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport("progress")}
                  className="cursor-pointer"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Tiến độ giám khảo CSV
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleExport("comprehensive")}
                  className="cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Báo cáo tổng hợp CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport("json")}
                  className="cursor-pointer"
                >
                  <FileJson className="w-4 h-4 mr-2" />
                  Dữ liệu JSON (API)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              asChild
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Link to="/voting">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Về Dashboard
              </Link>
            </Button>
            {can.canManageVoteShow() && (
              <Button
                variant="outline"
                asChild
                className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Link to="/voting/admin">Quản lý</Link>
              </Button>
            )}
          </>
        }
      />

      <main className="container mx-auto px-4 py-8 space-y-8 max-w-6xl">
        {/* Statistics Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="py-4 text-center">
              <div className="text-2xl font-bold text-primary num">
                {loadingStats ? "..." : stats?.total_acts || 0}
              </div>
              <div className="text-sm text-muted-foreground">Tiết mục</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-4 text-center">
              <div className="text-2xl font-bold text-primary num">
                {loadingStats ? "..." : stats?.total_judges || 0}
              </div>
              <div className="text-sm text-muted-foreground">Giám khảo</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-4 text-center">
              <div className="text-2xl font-bold text-primary num">
                {loadingStats ? "..." : stats?.total_scores || 0}
              </div>
              <div className="text-sm text-muted-foreground">Điểm đã chấm</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-4 text-center">
              <div className="text-2xl font-bold text-success num">
                {loadingStats ? "..." : stats?.completion_rate || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Hoàn thành</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Leaderboard */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-yellow-600" />
                  Bảng xếp hạng chính thức
                </CardTitle>
                <CardDescription>
                  Kết quả được cập nhật theo thời gian thực dựa trên điểm trung
                  bình
                </CardDescription>
              </div>
              <Badge variant="secondary" className="text-xs">
                Cập nhật: {new Date().toLocaleTimeString("vi-VN")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {loadingLeaderboard ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-16 bg-gray-100 rounded animate-pulse"
                  />
                ))}
              </div>
            ) : leaderboard && leaderboard.length > 0 ? (
              <div className="space-y-4">
                {leaderboard.map((act: VoteActScoreSummary, index: number) => {
                  const rank = index + 1;
                  return (
                    <div
                      key={act.act_id}
                      className={`p-4 rounded-xl border-2 ${getRankClass(rank)}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-4">
                          {getRankIcon(rank)}
                          <div>
                            <h3 className="font-bold text-lg">
                              {act.act_name}
                            </h3>
                            {act.act_description && (
                              <p className="text-sm text-muted-foreground">
                                {act.act_description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className={`text-2xl font-bold num ${
                              rank === 1
                                ? "text-amber-600"
                                : rank === 2
                                  ? "text-slate-600"
                                  : rank === 3
                                    ? "text-amber-800"
                                    : "text-primary"
                            }`}
                          >
                            {act.average_score.toFixed(1)}
                          </div>
                          <div className="text-sm text-muted-foreground num">
                            {act.judge_count} giám khảo
                          </div>
                        </div>
                      </div>

                      {/* Individual Judge Scores */}
                      {act.scores && act.scores.length > 0 && (
                        <div className="mt-3">
                          <div className="text-xs text-muted-foreground mb-2 font-medium">
                            Điểm từ từng giám khảo:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {act.scores.map((score, scoreIndex: number) => (
                              <Badge
                                key={scoreIndex}
                                variant="outline"
                                className="text-xs"
                              >
                                {score.judge_name}: {score.score.toFixed(1)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                          <span>Tiến độ chấm điểm</span>
                          <span>
                            {act.judge_count}/{stats?.total_judges || 0} giám
                            khảo
                          </span>
                        </div>
                        <Progress
                          value={
                            stats?.total_judges
                              ? (act.judge_count / stats.total_judges) * 100
                              : 0
                          }
                          className="h-2"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Trophy className="mx-auto h-16 w-16 mb-6 opacity-50" />
                <h3 className="text-lg font-medium mb-2">Chưa có kết quả</h3>
                <p className="text-sm mb-4">
                  Kết quả sẽ hiển thị khi các giám khảo bắt đầu chấm điểm
                </p>
                {can.canManageVoteShow() && (
                  <Button variant="outline" asChild>
                    <Link to="/voting/admin">
                      <Star className="w-4 h-4 mr-2" />
                      Thiết lập hệ thống
                    </Link>
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Additional Statistics */}
        {leaderboard && leaderboard.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top Performers */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-600" />
                  Top 3 Xuất sắc
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {leaderboard
                    .slice(0, 3)
                    .map((act: VoteActScoreSummary, index: number) => (
                      <div
                        key={act.act_id}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          {getRankIcon(index + 1)}
                          <span className="font-medium">{act.act_name}</span>
                        </div>
                        <Badge variant="outline">
                          {act.average_score.toFixed(1)} điểm
                        </Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* Competition Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  Thống kê cuộc thi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Điểm cao nhất:</span>
                  <span className="font-bold text-green-600">
                    {leaderboard[0]?.average_score.toFixed(1) || "0"} điểm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Điểm thấp nhất:</span>
                  <span className="font-medium">
                    {leaderboard[leaderboard.length - 1]?.average_score.toFixed(
                      1,
                    ) || "0"}{" "}
                    điểm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Điểm trung bình:
                  </span>
                  <span className="font-medium">
                    {leaderboard.length > 0
                      ? (
                          leaderboard.reduce(
                            (sum: number, act: VoteActScoreSummary) =>
                              sum + act.average_score,
                            0,
                          ) / leaderboard.length
                        ).toFixed(1)
                      : "0"}{" "}
                    điểm
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Tổng số tiết mục:
                  </span>
                  <span className="font-bold">{leaderboard.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Live Update Notice */}
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Kết quả cập nhật trực tiếp
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  Bảng xếp hạng được cập nhật tự động mỗi 30 giây khi có điểm
                  mới
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default VotingResults;
