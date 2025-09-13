import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Filter,
  Loader2,
  Upload,
  Download,
  Plus,
  CalendarIcon,
  X,
  
  Settings,
  Eye,
  Trash2,
  Vote,
  Trophy,
} from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CandidateCard } from "@/components/CandidateCard";
import { WorkflowVisualization } from "@/components/WorkflowVisualization";
import { EmailLogsTable } from "@/components/EmailLogsTable";

import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { ImportCandidatesDialog } from "@/components/ImportCandidatesDialog";
import { BatchImportDialog } from "@/components/BatchImportDialog";
import { ExportCandidatesDialog } from "@/components/ExportCandidatesDialog";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { EmailTemplateManager } from "@/components/EmailTemplateManager";
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { DeleteCandidateDialog } from "@/components/DeleteCandidateDialog";
import {
  CandidateWithApplication,
  TalentPoolCandidate,
} from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import { VotingPeriodStatus } from "@/components/voting/VotingPeriodStatus";
// import { CandidateSourcesStatus } from "@/components/CandidateSourcesStatus";

function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { can, loading: permissionsLoading } = usePermissions();

  // Candidates state
  const [candidates, setCandidates] = useState<CandidateWithApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [editCandidateDialogOpen, setEditCandidateDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isBatchImportDialogOpen, setIsBatchImportDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);

  // Talent Pool state
  const [talentPoolCandidates, setTalentPoolCandidates] = useState<
    TalentPoolCandidate[]
  >([]);
  const [talentPoolLoading, setTalentPoolLoading] = useState(false);
  const [talentPoolSearchTerm, setTalentPoolSearchTerm] = useState("");

  const { toast } = useToast();

  // Fetch candidates from Supabase
  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);
      let data: CandidateWithApplication[];

      if (searchTerm.trim()) {
        data = await CandidateService.searchCandidates(searchTerm.trim());
      } else if (selectedStatus && selectedStatus !== "all") {
        data = await CandidateService.getCandidatesByStatus(selectedStatus);
      } else {
        data = await CandidateService.getCandidatesWithApplications();
      }

      // Apply date filters if provided
      if (fromDate || toDate) {
        data = data.filter((candidate) => {
          const candidateDate =
            candidate.application?.applied_date || candidate.created_at
              ? new Date(
                  candidate.application?.applied_date || candidate.created_at,
                )
              : null;
          if (!candidateDate) return false;

          const from = fromDate ? new Date(fromDate) : null;
          const to = toDate ? new Date(toDate) : null;

          if (from && candidateDate < from) return false;
          if (to && candidateDate > to) return false;

          return true;
        });
      }

      setCandidates(data);
    } catch (error) {
      console.error("Error fetching candidates:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách ứng viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedStatus, fromDate, toDate, toast]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchCandidates();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, selectedStatus, fromDate, toDate, fetchCandidates]);

  // Fetch Talent Pool candidates (those without applications)
  const fetchTalentPoolCandidates = useCallback(async () => {
    try {
      setTalentPoolLoading(true);

      // Get candidates without applications
      const allCandidates =
        await CandidateService.getCandidatesWithApplications();
      const talentPoolCandidates = allCandidates.filter(
        (candidate) => !candidate.application,
      );

      setTalentPoolCandidates(talentPoolCandidates);
    } catch (error) {
      console.error("Error fetching talent pool:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu talent pool",
        variant: "destructive",
      });
    } finally {
      setTalentPoolLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!permissionsLoading && can.viewTalentPool()) {
      fetchTalentPoolCandidates();
    }
  }, [permissionsLoading, fetchTalentPoolCandidates, can]);

  // Talent Pool handlers
  const handleCreateApplication = async (candidateId: string) => {
    try {
      // Create a new application for this talent pool candidate
      const response = await supabase
        .from("applications")
        .insert([
          {
            candidate_id: candidateId,
            position: "",
            department: "",
            status: "PENDING",
            applied_date: new Date().toISOString(),
            last_action_date: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (response.error) throw response.error;

      toast({
        title: "Tạo đơn thành công",
        description:
          "Đã tạo đơn ứng tuyển cho ứng viên. Bạn có thể cập nhật thông tin vị trí và phòng ban.",
      });

      // Refresh both talent pool and candidates list
      fetchTalentPoolCandidates();
      fetchCandidates();

      // Open edit dialog for the new application
      const newCandidate = await supabase
        .from("candidates")
        .select(
          `
          *,
          application:applications(*)
        `,
        )
        .eq("id", candidateId)
        .single();

      if (newCandidate.data) {
        setSelectedCandidate({
          ...newCandidate.data,
          application: response.data,
        });
        setEditCandidateDialogOpen(true);
      }
    } catch (error) {
      console.error("Error creating application:", error);
      toast({
        title: "Lỗi tạo đơn",
        description: "Không thể tạo đơn ứng tuyển. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const handleViewTalentPoolCandidate = (candidate: TalentPoolCandidate) => {
    // Convert TalentPoolCandidate to CandidateWithApplication format for dialog
    const candidateWithApp: CandidateWithApplication = {
      ...candidate,
      application: undefined, // Talent pool candidates don't have applications
    };
    setSelectedCandidate(candidateWithApp);
    setViewDialogOpen(true);
  };

  const handleDeleteTalentPoolCandidate = (candidate: TalentPoolCandidate) => {
    // Convert to CandidateWithApplication format for delete dialog compatibility
    const candidateWithApp: CandidateWithApplication = {
      ...candidate,
      application: undefined,
    };
    setSelectedCandidate(candidateWithApp);
    setDeleteDialogOpen(true);
  };

  const filteredTalentPoolCandidates = talentPoolCandidates.filter(
    (candidate) =>
      candidate.full_name
        .toLowerCase()
        .includes(talentPoolSearchTerm.toLowerCase()) ||
      candidate.email
        .toLowerCase()
        .includes(talentPoolSearchTerm.toLowerCase()),
  );

  // Calculate statistics
  const stats = {
    total: candidates?.length || 0,
    pending: candidates?.filter((c) => c.application?.status === "PENDING")
      ?.length || 0,
    interview: candidates?.filter((c) => c.application?.status === "INTERVIEW")
      ?.length || 0,
    accepted: candidates?.filter((c) => c.application?.status === "ACCEPT")
      ?.length || 0,
    rejected: candidates?.filter((c) => c.application?.status === "REJECT")
      ?.length || 0,
  };

  const handleEditStatus = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setStatusDialogOpen(true);
  };

  const handleEditCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setEditCandidateDialogOpen(true);
  };

  const handleViewCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setViewDialogOpen(true);
  };

  const handleDeleteCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteCandidate = async () => {
    if (!selectedCandidate) return;

    try {
      await CandidateService.deleteCandidate(selectedCandidate.id);
      toast({
        title: "Xóa thành công",
        description: `Đã xóa ứng viên ${selectedCandidate.full_name} và tất cả dữ liệu liên quan.`,
      });
      setDeleteDialogOpen(false);
      setSelectedCandidate(null);

      // Refresh both lists since candidate could be in either
      fetchCandidates();
      fetchTalentPoolCandidates();
    } catch (error) {
      console.error("Error deleting candidate:", error);
      toast({
        title: "Lỗi xóa ứng viên",
        description: "Không thể xóa ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = () => {
    fetchCandidates();
  };

  const clearDateFilters = () => {
    setFromDate(undefined);
    setToDate(undefined);
  };

  // Handle clicking on statistics cards
  const handleStatClick = (status: string) => {
    setSelectedStatus(status);
    setSearchTerm(""); // Clear search when filtering by status
  };

  return (
    <div className="bg-background">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-primary to-accent text-white py-16">
        <div className="container mx-auto px-6">
          <p className="text-xl opacity-90 mb-6">
            Hệ thống quản lý ứng viên và tự động hóa quy trình tuyển dụng
          </p>
          <div className="flex gap-4 flex-wrap">
            <Button
              variant="outline"
              onClick={() => setIsImportDialogOpen(true)}
              className="border-foreground/20 text-foreground hover:bg-foreground/10"
            >
              <Upload className="mr-2 h-4 w-4" />
              Import ứng viên
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsBatchImportDialogOpen(true)}
              className="border-foreground/20 text-foreground hover:bg-foreground/10 bg-orange-50/20"
            >
              <Users className="mr-2 h-4 w-4" />
              Import Batch (10 files)
            </Button>

            <Button
              variant="outline"
              onClick={() => setIsExportDialogOpen(true)}
              className="border-foreground/20 text-foreground hover:bg-foreground/10"
            >
              <Download className="mr-2 h-4 w-4" />
              Export báo cáo
            </Button>
            <Button
              onClick={() => setShowAddDialog(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              Thêm ứng viên
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <Card
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === "all" && "ring-2 ring-primary bg-primary/5",
            )}
            onClick={() => handleStatClick("all")}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Tổng ứng viên</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === "PENDING" &&
                "ring-2 ring-yellow-500 bg-yellow-50",
            )}
            onClick={() => handleStatClick("PENDING")}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-sm text-muted-foreground">Chờ xử lý</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === "INTERVIEW" &&
                "ring-2 ring-blue-500 bg-blue-50",
            )}
            onClick={() => handleStatClick("INTERVIEW")}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.interview}</p>
                  <p className="text-sm text-muted-foreground">Phỏng vấn</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === "ACCEPT" &&
                "ring-2 ring-green-500 bg-green-50",
            )}
            onClick={() => handleStatClick("ACCEPT")}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.accepted}</p>
                  <p className="text-sm text-muted-foreground">Chấp nhận</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === "REJECT" && "ring-2 ring-red-500 bg-red-50",
            )}
            onClick={() => handleStatClick("REJECT")}
          >
            <CardContent className="p-6">
              <div className="flex items-center">
                <XCircle className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.rejected}</p>
                  <p className="text-sm text-muted-foreground">Từ chối</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Voting System Widget */}
        <Card className="mb-8 bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-purple-800">
                  <Vote className="h-6 w-6" />
                  Hệ thống Voting
                </CardTitle>
                <CardDescription className="text-purple-600">
                  Quản lý và theo dõi cuộc thi tài năng
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" asChild className="border-purple-300 text-purple-700 hover:bg-purple-100">
                  <button onClick={() => navigate('/voting')}>
                    <Trophy className="h-4 w-4 mr-2" />
                    Dashboard
                  </button>
                </Button>
                {profile?.role_code && ['super_admin', 'hr_admin'].includes(profile.role_code) && (
                  <Button asChild className="bg-purple-600 hover:bg-purple-700">
                    <button onClick={() => navigate('/voting/admin')}>
                      <Settings className="h-4 w-4 mr-2" />
                      Quản lý
                    </button>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Period Status */}
              <VotingPeriodStatus variant="compact" />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-purple-200">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-purple-800">Tiết mục</p>
                  <p className="text-sm text-purple-600">Quản lý danh sách</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-purple-200">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-green-800">Chấm điểm</p>
                  <p className="text-sm text-green-600">Theo dõi tiến độ</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-purple-200">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Trophy className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="font-medium text-yellow-800">Kết quả</p>
                  <p className="text-sm text-yellow-600">Xem bảng xếp hạng</p>
                </div>
              </div>
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Candidate Sources Management - Moved to Master Data Management page */}
        {/* <CandidateSourcesStatus /> */}

        {/* Main Tabs */}
        <Tabs defaultValue="candidates" className="space-y-6">
          <TabsList className="enhanced-tabs-list">
            <TabsTrigger value="candidates" className="enhanced-tab-trigger">
              🏃‍♂️ Ứng viên
            </TabsTrigger>
            {can.viewTalentPool() && (
              <TabsTrigger value="talent-pool" className="enhanced-tab-trigger">
                💎 Talent Pool
              </TabsTrigger>
            )}
            <TabsTrigger value="workflow" className="enhanced-tab-trigger">
              ⚡ Workflow
            </TabsTrigger>
            <TabsTrigger value="emails" className="enhanced-tab-trigger">
              📧 Email Logs
            </TabsTrigger>
            <TabsTrigger value="templates" className="enhanced-tab-trigger">
              📝 Templates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="candidates" className="space-y-6">
            <Card className="hr-card fade-in">
              <CardHeader className="hr-card-header">
                <CardTitle className="hr-card-title">
                  🎯 Danh sách ứng viên
                </CardTitle>
                <CardDescription className="hr-card-description">
                  Quản lý và theo dõi tiến trình của các ứng viên
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search and Filter */}
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Tìm kiếm theo tên, email hoặc vị trí..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    <Select
                      value={selectedStatus}
                      onValueChange={setSelectedStatus}
                    >
                      <SelectTrigger className="w-full md:w-[200px]">
                        <SelectValue placeholder="Lọc theo trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả trạng thái</SelectItem>
                        <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                        <SelectItem value="INTERVIEW">Phỏng vấn</SelectItem>
                        <SelectItem value="ACCEPT">Chấp nhận</SelectItem>
                        <SelectItem value="REJECT">Từ chối</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button onClick={handleRefresh} variant="outline">
                      <Filter className="h-4 w-4 mr-2" />
                      Làm mới
                    </Button>
                  </div>

                  {/* Date range filters */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      Lọc theo ngày ứng tuyển:
                    </span>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "justify-start text-left font-normal",
                            !fromDate && "text-muted-foreground",
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate
                            ? format(fromDate, "dd/MM/yyyy")
                            : "Từ ngày"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={fromDate}
                          onSelect={setFromDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "justify-start text-left font-normal",
                            !toDate && "text-muted-foreground",
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate ? format(toDate, "dd/MM/yyyy") : "Đến ngày"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={toDate}
                          onSelect={setToDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>

                    {(fromDate || toDate) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearDateFilters}
                        className="px-2"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Candidates List */}
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <span className="ml-2">Đang tải dữ liệu...</span>
                  </div>
                ) : (candidates?.length || 0) === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">
                      Không tìm thấy ứng viên nào.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* EMERGENCY STATUS UPDATE SECTION - Always Visible */}
                    <div className="bg-green-50 border-2 border-green-500 rounded-lg p-4">
                      <h3 className="text-lg font-bold text-green-800 mb-2">🎯 CẬP NHẬT TRẠNG THÁI ỨNG VIÊN</h3>
                      <p className="text-green-700 mb-3">Chọn ứng viên để thay đổi trạng thái và gửi email tự động:</p>
                      <div className="flex flex-wrap gap-2">
                        {candidates.map((candidate) => (
                          <Button
                            key={candidate.id}
                            onClick={() => handleEditStatus(candidate)}
                            className="bg-green-600 hover:bg-green-700 text-white font-bold px-4 py-2"
                            title={`Cập nhật trạng thái cho ${candidate.full_name}`}
                          >
                            📧 {candidate.full_name}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Original Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {candidates.map((candidate) => (
                        <CandidateCard
                          key={candidate.id}
                          candidate={candidate}
                          onEdit={handleEditStatus}
                          onView={handleViewCandidate}
                          onEditCandidate={handleEditCandidate}
                          onDelete={handleDeleteCandidate}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {can.viewTalentPool() && (
            <TabsContent value="talent-pool" className="space-y-6">
              <Card className="hr-card fade-in">
                <CardHeader className="hr-card-header">
                  <div>
                    <CardTitle className="hr-card-title">
                      💎 Talent Pool
                    </CardTitle>
                    <CardDescription className="hr-card-description">
                      Quản lý ứng viên tiềm năng chưa có đơn ứng tuyển
                    </CardDescription>
                  </div>
                  {can.addToTalentPool() && (
                    <Button onClick={() => setShowAddDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm ứng viên
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Search */}
                  <div className="flex gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        placeholder="Tìm kiếm theo tên hoặe mail..."
                        value={talentPoolSearchTerm}
                        onChange={(e) =>
                          setTalentPoolSearchTerm(e.target.value)
                        }
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Tổng ứng viên</CardDescription>
                        <CardTitle className="text-2xl">
                          {talentPoolCandidates?.length || 0}
                        </CardTitle>
                      </CardHeader>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Có profile đầy đủ</CardDescription>
                        <CardTitle className="text-2xl">
                          {
                            talentPoolCandidates.filter(
                              (c) => c.candidate_profiles,
                            )?.length || 0
                          }
                        </CardTitle>
                      </CardHeader>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Chưa có profile</CardDescription>
                        <CardTitle className="text-2xl">
                          {
                            talentPoolCandidates.filter(
                              (c) => !c.candidate_profiles,
                            )?.length || 0
                          }
                        </CardTitle>
                      </CardHeader>
                    </Card>
                  </div>

                  {/* Candidates Grid */}
                  {talentPoolLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[...Array(6)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="p-6">
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 bg-muted rounded-full"></div>
                              <div className="space-y-2 flex-1">
                                <div className="h-4 bg-muted rounded w-3/4"></div>
                                <div className="h-3 bg-muted rounded w-1/2"></div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (filteredTalentPoolCandidates?.length || 0) === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <div className="text-muted-foreground">
                          {talentPoolSearchTerm
                            ? "Không tìm thấy ứng viên nào"
                            : "Chưa có ứng viên trong talent pool"}
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredTalentPoolCandidates.map((candidate) => (
                        <Card
                          key={candidate.id}
                          className="hover:shadow-md transition-shadow"
                        >
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center space-x-4 flex-1">
                                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                  <span className="text-sm font-semibold">
                                    {candidate.full_name
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")
                                      .toUpperCase()
                                      .slice(0, 2)}
                                  </span>
                                </div>
                                <div className="space-y-1 flex-1">
                                  <h3 className="font-semibold">
                                    {candidate.full_name}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    {candidate.email}
                                  </p>
                                  {candidate.phone && (
                                    <p className="text-sm text-muted-foreground">
                                      {candidate.phone}
                                    </p>
                                  )}

                                  <div className="flex flex-wrap gap-1 mt-2">
                                    <Badge variant="secondary">
                                      {candidate.source || "website"}
                                    </Badge>
                                    {candidate.candidate_profiles ? (
                                      <Badge variant="default">
                                        Có profile
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline">
                                        Chưa có profile
                                      </Badge>
                                    )}
                                  </div>

                                  {candidate.candidate_profiles && (
                                    <div className="text-xs text-muted-foreground mt-2">
                                      {candidate.candidate_profiles
                                        .experience_years && (
                                        <div>
                                          Kinh nghiệm:{" "}
                                          {
                                            candidate.candidate_profiles
                                              .experience_years
                                          }{" "}
                                          năm
                                        </div>
                                      )}
                                      {candidate.candidate_profiles
                                        .preferred_location && (
                                        <div>
                                          Địa điểm:{" "}
                                          {
                                            candidate.candidate_profiles
                                              .preferred_location
                                          }
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2 mt-4">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleViewTalentPoolCandidate(candidate)
                                }
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Xem
                              </Button>
                              {can.addApplication() && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    handleCreateApplication(candidate.id)
                                  }
                                >
                                  <Plus className="h-4 w-4 mr-1" />
                                  Tạo đơn
                                </Button>
                              )}
                              {can.deleteFromTalentPool() && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    handleDeleteTalentPoolCandidate(candidate)
                                  }
                                  className="hover:bg-destructive hover:text-destructive-foreground"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          <TabsContent value="workflow">
            <WorkflowVisualization />
          </TabsContent>

          <TabsContent value="emails">
            <EmailLogsTable />
          </TabsContent>

          <TabsContent value="templates">
            <EmailTemplateManager />
          </TabsContent>

        </Tabs>
      </div>

      {/* Status Update Dialog */}
      <StatusUpdateDialog
        candidate={selectedCandidate}
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        onUpdate={handleRefresh}
      />

      {/* Import Dialog */}
      <ImportCandidatesDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportComplete={fetchCandidates}
      />


      {/* Batch Import Dialog */}
      <BatchImportDialog
        open={isBatchImportDialogOpen}
        onOpenChange={setIsBatchImportDialogOpen}
        onComplete={(result) => {
          console.log("Batch import completed:", result);
          fetchCandidates();
          fetchTalentPoolCandidates();
        }}
      />

      {/* Export Dialog */}
      <ExportCandidatesDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        candidates={candidates}
      />

      {/* Add Candidate Dialog */}
      <AddCandidateDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={fetchCandidates}
      />

      {/* Edit Candidate Dialog */}
      <EditCandidateDialog
        candidate={selectedCandidate}
        open={editCandidateDialogOpen}
        onOpenChange={setEditCandidateDialogOpen}
        onUpdate={handleRefresh}
      />

      {/* View Candidate Dialog */}
      <CandidateDetailDialog
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
        candidate={selectedCandidate}
        onUpdate={handleRefresh}
      />

      {/* Delete Candidate Dialog */}
      <DeleteCandidateDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        candidate={selectedCandidate}
        onConfirm={confirmDeleteCandidate}
      />
    </div>
  );
}

export default Dashboard;
