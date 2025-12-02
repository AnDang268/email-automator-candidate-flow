/**
 * 📡 Network Devices Manager - Complete CRUD Management
 *
 * Full CRUD operations for network infrastructure management
 *
 * NOTE: Uses basic_assets table with category='NETWORK_DEVICE'
 * (network_devices table was merged into basic_assets - see DATABASE.md)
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
  Wifi,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Router,
  Globe,
  Shield,
  DollarSign,
  MapPin,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { BulkActionToolbar } from "@/components/ui/bulk-action-toolbar";
import { AssetTableHeader } from "@/components/ui/asset-table-header";

interface NetworkDevice {
  id: string;
  location: string;
  ip_address: string;
  admin_username: string;
  admin_password: string;
  wifi_name: string;
  wifi_password: string;
  isp_provider: string;
  service_package: string;
  device_type: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE';
  monthly_cost?: number;
  installation_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

type FormData = Omit<NetworkDevice, 'id' | 'created_at' | 'updated_at' | 'created_by'>;

const defaultFormData: FormData = {
  location: '',
  ip_address: '',
  admin_username: '',
  admin_password: '',
  wifi_name: '',
  wifi_password: '',
  isp_provider: '',
  service_package: '',
  device_type: 'ROUTER',
  status: 'ACTIVE',
  monthly_cost: 0,
  installation_date: '',
  notes: '',
};

const deviceTypeOptions = [
  { value: 'ROUTER', label: 'Router', icon: '📶' },
  { value: 'SWITCH', label: 'Switch', icon: '🔀' },
  { value: 'ACCESS_POINT', label: 'Access Point', icon: '📡' },
  { value: 'MODEM', label: 'Modem', icon: '📞' },
  { value: 'FIREWALL', label: 'Firewall', icon: '🛡️' },
  { value: 'OTHER', label: 'Other', icon: '🔧' },
];

const statusOptions = [
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-800', icon: '✅' },
  { value: 'MAINTENANCE', label: 'Maintenance', color: 'bg-yellow-100 text-yellow-800', icon: '⚠️' },
  { value: 'OFFLINE', label: 'Offline', color: 'bg-red-100 text-red-800', icon: '❌' },
];

const ispProviders = [
  'Viettel', 'VNPT', 'FPT', 'CMC', 'VTVCab', 'SCTV', 'Other'
];

// Column configurations for resizable table
const tableColumns = [
  { key: 'checkbox', minWidth: 50, defaultWidth: 50 },
  { key: 'location', minWidth: 120, defaultWidth: 150 },
  { key: 'ip_address', minWidth: 120, defaultWidth: 140 },
  { key: 'wifi', minWidth: 150, defaultWidth: 180 },
  { key: 'isp', minWidth: 100, defaultWidth: 130 },
  { key: 'device_type', minWidth: 120, defaultWidth: 150 },
  { key: 'status', minWidth: 100, defaultWidth: 120 },
  { key: 'cost', minWidth: 120, defaultWidth: 140 },
  { key: 'actions', minWidth: 120, defaultWidth: 150 },
];

// Create a basic table for network devices if not exists
const createNetworkDevicesTable = async () => {
  try {
    // Try to create table using direct SQL first
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS network_devices (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        location text NOT NULL,
        ip_address text NOT NULL,
        admin_username text NOT NULL,
        admin_password text NOT NULL,
        wifi_name text NOT NULL,
        wifi_password text NOT NULL,
        isp_provider text NOT NULL,
        service_package text,
        device_type text NOT NULL,
        status text NOT NULL DEFAULT 'ACTIVE',
        monthly_cost numeric,
        installation_date date,
        notes text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now(),
        created_by uuid REFERENCES auth.users(id)
      );
      
      -- Enable RLS
      ALTER TABLE network_devices ENABLE ROW LEVEL SECURITY;
      
      -- Create policies
      CREATE POLICY "Users can view network devices" ON network_devices
        FOR SELECT USING (auth.role() = 'authenticated');
        
      CREATE POLICY "Users can create network devices" ON network_devices
        FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = created_by);
        
      CREATE POLICY "Users can update network devices" ON network_devices
        FOR UPDATE USING (auth.role() = 'authenticated');
        
      CREATE POLICY "Users can delete network devices" ON network_devices
        FOR DELETE USING (auth.role() = 'authenticated');
    `;

    // Try RPC first, fallback to direct execution
    try {
      const { error } = await supabase.rpc('exec_sql', { sql_query: createTableSQL });
      if (error) {
        console.log('RPC exec_sql failed, trying direct table check...');
        // Fallback: just check if table exists
        const { error: testError } = await supabase.from('basic_assets').select('id').limit(1);
        if (testError && testError.code === 'PGRST116') {
          throw new Error('Network devices table does not exist and cannot be created automatically');
        }
      }
    } catch (rpcError) {
      console.log('RPC not available, checking table existence...');
      // Simple table existence check
      const { error: testError } = await supabase.from('basic_assets').select('id').limit(1);
      if (testError && testError.code === 'PGRST116') {
        throw new Error('Network devices table does not exist. Please create it manually or contact admin.');
      }
    }
    
    console.log('📡 Network devices table ready');
  } catch (error) {
    console.error('Network devices table setup failed:', error);
    // Don't throw error - continue with existing table or fail gracefully
    return { error: error.message };
  }
  return { error: null };
};

export const NetworkDevicesManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } = useResizableColumns({
    columns: tableColumns,
    storageKey: 'network-devices-column-widths'
  });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: 'network-devices',
    columns: [
      { key: 'location', label: 'Vị trí' },
      { key: 'ip_address', label: 'IP Address' },
      { key: 'wifi_name', label: 'Tên WiFi' },
      { key: 'wifi_password', label: 'Mật khẩu WiFi' },
      { key: 'admin_username', label: 'Admin Username' },
      { key: 'isp_provider', label: 'Nhà cung cấp' },
      { key: 'service_package', label: 'Gói dịch vụ' },
      { key: 'device_type', label: 'Loại thiết bị' },
      { key: 'status', label: 'Trạng thái' },
      { key: 'monthly_cost', label: 'Chi phí/tháng', format: formatters.currency },
      { key: 'installation_date', label: 'Ngày lắp đặt', format: formatters.date },
    ]
  });

  // State
  const [devices, setDevices] = useState<NetworkDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<NetworkDevice | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / pageSize);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Initialize table and load devices
  useEffect(() => {
    const initializeAndLoad = async () => {
      try {
        const tableResult = await createNetworkDevicesTable();
        if (tableResult?.error) {
          toast({
            title: "Database Setup Warning",
            description: tableResult.error,
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error('Table initialization failed:', error);
        toast({
          title: "Database Error",
          description: "Could not initialize network devices table",
          variant: "destructive"
        });
      }
      
      // Always try to load devices regardless of table creation result
      await loadDevices();
    };
    initializeAndLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Remove loadDevices dependency to avoid infinite loop

  // Load devices from database with server-side pagination
  const loadDevices = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate pagination range
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with filters
      let query = supabase
        .from('basic_assets')
        .select('*', { count: 'exact' })
        .eq('category', 'NETWORK_DEVICE')
        .order('created_at', { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== 'all') {
        query = query.eq('device_type', typeFilter);
      }

      // Apply search filter
      if (searchTerm) {
        query = query.or(`location.ilike.%${searchTerm}%,ip_address.ilike.%${searchTerm}%,wifi_name.ilike.%${searchTerm}%`);
      }

      const { data, count, error } = await query;
        
      if (error) {
        console.error('Error loading network devices:', error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: `Database error: ${error.message}`,
          variant: "destructive"
        });
        setDevices([]);
        setTotalCount(0);
        return;
      }

      setDevices(data || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error('Error loading network devices:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách thiết bị mạng",
        variant: "destructive"
      });
      setDevices([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, typeFilter, searchTerm, toast]);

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
    if (selectedIds.size === devices.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(devices.map(d => d.id)));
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
            .from('basic_assets')
            .delete()
            .eq('id', id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting device ${id}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} thiết bị${errorCount > 0 ? `, ${errorCount} lỗi` : ''}`,
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: "Xóa thất bại",
          description: `Không thể xóa ${errorCount} thiết bị`,
          variant: "destructive"
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadDevices();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Có lỗi xảy ra khi xóa thiết bị",
        variant: "destructive"
      });
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      
      const deviceData = {
        ...formData,
        monthly_cost: formData.monthly_cost ? Number(formData.monthly_cost) : null,
        installation_date: formData.installation_date || null,
        updated_at: new Date().toISOString(),
      };

      if (editingDevice) {
        // Update existing device in database
        const { error } = await supabase
          .from('basic_assets')
          .update(deviceData)
          .eq('id', editingDevice.id);

        if (error) {
          throw error;
        }

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin thiết bị mạng đã được cập nhật",
        });
      } else {
        // Create new device in basic_assets with NETWORK_DEVICE category
        const { error } = await supabase
          .from('basic_assets')
          .insert([{
            ...deviceData,
            category: 'NETWORK_DEVICE', // Required for basic_assets table
            created_by: user.id,
          }]);

        if (error) {
          throw error;
        }

        toast({
          title: "Tạo thành công",
          description: "Thiết bị mạng mới đã được tạo",
        });
      }

      // Reload devices from database
      await loadDevices();

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving network device:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: "Không thể lưu thông tin thiết bị mạng",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (deviceId: string) => {
    try {
      const { error } = await supabase
        .from('basic_assets')
        .delete()
        .eq('id', deviceId);

      if (error) {
        throw error;
      }

      toast({
        title: "Xóa thành công",
        description: "Thiết bị mạng đã được xóa",
      });

      // Reload devices from database
      await loadDevices();
    } catch (error) {
      console.error('Error deleting network device:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa thiết bị mạng",
        variant: "destructive"
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (device?: NetworkDevice) => {
    if (device) {
      setEditingDevice(device);
      setFormData({
        location: device.location,
        ip_address: device.ip_address,
        admin_username: device.admin_username,
        admin_password: device.admin_password,
        wifi_name: device.wifi_name,
        wifi_password: device.wifi_password,
        isp_provider: device.isp_provider,
        service_package: device.service_package,
        device_type: device.device_type,
        status: device.status,
        monthly_cost: device.monthly_cost || 0,
        installation_date: device.installation_date || '',
        notes: device.notes || '',
      });
    } else {
      setEditingDevice(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingDevice(null);
    setFormData(defaultFormData);
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Đã sao chép",
      description: "Đã sao chép vào clipboard",
    });
  };

  // Note: Filtering is now done server-side in loadDevices()

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return statusOptions.find(opt => opt.value === status) || statusOptions[0];
  };

  const getDeviceTypeInfo = (type: string) => {
    return deviceTypeOptions.find(opt => opt.value === type) || deviceTypeOptions[deviceTypeOptions.length - 1];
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
          <h2 className="text-2xl font-bold">📡 Quản Lý Hạ Tầng Mạng</h2>
          <p className="text-muted-foreground">
            Quản lý thiết bị mạng, WiFi và nhà cung cấp dịch vụ Internet
          </p>
        </div>
        <HeaderActionButtonGroup>
          {can.addNetwork() && (
            <HeaderActionButton
              icon={Plus}
              onClick={() => handleOpenDialog()}
            >
              Thêm Thiết Bị
            </HeaderActionButton>
          )}
          <HeaderActionButton
            icon={showPasswords ? EyeOff : Eye}
            onClick={() => setShowPasswords(!showPasswords)}
          >
            {showPasswords ? 'Ẩn' : 'Hiện'} Passwords
          </HeaderActionButton>
          <HeaderActionButton
            icon={RefreshCw}
            onClick={() => loadDevices()}
          >
            Làm mới
          </HeaderActionButton>
          <TableActionButtons
            onExportCSV={() => exportCSV(devices)}
            onExportExcel={() => exportExcel(devices)}
            onExportJSON={() => exportJSON(devices)}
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
            searchPlaceholder="Tìm kiếm thiết bị (vị trí, IP, WiFi)..."
            filters={[
              { value: 'all', label: 'Tất cả trạng thái' },
              ...statusOptions.map(opt => ({ value: opt.value, label: opt.label }))
            ]}
            activeFilter={statusFilter}
            onFilterChange={setStatusFilter}
          />

          {/* Additional type filter */}
          <div className="mt-4">
            <Label htmlFor="type-filter">Loại thiết bị</Label>
            <select
              id="type-filter"
              title="Device type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md min-h-[44px] md:min-h-[40px]"
            >
              <option value="all">Tất cả loại thiết bị</option>
              {deviceTypeOptions.map(type => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Devices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Thiết Bị Mạng</CardTitle>
          <CardDescription>
            Hiển thị {devices.length} thiết bị (Trang {currentPage} / {totalPages} - Tổng: {totalCount})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Bulk Actions Toolbar */}
          <BulkActionToolbar
            selectedCount={selectedIds.size}
            totalCount={devices.length}
            allSelected={selectedIds.size === devices.length && devices.length > 0}
            onSelectAll={handleSelectAll}
            onBulkDelete={() => setShowBulkDeleteDialog(true)}
            itemName="thiết bị"
          />

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <ResizableTableHead
                    columnKey="checkbox"
                    width={columnWidths.checkbox}
                    minWidth={50}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'checkbox'}
                    className="w-[50px]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.size === devices.length && devices.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      aria-label="Select all devices"
                    />
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="location"
                    width={columnWidths.location}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'location'}
                  >
                    Vị trí
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="ip_address"
                    width={columnWidths.ip_address}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'ip_address'}
                  >
                    IP Address
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="wifi"
                    width={columnWidths.wifi}
                    minWidth={150}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'wifi'}
                  >
                    WiFi Info
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="isp"
                    width={columnWidths.isp}
                    minWidth={100}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'isp'}
                  >
                    ISP
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="device_type"
                    width={columnWidths.device_type}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'device_type'}
                  >
                    Loại thiết bị
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="status"
                    width={columnWidths.status}
                    minWidth={100}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'status'}
                  >
                    Trạng thái
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="cost"
                    width={columnWidths.cost}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'cost'}
                  >
                    Chi phí/tháng
                  </ResizableTableHead>
                  <ResizableTableHead
                    columnKey="actions"
                    width={columnWidths.actions}
                    minWidth={120}
                    onResizeStart={handleResizeStart}
                    isResizing={resizingColumn === 'actions'}
                  >
                    Thao tác
                  </ResizableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      Không có thiết bị nào được tìm thấy
                    </TableCell>
                  </TableRow>
                ) : (
                  devices.map((device) => {
                    const statusInfo = getStatusInfo(device.status);
                    const typeInfo = getDeviceTypeInfo(device.device_type);

                    return (
                      <TableRow key={device.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(device.id)}
                            onChange={() => handleSelectToggle(device.id)}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            aria-label={`Select ${device.location}`}
                          />
                        </TableCell>
                        <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{device.location}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-sm bg-muted px-2 py-1 rounded">
                            {device.ip_address}
                          </code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(device.ip_address)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Wifi className="h-3 w-3 text-blue-600" />
                            <span className="text-sm font-medium">{device.wifi_name}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(device.wifi_name)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                          {showPasswords && (
                            <div className="text-xs text-muted-foreground">
                              Pass: {device.wifi_password}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{device.isp_provider}</div>
                          <div className="text-xs text-muted-foreground">{device.service_package}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <span>{typeInfo.icon}</span>
                          {typeInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          {statusInfo.icon} {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {device.monthly_cost ? 
                            `${(device.monthly_cost / 1000000).toFixed(1)}M VND` : 
                            '-'
                          }
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {can.editNetwork() && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenDialog(device)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {can.deleteNetwork() && (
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
                                    Bạn có chắc chắn muốn xóa thiết bị "{device.location}"?
                                    Hành động này không thể hoàn tác.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(device.id)}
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
                  })
                )}
              </TableBody>
            </Table>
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
              Bạn có chắc chắn muốn xóa {selectedIds.size} thiết bị đã chọn?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete}>
              Xóa {selectedIds.size} thiết bị
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingDevice ? 'Sửa Thiết Bị Mạng' : 'Thêm Thiết Bị Mạng'}
            </DialogTitle>
            <DialogDescription>
              {editingDevice 
                ? 'Cập nhật thông tin thiết bị mạng' 
                : 'Thêm thiết bị mạng mới vào hệ thống'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="network">Cấu hình mạng</TabsTrigger>
                <TabsTrigger value="billing">Thanh toán & Ghi chú</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">Vị trí *</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="VD: Tầng 1 - Reception"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="device_type">Loại thiết bị *</Label>
                    <select
                      id="device_type"
                      value={formData.device_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, device_type: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {deviceTypeOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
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

                  <div>
                    <Label htmlFor="installation_date">Ngày lắp đặt</Label>
                    <Input
                      id="installation_date"
                      type="date"
                      value={formData.installation_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, installation_date: e.target.value }))}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="network" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ip_address">IP Address *</Label>
                    <Input
                      id="ip_address"
                      value={formData.ip_address}
                      onChange={(e) => setFormData(prev => ({ ...prev, ip_address: e.target.value }))}
                      placeholder="192.168.1.1"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="admin_username">Admin Username *</Label>
                    <Input
                      id="admin_username"
                      value={formData.admin_username}
                      onChange={(e) => setFormData(prev => ({ ...prev, admin_username: e.target.value }))}
                      placeholder="admin"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="admin_password">Admin Password *</Label>
                    <Input
                      id="admin_password"
                      type="password"
                      value={formData.admin_password}
                      onChange={(e) => setFormData(prev => ({ ...prev, admin_password: e.target.value }))}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="wifi_name">WiFi Name *</Label>
                    <Input
                      id="wifi_name"
                      value={formData.wifi_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, wifi_name: e.target.value }))}
                      placeholder="CompanyWiFi"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="wifi_password">WiFi Password *</Label>
                    <Input
                      id="wifi_password"
                      type="password"
                      value={formData.wifi_password}
                      onChange={(e) => setFormData(prev => ({ ...prev, wifi_password: e.target.value }))}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="isp_provider">Nhà mạng *</Label>
                    <select
                      id="isp_provider"
                      value={formData.isp_provider}
                      onChange={(e) => setFormData(prev => ({ ...prev, isp_provider: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      <option value="">Chọn nhà mạng...</option>
                      {ispProviders.map(isp => (
                        <option key={isp} value={isp}>
                          {isp}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="service_package">Gói dịch vụ</Label>
                  <Input
                    id="service_package"
                    value={formData.service_package}
                    onChange={(e) => setFormData(prev => ({ ...prev, service_package: e.target.value }))}
                    placeholder="VD: Fiber 500Mbps, Enterprise 1Gbps"
                  />
                </div>
              </TabsContent>

              <TabsContent value="billing" className="space-y-4">
                <div>
                  <Label htmlFor="monthly_cost">Chi phí hàng tháng (VND)</Label>
                  <Input
                    id="monthly_cost"
                    type="number"
                    min="0"
                    value={formData.monthly_cost}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      monthly_cost: parseInt(e.target.value) || 0 
                    }))}
                    placeholder="0"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Ghi chú</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={6}
                    placeholder="Ghi chú về thiết bị, cấu hình, lịch sử sự cố..."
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
                {editingDevice ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};