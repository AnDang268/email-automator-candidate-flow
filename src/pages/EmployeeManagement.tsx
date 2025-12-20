/**
 * 👥 Employee Management - Complete CRUD with Pagination & Bulk Operations
 * 
 * Quản lý nhân viên với đầy đủ chức năng CRUD, phân trang và xóa hàng loạt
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
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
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
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Building,
  CheckCircle,
  XCircle,
  Users,
  FileText,
  Download,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ConvertToEmployeeDialog } from "@/components/ConvertToEmployeeDialog";
import { positionsService, PositionOption } from "@/services/positionsService";
import { ImportExportService } from "@/services/importExportService";

interface Employee {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  department?: string;
  position?: string;
  employee_code?: string;
  office_location?: string;
  team?: string;
  hire_date?: string;
  employment_status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  candidate_id?: string;
  created_at: string;
  updated_at: string;
}

const defaultFormData: Partial<Employee> = {
  full_name: '',
  email: '',
  phone: '',
  department: '',
  position: '',
  employee_code: '',
  office_location: '',
  team: '',
  employment_status: 'ACTIVE',
};

export default function EmployeeManagement() {
  const { toast } = useToast();

  // State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState<Partial<Employee>>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Bulk operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Candidate selector
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);

  // Load departments
  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  // Load positions
  const loadPositions = async () => {
    try {
      const result = await positionsService.getActivePositions();
      if (result.success && result.data) {
        setPositions(result.data);
      }
    } catch (error) {
      console.error('Error loading positions:', error);
    }
  };

  // Load employees
  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      // Apply filters
      if (statusFilter !== 'all') {
        query = query.eq('employment_status', statusFilter);
      }

      if (departmentFilter !== 'all') {
        query = query.eq('department', departmentFilter);
      }

      if (searchTerm.trim()) {
        query = query.or(
          `full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,employee_code.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`
        );
      }

      // Pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      setEmployees(data || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error('Error loading employees:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, statusFilter, departmentFilter, searchTerm, toast]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    loadDepartments();
    loadPositions();
  }, []);

  // Handle create/update
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Validation
      if (!formData.full_name?.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập họ tên",
          variant: "destructive",
        });
        return;
      }

      if (!formData.email?.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập email",
          variant: "destructive",
        });
        return;
      }

      const payload = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        phone: formData.phone?.trim() || null,
        department: formData.department?.trim() || null,
        position: formData.position?.trim() || null,
        employee_code: formData.employee_code?.trim() || null,
        office_location: formData.office_location?.trim() || null,
        team: formData.team?.trim() || null,
        hire_date: formData.hire_date || null,
        employment_status: formData.employment_status || 'ACTIVE',
      };

      if (editingEmployee) {
        // Update
        const { error } = await supabase
          .from('profiles')
          .update(payload)
          .eq('id', editingEmployee.id);

        if (error) throw error;

        toast({
          title: "Thành công",
          description: "Đã cập nhật thông tin nhân viên",
        });
      } else {
        // Create - need to handle auth properly
        toast({
          title: "Thông báo",
          description: "Sử dụng nút 'Chọn từ ứng viên' hoặc Import CSV để tạo nhân viên mới",
        });
        return;
      }

      setIsDialogOpen(false);
      setEditingEmployee(null);
      setFormData(defaultFormData);
      loadEmployees();
    } catch (error: any) {
      console.error('Error saving employee:', error);
      toast({
        title: "Lỗi",
        description: error.message || "Không thể lưu thông tin nhân viên",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle edit
  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData(employee);
    setIsDialogOpen(true);
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa nhân viên",
      });

      loadEmployees();
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể xóa nhân viên",
        variant: "destructive",
      });
    }
  };

  // Bulk selection
  const handleSelectAll = () => {
    if (selectedIds.size === filteredEmployees.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredEmployees.map(e => e.id)));
    }
  };

  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  // Bulk status update
  const handleBulkStatusUpdate = async (status: 'ACTIVE' | 'INACTIVE') => {
    setBulkActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from('profiles')
        .update({ employment_status: status })
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã cập nhật trạng thái ${ids.length} nhân viên`,
      });

      setSelectedIds(new Set());
      loadEmployees();
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể cập nhật trạng thái",
        variant: "destructive",
      });
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    setBulkActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from('profiles')
        .delete()
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã xóa ${ids.length} nhân viên`,
      });

      setSelectedIds(new Set());
      setShowDeleteConfirm(false);
      loadEmployees();
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể xóa nhân viên",
        variant: "destructive",
      });
    } finally {
      setBulkActionLoading(false);
    }
  };

  const filteredEmployees = employees;
  const totalPages = Math.ceil(totalCount / pageSize);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { label: string; className: string }> = {
      'ACTIVE': { label: 'Đang làm việc', className: 'bg-green-100 text-green-800' },
      'INACTIVE': { label: 'Nghỉ việc', className: 'bg-gray-100 text-gray-800' },
      'ON_LEAVE': { label: 'Nghỉ phép', className: 'bg-yellow-100 text-yellow-800' },
      'TERMINATED': { label: 'Đã sa thải', className: 'bg-red-100 text-red-800' },
    };
    const variant = variants[status] || variants['ACTIVE'];
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">Quản lý nhân viên</CardTitle>
              <CardDescription>
                Danh sách và quản lý thông tin nhân viên
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => loadEmployees()}
                variant="outline"
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>

              <Button
                onClick={() => {
                  ImportExportService.exportEmployees(employees, "danh_sach_nhan_vien");
                  toast({
                    title: "Thành công",
                    description: "Đang tải xuống danh sách nhân viên...",
                  });
                }}
                variant="outline"
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export Excel
              </Button>

              <Button
                onClick={() => setConvertDialogOpen(true)}
                variant="outline"
                className="gap-2"
              >
                <Users className="h-4 w-4" />
                Tạo từ ứng viên
              </Button>

              <Button
                onClick={() => {
                  setEditingEmployee(null);
                  setFormData(defaultFormData);
                  setIsDialogOpen(true);
                }}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Thêm nhân viên
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="ACTIVE">Đang làm việc</SelectItem>
                <SelectItem value="INACTIVE">Nghỉ việc</SelectItem>
                <SelectItem value="ON_LEAVE">Nghỉ phép</SelectItem>
                <SelectItem value="TERMINATED">Đã sa thải</SelectItem>
              </SelectContent>
            </Select>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Bộ phận" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả bộ phận</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.name}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-sm text-gray-600 flex items-center">
              Tổng: {totalCount} nhân viên
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <span className="text-sm font-medium">
                Đã chọn {selectedIds.size} nhân viên
              </span>
              <div className="flex-1" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkStatusUpdate('ACTIVE')}
                disabled={bulkActionLoading}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Kích hoạt
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkStatusUpdate('INACTIVE')}
                disabled={bulkActionLoading}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Vô hiệu hóa
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={bulkActionLoading}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Xóa
              </Button>
            </div>
          )}

          {/* Table */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredEmployees.length && filteredEmployees.length > 0}
                      onChange={handleSelectAll}
                      className="rounded"
                    />
                  </TableHead>
                  <TableHead>Mã NV</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Bộ phận</TableHead>
                  <TableHead>Chức vụ</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                      <p>Đang tải...</p>
                    </TableCell>
                  </TableRow>
                ) : filteredEmployees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p className="text-gray-500">Không tìm thấy nhân viên nào</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEmployees.map((employee) => (
                    <TableRow key={employee.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(employee.id)}
                          onChange={() => handleSelectToggle(employee.id)}
                          className="rounded"
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {employee.employee_code || '-'}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{employee.full_name}</div>
                          {employee.phone && (
                            <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                              <Phone className="h-3 w-3" />
                              {employee.phone}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Mail className="h-3 w-3" />
                          {employee.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        {employee.department ? (
                          <div className="flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            {employee.department}
                          </div>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{employee.position || '-'}</TableCell>
                      <TableCell>{getStatusBadge(employee.employment_status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          {employee.candidate_id && (
                            <Badge variant="outline" className="text-xs">
                              <FileText className="h-3 w-3 mr-1" />
                              Từ ứng viên
                            </Badge>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(employee)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(employee.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Hiển thị {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, totalCount)} trong tổng {totalCount}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      className={page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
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
                  })}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      className={page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingEmployee ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
            </DialogTitle>
            <DialogDescription>
              Cập nhật thông tin nhân viên
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="full_name">Họ tên *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="employee_code">Mã nhân viên</Label>
                <Input
                  id="employee_code"
                  value={formData.employee_code || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, employee_code: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="phone">Điện thoại</Label>
                <Input
                  id="phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="department">Bộ phận</Label>
                <Select value={formData.department || ''} onValueChange={(value) => setFormData(prev => ({ ...prev, department: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn bộ phận" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.name}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="position">Chức vụ</Label>
                <Select value={formData.position || ''} onValueChange={(value) => setFormData(prev => ({ ...prev, position: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn chức vụ" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((pos) => (
                      <SelectItem key={pos.id} value={pos.position_name}>
                        {pos.position_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="team">Team</Label>
                <Input
                  id="team"
                  value={formData.team || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, team: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="employment_status">Trạng thái</Label>
                <Select value={formData.employment_status || 'ACTIVE'} onValueChange={(value: any) => setFormData(prev => ({ ...prev, employment_status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Đang làm việc</SelectItem>
                    <SelectItem value="INACTIVE">Nghỉ việc</SelectItem>
                    <SelectItem value="ON_LEAVE">Nghỉ phép</SelectItem>
                    <SelectItem value="TERMINATED">Đã sa thải</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingEmployee ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Convert from Candidate Dialog */}
      <ConvertToEmployeeDialog
        candidate={null}
        open={convertDialogOpen}
        onOpenChange={setConvertDialogOpen}
        onSuccess={() => {
          setConvertDialogOpen(false);
          loadEmployees();
        }}
      />

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa {selectedIds.size} nhân viên đã chọn?
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
