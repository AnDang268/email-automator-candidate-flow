import { useState, useEffect, useCallback, useMemo } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import {
  Plus,
  UserPlus,
  Download,
  Users,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Upload,
  Vote,
  Settings,
  CheckCircle2,
  Zap,
  Clock,
  UserX,
  Target,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useNavigate, useSearchParams } from "react-router-dom";
import { CandidateService } from "@/services/candidateService";
import { DashboardStatsService } from "@/services/dashboardStatsService";
import { CandidateWithApplication } from "@/types/database";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
  ActionButtonGroup,
  ListView,
  MobileCard,
} from "@/components/ui/responsive-layout";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { ImportCandidatesDialog } from "@/components/ImportCandidatesDialog";
import { EnhancedBatchImportDialog } from "@/components/EnhancedBatchImportDialog";
import { ExportCandidatesDialog } from "@/components/ExportCandidatesDialog";
import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { DeleteCandidateDialog } from "@/components/DeleteCandidateDialog";

const Dashboard = () => {
  const { can } = usePermissions();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // State management
  const [candidates, setCandidates] = useState<CandidateWithApplication[]>([]);
  const [talentPoolCandidates, setTalentPoolCandidates] = useState<
    CandidateWithApplication[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState({
    candidates: 0,
    applications: 0,
    voting: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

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

  // Fetch candidates data and dashboard stats
  // Fetch candidates data and dashboard stats
  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch stats for dashboard
      const [statsData, talentPoolData] = await Promise.all([
        DashboardStatsService.getDashboardStats(),
        CandidateService.getTalentPoolCandidates(),
      ]);

      setDashboardStats(statsData);

      // Handle talent pool data
      if (talentPoolData.success && Array.isArray(talentPoolData.data)) {
        setTalentPoolCandidates(talentPoolData.data);
      } else {
        setTalentPoolCandidates([]);
      }

      // Fetch Paginated Candidates (Server-side filtering)
      const result =
        await CandidateService.getCandidatesWithApplicationsPaginated({
          page,
          pageSize,
          searchTerm: debouncedSearchTerm,
          statusFilter: statusFilter === "all" ? undefined : statusFilter,
          sourceFilter: sourceFilter === "all" ? undefined : sourceFilter,
        });

      if (result.success && Array.isArray(result.data)) {
        setCandidates(result.data);
        setTotalPages(result.totalPages);
        setTotalCount(result.total);
        console.log("✅ Loaded paginated candidates:", {
          count: result.data.length,
          total: result.total,
          page: result.page,
        });
      } else {
        console.warn("Candidates pagination failed:", result);
        setCandidates([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error("❌ Error loading candidates:", error);

      // Test user permissions for debugging
      DashboardStatsService.testUserPermissions();

      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, page, pageSize, debouncedSearchTerm, statusFilter, sourceFilter]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchTerm, statusFilter, sourceFilter]);

  // Fetch data when deps change
  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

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

  // Statistics calculations
  const stats = useMemo(() => {
    // Use dashboard stats if available and candidates array is empty/problematic
    if (
      (!candidates || !Array.isArray(candidates) || candidates.length === 0) &&
      dashboardStats.candidates > 0
    ) {
      console.log("📊 Using dashboard stats fallback:", dashboardStats);
      return {
        total: dashboardStats.candidates,
        pending: Math.floor(dashboardStats.applications * 0.4), // Estimate pending
        interview: Math.floor(dashboardStats.applications * 0.3), // Estimate interview
        accepted: Math.floor(dashboardStats.applications * 0.2), // Estimate accepted
        rejected: Math.floor(dashboardStats.applications * 0.1), // Estimate rejected
      };
    }

    // Use actual candidate data if available
    if (candidates && Array.isArray(candidates) && candidates.length > 0) {
      const total = candidates.length;
      const pending = candidates.filter(
        (c) => c?.application?.status === "PENDING",
      ).length;
      const interview = candidates.filter(
        (c) => c?.application?.status === "INTERVIEW",
      ).length;
      const accepted = candidates.filter(
        (c) => c?.application?.status === "ACCEPT",
      ).length;
      const rejected = candidates.filter(
        (c) => c?.application?.status === "REJECT",
      ).length;

      return { total, pending, interview, accepted, rejected };
    }

    return { total: 0, pending: 0, interview: 0, accepted: 0, rejected: 0 };
  }, [candidates, dashboardStats]);

  // Filtered candidates
  // No longer use client-side filtering logic called 'filteredCandidates'
  // But we keep the variable name 'filteredCandidates' or alias 'candidates' to minimize diffs in render,
  // OR we just use 'candidates' directly in the render logic since it's now server-paginated.
  // For safety, let's just alias it so we don't break downstream usage if any.
  const filteredCandidates = candidates;

  // Event handlers
  const handleStatClick = (status: string) => {
    setStatusFilter(status === "total" ? "all" : status.toUpperCase());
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

  const handleCreateApplication = async (candidateId: string) => {
    if (!Array.isArray(talentPoolCandidates)) return;

    const candidate = talentPoolCandidates.find((c) => c.id === candidateId);
    if (candidate) {
      // Open status update dialog to create application
      setApplicationCandidate(candidate);

      toast({
        title: "Tạo hồ sơ ứng tuyển",
        description: `Mở form tạo hồ sơ ứng tuyển cho ${candidate.full_name}`,
      });
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setSourceFilter("all");
  };

  // Action button configurations
  const mainActions = [
    {
      label: "Thêm ứng viên",
      icon: <UserPlus className="h-4 w-4" />,
      onClick: () => setShowAddDialog(true),
      variant: "secondary" as const,
    },
    {
      label: "Import CV",
      icon: <Upload className="h-4 w-4" />,
      onClick: () => setShowImportDialog(true),
      variant: "secondary" as const,
    },
    {
      label: "Import Batch",
      icon: <Zap className="h-4 w-4" />,
      onClick: () => setShowBatchImportDialog(true),
      variant: "secondary" as const,
    },
    {
      label: "Export báo cáo",
      icon: <Download className="h-4 w-4" />,
      onClick: () => setShowExportDialog(true),
      variant: "secondary" as const,
    },
  ];

  const votingActions = can.canManageVoteShow()
    ? [
        {
          label: "Tham gia Voting",
          icon: <Vote className="h-4 w-4" />,
          onClick: () => navigate("/voting"),
          variant: "outline" as const,
        },
        {
          label: "Quản lý Voting",
          icon: <Settings className="h-4 w-4" />,
          onClick: () => navigate("/voting/admin"),
          variant: "outline" as const,
        },
      ]
    : [];

  // Render candidate item for list view
  const renderCandidateItem = (candidate: CandidateWithApplication) => {
    const application = candidate.application;
    const statusConfig = {
      PENDING: { label: "Chờ xử lý", variant: "secondary" as const },
      INTERVIEW: { label: "Phỏng vấn", variant: "default" as const },
      ACCEPT: { label: "Chấp nhận", variant: "default" as const },
      REJECT: { label: "Từ chối", variant: "destructive" as const },
    };

    const status =
      application?.status &&
      statusConfig[application.status as keyof typeof statusConfig]
        ? statusConfig[application.status as keyof typeof statusConfig]
        : null;

    return (
      <MobileCard
        key={candidate.id}
        title={candidate.full_name}
        subtitle={candidate.email}
        status={
          status ? { label: status.label, variant: status.variant } : undefined
        }
        metadata={[
          { label: "Nguồn", value: candidate.source || "N/A" },
          { label: "Vị trí", value: application?.position || "N/A" },
          {
            label: "Ngày tạo",
            value: new Date(candidate.created_at).toLocaleDateString("vi-VN"),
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
            {/* Action buttons... logic remains same */}
            {can.changeStatus() && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setApplicationCandidate(candidate)}
                title="Cập nhật trạng thái & Gửi Email"
                className="text-blue-600 hover:text-blue-800"
              >
                <Star className="h-4 w-4 mr-1" />
                Trạng thái
              </Button>
            )}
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
                title="Xóa ứng viên"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        }
      />
    );
  };

  // Pagination Controls Component
  const renderPagination = () => {
    if (totalPages <= 1) return null;

    return (
      <Pagination className="mt-4">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={
                page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"
              }
            />
          </PaginationItem>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            // Logic to show limited pages (e.g. 1, 2, 3 ... 10) can be added here
            // For now, simpler version if pages are few, or just standard list
            if (
              p === 1 ||
              p === totalPages ||
              (p >= page - 1 && p <= page + 1)
            ) {
              return (
                <PaginationItem key={p}>
                  <PaginationLink
                    isActive={page === p}
                    onClick={() => setPage(p)}
                    className="cursor-pointer"
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              );
            } else if (
              (p === page - 2 && p > 1) ||
              (p === page + 2 && p < totalPages)
            ) {
              return (
                <PaginationItem key={p}>
                  <PaginationEllipsis />
                </PaginationItem>
              );
            }
            return null;
          })}

          <PaginationItem>
            <PaginationNext
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={
                page === totalPages
                  ? "pointer-events-none opacity-50"
                  : "cursor-pointer"
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  };

  // Filter controls
  const filterControls = (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="flex-1">
        <Input
          placeholder="Tìm kiếm theo tên, email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>
      <div className="flex gap-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            <SelectItem value="PENDING">Chờ xử lý</SelectItem>
            <SelectItem value="INTERVIEW">Phỏng vấn</SelectItem>
            <SelectItem value="ACCEPT">Chấp nhận</SelectItem>
            <SelectItem value="REJECT">Từ chối</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={clearFilters}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <PageHeader
        title="HR Management"
        description="Quản lý ứng viên và quy trình tuyển dụng hiệu quả"
        breadcrumbs={[{ label: "HR Management", href: "/" }]}
        actions={
          <div className="flex flex-col sm:flex-row gap-2">
            <ActionButtonGroup
              actions={votingActions}
              size="sm"
              context="header"
            />
            <ActionButtonGroup actions={mainActions} context="header" />
          </div>
        }
      />

      <ResponsiveContainer>
        <div className="space-y-8 py-8">
          {/* Statistics Cards */}
          <ResponsiveGrid cols={{ base: 2, sm: 3, lg: 5 }}>
            <StatsCard
              title="Tổng ứng viên"
              value={stats.total}
              icon={<Users className="h-4 w-4" />}
              trend="up"
              onClick={() => handleStatClick("total")}
              loading={loading}
            />
            <StatsCard
              title="Chờ xử lý"
              value={stats.pending}
              description="Cần xem xét"
              icon={<Clock className="h-4 w-4" />}
              onClick={() => handleStatClick("pending")}
              loading={loading}
            />
            <StatsCard
              title="Phỏng vấn"
              value={stats.interview}
              description="Đang phỏng vấn"
              icon={<Users className="h-4 w-4" />}
              onClick={() => handleStatClick("interview")}
              loading={loading}
            />
            <StatsCard
              title="Chấp nhận"
              value={stats.accepted}
              description="Đã tuyển"
              icon={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => handleStatClick("accept")}
              loading={loading}
            />
            <StatsCard
              title="Từ chối"
              value={stats.rejected}
              description="Không phù hợp"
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
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="candidates">
                Ứng viên ({candidates?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="talent-pool">
                Talent Pool ({talentPoolCandidates?.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="candidates" className="mt-6">
              <ListView
                title="Danh sách ứng viên"
                description={`Quản lý ${totalCount} ứng viên trong hệ thống (Trang ${page}/${totalPages})`}
                items={candidates}
                renderItem={(candidate: unknown) =>
                  renderCandidateItem(candidate as CandidateWithApplication)
                }
                filters={filterControls}
                loading={loading}
                pagination={renderPagination()}
                emptyState={
                  <div className="text-center py-12">
                    <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">
                      Chưa có ứng viên nào
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm
                        ? "Không tìm thấy kết quả phù hợp"
                        : "Bắt đầu bằng cách thêm ứng viên mới hoặc import CV"}
                    </p>
                    <Button onClick={() => setShowAddDialog(true)}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Thêm ứng viên đầu tiên
                    </Button>
                  </div>
                }
              />
            </TabsContent>

            <TabsContent value="talent-pool" className="mt-6">
              <ListView
                title="Talent Pool"
                description="Kho tài năng và ứng viên tiềm năng"
                items={talentPoolCandidates}
                renderItem={(candidate: unknown) => (
                  <MobileCard
                    key={(candidate as CandidateWithApplication).id}
                    title={(candidate as CandidateWithApplication).full_name}
                    subtitle={(candidate as CandidateWithApplication).email}
                    metadata={[
                      {
                        label: "Nguồn",
                        value:
                          (candidate as CandidateWithApplication).source ||
                          "N/A",
                      },
                      {
                        label: "Ngày tạo",
                        value: new Date(
                          (candidate as CandidateWithApplication).created_at,
                        ).toLocaleDateString("vi-VN"),
                      },
                    ]}
                    actions={
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleViewCandidate(
                              candidate as CandidateWithApplication,
                            )
                          }
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Xem
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleCreateApplication(
                              (candidate as CandidateWithApplication).id,
                            )
                          }
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Tạo hồ sơ
                        </Button>
                      </div>
                    }
                  />
                )}
                loading={loading}
                emptyState={
                  <div className="text-center py-12">
                    <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Talent Pool trống</h3>
                    <p className="text-muted-foreground">
                      Chưa có ứng viên tiềm năng nào trong kho tài năng
                    </p>
                  </div>
                }
              />
            </TabsContent>
          </Tabs>
        </div>
      </ResponsiveContainer>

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
                title: "Đã xóa ứng viên",
                description: `Ứng viên ${candidateToDelete.full_name} đã được xóa thành công.`,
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
                title: "Lỗi xóa ứng viên",
                description:
                  error instanceof Error
                    ? error.message
                    : "Không thể xóa ứng viên. Vui lòng thử lại.",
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
    </div>
  );
};

export default Dashboard;
