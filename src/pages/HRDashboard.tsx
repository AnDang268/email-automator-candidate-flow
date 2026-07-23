import { useState, useEffect, useCallback, useMemo } from "react";
import {
  UserPlus,
  Download,
  Users,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Upload,
  CheckCircle2,
  Clock,
  UserX,
  Target,
  Star,
  Mail,
  Award,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useSearchParams } from "react-router-dom";
import { CandidateService } from "@/services/candidateService";
import { useTranslation } from "react-i18next";

import { positionsService } from "@/services/positionsService";
import { CandidateWithApplication } from "@/types/database";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
  ListView,
  MobileCard,
} from "@/components/ui/responsive-layout";
import {
  HeaderActionButton,
  HeaderActionButtonGroup,
} from "@/components/ui/header-action-button";
import { AssetTableHeader } from "@/components/ui/asset-table-header";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { ImportCandidatesDialog } from "@/components/ImportCandidatesDialog";
import { EnhancedBatchImportDialog } from "@/components/EnhancedBatchImportDialog";
import { ExportCandidatesDialog } from "@/components/ExportCandidatesDialog";
import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { DeleteCandidateDialog } from "@/components/DeleteCandidateDialog";
import { BulkDeleteDialog } from "@/components/BulkDeleteDialog";
import { EmailSendDialog } from "@/components/EmailSendDialog";
import { BulkEmailDialog } from "@/components/BulkEmailDialog";
import { CandidateEvaluationDialog } from "@/components/CandidateEvaluationDialog";
import { ScheduledEmailDialog } from "@/components/ScheduledEmailDialog";
import { ScheduledEmailManagement } from "@/components/ScheduledEmailManagement";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import { useTableExport } from "@/hooks/useTableExport";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { formatters } from "@/utils/tableExport";

const HRDashboard = () => {
  const { t, i18n } = useTranslation();
  const { can } = usePermissions();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // State management
  const [candidates, setCandidates] = useState<CandidateWithApplication[]>([]);
  const [talentPoolCandidates, setTalentPoolCandidates] = useState<
    CandidateWithApplication[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [candidateStats, setCandidateStats] = useState({
    total: 0,
    pending: 0,
    interview: 0,
    accepted: 0,
    rejected: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all"); // ⭐ Default to show all candidates
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [positionFilter, setPositionFilter] = useState<string>("all");

  // 🗂️ Pagination state (Pattern 9)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Bulk selection state
  const [selectedCandidates, setSelectedCandidates] = useState<
    CandidateWithApplication[]
  >([]);
  const [showBulkEmailDialog, setShowBulkEmailDialog] = useState(false);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Positions state
  const [positions, setPositions] = useState<any[]>([]);

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showBatchImportDialog, setShowBatchImportDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [editCandidate, setEditCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [candidateToDelete, setCandidateToDelete] =
    useState<CandidateWithApplication | null>(null);
  const [applicationCandidate, setApplicationCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [emailCandidate, setEmailCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [scheduledEmailCandidate, setScheduledEmailCandidate] =
    useState<CandidateWithApplication | null>(null);

  // 📊 Evaluation dialog state (optional feature - non-intrusive)
  const [evaluationCandidate, setEvaluationCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);

  // 📤 Export functionality for Candidates
  const candidatesExport = useTableExport({
    filename: "danh-sach-ung-vien",
    columns: [
      { key: "full_name", label: t("auth.fullName") },
      { key: "email", label: t("auth.email") },
      {
        key: "phone",
        label: i18n.language === "vi" ? "Số điện thoại" : "Phone Number",
      },
      { key: "position", label: t("hr.filterPosition").replace(":", "") },
      { key: "source", label: t("masterData.tabs.sources") },
      {
        key: "status",
        label: i18n.language === "vi" ? "Trạng thái" : "Status",
      },
      {
        key: "created_at",
        label: i18n.language === "vi" ? "Ngày tạo" : "Created At",
        format: formatters.datetime,
      },
    ],
  });

  // 📤 Export functionality for Talent Pool
  const talentPoolExport = useTableExport({
    filename: "talent-pool",
    columns: [
      { key: "full_name", label: t("auth.fullName") },
      { key: "email", label: t("auth.email") },
      {
        key: "phone",
        label: i18n.language === "vi" ? "Số điện thoại" : "Phone Number",
      },
      { key: "position", label: t("hr.filterPosition").replace(":", "") },
      { key: "source", label: t("masterData.tabs.sources") },
      {
        key: "created_at",
        label: i18n.language === "vi" ? "Ngày thêm" : "Added At",
        format: formatters.datetime,
      },
    ],
  });

  // Fetch candidate statistics based on current tab
  const fetchCandidateStats = useCallback(async (currentTab: string) => {
    try {
      const tabType =
        currentTab === "talent-pool" ? "talent-pool" : "candidates";
      console.log(`📊 Dashboard: Fetching stats for tab: ${tabType}`);

      const statsResult = await CandidateService.getCandidateStats(tabType);

      if (statsResult.success && statsResult.stats) {
        setCandidateStats(statsResult.stats);
        console.log("✅ Dashboard: Stats loaded:", statsResult.stats);
      } else {
        console.warn("⚠️ Dashboard: Stats fetch failed");
        setCandidateStats({
          total: 0,
          pending: 0,
          interview: 0,
          accepted: 0,
          rejected: 0,
        });
      }
    } catch (error) {
      console.error("❌ Dashboard: Error loading stats:", error);
      setCandidateStats({
        total: 0,
        pending: 0,
        interview: 0,
        accepted: 0,
        rejected: 0,
      });
    }
  }, []);

  // Fetch candidates data and dashboard stats with improved error handling
  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 Dashboard: Starting data fetch...");

      // Get current tab
      const currentTab = searchParams.get("tab") || "candidates";

      // Fetch stats for current tab
      await fetchCandidateStats(currentTab);

      // 🗂️ Fetch candidates with PAGINATION + FILTERS (Pattern 9)
      const candidatesResult =
        await CandidateService.getCandidatesWithApplicationsPaginated({
          page,
          pageSize,
          sortBy: "created_at",
          sortOrder: "desc",
          statusFilter, // ⭐ Pass filters to server
          searchTerm,
          sourceFilter,
          positionFilter,
        });
      console.log(
        "📊 Dashboard: Paginated candidates result:",
        candidatesResult,
      );

      if (candidatesResult.success && Array.isArray(candidatesResult.data)) {
        setCandidates(candidatesResult.data);
        setTotalCount(candidatesResult.total || 0);
        console.log(
          `✅ Dashboard: Loaded ${candidatesResult.data.length} candidates (page ${page}/${candidatesResult.totalPages}, total: ${candidatesResult.total})`,
        );
      } else {
        console.warn(
          "⚠️ Dashboard: Candidates fetch failed, using fallback:",
          candidatesResult,
        );
        setCandidates([]);
        setTotalCount(0);
      }

      // Try to fetch talent pool (may not exist in current implementation)
      try {
        const talentPoolResult =
          await CandidateService.getTalentPoolCandidates?.();
        if (talentPoolResult?.success && Array.isArray(talentPoolResult.data)) {
          setTalentPoolCandidates(talentPoolResult.data);
        } else {
          setTalentPoolCandidates([]);
        }
      } catch (talentError) {
        console.log("⚠️ Dashboard: Talent pool not available:", talentError);
        setTalentPoolCandidates([]);
      }
    } catch (error) {
      console.error("❌ Dashboard: Error loading data:", error);

      toast({
        title: t("hr.errorLoadingData"),
        description: t("hr.errorLoadingDataDesc"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [
    toast,
    page,
    pageSize,
    statusFilter,
    searchTerm,
    sourceFilter,
    positionFilter,
    searchParams,
    fetchCandidateStats,
  ]); // ⭐ Add filter dependencies

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  // Load positions for dropdown
  useEffect(() => {
    const loadPositions = async () => {
      try {
        const result = await positionsService.getActivePositions();
        if (result.success) {
          setPositions(result.data || []);
        }
      } catch (error) {
        console.error("Failed to load positions:", error);
      }
    };
    loadPositions();
  }, []);

  // Handle URL parameters for deep linking
  useEffect(() => {
    const candidateId = searchParams.get("candidate");
    const action = searchParams.get("action");

    // Handle actions only once, then clear to prevent re-triggering
    if (action === "add-candidate") {
      setShowAddDialog(true);
      // Clear action parameter after handling
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete("action");
      setSearchParams(newSearchParams, { replace: true });
    } else if (action === "import") {
      setShowImportDialog(true);
      // Clear action parameter after handling
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete("action");
      setSearchParams(newSearchParams, { replace: true });
    }

    // Handle candidate-specific actions
    if (
      candidateId &&
      action === "create-app" &&
      Array.isArray(talentPoolCandidates)
    ) {
      const candidate = talentPoolCandidates.find((c) => c.id === candidateId);
      if (candidate) {
        setSelectedCandidate(candidate);
        // Clear parameters after handling
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete("action");
        newSearchParams.delete("candidate");
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, talentPoolCandidates, setSearchParams]);

  // Statistics calculations - Use candidateStats from server
  const stats = useMemo(() => {
    console.log("📊 Using candidate stats:", candidateStats);
    return candidateStats;
  }, [candidateStats]);

  // Filtered candidates - NO CLIENT-SIDE FILTERING (already filtered by server)
  const filteredCandidates = useMemo(() => {
    if (!candidates || !Array.isArray(candidates)) {
      console.log("📊 No candidates array:", { type: typeof candidates });
      return [];
    }

    // ⭐ Server already filtered - just return as-is
    console.log("📊 Using server-filtered candidates:", {
      count: candidates.length,
      totalCount,
      statusFilter,
      searchTerm,
      sourceFilter,
    });

    return candidates;
  }, [candidates, totalCount, statusFilter, searchTerm, sourceFilter]);

  // Event handlers
  const handleStatClick = (status: string) => {
    setStatusFilter(status === "total" ? "all" : status.toUpperCase());
    setPage(1); // ⭐ Reset to page 1 when filter changes
  };

  // Removed unused handleRefresh function

  const handleViewCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
  };

  const handleEditCandidate = (candidate: CandidateWithApplication) => {
    setEditCandidate(candidate);
  };

  const handleDeleteCandidate = (candidate: CandidateWithApplication) => {
    setCandidateToDelete(candidate);
  };

  // Bulk selection handlers
  const handleSelectCandidate = (
    candidate: CandidateWithApplication,
    checked: boolean,
  ) => {
    if (checked) {
      setSelectedCandidates((prev) => [...prev, candidate]);
    } else {
      setSelectedCandidates((prev) =>
        prev.filter((c) => c.id !== candidate.id),
      );
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Use correct data source based on active tab
      const currentTab = searchParams.get("tab") || "candidates";
      const currentCandidates =
        currentTab === "talent-pool"
          ? talentPoolCandidates
          : filteredCandidates;
      setSelectedCandidates(currentCandidates);
    } else {
      setSelectedCandidates([]);
    }
  };

  const handleBulkEmailComplete = () => {
    setSelectedCandidates([]);
    setShowBulkEmailDialog(false);
    fetchCandidates(); // Refresh data
  };

  const handleBulkDelete = () => {
    setShowBulkDeleteDialog(true);
  };

  const confirmBulkDelete = async () => {
    try {
      setLoading(true);
      const deletePromises = selectedCandidates.map((candidate) =>
        CandidateService.deleteCandidate(candidate.id),
      );

      await Promise.all(deletePromises);

      toast({
        title: t("hr.deleteSuccessTitle"),
        description: t("hr.deleteSuccessDesc", {
          count: selectedCandidates.length,
        }),
      });

      setSelectedCandidates([]);
      setShowBulkDeleteDialog(false);
      fetchCandidates(); // Refresh data
    } catch (error) {
      console.error("Error deleting candidates:", error);
      toast({
        title: t("common.error"),
        description: t("hr.deleteErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setSourceFilter("all");
    setPositionFilter("all");
    setPage(1); // ⭐ Reset to page 1 when clearing filters
  };

  // Render candidate item for list view
  const renderCandidateItem = (candidate: CandidateWithApplication) => {
    const application = candidate.application;
    const statusConfig = {
      PENDING: { label: t("hr.statsPending"), variant: "secondary" as const },
      INTERVIEW: { label: t("hr.statsInterview"), variant: "default" as const },
      ACCEPT: { label: t("hr.statsAccepted"), variant: "default" as const },
      REJECT: { label: t("hr.statsRejected"), variant: "destructive" as const },
    };

    const status =
      application?.status &&
      statusConfig[application.status as keyof typeof statusConfig]
        ? statusConfig[application.status as keyof typeof statusConfig]
        : null;

    const isSelected = selectedCandidates.some((c) => c.id === candidate.id);

    return (
      <div className="flex items-start space-x-3">
        {/* Checkbox for bulk selection */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) =>
            handleSelectCandidate(candidate, checked as boolean)
          }
          className="mt-4"
        />

        <div className="flex-1">
          <MobileCard
            key={candidate.id}
            title={candidate.full_name}
            subtitle={candidate.email}
            status={
              status
                ? { label: status.label, variant: status.variant }
                : undefined
            }
            metadata={[
              {
                label: t("masterData.tabs.sources"),
                value: candidate.source || "N/A",
              },
              {
                label: t("hr.filterPosition").replace(":", ""),
                value: application?.position || "N/A",
              },
              {
                label: i18n.language === "vi" ? "Ngày tạo" : "Created At",
                value: new Date(candidate.created_at).toLocaleDateString(
                  i18n.language === "vi" ? "vi-VN" : "en-US",
                ),
              },
            ]}
            actions={
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleViewCandidate(candidate)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setApplicationCandidate(candidate)}
                  title={t("hr.actions.updateStatusAndEmail")}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <Star className="h-4 w-4 mr-1" />
                  {t("hr.actions.status")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEmailCandidate(candidate)}
                  title={t("hr.actions.sendEmailNow")}
                  className="text-green-600 hover:text-green-800"
                >
                  <Mail className="h-4 w-4 mr-1" />
                  {t("hr.actions.email")}
                </Button>
                {can.addEmailAutomation() && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setScheduledEmailCandidate(candidate)}
                    title={t("hr.actions.scheduleEmail")}
                    className="text-orange-600 hover:text-orange-800"
                  >
                    <Calendar className="h-4 w-4 mr-1" />
                    {t("hr.actions.schedule")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEvaluationCandidate(candidate);
                    setShowEvaluationDialog(true);
                  }}
                  title={t("hr.actions.evaluateCandidate")}
                  className="text-purple-600 hover:text-purple-800"
                >
                  <Award className="h-4 w-4 mr-1" />
                  {t("hr.actions.evaluate")}
                </Button>
                {can.editCandidate() && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleEditCandidate(candidate)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
                {can.deleteCandidate() && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteCandidate(candidate)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    title={t("hr.deleteCandidate")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            }
          />
        </div>
      </div>
    );
  };

  // Filter controls for Candidates tab
  const filterControls = (
    <div className="space-y-4 w-full">
      <AssetTableHeader
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t("hr.searchPlaceholder")}
        filters={[
          { value: "all", label: i18n.language === "vi" ? "Tất cả" : "All" },
          { value: "PENDING", label: t("hr.statsPending") },
          { value: "INTERVIEW", label: t("hr.statsInterview") },
          { value: "ACCEPT", label: t("hr.statsAccepted") },
          { value: "REJECT", label: t("hr.statsRejected") },
        ]}
        activeFilter={statusFilter}
        onFilterChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
      />

      <div className="flex flex-wrap items-center gap-3 justify-end bg-slate-50 p-2 rounded-md border">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium whitespace-nowrap">
            {t("hr.filterPosition")}
          </span>
          <Select
            value={positionFilter}
            onValueChange={(value) => {
              setPositionFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-48 bg-white">
              <SelectValue placeholder={t("hr.filterAllPositions")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("hr.filterAllPositions")}</SelectItem>
              {positions.map((position: any) => (
                <SelectItem key={position.id} value={position.name}>
                  {position.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="h-6 w-px bg-gray-300 mx-2 hidden sm:block"></div>

        <Button
          variant="outline"
          size="sm"
          onClick={clearFilters}
          className="bg-white hover:bg-slate-100"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          {t("hr.refreshBtn")}
        </Button>

        <TableActionButtons
          onExportCSV={() => candidatesExport.exportCSV(filteredCandidates)}
          onExportExcel={() => candidatesExport.exportExcel(filteredCandidates)}
          showImport={false}
          showResetColumns={false}
        />
      </div>
    </div>
  );

  // Filter controls for Talent Pool tab
  const talentPoolFilterControls = (
    <div className="space-y-4 w-full">
      <AssetTableHeader
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t("hr.searchPlaceholder")}
      />

      <div className="flex flex-wrap items-center gap-3 justify-end bg-slate-50 p-2 rounded-md border">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium whitespace-nowrap">
            {t("hr.filterPosition")}
          </span>
          <Select
            value={positionFilter}
            onValueChange={(value) => {
              setPositionFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-48 bg-white">
              <SelectValue placeholder={t("hr.filterAllPositions")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("hr.filterAllPositions")}</SelectItem>
              {positions.map((position: any) => (
                <SelectItem key={position.id} value={position.name}>
                  {position.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="h-6 w-px bg-gray-300 mx-2 hidden sm:block"></div>

        <Button
          variant="outline"
          size="sm"
          onClick={clearFilters}
          className="bg-white hover:bg-slate-100"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          {t("hr.refreshBtn")}
        </Button>

        <TableActionButtons
          onExportCSV={() => talentPoolExport.exportCSV(talentPoolCandidates)} // Fixed variable name to verify
          onExportExcel={() =>
            talentPoolExport.exportExcel(talentPoolCandidates)
          } // Fixed
          showImport={false}
          showResetColumns={false}
        />
      </div>
    </div>
  );

  return (
    <>
      <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
        <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
          <PageHeader
            title={t("hr.title")}
            description={t("hr.description")}
            breadcrumbs={[{ label: t("hr.title"), href: "/" }]}
            actions={
              <HeaderActionButtonGroup>
                {/* Add Candidate button - shown based on permissions */}
                {can.addCandidate() && (
                  <HeaderActionButton
                    icon={UserPlus}
                    onClick={() => setShowAddDialog(true)}
                  >
                    {t("hr.addCandidate")}
                  </HeaderActionButton>
                )}
                {/* Import CV button - shown based on permissions */}
                {can.importCandidates() && (
                  <HeaderActionButton
                    icon={Upload}
                    onClick={() => setShowImportDialog(true)}
                  >
                    {t("hr.importCv")}
                  </HeaderActionButton>
                )}
                <HeaderActionButton
                  icon={Download}
                  onClick={() => setShowExportDialog(true)}
                  variant="outline"
                >
                  {t("hr.exportFile")}
                </HeaderActionButton>
                {selectedCandidates.length > 0 && (
                  <HeaderActionButton
                    icon={Mail}
                    onClick={() => setShowBulkEmailDialog(true)}
                  >
                    {t("hr.actions.email")} ({selectedCandidates.length})
                  </HeaderActionButton>
                )}
              </HeaderActionButtonGroup>
            }
          />
        </div>

        <div className="page-body flex-1 overflow-y-auto">
          <ResponsiveContainer className="page-background py-6">
            <div className="space-y-6">
              <div className="space-y-6">
                {/* Statistics Cards */}
                <ResponsiveGrid cols={{ base: 2, sm: 3, lg: 5 }}>
                  <StatsCard
                    title={t("hr.statsTotal")}
                    value={stats.total}
                    icon={<Users className="h-4 w-4" />}
                    trend="up"
                    onClick={() => handleStatClick("total")}
                    loading={loading}
                  />
                  <StatsCard
                    title={t("hr.statsPending")}
                    value={stats.pending}
                    description={t("hr.statsPendingDesc")}
                    icon={<Clock className="h-4 w-4" />}
                    onClick={() => handleStatClick("pending")}
                    loading={loading}
                  />
                  <StatsCard
                    title={t("hr.statsInterview")}
                    value={stats.interview}
                    description={t("hr.statsInterviewDesc")}
                    icon={<Users className="h-4 w-4" />}
                    onClick={() => handleStatClick("interview")}
                    loading={loading}
                  />
                  <StatsCard
                    title={t("hr.statsAccepted")}
                    value={stats.accepted}
                    description={t("hr.statsAcceptedDesc")}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => handleStatClick("accept")}
                    loading={loading}
                  />
                  <StatsCard
                    title={t("hr.statsRejected")}
                    value={stats.rejected}
                    description={t("hr.statsRejectedDesc")}
                    icon={<UserX className="h-4 w-4" />}
                    onClick={() => handleStatClick("reject")}
                    loading={loading}
                  />
                </ResponsiveGrid>

                {/* Main Content Tabs */}
                <Tabs
                  value={searchParams.get("tab") || "candidates"}
                  onValueChange={(value) => {
                    const newSearchParams = new URLSearchParams(searchParams);
                    newSearchParams.set("tab", value);
                    setSearchParams(newSearchParams);

                    // Clear selection when switching tabs to avoid confusion
                    setSelectedCandidates([]);

                    // Refresh stats for the new tab
                    fetchCandidateStats(value);
                  }}
                  className="w-full"
                >
                  <TabsList
                    className={`grid w-fit h-8 ${can.viewEmailAutomation() ? "grid-cols-3" : "grid-cols-2"}`}
                  >
                    <TabsTrigger
                      value="candidates"
                      className="text-sm px-3 py-1"
                    >
                      {t("hr.candidatesTab")} ({candidates?.length || 0})
                    </TabsTrigger>
                    <TabsTrigger
                      value="talent-pool"
                      className="text-sm px-3 py-1"
                    >
                      {t("hr.talentPoolTab")} (
                      {talentPoolCandidates?.length || 0})
                    </TabsTrigger>
                    {can.viewEmailAutomation() && (
                      <TabsTrigger
                        value="scheduled-emails"
                        className="text-sm px-3 py-1"
                      >
                        {t("hr.scheduledEmailsTab")}
                      </TabsTrigger>
                    )}
                  </TabsList>

                  <TabsContent value="candidates" className="mt-6">
                    {/* Bulk Actions Controls - Always show when there are candidates */}
                    {filteredCandidates.length > 0 && (
                      <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              checked={
                                selectedCandidates.length ===
                                  filteredCandidates.length &&
                                filteredCandidates.length > 0
                              }
                              onCheckedChange={handleSelectAll}
                            />
                            <span className="text-sm font-medium">
                              📧 {t("hr.selectAll")} (
                              {selectedCandidates.length}/
                              {filteredCandidates.length})
                            </span>
                          </div>

                          {selectedCandidates.length > 0 && (
                            <>
                              <Button
                                onClick={() => setShowBulkEmailDialog(true)}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
                              >
                                <Mail className="mr-2 h-4 w-4" />
                                📧 {t("hr.bulkEmailBtn")} (
                                {selectedCandidates.length})
                              </Button>

                              {can.deleteCandidate() && (
                                <Button
                                  onClick={handleBulkDelete}
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  🗑️ {t("hr.bulkDeleteBtn")} (
                                  {selectedCandidates.length})
                                </Button>
                              )}
                            </>
                          )}
                        </div>

                        {selectedCandidates.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedCandidates([])}
                          >
                            {t("hr.deselectAll")}
                          </Button>
                        )}
                      </div>
                    )}

                    <ListView
                      title={t("hr.candidatesTab")}
                      description={t("hr.description")}
                      items={filteredCandidates}
                      renderItem={(candidate: unknown) =>
                        renderCandidateItem(
                          candidate as CandidateWithApplication,
                        )
                      }
                      filters={filterControls}
                      loading={loading}
                      emptyState={
                        <div className="text-center py-12">
                          <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <h3 className="text-lg font-semibold">
                            {t("hr.emptyCandidates")}
                          </h3>
                          <p className="text-muted-foreground mb-4">
                            {t("hr.emptyCandidatesDesc")}
                          </p>
                          {can.addCandidate() && (
                            <Button onClick={() => setShowAddDialog(true)}>
                              <UserPlus className="mr-2 h-4 w-4" />
                              {t("hr.addFirstCandidate")}
                            </Button>
                          )}
                        </div>
                      }
                    />

                    {/* 🗂️ Pagination Controls (Pattern 9) */}
                    {filteredCandidates.length > 0 && (
                      <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
                        {/* Left: Result count */}
                        <div className="text-sm text-muted-foreground">
                          {t("hr.showingResults", {
                            start: (page - 1) * pageSize + 1,
                            end: Math.min(page * pageSize, totalCount),
                            total: totalCount,
                          })}
                        </div>

                        {/* Center: Page navigation */}
                        <Pagination>
                          <PaginationContent>
                            <PaginationItem>
                              <PaginationPrevious
                                onClick={() =>
                                  setPage((p) => Math.max(1, p - 1))
                                }
                                className={
                                  page === 1
                                    ? "pointer-events-none opacity-50"
                                    : "cursor-pointer"
                                }
                              />
                            </PaginationItem>

                            {/* Generate page numbers */}
                            {Array.from(
                              {
                                length: Math.min(
                                  5,
                                  Math.ceil(totalCount / pageSize),
                                ),
                              },
                              (_, i) => {
                                const pageNum = i + 1;
                                return (
                                  <PaginationItem key={pageNum}>
                                    <PaginationLink
                                      onClick={() => setPage(pageNum)}
                                      isActive={page === pageNum}
                                      className="cursor-pointer"
                                    >
                                      {pageNum}
                                    </PaginationLink>
                                  </PaginationItem>
                                );
                              },
                            )}

                            {Math.ceil(totalCount / pageSize) > 5 && (
                              <PaginationEllipsis />
                            )}

                            <PaginationItem>
                              <PaginationNext
                                onClick={() =>
                                  setPage((p) =>
                                    Math.min(
                                      Math.ceil(totalCount / pageSize),
                                      p + 1,
                                    ),
                                  )
                                }
                                className={
                                  page === Math.ceil(totalCount / pageSize)
                                    ? "pointer-events-none opacity-50"
                                    : "cursor-pointer"
                                }
                              />
                            </PaginationItem>
                          </PaginationContent>
                        </Pagination>

                        {/* Right: Page size selector */}
                        <Select
                          value={pageSize.toString()}
                          onValueChange={(val) => {
                            setPageSize(Number(val));
                            setPage(1); // Reset to first page
                          }}
                        >
                          <SelectTrigger className="w-[130px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10">
                              10 / {i18n.language === "vi" ? "trang" : "page"}
                            </SelectItem>
                            <SelectItem value="20">
                              20 / {i18n.language === "vi" ? "trang" : "page"}
                            </SelectItem>
                            <SelectItem value="50">
                              50 / {i18n.language === "vi" ? "trang" : "page"}
                            </SelectItem>
                            <SelectItem value="100">
                              100 / {i18n.language === "vi" ? "trang" : "page"}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="talent-pool" className="mt-6">
                    {/* Bulk Selection and Actions for Talent Pool */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            checked={
                              selectedCandidates.length ===
                                talentPoolCandidates.length &&
                              talentPoolCandidates.length > 0
                            }
                            onCheckedChange={handleSelectAll}
                          />
                          <span className="text-sm font-medium">
                            📧 {t("hr.selectAll")} ({selectedCandidates.length}/
                            {talentPoolCandidates.length})
                          </span>
                        </div>

                        {selectedCandidates.length > 0 && (
                          <>
                            <Button
                              onClick={() => setShowBulkEmailDialog(true)}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
                            >
                              <Mail className="mr-2 h-4 w-4" />
                              📧 {t("hr.bulkEmailBtn")} (
                              {selectedCandidates.length})
                            </Button>

                            {can.deleteCandidate() && (
                              <Button
                                onClick={handleBulkDelete}
                                variant="ghost"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                🗑️ {t("hr.bulkDeleteBtn")} (
                                {selectedCandidates.length})
                              </Button>
                            )}
                          </>
                        )}
                      </div>

                      {selectedCandidates.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedCandidates([])}
                        >
                          {t("hr.deselectAll")}
                        </Button>
                      )}
                    </div>

                    <ListView
                      title={t("hr.talentPoolTab")}
                      description={t("hr.description")}
                      items={talentPoolCandidates}
                      renderItem={(candidate: unknown) =>
                        renderCandidateItem(
                          candidate as CandidateWithApplication,
                        )
                      }
                      filters={talentPoolFilterControls}
                      loading={loading}
                      emptyState={
                        <div className="text-center py-12">
                          <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <h3 className="text-lg font-semibold">
                            {t("hr.talentPoolTab")}{" "}
                            {i18n.language === "vi" ? "trống" : "is empty"}
                          </h3>
                          <p className="text-muted-foreground mb-4">
                            {i18n.language === "vi"
                              ? "Chưa có ứng viên tiềm năng nào trong kho tài năng"
                              : "No potential candidates in the talent pool yet"}
                          </p>
                          {can.addCandidate() && (
                            <Button onClick={() => setShowAddDialog(true)}>
                              <UserPlus className="mr-2 h-4 w-4" />
                              {t("hr.addCandidate")} ({t("hr.talentPoolTab")})
                            </Button>
                          )}
                        </div>
                      }
                    />
                  </TabsContent>

                  <TabsContent value="scheduled-emails" className="mt-6">
                    <ScheduledEmailManagement />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dialogs */}
      <AddCandidateDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={fetchCandidates}
      />
      <ImportCandidatesDialog
        open={showImportDialog}
        onOpenChange={setShowImportDialog}
        onImportComplete={fetchCandidates}
      />
      <EnhancedBatchImportDialog
        open={showBatchImportDialog}
        onOpenChange={setShowBatchImportDialog}
      />
      <ExportCandidatesDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        candidates={candidates}
      />
      {selectedCandidate && (
        <CandidateDetailDialog
          candidate={selectedCandidate}
          open={!!selectedCandidate}
          onOpenChange={(open) => !open && setSelectedCandidate(null)}
        />
      )}
      {editCandidate && (
        <EditCandidateDialog
          candidate={editCandidate}
          open={!!editCandidate}
          onOpenChange={(open) => !open && setEditCandidate(null)}
          onUpdate={fetchCandidates}
        />
      )}
      {candidateToDelete && (
        <DeleteCandidateDialog
          candidate={candidateToDelete}
          open={!!candidateToDelete}
          onOpenChange={(open) => !open && setCandidateToDelete(null)}
          onConfirm={async () => {
            try {
              await CandidateService.deleteCandidate(candidateToDelete.id);
              toast({
                title: t("hr.deleteSuccess"),
                description: t("hr.deleteSuccessDescSingle", {
                  name: candidateToDelete.full_name,
                }),
              });
              setCandidateToDelete(null);

              // Clear URL parameters to prevent unwanted dialog reopening
              const newSearchParams = new URLSearchParams(searchParams);
              newSearchParams.delete("action");
              newSearchParams.delete("candidate");
              setSearchParams(newSearchParams);

              fetchCandidates();
            } catch (error) {
              toast({
                title: t("hr.deleteErrorTitle"),
                description:
                  error instanceof Error
                    ? error.message
                    : t("hr.deleteErrorDesc"),
                variant: "destructive",
              });
            }
          }}
        />
      )}
      {applicationCandidate && (
        <StatusUpdateDialog
          candidate={applicationCandidate}
          open={!!applicationCandidate}
          onOpenChange={(open) => !open && setApplicationCandidate(null)}
          onUpdate={fetchCandidates}
        />
      )}
      {emailCandidate && (
        <EmailSendDialog
          candidate={emailCandidate}
          open={!!emailCandidate}
          onOpenChange={(open) => !open && setEmailCandidate(null)}
          onUpdate={fetchCandidates}
        />
      )}

      {/* Scheduled Email Dialog */}
      {scheduledEmailCandidate && (
        <ScheduledEmailDialog
          candidate={scheduledEmailCandidate}
          open={!!scheduledEmailCandidate}
          onOpenChange={(open) => !open && setScheduledEmailCandidate(null)}
          onUpdate={fetchCandidates}
        />
      )}

      {/* Bulk Email Dialog */}
      <BulkEmailDialog
        candidates={selectedCandidates}
        open={showBulkEmailDialog}
        onOpenChange={setShowBulkEmailDialog}
        onComplete={handleBulkEmailComplete}
      />

      {/* Bulk Delete Dialog */}
      <BulkDeleteDialog
        candidates={selectedCandidates}
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
        onConfirm={confirmBulkDelete}
      />

      {/* 📊 Evaluation Dialog - Optional Feature (non-intrusive) */}
      {evaluationCandidate && (
        <CandidateEvaluationDialog
          open={showEvaluationDialog}
          onOpenChange={setShowEvaluationDialog}
          candidateId={evaluationCandidate.id}
          candidateName={evaluationCandidate.full_name}
          applicationId={evaluationCandidate.application?.id || null}
          defaultStage={
            evaluationCandidate.application?.status === "INTERVIEW"
              ? "interview_r1"
              : "screening"
          }
        />
      )}
    </>
  );
};

export default HRDashboard;
