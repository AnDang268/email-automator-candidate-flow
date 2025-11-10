import React, { useState, useEffect } from "react";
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
  DialogTrigger,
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
  Users,
  Trash2,
  Star,
  Search,
} from "lucide-react";

const SimplePositionsManagement = () => {
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedPositions, setSelectedPositions] = useState<Set<string>>(new Set());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<PositionOption | null>(null);

  // Form data
  const [formData, setFormData] = useState({
    position_code: '',
    position_name: '',
    status: 'active',
  });

  // Load positions
  const fetchPositions = async () => {
    try {
      setLoading(true);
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
    } catch (error) {
      console.error('Error fetching positions:', error);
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
    const matchesSearch = searchTerm === '' ||
      position.position_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      position.position_code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && position.status === 'active') ||
      (statusFilter === 'inactive' && position.status !== 'active');

    return matchesSearch && matchesStatus;
  });

  // Handle form submission
  const handleSave = async () => {
    try {
      if (!formData.position_code.trim() || !formData.position_name.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền đầy đủ mã và tên vị trí",
          variant: "destructive",
        });
        return;
      }

      const cleanedData = {
        position_code: formData.position_code.trim(),
        position_name: formData.position_name.trim(),
        status: formData.status,
      };

      const result = editingPosition
        ? await positionsService.updatePosition(editingPosition.id, cleanedData)
        : await positionsService.createPosition(cleanedData);

      if (result.success) {
        toast({
          title: "Thành công",
          description: editingPosition ? "Cập nhật vị trí thành công" : "Tạo vị trí thành công",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchPositions();
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Error saving position:', error);
      toast({
        title: "Lỗi",
        description: `Không thể lưu vị trí: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      position_code: '',
      position_name: '',
      status: 'active',
    });
    setEditingPosition(null);
  };

  const handleEdit = (position: PositionOption) => {
    setFormData({
      position_code: position.position_code,
      position_name: position.position_name,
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
      setSelectedPositions(new Set(filteredPositions.map(p => p.id)));
    } else {
      setSelectedPositions(new Set());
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
            status: enabled ? 'active' : 'inactive' 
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
          description: `Đã ${enabled ? 'bật' : 'tắt'} ${successCount} vị trí`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi ${enabled ? 'bật' : 'tắt'} ${errorCount} vị trí`,
          variant: "destructive",
        });
      }

      setSelectedPositions(new Set());
      fetchPositions();
    } catch (error) {
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể ${enabled ? 'bật' : 'tắt'} vị trí`,
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    try {
      const result = await positionsService.bulkDeletePositions(Array.from(selectedPositions));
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
        description: `Không thể xóa vị trí: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      active: { variant: "default" as const, icon: CheckCircle, label: "Hoạt động" },
      paused: { variant: "secondary" as const, icon: Star, label: "Tạm dừng" },
      closed: { variant: "destructive" as const, icon: XCircle, label: "Đóng" },
      draft: { variant: "outline" as const, icon: Edit, label: "Nháp" },
    };

    const config = statusMap[status as keyof typeof statusMap] || statusMap.active;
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
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Quản lý vị trí tuyển dụng</h3>
          <p className="text-sm text-muted-foreground">Quản lý các vị trí tuyển dụng cho email templates</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPositions}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
          <Button onClick={handleAdd} className="min-h-[40px]">
            <Plus className="h-4 w-4 mr-2"/>
            Thêm
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm vị trí..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả ({filteredPositions.length})</SelectItem>
            <SelectItem value="active">Hoạt động ({filteredPositions.filter(p => p.status === 'active').length})</SelectItem>
            <SelectItem value="inactive">Không hoạt động ({filteredPositions.filter(p => p.status !== 'active').length})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk Actions */}
      {selectedPositions.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-sm text-blue-700">
            Đã chọn {selectedPositions.size} mục
          </div>
          <div className="flex gap-2 ml-auto">
            <Button
              onClick={() => handleBulkEnable(true)}
              size="sm"
              variant="outline"
              className="min-h-[36px]"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Bật ({selectedPositions.size})
            </Button>
            <Button
              onClick={() => handleBulkEnable(false)}
              size="sm"
              variant="outline"
              className="min-h-[36px]"
            >
              <XCircle className="h-4 w-4 mr-1" />
              Tắt ({selectedPositions.size})
            </Button>
            <Button
              onClick={handleBulkDelete}
              size="sm"
              variant="destructive"
              className="min-h-[36px]"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Xóa ({selectedPositions.size})
            </Button>
          </div>
        </div>
      )}

      {/* Positions Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={filteredPositions.length > 0 && selectedPositions.size === filteredPositions.length}
                  onCheckedChange={handleSelectAll}
                  aria-label="Chọn tất cả vị trí"
                />
              </TableHead>
              <TableHead>Mã vị trí</TableHead>
              <TableHead>Tên vị trí</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto" />
                  <span className="ml-2">Đang tải...</span>
                </TableCell>
              </TableRow>
            ) : filteredPositions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                  Không có vị trí nào
                </TableCell>
              </TableRow>
            ) : (
              filteredPositions.map((position) => (
                <TableRow key={position.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedPositions.has(position.id)}
                      onCheckedChange={() => handleSelectPosition(position.id)}
                      aria-label={`Chọn ${position.position_name}`}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {position.position_code}
                  </TableCell>
                  <TableCell className="font-medium">
                    {position.position_name}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(position.status)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(position)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingPosition ? 'Chỉnh sửa vị trí' : 'Thêm vị trí mới'}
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
                onChange={(e) => setFormData({...formData, position_code: e.target.value})}
                placeholder="VD: MKT001"
              />
            </div>

            <div>
              <Label htmlFor="position_name">Tên vị trí *</Label>
              <Input
                id="position_name"
                value={formData.position_name}
                onChange={(e) => setFormData({...formData, position_name: e.target.value})}
                placeholder="VD: Content Marketing"
              />
            </div>

            <div>
              <Label htmlFor="status">Trạng thái</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({...formData, status: value})}
              >
                <SelectTrigger>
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

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSave}>
              {editingPosition ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SimplePositionsManagement;