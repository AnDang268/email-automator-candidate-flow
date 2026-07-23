/**
 * 📋 Candidate Sources Management Component
 *
 * Similar to PositionsManagement - list style with pagination and filters
 * Without bulk operations for consistency with positions tab
 */

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Database,
  Download,
  FileText,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";

interface CandidateSource {
  id: string;
  code: string;
  label: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

interface FormData {
  code: string;
  label: string;
  name: string;
  is_active: boolean;
  sort_order: number;
}

const defaultFormData: FormData = {
  code: "",
  label: "",
  name: "",
  is_active: true,
  sort_order: 0,
};

export default function CandidateSourcesList() {
  const { toast } = useToast();

  // State
  const [sources, setSources] = useState<CandidateSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<CandidateSource | null>(
    null,
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Bulk selection state
  const [selectedSources, setSelectedSources] = useState<Set<string>>(
    new Set(),
  );
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  const [formData, setFormData] = useState<FormData>(defaultFormData);

  // Export functionality
  const { exportCSV, exportExcel } = useTableExport({
    filename: "candidate-sources",
    columns: [
      { key: "code", label: "Mã nguồn" },
      { key: "name", label: "Tên nguồn" },
      { key: "label", label: "Nhãn" },
      { key: "is_active", label: "Trạng thái", format: formatters.boolean },
      { key: "sort_order", label: "Thứ tự sắp xếp" },
      { key: "created_at", label: "Ngày tạo", format: formatters.datetime },
    ],
  });

  // Load data function
  const fetchSources = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("candidate_sources")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      setSources(data || []);
    } catch (error) {
      console.error("Error loading candidate sources:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nguồn ứng viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load data on mount
  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  // Filter functions
  const getFilteredSources = () => {
    return sources.filter((source) => {
      // Search filter
      const matchesSearch =
        !searchTerm ||
        source.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && source.is_active) ||
        (statusFilter === "inactive" && !source.is_active);

      return matchesSearch && matchesStatus;
    });
  };

  const filteredSources = getFilteredSources();

  // Pagination helper function
  const paginateData = <T,>(
    data: T[],
    page: number,
    perPage: number = itemsPerPage,
  ) => {
    const startIndex = (page - 1) * perPage;
    const endIndex = startIndex + perPage;
    const paginatedItems = data.slice(startIndex, endIndex);
    const totalPages = Math.ceil(data.length / perPage);

    return {
      items: paginatedItems,
      currentPage: page,
      totalPages,
      totalItems: data.length,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  };

  const paginatedSources = paginateData(filteredSources, currentPage);

  // Bulk operation handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Select only items on current page that are not protected
      const pageIds = paginatedSources.items
        .filter((s) => s.is_active) // Can select active items
        .map((s) => s.id);
      const newSelection = new Set([...selectedSources, ...pageIds]);
      setSelectedSources(newSelection);
    } else {
      // Unselect only items on current page
      const pageIds = new Set(paginatedSources.items.map((s) => s.id));
      const newSelection = new Set(
        [...selectedSources].filter((id) => !pageIds.has(id)),
      );
      setSelectedSources(newSelection);
    }
  };

  const handleSelectSource = (sourceId: string) => {
    const newSelection = new Set(selectedSources);
    if (newSelection.has(sourceId)) {
      newSelection.delete(sourceId);
    } else {
      newSelection.add(sourceId);
    }
    setSelectedSources(newSelection);
  };

  const handleBulkDelete = async () => {
    try {
      for (const id of selectedSources) {
        const { error } = await supabase
          .from("candidate_sources")
          .delete()
          .eq("id", id);

        if (error) throw error;
      }

      toast({
        title: "Thành công",
        description: `Đã xóa ${selectedSources.size} nguồn ứng viên`,
      });

      setSelectedSources(new Set());
      setShowBulkDeleteDialog(false);
      await fetchSources();
    } catch (error) {
      console.error("Error bulk deleting sources:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  // Individual handlers
  const handleAdd = () => {
    setEditingSource(null);
    setFormData(defaultFormData);
    setIsDialogOpen(true);
  };

  const handleEdit = (source: CandidateSource) => {
    setEditingSource(source);
    setFormData({
      code: source.code,
      label: source.label,
      name: source.name,
      is_active: source.is_active,
      sort_order: source.sort_order,
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingSource) {
        // Update existing source
        const { error } = await supabase
          .from("candidate_sources")
          .update(formData)
          .eq("id", editingSource.id);

        if (error) throw error;

        toast({
          title: "Thành công",
          description: "Đã cập nhật nguồn ứng viên",
        });
      } else {
        // Create new source
        const { error } = await supabase
          .from("candidate_sources")
          .insert([formData]);

        if (error) throw error;

        toast({
          title: "Thành công",
          description: "Đã tạo nguồn ứng viên mới",
        });
      }

      setIsDialogOpen(false);
      setFormData(defaultFormData);
      setEditingSource(null);
      await fetchSources();
    } catch (error) {
      console.error("Error saving source:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("candidate_sources")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa nguồn ứng viên",
      });

      await fetchSources();
    } catch (error) {
      console.error("Error deleting source:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            <CardTitle>Quản lý nguồn ứng viên</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Xuất file
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => exportCSV(filteredSources)}>
                  <FileText className="h-4 w-4 mr-2" />
                  Xuất CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => exportExcel(filteredSources)}>
                  <FileText className="h-4 w-4 mr-2" />
                  Xuất Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              Thêm nguồn
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Tìm kiếm mã, tên nguồn..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Chọn trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                Tất cả ({filteredSources.length})
              </SelectItem>
              <SelectItem value="active">
                Hoạt động ({sources.filter((s) => s.is_active).length})
              </SelectItem>
              <SelectItem value="inactive">
                Không hoạt động ({sources.filter((s) => !s.is_active).length})
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Selection Toolbar */}
        {filteredSources.length > 0 && (
          <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={
                    paginatedSources.items.length > 0 &&
                    paginatedSources.items
                      .filter((s) => s.is_active)
                      .every((s) => selectedSources.has(s.id))
                  }
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm font-medium">
                  {selectedSources.size > 0
                    ? `Đã chọn ${selectedSources.size} / ${paginatedSources.totalItems}`
                    : "Chọn tất cả trang này"}
                </span>
              </div>
            </div>

            {selectedSources.size > 0 && (
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => setShowBulkDeleteDialog(true)}
                  variant="destructive"
                  size="sm"
                  className="min-h-[40px]"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Xóa {selectedSources.size} mục
                </Button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center p-6">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="ml-2">Đang tải...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        paginatedSources.items.length > 0 &&
                        paginatedSources.items
                          .filter((s) => s.is_active)
                          .every((s) => selectedSources.has(s.id))
                      }
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all"
                    />
                  </TableHead>
                  <TableHead>Mã nguồn</TableHead>
                  <TableHead>Tên nguồn</TableHead>
                  <TableHead>Nhãn hiển thị</TableHead>
                  <TableHead>Thứ tự</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSources.items.map((source) => (
                  <TableRow key={source.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedSources.has(source.id)}
                        onCheckedChange={() => handleSelectSource(source.id)}
                        disabled={!source.is_active}
                        className={
                          !source.is_active
                            ? "opacity-50 cursor-not-allowed"
                            : ""
                        }
                        aria-label={`Select ${source.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {source.code}
                    </TableCell>
                    <TableCell className="font-medium">{source.name}</TableCell>
                    <TableCell>{source.label}</TableCell>
                    <TableCell>{source.sort_order}</TableCell>
                    <TableCell>
                      <Badge
                        variant={source.is_active ? "default" : "secondary"}
                      >
                        {source.is_active ? "Hoạt động" : "Không hoạt động"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(source)}
                          className="min-h-[40px]"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(source.id)}
                          className="min-h-[40px] text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!loading && sources.length === 0 && (
          <div className="text-center py-6">
            <p className="text-muted-foreground">Chưa có nguồn ứng viên nào</p>
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && paginatedSources.totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 p-4 border-t">
            <div className="text-sm text-muted-foreground">
              Hiển thị {(currentPage - 1) * itemsPerPage + 1} -{" "}
              {Math.min(
                currentPage * itemsPerPage,
                paginatedSources.totalItems,
              )}
              trong tổng số {paginatedSources.totalItems} nguồn
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={!paginatedSources.hasPrev}
                className="min-h-[40px]"
              >
                Trước
              </Button>

              <div className="flex items-center space-x-1">
                {Array.from(
                  { length: Math.min(5, paginatedSources.totalPages) },
                  (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <Button
                        key={pageNum}
                        variant={
                          currentPage === pageNum ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                        className="min-h-[40px] min-w-[40px]"
                      >
                        {pageNum}
                      </Button>
                    );
                  },
                )}
                {paginatedSources.totalPages > 5 && (
                  <>
                    <span className="px-2 text-muted-foreground">...</span>
                    <Button
                      variant={
                        currentPage === paginatedSources.totalPages
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        setCurrentPage(paginatedSources.totalPages)
                      }
                      className="min-h-[40px] min-w-[40px]"
                    >
                      {paginatedSources.totalPages}
                    </Button>
                  </>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(paginatedSources.totalPages, prev + 1),
                  )
                }
                disabled={!paginatedSources.hasNext}
                className="min-h-[40px]"
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>
              {editingSource
                ? "Chỉnh sửa nguồn ứng viên"
                : "Thêm nguồn ứng viên mới"}
            </DialogTitle>
            <DialogDescription>
              {editingSource
                ? "Cập nhật thông tin nguồn ứng viên"
                : "Tạo nguồn ứng viên mới cho hệ thống"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="code">Mã nguồn *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, code: e.target.value }))
                }
                placeholder="linkedin"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div>
              <Label htmlFor="name">Tên nguồn *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="LinkedIn"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div>
              <Label htmlFor="label">Nhãn hiển thị *</Label>
              <Input
                id="label"
                value={formData.label}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, label: e.target.value }))
                }
                placeholder="Mạng xã hội chuyên nghiệp"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div>
              <Label htmlFor="sort_order">Thứ tự sắp xếp</Label>
              <Input
                id="sort_order"
                type="number"
                value={formData.sort_order}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    sort_order: parseInt(e.target.value) || 0,
                  }))
                }
                placeholder="0"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, is_active: !!checked }))
                }
              />
              <Label htmlFor="is_active">Hoạt động</Label>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              className="min-h-[44px] md:min-h-[40px]"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSave}
              className="min-h-[44px] md:min-h-[40px]"
            >
              {editingSource ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <AlertDialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa {selectedSources.size} nguồn ứng viên đã
              chọn? Thao tác này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa {selectedSources.size} nguồn
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
