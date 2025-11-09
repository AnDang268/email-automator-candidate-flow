/**
 * 📊 Monthly Evaluation Report Page
 *
 * Comprehensive report showing candidate evaluation results by:
 * - Month/Date range
 * - Status (Active, Rejected, On Hold)
 * - Evaluation stage (Screening, R1, R2, Final)
 * - Evaluation results (Accept, Reject, Hold, Forward)
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Calendar,
  Download,
  Filter,
  Search,
  Star,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Send,
  User,
  TrendingUp,
  TrendingDown,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface EvaluationWithCandidate {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string | null;
  candidate_status: string;
  evaluation_stage: 'screening' | 'interview_r1' | 'interview_r2' | 'final_decision';
  evaluation_type: 'accept' | 'reject' | 'hold' | 'forward';
  overall_rating: number;
  technical_rating: number;
  cultural_fit_rating: number;
  communication_rating: number;
  evaluator_name: string;
  evaluator_role: string;
  evaluated_at: string;
  next_interview_date: string | null;
  decision_reason: string | null;
}

interface FilterState {
  month: string; // YYYY-MM format
  startDate: string;
  endDate: string;
  status: string;
  evaluationStage: string;
  evaluationType: string;
  search: string;
}

const STAGE_LABELS = {
  screening: 'Screening',
  interview_r1: 'Interview R1',
  interview_r2: 'Interview R2',
  final_decision: 'Final Decision'
};

const TYPE_LABELS = {
  accept: { label: 'Chấp nhận', icon: ThumbsUp, color: 'bg-green-100 text-green-700' },
  reject: { label: 'Từ chối', icon: ThumbsDown, color: 'bg-red-100 text-red-700' },
  hold: { label: 'Tạm giữ', icon: Clock, color: 'bg-orange-100 text-orange-700' },
  forward: { label: 'Chuyển tiếp', icon: Send, color: 'bg-blue-100 text-blue-700' }
};

export default function EvaluationReport() {
  const [evaluations, setEvaluations] = useState<EvaluationWithCandidate[]>([]);
  const [filteredEvaluations, setFilteredEvaluations] = useState<EvaluationWithCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Initialize with current month and auto-set date range
  const getCurrentMonthDates = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const startDate = new Date(year, month, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];
    return { startDate, endDate };
  };

  const { startDate: initialStart, endDate: initialEnd } = getCurrentMonthDates();

  const [filters, setFilters] = useState<FilterState>({
    month: new Date().toISOString().slice(0, 7), // Current month (YYYY-MM)
    startDate: initialStart,
    endDate: initialEnd,
    status: 'all',
    evaluationStage: 'all',
    evaluationType: 'all',
    search: ''
  });

  useEffect(() => {
    fetchEvaluations();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [evaluations, filters]);

  const fetchEvaluations = async () => {
    setIsLoading(true);
    try {
      console.log('📊 [EvaluationReport] Fetching evaluations...');

      // Fetch evaluations
      const { data: evaluationsData, error: evalError } = await supabase
        .from('candidate_evaluations')
        .select('*')
        .order('evaluated_at', { ascending: false });

      console.log('📊 [EvaluationReport] Evaluations query result:', {
        count: evaluationsData?.length,
        error: evalError
      });

      if (evalError) {
        console.error('❌ [EvaluationReport] Evaluations query error:', evalError);
        throw evalError;
      }

      // Fetch all candidates (note: candidates table doesn't have status columns)
      const { data: candidatesData, error: candidatesError } = await supabase
        .from('candidates')
        .select('id, full_name, email, phone');

      console.log('📊 [EvaluationReport] Candidates query result:', {
        count: candidatesData?.length,
        error: candidatesError
      });

      if (candidatesError) {
        console.error('❌ [EvaluationReport] Candidates query error:', candidatesError);
        throw candidatesError;
      }

      // Create candidates map for fast lookup
      const candidatesMap = new Map(
        (candidatesData || []).map(c => [c.id, c])
      );

      console.log('📊 [EvaluationReport] Candidates map size:', candidatesMap.size);

      // Transform data by joining manually
      const transformed: EvaluationWithCandidate[] = (evaluationsData || [])
        .map((item: any) => {
          const candidate = candidatesMap.get(item.candidate_id);

          if (!candidate) {
            console.warn('⚠️ [EvaluationReport] Evaluation missing candidate:', {
              evaluation_id: item.id,
              candidate_id: item.candidate_id
            });
            return null;
          }

          return {
            id: item.id,
            candidate_id: item.candidate_id,
            candidate_name: candidate.full_name,
            candidate_email: candidate.email,
            candidate_phone: candidate.phone,
            candidate_status: 'Active', // Default status since candidates table doesn't have status column
            evaluation_stage: item.evaluation_stage,
            evaluation_type: item.evaluation_type,
            overall_rating: item.overall_rating,
            technical_rating: item.technical_rating,
            cultural_fit_rating: item.cultural_fit_rating,
            communication_rating: item.communication_rating,
            evaluator_name: item.evaluator_name,
            evaluator_role: item.evaluator_role,
            evaluated_at: item.evaluated_at,
            next_interview_date: item.next_interview_date,
            decision_reason: item.decision_reason
          };
        })
        .filter((item): item is EvaluationWithCandidate => item !== null);

      console.log('✅ [EvaluationReport] Transformed data:', {
        count: transformed.length,
        sample: transformed[0]
      });

      setEvaluations(transformed);
    } catch (error) {
      console.error('Error fetching evaluations:', error);
      toast.error('Không thể tải dữ liệu đánh giá');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper: Update dates when month changes
  const handleMonthChange = (month: string) => {
    if (month) {
      const [year, monthNum] = month.split('-').map(Number);
      const startDate = new Date(year, monthNum - 1, 1).toISOString().split('T')[0];
      const endDate = new Date(year, monthNum, 0).toISOString().split('T')[0];

      setFilters({
        ...filters,
        month,
        startDate,
        endDate
      });
    } else {
      setFilters({ ...filters, month: '' });
    }
  };

  // Helper: Clear month when date range changes
  const handleDateRangeChange = (field: 'startDate' | 'endDate', value: string) => {
    setFilters({
      ...filters,
      month: '', // Clear month when manually setting date range
      [field]: value
    });
  };

  const applyFilters = () => {
    let filtered = [...evaluations];

    // Filter by date range (either from month or manual input)
    if (filters.startDate || filters.endDate) {
      filtered = filtered.filter(e => {
        const evalDate = new Date(e.evaluated_at);
        const start = filters.startDate ? new Date(filters.startDate) : null;
        const end = filters.endDate ? new Date(filters.endDate) : null;

        if (start && end) {
          return evalDate >= start && evalDate <= end;
        } else if (start) {
          return evalDate >= start;
        } else if (end) {
          return evalDate <= end;
        }
        return true;
      });
    }

    // Filter by candidate status
    if (filters.status !== 'all') {
      filtered = filtered.filter(e => e.candidate_status === filters.status);
    }

    // Filter by evaluation stage
    if (filters.evaluationStage !== 'all') {
      filtered = filtered.filter(e => e.evaluation_stage === filters.evaluationStage);
    }

    // Filter by evaluation type
    if (filters.evaluationType !== 'all') {
      filtered = filtered.filter(e => e.evaluation_type === filters.evaluationType);
    }

    // Filter by search (name or email)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(e =>
        e.candidate_name.toLowerCase().includes(searchLower) ||
        e.candidate_email.toLowerCase().includes(searchLower)
      );
    }

    setFilteredEvaluations(filtered);
  };

  const calculateStatistics = () => {
    const total = filteredEvaluations.length;
    const accept = filteredEvaluations.filter(e => e.evaluation_type === 'accept').length;
    const reject = filteredEvaluations.filter(e => e.evaluation_type === 'reject').length;
    const hold = filteredEvaluations.filter(e => e.evaluation_type === 'hold').length;
    const forward = filteredEvaluations.filter(e => e.evaluation_type === 'forward').length;

    const avgOverallRating = total > 0
      ? (filteredEvaluations.reduce((sum, e) => sum + e.overall_rating, 0) / total).toFixed(1)
      : '0';

    return { total, accept, reject, hold, forward, avgOverallRating };
  };

  const stats = calculateStatistics();

  const exportToCSV = () => {
    const headers = [
      'Candidate Name',
      'Email',
      'Phone',
      'Status',
      'Stage',
      'Decision',
      'Overall Rating',
      'Technical',
      'Cultural Fit',
      'Communication',
      'Evaluator',
      'Evaluated Date',
      'Next Interview',
      'Reason'
    ];

    const rows = filteredEvaluations.map(e => [
      e.candidate_name,
      e.candidate_email,
      e.candidate_phone || '',
      e.candidate_status,
      STAGE_LABELS[e.evaluation_stage],
      TYPE_LABELS[e.evaluation_type].label,
      e.overall_rating,
      e.technical_rating,
      e.cultural_fit_rating,
      e.communication_rating,
      `${e.evaluator_name} (${e.evaluator_role})`,
      new Date(e.evaluated_at).toLocaleDateString('vi-VN'),
      e.next_interview_date ? new Date(e.next_interview_date).toLocaleDateString('vi-VN') : '',
      e.decision_reason || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `evaluation-report-${filters.month || 'all'}.csv`;
    link.click();

    toast.success('Xuất báo cáo thành công');
  };

  const renderStarRating = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-3 w-3 ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="container-main py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Báo cáo đánh giá ứng viên</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tổng hợp kết quả đánh giá theo tháng và tiêu chí
          </p>
        </div>
        <Button onClick={exportToCSV} className="bg-green-600 hover:bg-green-700">
          <Download className="h-4 w-4 mr-2" />
          Xuất CSV
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng đánh giá</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <ThumbsUp className="h-3 w-3 text-green-600" />
              Chấp nhận
            </CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.accept}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <ThumbsDown className="h-3 w-3 text-red-600" />
              Từ chối
            </CardDescription>
            <CardTitle className="text-3xl text-red-600">{stats.reject}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-orange-600" />
              Tạm giữ
            </CardDescription>
            <CardTitle className="text-3xl text-orange-600">{stats.hold}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Send className="h-3 w-3 text-blue-600" />
              Chuyển tiếp
            </CardDescription>
            <CardTitle className="text-3xl text-blue-600">{stats.forward}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Star className="h-3 w-3 text-yellow-600" />
              Rating TB
            </CardDescription>
            <CardTitle className="text-3xl text-yellow-600">{stats.avgOverallRating}/5</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Bộ lọc
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Month Picker */}
            <div className="space-y-2">
              <Label htmlFor="month">Tháng</Label>
              <Input
                id="month"
                type="month"
                value={filters.month}
                onChange={(e) => handleMonthChange(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Tự động set từ ngày → đến ngày
              </p>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <Label htmlFor="startDate">Từ ngày</Label>
              <Input
                id="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {filters.month ? `(Từ tháng: ${filters.month})` : 'Tùy chỉnh'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">Đến ngày</Label>
              <Input
                id="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {filters.month ? `(Từ tháng: ${filters.month})` : 'Tùy chỉnh'}
              </p>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Trạng thái ứng viên</Label>
              <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="interviewing">Interviewing</SelectItem>
                  <SelectItem value="offered">Offered</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="hired">Hired</SelectItem>
                  <SelectItem value="withdrawn">Withdrawn</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Evaluation Stage Filter */}
            <div className="space-y-2">
              <Label>Giai đoạn đánh giá</Label>
              <Select value={filters.evaluationStage} onValueChange={(value) => setFilters({ ...filters, evaluationStage: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="screening">Screening</SelectItem>
                  <SelectItem value="interview_r1">Interview R1</SelectItem>
                  <SelectItem value="interview_r2">Interview R2</SelectItem>
                  <SelectItem value="final_decision">Final Decision</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Evaluation Type Filter */}
            <div className="space-y-2">
              <Label>Kết quả đánh giá</Label>
              <Select value={filters.evaluationType} onValueChange={(value) => setFilters({ ...filters, evaluationType: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="accept">Chấp nhận</SelectItem>
                  <SelectItem value="reject">Từ chối</SelectItem>
                  <SelectItem value="hold">Tạm giữ</SelectItem>
                  <SelectItem value="forward">Chuyển tiếp</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="search">Tìm kiếm (Tên/Email)</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Nhập tên hoặc email..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Kết quả ({filteredEvaluations.length} đánh giá)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Đang tải dữ liệu...</p>
            </div>
          ) : filteredEvaluations.length === 0 ? (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Không tìm thấy đánh giá nào</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ứng viên</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Giai đoạn</TableHead>
                    <TableHead>Quyết định</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Người đánh giá</TableHead>
                    <TableHead>Ngày đánh giá</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEvaluations.map((evaluation) => {
                    const typeConfig = TYPE_LABELS[evaluation.evaluation_type];
                    const TypeIcon = typeConfig.icon;

                    return (
                      <TableRow key={evaluation.id}>
                        <TableCell className="font-medium">
                          {evaluation.candidate_name}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {evaluation.candidate_email}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{evaluation.candidate_status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {STAGE_LABELS[evaluation.evaluation_stage]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={typeConfig.color}>
                            <TypeIcon className="h-3 w-3 mr-1" />
                            {typeConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {renderStarRating(evaluation.overall_rating)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {evaluation.evaluator_name}
                          <span className="text-xs text-muted-foreground block">
                            ({evaluation.evaluator_role})
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN')}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
