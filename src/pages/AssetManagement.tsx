/**
 * 🏢 Asset Management Page
 * 
 * Main page for asset and equipment management
 */

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Database, Upload, Plus, Search, Filter, Download, 
  Eye, Edit, Trash2, RefreshCw, Settings, BarChart3,
  Package, Wrench, Calendar, DollarSign
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AssetImportWizard } from '@/components/AssetImportWizard';
import { supabase } from '@/integrations/supabase/client';

interface Asset {
  id: string;
  asset_code: string;
  asset_name: string;
  category: string;
  department: string;
  status: string;
  condition: string;
  assigned_to?: string;
  purchase_date?: string;
  purchase_price?: number;
  warranty_end_date?: string;
  created_at: string;
}

const AssetManagement = () => {
  const { toast } = useToast();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showImportWizard, setShowImportWizard] = useState(false);

  // Fetch assets from database
  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('assets')
        .select(`
          id,
          asset_code,
          asset_name,
          category,
          department,
          status,
          condition,
          assigned_to,
          purchase_date,
          purchase_price,
          warranty_end_date,
          created_at
        `)
        .order('created_at', { ascending: false });

      // Apply filters
      if (categoryFilter !== 'all') {
        query = query.eq('category', categoryFilter);
      }
      if (departmentFilter !== 'all') {
        query = query.eq('department', departmentFilter);
      }
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      if (searchTerm) {
        query = query.or(`asset_name.ilike.%${searchTerm}%,asset_code.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query;

      if (error) {
        // Handle case where assets table doesn't exist yet
        if (error.message.includes('relation "public.assets" does not exist')) {
          console.log('📝 Assets table does not exist yet');
          setAssets([]);
          toast({
            title: "Database chưa sẵn sàng",
            description: "Vui lòng chạy migration để tạo bảng assets",
            variant: "destructive"
          });
          return;
        }
        throw error;
      }

      setAssets(data || []);
      
    } catch (error) {
      console.error('Error fetching assets:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách tài sản",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter, departmentFilter, statusFilter, toast]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  // Handle import completion
  const handleImportComplete = (result: any) => {
    toast({
      title: "Import hoàn thành!",
      description: `Đã import ${result.imported_count} tài sản thành công`
    });
    setShowImportWizard(false);
    fetchAssets(); // Refresh data
  };

  // Statistics
  const stats = {
    total: assets.length,
    active: assets.filter(a => a.status === 'ACTIVE').length,
    maintenance: assets.filter(a => a.status === 'MAINTENANCE').length,
    retired: assets.filter(a => a.status === 'RETIRED').length
  };

  if (showImportWizard) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Import Tài Sản</h1>
            <p className="text-gray-600">Import dữ liệu tài sản từ Excel, CSV hoặc Google Sheets</p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setShowImportWizard(false)}
          >
            Quay lại Dashboard
          </Button>
        </div>
        
        <AssetImportWizard 
          onImportComplete={handleImportComplete}
          onClose={() => setShowImportWizard(false)}
        />
      </div>
    );
  }

  // Show migration notice if no assets and loading is complete
  const showMigrationNotice = !loading && assets.length === 0;

  return (
    <div className="space-y-6">
      {/* Migration Notice */}
      {showMigrationNotice && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <Database className="h-5 w-5" />
              Database Migration Required
            </CardTitle>
            <CardDescription className="text-yellow-700">
              Asset Management System cần migration database để hoạt động
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm text-yellow-800">
              <p><strong>Cách chạy migration:</strong></p>
              <ol className="list-decimal list-inside space-y-1 mt-2">
                <li>Mở <strong>Supabase Dashboard</strong> → SQL Editor</li>
                <li>Copy nội dung file: <code className="bg-yellow-100 px-1 rounded">supabase/migrations/20250202010000_create_asset_management_system.sql</code></li>
                <li>Paste và execute SQL trong dashboard</li>
                <li>Refresh trang này sau khi migration hoàn thành</li>
              </ol>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.open('https://gfsokdunlgahmjdarwaf.supabase.co/project/gfsokdunlgahmjdarwaf/sql', '_blank')}
              >
                <Database className="h-4 w-4 mr-1" />
                Mở Supabase SQL Editor
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={fetchAssets}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Kiểm tra lại
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Database className="h-8 w-8 text-indigo-600" />
            <h1 className="text-3xl font-bold text-gray-900">Asset Management</h1>
            <Badge variant="secondary" className="bg-indigo-100 text-indigo-800">
              Quản lý tài sản
            </Badge>
          </div>
          <p className="text-gray-600">
            Quản lý tài sản, thiết bị và theo dõi bảo trì
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button 
            variant="outline"
            onClick={() => setShowImportWizard(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import Assets
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Thêm tài sản
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tổng tài sản</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Package className="h-8 w-8 text-indigo-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Đang sử dụng</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Settings className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Bảo trì</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.maintenance}</p>
              </div>
              <Wrench className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Ngừng sử dụng</p>
                <p className="text-2xl font-bold text-red-600">{stats.retired}</p>
              </div>
              <Package className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Bộ lọc & Tìm kiếm
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <Input
                placeholder="Tìm kiếm tên tài sản hoặc mã..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Loại tài sản" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại</SelectItem>
                <SelectItem value="HARDWARE">Hardware</SelectItem>
                <SelectItem value="SOFTWARE">Software</SelectItem>
                <SelectItem value="FURNITURE">Nội thất</SelectItem>
                <SelectItem value="OFFICE_EQUIPMENT">Thiết bị văn phòng</SelectItem>
                <SelectItem value="VEHICLE">Xe cộ</SelectItem>
                <SelectItem value="OTHER">Khác</SelectItem>
              </SelectContent>
            </Select>

            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Bộ phận" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả bộ phận</SelectItem>
                <SelectItem value="IT">IT</SelectItem>
                <SelectItem value="HR">HR</SelectItem>
                <SelectItem value="SALES">Sales</SelectItem>
                <SelectItem value="MARKETING">Marketing</SelectItem>
                <SelectItem value="OPERATIONS">Operations</SelectItem>
                <SelectItem value="FINANCE">Finance</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="ACTIVE">Đang sử dụng</SelectItem>
                <SelectItem value="MAINTENANCE">Bảo trì</SelectItem>
                <SelectItem value="RETIRED">Ngừng sử dụng</SelectItem>
                <SelectItem value="LOST">Mất</SelectItem>
                <SelectItem value="DAMAGED">Hỏng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Assets Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Danh sách tài sản ({assets.length})
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={fetchAssets}>
                <RefreshCw className="h-4 w-4 mr-1" />
                Làm mới
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              Đang tải dữ liệu...
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Chưa có tài sản nào</h3>
              <p className="text-gray-500 mb-4">Bắt đầu bằng cách thêm tài sản mới hoặc import từ file</p>
              <div className="flex items-center justify-center gap-3">
                <Button onClick={() => setShowImportWizard(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Import Assets
                </Button>
                <Button variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm thủ công
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã tài sản</TableHead>
                    <TableHead>Tên tài sản</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead>Bộ phận</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Tình trạng</TableHead>
                    <TableHead>Giá mua</TableHead>
                    <TableHead>Bảo hành</TableHead>
                    <TableHead>Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-medium">{asset.asset_code}</TableCell>
                      <TableCell>{asset.asset_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{asset.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{asset.department}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            asset.status === 'ACTIVE' ? 'default' : 
                            asset.status === 'MAINTENANCE' ? 'destructive' : 
                            'secondary'
                          }
                        >
                          {asset.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            asset.condition === 'NEW' || asset.condition === 'EXCELLENT' ? 'default' :
                            asset.condition === 'GOOD' ? 'secondary' :
                            'destructive'
                          }
                        >
                          {asset.condition}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {asset.purchase_price ? 
                          new Intl.NumberFormat('vi-VN', { 
                            style: 'currency', 
                            currency: 'VND' 
                          }).format(asset.purchase_price) : 
                          '-'
                        }
                      </TableCell>
                      <TableCell>
                        {asset.warranty_end_date ? (
                          <span className={
                            new Date(asset.warranty_end_date) > new Date() ? 
                            'text-green-600' : 'text-red-600'
                          }>
                            {new Date(asset.warranty_end_date).toLocaleDateString('vi-VN')}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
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
        </CardContent>
      </Card>
    </div>
  );
};

export default AssetManagement;