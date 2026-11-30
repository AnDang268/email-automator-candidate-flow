import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { positionsService, PositionOption } from "@/services/positionsService";
import {
  Plus,
  Edit,
  RefreshCw,
  CheckCircle,
  XCircle,
  Trash2,
  Star,
  Search,
} from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";

const SimplePositionsManagement = () => {
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPositions, setSelectedPositions] = useState<Set<string>>(
    new Set(),
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<PositionOption | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Form data
  interface PositionFormData {
    position_code: string;
    position_name: string;
    department_id: number | null;
    status: string;
  }

  const [formData, setFormData] = useState<PositionFormData>({
    position_code: "",
    position_name: "",
    department_id: null,
    status: "active",
  });

  // Departments state
  const [departments, setDepartments] = useState<any[]>([]);

  // Load positions and departments
  const fetchPositions = async () => {
    try {
      setLoading(true);

      // Load departments
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: departmentsData, error: departmentsError } = await supabase
        .from("departments")
        .select("id, code, name, is_active")
        .eq("is_active", true)
        .order("name");

      if (!departmentsError && departmentsData) {
        setDepartments(departmentsData);
      } else {
        // Fallback departments
        setDepartments([
          {
            id: 1,
            code: "IT",
            name: "Phòng Công nghệ thông tin",
            is_active: true,
          },
          { id: 2, code: "HR", name: "Phòng Nhân sự", is_active: true },
          { id: 3, code: "SALES", name: "Phòng Kinh doanh", is_active: true },
          {
            id: 4,
            code: "MARKETING",
            name: "Phòng Marketing",
            is_active: true,
          },
        ]);
      }

      // Load positions with department info directly
      const { data: positionsData, error: positionsError } = await supabase
        .from("positions")
        .select(
          `
          id,
          position_code,
          position_name,
          department_id,
          status,
          priority,
          departments:department_id (
            id,
            name
          )
        `,
        )
        .eq("status", "active")
        .order("position_name");

      if (!positionsError && positionsData) {
        // Map positions with department names
        const mappedPositions = positionsData.map((pos) => ({
          ...pos,
          department_name:
            (pos.departments as any)?.name || "Chưa có phòng ban",
        }));
        console.log("🔍 Loaded positions with departments:", mappedPositions);
        setPositions(mappedPositions);
      } else {
        console.error("❌ Failed to load positions:", positionsError);
        // Fallback to service
        const result = await positionsService.getActivePositions();
        if (result.success) {
          setPositions(result.data || []);
        } else {
          toast({
            title: "Lỗi",
            description: "Không thể tải danh sách vị trí",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Error fetching positions:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách vị trí",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (can.accessAdminFeatures()) {
      fetchPositions();
    }
  }, [can]);

  // Filter positions
  const filteredPositions = positions.filter((position) => {
    const matchesSearch =
      searchTerm === "" ||
      position.position_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      position.position_code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && position.status === "active") ||
      (statusFilter === "inactive" && position.status !== "active");

    return matchesSearch && matchesStatus;
  });

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const totalPages = Math.ceil(filteredPositions.length / itemsPerPage);
  const paginatedPositions = filteredPositions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  // Handle form submission
  const handleSave = async () => {
    try {
      // Validation including department_id
      const missingFields = [];
      if (!formData.position_code?.trim()) missingFields.push("Mã vị trí");
      if (!formData.position_name?.trim()) missingFields.push("Tên vị trí");
      if (!formData.department_id || isNaN(formData.department_id))
        missingFields.push("Phòng ban");

      if (missingFields.length > 0) {
        toast({
          title: "Lỗi validation",
          description: `Vui lòng điền: ${missingFields.join(", ")}`,
          variant: "destructive",
        });
        return;
      }

      const cleanedData = {
        position_code: formData.position_code.trim(),
        position_name: formData.position_name.trim(),
        department_id: formData.department_id,
        status: formData.status,
      };

      console.log("🔍 SimplePositions - Form data:", formData);
      console.log("🔍 SimplePositions - Cleaned data:", cleanedData);
      console.log(
        "🔍 SimplePositions - Department ID type:",
        typeof cleanedData.department_id,
      );

      const result = editingPosition
        ? await positionsService.updatePosition(editingPosition.id, cleanedData)
        : await positionsService.createPosition(cleanedData);

      if (result.success) {
        toast({
          title: "Thành công",
          description: editingPosition
            ? "Cập nhật vị trí thành công"
            : "Tạo vị trí thành công",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchPositions();
      } else {
        throw new Error(result.error || "Unknown error");
      }
    } catch (error) {
      console.error("Error saving position:", error);
      toast({
        title: "Lỗi",
        description: `Không thể lưu vị trí: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      position_code: "",
      position_name: "",
      department_id: null,
      status: "active",
    });
    setEditingPosition(null);
  };

  const handleEdit = (position: PositionOption | any) => {
    setFormData({
      position_code: position.position_code,
      position_name: position.position_name,
      department_id: position.department_id || null,
      status: position.status,
    });
    setEditingPosition(position);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = paginatedPositions.map((p) => p.id);
      setSelectedPositions(new Set([...selectedPositions, ...allIds]));
    } else {
      const newSelection = new Set(selectedPositions);
      paginatedPositions.forEach((p) => newSelection.delete(p.id));
      setSelectedPositions(newSelection);
    }
  };

  const handleSelectPosition = (positionId: string) => {
    const newSelection = new Set(selectedPositions);
    if (newSelection.has(positionId)) {
      newSelection.delete(positionId);
    } else {
      newSelection.add(positionId);
    }
    setSelectedPositions(newSelection);
  };

  // Bulk operations
  const handleBulkEnable = async (enabled: boolean) => {
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const positionId of selectedPositions) {
        try {
          const result = await positionsService.updatePosition(positionId, {
            status: enabled ? "active" : "inactive",
          });
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } catch (error) {
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã ${enabled ? "bật" : "tắt"} ${successCount} vị trí`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi ${enabled ? "bật" : "tắt"} ${errorCount} vị trí`,
          variant: "destructive",
        });
      }

      setSelectedPositions(new Set());
      fetchPositions();
    } catch (error) {
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể ${enabled ? "bật" : "tắt"} vị trí`,
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    try {
      const result = await positionsService.bulkDeletePositions(
        Array.from(selectedPositions),
      );
      if (result.success) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${result.data?.successful || 0} vị trí`,
        });
        setSelectedPositions(new Set());
        fetchPositions();
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: `Không thể xóa vị trí: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      active: {
        variant: "default" as const,
        icon: CheckCircle,
        label: "Hoạt động",
      },
      paused: { variant: "secondary" as const, icon: Star, label: "Tạm dừng" },
      closed: { variant: "destructive" as const, icon: XCircle, label: "Đóng" },
      draft: { variant: "outline" as const, icon: Edit, label: "Nháp" },
    };

    const config =
      statusMap[status as keyof typeof statusMap] || statusMap.active;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="flex items-center justify-center p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">Quản lý vị trí tuyển dụng</h3>
          <p className="text-xs text-muted-foreground">
            Quản lý các vị trí chức danh và yêu cầu tuyển dụng cho ứng viên & email templates
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPositions}
            disabled={loading}
            className="h-8 gap-1.5 text-xs font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </Button>
          <Button onClick={handleAdd} size="sm" className="h-8 gap-1.5 text-xs font-medium">
            <Plus className="h-3.5 w-3.5" />
            Thêm vị trí
          </Button>
        </div>
      </div>

      {/* Single-row Filter & Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm vị trí..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 pl-8 text-xs bg-white dark:bg-slate-950"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-36 text-xs bg-white dark:bg-slate-950">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                Tất cả ({filteredPositions.length})
              </SelectItem>
              <SelectItem value="active" className="text-xs">
                Hoạt động ({filteredPositions.filter((p) => p.status === "active").length})
              </SelectItem>
              <SelectItem value="inactive" className="text-xs">
                Không hoạt động ({filteredPositions.filter((p) => p.status !== "active").length})
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Actions */}
        {selectedPositions.size > 0 && (
          <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
              Đã chọn: {selectedPositions.size}
            </span>
            <div className="h-3.5 w-[1px] bg-blue-200 dark:bg-blue-800 mx-1" />
            <Button
              onClick={() => handleBulkEnable(true)}
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
            >
              <CheckCircle className="h-3 w-3 mr-1" />
              Bật
            </Button>
            <Button
              onClick={() => handleBulkEnable(false)}
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <XCircle className="h-3 w-3 mr-1" />
              Tắt
            </Button>
            <Button
              onClick={handleBulkDelete}
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-950/50"
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Xóa
            </Button>
          </div>
        )}
      </div>

      {/* Positions Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/60 dark:bg-slate-900/60">
              <TableHead className="w-10">
                <Checkbox
                  checked={
                    paginatedPositions.length > 0 &&
                    paginatedPositions.every((p) => selectedPositions.has(p.id))
                  }
                  onCheckedChange={handleSelectAll}
                  aria-label="Chọn tất cả vị trí trang này"
                />
              </TableHead>
              <TableHead className="w-[55px] text-center font-medium">STT</TableHead>
              <TableHead>Mã vị trí</TableHead>
              <TableHead>Tên vị trí</TableHead>
              <TableHead>Phòng ban</TableHead>
              <TableHead className="w-28 text-center">Trạng thái</TableHead>
              <TableHead className="w-20 text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-6">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                  <span className="text-xs text-muted-foreground mt-1 inline-block">Đang tải...</span>
                </TableCell>
              </TableRow>
            ) : filteredPositions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-6 text-xs text-muted-foreground"
                >
                  Không có vị trí nào
                </TableCell>
              </TableRow>
            ) : (
              paginatedPositions.map((position, idx) => (
                <TableRow key={position.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                  <TableCell>
                    <Checkbox
                      checked={selectedPositions.has(position.id)}
                      onCheckedChange={() => handleSelectPosition(position.id)}
                      aria-label={`Chọn ${position.position_name}`}
                    />
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs text-muted-foreground">
                    {((currentPage - 1) * itemsPerPage) + idx + 1}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {position.position_code}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {position.position_name}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {position.department_name || "—"}
                  </TableCell>
                  <TableCell className="text-center">{getStatusBadge(position.status)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(position)}
                      className="h-8 w-8 p-0"
                      aria-label="Sửa vị trí"
                    >
                      <Edit className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={filteredPositions.length}
        itemsPerPage={itemsPerPage}
        label="vị trí"
      />

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>
              {editingPosition ? "Chỉnh sửa vị trí" : "Thêm vị trí mới"}
            </DialogTitle>
            <DialogDescription>
              Thông tin vị trí tuyển dụng sẽ được sử dụng trong email templates
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="position_code">Mã vị trí *</Label>
              <Input
                id="position_code"
                value={formData.position_code}
                onChange={(e) =>
                  setFormData({ ...formData, position_code: e.target.value })
                }
                placeholder="VD: MKT001"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div>
              <Label htmlFor="position_name">Tên vị trí *</Label>
              <Input
                id="position_name"
                value={formData.position_name}
                onChange={(e) =>
                  setFormData({ ...formData, position_name: e.target.value })
                }
                placeholder="VD: Content Marketing"
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div>
              <Label htmlFor="department">Phòng ban *</Label>
              <Select
                value={formData.department_id?.toString() || ""}
                onValueChange={(value) => {
                  const parsedId = parseInt(value);
                  if (!isNaN(parsedId)) {
                    setFormData({ ...formData, department_id: parsedId });
                  }
                }}
              >
                <SelectTrigger
                  id="department"
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  <SelectValue placeholder="Chọn phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">Trạng thái</Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger className="min-h-[44px] md:min-h-[40px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Hoạt động</SelectItem>
                  <SelectItem value="paused">Tạm dừng</SelectItem>
                  <SelectItem value="closed">Đóng</SelectItem>
                  <SelectItem value="draft">Nháp</SelectItem>
                </SelectContent>
              </Select>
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
              {editingPosition ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SimplePositionsManagement;
