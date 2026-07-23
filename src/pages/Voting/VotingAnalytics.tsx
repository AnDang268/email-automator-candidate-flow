import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  Users,
  Trophy,
  Eye,
  Download,
  RefreshCw,
  Activity,
  Target,
  Star,
  Clock,
} from "lucide-react";
import { usePermissions } from "@/hooks/usePermissions";
import { VoteScoringService } from "@/services/voting/voteScoringService";
import { VoteExportService } from "@/services/voting/voteExportService";
import { useToast } from "@/hooks/use-toast";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
} from "@/components/ui/responsive-layout";

const VotingAnalytics: React.FC = () => {
  // Removed unused user variable
  const { can } = usePermissions();
  const { toast } = useToast();
  const isAdmin = can.canManageVoteShow();

  const [refreshKey, setRefreshKey] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  // Set page metadata
  React.useEffect(() => {
    document.title = "Voting Analytics - Thống kê và Phân tích";
    const meta =
      document.querySelector('meta[name="description"]') ||
      document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute(
      "content",
      "Analytics and detailed statistics for voting system",
    );
    document.head.appendChild(meta);
  }, []);

  // Fetch analytics data with error handling
  const {
    data: stats,
    isLoading: loadingStats,
    error: statsError,
  } = useQuery({
    queryKey: ["vote_analytics_stats", refreshKey],
    queryFn: async () => {
      try {
        const result = await VoteScoringService.getScoringStats();
        return result;
      } catch (error) {
        console.warn("VoteScoringService error, using fallback:", error);
        // Return fallback data structure that matches expected format
        return {
          total_acts: 0,
          total_judges: 0,
          total_scores: 0,
          completion_rate: 0,
          max_possible_scores: 0,
          status: "error",
          error_message:
            error instanceof Error ? error.message : "Unknown error",
        };
      }
    },
    retry: false, // Don't retry on error to avoid spam
    refetchInterval: 60000,
  });

  const { data: judgeProgress, isLoading: loadingProgress } = useQuery({
    queryKey: ["judge_analytics_progress", refreshKey],
    queryFn: async () => {
      try {
        const result = await VoteScoringService.getJudgeScoringProgress();
        return result;
      } catch (error) {
        console.warn("JudgeScoringProgress error, using fallback:", error);
        return [];
      }
    },
    retry: false, // Don't retry on error to avoid spam
    refetchInterval: 60000,
  });

  const { data: leaderboard, isLoading: loadingLeaderboard } = useQuery({
    queryKey: ["analytics_leaderboard", refreshKey],
    queryFn: async () => {
      try {
        const result = await VoteScoringService.getDetailedLeaderboard();
        return result;
      } catch (error) {
        console.warn("Leaderboard error, using fallback:", error);
        return [];
      }
    },
    retry: false, // Don't retry on error to avoid spam
    refetchInterval: 60000,
  });

  const { data: exportData, isLoading: loadingExport } = useQuery({
    queryKey: ["analytics_export_data", refreshKey],
    queryFn: async () => {
      try {
        const result = await VoteScoringService.exportScoringData();
        return result;
      } catch (error) {
        console.warn("Export data error, using fallback:", error);
        return null;
      }
    },
    retry: false, // Don't retry on error to avoid spam
    enabled: isAdmin,
  });

  // Refresh data
  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    toast({
      title: "Đã làm mới",
      description: "Dữ liệu analytics đã được cập nhật",
    });
  };

  // Export analytics data
  const handleExport = async (format: "json" | "csv" | "excel") => {
    if (!isAdmin) {
      toast({
        title: "Không có quyền",
        description: "Bạn cần quyền quản trị để xuất dữ liệu",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsExporting(true);

      switch (format) {
        case "json":
          await VoteExportService.exportResultsToJSON?.("voting-analytics");
          break;
        case "csv":
          await VoteExportService.exportResultsToCSV?.("voting-analytics");
          break;
        case "excel":
          await VoteExportService.exportComprehensiveReport?.(
            "voting-analytics",
          );
          break;
      }

      toast({
        title: "Xuất thành công",
        description: `Đã xuất dữ liệu analytics ra file ${format.toUpperCase()}`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Lỗi xuất dữ liệu",
        description: "Không thể xuất file. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Calculate analytics metrics
  const averageScore =
    leaderboard && leaderboard.length > 0
      ? leaderboard.reduce((sum, act) => sum + act.average_score, 0) /
        leaderboard.length
      : 0;

  const topPerformingAct =
    leaderboard && leaderboard.length > 0 ? leaderboard[0] : null;

  const completionRate = stats?.completion_rate || 0;

  const mostActiveJudge =
    judgeProgress && judgeProgress.length > 0
      ? judgeProgress.reduce((max, judge) =>
          judge.completion_percentage > max.completion_percentage ? judge : max,
        )
      : null;

  const isLoading = loadingStats || loadingProgress || loadingLeaderboard;

  // Show error state if there's a critical error and no fallback data
  const hasSystemError =
    (stats?.status === "error" && stats?.error_message?.includes("relation")) ||
    statsError;

  if (hasSystemError && !stats) {
    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
        <PageHeader
          title="Voting Analytics"
          description="Hệ thống đang được thiết lập"
          badge="SETUP"
        />
        <ResponsiveContainer>
          <Card className="mt-8">
            <CardContent className="pt-6 text-center">
              <Activity className="mx-auto h-12 w-12 text-amber-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                Hệ thống Voting chưa sẵn sàng
              </h3>
              <p className="text-muted-foreground mb-4">
                Các bảng dữ liệu voting chưa được tạo. Vui lòng liên hệ quản trị
                viên để thiết lập hệ thống.
              </p>
              <Button
                onClick={handleRefresh}
                variant="outline"
                className="mt-4"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Kiểm tra lại
              </Button>
            </CardContent>
          </Card>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Voting Analytics"
        description="Thống kê và phân tích chi tiết hệ thống voting"
        badge="ANALYTICS"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Voting", href: "/voting" },
          { label: "Analytics", href: "/voting/analytics" },
        ]}
        actions={
          <div className="flex gap-2">
            <Button
              onClick={handleRefresh}
              variant="secondary"
              disabled={isLoading}
              className="header-button-secondary font-medium shadow-sm"
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
              />
              <span className="font-medium">Làm mới</span>
            </Button>
            {isAdmin && (
              <Button
                onClick={() => handleExport("excel")}
                disabled={isExporting || !exportData}
                variant="outline"
                className="header-button-outline font-medium shadow-sm"
              >
                <Download className="w-4 h-4 mr-2" />
                <span className="font-medium">
                  {isExporting ? "Đang xuất..." : "Xuất Excel"}
                </span>
              </Button>
            )}
          </div>
        }
      />

      <ResponsiveContainer>
        <div className="space-y-8 py-8">
          {/* Key Metrics */}
          <ResponsiveGrid cols={{ base: 1, sm: 2, lg: 4 }} gap="gap-4">
            <StatsCard
              title="Tổng tiết mục"
              value={stats?.total_acts ?? 0}
              description="Số tiết mục tham gia"
              icon={<Trophy className="h-4 w-4" />}
              loading={isLoading}
              trend={
                stats?.total_acts && stats.total_acts > 0 ? "up" : undefined
              }
            />
            <StatsCard
              title="Tổng giám khảo"
              value={stats?.total_judges ?? 0}
              description="Số giám khảo tham gia"
              icon={<Users className="h-4 w-4" />}
              loading={isLoading}
              trend={
                stats?.total_judges && stats.total_judges > 0 ? "up" : undefined
              }
            />
            <StatsCard
              title="Điểm trung bình"
              value={averageScore.toFixed(1)}
              description="Điểm TB toàn hệ thống"
              icon={<Star className="h-4 w-4" />}
              loading={isLoading}
              trend={averageScore > 50 ? "up" : "down"}
            />
            <StatsCard
              title="Tỷ lệ hoàn thành"
              value={`${completionRate}%`}
              description="Tiến độ chấm điểm"
              icon={<Target className="h-4 w-4" />}
              loading={isLoading}
              trend={
                completionRate > 75
                  ? "up"
                  : completionRate > 50
                    ? "stable"
                    : "down"
              }
            />
          </ResponsiveGrid>

          {/* Analytics Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 gap-1">
              <TabsTrigger value="overview" className="text-xs sm:text-sm">
                Tổng quan
              </TabsTrigger>
              <TabsTrigger value="performance" className="text-xs sm:text-sm">
                Hiệu suất
              </TabsTrigger>
              <TabsTrigger value="judges" className="text-xs sm:text-sm">
                Giám khảo
              </TabsTrigger>
              <TabsTrigger value="export" className="text-xs sm:text-sm">
                Xuất dữ liệu
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="mt-6">
              <ResponsiveGrid cols={{ base: 1, lg: 2 }}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-600" />
                      Top 5 Tiết mục
                    </CardTitle>
                    <CardDescription>
                      Xếp hạng theo điểm trung bình
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingLeaderboard ? (
                      <div className="space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between py-2"
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <div className="h-6 w-12 bg-muted rounded animate-pulse" />
                              <div className="space-y-2 flex-1">
                                <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
                                <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
                              </div>
                            </div>
                            <div className="text-right space-y-1">
                              <div className="h-5 w-12 bg-muted rounded animate-pulse" />
                              <div className="h-3 w-16 bg-muted rounded animate-pulse" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : leaderboard && leaderboard.length > 0 ? (
                      <div className="space-y-4">
                        {leaderboard.slice(0, 5).map((act, index) => (
                          <div
                            key={act.act_id}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <Badge
                                variant={index === 0 ? "default" : "secondary"}
                              >
                                #{index + 1}
                              </Badge>
                              <div>
                                <p className="font-medium">{act.act_name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {act.judge_count} giám khảo đã chấm
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-lg">
                                {act.average_score.toFixed(1)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                điểm TB
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        Chưa có dữ liệu xếp hạng
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-blue-600" />
                      Thống kê tổng quan
                    </CardTitle>
                    <CardDescription>
                      Tình hình chung của hệ thống
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Tổng số điểm đã chấm</span>
                      <Badge variant="outline">
                        {stats?.total_scores || 0}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Tối đa có thể chấm</span>
                      <Badge variant="outline">
                        {stats?.max_possible_scores || 0}
                      </Badge>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span>Tiến độ hoàn thành</span>
                        <span className="font-bold">{completionRate}%</span>
                      </div>
                      <Progress value={completionRate} className="h-2" />
                    </div>
                    {topPerformingAct && (
                      <div className="mt-4 p-3 bg-yellow-50 rounded-lg border">
                        <p className="font-medium text-yellow-800">
                          🏆 Tiết mục dẫn đầu
                        </p>
                        <p className="text-sm text-yellow-700">
                          {topPerformingAct.act_name}
                        </p>
                        <p className="text-xs text-yellow-600">
                          {topPerformingAct.average_score.toFixed(1)} điểm TB
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </ResponsiveGrid>
            </TabsContent>

            {/* Performance Tab */}
            <TabsContent value="performance" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    Phân tích hiệu suất
                  </CardTitle>
                  <CardDescription>
                    Chi tiết về hiệu suất các tiết mục
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingLeaderboard ? (
                    <div className="text-center py-8">
                      <Activity className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">
                        Đang tải dữ liệu hiệu suất...
                      </p>
                    </div>
                  ) : leaderboard && leaderboard.length > 0 ? (
                    <div className="space-y-4">
                      {leaderboard.map((act, index) => (
                        <div key={act.act_id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold">{act.act_name}</h4>
                            <Badge
                              variant={index < 3 ? "default" : "secondary"}
                            >
                              Hạng {index + 1}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">
                                Điểm trung bình
                              </p>
                              <p className="font-bold text-lg">
                                {act.average_score.toFixed(1)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Tổng điểm</p>
                              <p className="font-bold">
                                {act.total_score.toFixed(1)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">
                                Số giám khảo
                              </p>
                              <p className="font-bold">{act.judge_count}</p>
                            </div>
                          </div>
                          <div className="mt-2">
                            <Progress
                              value={(act.average_score / 100) * 100}
                              className="h-2"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      Chưa có dữ liệu hiệu suất
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Judges Tab */}
            <TabsContent value="judges" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    Tiến độ giám khảo
                  </CardTitle>
                  <CardDescription>
                    Theo dõi tiến độ chấm điểm của từng giám khảo
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingProgress ? (
                    <div className="text-center py-8">
                      <Users className="h-8 w-8 animate-pulse mx-auto text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">
                        Đang tải tiến độ giám khảo...
                      </p>
                    </div>
                  ) : judgeProgress && judgeProgress.length > 0 ? (
                    <div className="space-y-4">
                      {mostActiveJudge && (
                        <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            👑 Giám khảo tích cực nhất
                          </p>
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            {mostActiveJudge.judge_name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {mostActiveJudge.completion_percentage}% hoàn thành
                          </p>
                        </div>
                      )}
                      {judgeProgress.map((judge) => (
                        <div
                          key={judge.judge_id}
                          className="border rounded-lg p-4"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold">
                              {judge.judge_name}
                            </h4>
                            <Badge
                              variant={
                                judge.completion_percentage >= 80
                                  ? "default"
                                  : judge.completion_percentage >= 50
                                    ? "secondary"
                                    : "destructive"
                              }
                            >
                              {judge.completion_percentage}%
                            </Badge>
                          </div>
                          <div className="flex justify-between text-sm text-muted-foreground mb-2">
                            <span>
                              Đã chấm: {judge.scored_acts}/{judge.total_acts}
                            </span>
                            <span>
                              {judge.completion_percentage}% hoàn thành
                            </span>
                          </div>
                          <Progress
                            value={judge.completion_percentage}
                            className="h-2"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      Chưa có dữ liệu giám khảo
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Export Tab */}
            <TabsContent value="export" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5 text-primary" />
                    Xuất dữ liệu Analytics
                  </CardTitle>
                  <CardDescription>
                    Xuất báo cáo và dữ liệu phân tích ra các định dạng khác nhau
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!isAdmin ? (
                    <div className="text-center py-8">
                      <Eye className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">
                        Bạn cần quyền quản trị để xuất dữ liệu
                      </p>
                    </div>
                  ) : loadingExport ? (
                    <div className="text-center py-8">
                      <Download className="h-8 w-8 animate-pulse mx-auto text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">
                        Đang chuẩn bị dữ liệu xuất...
                      </p>
                    </div>
                  ) : exportData && exportData.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <Button
                          onClick={() => handleExport("excel")}
                          disabled={isExporting}
                          className="h-16 sm:h-20 flex-col"
                        >
                          <Download className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                          <span className="text-sm">Xuất Excel</span>
                        </Button>
                        <Button
                          onClick={() => handleExport("csv")}
                          disabled={isExporting}
                          variant="outline"
                          className="h-16 sm:h-20 flex-col"
                        >
                          <Download className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                          <span className="text-sm">Xuất CSV</span>
                        </Button>
                        <Button
                          onClick={() => handleExport("json")}
                          disabled={isExporting}
                          variant="outline"
                          className="h-16 sm:h-20 flex-col sm:col-span-2 lg:col-span-1"
                        >
                          <Download className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                          <span className="text-sm">Xuất JSON</span>
                        </Button>
                      </div>
                      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium text-blue-800 mb-2">
                          Thông tin dữ liệu
                        </h4>
                        <div className="text-sm text-blue-700 space-y-1">
                          <p>• Tổng số records: {exportData.length}</p>
                          <p>
                            • Bao gồm: Điểm chi tiết, thông tin giám khảo, tiêu
                            chí chấm
                          </p>
                          <p>
                            • Định dạng: Dữ liệu thô và điểm số đã tính toán
                          </p>
                          <p>• Cập nhật: Thời gian thực</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">
                        Chưa có dữ liệu để xuất. Vui lòng đợi khi có điểm số
                        được chấm.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </ResponsiveContainer>
    </div>
  );
};

export default VotingAnalytics;
