/**
 * Analytics Dashboard Page
 *
 * Displays comprehensive recruitment analytics using pre-built SQL functions:
 * - Recruitment funnel (pass rate by stage)
 * - Evaluator performance comparison (HR vs Interviewer)
 * - Rejection analysis (why candidates fail)
 * - Candidate quality by source (ROI by recruitment channel)
 *
 * Leverages existing SQL analytics functions from:
 * supabase/migrations/20251109000001_create_candidate_evaluations_table.sql
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, Users, AlertCircle, Target,
  ArrowLeft, RefreshCw, Download, Filter
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid
} from '@/components/ui/responsive-layout';
import { usePermissions } from "@/hooks/usePermissions";

// Types for analytics data
interface FunnelStage {
  stage: string;
  total_evaluations: number;
  accept_count: number;
  reject_count: number;
  hold_count: number;
  forward_count: number;
  pass_rate: number;
  reject_rate: number;
}

interface EvaluatorPerformance {
  evaluator_role: string;
  total_evaluations: number;
  avg_overall_rating: number;
  avg_technical_rating: number;
  avg_cultural_fit: number;
  accept_rate: number;
  reject_rate: number;
}

interface RejectionReason {
  decision_reason: string;
  rejection_count: number;
  avg_overall_rating: number;
  percentage: number;
}

interface SourceQuality {
  source: string;
  total_candidates: number;
  avg_overall_rating: number;
  accept_rate: number;
  reject_rate: number;
}

const AnalyticsDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('last_30_days');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStage, setFilterStage] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [funnelData, setFunnelData] = useState<FunnelStage[]>([]);
  const [evaluatorData, setEvaluatorData] = useState<EvaluatorPerformance[]>([]);
  const [rejectionData, setRejectionData] = useState<RejectionReason[]>([]);
  const [sourceData, setSourceData] = useState<SourceQuality[]>([]);

  // Fetch analytics data
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching analytics data...');

      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      if (dateRange === 'last_7_days') {
        startDate.setDate(endDate.getDate() - 7);
      } else if (dateRange === 'last_30_days') {
        startDate.setDate(endDate.getDate() - 30);
      } else if (dateRange === 'last_90_days') {
        startDate.setDate(endDate.getDate() - 90);
      } else if (dateRange === 'all_time') {
        startDate.setFullYear(2020, 0, 1); // Start from 2020
      }

      // Prepare filter parameters
      const filterParams = {
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        filter_evaluator_role: filterRole === 'all' ? null : filterRole,
        filter_evaluation_stage: filterStage === 'all' ? null : filterStage,
        filter_evaluation_type: filterType === 'all' ? null : filterType
      };

      // Fetch all analytics in parallel
      const [funnelResult, evaluatorResult, rejectionResult, sourceResult] = await Promise.all([
        supabase.rpc('get_recruitment_funnel_analytics', {
          start_date: filterParams.start_date,
          end_date: filterParams.end_date,
          filter_evaluator_role: filterParams.filter_evaluator_role,
          filter_evaluation_type: filterParams.filter_evaluation_type
        }),
        supabase.rpc('compare_evaluator_performance', {
          start_date: filterParams.start_date,
          end_date: filterParams.end_date,
          filter_evaluation_stage: filterParams.filter_evaluation_stage,
          filter_evaluation_type: filterParams.filter_evaluation_type
        }),
        supabase.rpc('get_rejection_analysis', {
          start_date: filterParams.start_date,
          end_date: filterParams.end_date,
          filter_evaluator_role: filterParams.filter_evaluator_role,
          filter_evaluation_stage: filterParams.filter_evaluation_stage
        }),
        supabase.rpc('get_candidate_quality_by_source', {
          start_date: filterParams.start_date,
          end_date: filterParams.end_date,
          filter_evaluator_role: filterParams.filter_evaluator_role,
          filter_evaluation_stage: filterParams.filter_evaluation_stage
        })
      ]);

      // Handle funnel data
      if (funnelResult.error) {
        console.error('❌ Funnel analytics error:', funnelResult.error);
      } else {
        setFunnelData(funnelResult.data || []);
        console.log('✅ Funnel data:', funnelResult.data?.length || 0, 'stages');
      }

      // Handle evaluator data
      if (evaluatorResult.error) {
        console.error('❌ Evaluator analytics error:', evaluatorResult.error);
      } else {
        setEvaluatorData(evaluatorResult.data || []);
        console.log('✅ Evaluator data:', evaluatorResult.data?.length || 0, 'roles');
      }

      // Handle rejection data
      if (rejectionResult.error) {
        console.error('❌ Rejection analytics error:', rejectionResult.error);
      } else {
        setRejectionData(rejectionResult.data || []);
        console.log('✅ Rejection data:', rejectionResult.data?.length || 0, 'reasons');
      }

      // Handle source data
      if (sourceResult.error) {
        console.error('❌ Source analytics error:', sourceResult.error);
      } else {
        setSourceData(sourceResult.data || []);
        console.log('✅ Source data:', sourceResult.data?.length || 0, 'sources');
      }

    } catch (error) {
      console.error('❌ Error fetching analytics:', error);
      toast({
        title: 'Lỗi tải dữ liệu',
        description: 'Không thể tải dữ liệu phân tích. Vui lòng thử lại.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, filterRole, filterStage, filterType]);

  // Render recruitment funnel chart
  const renderFunnelChart = () => {
    if (funnelData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <AlertCircle className="mx-auto h-12 w-12 mb-2 opacity-50" />
          <p>Chưa có dữ liệu phễu tuyển dụng</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {funnelData.map((stage, index) => (
          <div key={stage.stage} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{stage.stage}</span>
              <span className="text-muted-foreground">
                {stage.total_evaluations} đánh giá
              </span>
            </div>
            <div className="flex gap-1 h-8 rounded overflow-hidden">
              {/* Accept - Green */}
              {stage.accept_count > 0 && (
                <div
                  className="bg-green-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${(stage.accept_count / stage.total_evaluations) * 100}%` }}
                  title={`Chấp nhận: ${stage.accept_count}`}
                >
                  {stage.pass_rate.toFixed(0)}%
                </div>
              )}
              {/* Forward - Blue */}
              {stage.forward_count > 0 && (
                <div
                  className="bg-blue-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${(stage.forward_count / stage.total_evaluations) * 100}%` }}
                  title={`Chuyển tiếp: ${stage.forward_count}`}
                >
                  {((stage.forward_count / stage.total_evaluations) * 100).toFixed(0)}%
                </div>
              )}
              {/* Hold - Yellow */}
              {stage.hold_count > 0 && (
                <div
                  className="bg-yellow-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${(stage.hold_count / stage.total_evaluations) * 100}%` }}
                  title={`Giữ lại: ${stage.hold_count}`}
                >
                  {((stage.hold_count / stage.total_evaluations) * 100).toFixed(0)}%
                </div>
              )}
              {/* Reject - Red */}
              {stage.reject_count > 0 && (
                <div
                  className="bg-red-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${(stage.reject_count / stage.total_evaluations) * 100}%` }}
                  title={`Từ chối: ${stage.reject_count}`}
                >
                  {stage.reject_rate.toFixed(0)}%
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Render evaluator performance comparison
  const renderEvaluatorComparison = () => {
    if (evaluatorData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="mx-auto h-12 w-12 mb-2 opacity-50" />
          <p>Chưa có dữ liệu so sánh người đánh giá</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2 font-medium">Vai trò</th>
              <th className="text-center p-2 font-medium">Số đánh giá</th>
              <th className="text-center p-2 font-medium">Điểm TB</th>
              <th className="text-center p-2 font-medium">Kỹ thuật</th>
              <th className="text-center p-2 font-medium">Văn hóa</th>
              <th className="text-center p-2 font-medium">Tỷ lệ chấp nhận</th>
            </tr>
          </thead>
          <tbody>
            {evaluatorData.map((evaluator) => (
              <tr key={evaluator.evaluator_role} className="border-b hover:bg-muted/50">
                <td className="p-2 font-medium">{evaluator.evaluator_role}</td>
                <td className="text-center p-2">{evaluator.total_evaluations}</td>
                <td className="text-center p-2">
                  <span className="inline-flex items-center gap-1">
                    ⭐ {evaluator.avg_overall_rating.toFixed(1)}
                  </span>
                </td>
                <td className="text-center p-2">{evaluator.avg_technical_rating.toFixed(1)}</td>
                <td className="text-center p-2">{evaluator.avg_cultural_fit.toFixed(1)}</td>
                <td className="text-center p-2">
                  <span className="text-green-600 font-medium">
                    {evaluator.accept_rate.toFixed(0)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Render rejection analysis
  const renderRejectionAnalysis = () => {
    if (rejectionData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Target className="mx-auto h-12 w-12 mb-2 opacity-50" />
          <p>Chưa có dữ liệu phân tích từ chối</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {rejectionData.slice(0, 10).map((reason) => (
          <div key={reason.decision_reason} className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium">{reason.decision_reason || 'Không có lý do'}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-full bg-muted rounded-full h-2 max-w-xs">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{ width: `${reason.percentage}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">{reason.percentage.toFixed(1)}%</span>
              </div>
            </div>
            <div className="text-right ml-4">
              <p className="text-sm font-medium">{reason.rejection_count} lần</p>
              <p className="text-xs text-muted-foreground">
                Điểm TB: {reason.avg_overall_rating.toFixed(1)}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Render source quality comparison
  const renderSourceQuality = () => {
    if (sourceData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <TrendingUp className="mx-auto h-12 w-12 mb-2 opacity-50" />
          <p>Chưa có dữ liệu chất lượng theo nguồn</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2 font-medium">Nguồn tuyển dụng</th>
              <th className="text-center p-2 font-medium">Số ứng viên</th>
              <th className="text-center p-2 font-medium">Điểm TB</th>
              <th className="text-center p-2 font-medium">Tỷ lệ chấp nhận</th>
              <th className="text-center p-2 font-medium">Tỷ lệ từ chối</th>
            </tr>
          </thead>
          <tbody>
            {sourceData.map((source) => (
              <tr key={source.source} className="border-b hover:bg-muted/50">
                <td className="p-2 font-medium">{source.source}</td>
                <td className="text-center p-2">{source.total_candidates}</td>
                <td className="text-center p-2">
                  <span className="inline-flex items-center gap-1">
                    ⭐ {source.avg_overall_rating.toFixed(1)}
                  </span>
                </td>
                <td className="text-center p-2">
                  <span className="text-green-600 font-medium">
                    {source.accept_rate.toFixed(0)}%
                  </span>
                </td>
                <td className="text-center p-2">
                  <span className="text-red-600 font-medium">
                    {source.reject_rate.toFixed(0)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title="📊 Analytics Dashboard"
          description="Phân tích hiệu quả tuyển dụng và đánh giá ứng viên"
          breadcrumbs={[
            { label: 'HR Management', href: '/' },
            { label: 'Analytics', href: '/analytics' }
          ]}
          actions={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Quay lại
              </Button>
              <Button onClick={fetchAnalytics} disabled={loading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>
            </div>
          }
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto">
        <ResponsiveContainer className="page-background py-6">
          <div className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium text-sm">Bộ lọc phân tích</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Date Range Filter */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Khoảng thời gian</label>
                      <Select value={dateRange} onValueChange={setDateRange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn khoảng thời gian" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="last_7_days">7 ngày qua</SelectItem>
                          <SelectItem value="last_30_days">30 ngày qua</SelectItem>
                          <SelectItem value="last_90_days">90 ngày qua</SelectItem>
                          <SelectItem value="all_time">Tất cả</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Evaluator Role Filter */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Vai trò đánh giá</label>
                      <Select value={filterRole} onValueChange={setFilterRole}>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn vai trò" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tất cả vai trò</SelectItem>
                          <SelectItem value="hr">HR</SelectItem>
                          <SelectItem value="interviewer">Interviewer</SelectItem>
                          <SelectItem value="manager">Manager</SelectItem>
                          <SelectItem value="director">Director</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Evaluation Stage Filter */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Giai đoạn đánh giá</label>
                      <Select value={filterStage} onValueChange={setFilterStage}>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn giai đoạn" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tất cả giai đoạn</SelectItem>
                          <SelectItem value="screening">Sàng lọc CV</SelectItem>
                          <SelectItem value="interview_r1">Phỏng vấn vòng 1</SelectItem>
                          <SelectItem value="interview_r2">Phỏng vấn vòng 2</SelectItem>
                          <SelectItem value="final_decision">Quyết định cuối</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Evaluation Type Filter */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Loại quyết định</label>
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn loại" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tất cả quyết định</SelectItem>
                          <SelectItem value="accept">Chấp nhận</SelectItem>
                          <SelectItem value="reject">Từ chối</SelectItem>
                          <SelectItem value="hold">Giữ lại</SelectItem>
                          <SelectItem value="forward">Chuyển tiếp</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Filter Summary */}
                  {(filterRole !== 'all' || filterStage !== 'all' || filterType !== 'all') && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Đang lọc:</span>
                      {filterRole !== 'all' && (
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md">
                          Vai trò: {filterRole}
                        </span>
                      )}
                      {filterStage !== 'all' && (
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md">
                          Giai đoạn: {filterStage}
                        </span>
                      )}
                      {filterType !== 'all' && (
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md">
                          Quyết định: {filterType}
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFilterRole('all');
                          setFilterStage('all');
                          setFilterType('all');
                        }}
                      >
                        Xóa bộ lọc
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Analytics Cards */}
            <ResponsiveGrid cols={{ base: 1, lg: 2 }}>
              {/* Recruitment Funnel */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Phễu tuyển dụng
                  </CardTitle>
                  <CardDescription>
                    Tỷ lệ pass/fail theo từng giai đoạn
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    renderFunnelChart()
                  )}
                </CardContent>
              </Card>

              {/* Evaluator Performance */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    So sánh người đánh giá
                  </CardTitle>
                  <CardDescription>
                    Hiệu suất đánh giá theo vai trò
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    renderEvaluatorComparison()
                  )}
                </CardContent>
              </Card>

              {/* Rejection Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Phân tích lý do từ chối
                  </CardTitle>
                  <CardDescription>
                    Các lý do phổ biến ứng viên bị từ chối
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    renderRejectionAnalysis()
                  )}
                </CardContent>
              </Card>

              {/* Source Quality */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Chất lượng theo nguồn
                  </CardTitle>
                  <CardDescription>
                    ROI theo kênh tuyển dụng
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    renderSourceQuality()
                  )}
                </CardContent>
              </Card>
            </ResponsiveGrid>
          </div>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
