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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Checkbox } from '@/components/ui/checkbox';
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
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowLeft,
  FileText,
  Trash2,
  AlertTriangle,
  Loader2,
  CheckSquare,
  Square
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { EvaluationExportService } from '@/services/evaluationExportService';
import { usePermissions } from "@/hooks/usePermissions";
import { PageHeader } from '@/components/ui/responsive-layout';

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
  strengths?: string[];
  weaknesses?: string[];
  notes?: string;
  decision_reason: string | null;
  evaluator_name: string;
  evaluator_role: string;
  evaluated_at: string;
  next_interview_date: string | null;
}

interface FilterState {
  month: string; // YYYY-MM format
  startDate: string;
  endDate: string;
  status: string;
  evaluationStage: string;
  evaluationType: string;
  search: string;
  // Column-level filters
  nameFilter: string;
  emailFilter: string;
  stageFilter: string;
  decisionFilter: string;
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
  const { can } = usePermissions();
  const [evaluations, setEvaluations] = useState<EvaluationWithCandidate[]>([]);
  const [filteredEvaluations, setFilteredEvaluations] = useState<EvaluationWithCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tab and detail view state
  const [activeTab, setActiveTab] = useState<'overview' | 'detail'>('overview');
  const [selectedCandidate, setSelectedCandidate] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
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
    search: '',
    // Column-level filters
    nameFilter: '',
    emailFilter: '',
    stageFilter: '',
    decisionFilter: ''
  });

  // Detail view filters and sorting
  const [detailFilters, setDetailFilters] = useState({
    stageFilter: '',
    decisionFilter: '',
    evaluatorFilter: '',
    ratingFilter: ''
  });

  const [detailSortField, setDetailSortField] = useState<'date' | 'stage' | 'rating'>('date');
  const [detailSortOrder, setDetailSortOrder] = useState<'asc' | 'desc'>('desc');
  const [detailPage, setDetailPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(20);

  // Delete functionality
  const [isDeletingEvaluation, setIsDeletingEvaluation] = useState<string | null>(null);
  const [isCleaningDuplicates, setIsCleaningDuplicates] = useState(false);

  // Batch selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);
  const [isBatchDeleteDialogOpen, setIsBatchDeleteDialogOpen] = useState(false);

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

    // Column-level filters
    if (filters.nameFilter) {
      const nameLower = filters.nameFilter.toLowerCase();
      filtered = filtered.filter(e => e.candidate_name.toLowerCase().includes(nameLower));
    }

    if (filters.emailFilter) {
      const emailLower = filters.emailFilter.toLowerCase();
      filtered = filtered.filter(e => e.candidate_email.toLowerCase().includes(emailLower));
    }

    if (filters.stageFilter) {
      filtered = filtered.filter(e => e.evaluation_stage === filters.stageFilter);
    }

    if (filters.decisionFilter) {
      filtered = filtered.filter(e => e.evaluation_type === filters.decisionFilter);
    }

    setFilteredEvaluations(filtered);
    // Reset to first page when filters change
    setCurrentPage(1);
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

  // Calculate evaluation count per candidate
  const getEvaluationCountForCandidate = (candidateId: string): number => {
    return evaluations.filter(e => e.candidate_id === candidateId).length;
  };

  // Get latest evaluation stage for a candidate
  const getLatestStageForCandidate = (candidateId: string): string => {
    const candidateEvals = evaluations
      .filter(e => e.candidate_id === candidateId)
      .sort((a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime());

    if (candidateEvals.length === 0) return '-';
    return STAGE_LABELS[candidateEvals[0].evaluation_stage];
  };

  const stats = calculateStatistics();

  // Pagination calculations
  const totalPages = Math.ceil(filteredEvaluations.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedEvaluations = filteredEvaluations.slice(startIndex, endIndex);

  const goToFirstPage = () => setCurrentPage(1);
  const goToLastPage = () => setCurrentPage(totalPages);
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  // Handle double-click to view candidate details
  const handleRowDoubleClick = (evaluation: EvaluationWithCandidate) => {
    setSelectedCandidate({
      id: evaluation.candidate_id,
      name: evaluation.candidate_name,
      email: evaluation.candidate_email
    });
    setActiveTab('detail');
  };

  // Get filtered and sorted evaluations for detail view
  const getDetailEvaluations = () => {
    if (!selectedCandidate) return [];

    let detailed = evaluations.filter(e => e.candidate_id === selectedCandidate.id);

    // Apply filters
    if (detailFilters.stageFilter) {
      detailed = detailed.filter(e => e.evaluation_stage === detailFilters.stageFilter);
    }
    if (detailFilters.decisionFilter) {
      detailed = detailed.filter(e => e.evaluation_type === detailFilters.decisionFilter);
    }
    if (detailFilters.evaluatorFilter) {
      detailed = detailed.filter(e =>
        e.evaluator_name.toLowerCase().includes(detailFilters.evaluatorFilter.toLowerCase())
      );
    }
    if (detailFilters.ratingFilter) {
      const rating = Number(detailFilters.ratingFilter);
      detailed = detailed.filter(e => e.overall_rating >= rating);
    }

    // Apply sorting
    detailed.sort((a, b) => {
      let comparison = 0;

      if (detailSortField === 'date') {
        comparison = new Date(a.evaluated_at).getTime() - new Date(b.evaluated_at).getTime();
      } else if (detailSortField === 'stage') {
        const stageOrder = { screening: 1, interview_r1: 2, interview_r2: 3, final_decision: 4 };
        comparison = stageOrder[a.evaluation_stage] - stageOrder[b.evaluation_stage];
      } else if (detailSortField === 'rating') {
        comparison = a.overall_rating - b.overall_rating;
      }

      return detailSortOrder === 'asc' ? comparison : -comparison;
    });

    return detailed;
  };

  const detailEvaluations = getDetailEvaluations();
  const detailTotalPages = Math.ceil(detailEvaluations.length / detailPageSize);
  const detailStartIndex = (detailPage - 1) * detailPageSize;
  const detailEndIndex = detailStartIndex + detailPageSize;
  const paginatedDetailEvaluations = detailEvaluations.slice(detailStartIndex, detailEndIndex);

  // Delete single evaluation
  const deleteEvaluation = async (evaluationId: string) => {
    setIsDeletingEvaluation(evaluationId);
    try {
      console.log('🗑️ [EvaluationReport] Deleting evaluation:', evaluationId);

      const { data, error } = await supabase
        .from('candidate_evaluations')
        .delete()
        .eq('id', evaluationId)
        .select();

      if (error) {
        console.error('❌ [EvaluationReport] Delete error:', error);
        throw error;
      }

      console.log('✅ [EvaluationReport] Delete result:', data);

      if (!data || data.length === 0) {
        throw new Error('Không tìm thấy đánh giá để xóa hoặc không có quyền xóa');
      }

      toast.success('Đã xóa đánh giá');

      // Refresh data and wait for it to complete
      await fetchEvaluations();
    } catch (error) {
      console.error('Delete evaluation error:', error);
      toast.error(error instanceof Error ? error.message : 'Không thể xóa đánh giá');
    } finally {
      setIsDeletingEvaluation(null);
    }
  };

  // Find and clean duplicate evaluations
  const cleanDuplicateEvaluations = async () => {
    setIsCleaningDuplicates(true);
    try {
      console.log('🧹 [EvaluationReport] Starting duplicate cleanup...');

      // Group evaluations by candidate_id + evaluation_stage
      const groups = new Map<string, EvaluationWithCandidate[]>();

      evaluations.forEach(evaluation => {
        const key = `${evaluation.candidate_id}_${evaluation.evaluation_stage}`;
        if (!groups.has(key)) {
          groups.set(key, []);
        }
        groups.get(key)!.push(evaluation);
      });

      // Find duplicates (groups with more than 1 evaluation)
      const duplicatesToDelete: string[] = [];

      groups.forEach((group, key) => {
        if (group.length > 1) {
          // Sort by evaluated_at descending (keep the latest)
          group.sort((a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime());

          // Mark all except the first (latest) for deletion
          for (let i = 1; i < group.length; i++) {
            duplicatesToDelete.push(group[i].id);
          }

          console.log(`🗑️ [EvaluationReport] Found ${group.length - 1} duplicates for ${key}`);
        }
      });

      if (duplicatesToDelete.length === 0) {
        toast.info('Không tìm thấy đánh giá trùng lặp');
        setIsCleaningDuplicates(false);
        return;
      }

      console.log(`🗑️ [EvaluationReport] Deleting ${duplicatesToDelete.length} duplicate evaluations`);

      // Delete duplicates in batches
      const batchSize = 10;
      let deleted = 0;

      for (let i = 0; i < duplicatesToDelete.length; i += batchSize) {
        const batch = duplicatesToDelete.slice(i, i + batchSize);
        const { data, error } = await supabase
          .from('candidate_evaluations')
          .delete()
          .in('id', batch)
          .select();

        if (error) {
          console.error('Batch delete error:', error);
          throw error;
        }

        const actualDeleted = data?.length || 0;
        deleted += actualDeleted;
        console.log(`🗑️ [EvaluationReport] Batch deleted: ${actualDeleted}/${batch.length}`);
      }

      toast.success(`Đã xóa ${deleted} đánh giá trùng lặp`);
      await fetchEvaluations(); // Refresh data

    } catch (error) {
      console.error('Clean duplicates error:', error);
      toast.error('Lỗi khi xóa đánh giá trùng lặp');
    } finally {
      setIsCleaningDuplicates(false);
    }
  };

  // Count duplicates
  const countDuplicates = () => {
    const groups = new Map<string, number>();
    evaluations.forEach(evaluation => {
      const key = `${evaluation.candidate_id}_${evaluation.evaluation_stage}`;
      groups.set(key, (groups.get(key) || 0) + 1);
    });

    let duplicateCount = 0;
    groups.forEach((count) => {
      if (count > 1) {
        duplicateCount += count - 1;
      }
    });

    return duplicateCount;
  };

  // Batch selection helpers
  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAllOnPage = () => {
    const newSelected = new Set(selectedIds);
    paginatedEvaluations.forEach(e => newSelected.add(e.id));
    setSelectedIds(newSelected);
  };

  const deselectAllOnPage = () => {
    const newSelected = new Set(selectedIds);
    paginatedEvaluations.forEach(e => newSelected.delete(e.id));
    setSelectedIds(newSelected);
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredEvaluations.map(e => e.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const isAllOnPageSelected = () => {
    return paginatedEvaluations.length > 0 && paginatedEvaluations.every(e => selectedIds.has(e.id));
  };

  const isSomeOnPageSelected = () => {
    return paginatedEvaluations.some(e => selectedIds.has(e.id)) && !isAllOnPageSelected();
  };

  // Batch delete handler
  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;

    setIsBatchDeleting(true);
    try {
      console.log('🗑️ [EvaluationReport] Batch deleting', selectedIds.size, 'evaluations');

      const idsToDelete = Array.from(selectedIds);
      const batchSize = 10;
      let totalDeleted = 0;

      for (let i = 0; i < idsToDelete.length; i += batchSize) {
        const batch = idsToDelete.slice(i, i + batchSize);
        const { data, error } = await supabase
          .from('candidate_evaluations')
          .delete()
          .in('id', batch)
          .select();

        if (error) {
          console.error('Batch delete error:', error);
          throw error;
        }

        totalDeleted += data?.length || 0;
      }

      toast.success(`Đã xóa ${totalDeleted} đánh giá thành công`);
      setSelectedIds(new Set());
      await fetchEvaluations();
    } catch (error) {
      console.error('Batch delete error:', error);
      toast.error('Lỗi khi xóa đánh giá hàng loạt');
    } finally {
      setIsBatchDeleting(false);
      setIsBatchDeleteDialogOpen(false);
    }
  };

  const exportToExcel = async () => {
    try {
      if (activeTab === 'overview') {
        // Export overview report to Excel
        await EvaluationExportService.exportOverviewToExcel(filteredEvaluations);
      } else if (activeTab === 'detail' && selectedCandidate) {
        // Export detailed candidate report to Excel
        await EvaluationExportService.exportCandidateDetailToExcel(
          selectedCandidate.name,
          detailEvaluations
        );
      }
      toast.success('Xuất file Excel thành công');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Xuất file Excel thất bại');
    }
  };

  const exportToCSV = () => {
    try {
      if (activeTab === 'overview') {
        // Export overview report to CSV
        EvaluationExportService.exportOverviewToCSV(filteredEvaluations);
      } else if (activeTab === 'detail' && selectedCandidate) {
        // Export detailed candidate report to CSV
        EvaluationExportService.exportCandidateDetailToCSV(
          selectedCandidate.name,
          detailEvaluations
        );
      }
      toast.success('Xuất file CSV thành công');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Xuất file CSV thất bại');
    }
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
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title="Báo cáo đánh giá ứng viên"
          description={activeTab === 'overview'
            ? 'Tổng hợp kết quả đánh giá theo tháng và tiêu chí'
            : `Chi tiết đánh giá: ${selectedCandidate?.name || ''}`}
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: "Báo cáo", href: "/reports/evaluation" }
          ]}
          actions={
            <div className="flex items-center gap-2">
              {activeTab === 'detail' && (
                <Button onClick={() => setActiveTab('overview')} variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Quay lại
                </Button>
              )}
              <Button onClick={fetchEvaluations} variant="outline" size="sm" disabled={isLoading}>
                <Filter className="h-4 w-4 mr-2" />
                Lọc dữ liệu
              </Button>
            </div>
          }
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* Batch selection controls */}
          {activeTab === 'overview' && filteredEvaluations.length > 0 && (
            <>
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-2 bg-red-50 px-3 py-1 rounded-md border border-red-200">
                  <span className="text-sm font-medium text-red-700">
                    Đã chọn: {selectedIds.size}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={deselectAll}
                    className="h-7 text-red-600 hover:text-red-700 hover:bg-red-100"
                  >
                    Bỏ chọn
                  </Button>
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (selectedIds.size === filteredEvaluations.length) {
                    deselectAll();
                  } else {
                    selectAllFiltered();
                  }
                }}
              >
                {selectedIds.size === filteredEvaluations.length ? (
                  <>
                    <Square className="h-4 w-4 mr-1" />
                    Bỏ chọn tất cả
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-4 w-4 mr-1" />
                    Chọn tất cả ({filteredEvaluations.length})
                  </>
                )}
              </Button>
              {selectedIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setIsBatchDeleteDialogOpen(true)}
                  disabled={isBatchDeleting}
                >
                  {isBatchDeleting ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-1" />
                  )}
                  Xóa đã chọn ({selectedIds.size})
                </Button>
              )}
            </>
          )}

          {/* Clean duplicates button */}
          {can.deleteEvaluation() && countDuplicates() > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={isCleaningDuplicates}>
                  {isCleaningDuplicates ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-2" />
                  )}
                  Xóa {countDuplicates()} trùng lặp
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Xóa đánh giá trùng lặp
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    Tìm thấy <strong>{countDuplicates()}</strong> đánh giá trùng lặp (cùng ứng viên + cùng giai đoạn).
                    Hệ thống sẽ giữ lại đánh giá mới nhất và xóa các bản cũ hơn.
                    <br /><br />
                    <strong>Thao tác này không thể hoàn tác!</strong>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={cleanDuplicateEvaluations}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Xóa đánh giá trùng
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {can.exportEvaluation() && (
            <Button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700">
              <Download className="h-4 w-4 mr-2" />
              Xuất Excel
            </Button>
          )}
          {can.exportEvaluation() && (
            <Button onClick={exportToCSV} variant="outline" className="border-green-600 text-green-600 hover:bg-green-50">
              <Download className="h-4 w-4 mr-2" />
              Xuất CSV
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'overview' | 'detail')}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="overview">Tổng quan</TabsTrigger>
          <TabsTrigger value="detail" disabled={!selectedCandidate}>
            Chi tiết ứng viên
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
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
                  className="pl-10 bg-gray-50 border-gray-200 focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-200 transition-colors"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Kết quả ({filteredEvaluations.length} đánh giá)
            </CardTitle>
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Hiển thị:</Label>
              <Select
                value={pageSize.toString()}
                onValueChange={(value) => {
                  setPageSize(Number(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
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
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    {/* Column headers */}
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox
                          checked={isAllOnPageSelected()}
                          onCheckedChange={() => {
                            if (isAllOnPageSelected()) {
                              deselectAllOnPage();
                            } else {
                              selectAllOnPage();
                            }
                          }}
                          aria-label="Chọn tất cả trên trang"
                        />
                      </TableHead>
                      <TableHead className="w-[180px]">Ứng viên</TableHead>
                      <TableHead className="w-[200px]">Email</TableHead>
                      <TableHead className="w-[100px]">Số lần</TableHead>
                      <TableHead className="w-[120px]">Round</TableHead>
                      <TableHead className="w-[120px]">Giai đoạn</TableHead>
                      <TableHead className="w-[130px]">Quyết định</TableHead>
                      <TableHead className="w-[100px]">Rating</TableHead>
                      <TableHead className="w-[150px]">Người đánh giá</TableHead>
                      <TableHead className="w-[120px]">Ngày đánh giá</TableHead>
                      <TableHead className="w-[80px]">Thao tác</TableHead>
                    </TableRow>
                    {/* Column-level filters */}
                    <TableRow className="bg-gray-50/50">
                      <TableHead className="py-2">
                        {/* Checkbox column - no filter */}
                      </TableHead>
                      <TableHead className="py-2">
                        <Input
                          placeholder="Lọc tên..."
                          value={filters.nameFilter}
                          onChange={(e) => setFilters({ ...filters, nameFilter: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </TableHead>
                      <TableHead className="py-2">
                        <Input
                          placeholder="Lọc email..."
                          value={filters.emailFilter}
                          onChange={(e) => setFilters({ ...filters, emailFilter: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </TableHead>
                      <TableHead className="py-2">
                        {/* No filter for count */}
                      </TableHead>
                      <TableHead className="py-2">
                        {/* No filter for round */}
                      </TableHead>
                      <TableHead className="py-2">
                        <Select
                          value={filters.stageFilter || "all"}
                          onValueChange={(value) => setFilters({ ...filters, stageFilter: value === "all" ? '' : value })}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Tất cả" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tất cả</SelectItem>
                            <SelectItem value="screening">Screening</SelectItem>
                            <SelectItem value="interview_r1">R1</SelectItem>
                            <SelectItem value="interview_r2">R2</SelectItem>
                            <SelectItem value="final_decision">Final</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableHead>
                      <TableHead className="py-2">
                        <Select
                          value={filters.decisionFilter || "all"}
                          onValueChange={(value) => setFilters({ ...filters, decisionFilter: value === "all" ? '' : value })}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Tất cả" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tất cả</SelectItem>
                            <SelectItem value="accept">Chấp nhận</SelectItem>
                            <SelectItem value="reject">Từ chối</SelectItem>
                            <SelectItem value="hold">Tạm giữ</SelectItem>
                            <SelectItem value="forward">Chuyển tiếp</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableHead>
                      <TableHead className="py-2" colSpan={4}>
                        {/* Clear filters button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setFilters({
                            ...filters,
                            nameFilter: '',
                            emailFilter: '',
                            stageFilter: '',
                            decisionFilter: ''
                          })}
                          className="h-8 text-xs"
                        >
                          Xóa lọc cột
                        </Button>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedEvaluations.map((evaluation) => {
                      const typeConfig = TYPE_LABELS[evaluation.evaluation_type];
                      const TypeIcon = typeConfig.icon;
                      const evaluationCount = getEvaluationCountForCandidate(evaluation.candidate_id);
                      const latestStage = getLatestStageForCandidate(evaluation.candidate_id);
                      const isSelected = selectedIds.has(evaluation.id);

                      return (
                        <TableRow
                          key={evaluation.id}
                          onDoubleClick={() => handleRowDoubleClick(evaluation)}
                          className={`cursor-pointer hover:bg-gray-50 ${isSelected ? 'bg-red-50' : ''}`}
                        >
                          <TableCell>
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelection(evaluation.id)}
                              aria-label={`Chọn đánh giá của ${evaluation.candidate_name}`}
                            />
                          </TableCell>
                          <TableCell className="font-medium whitespace-nowrap">
                            {evaluation.candidate_name}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {evaluation.candidate_email}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-blue-50 text-blue-700">
                              {evaluationCount} lần
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="bg-purple-50 text-purple-700">
                              {latestStage}
                            </Badge>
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
                          <TableCell>
                            {can.deleteEvaluation() && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                    disabled={isDeletingEvaluation === evaluation.id}
                                  >
                                    {isDeletingEvaluation === evaluation.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Xóa đánh giá</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Bạn có chắc muốn xóa đánh giá này?
                                      <br />
                                      <strong>Ứng viên:</strong> {evaluation.candidate_name}
                                      <br />
                                      <strong>Giai đoạn:</strong> {STAGE_LABELS[evaluation.evaluation_stage]}
                                      <br />
                                      <strong>Ngày:</strong> {new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN')}
                                      <br /><br />
                                      <span className="text-red-600">Thao tác này không thể hoàn tác!</span>
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Hủy</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteEvaluation(evaluation.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Xóa
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Hiển thị {startIndex + 1}-{Math.min(endIndex, filteredEvaluations.length)} trong tổng số {filteredEvaluations.length} đánh giá
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToFirstPage}
                      disabled={currentPage === 1}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToPrevPage}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-sm font-medium">
                      Trang {currentPage} / {totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToNextPage}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={goToLastPage}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </TabsContent>

    {/* Detail Tab */}
    <TabsContent value="detail" className="space-y-6">
      {selectedCandidate && (
        <>
          {/* Candidate Info Card */}
          <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {selectedCandidate.name}
              </CardTitle>
              <CardDescription>{selectedCandidate.email}</CardDescription>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <Badge variant="outline" className="bg-white">
                  {detailEvaluations.length} đánh giá tổng cộng
                </Badge>
                <Badge variant="outline" className="bg-white">
                  {getLatestStageForCandidate(selectedCandidate.id)}
                </Badge>
              </div>
            </CardHeader>
          </Card>

          {/* Filters and Sort */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Lọc và sắp xếp
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Stage Filter */}
                <div className="space-y-2">
                  <Label>Giai đoạn</Label>
                  <Select
                    value={detailFilters.stageFilter || "all"}
                    onValueChange={(value) => setDetailFilters({ ...detailFilters, stageFilter: value === "all" ? '' : value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả" />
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

                {/* Decision Filter */}
                <div className="space-y-2">
                  <Label>Quyết định</Label>
                  <Select
                    value={detailFilters.decisionFilter || "all"}
                    onValueChange={(value) => setDetailFilters({ ...detailFilters, decisionFilter: value === "all" ? '' : value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Tất cả" />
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

                {/* Evaluator Filter */}
                <div className="space-y-2">
                  <Label>Người đánh giá</Label>
                  <Input
                    placeholder="Tìm theo tên..."
                    value={detailFilters.evaluatorFilter}
                    onChange={(e) => setDetailFilters({ ...detailFilters, evaluatorFilter: e.target.value })}
                  />
                </div>

                {/* Sort Field */}
                <div className="space-y-2">
                  <Label>Sắp xếp theo</Label>
                  <Select
                    value={detailSortField}
                    onValueChange={(value) => setDetailSortField(value as 'date' | 'stage' | 'rating')}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Ngày đánh giá</SelectItem>
                      <SelectItem value="stage">Giai đoạn</SelectItem>
                      <SelectItem value="rating">Rating</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Sort Order */}
                <div className="space-y-2">
                  <Label>Thứ tự</Label>
                  <Select
                    value={detailSortOrder}
                    onValueChange={(value) => setDetailSortOrder(value as 'asc' | 'desc')}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asc">Tăng dần</SelectItem>
                      <SelectItem value="desc">Giảm dần</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detail Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  Chi tiết đánh giá ({detailEvaluations.length} kết quả)
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground">Hiển thị:</Label>
                  <Select
                    value={detailPageSize.toString()}
                    onValueChange={(value) => {
                      setDetailPageSize(Number(value));
                      setDetailPage(1);
                    }}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {detailEvaluations.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Không tìm thấy đánh giá nào</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Giai đoạn</TableHead>
                          <TableHead>Quyết định</TableHead>
                          <TableHead>Rating tổng thể</TableHead>
                          <TableHead>Kỹ thuật</TableHead>
                          <TableHead>Văn hóa</TableHead>
                          <TableHead>Giao tiếp</TableHead>
                          <TableHead>Điểm mạnh</TableHead>
                          <TableHead>Điểm yếu</TableHead>
                          <TableHead>Ghi chú</TableHead>
                          <TableHead>Lý do quyết định</TableHead>
                          <TableHead>Người đánh giá</TableHead>
                          <TableHead>Ngày đánh giá</TableHead>
                          <TableHead>PV tiếp theo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedDetailEvaluations.map((evaluation) => {
                          const typeConfig = TYPE_LABELS[evaluation.evaluation_type];
                          const TypeIcon = typeConfig.icon;

                          return (
                            <TableRow key={evaluation.id}>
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
                              <TableCell>{renderStarRating(evaluation.overall_rating)}</TableCell>
                              <TableCell>{renderStarRating(evaluation.technical_rating)}</TableCell>
                              <TableCell>{renderStarRating(evaluation.cultural_fit_rating)}</TableCell>
                              <TableCell>{renderStarRating(evaluation.communication_rating)}</TableCell>
                              <TableCell className="max-w-xs">
                                {evaluation.strengths && evaluation.strengths.length > 0 ? (
                                  <ul className="text-xs list-disc list-inside">
                                    {evaluation.strengths.map((s, i) => (
                                      <li key={i}>{s}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </TableCell>
                              <TableCell className="max-w-xs">
                                {evaluation.weaknesses && evaluation.weaknesses.length > 0 ? (
                                  <ul className="text-xs list-disc list-inside">
                                    {evaluation.weaknesses.map((w, i) => (
                                      <li key={i}>{w}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </TableCell>
                              <TableCell className="max-w-xs text-xs">
                                {evaluation.notes || <span className="text-gray-400">-</span>}
                              </TableCell>
                              <TableCell className="max-w-xs text-xs">
                                {evaluation.decision_reason || <span className="text-gray-400">-</span>}
                              </TableCell>
                              <TableCell className="text-sm">
                                {evaluation.evaluator_name}
                                <span className="text-xs text-muted-foreground block">
                                  ({evaluation.evaluator_role})
                                </span>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                {new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN')}
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                {evaluation.next_interview_date
                                  ? new Date(evaluation.next_interview_date).toLocaleDateString('vi-VN')
                                  : <span className="text-gray-400">-</span>}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination Controls */}
                  {detailTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                      <div className="text-sm text-muted-foreground">
                        Hiển thị {detailStartIndex + 1}-{Math.min(detailEndIndex, detailEvaluations.length)} trong tổng số {detailEvaluations.length} đánh giá
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailPage(1)}
                          disabled={detailPage === 1}
                        >
                          <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailPage(prev => Math.max(prev - 1, 1))}
                          disabled={detailPage === 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <div className="text-sm font-medium">
                          Trang {detailPage} / {detailTotalPages}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailPage(prev => Math.min(prev + 1, detailTotalPages))}
                          disabled={detailPage === detailTotalPages}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailPage(detailTotalPages)}
                          disabled={detailPage === detailTotalPages}
                        >
                          <ChevronsRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </TabsContent>
  </Tabs>

      {/* Batch Delete Confirmation Dialog */}
      <AlertDialog open={isBatchDeleteDialogOpen} onOpenChange={setIsBatchDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Xác nhận xóa hàng loạt
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                Bạn đang chuẩn bị xóa <strong className="text-red-600">{selectedIds.size}</strong> đánh giá.
              </p>
              <p className="text-red-600 font-medium">
                Hành động này không thể hoàn tác. Dữ liệu sẽ bị xóa vĩnh viễn.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchDeleting}>Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBatchDelete}
              disabled={isBatchDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isBatchDeleting ? (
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
    </div>
  );
}
