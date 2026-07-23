/**
 * 👥 Candidates Manager - Complete CRUD Management
 *
 * Full CRUD operations for candidate management with enhanced features
 */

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

import { Badge } from "@/components/ui/badge";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Plus,
  Edit,
  Trash2,
  Search,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  Star,
  UserPlus,
} from "lucide-react";

import { useToast } from "@/hooks/use-toast";

import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { ConvertToEmployeeDialog } from "@/components/ConvertToEmployeeDialog";
import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { CandidateWithApplication } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { positionsService, PositionOption } from "@/services/positionsService";

// Extended interface to include fields that might be present in the joined data or legacy columns
interface CandidateDisplay extends CandidateWithApplication {
  experience_years?: number;
  education_level?: string;
  location?: string;
  salary_expectation?: number;
  converted_to_employee?: boolean;
  employee_profile_id?: string;
}

const statusOptions = [
  {
    value: "PENDING",
    label: "Chờ xử lý",
    color: "bg-yellow-100 text-yellow-800",
    icon: "⏳",
  },
  {
    value: "INTERVIEW",
    label: "Phỏng vấn",
    color: "bg-blue-100 text-blue-800",
    icon: "🎯",
  },
  {
    value: "ACCEPT",
    label: "Chấp nhận",
    color: "bg-green-100 text-green-800",
    icon: "✅",
  },
  {
    value: "REJECT",
    label: "Từ chối",
    color: "bg-red-100 text-red-800",
    icon: "❌",
  },
];

// Column configurations for resizable table
const tableColumns = [
  { key: "full_name", minWidth: 150, defaultWidth: 200 },
  { key: "position", minWidth: 120, defaultWidth: 150 },
  { key: "status", minWidth: 120, defaultWidth: 140 },
  { key: "experience", minWidth: 100, defaultWidth: 120 },
  { key: "contact", minWidth: 150, defaultWidth: 180 },
  { key: "created_at", minWidth: 100, defaultWidth: 130 },
  { key: "actions", minWidth: 200, defaultWidth: 280 }, // Increased for "Tạo NV" button
];

export const CandidatesManager = () => {
  const { toast } = useToast();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } =
    useResizableColumns({
      columns: tableColumns,
      storageKey: "candidates-manager-column-widths",
    });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: "candidates",
    columns: [
      { key: "full_name", label: "Họ tên" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Điện thoại" },
      { key: "position", label: "Vị trí" },
      { key: "experience_years", label: "Kinh nghiệm (năm)" },
      { key: "education_level", label: "Học vấn" },
      { key: "location", label: "Địa điểm" },
      {
        key: "salary_expectation",
        label: "Mong muốn lương",
        format: formatters.currency,
      },
      { key: "created_at", label: "Ngày tạo", format: formatters.date },
    ],
  });

  // State
  const [candidates, setCandidates] = useState<CandidateDisplay[]>([]);

  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] =
    useState<CandidateWithApplication | null>(null);
  const [statusUpdateDialogOpen, setStatusUpdateDialogOpen] = useState(false);
  const [selectedCandidateForStatus, setSelectedCandidateForStatus] =
    useState<CandidateWithApplication | null>(null);
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [selectedCandidateForConvert, setSelectedCandidateForConvert] =
    useState<CandidateDisplay | null>(null);

  // 🗂️ Pagination state (Pattern 9)
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Handle status update
  const handleStatusUpdate = (candidate: CandidateDisplay) => {
    setSelectedCandidateForStatus(candidate);
    setStatusUpdateDialogOpen(true);
  };

  // Handle convert to employee
  const handleConvertToEmployee = (candidate: CandidateDisplay) => {
    setSelectedCandidateForConvert(candidate);
    setConvertDialogOpen(true);
  };

  const handleConvertSuccess = () => {
    setConvertDialogOpen(false);
    setSelectedCandidateForConvert(null);
    loadCandidates(); // Refresh list to show updated status
    toast({
      title: "Thành công",
      description: "Đã tạo hồ sơ nhân viên từ ứng viên",
    });
  };

  // 🗂️ Load candidates with server-side pagination (Pattern 9)
  const loadCandidates = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 CandidatesManager: Starting data fetch...");

      // 🗂️ Fetch candidates with PAGINATION + FILTERS (Pattern 9)
      const candidatesResult =
        await CandidateService.getCandidatesWithApplicationsPaginated({
          page,
          pageSize,
          sortBy: "created_at",
          sortOrder: "desc",
          statusFilter: statusFilter === "all" ? undefined : statusFilter,
          searchTerm: searchTerm.trim() || undefined,
          sourceFilter: undefined, // Not implementing source filter yet
          positionFilter: positionFilter === "all" ? undefined : positionFilter,
        });

      console.log(
        "📊 CandidatesManager: Paginated candidates result:",
        candidatesResult,
      );

      if (candidatesResult.success && Array.isArray(candidatesResult.data)) {
        setCandidates(candidatesResult.data as CandidateDisplay[]);
        setTotalCount(candidatesResult.total || 0);
        console.log(
          `✅ CandidatesManager: Loaded ${candidatesResult.data.length} candidates (page ${page}/${candidatesResult.totalPages}, total: ${candidatesResult.total})`,
        );
      } else {
        console.warn(
          "⚠️ CandidatesManager: Candidates fetch failed:",
          candidatesResult,
        );
        // Fallback to empty list with error handling
        setCandidates([]);
        setTotalCount(0);
        toast({
          title: "Lỗi tải dữ liệu",
          description:
            candidatesResult.error || "Không thể tải danh sách ứng viên",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ CandidatesManager: Error loading candidates:", error);
      setCandidates([]);
      setTotalCount(0);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách ứng viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, statusFilter, searchTerm, positionFilter, toast]);

  // Load positions for filter dropdown
  const loadPositions = useCallback(async () => {
    try {
      console.log("🔍 CandidatesManager: Loading positions for filter...");
      const result = await positionsService.getActivePositions();

      if (result.success && result.data) {
        setPositions(result.data);
        console.log(
          "✅ CandidatesManager: Loaded positions for filter:",
          result.data.length,
        );
      } else {
        console.warn(
          "⚠️ CandidatesManager: Failed to load positions:",
          result.error,
        );
        setPositions([]);
      }
    } catch (error) {
      console.error("❌ CandidatesManager: Error loading positions:", error);
      setPositions([]);
    }
  }, []);

  useEffect(() => {
    loadCandidates();
    loadPositions();
  }, [loadCandidates, loadPositions]);

  // Handle delete - Now properly deletes ALL associated data including CV files
  const handleDelete = async (candidateId: string) => {
    try {
      console.log(`🗑️ Starting complete candidate deletion: ${candidateId}`);

      // Use service method that handles CV files + all related data
      await CandidateService.deleteCandidate(candidateId);

      toast({
        title: "Xóa thành công",
        description:
          "Ứng viên và tất cả dữ liệu liên quan (bao gồm CV) đã được xóa",
      });

      await loadCandidates();
    } catch (error) {
      console.error("Error deleting candidate:", error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa ứng viên và dữ liệu liên quan",
        variant: "destructive",
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (candidate?: CandidateDisplay) => {
    if (candidate) {
      setEditingCandidate(candidate);
    } else {
      setEditingCandidate(null);
    }
    setIsDialogOpen(true);
  };

  // Get candidate status from latest application (for individual candidate display)
  const getCandidateStatus = (candidate: CandidateWithApplication): string => {
    if (!candidate.application) {
      return "PENDING";
    }
    return candidate.application.status || "PENDING";
  };

  // 🗂️ Server-side filtering removes need for client-side filteredCandidates
  // candidates array now contains pre-filtered, paginated results

  // Get status info helper
  const getStatusInfo = (status: string) => {
    return (
      statusOptions.find((opt) => opt.value === status) || statusOptions[0]
    );
  };

  // 📊 Statistics - using totalCount for server-side accuracy
  const stats = {
    total: totalCount, // Use server-side total count
    pending: candidates.filter((c) => getCandidateStatus(c) === "PENDING")
      .length,
    interview: candidates.filter((c) => getCandidateStatus(c) === "INTERVIEW")
      .length,
    accepted: candidates.filter((c) => getCandidateStatus(c) === "ACCEPT")
      .length,
    rejected: candidates.filter((c) => getCandidateStatus(c) === "REJECT")
      .length,
  };

  // 🗂️ Calculate total pages for pagination
  const totalPages = Math.ceil(totalCount / pageSize);

  // 🔍 Filter change handlers (reset to page 1 when filters change)
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1); // Reset to first page
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1); // Reset to first page
  };

  const handlePositionFilterChange = (value: string) => {
    setPositionFilter(value);
    setPage(1); // Reset to first page
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">👥 Quản Lý Ứng Viên</h2>
          <p className="text-muted-foreground">
            Quản lý hồ sơ và tình trạng ứng viên
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => loadCandidates()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <TableActionButtons
            onExportCSV={() => exportCSV(candidates)}
            onExportExcel={() => exportExcel(candidates)}
            onExportJSON={() => exportJSON(candidates)}
            onResetColumns={resetColumnWidths}
            showImport={false}
          />
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm Ứng Viên
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Tổng số</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pending}
              </div>
              <div className="text-sm text-muted-foreground">Chờ xử lý</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats.interview}
              </div>
              <div className="text-sm text-muted-foreground">Phỏng vấn</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats.accepted}
              </div>
              <div className="text-sm text-muted-foreground">Chấp nhận</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {stats.rejected}
              </div>
              <div className="text-sm text-muted-foreground">Từ chối</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm ứng viên..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <Select
                value={statusFilter}
                onValueChange={handleStatusFilterChange}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Lọc theo trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  {statusOptions.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.icon} {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={positionFilter}
                onValueChange={handlePositionFilterChange}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Lọc theo vị trí" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả vị trí</SelectItem>
                  {positions.map((position) => (
                    <SelectItem
                      key={position.id}
                      value={position.position_name}
                    >
                      {position.position_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Candidates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Ứng Viên</CardTitle>
          <CardDescription>
            Hiển thị {(page - 1) * pageSize + 1}-
            {Math.min(page * pageSize, totalCount)} trong tổng số {totalCount}{" "}
            ứng viên
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <ResizableTableHead
                    columnKey="full_name"
                    width={columnWidths.full_name}
                    minWidth={150}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "full_name"}
                  >
                    Họ tên
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="position"
                    width={columnWidths.position}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "position"}
                  >
                    Vị trí
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="status"
                    width={columnWidths.status}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "status"}
                  >
                    Trạng thái
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="experience"
                    width={columnWidths.experience}
                    minWidth={100}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "experience"}
                  >
                    Kinh nghiệm
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="contact"
                    width={columnWidths.contact}
                    minWidth={150}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "contact"}
                  >
                    Liên hệ
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="created_at"
                    width={columnWidths.created_at}
                    minWidth={100}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "created_at"}
                  >
                    Ngày tạo
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="actions"
                    width={columnWidths.actions}
                    minWidth={150}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === "actions"}
                  >
                    Thao tác
                  </ResizableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((candidate) => {
                  const candidateStatus = getCandidateStatus(candidate);
                  const statusInfo = getStatusInfo(candidateStatus);
                  return (
                    <TableRow key={candidate.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {candidate.full_name}
                          </div>
                          {candidate.education_level && (
                            <div className="text-xs text-muted-foreground">
                              {candidate.education_level}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="truncate">
                            {candidate.position || "-"}
                          </div>
                          {candidate.location && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {candidate.location}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          {statusInfo.icon} {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {candidate.experience_years
                          ? `${candidate.experience_years} năm`
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {candidate.email && (
                            <div className="text-xs flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {candidate.email}
                            </div>
                          )}
                          {candidate.phone && (
                            <div className="text-xs flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {candidate.phone}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {new Date(candidate.created_at).toLocaleDateString(
                            "vi-VN",
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {/* Convert to Employee button - show only for accepted candidates */}
                          {candidateStatus === "ACCEPT" &&
                            !candidate.converted_to_employee && (
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() =>
                                  handleConvertToEmployee(candidate)
                                }
                                title="Tạo hồ sơ nhân viên từ ứng viên"
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <UserPlus className="h-4 w-4 mr-1" />
                                Tạo NV
                              </Button>
                            )}

                          {/* Show employee link if already converted */}
                          {candidate.converted_to_employee &&
                            candidate.employee_profile_id && (
                              <Badge
                                variant="outline"
                                className="bg-green-50 text-green-700 border-green-300"
                              >
                                ✅ Đã là nhân viên
                              </Badge>
                            )}

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(candidate)}
                            title="Cập nhật trạng thái & Gửi Email"
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Star className="h-4 w-4 mr-1" />
                            Trạng thái
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDialog(candidate)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Xác nhận xóa
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bạn có chắc chắn muốn xóa ứng viên "
                                  {candidate.full_name}"? Hành động này không
                                  thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(candidate.id)}
                                >
                                  Xóa
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* 🗂️ Pagination Controls (Pattern 9) */}
            {candidates.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4 px-4">
                {/* Left: Result count */}
                <div className="text-sm text-muted-foreground">
                  Hiển thị {(page - 1) * pageSize + 1}-
                  {Math.min(page * pageSize, totalCount)} trong tổng số{" "}
                  {totalCount} ứng viên
                </div>

                {/* Center: Page navigation */}
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className={
                          page === 1
                            ? "pointer-events-none opacity-50"
                            : "cursor-pointer"
                        }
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
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                        className={
                          page === totalPages
                            ? "pointer-events-none opacity-50"
                            : "cursor-pointer"
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>

                {/* Right: Page size info */}
                <div className="text-sm text-muted-foreground">
                  {pageSize} / trang
                </div>
              </div>
            )}

            {candidates.length === 0 && !loading && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  Không tìm thấy ứng viên nào
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Candidate Dialog */}
      <EditCandidateDialog
        candidate={editingCandidate}
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingCandidate(null);
        }}
        onUpdate={loadCandidates}
      />

      {/* Status Update Dialog */}
      <StatusUpdateDialog
        candidate={selectedCandidateForStatus}
        open={statusUpdateDialogOpen}
        onOpenChange={setStatusUpdateDialogOpen}
        onUpdate={loadCandidates}
      />

      {/* Convert to Employee Dialog */}
      {selectedCandidateForConvert && (
        <ConvertToEmployeeDialog
          candidate={selectedCandidateForConvert}
          open={convertDialogOpen}
          onOpenChange={setConvertDialogOpen}
          onSuccess={handleConvertSuccess}
        />
      )}
    </div>
  );
};
