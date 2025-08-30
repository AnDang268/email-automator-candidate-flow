import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Search, Plus, Filter, Download, Upload, Settings,
  Laptop, Printer, Car, Wrench, Shield, AlertTriangle,
  TrendingUp, Calendar, DollarSign, Users, BarChart3
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { AssetImportWizard } from '@/components/AssetImportWizard';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// Types
interface Asset {
  id: string;
  asset_code: string;
  asset_name: string;
  category: string;
  department: string;
  status: string;
  condition: string;
  purchase_date?: string;
  purchase_price?: number;
  warranty_end_date?: string;
  assigned_to?: string;
  total_repairs?: number;
  total_maintenance_cost?: number;
  last_maintenance_date?: string;
}

interface AssetStats {
  total_assets: number;
  active_assets: number;
  under_maintenance: number;
  warranty_expiring_soon: number;
  total_value: number;
  maintenance_cost_ytd: number;
}

export default function AssetManagement() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [assets, setAssets] = useState<Asset[]>([]);
  const [stats, setStats] = useState<AssetStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [showImportWizard, setShowImportWizard] = useState(false);
  
  // Load assets data
  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      
      // For now, we'll use mock data since tables don't exist yet
      // In production, this would query the actual database
      const mockAssets: Asset[] = [
        {
          id: '1',
          asset_code: 'IT001',
          asset_name: 'MacBook Pro 16"',
          category: 'HARDWARE',
          department: 'IT',
          status: 'ACTIVE',
          condition: 'GOOD',
          purchase_date: '2024-01-15',
          purchase_price: 50000000,
          warranty_end_date: '2027-01-15',
          assigned_to: 'Nguyễn Văn A',
          total_repairs: 2,
          total_maintenance_cost: 2000000,
          last_maintenance_date: '2024-08-10'
        },
        {
          id: '2',
          asset_code: 'OP001',
          asset_name: 'Máy photocopy Canon',
          category: 'OFFICE_EQUIPMENT',
          department: 'ADMIN',
          status: 'ACTIVE',
          condition: 'FAIR',
          purchase_date: '2024-03-10',
          purchase_price: 15000000,
          warranty_end_date: '2026-03-10',
          total_repairs: 5,
          total_maintenance_cost: 3500000,
          last_maintenance_date: '2024-12-01'
        },
        {
          id: '3',
          asset_code: 'HR001',
          asset_name: 'Bàn làm việc Standing Desk',
          category: 'FURNITURE',
          department: 'HR',
          status: 'ACTIVE',
          condition: 'EXCELLENT',
          purchase_date: '2024-02-20',
          purchase_price: 8000000,
          assigned_to: 'Trần Thị B',
          total_repairs: 0,
          total_maintenance_cost: 0
        }
      ];
      
      setAssets(mockAssets);
      
      // Calculate stats
      const mockStats: AssetStats = {
        total_assets: mockAssets.length,
        active_assets: mockAssets.filter(a => a.status === 'ACTIVE').length,
        under_maintenance: mockAssets.filter(a => a.status === 'MAINTENANCE').length,
        warranty_expiring_soon: mockAssets.filter(a => {
          if (!a.warranty_end_date) return false;
          const expiryDate = new Date(a.warranty_end_date);
          const thirtyDaysFromNow = new Date();
          thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
          return expiryDate <= thirtyDaysFromNow;
        }).length,
        total_value: mockAssets.reduce((sum, a) => sum + (a.purchase_price || 0), 0),
        maintenance_cost_ytd: mockAssets.reduce((sum, a) => sum + (a.total_maintenance_cost || 0), 0)
      };
      
      setStats(mockStats);
      
    } catch (error) {
      console.error('Error loading assets:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách tài sản",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load data on mount
  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  // Filter assets based on search and filters
  const filteredAssets = assets.filter(asset => {
    const matchesSearch = asset.asset_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         asset.asset_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || asset.category === selectedCategory;
    const matchesDepartment = selectedDepartment === 'all' || asset.department === selectedDepartment;
    
    return matchesSearch && matchesCategory && matchesDepartment;
  });

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'HARDWARE': return <Laptop className="h-4 w-4" />;
      case 'OFFICE_EQUIPMENT': return <Printer className="h-4 w-4" />;
      case 'VEHICLE': return <Car className="h-4 w-4" />;
      case 'FURNITURE': return <Settings className="h-4 w-4" />;
      default: return <Settings className="h-4 w-4" />;
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'MAINTENANCE': return 'bg-yellow-100 text-yellow-800';
      case 'RETIRED': return 'bg-gray-100 text-gray-800';
      case 'DAMAGED': return 'bg-red-100 text-red-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">🏭 Quản Lý Tài Sản & Thiết Bị</h1>
          <p className="text-muted-foreground">
            Theo dõi thiết bị, bảo hành và lịch sử sửa chữa
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowImportWizard(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import Dữ Liệu
          </Button>
          <Button variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Thêm Tài Sản
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Tổng tài sản</p>
                  <p className="text-2xl font-bold">{stats.total_assets}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Đang hoạt động</p>
                  <p className="text-2xl font-bold text-green-600">{stats.active_assets}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Đang bảo trì</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.under_maintenance}</p>
                </div>
                <Wrench className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">BH sắp hết</p>
                  <p className="text-2xl font-bold text-red-600">{stats.warranty_expiring_soon}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Tổng giá trị</p>
                  <p className="text-lg font-bold">{formatCurrency(stats.total_value)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Chi phí bảo trì</p>
                  <p className="text-lg font-bold">{formatCurrency(stats.maintenance_cost_ytd)}</p>
                </div>
                <Wrench className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm tài sản..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <select 
                className="px-3 py-2 border rounded-md text-sm"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">Tất cả loại</option>
                <option value="HARDWARE">Hardware</option>
                <option value="OFFICE_EQUIPMENT">Thiết bị VP</option>
                <option value="FURNITURE">Nội thất</option>
                <option value="VEHICLE">Phương tiện</option>
              </select>
              
              <select 
                className="px-3 py-2 border rounded-md text-sm"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
              >
                <option value="all">Tất cả phòng ban</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="SALES">Sales</option>
                <option value="ADMIN">Admin</option>
                <option value="OPERATIONS">Operations</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assets Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>📋 Danh Sách Tài Sản</CardTitle>
              <CardDescription>
                {filteredAssets.length} tài sản được tìm thấy
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-1" />
                Lọc nâng cao
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Đang tải dữ liệu...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Mã TS</th>
                    <th className="text-left p-2">Tên thiết bị</th>
                    <th className="text-left p-2">Loại</th>
                    <th className="text-left p-2">Bộ phận</th>
                    <th className="text-left p-2">Người dùng</th>
                    <th className="text-left p-2">Trạng thái</th>
                    <th className="text-left p-2">Bảo hành</th>
                    <th className="text-left p-2">Sửa chữa</th>
                    <th className="text-left p-2">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} className="border-b hover:bg-muted/50">
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(asset.category)}
                          <span className="font-mono text-sm">{asset.asset_code}</span>
                        </div>
                      </td>
                      <td className="p-2">
                        <div>
                          <div className="font-medium">{asset.asset_name}</div>
                          {asset.purchase_price && (
                            <div className="text-xs text-muted-foreground">
                              {formatCurrency(asset.purchase_price)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge variant="outline" className="text-xs">
                          {asset.category}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <Badge variant="secondary" className="text-xs">
                          {asset.department}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span className="text-sm">{asset.assigned_to || '-'}</span>
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge className={`text-xs ${getStatusColor(asset.status)}`}>
                          {asset.status}
                        </Badge>
                      </td>
                      <td className="p-2">
                        {asset.warranty_end_date ? (
                          <div className="text-sm">
                            <div className="flex items-center gap-1">
                              <Shield className="h-3 w-3" />
                              {new Date(asset.warranty_end_date).toLocaleDateString('vi-VN')}
                            </div>
                            {new Date(asset.warranty_end_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                              <Badge variant="destructive" className="text-xs mt-1">
                                Sắp hết hạn
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </td>
                      <td className="p-2">
                        <div className="text-sm">
                          <div className="flex items-center gap-1">
                            <Wrench className="h-3 w-3" />
                            <span>{asset.total_repairs || 0} lần</span>
                          </div>
                          {asset.total_maintenance_cost && asset.total_maintenance_cost > 0 && (
                            <div className="text-xs text-muted-foreground">
                              {formatCurrency(asset.total_maintenance_cost)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            Chi tiết
                          </Button>
                          <Button variant="ghost" size="sm">
                            Sửa chữa
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredAssets.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Không tìm thấy tài sản nào</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import Wizard Dialog */}
      <Dialog open={showImportWizard} onOpenChange={setShowImportWizard}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import Tài Sản & Thiết Bị</DialogTitle>
          </DialogHeader>
          <AssetImportWizard 
            onImportComplete={(result) => {
              console.log('Import completed:', result);
              setShowImportWizard(false);
              loadAssets(); // Reload data
            }}
            onClose={() => setShowImportWizard(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}