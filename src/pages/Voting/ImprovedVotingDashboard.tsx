import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Progress } from "../../components/ui/progress";
import { Link, useNavigate } from "react-router-dom";
import { 
  Trophy, Users, Vote, BarChart3, Settings, Eye, Plus, 
  AlertTriangle, CheckCircle, RefreshCw
} from "lucide-react";
import { usePermissions } from "../../hooks/usePermissions";
import { VoteActService } from "../../services/voting/voteActService";
import { VoteJudgeService } from "../../services/voting/voteJudgeService";
import { VoteScoringService } from "../../services/voting/voteScoringService";
import { VotingPeriodStatus } from "../../components/voting/VotingPeriodStatus";
import { VoteDataInitializer } from "../../services/voting/voteDataInitializer";
import { useToast } from "../../hooks/use-toast";
import { HeaderActionButton, HeaderActionButtonGroup } from "../../components/ui/header-action-button";
import type { VoteActScoreSummary, VoteJudgeScoringProgress, VoteAct, VoteJudge } from "../../types/voting";

const ImprovedVotingDashboard: React.FC = () => {
  const { can } = usePermissions();
  const { toast } = useToast();
  const isAdmin = can.canManageVoteShow();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const navigate = useNavigate();

  React.useEffect(() => {
    document.title = "Voting Dashboard - HR Management";
    const meta = document.querySelector('meta[name="description"]') || document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute("content", "Voting system dashboard with leaderboard and statistics");
    document.head.appendChild(meta);
  }, []);

  const { data: leaderboard, isLoading: loadingLeaderboard, error: leaderboardError } = useQuery<VoteActScoreSummary[]>({
    queryKey: ["vote_leaderboard", refreshKey],
    queryFn: VoteActService.getLeaderboard,
    retry: 2,
    retryDelay: 1000
  });

  const { data: stats, isLoading: loadingStats, error: statsError } = useQuery<{ total_scores: number; max_possible_scores: number; completion_rate: number; }>({
    queryKey: ["vote_stats", refreshKey],
    queryFn: VoteScoringService.getScoringStats,
    retry: 2,
    retryDelay: 1000
  });

  const { data: judgeProgress, isLoading: loadingProgress, error: progressError } = useQuery<VoteJudgeScoringProgress[]>({
    queryKey: ["judge_progress", refreshKey],
    queryFn: VoteScoringService.getJudgeScoringProgress,
    retry: 2,
    retryDelay: 1000
  });

  const { data: acts, isLoading: loadingActs, error: actsError } = useQuery<VoteAct[]>({
    queryKey: ["vote_acts_count", refreshKey],
    queryFn: VoteActService.fetchAll,
    retry: 2,
    retryDelay: 1000
  });

  const { data: judges, isLoading: loadingJudges, error: judgesError } = useQuery<VoteJudge[]>({
    queryKey: ["vote_judges_count", refreshKey],
    queryFn: VoteJudgeService.fetchAll,
    retry: 2,
    retryDelay: 1000
  });

  const { data: dataStatus, isLoading: loadingStatus } = useQuery<{ hasSettings: boolean; actsCount: number; judgesCount: number; scoresCount: number; }>({
    queryKey: ["voting_data_status", refreshKey],
    queryFn: VoteDataInitializer.checkVotingDataStatus,
    retry: 1
  });

  const hasData = dataStatus?.hasSettings && 
                  dataStatus?.actsCount > 0 && 
                  dataStatus?.judgesCount > 0;
  
  const hasErrors = leaderboardError || statsError || progressError || actsError || judgesError;

  const handleInitializeData = async () => {
    setIsInitializing(true);
    try {
      const result = await VoteDataInitializer.initializeVotingData();
      
      if (result.success) {
        toast({
          title: "Khởi tạo thành công",
          description: result.message,
        });
        
        setRefreshKey(prev => prev + 1);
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
        description: `Không thể khởi tạo dữ liệu: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    toast({
      title: "Đang làm mới",
      description: "Cập nhật dữ liệu mới nhất...",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50">
      <header className="bg-gradient-to-r from-white via-gray-50 to-red-50 border-b border-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <div className="rounded-2xl p-6 bg-white border border-gray-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Trophy className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-red-700">
                    Improved Voting Dashboard
                  </h1>
                  <p className="text-gray-600 text-sm mt-1">
                    Kết quả bình chọn và thống kê real-time
                  </p>
                </div>
              </div>
              <HeaderActionButtonGroup>
                {isAdmin && (
                  <HeaderActionButton icon={Settings} onClick={() => navigate("/voting/admin")}>Quản lý</HeaderActionButton>
                )}
                <HeaderActionButton icon={BarChart3} onClick={() => navigate("/dashboard")}>Về Dashboard chính</HeaderActionButton>
                <HeaderActionButton icon={RefreshCw} onClick={handleRefresh}>Làm mới</HeaderActionButton>
              </HeaderActionButtonGroup>
            </div>
          </div>
        </div>
      </header>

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
                <Button onClick={handleRefresh} variant="outline" className="border-red-300 text-red-700">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Thử lại
                </Button>
              </CardContent>
            </Card>
          )}

          {!hasData && !loadingStatus && isAdmin && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-yellow-600" />
                  <div>
                    <CardTitle className="text-yellow-800">
                      Hệ thống voting chưa được khởi tạo
                    </CardTitle>
                    <CardDescription className="text-yellow-700">
                      Chưa có dữ liệu cuộc thi. Khởi tạo dữ liệu mẫu để bắt đầu sử dụng hệ thống voting.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Button 
                    onClick={handleInitializeData}
                    disabled={isInitializing}
                    className="bg-yellow-600 hover:bg-yellow-700"
                  >
                    {isInitializing ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    {isInitializing ? "Đang khởi tạo..." : "Khởi tạo dữ liệu mẫu"}
                  </Button>
                  <p className="text-sm text-yellow-700">
                    Sẽ tạo: 5 tiết mục, 5 giám khảo, cài đặt cuộc thi và dữ liệu điểm mẫu
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">Tiết mục</h3>
                    <p className="text-sm text-muted-foreground">Tổng số tiết mục</p>
                  </div>
                  <div className="text-xl font-bold">{acts?.length || 0}</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">Giám khảo</h3>
                    <p className="text-sm text-muted-foreground">Tổng số giám khảo</p>
                  </div>
                  <div className="text-xl font-bold">{judges?.length || 0}</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">Điểm đã chấm</h3>
                    <p className="text-sm text-muted-foreground">Trên tổng {stats?.max_possible_scores || 0} điểm</p>
                  </div>
                  <div className="text-xl font-bold">{stats?.total_scores || 0}</div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">Tiến độ</h3>
                    <p className="text-sm text-muted-foreground">Hoàn thành chấm điểm</p>
                  </div>
                  <div className="text-xl font-bold">{`${stats?.completion_rate || 0}%`}</div>
                </div>
              </CardContent>
            </Card>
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
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
                    ))}
                  </div>
                ) : leaderboard && leaderboard.length > 0 ? (
                  <div className="space-y-3">
                    {leaderboard.slice(0, 5).map((act: VoteActScoreSummary, index: number) => (
                      <div
                        key={act.act_id}
                        className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                          index === 0 
                            ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200 shadow-sm' 
                            : index === 1 
                            ? 'bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200'
                            : index === 2
                            ? 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200'
                            : 'bg-gray-50/50 border-gray-100 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                            index === 0 
                              ? 'bg-yellow-500 text-white shadow-md' 
                              : index === 1 
                              ? 'bg-gray-400 text-white'
                              : index === 2
                              ? 'bg-orange-500 text-white'
                              : 'bg-blue-100 text-blue-600'
                          }`}>
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{act.act_name}</div>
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
                    {[1, 2, 3].map(i => (
                      <div key={i} className="space-y-2">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                        <div className="h-2 bg-gray-100 rounded animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : judgeProgress?.length > 0 ? (
                  <div className="space-y-4">
                    {judgeProgress?.slice(0, 6).map((judge: VoteJudgeScoringProgress) => (
                      <div key={judge.judge_id} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{judge.judge_name}</span>
                            <Badge 
                              variant={judge.completion_percentage === 100 ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {judge.scored_acts}/{judge.total_acts}
                            </Badge>
                          </div>
                          <span className={`font-medium ${
                            judge.completion_percentage === 100 
                              ? 'text-green-600' 
                              : judge.completion_percentage > 50 
                              ? 'text-blue-600' 
                              : 'text-orange-600'
                          }`}>
                            {judge.completion_percentage}%
                          </span>
                        </div>
                        <Progress 
                          value={judge.completion_percentage} 
                          className="h-2"
                        />
                      </div>
                    ))}
                    
                    {judgeProgress?.length > 6 && (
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
                      <Button variant="outline" size="sm" className="mt-2" asChild>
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
                  <Button variant="outline" asChild className="h-auto flex-col p-4">
                    <Link to="/voting/admin">
                      <Settings className="w-6 h-6 mb-2" />
                      <span>Cấu hình</span>
                    </Link>
                  </Button>
                  
                  <Button variant="outline" asChild className="h-auto flex-col p-4">
                    <Link to="/voting/results">
                      <BarChart3 className="w-6 h-6 mb-2" />
                      <span>Kết quả</span>
                    </Link>
                  </Button>
                  
                  <Button variant="outline" asChild className="h-auto flex-col p-4">
                    <Link to="/voting/judges">
                      <Users className="w-6 h-6 mb-2" />
                      <span>Giám khảo</span>
                    </Link>
                  </Button>
                  
                  <Button variant="outline" asChild className="h-auto flex-col p-4">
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
                    <h3 className="font-medium text-green-900">Hệ thống hoạt động tốt</h3>
                    <p className="text-sm text-green-700 mt-1">
                      Voting system đang chạy bình thường. Bạn có thể xem kết quả và theo dõi tiến độ.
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