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
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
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
  Settings,
  Upload,
  Download,
  Printer,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
// TEMPORARILY DISABLED: Causing bundling errors
// import { ImportButton, ExportButton } from '@/components/ImportExport';
// import { contractsImportConfig } from '@/config/unifiedImportConfigs';
import { DatabaseSetupService } from "@/services/databaseSetupService";
import { ContractImportService } from "@/services/contractImportService";
import ContractConfigService, {
  ContractTypeOption,
  StatusOption,
  PaymentScheduleOption,
  DepartmentOption,
} from "@/services/contractConfigService";
import { ContractSettingsDialog } from "@/components/ContractSettingsDialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { BulkActionToolbar } from "@/components/ui/bulk-action-toolbar";
import { AssetTableHeader } from "@/components/ui/asset-table-header";

// Contract interface following BasicAsset pattern
interface Contract {
  id: string;
  contract_number: string; // Like asset_code
  contract_title: string; // Like asset_name
  description?: string;
  contract_type: 'PURCHASE' | 'SERVICE' | 'MAINTENANCE' | 'LEASE' | 'SUPPORT' | 'OTHER';
  counterparty_name: string;
  counterparty_contact?: string;
  department: string;
  location?: string; // Following Asset pattern
  status: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'COMPLETED';
  contract_value?: number;
  currency?: string;
  start_date?: string;
  end_date?: string;
  payment_terms?: string;
  payment_schedule?: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_TIME' | 'OTHER';
  auto_renewal?: boolean;
  renewal_period?: number; // months
  terms_conditions?: string;
  related_assets?: string[]; // Asset codes for cross-linking
  attachment_urls?: string[];
  notes?: string; // Following Asset pattern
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

// REMOVED: All hardcoded options - now loaded from database dynamically

// Column configurations for resizable table
const tableColumns = [
  { key: 'checkbox', minWidth: 50, defaultWidth: 50 },
  { key: 'contract_number', minWidth: 120, defaultWidth: 150 },
  { key: 'title', minWidth: 150, defaultWidth: 200 },
  { key: 'type', minWidth: 100, defaultWidth: 130 },
  { key: 'partner', minWidth: 120, defaultWidth: 150 },
  { key: 'value', minWidth: 120, defaultWidth: 150 },
  { key: 'duration', minWidth: 120, defaultWidth: 140 },
  { key: 'status', minWidth: 100, defaultWidth: 120 },
  { key: 'actions', minWidth: 120, defaultWidth: 150 },
];

export const ContractsManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } = useResizableColumns({
    columns: tableColumns,
    storageKey: 'contracts-manager-column-widths'
  });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: 'contracts',
    columns: [
      { key: 'contract_number', label: 'Số hợp đồng' },
      { key: 'contract_title', label: 'Tiêu đề' },
      { key: 'contract_type', label: 'Loại' },
      { key: 'partner_name', label: 'Đối tác' },
      { key: 'contract_value', label: 'Giá trị', format: formatters.currency },
      { key: 'start_date', label: 'Ngày bắt đầu', format: formatters.date },
      { key: 'end_date', label: 'Ngày kết thúc', format: formatters.date },
      { key: 'status', label: 'Trạng thái' },
    ]
  });

  // Contract State
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Dynamic Configuration State
  const [contractTypeOptions, setContractTypeOptions] = useState<ContractTypeOption[]>([]);
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const [paymentScheduleOptions, setPaymentScheduleOptions] = useState<PaymentScheduleOption[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<DepartmentOption[]>([]);
  const [currencyOptions, setCurrencyOptions] = useState<string[]>([]);
  const [configLoading, setConfigLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  // Import state
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importStats, setImportStats] = useState<{
    imported: number;
    errors: string[];
    success: boolean;
  } | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / pageSize);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Load dynamic configurations from database
  const loadConfigurations = useCallback(async () => {
    try {
      setConfigLoading(true);

      // Load all configurations in parallel
      const [
        contractTypes,
        statuses,
        paymentSchedules,
        departments,
        currencies
      ] = await Promise.all([
        ContractConfigService.getContractTypes(),
        ContractConfigService.getStatusOptions(),
        ContractConfigService.getPaymentScheduleOptions(),
        ContractConfigService.getDepartments(),
        ContractConfigService.getCurrencies()
      ]);

      setContractTypeOptions(contractTypes);
      setStatusOptions(statuses);
      setPaymentScheduleOptions(paymentSchedules);
      setDepartmentOptions(departments);
      setCurrencyOptions(currencies.map(c => c.code));

      console.log('📊 Dynamic configurations loaded:', {
        contractTypes: contractTypes.length,
        statuses: statuses.length,
        departments: departments.length,
        currencies: currencies.length
      });

    } catch (error) {
      console.error('Error loading configurations:', error);
      toast({
        title: "Lỗi tải cấu hình",
        description: "Không thể tải cấu hình hệ thống. Sử dụng giá trị mặc định.",
        variant: "destructive"
      });

      // Fallback to default options
      setContractTypeOptions([
        { value: 'SERVICE', label: 'Dịch vụ', icon: '🔧', color: 'bg-green-100 text-green-800', active: true, sort_order: 1 }
      ]);
      setStatusOptions([
        { value: 'ACTIVE', label: 'Đang hiệu lực', color: 'bg-green-100 text-green-800', icon: '✅', active: true, sort_order: 1 }
      ]);
      setPaymentScheduleOptions([
        { value: 'MONTHLY', label: 'Hàng tháng', icon: '📅', active: true, sort_order: 1 }
      ]);
      setDepartmentOptions([
        { code: 'IT', name: 'Information Technology', manager_email: '', active: true, sort_order: 1 }
      ]);
      setCurrencyOptions(['VND', 'USD']);
    } finally {
      setConfigLoading(false);
    }
  }, [toast]);

  // Load contracts from database with server-side pagination
  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate pagination range
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with filters
      let query = supabase
        .from('contracts')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== 'all') {
        query = query.eq('contract_type', typeFilter);
      }

      // Apply search filter
      if (searchTerm) {
        query = query.or(`contract_title.ilike.%${searchTerm}%,contract_number.ilike.%${searchTerm}%,vendor.ilike.%${searchTerm}%`);
      }

      const { data, count, error } = await query;

      if (error) {
        // Check if it's a "relation does not exist" error (following BasicAssetsManager pattern)
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          console.warn('Contracts table does not exist yet. Please run database migrations.');
          toast({
            title: "Database chưa được setup",
            description: (
              <div className="space-y-2">
                <p>Bảng contracts chưa được tạo. Vui lòng setup database.</p>
                <button
                  onClick={async () => {
                    try {
                      // Gracefully handle database setup with fallback
                      const result = await DatabaseSetupService.setupRequiredTables();
                      if (result.success) {
                        toast({
                          title: "Database setup thành công",
                          description: "Đã tạo bảng contracts. Đang tải lại dữ liệu...",
                        });
                        setTimeout(() => loadContracts(), 1000);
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
          return;
        }

        console.error('Error loading contracts:', error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: "Không thể tải danh sách hợp đồng từ database",
          variant: "destructive"
        });
        return;
      }

      setContracts(data || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error('Error loading contracts:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách hợp đồng",
        variant: "destructive"
      });
      setContracts([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, typeFilter, searchTerm, toast]);

  useEffect(() => {
    // Load configurations first, then contracts
    const initializeData = async () => {
      await loadConfigurations();
      await loadContracts();
    };

    initializeData();
  }, [loadConfigurations, loadContracts]);

  // Reset pagination and selection when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [searchTerm, statusFilter, typeFilter]);

  // Bulk selection handlers
  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === contracts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contracts.map(c => c.id)));
    }
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from('contracts')
            .delete()
            .eq('id', id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting contract ${id}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} hợp đồng${errorCount > 0 ? `, ${errorCount} lỗi` : ''}`,
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: "Xóa thất bại",
          description: `Không thể xóa ${errorCount} hợp đồng`,
          variant: "destructive"
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadContracts();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Có lỗi xảy ra khi xóa hợp đồng",
        variant: "destructive"
      });
    }
  };

  // Save contract to database
  const saveContract = async (contract: Contract, isUpdate = false) => {
    try {
      if (isUpdate) {
        const { error } = await supabase
          .from('contracts')
          .update({
            ...contract,
            updated_at: new Date().toISOString()
          })
          .eq('id', contract.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('contracts')
          .insert({
            ...contract,
            created_by: user?.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });

        if (error) throw error;
      }

      // Reload contracts from database
      await loadContracts();
    } catch (error) {
      console.error('Error saving contract:', error);
      throw error;
    }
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
        const updatedContract = { ...editingContract, ...contractData };
        await saveContract(updatedContract, true);

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin hợp đồng đã được cập nhật",
        });
      } else {
        // Create new contract
        const newContract: Contract = {
          ...contractData,
          id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
          created_by: user.id,
          created_at: new Date().toISOString(),
        };
        await saveContract(newContract, false);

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
      const { error } = await supabase
        .from('contracts')
        .delete()
        .eq('id', contractId);

      if (error) throw error;

      // Reload contracts from database
      await loadContracts();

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

  // Import handlers
  // Export to CSV
  const handleExportCSV = () => {
    const csvHeaders = [
      'Mã hợp đồng',
      'Tiêu đề',
      'Loại hợp đồng',
      'Đối tác',
      'Giá trị',
      'Tiền tệ',
      'Ngày bắt đầu',
      'Ngày kết thúc',
      'Trạng thái',
      'Bộ phận',
      'Điều khoản thanh toán',
      'Ghi chú'
    ].join(',');

    const csvRows = contracts.map(contract => [
      contract.contract_number || '',
      `"${contract.contract_title || ''}"`,
      contract.contract_type || '',
      `"${contract.counterparty_name || ''}"`,
      contract.contract_value || 0,
      contract.currency || 'VND',
      contract.start_date || '',
      contract.end_date || '',
      contract.status || '',
      contract.department || '',
      `"${contract.payment_terms || ''}"`,
      `"${contract.notes || ''}"`
    ].join(','));

    const csvContent = [csvHeaders, ...csvRows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `contracts_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: "Export thành công",
      description: `Đã export ${contracts.length} hợp đồng`,
    });
  };

  // Download CSV template (format only, no hardcoded data)
  const handleDownloadTemplate = () => {
    // Standard contract format headers only
    const csvHeaders1 = [
      'Mã hợp đồng',
      'Tiêu đề',
      'Loại hợp đồng',
      'Đối tác',
      'Giá trị',
      'Tiền tệ',
      'Ngày bắt đầu (YYYY-MM-DD)',
      'Ngày kết thúc (YYYY-MM-DD)',
      'Trạng thái',
      'Bộ phận',
      'Điều khoản thanh toán',
      'Ghi chú'
    ].join(',');

    // Internet/Telecom format headers only
    const csvHeaders2 = [
      '',
      'IP',
      'Username Admin',
      'Pass Admin',
      'Wifi',
      'Pass Wifi',
      'Nhà mạng',
      'Gói cước',
      'Ghi chú'
    ].join(',');

    // Template with format instructions ONLY (no example data)
    const csvContent = [
      '# Contract Import Template - Format 1: Standard',
      '# Loại hợp đồng: SERVICE, PURCHASE, MAINTENANCE, LEASE, SUPPORT, OTHER',
      '# Trạng thái: ACTIVE, DRAFT, EXPIRED, CANCELLED, COMPLETED',
      csvHeaders1,
      '',
      '# Contract Import Template - Format 2: Internet/Telecom',
      '# First column: Location (Văn phòng, Kho, etc)',
      csvHeaders2,
      '',
      '# NOTE: Delete these instruction lines before importing'
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'contract_import_template.csv';
    link.click();

    toast({
      title: "Template tải xuống",
      description: "Đã tải template CSV (chỉ format, không có data mẫu)",
    });
  };

  // Print contracts
  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Danh sách Hợp đồng</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { text-align: center; color: #333; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f4f4f4; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .meta { text-align: center; margin-bottom: 20px; color: #666; }
        </style>
      </head>
      <body>
        <h1>📄 Danh Sách Hợp Đồng & Dịch Vụ</h1>
        <div class="meta">
          <p>Ngày in: ${new Date().toLocaleDateString('vi-VN')}</p>
          <p>Tổng số: ${contracts.length} hợp đồng</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Mã HĐ</th>
              <th>Tiêu đề</th>
              <th>Loại</th>
              <th>Đối tác</th>
              <th>Giá trị</th>
              <th>Trạng thái</th>
              <th>Ngày bắt đầu</th>
              <th>Ngày kết thúc</th>
            </tr>
          </thead>
          <tbody>
            ${contracts.map(contract => `
              <tr>
                <td>${contract.contract_number || ''}</td>
                <td>${contract.contract_title || ''}</td>
                <td>${contract.contract_type || ''}</td>
                <td>${contract.counterparty_name || ''}</td>
                <td>${contract.contract_value?.toLocaleString()} ${contract.currency || 'VND'}</td>
                <td>${contract.status || ''}</td>
                <td>${contract.start_date || ''}</td>
                <td>${contract.end_date || ''}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();

    toast({
      title: "In danh sách",
      description: "Đã mở cửa sổ in",
    });
  };

  const handleImportFile = async (file: File) => {
    if (!file) return;

    try {
      setImporting(true);
      setImportStats(null);

      // Read file content
      const fileContent = await file.text();

      // Import the data
      const result = await ContractImportService.importFromCSV(fileContent);

      setImportStats(result);

      if (result.success) {
        toast({
          title: "Import thành công",
          description: `Đã import ${result.imported} hợp đồng. ${result.errors.length > 0 ? `${result.errors.length} lỗi.` : ''}`,
        });

        // Reload contracts after successful import
        await loadContracts();
      } else {
        toast({
          title: "Import thất bại",
          description: result.errors.join(', '),
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Import error:', error);
      toast({
        title: "Lỗi import",
        description: "Không thể đọc file hoặc import dữ liệu",
        variant: "destructive"
      });
    } finally {
      setImporting(false);
    }
  };

  const handleCloseImportDialog = () => {
    setShowImportDialog(false);
    setImportFile(null);
    setImportStats(null);
  };

  // Note: Filtering is now done server-side in loadContracts()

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
          <h2 className="text-2xl font-bold">📄 Quản Lý Hợp Đồng & Dịch Vụ</h2>
          <p className="text-muted-foreground">
            Quản lý hợp đồng mua sắm, dịch vụ, bảo trì và các cam kết pháp lý
          </p>
        </div>
        <HeaderActionButtonGroup>
          {can.addContract() && (
            <HeaderActionButton
              icon={Plus}
              onClick={() => handleOpenDialog()}
            >
              Thêm Hợp Đồng
            </HeaderActionButton>
          )}

          {/* TEMPORARILY DISABLED: Unified Import/Export - Causing bundling errors */}
          {/* <ImportButton
            config={contractsImportConfig}
            onImportComplete={() => loadContracts()}
          />
          <ExportButton
            tableName="contracts"
            config={contractsImportConfig}
          /> */}

          <HeaderActionButton
            icon={Printer}
            onClick={handlePrint}
          >
            In Báo Cáo
          </HeaderActionButton>
          <HeaderActionButton
            icon={RefreshCw}
            onClick={() => loadContracts()}
          >
            Làm mới
          </HeaderActionButton>
          <TableActionButtons
            onExportCSV={() => exportCSV(contracts)}
            onExportExcel={() => exportExcel(contracts)}
            onExportJSON={() => exportJSON(contracts)}
            onResetColumns={resetColumnWidths}
            showImport={false}
          />
        </HeaderActionButtonGroup>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Tìm kiếm & Bộ lọc</CardTitle>
        </CardHeader>
        <CardContent>
          <AssetTableHeader
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Tìm kiếm hợp đồng (số HĐ, tiêu đề, đối tác)..."
            filters={[
              { value: 'all', label: 'Tất cả trạng thái' },
              ...statusOptions.map(opt => ({ value: opt.value, label: opt.label }))
            ]}
            activeFilter={statusFilter}
            onFilterChange={setStatusFilter}
          />

          {/* Additional type filter */}
          <div className="mt-4">
            <Label htmlFor="type-filter">Loại hợp đồng</Label>
            <select
              id="type-filter"
              title="Contract type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md min-h-[44px] md:min-h-[40px]"
            >
              <option value="all">Tất cả loại hợp đồng</option>
              {contractTypeOptions.map(type => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Contracts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Hợp Đồng</CardTitle>
          <CardDescription>
            Hiển thị {contracts.length} hợp đồng (Trang {currentPage} / {totalPages} - Tổng: {totalCount})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Bulk Actions Toolbar */}
          {can.deleteContract() && (
            <BulkActionToolbar
              selectedCount={selectedIds.size}
              totalCount={contracts.length}
              allSelected={selectedIds.size === contracts.length && contracts.length > 0}
              onSelectAll={handleSelectAll}
              onBulkDelete={() => setShowBulkDeleteDialog(true)}
              itemName="hợp đồng"
            />
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <ResizableTableHead columnKey="checkbox" width={columnWidths.checkbox} minWidth={50} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'checkbox'} className="w-[50px]">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === contracts.length && contracts.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      aria-label="Select all contracts"
                    />
                  </ResizableTableHead>
                  <ResizableTableHead columnKey="contract_number" width={columnWidths.contract_number} minWidth={120} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'contract_number'}>Số hợp đồng</ResizableTableHead>
                  <ResizableTableHead columnKey="title" width={columnWidths.title} minWidth={150} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'title'}>Tiêu đề</ResizableTableHead>
                  <ResizableTableHead columnKey="type" width={columnWidths.type} minWidth={100} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'type'}>Loại</ResizableTableHead>
                  <ResizableTableHead columnKey="partner" width={columnWidths.partner} minWidth={120} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'partner'}>Đối tác</ResizableTableHead>
                  <ResizableTableHead columnKey="value" width={columnWidths.value} minWidth={120} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'value'}>Giá trị</ResizableTableHead>
                  <ResizableTableHead columnKey="duration" width={columnWidths.duration} minWidth={120} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'duration'}>Thời hạn</ResizableTableHead>
                  <ResizableTableHead columnKey="status" width={columnWidths.status} minWidth={100} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'status'}>Trạng thái</ResizableTableHead>
                  <ResizableTableHead columnKey="actions" width={columnWidths.actions} minWidth={120} onResizeStart={handleResizeStart} isResizing={resizingColumn === 'actions'}>Thao tác</ResizableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contracts.map((contract) => {
                  const statusInfo = getStatusInfo(contract.status);
                  const typeInfo = getTypeInfo(contract.contract_type);
                  const daysUntilExpiry = getDaysUntilExpiry(contract.end_date);
                  
                  return (
                    <TableRow key={contract.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(contract.id)}
                          onChange={() => handleSelectToggle(contract.id)}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                          aria-label={`Select ${contract.contract_title}`}
                        />
                      </TableCell>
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
                          {can.editContract() && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenDialog(contract)}
                              className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                              title="Chỉnh sửa hợp đồng"
                            >
                              <Edit className="h-4 w-4" />
                              <span className="sr-only">Chỉnh sửa</span>
                            </Button>
                          )}
                          {can.deleteContract() && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                                  title="Xóa hợp đồng"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="sr-only">Xóa</span>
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
                                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                                  <AlertDialogCancel className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
                                    Hủy
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(contract.id)}
                                    className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
                                  >
                                    Xóa
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            
            {contracts.length === 0 && (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Không tìm thấy hợp đồng nào</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa hàng loạt</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa {selectedIds.size} hợp đồng đã chọn?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete}>
              Xóa {selectedIds.size} hợp đồng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-3xl lg:max-w-5xl max-h-[90vh] overflow-y-auto">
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
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1">
                <TabsTrigger value="basic" className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm">
                  Thông tin cơ bản
                </TabsTrigger>
                <TabsTrigger value="financial" className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm">
                  Tài chính
                </TabsTrigger>
                <TabsTrigger value="terms" className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm">
                  Điều khoản
                </TabsTrigger>
                <TabsTrigger value="assets" className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm">
                  Tài sản liên quan
                </TabsTrigger>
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
                        <option key={dept.code} value={dept.code}>
                          {dept.name}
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

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
              >
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
              >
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

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>📤 Import Hợp Đồng từ CSV</DialogTitle>
            <DialogDescription>
              Upload file CSV chứa thông tin hợp đồng từ Google Sheets
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {!importStats && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="csv-file">Chọn file CSV</Label>
                  <Input
                    id="csv-file"
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImportFile(file);
                      }
                    }}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    File CSV từ Google Sheets với cấu trúc: STT, Nội dung, Nhà cung cấp, Thời hạn, Trạng thái, Note
                  </div>
                </div>

                {importFile && (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-sm font-medium">File được chọn:</div>
                    <div className="text-sm text-muted-foreground">{importFile.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {(importFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                )}
              </div>
            )}

            {importStats && (
              <div className="space-y-3">
                <div className={`p-3 rounded-lg ${importStats.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border`}>
                  <div className="font-medium text-sm">
                    {importStats.success ? '✅ Import thành công' : '❌ Import thất bại'}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Đã import: {importStats.imported} hợp đồng
                  </div>
                </div>

                {importStats.errors.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-medium text-sm">Lỗi:</div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {importStats.errors.map((error, index) => (
                        <div key={index} className="text-xs text-red-600 bg-red-50 p-2 rounded">
                          {error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleCloseImportDialog}>
              {importStats ? 'Đóng' : 'Hủy'}
            </Button>
            {!importStats && importFile && (
              <Button
                onClick={() => handleImportFile(importFile)}
                disabled={importing}
              >
                {importing ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Đang import...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Import
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <ContractSettingsDialog
        open={showSettings}
        onOpenChange={setShowSettings}
        onConfigsUpdated={loadConfigurations}
      />
    </div>
  );
};