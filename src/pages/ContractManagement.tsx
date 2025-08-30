import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Search, Plus, Filter, Download, Upload, FileText, Calendar,
  DollarSign, Clock, AlertTriangle, CheckCircle, XCircle,
  TrendingUp, Users, Building, Wrench, Shield, Package
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

// Types
interface Contract {
  id: string;
  contract_number: string;
  contract_title: string;
  contract_type: string;
  counterparty_name: string;
  contract_value: number;
  start_date: string;
  end_date: string;
  status: string;
  department: string;
  days_until_expiry?: number;
  related_assets_count?: number;
  total_paid?: number;
  outstanding_amount?: number;
  contract_health_score?: number;
}

interface ContractStats {
  total_contracts: number;
  active_contracts: number;
  expiring_soon: number;
  total_value: number;
  outstanding_payments: number;
  avg_health_score: number;
}

export default function ContractManagement() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [stats, setStats] = useState<ContractStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  
  // Load contracts data
  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);
      
      // Mock data for demonstration (in production, this would query the database)
      const mockContracts: Contract[] = [
        {
          id: '1',
          contract_number: 'PRIT2024001',
          contract_title: 'Hợp đồng mua laptop cho phòng IT',
          contract_type: 'PROCUREMENT',
          counterparty_name: 'FPT Shop',
          contract_value: 150000000,
          start_date: '2024-01-01',
          end_date: '2024-12-31',
          status: 'ACTIVE',
          department: 'IT',
          days_until_expiry: 45,
          related_assets_count: 5,
          total_paid: 120000000,
          outstanding_amount: 30000000,
          contract_health_score: 85
        },
        {
          id: '2',
          contract_number: 'MTOP2024001',
          contract_title: 'Hợp đồng bảo trì thiết bị văn phòng',
          contract_type: 'MAINTENANCE',
          counterparty_name: 'Canon Vietnam',
          contract_value: 24000000,
          start_date: '2024-01-01',
          end_date: '2024-12-31',
          status: 'ACTIVE',
          department: 'OPERATIONS',
          days_until_expiry: 45,
          related_assets_count: 8,
          total_paid: 18000000,
          outstanding_amount: 6000000,
          contract_health_score: 92
        },
        {
          id: '3',
          contract_number: 'SVOP2024001',
          contract_title: 'Hợp đồng bảo trì điều hòa',
          contract_type: 'SERVICE',
          counterparty_name: 'Daikin Vietnam',
          contract_value: 36000000,
          start_date: '2024-01-01',
          end_date: '2025-12-31',
          status: 'ACTIVE',
          department: 'OPERATIONS',
          days_until_expiry: 410,
          related_assets_count: 12,
          total_paid: 24000000,
          outstanding_amount: 12000000,
          contract_health_score: 78
        },
        {
          id: '4',
          contract_number: 'WRIT2024001',
          contract_title: 'Bảo hành mở rộng thiết bị IT',
          contract_type: 'WARRANTY',
          counterparty_name: 'Apple Vietnam',
          contract_value: 45000000,
          start_date: '2024-01-15',
          end_date: '2027-01-15',
          status: 'ACTIVE',
          department: 'IT',
          days_until_expiry: 775,
          related_assets_count: 3,
          total_paid: 45000000,
          outstanding_amount: 0,
          contract_health_score: 95
        },
        {
          id: '5',
          contract_number: 'LSAD2024001',
          contract_title: 'Thuê xe công ty dài hạn',
          contract_type: 'LEASING',
          counterparty_name: 'Honda Vietnam',
          contract_value: 72000000,
          start_date: '2024-06-01',
          end_date: '2026-06-01',
          status: 'ACTIVE',
          department: 'ADMIN',
          days_until_expiry: 488,
          related_assets_count: 2,
          total_paid: 36000000,
          outstanding_amount: 36000000,
          contract_health_score: 88
        }
      ];
      
      setContracts(mockContracts);
      
      // Calculate stats
      const mockStats: ContractStats = {
        total_contracts: mockContracts.length,
        active_contracts: mockContracts.filter(c => c.status === 'ACTIVE').length,
        expiring_soon: mockContracts.filter(c => (c.days_until_expiry || 0) <= 60).length,
        total_value: mockContracts.reduce((sum, c) => sum + c.contract_value, 0),
        outstanding_payments: mockContracts.reduce((sum, c) => sum + (c.outstanding_amount || 0), 0),
        avg_health_score: mockContracts.reduce((sum, c) => sum + (c.contract_health_score || 0), 0) / mockContracts.length
      };
      
      setStats(mockStats);
      
    } catch (error) {
      console.error('Error loading contracts:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách hợp đồng",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load data on mount
  useEffect(() => {
    loadContracts();
  }, [loadContracts]);

  // Filter contracts
  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = contract.contract_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         contract.contract_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         contract.counterparty_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || contract.contract_type === selectedType;
    const matchesStatus = selectedStatus === 'all' || contract.status === selectedStatus;
    const matchesDepartment = selectedDepartment === 'all' || contract.department === selectedDepartment;
    
    return matchesSearch && matchesType && matchesStatus && matchesDepartment;
  });

  // Get contract type icon and color
  const getContractTypeInfo = (type: string) => {
    switch (type) {
      case 'PROCUREMENT':
        return { icon: <Package className="h-4 w-4" />, color: 'bg-blue-100 text-blue-800', label: 'Mua sắm' };
      case 'MAINTENANCE':
        return { icon: <Wrench className="h-4 w-4" />, color: 'bg-orange-100 text-orange-800', label: 'Bảo trì' };
      case 'WARRANTY':
        return { icon: <Shield className="h-4 w-4" />, color: 'bg-green-100 text-green-800', label: 'Bảo hành' };
      case 'SERVICE':
        return { icon: <Users className="h-4 w-4" />, color: 'bg-purple-100 text-purple-800', label: 'Dịch vụ' };
      case 'LEASING':
        return { icon: <Building className="h-4 w-4" />, color: 'bg-cyan-100 text-cyan-800', label: 'Thuê' };
      default:
        return { icon: <FileText className="h-4 w-4" />, color: 'bg-gray-100 text-gray-800', label: type };
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'EXPIRED': return 'bg-red-100 text-red-800';
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'REVIEW': return 'bg-yellow-100 text-yellow-800';
      case 'SIGNED': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get health score color
  const getHealthScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    if (score >= 50) return 'text-orange-600';
    return 'text-red-600';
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
          <h1 className="text-3xl font-bold">📄 Quản Lý Hợp Đồng & Dịch Vụ</h1>
          <p className="text-muted-foreground">
            Theo dõi hợp đồng mua sắm, bảo trì, dịch vụ và tài sản liên quan
          </p>
        </div>
        <div className="flex gap-2">
          <Button>
            <Upload className="h-4 w-4 mr-2" />
            Import Hợp Đồng
          </Button>
          <Button variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Tạo Hợp Đồng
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
                  <p className="text-sm text-muted-foreground">Tổng hợp đồng</p>
                  <p className="text-2xl font-bold">{stats.total_contracts}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Đang hiệu lực</p>
                  <p className="text-2xl font-bold text-green-600">{stats.active_contracts}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Sắp hết hạn</p>
                  <p className="text-2xl font-bold text-red-600">{stats.expiring_soon}</p>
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
                  <p className="text-sm text-muted-foreground">Công nợ</p>
                  <p className="text-lg font-bold text-orange-600">{formatCurrency(stats.outstanding_payments)}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Health Score</p>
                  <p className={`text-2xl font-bold ${getHealthScoreColor(stats.avg_health_score)}`}>
                    {Math.round(stats.avg_health_score)}%
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-cyan-600" />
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
                  placeholder="Tìm kiếm hợp đồng..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <select 
                className="px-3 py-2 border rounded-md text-sm"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="all">Tất cả loại</option>
                <option value="PROCUREMENT">Mua sắm</option>
                <option value="MAINTENANCE">Bảo trì</option>
                <option value="WARRANTY">Bảo hành</option>
                <option value="SERVICE">Dịch vụ</option>
                <option value="LEASING">Thuê</option>
              </select>
              
              <select 
                className="px-3 py-2 border rounded-md text-sm"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang hiệu lực</option>
                <option value="SIGNED">Đã ký</option>
                <option value="REVIEW">Đang xem xét</option>
                <option value="EXPIRED">Hết hạn</option>
              </select>
              
              <select 
                className="px-3 py-2 border rounded-md text-sm"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
              >
                <option value="all">Tất cả phòng ban</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="OPERATIONS">Operations</option>
                <option value="FINANCE">Finance</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contract Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all">Tất cả</TabsTrigger>
          <TabsTrigger value="procurement">Mua sắm</TabsTrigger>
          <TabsTrigger value="maintenance">Bảo trì</TabsTrigger>
          <TabsTrigger value="warranty">Bảo hành</TabsTrigger>
          <TabsTrigger value="service">Dịch vụ</TabsTrigger>
          <TabsTrigger value="expiring">Sắp hết hạn</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <ContractTable contracts={filteredContracts} loading={loading} />
        </TabsContent>

        <TabsContent value="procurement" className="space-y-4">
          <ContractTable 
            contracts={filteredContracts.filter(c => c.contract_type === 'PROCUREMENT')} 
            loading={loading} 
          />
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <ContractTable 
            contracts={filteredContracts.filter(c => c.contract_type === 'MAINTENANCE')} 
            loading={loading} 
          />
        </TabsContent>

        <TabsContent value="warranty" className="space-y-4">
          <ContractTable 
            contracts={filteredContracts.filter(c => c.contract_type === 'WARRANTY')} 
            loading={loading} 
          />
        </TabsContent>

        <TabsContent value="service" className="space-y-4">
          <ContractTable 
            contracts={filteredContracts.filter(c => c.contract_type === 'SERVICE')} 
            loading={loading} 
          />
        </TabsContent>

        <TabsContent value="expiring" className="space-y-4">
          <ContractTable 
            contracts={filteredContracts.filter(c => (c.days_until_expiry || 0) <= 90)} 
            loading={loading} 
          />
        </TabsContent>
      </Tabs>
    </div>
  );

  // Contract Table Component
  function ContractTable({ contracts, loading }: { contracts: Contract[], loading: boolean }) {
    if (loading) {
      return (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Đang tải dữ liệu hợp đồng...</p>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>📋 Danh Sách Hợp Đồng</CardTitle>
              <CardDescription>
                {contracts.length} hợp đồng được tìm thấy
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
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Mã HĐ</th>
                  <th className="text-left p-2">Tên hợp đồng</th>
                  <th className="text-left p-2">Loại</th>
                  <th className="text-left p-2">Đối tác</th>
                  <th className="text-left p-2">Giá trị</th>
                  <th className="text-left p-2">Thời hạn</th>
                  <th className="text-left p-2">Trạng thái</th>
                  <th className="text-left p-2">Tài sản</th>
                  <th className="text-left p-2">Health</th>
                  <th className="text-left p-2">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((contract) => {
                  const typeInfo = getContractTypeInfo(contract.contract_type);
                  
                  return (
                    <tr key={contract.id} className="border-b hover:bg-muted/50">
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {typeInfo.icon}
                          <span className="font-mono text-sm">{contract.contract_number}</span>
                        </div>
                      </td>
                      <td className="p-2">
                        <div>
                          <div className="font-medium">{contract.contract_title}</div>
                          <div className="text-xs text-muted-foreground">
                            {contract.department}
                          </div>
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge className={`text-xs ${typeInfo.color}`}>
                          {typeInfo.label}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="text-sm">{contract.counterparty_name}</div>
                      </td>
                      <td className="p-2">
                        <div>
                          <div className="font-medium">{formatCurrency(contract.contract_value)}</div>
                          {contract.outstanding_amount && contract.outstanding_amount > 0 && (
                            <div className="text-xs text-orange-600">
                              Còn nợ: {formatCurrency(contract.outstanding_amount)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="text-sm">
                          <div>{new Date(contract.start_date).toLocaleDateString('vi-VN')}</div>
                          <div className="text-xs text-muted-foreground">
                            đến {new Date(contract.end_date).toLocaleDateString('vi-VN')}
                          </div>
                          {contract.days_until_expiry !== undefined && (
                            <div className={`text-xs ${contract.days_until_expiry <= 30 ? 'text-red-600' : 'text-muted-foreground'}`}>
                              {contract.days_until_expiry > 0 ? `${contract.days_until_expiry} ngày nữa` : 'Đã hết hạn'}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge className={`text-xs ${getStatusColor(contract.status)}`}>
                          {contract.status}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-1">
                          <Package className="h-3 w-3" />
                          <span className="text-sm">{contract.related_assets_count || 0} tài sản</span>
                        </div>
                      </td>
                      <td className="p-2">
                        {contract.contract_health_score && (
                          <div className="text-center">
                            <div className={`text-sm font-bold ${getHealthScoreColor(contract.contract_health_score)}`}>
                              {contract.contract_health_score}%
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                              <div 
                                className={`h-1.5 rounded-full ${
                                  contract.contract_health_score >= 90 ? 'bg-green-600' :
                                  contract.contract_health_score >= 70 ? 'bg-yellow-600' :
                                  contract.contract_health_score >= 50 ? 'bg-orange-600' : 'bg-red-600'
                                }`}
                                style={{ width: `${contract.contract_health_score}%` }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            Chi tiết
                          </Button>
                          <Button variant="ghost" size="sm">
                            Tài sản
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {contracts.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Không tìm thấy hợp đồng nào</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
}