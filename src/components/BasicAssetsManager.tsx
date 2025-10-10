/**
 * 📦 Basic Assets Manager - Complete CRUD Management
 * 
 * Full CRUD operations for basic asset management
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
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Package,
  Search,
  RefreshCw,
  Calendar,
  DollarSign,
  User,
  MapPin,
  Settings,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { DatabaseSetupService } from "@/services/databaseSetupService";

interface BasicAsset {
  id: string;
  asset_code: string;
  asset_name: string;
  description?: string;
  category: string;
  department: string;
  location?: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED' | 'LOST' | 'DAMAGED' | 'DISPOSED' | 'TRANSFERRED' | 'RESERVED';
  condition: 'NEW' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'BROKEN';
  purchase_date?: string;
  purchase_price?: number;
  assigned_to?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

type FormData = Omit<BasicAsset, 'id' | 'created_at' | 'updated_at' | 'created_by'>;

const defaultFormData: FormData = {
  asset_code: '',
  asset_name: '',
  category: 'OTHER',
  department: 'IT',
  status: 'ACTIVE',
  condition: 'GOOD',
  purchase_date: '',
  purchase_price: 0,
  assigned_to: '',
  notes: '',
};

const categoryOptions = [
  { value: 'HARDWARE', label: 'Hardware', icon: '💻' },
  { value: 'SOFTWARE', label: 'Software', icon: '📱' },
  { value: 'FURNITURE', label: 'Furniture', icon: '🪑' },
  { value: 'OFFICE_EQUIPMENT', label: 'Office Equipment', icon: '🖨️' },
  { value: 'VEHICLE', label: 'Vehicle', icon: '🚗' },
  { value: 'MACHINERY', label: 'Machinery', icon: '⚙️' },
  { value: 'OTHER', label: 'Other', icon: '📦' },
];

const statusOptions = [
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-800', icon: '✅' },
  { value: 'MAINTENANCE', label: 'Maintenance', color: 'bg-yellow-100 text-yellow-800', icon: '⚠️' },
  { value: 'RETIRED', label: 'Retired', color: 'bg-red-100 text-red-800', icon: '📴' },
];

const conditionOptions = [
  { value: 'NEW', label: 'New', color: 'bg-green-100 text-green-800', icon: '✨' },
  { value: 'GOOD', label: 'Good', color: 'bg-blue-100 text-blue-800', icon: '👍' },
  { value: 'FAIR', label: 'Fair', color: 'bg-yellow-100 text-yellow-800', icon: '⚡' },
  { value: 'POOR', label: 'Poor', color: 'bg-red-100 text-red-800', icon: '💀' },
];

const departmentOptions = [
  'IT', 'HR', 'SALES', 'MARKETING', 'OPERATIONS', 'FINANCE', 'LEGAL', 'ADMIN'
];

export const BasicAssetsManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State
  const [assets, setAssets] = useState<BasicAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<BasicAsset | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Load assets
  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('basic_assets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        // Check if it's a "relation does not exist" error
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          console.warn('basic_assets table does not exist yet. Please run database migrations.');
          toast({
            title: "Database chưa được setup",
            description: (
              <div className="space-y-2">
                <p>Bảng basic_assets chưa được tạo. Vui lòng setup database.</p>
                <button 
                  onClick={async () => {
                    try {
                      // Gracefully handle database setup with fallback
                      const result = await DatabaseSetupService.setupRequiredTables();
                      if (result.success) {
                        toast({
                          title: "Database setup thành công",
                          description: "Đã tạo bảng assets. Đang tải lại dữ liệu...",
                        });
                        setTimeout(() => loadAssets(), 1000);
                      } else {
                        toast({
                          title: "Setup thất bại", 
                          description: result.errors.join(', '),
                          variant: "destructive"
                        });
                      }
                    } catch (error) {
                      console.error('Database setup failed:', error);
                      toast({
                        title: "Database Setup Error",
                        description: error.message || "Không thể setup database. Vui lòng liên hệ admin.",
                        variant: "destructive"
                      });
                    }
                  }}
                  className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                >
                  Setup Database
                </button>
              </div>
            ),
            variant: "destructive"
          });
          setAssets([]); // Set empty array instead of erroring
          return;
        }
        throw error;
      }
      setAssets(data || []);
    } catch (error) {
      console.error('Error loading assets:', error);
      toast({
        title: "Lỗi tải dữ liệu", 
        description: `Không thể tải danh sách tài sản: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      
      const assetData = {
        ...formData,
        purchase_price: formData.purchase_price ? Number(formData.purchase_price) : null,
        purchase_date: formData.purchase_date || null,
        updated_at: new Date().toISOString(),
      };

      if (editingAsset) {
        // Update existing asset
        const { error } = await supabase
          .from('basic_assets')
          .update(assetData)
          .eq('id', editingAsset.id);

        if (error) throw error;

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin tài sản đã được cập nhật",
        });
      } else {
        // Create new asset
        const { error } = await supabase
          .from('basic_assets')
          .insert([{
            ...assetData,
            created_by: user.id,
            created_at: new Date().toISOString(),
          }]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Tài sản mới đã được tạo",
        });
      }

      await loadAssets();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving asset:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: error.message || "Không thể lưu thông tin tài sản",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (assetId: string) => {
    try {
      const { error } = await supabase
        .from('basic_assets')
        .delete()
        .eq('id', assetId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Tài sản đã được xóa",
      });

      await loadAssets();
    } catch (error) {
      console.error('Error deleting asset:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa tài sản",
        variant: "destructive"
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (asset?: BasicAsset) => {
    if (asset) {
      setEditingAsset(asset);
      setFormData({
        asset_code: asset.asset_code,
        asset_name: asset.asset_name,
        category: asset.category,
        department: asset.department,
        status: asset.status,
        condition: asset.condition,
        purchase_date: asset.purchase_date || '',
        purchase_price: asset.purchase_price || 0,
        assigned_to: asset.assigned_to || '',
        notes: asset.notes || '',
      });
    } else {
      setEditingAsset(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingAsset(null);
    setFormData(defaultFormData);
  };

  // Filter assets
  const filteredAssets = assets.filter(asset => {
    const matchesSearch = 
      asset.asset_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.asset_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.department.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || asset.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || asset.category === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return statusOptions.find(opt => opt.value === status) || statusOptions[0];
  };

  const getConditionInfo = (condition: string) => {
    return conditionOptions.find(opt => opt.value === condition) || conditionOptions[1];
  };

  const getCategoryInfo = (category: string) => {
    return categoryOptions.find(opt => opt.value === category) || categoryOptions[categoryOptions.length - 1];
  };

  // Statistics
  const stats = {
    total: assets.length,
    active: assets.filter(a => a.status === 'ACTIVE').length,
    maintenance: assets.filter(a => a.status === 'MAINTENANCE').length,
    retired: assets.filter(a => a.status === 'RETIRED').length,
    totalValue: assets.reduce((sum, a) => sum + (a.purchase_price || 0), 0),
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
      {/* Header with Action Buttons */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">📦 Quản Lý Tài Sản</h2>
          <p className="text-muted-foreground">
            Quản lý tài sản cơ bản với theo dõi tình trạng và bảo trì
          </p>
        </div>
        <HeaderActionButtonGroup>
          <HeaderActionButton
            icon={RefreshCw}
            onClick={() => loadAssets()}
          >
            Làm mới
          </HeaderActionButton>
          <HeaderActionButton
            icon={Plus}
            onClick={() => handleOpenDialog()}
          >
            Thêm Tài Sản
          </HeaderActionButton>
        </HeaderActionButtonGroup>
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
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <div className="text-sm text-muted-foreground">Hoạt động</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.maintenance}</div>
              <div className="text-sm text-muted-foreground">Bảo trì</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.retired}</div>
              <div className="text-sm text-muted-foreground">Ngừng dùng</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {(stats.totalValue / 1000000).toFixed(1)}M
              </div>
              <div className="text-sm text-muted-foreground">Giá trị (VND)</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm tài sản..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-2 gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background"
              >
                <option value="all">Tất cả trạng thái</option>
                {statusOptions.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.icon} {status.label}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background"
              >
                <option value="all">Tất cả danh mục</option>
                {categoryOptions.map(cat => (
                  <option key={cat.value} value={cat.value}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assets Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Tài Sản</CardTitle>
          <CardDescription>
            {filteredAssets.length} tài sản được tìm thấy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã tài sản</TableHead>
                  <TableHead>Tên tài sản</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Bộ phận</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Tình trạng</TableHead>
                  <TableHead>Giá mua</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssets.map((asset) => {
                  const statusInfo = getStatusInfo(asset.status);
                  const conditionInfo = getConditionInfo(asset.condition);
                  const categoryInfo = getCategoryInfo(asset.category);
                  
                  return (
                    <TableRow key={asset.id}>
                      <TableCell>
                        <div className="font-mono text-sm">{asset.asset_code}</div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{asset.asset_name}</div>
                          {asset.assigned_to && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {asset.assigned_to}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <span>{categoryInfo.icon}</span>
                          {categoryInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{asset.department}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          {statusInfo.icon} {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={conditionInfo.color}>
                          {conditionInfo.icon} {conditionInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {asset.purchase_price ? 
                            `${(asset.purchase_price / 1000000).toFixed(1)}M` : 
                            '-'
                          }
                          {asset.purchase_date && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(asset.purchase_date).toLocaleDateString('vi-VN')}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDialog(asset)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bạn có chắc chắn muốn xóa tài sản "{asset.asset_name}"?
                                  Hành động này không thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(asset.id)}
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
            
            {filteredAssets.length === 0 && (
              <div className="text-center py-8">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Không tìm thấy tài sản nào</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAsset ? 'Sửa Tài Sản' : 'Thêm Tài Sản'}
            </DialogTitle>
            <DialogDescription>
              {editingAsset 
                ? 'Cập nhật thông tin tài sản' 
                : 'Tạo tài sản mới trong hệ thống'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="details">Chi tiết</TabsTrigger>
                <TabsTrigger value="notes">Ghi chú</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="asset_code">Mã tài sản *</Label>
                    <Input
                      id="asset_code"
                      value={formData.asset_code}
                      onChange={(e) => setFormData(prev => ({ ...prev, asset_code: e.target.value }))}
                      placeholder="VD: IT001, HR002"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="asset_name">Tên tài sản *</Label>
                    <Input
                      id="asset_name"
                      value={formData.asset_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, asset_name: e.target.value }))}
                      placeholder="VD: MacBook Pro 16 inch"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Danh mục *</Label>
                    <select
                      id="category"
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {categoryOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="department">Bộ phận *</Label>
                    <select
                      id="department"
                      value={formData.department}
                      onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {departmentOptions.map(dept => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="status">Trạng thái</Label>
                    <select
                      id="status"
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        status: e.target.value as FormData['status']
                      }))}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {statusOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="condition">Tình trạng</Label>
                    <select
                      id="condition"
                      value={formData.condition}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        condition: e.target.value as FormData['condition']
                      }))}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {conditionOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="purchase_date">Ngày mua</Label>
                    <Input
                      id="purchase_date"
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, purchase_date: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="purchase_price">Giá mua (VND)</Label>
                    <Input
                      id="purchase_price"
                      type="number"
                      min="0"
                      value={formData.purchase_price}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        purchase_price: parseInt(e.target.value) || 0 
                      }))}
                      placeholder="0"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="assigned_to">Người được giao</Label>
                    <Input
                      id="assigned_to"
                      value={formData.assigned_to}
                      onChange={(e) => setFormData(prev => ({ ...prev, assigned_to: e.target.value }))}
                      placeholder="Tên người sử dụng tài sản"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-4">
                <div>
                  <Label htmlFor="notes">Ghi chú</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={8}
                    placeholder="Ghi chú về tài sản, lịch sử sửa chữa, thông tin bảo hành..."
                  />
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingAsset ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};