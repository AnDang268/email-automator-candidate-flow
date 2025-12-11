import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Search, UserPlus, Eye, Plus, Trash2, Mail, FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { positionsService } from "@/services/positionsService";
import { getCVStatus } from "@/utils/cvHelpers";
// supabase import removed as it's not used directly in this component
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { DeleteCandidateDialog } from "@/components/DeleteCandidateDialog";
import { BulkDeleteDialog } from "@/components/BulkDeleteDialog";
import { BulkEmailDialog } from "@/components/BulkEmailDialog";
import { TalentPoolCandidate } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { useAuth } from "@/hooks/useAuth";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function TalentPool() {
  const [candidates, setCandidates] = useState<TalentPoolCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [positionFilter, setPositionFilter] = useState<string>("all");
  const [positions, setPositions] = useState<any[]>([]);
  const [selectedCandidate, setSelectedCandidate] =
    useState<TalentPoolCandidate | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Bulk selection state
  const [selectedCandidates, setSelectedCandidates] = useState<TalentPoolCandidate[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [showBulkEmailDialog, setShowBulkEmailDialog] = useState(false); // ⭐ Add bulk email state
  
  // 🗂️ Pagination state (Pattern 9)
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  
  const { toast } = useToast();
  const navigate = useNavigate();
  const { profile } = useAuth();

  // Check if user has permission to delete candidates
  const canDelete = profile?.role === "admin" || profile?.role === "hr_admin";

  // Export functionality
  const { exportCSV, exportExcel } = useTableExport({
    filename: 'talent-pool-candidates',
    columns: [
      { key: 'full_name', label: 'Họ và tên' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Điện thoại' },
      { key: 'position', label: 'Vị trí' },
      { key: 'source', label: 'Nguồn' },
      { key: 'status', label: 'Trạng thái' },
      { key: 'created_at', label: 'Ngày tạo', format: formatters.datetime },
    ],
  });

  // 🗂️ Fetch Talent Pool with server-side pagination (Pattern 9)
  const fetchTalentPool = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 TalentPool: Starting paginated data fetch...");

      // 🗂️ Fetch Talent Pool with PAGINATION + FILTERS (Pattern 9)
      const result = await CandidateService.getTalentPoolCandidatesPaginated({
        page,
        pageSize,
        sortBy: 'created_at',
        sortOrder: 'desc',
        searchTerm: searchTerm.trim() || undefined,
        positionFilter: positionFilter !== "all" ? positionFilter : undefined
      });
      
      console.log("📊 TalentPool: Paginated result:", result);

      if (result.success && Array.isArray(result.data)) {
        setCandidates(result.data);
        setTotalCount(result.total || 0);
        console.log(`✅ TalentPool: Loaded ${result.data.length} candidates (page ${page}/${result.totalPages}, total: ${result.total})`);
      } else {
        console.warn("⚠️ TalentPool: Fetch failed:", result);
        setCandidates([]);
        setTotalCount(0);
        toast({
          title: "Lỗi tải dữ liệu",
          description: result.error || "Không thể tải danh sách Talent Pool",
          variant: "destructive",
        });
      }
    } catch (candidatesError) {
      console.error("❌ TalentPool: Error fetching:", candidatesError);
      setCandidates([]);
      setTotalCount(0);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách Talent Pool",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchTerm, positionFilter, toast]);

  // Load positions for dropdown
  useEffect(() => {
    const loadPositions = async () => {
      try {
        console.log('🔍 TalentPool: Loading positions for dropdown...');
        const result = await positionsService.getActivePositions();
        if (result.success) {
          setPositions(result.data || []);
          console.log('✅ TalentPool: Loaded positions:', result.data?.map(p => ({id: p.id, name: p.name, position_name: p.position_name})));
        } else {
          console.error('❌ TalentPool: Failed to load positions:', result.error);
        }
      } catch (error) {
        console.error('❌ TalentPool: Error loading positions:', error);
      }
    };
    loadPositions();
  }, []);

  useEffect(() => {
    fetchTalentPool();
  }, [fetchTalentPool]);

  // 🗂️ Server-side filtering removes need for client-side filteredCandidates
  // candidates array now contains pre-filtered, paginated results
  const filteredCandidates = candidates || [];

  // 🔍 Search change handler (reset to page 1 when search changes)
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1); // Reset to first page
  };

  // 🗂️ Calculate total pages for pagination
  const totalPages = Math.ceil(totalCount / pageSize);

  const handleViewCandidate = (candidate: TalentPoolCandidate) => {
    setSelectedCandidate(candidate);
    setShowDetailDialog(true);
  };

  const handleCreateApplication = async (candidateId: string) => {
    // Navigate to dashboard with pre-filled candidate info to create application
    navigate(`/?candidate=${candidateId}&action=create-app`);
  };

  const handleDeleteCandidate = (candidate: TalentPoolCandidate) => {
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
      fetchTalentPool(); // Refresh list
    } catch (error) {
      console.error("Error deleting candidate:", error);
      toast({
        title: "Lỗi xóa ứng viên",
        description: "Không thể xóa ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  // Bulk selection handlers
  const handleCandidateSelect = (candidate: TalentPoolCandidate) => {
    const isSelected = selectedCandidates.some(c => c.id === candidate.id);
    if (isSelected) {
      setSelectedCandidates(prev => prev.filter(c => c.id !== candidate.id));
    } else {
      setSelectedCandidates(prev => [...prev, candidate]);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCandidates(filteredCandidates);
    } else {
      setSelectedCandidates([]);
    }
  };

  const handleBulkDelete = () => {
    setShowBulkDeleteDialog(true);
  };

  const handleBulkEmail = () => {
    setShowBulkEmailDialog(true);
  };

  const confirmBulkDelete = async () => {
    try {
      const deletePromises = selectedCandidates.map(candidate => 
        CandidateService.deleteCandidate(candidate.id)
      );
      
      await Promise.all(deletePromises);
      
      toast({
        title: "Xóa thành công",
        description: `Đã xóa ${selectedCandidates.length} ứng viên`,
      });
      
      setSelectedCandidates([]);
      setShowBulkDeleteDialog(false);
      fetchTalentPool(); // Refresh data
    } catch (error) {
      console.error("Error deleting candidates:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Talent Pool</h1>
          <p className="text-muted-foreground">
            Quản lý ứng viên tiềm năng chưa có đơn ứng tuyển
          </p>
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Xuất file
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportCSV(candidates)}>
                <FileText className="h-4 w-4 mr-2" />
                Xuất CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportExcel(candidates)}>
                <FileText className="h-4 w-4 mr-2" />
                Xuất Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm ứng viên
          </Button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Tìm kiếm theo tên hoặc email..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={positionFilter} onValueChange={(value) => {
          console.log(`🎯 TalentPool: Position filter changed to: "${value}"`);
          setPositionFilter(value);
          setPage(1); // Reset to page 1 when filter changes
        }}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Vị trí" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả vị trí</SelectItem>
            {positions.map((position) => (
              <SelectItem key={position.id} value={position.position_name || position.name}>
                {position.position_name || position.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng ứng viên</CardDescription>
            <CardTitle className="text-2xl">{totalCount || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Có profile đầy đủ</CardDescription>
            <CardTitle className="text-2xl">
              {candidates?.filter((c) => c?.candidate_profiles)?.length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chưa có profile</CardDescription>
            <CardTitle className="text-2xl">
              {candidates?.filter((c) => !c?.candidate_profiles)?.length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Candidates Grid */}
      {loading ? (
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
      ) : filteredCandidates.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="text-muted-foreground">
              {searchTerm
                ? "Không tìm thấy ứng viên nào"
                : "Chưa có ứng viên trong talent pool"}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Bulk Selection Controls - Always show for selection */}
          <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={filteredCandidates.length > 0 && selectedCandidates.length === filteredCandidates.length}
                  onCheckedChange={handleSelectAll}
                  disabled={filteredCandidates.length === 0}
                />
                <span className="text-sm font-medium">
                  Chọn tất cả ({selectedCandidates.length}/{filteredCandidates.length})
                </span>
                {/* Debug info */}
                <span className="text-xs text-muted-foreground ml-2">
                  (Filtered: {filteredCandidates.length}, Role: {profile?.role}, CanDelete: {canDelete ? 'Yes' : 'No'})
                </span>
              </div>

                {selectedCandidates.length > 0 && (
                  <>
                    <Button
                      onClick={handleBulkEmail}
                      variant="outline"
                      size="sm"
                      className="min-h-[40px]"
                    >
                      <Mail className="mr-2 h-4 w-4" />
                      Gửi Email ({selectedCandidates.length})
                    </Button>
                    
                    {canDelete && (
                      <Button
                        onClick={handleBulkDelete}
                        variant="destructive"
                        size="sm"
                        className="min-h-[40px]"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Xóa ({selectedCandidates.length})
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
                  Bỏ chọn tất cả
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCandidates.map((candidate) => {
              const isSelected = selectedCandidates.some(c => c.id === candidate.id);
              return (
                <Card
                  key={candidate.id}
                  className={`hover:shadow-md transition-shadow ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  {/* Checkbox for selection */}
                  <div className="flex items-start space-x-3 flex-1">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleCandidateSelect(candidate)}
                      className="mt-1"
                    />
                    
                    <div className="flex items-center space-x-4 flex-1">
                      <Avatar>
                        <AvatarFallback>
                          {getInitials(candidate.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1 flex-1">
                        <h3 className="font-semibold">{candidate.full_name}</h3>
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
                            <Badge variant="default">Có profile</Badge>
                          ) : (
                            <Badge variant="outline">Chưa có profile</Badge>
                          )}
                          {(() => {
                            const cvStatus = getCVStatus(candidate.cv_url);
                            return (
                              <Badge variant={cvStatus.badgeVariant} className={cvStatus.badgeColor}>
                                <FileText className="h-3 w-3 mr-1" />
                                {cvStatus.displayText}
                              </Badge>
                            );
                          })()}
                        </div>

                        {candidate.candidate_profiles && (
                          <div className="text-xs text-muted-foreground mt-2">
                            {candidate.candidate_profiles.experience_years && (
                              <div>
                                Kinh nghiệm:{" "}
                                {candidate.candidate_profiles.experience_years}{" "}
                                năm
                              </div>
                            )}
                            {candidate.candidate_profiles.preferred_location && (
                              <div>
                                Địa điểm:{" "}
                                {candidate.candidate_profiles.preferred_location}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewCandidate(candidate)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Xem
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleCreateApplication(candidate.id)}
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Tạo đơn
                  </Button>
                  {!candidate.cv_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // TODO: Open quick CV upload dialog or redirect to edit
                        toast({
                          title: "Thêm CV",
                          description: `Mở form sửa ứng viên ${candidate.full_name} để thêm CV`,
                        });
                        handleViewCandidate(candidate); // For now, open detail dialog
                      }}
                      className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200"
                    >
                      <FileText className="h-4 w-4 mr-1" />
                      Thêm CV
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCandidate(candidate)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
              );
            })}
          </div>

          {/* 🗂️ Pagination Controls (Pattern 9) */}
          {filteredCandidates.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
              {/* Left: Result count */}
              <div className="text-sm text-muted-foreground">
                Hiển thị {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, totalCount)} trong tổng số {totalCount} ứng viên
              </div>

              {/* Center: Page navigation */}
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      className={page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>

                  {/* Generate page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const startPage = Math.max(1, page - 2);
                    const pageNum = startPage + i;
                    if (pageNum > totalPages) return null;
                    
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          onClick={() => setPage(pageNum)}
                          isActive={pageNum === page}
                          className="cursor-pointer"
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      className={page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>

              {/* Right: Page size selector */}
              <div className="text-sm text-muted-foreground">
                {pageSize} / trang
              </div>
            </div>
          )}
        </>
      )}

      {/* Dialogs */}
      {selectedCandidate && (
        <CandidateDetailDialog
          open={showDetailDialog}
          onOpenChange={setShowDetailDialog}
          candidate={{
            ...selectedCandidate,
            application: undefined,
            profile: selectedCandidate.candidate_profiles,
          }}
          onUpdate={fetchTalentPool}
        />
      )}

      <AddCandidateDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={fetchTalentPool}
      />

      {/* Delete Candidate Dialog */}
      <DeleteCandidateDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        candidate={
          selectedCandidate
            ? {
                ...selectedCandidate,
                application: undefined,
              }
            : null
        }
        onConfirm={confirmDeleteCandidate}
      />

      {/* Bulk Delete Dialog */}
      <BulkDeleteDialog
        candidates={selectedCandidates.map(c => ({
          ...c,
          application: undefined
        }))}
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
        onConfirm={confirmBulkDelete}
      />

      {/* Bulk Email Dialog */}
      <BulkEmailDialog
        candidates={selectedCandidates.map(c => ({
          ...c,
          application: undefined
        }))}
        open={showBulkEmailDialog}
        onOpenChange={setShowBulkEmailDialog}
        onComplete={() => {
          setSelectedCandidates([]);
          setShowBulkEmailDialog(false);
          toast({
            title: "Hoàn tất gửi email",
            description: `Đã xử lý ${selectedCandidates.length} ứng viên`,
          });
        }}
      />
    </div>
  );
}
