/**
 * 📊 Monthly Evaluation Report Page
 *
 * Comprehensive report showing candidate evaluation results by:
 * - Month/Date range
 * - Status (Active, Rejected, On Hold)
 * - Evaluation stage (Screening, R1, R2, Final)
 * - Evaluation results (Accept, Reject, Hold, Forward)
 */

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Download,
  Filter,
  Search,
  Star,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Send,
  User,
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
} from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { EvaluationExportService } from "@/services/evaluationExportService";
import { usePermissions } from "@/hooks/usePermissions";
import { PageHeader } from "@/components/ui/responsive-layout";

interface EvaluationWithCandidate {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string | null;
  candidate_status: string;
  evaluation_stage:
    | "screening"
    | "interview_r1"
    | "interview_r2"
    | "final_decision";
  evaluation_type: "accept" | "reject" | "hold" | "forward";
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
  screening: "Screening",
  interview_r1: "Interview R1",
  interview_r2: "Interview R2",
  final_decision: "Final Decision",
};

const TYPE_LABELS = {
  accept: {
    label: "Chấp nhận",
    icon: ThumbsUp,
    color: "bg-green-100 text-green-700",
  },
  reject: {
    label: "Từ chối",
    icon: ThumbsDown,
    color: "bg-red-100 text-red-700",
  },
  hold: {
    label: "Tạm giữ",
    icon: Clock,
    color: "bg-orange-100 text-orange-700",
  },
  forward: {
    label: "Chuyển tiếp",
    icon: Send,
    color: "bg-blue-100 text-blue-700",
  },
};

export default function EvaluationReport() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const [evaluations, setEvaluations] = useState<EvaluationWithCandidate[]>([]);
  const [filteredEvaluations, setFilteredEvaluations] = useState<
    EvaluationWithCandidate[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tab and detail view state
  const [activeTab, setActiveTab] = useState<"overview" | "detail">("overview");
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
    const startDate = new Date(year, month, 1).toISOString().split("T")[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];
    return { startDate, endDate };
  };

  const { startDate: initialStart, endDate: initialEnd } =
    getCurrentMonthDates();

  const [filters, setFilters] = useState<FilterState>({
    month: new Date().toISOString().slice(0, 7), // Current month (YYYY-MM)
    startDate: initialStart,
    endDate: initialEnd,
    status: "all",
    evaluationStage: "all",
    evaluationType: "all",
    search: "",
    // Column-level filters
    nameFilter: "",
    emailFilter: "",
    stageFilter: "",
    decisionFilter: "",
  });

  // Detail view filters and sorting
  const [detailFilters, setDetailFilters] = useState({
    stageFilter: "",
    decisionFilter: "",
    evaluatorFilter: "",
    ratingFilter: "",
  });

  const [detailSortField, setDetailSortField] = useState<
    "date" | "stage" | "rating"
  >("date");
  const [detailSortOrder, setDetailSortOrder] = useState<"asc" | "desc">(
    "desc",
  );
  const [detailPage, setDetailPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(20);

  // Delete functionality
  const [isDeletingEvaluation, setIsDeletingEvaluation] = useState<
    string | null
  >(null);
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
      console.log("📊 [EvaluationReport] Fetching evaluations...");

      // Fetch evaluations
      const { data: evaluationsData, error: evalError } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .order("evaluated_at", { ascending: false });

      console.log("📊 [EvaluationReport] Evaluations query result:", {
        count: evaluationsData?.length,
        error: evalError,
      });

      if (evalError) {
        console.error(
          "❌ [EvaluationReport] Evaluations query error:",
          evalError,
        );
        throw evalError;
      }

      // Fetch all candidates (note: candidates table doesn't have status columns)
      const { data: candidatesData, error: candidatesError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone");

      console.log("📊 [EvaluationReport] Candidates query result:", {
        count: candidatesData?.length,
        error: candidatesError,
      });

      if (candidatesError) {
        console.error(
          "❌ [EvaluationReport] Candidates query error:",
          candidatesError,
        );
        throw candidatesError;
      }

      // Create candidates map for fast lookup
      const candidatesMap = new Map(
        (candidatesData || []).map((c) => [c.id, c]),
      );

      console.log(
        "📊 [EvaluationReport] Candidates map size:",
        candidatesMap.size,
      );

      // Transform data by joining manually
      const transformed: EvaluationWithCandidate[] = (evaluationsData || [])
        .map((item: any) => {
          const candidate = candidatesMap.get(item.candidate_id);

          if (!candidate) {
            console.warn(
              "⚠️ [EvaluationReport] Evaluation missing candidate:",
              {
                evaluation_id: item.id,
                candidate_id: item.candidate_id,
              },
            );
            return null;
          }

          return {
            id: item.id,
            candidate_id: item.candidate_id,
            candidate_name: candidate.full_name,
            candidate_email: candidate.email,
            candidate_phone: candidate.phone,
            candidate_status: "Active", // Default status since candidates table doesn't have status column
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
            decision_reason: item.decision_reason,
          };
        })
        .filter((item): item is EvaluationWithCandidate => item !== null);

      console.log("✅ [EvaluationReport] Transformed data:", {
        count: transformed.length,
        sample: transformed[0],
      });

      setEvaluations(transformed);
    } catch (error) {
      console.error("Error fetching evaluations:", error);
      toast.error(t("hr.errorLoadingDataDesc"));
    } finally {
      setIsLoading(false);
    }
  };

  // Helper: Update dates when month changes
  const handleMonthChange = (month: string) => {
    if (month) {
      const [year, monthNum] = month.split("-").map(Number);
      const startDate = new Date(year, monthNum - 1, 1)
        .toISOString()
        .split("T")[0];
      const endDate = new Date(year, monthNum, 0).toISOString().split("T")[0];

      setFilters({
        ...filters,
        month,
        startDate,
        endDate,
      });
    } else {
      setFilters({ ...filters, month: "" });
    }
  };

  // Helper: Clear month when date range changes
  const handleDateRangeChange = (
    field: "startDate" | "endDate",
    value: string,
  ) => {
    setFilters({
      ...filters,
      month: "", // Clear month when manually setting date range
      [field]: value,
    });
  };

  const applyFilters = () => {
    let filtered = [...evaluations];

    // Filter by date range (either from month or manual input)
    if (filters.startDate || filters.endDate) {
      filtered = filtered.filter((e) => {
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
    if (filters.status !== "all") {
      filtered = filtered.filter((e) => e.candidate_status === filters.status);
    }

    // Filter by evaluation stage
    if (filters.evaluationStage !== "all") {
      filtered = filtered.filter(
        (e) => e.evaluation_stage === filters.evaluationStage,
      );
    }

    // Filter by evaluation type
    if (filters.evaluationType !== "all") {
      filtered = filtered.filter(
        (e) => e.evaluation_type === filters.evaluationType,
      );
    }

    // Filter by search (name or email)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.candidate_name.toLowerCase().includes(searchLower) ||
          e.candidate_email.toLowerCase().includes(searchLower),
      );
    }

    // Column-level filters
    if (filters.nameFilter) {
      const nameLower = filters.nameFilter.toLowerCase();
      filtered = filtered.filter((e) =>
        e.candidate_name.toLowerCase().includes(nameLower),
      );
    }

    if (filters.emailFilter) {
      const emailLower = filters.emailFilter.toLowerCase();
      filtered = filtered.filter((e) =>
        e.candidate_email.toLowerCase().includes(emailLower),
      );
    }

    if (filters.stageFilter) {
      filtered = filtered.filter(
        (e) => e.evaluation_stage === filters.stageFilter,
      );
    }

    if (filters.decisionFilter) {
      filtered = filtered.filter(
        (e) => e.evaluation_type === filters.decisionFilter,
      );
    }

    setFilteredEvaluations(filtered);
    // Reset to first page when filters change
    setCurrentPage(1);
  };

  const calculateStatistics = () => {
    const total = filteredEvaluations.length;
    const accept = filteredEvaluations.filter(
      (e) => e.evaluation_type === "accept",
    ).length;
    const reject = filteredEvaluations.filter(
      (e) => e.evaluation_type === "reject",
    ).length;
    const hold = filteredEvaluations.filter(
      (e) => e.evaluation_type === "hold",
    ).length;
    const forward = filteredEvaluations.filter(
      (e) => e.evaluation_type === "forward",
    ).length;

    const avgOverallRating =
      total > 0
        ? (
            filteredEvaluations.reduce((sum, e) => sum + e.overall_rating, 0) /
            total
          ).toFixed(1)
        : "0";

    return { total, accept, reject, hold, forward, avgOverallRating };
  };

  // Calculate evaluation count per candidate
  const getEvaluationCountForCandidate = (candidateId: string): number => {
    return evaluations.filter((e) => e.candidate_id === candidateId).length;
  };

  // Get latest evaluation stage for a candidate
  const getLatestStageForCandidate = (candidateId: string): string => {
    const candidateEvals = evaluations
      .filter((e) => e.candidate_id === candidateId)
      .sort(
        (a, b) =>
          new Date(b.evaluated_at).getTime() -
          new Date(a.evaluated_at).getTime(),
      );

    if (candidateEvals.length === 0) return "-";
    return t(
      "interviewer.rounds." + candidateEvals[0].evaluation_stage,
      candidateEvals[0].evaluation_stage,
    );
  };

  const stats = calculateStatistics();

  // Pagination calculations
  const totalPages = Math.ceil(filteredEvaluations.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedEvaluations = filteredEvaluations.slice(startIndex, endIndex);

  const goToFirstPage = () => setCurrentPage(1);
  const goToLastPage = () => setCurrentPage(totalPages);
  const goToNextPage = () =>
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  const goToPrevPage = () => setCurrentPage((prev) => Math.max(prev - 1, 1));

  // Handle double-click to view candidate details
  const handleRowDoubleClick = (evaluation: EvaluationWithCandidate) => {
    setSelectedCandidate({
      id: evaluation.candidate_id,
      name: evaluation.candidate_name,
      email: evaluation.candidate_email,
    });
    setActiveTab("detail");
  };

  // Get filtered and sorted evaluations for detail view
  const getDetailEvaluations = () => {
    if (!selectedCandidate) return [];

    let detailed = evaluations.filter(
      (e) => e.candidate_id === selectedCandidate.id,
    );

    // Apply filters
    if (detailFilters.stageFilter) {
      detailed = detailed.filter(
        (e) => e.evaluation_stage === detailFilters.stageFilter,
      );
    }
    if (detailFilters.decisionFilter) {
      detailed = detailed.filter(
        (e) => e.evaluation_type === detailFilters.decisionFilter,
      );
    }
    if (detailFilters.evaluatorFilter) {
      detailed = detailed.filter((e) =>
        e.evaluator_name
          .toLowerCase()
          .includes(detailFilters.evaluatorFilter.toLowerCase()),
      );
    }
    if (detailFilters.ratingFilter) {
      const rating = Number(detailFilters.ratingFilter);
      detailed = detailed.filter((e) => e.overall_rating >= rating);
    }

    // Apply sorting
    detailed.sort((a, b) => {
      let comparison = 0;

      if (detailSortField === "date") {
        comparison =
          new Date(a.evaluated_at).getTime() -
          new Date(b.evaluated_at).getTime();
      } else if (detailSortField === "stage") {
        const stageOrder = {
          screening: 1,
          interview_r1: 2,
          interview_r2: 3,
          final_decision: 4,
        };
        comparison =
          stageOrder[a.evaluation_stage] - stageOrder[b.evaluation_stage];
      } else if (detailSortField === "rating") {
        comparison = a.overall_rating - b.overall_rating;
      }

      return detailSortOrder === "asc" ? comparison : -comparison;
    });

    return detailed;
  };

  const detailEvaluations = getDetailEvaluations();
  const detailTotalPages = Math.ceil(detailEvaluations.length / detailPageSize);
  const detailStartIndex = (detailPage - 1) * detailPageSize;
  const detailEndIndex = detailStartIndex + detailPageSize;
  const paginatedDetailEvaluations = detailEvaluations.slice(
    detailStartIndex,
    detailEndIndex,
  );

  // Delete single evaluation
  const deleteEvaluation = async (evaluationId: string) => {
    setIsDeletingEvaluation(evaluationId);
    try {
      console.log("🗑️ [EvaluationReport] Deleting evaluation:", evaluationId);

      const { data, error } = await supabase
        .from("candidate_evaluations")
        .delete()
        .eq("id", evaluationId)
        .select();

      if (error) {
        console.error("❌ [EvaluationReport] Delete error:", error);
        throw error;
      }

      console.log("✅ [EvaluationReport] Delete result:", data);

      if (!data || data.length === 0) {
        throw new Error(t("hr.deleteErrorDesc") || "Delete failed");
      }

      toast.success(t("hr.deleteSuccessTitle"));

      // Refresh data and wait for it to complete
      await fetchEvaluations();
    } catch (error) {
      console.error("Delete evaluation error:", error);
      toast.error(
        error instanceof Error ? error.message : t("hr.deleteErrorDesc"),
      );
    } finally {
      setIsDeletingEvaluation(null);
    }
  };

  // Find and clean duplicate evaluations
  const cleanDuplicateEvaluations = async () => {
    setIsCleaningDuplicates(true);
    try {
      console.log("🧹 [EvaluationReport] Starting duplicate cleanup...");

      // Group evaluations by candidate_id + evaluation_stage
      const groups = new Map<string, EvaluationWithCandidate[]>();

      evaluations.forEach((evaluation) => {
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
          group.sort(
            (a, b) =>
              new Date(b.evaluated_at).getTime() -
              new Date(a.evaluated_at).getTime(),
          );

          // Mark all except the first (latest) for deletion
          for (let i = 1; i < group.length; i++) {
            duplicatesToDelete.push(group[i].id);
          }

          console.log(
            `🗑️ [EvaluationReport] Found ${group.length - 1} duplicates for ${key}`,
          );
        }
      });

      if (duplicatesToDelete.length === 0) {
        toast.info(t("evaluationReport.cleanNoDuplicates"));
        setIsCleaningDuplicates(false);
        return;
      }

      console.log(
        `🗑️ [EvaluationReport] Deleting ${duplicatesToDelete.length} duplicate evaluations`,
      );

      // Delete duplicates in batches
      const batchSize = 10;
      let deleted = 0;

      for (let i = 0; i < duplicatesToDelete.length; i += batchSize) {
        const batch = duplicatesToDelete.slice(i, i + batchSize);
        const { data, error } = await supabase
          .from("candidate_evaluations")
          .delete()
          .in("id", batch)
          .select();

        if (error) {
          console.error("Batch delete error:", error);
          throw error;
        }

        const actualDeleted = data?.length || 0;
        deleted += actualDeleted;
        console.log(
          `🗑️ [EvaluationReport] Batch deleted: ${actualDeleted}/${batch.length}`,
        );
      }

      toast.success(t("evaluationReport.cleanSuccess", { count: deleted }));
      await fetchEvaluations(); // Refresh data
    } catch (error) {
      console.error("Clean duplicates error:", error);
      toast.error(t("common.error"));
    } finally {
      setIsCleaningDuplicates(false);
    }
  };

  // Count duplicates
  const countDuplicates = () => {
    const groups = new Map<string, number>();
    evaluations.forEach((evaluation) => {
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
    paginatedEvaluations.forEach((e) => newSelected.add(e.id));
    setSelectedIds(newSelected);
  };

  const deselectAllOnPage = () => {
    const newSelected = new Set(selectedIds);
    paginatedEvaluations.forEach((e) => newSelected.delete(e.id));
    setSelectedIds(newSelected);
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredEvaluations.map((e) => e.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const isAllOnPageSelected = () => {
    return (
      paginatedEvaluations.length > 0 &&
      paginatedEvaluations.every((e) => selectedIds.has(e.id))
    );
  };

  // Batch delete handler
  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;

    setIsBatchDeleting(true);
    try {
      console.log(
        "🗑️ [EvaluationReport] Batch deleting",
        selectedIds.size,
        "evaluations",
      );

      const idsToDelete = Array.from(selectedIds);
      const batchSize = 10;
      let totalDeleted = 0;

      for (let i = 0; i < idsToDelete.length; i += batchSize) {
        const batch = idsToDelete.slice(i, i + batchSize);
        const { data, error } = await supabase
          .from("candidate_evaluations")
          .delete()
          .in("id", batch)
          .select();

        if (error) {
          console.error("Batch delete error:", error);
          throw error;
        }

        totalDeleted += data?.length || 0;
      }

      toast.success(t("hr.deleteSuccessDesc", { count: totalDeleted }));
      setSelectedIds(new Set());
      await fetchEvaluations();
    } catch (error) {
      console.error("Batch delete error:", error);
      toast.error(t("hr.deleteErrorDesc"));
    } finally {
      setIsBatchDeleting(false);
      setIsBatchDeleteDialogOpen(false);
    }
  };

  const exportToExcel = async () => {
    try {
      if (activeTab === "overview") {
        // Export overview report to Excel
        await EvaluationExportService.exportOverviewToExcel(
          filteredEvaluations,
        );
      } else if (activeTab === "detail" && selectedCandidate) {
        // Export detailed candidate report to Excel
        await EvaluationExportService.exportCandidateDetailToExcel(
          selectedCandidate.name,
          detailEvaluations,
        );
      }
      toast.success(t("evaluationReport.exportSuccess"));
    } catch (error) {
      console.error("Export error:", error);
      toast.error(t("evaluationReport.exportFailed"));
    }
  };

  const exportToCSV = () => {
    try {
      if (activeTab === "overview") {
        // Export overview report to CSV
        EvaluationExportService.exportOverviewToCSV(filteredEvaluations);
      } else if (activeTab === "detail" && selectedCandidate) {
        // Export detailed candidate report to CSV
        EvaluationExportService.exportCandidateDetailToCSV(
          selectedCandidate.name,
          detailEvaluations,
        );
      }
      toast.success(t("evaluationReport.exportCsvSuccess"));
    } catch (error) {
      console.error("Export error:", error);
      toast.error(t("evaluationReport.exportCsvFailed"));
    }
  };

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
      </div>
    );
  };

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title={t("evaluationReport.title")}
          description={
            activeTab === "overview"
              ? t("evaluationReport.descriptionOverview")
              : t("evaluationReport.descriptionDetail", {
                  name: selectedCandidate?.name || "",
                })
          }
          breadcrumbs={[
            { label: t("sidebar.menu.Trang chủ"), href: "/" },
            {
              label: t("sidebar.menu.Evaluation"),
              href: "/reports/evaluation",
            },
          ]}
          actions={
            <div className="flex items-center gap-2">
              {activeTab === "detail" && (
                <Button
                  onClick={() => setActiveTab("overview")}
                  variant="outline"
                  size="sm"
                  className="header-action-button transition-all"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t("analytics.backBtn")}
                </Button>
              )}
              <Button
                onClick={fetchEvaluations}
                variant="outline"
                size="sm"
                disabled={isLoading}
                className="header-action-button transition-all"
              >
                <Filter className="h-4 w-4 mr-2" />
                {t("evaluationReport.filterData")}
              </Button>
              {can.exportEvaluation() && (
                <Button
                  variant="outline"
                  onClick={exportToExcel}
                  size="sm"
                  className="bg-white !text-green-700 hover:bg-white/90 font-bold border-none shadow-sm"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t("evaluationReport.excelExport")}
                </Button>
              )}
              {can.exportEvaluation() && (
                <Button
                  onClick={exportToCSV}
                  variant="outline"
                  size="sm"
                  className="header-action-button transition-all"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t("evaluationReport.csvExport")}
                </Button>
              )}
            </div>
          }
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Selection Toolbar (Conditional) */}
          {activeTab === "overview" && selectedIds.size > 0 && (
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-red-100 shadow-sm animate-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <Badge className="bg-red-600 text-white px-3 py-1">
                  {t("evaluationReport.selectionSelected", {
                    count: selectedIds.size,
                  })}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={deselectAll}
                  className="text-muted-foreground hover:text-red-600"
                >
                  {t("evaluationReport.deselectBtn")}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    selectedIds.size === filteredEvaluations.length
                      ? deselectAll()
                      : selectAllFiltered()
                  }
                >
                  {selectedIds.size === filteredEvaluations.length
                    ? t("evaluationReport.deselectBtn")
                    : t("evaluationReport.selectAllPage")}
                </Button>
                {can.deleteEvaluation() && (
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
                    {t("common.delete")} {selectedIds.size}{" "}
                    {t("sidebar.menu.Evaluation").toLowerCase()}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Duplicates Alert (Conditional) */}
          {can.deleteEvaluation() &&
            countDuplicates() > 0 &&
            selectedIds.size === 0 && (
              <Card className="bg-amber-50 border-amber-200 shadow-none">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-amber-900">
                        {t("analytics.rejectionTitle")}
                      </p>
                      <p className="text-xs text-amber-700">
                        {t("evaluationReport.duplicatesFound", {
                          count: countDuplicates(),
                        })}
                      </p>
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-amber-400 text-amber-700 hover:bg-amber-100"
                        disabled={isCleaningDuplicates}
                      >
                        {t("evaluationReport.duplicateCleanupBtn")}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t("evaluationReport.duplicateCleanupBtn")}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t("evaluationReport.confirmBatchDeleteDesc", {
                            count: countDuplicates(),
                          })}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>
                          {t("common.cancel")}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={cleanDuplicateEvaluations}
                          className="bg-amber-600 hover:bg-amber-700"
                        >
                          {t("evaluationReport.duplicateCleanupBtn")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardContent>
              </Card>
            )}
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "overview" | "detail")}
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="overview">
            {t("evaluationReport.tabs.overview")}
          </TabsTrigger>
          <TabsTrigger value="detail" disabled={!selectedCandidate}>
            {t("evaluationReport.tabs.detail")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>
                  {t("evaluationReport.statistics.total")}
                </CardDescription>
                <CardTitle className="text-3xl">{stats.total}</CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <ThumbsUp className="h-3 w-3 text-green-600" />
                  {t("evaluationReport.statistics.accept")}
                </CardDescription>
                <CardTitle className="text-3xl text-green-600">
                  {stats.accept}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <ThumbsDown className="h-3 w-3 text-red-600" />
                  {t("evaluationReport.statistics.reject")}
                </CardDescription>
                <CardTitle className="text-3xl text-red-600">
                  {stats.reject}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-orange-600" />
                  {t("evaluationReport.statistics.hold")}
                </CardDescription>
                <CardTitle className="text-3xl text-orange-600">
                  {stats.hold}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Send className="h-3 w-3 text-blue-600" />
                  {t("evaluationReport.statistics.forward")}
                </CardDescription>
                <CardTitle className="text-3xl text-blue-600">
                  {stats.forward}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Star className="h-3 w-3 text-yellow-600" />
                  {t("evaluationReport.statistics.avgRating")}
                </CardDescription>
                <CardTitle className="text-3xl text-yellow-600">
                  {stats.avgOverallRating}/5
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                {t("analytics.filterTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Month Picker */}
                <div className="space-y-2">
                  <Label htmlFor="month">
                    {t("common.language") === "vi" ? "Tháng" : "Month"}
                  </Label>
                  <Input
                    id="month"
                    type="month"
                    value={filters.month}
                    onChange={(e) => handleMonthChange(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("common.language") === "vi"
                      ? "Tự động thiết lập từ ngày → đến ngày"
                      : "Auto set from date → to date"}
                  </p>
                </div>

                {/* Date Range */}
                <div className="space-y-2">
                  <Label htmlFor="startDate">
                    {t("warehouseReport.dateFrom")}
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) =>
                      handleDateRangeChange("startDate", e.target.value)
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {filters.month
                      ? `(${t("common.language") === "vi" ? "Từ tháng" : "From month"}: ${filters.month})`
                      : t("common.language") === "vi"
                        ? "Tùy chỉnh"
                        : "Custom"}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">{t("warehouseReport.dateTo")}</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) =>
                      handleDateRangeChange("endDate", e.target.value)
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {filters.month
                      ? `(${t("common.language") === "vi" ? "Từ tháng" : "From month"}: ${filters.month})`
                      : t("common.language") === "vi"
                        ? "Tùy chỉnh"
                        : "Custom"}
                  </p>
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <Label>
                    {t("common.language") === "vi"
                      ? "Trạng thái ứng viên"
                      : "Candidate Status"}
                  </Label>
                  <Select
                    value={filters.status}
                    onValueChange={(value) =>
                      setFilters({ ...filters, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("common.all")}</SelectItem>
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
                  <Label>{t("analytics.evaluationStageLabel")}</Label>
                  <Select
                    value={filters.evaluationStage}
                    onValueChange={(value) =>
                      setFilters({ ...filters, evaluationStage: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("common.all")}</SelectItem>
                      <SelectItem value="screening">
                        {t("interviewer.rounds.screening")}
                      </SelectItem>
                      <SelectItem value="interview_r1">
                        {t("interviewer.rounds.interview_r1")}
                      </SelectItem>
                      <SelectItem value="interview_r2">
                        {t("interviewer.rounds.interview_r2")}
                      </SelectItem>
                      <SelectItem value="final_decision">
                        {t("interviewer.rounds.final_decision")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Evaluation Type Filter */}
                <div className="space-y-2">
                  <Label>{t("analytics.decisionTypeLabel")}</Label>
                  <Select
                    value={filters.evaluationType}
                    onValueChange={(value) =>
                      setFilters({ ...filters, evaluationType: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("common.all")}</SelectItem>
                      <SelectItem value="accept">
                        {t("evaluationReport.statistics.accept")}
                      </SelectItem>
                      <SelectItem value="reject">
                        {t("evaluationReport.statistics.reject")}
                      </SelectItem>
                      <SelectItem value="hold">
                        {t("evaluationReport.statistics.hold")}
                      </SelectItem>
                      <SelectItem value="forward">
                        {t("evaluationReport.statistics.forward")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Search */}
                <div className="space-y-2 lg:col-span-2">
                  <Label htmlFor="search">
                    {t("common.search")} (Name/Email)
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="search"
                      placeholder={t("hr.searchPlaceholder")}
                      value={filters.search}
                      onChange={(e) =>
                        setFilters({ ...filters, search: e.target.value })
                      }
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
                  {t("common.language") === "vi"
                    ? `Kết quả (${filteredEvaluations.length} đánh giá)`
                    : `Results (${filteredEvaluations.length} evaluations)`}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground">
                    {t("common.language") === "vi" ? "Hiển thị:" : "Show:"}
                  </Label>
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
                  <p className="text-sm text-muted-foreground">
                    {t("common.loading")}
                  </p>
                </div>
              ) : filteredEvaluations.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {t("evaluationReport.noEvaluations")}
                  </p>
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
                              aria-label={t("evaluationReport.selectAllPage")}
                            />
                          </TableHead>
                          <TableHead className="w-[180px]">
                            {t("evaluationReport.columns.candidate")}
                          </TableHead>
                          <TableHead className="w-[200px]">
                            {t("common.email")}
                          </TableHead>
                          <TableHead className="w-[100px]">
                            {t("analytics.tableEvaluations")}
                          </TableHead>
                          <TableHead className="w-[120px]">Round</TableHead>
                          <TableHead className="w-[120px]">
                            {t("evaluationReport.columns.stage")}
                          </TableHead>
                          <TableHead className="w-[130px]">
                            {t("evaluationReport.columns.decision")}
                          </TableHead>
                          <TableHead className="w-[100px]">Rating</TableHead>
                          <TableHead className="w-[150px]">
                            {t("evaluationReport.columns.evaluator")}
                          </TableHead>
                          <TableHead className="w-[120px]">
                            {t("evaluationReport.columns.evaluatedAt")}
                          </TableHead>
                          <TableHead className="w-[80px]">
                            {t("evaluationReport.columns.actions")}
                          </TableHead>
                        </TableRow>
                        {/* Column-level filters */}
                        <TableRow className="bg-gray-50/50">
                          <TableHead className="py-2">
                            {/* Checkbox column - no filter */}
                          </TableHead>
                          <TableHead className="py-2">
                            <Input
                              placeholder={`${t("common.search")}...`}
                              value={filters.nameFilter}
                              onChange={(e) =>
                                setFilters({
                                  ...filters,
                                  nameFilter: e.target.value,
                                })
                              }
                              className="h-8 text-xs"
                            />
                          </TableHead>
                          <TableHead className="py-2">
                            <Input
                              placeholder={`${t("common.search")}...`}
                              value={filters.emailFilter}
                              onChange={(e) =>
                                setFilters({
                                  ...filters,
                                  emailFilter: e.target.value,
                                })
                              }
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
                              onValueChange={(value) =>
                                setFilters({
                                  ...filters,
                                  stageFilter: value === "all" ? "" : value,
                                })
                              }
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder={t("common.all")} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">
                                  {t("common.all")}
                                </SelectItem>
                                <SelectItem value="screening">
                                  Screening
                                </SelectItem>
                                <SelectItem value="interview_r1">R1</SelectItem>
                                <SelectItem value="interview_r2">R2</SelectItem>
                                <SelectItem value="final_decision">
                                  Final
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableHead>
                          <TableHead className="py-2">
                            <Select
                              value={filters.decisionFilter || "all"}
                              onValueChange={(value) =>
                                setFilters({
                                  ...filters,
                                  decisionFilter: value === "all" ? "" : value,
                                })
                              }
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder={t("common.all")} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">
                                  {t("common.all")}
                                </SelectItem>
                                <SelectItem value="accept">
                                  {t("evaluationReport.statistics.accept")}
                                </SelectItem>
                                <SelectItem value="reject">
                                  {t("evaluationReport.statistics.reject")}
                                </SelectItem>
                                <SelectItem value="hold">
                                  {t("evaluationReport.statistics.hold")}
                                </SelectItem>
                                <SelectItem value="forward">
                                  {t("evaluationReport.statistics.forward")}
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableHead>
                          <TableHead className="py-2" colSpan={4}>
                            {/* Clear filters button */}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setFilters({
                                  ...filters,
                                  nameFilter: "",
                                  emailFilter: "",
                                  stageFilter: "",
                                  decisionFilter: "",
                                })
                              }
                              className="h-8 text-xs"
                            >
                              {t("misa.clearFilters")}
                            </Button>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedEvaluations.map((evaluation) => {
                          const typeConfig =
                            TYPE_LABELS[evaluation.evaluation_type];
                          const TypeIcon = typeConfig.icon;
                          const evaluationCount =
                            getEvaluationCountForCandidate(
                              evaluation.candidate_id,
                            );
                          const latestStage = getLatestStageForCandidate(
                            evaluation.candidate_id,
                          );
                          const isSelected = selectedIds.has(evaluation.id);

                          return (
                            <TableRow
                              key={evaluation.id}
                              onDoubleClick={() =>
                                handleRowDoubleClick(evaluation)
                              }
                              className={`cursor-pointer hover:bg-gray-50 ${isSelected ? "bg-red-50" : ""}`}
                            >
                              <TableCell>
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() =>
                                    toggleSelection(evaluation.id)
                                  }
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
                                <Badge
                                  variant="outline"
                                  className="bg-blue-50 text-blue-700"
                                >
                                  {t("analytics.rejectionCount", {
                                    count: evaluationCount,
                                  })}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="secondary"
                                  className="bg-purple-50 text-purple-700"
                                >
                                  {latestStage}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary">
                                  {t(
                                    "interviewer.rounds." +
                                      evaluation.evaluation_stage,
                                    evaluation.evaluation_stage,
                                  )}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge className={typeConfig.color}>
                                  <TypeIcon className="h-3 w-3 mr-1" />
                                  {t(
                                    "evaluationReport.statistics." +
                                      evaluation.evaluation_type,
                                    typeConfig.label,
                                  )}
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
                                {new Date(
                                  evaluation.evaluated_at,
                                ).toLocaleDateString(
                                  t("common.language") === "vi"
                                    ? "vi-VN"
                                    : "en-US",
                                )}
                              </TableCell>
                              <TableCell>
                                {can.deleteEvaluation() && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                        disabled={
                                          isDeletingEvaluation === evaluation.id
                                        }
                                      >
                                        {isDeletingEvaluation ===
                                        evaluation.id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>
                                          {t("common.delete")}{" "}
                                          {t(
                                            "sidebar.menu.Evaluation",
                                          ).toLowerCase()}
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                          {t("common.language") === "vi"
                                            ? "Bạn có chắc muốn xóa đánh giá này?"
                                            : "Are you sure you want to delete this evaluation?"}
                                          <br />
                                          <strong>
                                            {t(
                                              "evaluationReport.columns.candidate",
                                            )}
                                            :
                                          </strong>{" "}
                                          {evaluation.candidate_name}
                                          <br />
                                          <strong>
                                            {t(
                                              "evaluationReport.columns.stage",
                                            )}
                                            :
                                          </strong>{" "}
                                          {t(
                                            "interviewer.rounds." +
                                              evaluation.evaluation_stage,
                                            evaluation.evaluation_stage,
                                          )}
                                          <br />
                                          <strong>
                                            {t("common.date")}:
                                          </strong>{" "}
                                          {new Date(
                                            evaluation.evaluated_at,
                                          ).toLocaleDateString(
                                            t("common.language") === "vi"
                                              ? "vi-VN"
                                              : "en-US",
                                          )}
                                          <br />
                                          <br />
                                          <span className="text-red-600">
                                            {t("common.language") === "vi"
                                              ? "Thao tác này không thể hoàn tác!"
                                              : "This action cannot be undone!"}
                                          </span>
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>
                                          {t("common.cancel")}
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() =>
                                            deleteEvaluation(evaluation.id)
                                          }
                                          className="bg-red-600 hover:bg-red-700"
                                        >
                                          {t("common.delete")}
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
                        {t("hr.showingResults", {
                          start: startIndex + 1,
                          end: Math.min(endIndex, filteredEvaluations.length),
                          total: filteredEvaluations.length,
                        })}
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
                          {t("interviewer.pageText")} {currentPage} /{" "}
                          {totalPages}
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
                      {t("analytics.funnelEvaluations", {
                        count: detailEvaluations.length,
                      })}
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
                    {t("common.language") === "vi"
                      ? "Lọc và sắp xếp"
                      : "Filter and Sort"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Stage Filter */}
                    <div className="space-y-2">
                      <Label>{t("evaluationReport.columns.stage")}</Label>
                      <Select
                        value={detailFilters.stageFilter || "all"}
                        onValueChange={(value) =>
                          setDetailFilters({
                            ...detailFilters,
                            stageFilter: value === "all" ? "" : value,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t("common.all")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t("common.all")}</SelectItem>
                          <SelectItem value="screening">Screening</SelectItem>
                          <SelectItem value="interview_r1">
                            Interview R1
                          </SelectItem>
                          <SelectItem value="interview_r2">
                            Interview R2
                          </SelectItem>
                          <SelectItem value="final_decision">
                            Final Decision
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Decision Filter */}
                    <div className="space-y-2">
                      <Label>{t("evaluationReport.columns.decision")}</Label>
                      <Select
                        value={detailFilters.decisionFilter || "all"}
                        onValueChange={(value) =>
                          setDetailFilters({
                            ...detailFilters,
                            decisionFilter: value === "all" ? "" : value,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t("common.all")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t("common.all")}</SelectItem>
                          <SelectItem value="accept">
                            {t("evaluationReport.statistics.accept")}
                          </SelectItem>
                          <SelectItem value="reject">
                            {t("evaluationReport.statistics.reject")}
                          </SelectItem>
                          <SelectItem value="hold">
                            {t("evaluationReport.statistics.hold")}
                          </SelectItem>
                          <SelectItem value="forward">
                            {t("evaluationReport.statistics.forward")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Evaluator Filter */}
                    <div className="space-y-2">
                      <Label>{t("evaluationReport.columns.evaluator")}</Label>
                      <Input
                        placeholder={`${t("common.search")}...`}
                        value={detailFilters.evaluatorFilter}
                        onChange={(e) =>
                          setDetailFilters({
                            ...detailFilters,
                            evaluatorFilter: e.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Sort Field */}
                    <div className="space-y-2">
                      <Label>
                        {t("common.language") === "vi"
                          ? "Sắp xếp theo"
                          : "Sort by"}
                      </Label>
                      <Select
                        value={detailSortField}
                        onValueChange={(value) =>
                          setDetailSortField(
                            value as "date" | "stage" | "rating",
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="date">
                            {t("evaluationReport.columns.evaluatedAt")}
                          </SelectItem>
                          <SelectItem value="stage">
                            {t("evaluationReport.columns.stage")}
                          </SelectItem>
                          <SelectItem value="rating">
                            {t("evaluationReport.columns.overall")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Sort Order */}
                    <div className="space-y-2">
                      <Label>
                        {t("common.language") === "vi" ? "Thứ tự" : "Order"}
                      </Label>
                      <Select
                        value={detailSortOrder}
                        onValueChange={(value) =>
                          setDetailSortOrder(value as "asc" | "desc")
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">
                            {t("common.language") === "vi"
                              ? "Tăng dần"
                              : "Ascending"}
                          </SelectItem>
                          <SelectItem value="desc">
                            {t("common.language") === "vi"
                              ? "Giảm dần"
                              : "Descending"}
                          </SelectItem>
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
                      {t("evaluationReport.tabs.detail")} (
                      {detailEvaluations.length})
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground">
                        {t("common.language") === "vi" ? "Hiển thị:" : "Show:"}
                      </Label>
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
                      <p className="text-sm text-muted-foreground">
                        {t("evaluationReport.noEvaluations")}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>
                                {t("evaluationReport.columns.stage")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.decision")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.overall")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.technical")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.cultural")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.communication")}
                              </TableHead>
                              <TableHead>
                                {t("common.language") === "vi"
                                  ? "Điểm mạnh"
                                  : "Strengths"}
                              </TableHead>
                              <TableHead>
                                {t("common.language") === "vi"
                                  ? "Điểm yếu"
                                  : "Weaknesses"}
                              </TableHead>
                              <TableHead>{t("common.notes")}</TableHead>
                              <TableHead>
                                {t("common.language") === "vi"
                                  ? "Lý do quyết định"
                                  : "Decision reason"}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.evaluator")}
                              </TableHead>
                              <TableHead>
                                {t("evaluationReport.columns.evaluatedAt")}
                              </TableHead>
                              <TableHead>
                                {t("common.language") === "vi"
                                  ? "PV tiếp theo"
                                  : "Next Interview"}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {paginatedDetailEvaluations.map((evaluation) => {
                              const typeConfig =
                                TYPE_LABELS[evaluation.evaluation_type];
                              const TypeIcon = typeConfig.icon;

                              return (
                                <TableRow key={evaluation.id}>
                                  <TableCell>
                                    <Badge variant="secondary">
                                      {t(
                                        "interviewer.rounds." +
                                          evaluation.evaluation_stage,
                                        evaluation.evaluation_stage,
                                      )}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    <Badge className={typeConfig.color}>
                                      <TypeIcon className="h-3 w-3 mr-1" />
                                      {t(
                                        "evaluationReport.statistics." +
                                          evaluation.evaluation_type,
                                        typeConfig.label,
                                      )}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    {renderStarRating(
                                      evaluation.overall_rating,
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {renderStarRating(
                                      evaluation.technical_rating,
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {renderStarRating(
                                      evaluation.cultural_fit_rating,
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {renderStarRating(
                                      evaluation.communication_rating,
                                    )}
                                  </TableCell>
                                  <TableCell className="max-w-xs">
                                    {evaluation.strengths &&
                                    evaluation.strengths.length > 0 ? (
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
                                    {evaluation.weaknesses &&
                                    evaluation.weaknesses.length > 0 ? (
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
                                    {evaluation.notes || (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </TableCell>
                                  <TableCell className="max-w-xs text-xs">
                                    {evaluation.decision_reason || (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-sm">
                                    {evaluation.evaluator_name}
                                    <span className="text-xs text-muted-foreground block">
                                      ({evaluation.evaluator_role})
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                    {new Date(
                                      evaluation.evaluated_at,
                                    ).toLocaleDateString(
                                      t("common.language") === "vi"
                                        ? "vi-VN"
                                        : "en-US",
                                    )}
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                    {evaluation.next_interview_date ? (
                                      new Date(
                                        evaluation.next_interview_date,
                                      ).toLocaleDateString(
                                        t("common.language") === "vi"
                                          ? "vi-VN"
                                          : "en-US",
                                      )
                                    ) : (
                                      <span className="text-gray-400">-</span>
                                    )}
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
                            {t("hr.showingResults", {
                              start: detailStartIndex + 1,
                              end: Math.min(
                                detailEndIndex,
                                detailEvaluations.length,
                              ),
                              total: detailEvaluations.length,
                            })}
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
                              onClick={() =>
                                setDetailPage((prev) => Math.max(prev - 1, 1))
                              }
                              disabled={detailPage === 1}
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <div className="text-sm font-medium">
                              {t("interviewer.pageText")} {detailPage} /{" "}
                              {detailTotalPages}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setDetailPage((prev) =>
                                  Math.min(prev + 1, detailTotalPages),
                                )
                              }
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
      <AlertDialog
        open={isBatchDeleteDialogOpen}
        onOpenChange={setIsBatchDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              {t("evaluationReport.confirmBatchDeleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                {t("common.language") === "vi" ? (
                  <>
                    Bạn đang chuẩn bị xóa{" "}
                    <strong className="text-red-600">{selectedIds.size}</strong>{" "}
                    đánh giá.
                  </>
                ) : (
                  <>
                    You are about to delete{" "}
                    <strong className="text-red-600">{selectedIds.size}</strong>{" "}
                    evaluations.
                  </>
                )}
              </p>
              <p className="text-red-600 font-medium">
                {t("evaluationReport.confirmBatchDeleteDesc", {
                  count: selectedIds.size,
                })}
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchDeleting}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBatchDelete}
              disabled={isBatchDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isBatchDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t("common.deleting")}
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t("common.delete")} {selectedIds.size}{" "}
                  {t("sidebar.menu.Evaluation").toLowerCase()}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
