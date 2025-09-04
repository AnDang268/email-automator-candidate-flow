/**
 * 📄 Contracts Manager - Complete CRUD Management
 * 
 * Full CRUD operations for contract and service management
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  FileText,
  Search,
  RefreshCw,
  Calendar,
  DollarSign,
  Building,
  AlertTriangle,
  CheckCircle,
  Clock,
  Package,
  Users,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface Contract {
  id: string;
  contract_number: string;
  contract_title: string;
  contract_type: 'PURCHASE' | 'SERVICE' | 'MAINTENANCE' | 'LEASE' | 'SUPPORT' | 'OTHER';
  counterparty_name: string;
  counterparty_contact: string;
  contract_value: number;
  currency: string;
  start_date: string;
  end_date: string;
  status: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'COMPLETED';
  department: string;
  payment_terms: string;
  payment_schedule: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_TIME' | 'OTHER';
  auto_renewal: boolean;
  renewal_period?: number; // months
  description?: string;
  terms_conditions?: string;
  related_assets?: string[];
  attachment_urls?: string[];
  created_at: string;
  updated_at: string;
  created_by?: string;
}

type FormData = Omit<Contract, 'id' | 'created_at' | 'updated_at' | 'created_by'>;

const defaultFormData: FormData = {
  contract_number: '',
  contract_title: '',
  contract_type: 'SERVICE',
  counterparty_name: '',
  counterparty_contact: '',
  contract_value: 0,
  currency: 'VND',
  start_date: '',
  end_date: '',
  status: 'DRAFT',
  department: 'IT',
  payment_terms: '',
  payment_schedule: 'MONTHLY',
  auto_renewal: false,
  renewal_period: 12,
  description: '',
  terms_conditions: '',
  related_assets: [],
  attachment_urls: [],
};

const contractTypeOptions = [
  { value: 'PURCHASE', label: 'Mua sắm', icon: '🛒', color: 'bg-blue-100 text-blue-800' },
  { value: 'SERVICE', label: 'Dịch vụ', icon: '🔧', color: 'bg-green-100 text-green-800' },
  { value: 'MAINTENANCE', label: 'Bảo trì', icon: '⚡', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'LEASE', label: 'Thuê', icon: '🏠', color: 'bg-purple-100 text-purple-800' },
  { value: 'SUPPORT', label: 'Hỗ trợ', icon: '🎧', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'OTHER', label: 'Khác', icon: '📁', color: 'bg-gray-100 text-gray-800' },
];

const statusOptions = [
  { value: 'DRAFT', label: 'Nháp', color: 'bg-gray-100 text-gray-800', icon: '📝' },
  { value: 'ACTIVE', label: 'Đang hiệu lực', color: 'bg-green-100 text-green-800', icon: '✅' },
  { value: 'EXPIRED', label: 'Hết hạn', color: 'bg-red-100 text-red-800', icon: '⏰' },
  { value: 'CANCELLED', label: 'Đã hủy', color: 'bg-red-100 text-red-800', icon: '❌' },
  { value: 'COMPLETED', label: 'Hoàn thành', color: 'bg-blue-100 text-blue-800', icon: '🎯' },
];

const paymentScheduleOptions = [
  { value: 'MONTHLY', label: 'Hàng tháng', icon: '📅' },
  { value: 'QUARTERLY', label: 'Hàng quý', icon: '📊' },
  { value: 'YEARLY', label: 'Hàng năm', icon: '🗓️' },
  { value: 'ONE_TIME', label: 'Một lần', icon: '💰' },
  { value: 'OTHER', label: 'Khác', icon: '🔄' },
];

const departmentOptions = [
  'IT', 'HR', 'SALES', 'MARKETING', 'OPERATIONS', 'FINANCE', 'LEGAL', 'ADMIN', 'PROCUREMENT'
];

const currencyOptions = ['VND', 'USD', 'EUR'];

export const ContractsManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Load contracts - For demo, using localStorage with sample data
  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);
      
      // Try to load from localStorage first
      const stored = localStorage.getItem('contracts');
      if (stored) {
        setContracts(JSON.parse(stored));
      } else {
        // Initialize with sample data
        const sampleContracts: Contract[] = [
          {
            id: '1',
            contract_number: 'CT-2024-001',
            contract_title: 'Hợp đồng bảo trì hệ thống IT',
            contract_type: 'MAINTENANCE',
            counterparty_name: 'Công ty TNHH TechSupport',
            counterparty_contact: 'support@techsupport.vn - 0123456789',
            contract_value: 240000000, // 240M VND/year
            currency: 'VND',
            start_date: '2024-01-01',
            end_date: '2024-12-31',
            status: 'ACTIVE',
            department: 'IT',
            payment_terms: 'Thanh toán trong 30 ngày sau khi nhận hóa đơn',
            payment_schedule: 'MONTHLY',
            auto_renewal: true,
            renewal_period: 12,
            description: 'Hợp đồng bảo trì toàn bộ hệ thống IT của công ty bao gồm: Server, Network, Desktop support',
            terms_conditions: 'SLA 99.9% uptime, Thời gian phản hồi tối đa 4 giờ cho sự cố critical',
            related_assets: ['IT001', 'SERVER001', 'NETWORK001'],
            attachment_urls: [],
            created_at: new Date('2024-01-01').toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: '2',
            contract_number: 'CT-2024-002',
            contract_title: 'Hợp đồng thuê phần mềm Office 365',
            contract_type: 'LEASE',
            counterparty_name: 'Microsoft Corporation',
            counterparty_contact: 'vietnam@microsoft.com - 1800-123-456',
            contract_value: 360000000, // 360M VND/year for 50 users
            currency: 'VND',
            start_date: '2024-02-01',
            end_date: '2025-01-31',
            status: 'ACTIVE',
            department: 'IT',
            payment_terms: 'Thanh toán trước hàng năm',
            payment_schedule: 'YEARLY',
            auto_renewal: true,
            renewal_period: 12,
            description: 'Thuê bản quyền Office 365 E3 cho 50 nhân viên',
            terms_conditions: 'Bao gồm: Word, Excel, PowerPoint, Outlook, Teams, OneDrive 1TB/user',
            related_assets: [],
            attachment_urls: [],
            created_at: new Date('2024-02-01').toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: '3',
            contract_number: 'CT-2024-003',
            contract_title: 'Hợp đồng mua sắm thiết bị văn phòng',
            contract_type: 'PURCHASE',
            counterparty_name: 'Công ty CP Thiết bị Văn phòng ABC',
            counterparty_contact: 'sales@officeabc.vn - 0987654321',
            contract_value: 150000000, // 150M VND one-time
            currency: 'VND',
            start_date: '2024-06-01',
            end_date: '2024-07-30',
            status: 'COMPLETED',
            department: 'ADMIN',
            payment_terms: 'Thanh toán 50% trước, 50% sau khi giao hàng',
            payment_schedule: 'ONE_TIME',
            auto_renewal: false,
            description: 'Mua sắm bàn ghế, tủ tài liệu, máy photocopy cho văn phòng mới',
            terms_conditions: 'Bảo hành 24 tháng, giao hàng trong 30 ngày',
            related_assets: ['FURNITURE001', 'FURNITURE002', 'OP001'],
            attachment_urls: [],
            created_at: new Date('2024-06-01').toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: '4',
            contract_number: 'CT-2024-004',
            contract_title: 'Hợp đồng dịch vụ bảo vệ',
            contract_type: 'SERVICE',
            counterparty_name: 'Công ty TNHH An ninh Toàn cầu',
            counterparty_contact: 'security@globalsec.vn - 0911222333',
            contract_value: 180000000, // 180M VND/year
            currency: 'VND',
            start_date: '2024-03-01',
            end_date: '2025-02-28',
            status: 'ACTIVE',
            department: 'ADMIN',
            payment_terms: 'Thanh toán trong 15 ngày đầu mỗi tháng',
            payment_schedule: 'MONTHLY',
            auto_renewal: true,
            renewal_period: 12,
            description: 'Dịch vụ bảo vệ 24/7 cho tòa nhà văn phòng',
            terms_conditions: '2 bảo vệ/ca, camera giám sát, báo cáo hàng tháng',
            related_assets: [],
            attachment_urls: [],
            created_at: new Date('2024-03-01').toISOString(),
            updated_at: new Date().toISOString(),
          },
        ];
        setContracts(sampleContracts);
        localStorage.setItem('contracts', JSON.stringify(sampleContracts));
      }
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

  useEffect(() => {
    loadContracts();
  }, [loadContracts]);

  // Save to localStorage
  const saveToStorage = (updatedContracts: Contract[]) => {
    localStorage.setItem('contracts', JSON.stringify(updatedContracts));
  };

  // Generate contract number
  const generateContractNumber = () => {
    const year = new Date().getFullYear();
    const count = contracts.length + 1;
    return `CT-${year}-${count.toString().padStart(3, '0')}`;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      
      const contractData = {
        ...formData,
        contract_number: formData.contract_number || generateContractNumber(),
        contract_value: Number(formData.contract_value) || 0,
        renewal_period: formData.auto_renewal ? (Number(formData.renewal_period) || 12) : undefined,
        related_assets: Array.isArray(formData.related_assets) ? formData.related_assets : 
                        formData.related_assets ? [formData.related_assets] : [],
        updated_at: new Date().toISOString(),
      };

      if (editingContract) {
        // Update existing contract
        const updatedContracts = contracts.map(contract => 
          contract.id === editingContract.id 
            ? { ...contract, ...contractData }
            : contract
        );
        setContracts(updatedContracts);
        saveToStorage(updatedContracts);

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin hợp đồng đã được cập nhật",
        });
      } else {
        // Create new contract
        const newContract: Contract = {
          ...contractData,
          id: Date.now().toString(),
          created_by: user.id,
          created_at: new Date().toISOString(),
        };
        const updatedContracts = [...contracts, newContract];
        setContracts(updatedContracts);
        saveToStorage(updatedContracts);

        toast({
          title: "Tạo thành công",
          description: "Hợp đồng mới đã được tạo",
        });
      }

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving contract:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: "Không thể lưu thông tin hợp đồng",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (contractId: string) => {
    try {
      const updatedContracts = contracts.filter(contract => contract.id !== contractId);
      setContracts(updatedContracts);
      saveToStorage(updatedContracts);

      toast({
        title: "Xóa thành công",
        description: "Hợp đồng đã được xóa",
      });
    } catch (error) {
      console.error('Error deleting contract:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa hợp đồng",
        variant: "destructive"
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (contract?: Contract) => {
    if (contract) {
      setEditingContract(contract);
      setFormData({
        contract_number: contract.contract_number,
        contract_title: contract.contract_title,
        contract_type: contract.contract_type,
        counterparty_name: contract.counterparty_name,
        counterparty_contact: contract.counterparty_contact,
        contract_value: contract.contract_value,
        currency: contract.currency,
        start_date: contract.start_date,
        end_date: contract.end_date,
        status: contract.status,
        department: contract.department,
        payment_terms: contract.payment_terms,
        payment_schedule: contract.payment_schedule,
        auto_renewal: contract.auto_renewal,
        renewal_period: contract.renewal_period || 12,
        description: contract.description || '',
        terms_conditions: contract.terms_conditions || '',
        related_assets: contract.related_assets || [],
        attachment_urls: contract.attachment_urls || [],
      });
    } else {
      setEditingContract(null);
      setFormData({
        ...defaultFormData,
        contract_number: generateContractNumber(),
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingContract(null);
    setFormData(defaultFormData);
  };

  // Filter contracts
  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = 
      contract.contract_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.contract_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.counterparty_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.department.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || contract.status === statusFilter;
    const matchesType = typeFilter === 'all' || contract.contract_type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return statusOptions.find(opt => opt.value === status) || statusOptions[0];
  };

  const getTypeInfo = (type: string) => {
    return contractTypeOptions.find(opt => opt.value === type) || contractTypeOptions[contractTypeOptions.length - 1];
  };

  // Calculate days until expiry
  const getDaysUntilExpiry = (endDate: string) => {
    const today = new Date();
    const expiry = new Date(endDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Statistics
  const stats = {
    total: contracts.length,
    active: contracts.filter(c => c.status === 'ACTIVE').length,
    expiring_soon: contracts.filter(c => c.status === 'ACTIVE' && getDaysUntilExpiry(c.end_date) <= 30).length,
    total_value: contracts.reduce((sum, c) => sum + (c.contract_value || 0), 0),
    monthly_cost: contracts
      .filter(c => c.status === 'ACTIVE' && c.payment_schedule === 'MONTHLY')
      .reduce((sum, c) => sum + (c.contract_value / 12 || 0), 0),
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
          <h2 className="text-2xl font-bold">📄 Quản Lý Hợp Đồng & Dịch Vụ</h2>
          <p className="text-muted-foreground">
            Quản lý hợp đồng mua sắm, dịch vụ, bảo trì và các cam kết pháp lý
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => loadContracts()}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm Hợp Đồng
          </Button>
        </div>
      </div>

      {/* Demo Alert */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>Demo Mode:</strong> Dữ liệu được lưu trong localStorage. Trong production sẽ sử dụng database thực.
        </AlertDescription>
      </Alert>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Tổng hợp đồng</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <div className="text-sm text-muted-foreground">Đang hiệu lực</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.expiring_soon}</div>
              <div className="text-sm text-muted-foreground">Sắp hết hạn</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {(stats.total_value / 1000000000).toFixed(1)}B
              </div>
              <div className="text-sm text-muted-foreground">Tổng giá trị</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {(stats.monthly_cost / 1000000).toFixed(1)}M
              </div>
              <div className="text-sm text-muted-foreground">Chi phí/tháng</div>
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
                placeholder="Tìm kiếm hợp đồng..."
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
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background"
              >
                <option value="all">Tất cả loại hợp đồng</option>
                {contractTypeOptions.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contracts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Hợp Đồng</CardTitle>
          <CardDescription>
            {filteredContracts.length} hợp đồng được tìm thấy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Số hợp đồng</TableHead>
                  <TableHead>Tiêu đề</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Đối tác</TableHead>
                  <TableHead>Giá trị</TableHead>
                  <TableHead>Thời hạn</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredContracts.map((contract) => {
                  const statusInfo = getStatusInfo(contract.status);
                  const typeInfo = getTypeInfo(contract.contract_type);
                  const daysUntilExpiry = getDaysUntilExpiry(contract.end_date);
                  
                  return (
                    <TableRow key={contract.id}>
                      <TableCell>
                        <div className="font-mono text-sm font-medium">
                          {contract.contract_number}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium max-w-xs truncate">{contract.contract_title}</div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            {contract.department}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={typeInfo.color}>
                          {typeInfo.icon} {typeInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="font-medium truncate">{contract.counterparty_name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {contract.counterparty_contact}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">
                            {(contract.contract_value / 1000000).toFixed(0)}M {contract.currency}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {contract.payment_schedule === 'MONTHLY' && 'Hàng tháng'}
                            {contract.payment_schedule === 'YEARLY' && 'Hàng năm'}
                            {contract.payment_schedule === 'ONE_TIME' && 'Một lần'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(contract.start_date).toLocaleDateString('vi-VN')} -
                          </div>
                          <div className="text-xs">
                            {new Date(contract.end_date).toLocaleDateString('vi-VN')}
                            {contract.status === 'ACTIVE' && daysUntilExpiry > 0 && (
                              <div className={`text-xs ${daysUntilExpiry <= 30 ? 'text-red-600' : 'text-muted-foreground'}`}>
                                {daysUntilExpiry <= 30 ? '⚠️' : '📅'} {daysUntilExpiry} ngày
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Badge className={statusInfo.color}>
                            {statusInfo.icon} {statusInfo.label}
                          </Badge>
                          {contract.auto_renewal && (
                            <div className="text-xs text-blue-600">🔄 Auto renewal</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDialog(contract)}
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
                                  Bạn có chắc chắn muốn xóa hợp đồng "{contract.contract_title}"?
                                  Hành động này không thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(contract.id)}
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
            
            {filteredContracts.length === 0 && (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Không tìm thấy hợp đồng nào</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingContract ? 'Sửa Hợp Đồng' : 'Thêm Hợp Đồng'}
            </DialogTitle>
            <DialogDescription>
              {editingContract 
                ? 'Cập nhật thông tin hợp đồng' 
                : 'Tạo hợp đồng mới trong hệ thống'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="financial">Tài chính</TabsTrigger>
                <TabsTrigger value="terms">Điều khoản</TabsTrigger>
                <TabsTrigger value="assets">Tài sản liên quan</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contract_number">Số hợp đồng *</Label>
                    <Input
                      id="contract_number"
                      value={formData.contract_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, contract_number: e.target.value }))}
                      placeholder="CT-2024-001"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="contract_type">Loại hợp đồng *</Label>
                    <select
                      id="contract_type"
                      value={formData.contract_type}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contract_type: e.target.value as FormData['contract_type']
                      }))}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {contractTypeOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="contract_title">Tiêu đề hợp đồng *</Label>
                    <Input
                      id="contract_title"
                      value={formData.contract_title}
                      onChange={(e) => setFormData(prev => ({ ...prev, contract_title: e.target.value }))}
                      placeholder="Hợp đồng bảo trì hệ thống IT"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="counterparty_name">Đối tác *</Label>
                    <Input
                      id="counterparty_name"
                      value={formData.counterparty_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, counterparty_name: e.target.value }))}
                      placeholder="Tên công ty đối tác"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="counterparty_contact">Thông tin liên hệ</Label>
                    <Input
                      id="counterparty_contact"
                      value={formData.counterparty_contact}
                      onChange={(e) => setFormData(prev => ({ ...prev, counterparty_contact: e.target.value }))}
                      placeholder="Email - Phone"
                    />
                  </div>

                  <div>
                    <Label htmlFor="department">Bộ phận phụ trách *</Label>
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
                </div>

                <div>
                  <Label htmlFor="description">Mô tả hợp đồng</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    placeholder="Mô tả chi tiết về hợp đồng..."
                  />
                </div>
              </TabsContent>

              <TabsContent value="financial" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="contract_value">Giá trị hợp đồng *</Label>
                    <Input
                      id="contract_value"
                      type="number"
                      min="0"
                      value={formData.contract_value}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        contract_value: parseInt(e.target.value) || 0 
                      }))}
                      placeholder="0"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="currency">Đơn vị tiền tệ</Label>
                    <select
                      id="currency"
                      value={formData.currency}
                      onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {currencyOptions.map(currency => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="start_date">Ngày bắt đầu *</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="end_date">Ngày kết thúc *</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="payment_schedule">Lịch thanh toán</Label>
                    <select
                      id="payment_schedule"
                      value={formData.payment_schedule}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        payment_schedule: e.target.value as FormData['payment_schedule']
                      }))}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {paymentScheduleOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="payment_terms">Điều kiện thanh toán</Label>
                  <Textarea
                    id="payment_terms"
                    value={formData.payment_terms}
                    onChange={(e) => setFormData(prev => ({ ...prev, payment_terms: e.target.value }))}
                    rows={3}
                    placeholder="VD: Thanh toán trong 30 ngày sau khi nhận hóa đơn..."
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="auto_renewal"
                      checked={formData.auto_renewal}
                      onChange={(e) => setFormData(prev => ({ ...prev, auto_renewal: e.target.checked }))}
                      className="h-4 w-4"
                    />
                    <Label htmlFor="auto_renewal">Tự động gia hạn</Label>
                  </div>
                  
                  {formData.auto_renewal && (
                    <div>
                      <Label htmlFor="renewal_period">Thời gian gia hạn (tháng)</Label>
                      <Input
                        id="renewal_period"
                        type="number"
                        min="1"
                        max="60"
                        value={formData.renewal_period}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          renewal_period: parseInt(e.target.value) || 12 
                        }))}
                        className="w-20"
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="terms" className="space-y-4">
                <div>
                  <Label htmlFor="terms_conditions">Điều khoản & Điều kiện</Label>
                  <Textarea
                    id="terms_conditions"
                    value={formData.terms_conditions}
                    onChange={(e) => setFormData(prev => ({ ...prev, terms_conditions: e.target.value }))}
                    rows={8}
                    placeholder="Chi tiết về các điều khoản, điều kiện, SLA, nghĩa vụ các bên..."
                  />
                </div>
              </TabsContent>

              <TabsContent value="assets" className="space-y-4">
                <div>
                  <Label htmlFor="related_assets">Tài sản liên quan</Label>
                  <Textarea
                    id="related_assets"
                    value={Array.isArray(formData.related_assets) ? formData.related_assets.join(', ') : formData.related_assets}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      related_assets: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    }))}
                    rows={3}
                    placeholder="Nhập mã tài sản phân cách bằng dấu phẩy: IT001, SERVER001, NETWORK001"
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    Danh sách các tài sản được mua, bảo trì, hoặc liên quan đến hợp đồng này
                  </div>
                </div>

                <div>
                  <Label htmlFor="attachment_urls">File đính kèm (URLs)</Label>
                  <Textarea
                    id="attachment_urls"
                    value={Array.isArray(formData.attachment_urls) ? formData.attachment_urls.join('\n') : ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      attachment_urls: e.target.value.split('\n').filter(Boolean)
                    }))}
                    rows={4}
                    placeholder="Nhập URLs của các file đính kèm, mỗi URL một dòng"
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    Links đến hợp đồng gốc, phụ lục, tài liệu kỹ thuật, etc.
                  </div>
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
                {editingContract ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};