/**
 * 📡 Network Devices Manager - Complete CRUD Management
 *
 * Full CRUD operations for network infrastructure management
 *
 * Uses dedicated network_devices table with specialized fields:
 * - WiFi configuration, ISP details, Network config
 * - Profile linking (managed_by, employee_id)
 */

import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  HeaderActionButton,
  HeaderActionButtonGroup,
} from "@/components/ui/header-action-button";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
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
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Wifi,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  MapPin,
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
  status: "ACTIVE" | "MAINTENANCE" | "OFFLINE";
  monthly_cost?: number;
  installation_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

type FormData = Omit<
  NetworkDevice,
  "id" | "created_at" | "updated_at" | "created_by"
>;

const defaultFormData: FormData = {
  location: "",
  ip_address: "",
  admin_username: "",
  admin_password: "",
  wifi_name: "",
  wifi_password: "",
  isp_provider: "",
  service_package: "",
  device_type: "ROUTER",
  status: "ACTIVE",
  monthly_cost: 0,
  installation_date: "",
  notes: "",
};

const defaultDeviceTypeOptions = [
  { value: "ROUTER", label: "Router", icon: "📶" },
  { value: "SWITCH", label: "Switch", icon: "🔀" },
  { value: "ACCESS_POINT", label: "Access Point", icon: "📡" },
  { value: "MODEM", label: "Modem", icon: "📞" },
  { value: "FIREWALL", label: "Firewall", icon: "🛡️" },
  { value: "OTHER", label: "Other", icon: "🔧" },
];

const statusOptions = [
  {
    value: "ACTIVE",
    label: "Active",
    color: "bg-green-100 text-green-800",
    icon: "✅",
  },
  {
    value: "MAINTENANCE",
    label: "Maintenance",
    color: "bg-yellow-100 text-yellow-800",
    icon: "⚠️",
  },
  {
    value: "OFFLINE",
    label: "Offline",
    color: "bg-red-100 text-red-800",
    icon: "❌",
  },
];

const ispProviders = [
  "Viettel",
  "VNPT",
  "FPT",
  "CMC",
  "VTVCab",
  "SCTV",
  "Other",
];

// Column configurations for resizable table
const tableColumns = [
  { key: "checkbox", minWidth: 50, defaultWidth: 50 },
  { key: "location", minWidth: 120, defaultWidth: 150 },
  { key: "ip_address", minWidth: 120, defaultWidth: 140 },
  { key: "wifi", minWidth: 150, defaultWidth: 180 },
  { key: "isp", minWidth: 100, defaultWidth: 130 },
  { key: "device_type", minWidth: 120, defaultWidth: 150 },
  { key: "status", minWidth: 100, defaultWidth: 120 },
  { key: "cost", minWidth: 120, defaultWidth: 140 },
  { key: "actions", minWidth: 120, defaultWidth: 150 },
];

// Network devices table already created by migration
// No need for table creation code here

export const NetworkDevicesManager = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } =
    useResizableColumns({
      columns: tableColumns,
      storageKey: "network-devices-column-widths",
    });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: "network-devices",
    columns: [
      { key: "location", label: "Vị trí" },
      { key: "ip_address", label: "IP Address" },
      { key: "wifi_name", label: "Tên WiFi" },
      { key: "wifi_password", label: "Mật khẩu WiFi" },
      { key: "admin_username", label: "Admin Username" },
      { key: "isp_provider", label: "Nhà cung cấp" },
      { key: "service_package", label: "Gói dịch vụ" },
      { key: "device_type", label: "Loại thiết bị" },
      { key: "status", label: "Trạng thái" },
      {
        key: "monthly_cost",
        label: "Chi phí/tháng",
        format: formatters.currency,
      },
      {
        key: "installation_date",
        label: "Ngày lắp đặt",
        format: formatters.date,
      },
    ],
  });

  // State
  const [deviceTypeOptions, setDeviceTypeOptions] = useState(
    defaultDeviceTypeOptions,
  );
  const [devices, setDevices] = useState<NetworkDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<NetworkDevice | null>(
    null,
  );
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

  // Load devices on mount
  // Load devices and categories on mount
  useEffect(() => {
    loadDevices();
    fetchAppCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAppCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("app_categories")
        .select("code, name, icon")
        .eq("type", "NETWORK")
        .order("sort_order");

      if (error) {
        console.warn("Could not fetch app_categories for network", error);
        return;
      }

      if (data && data.length > 0) {
        const options = data.map((c) => ({
          value: c.code,
          label: c.name,
          icon: c.icon || "🔌",
        }));
        setDeviceTypeOptions(options);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Load devices from database with server-side pagination
  const loadDevices = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate pagination range
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with filters
      let query = supabase
        .from("network_devices")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== "all") {
        query = query.eq("device_type", typeFilter);
      }

      // Apply search filter
      if (searchTerm) {
        const safeSearch = searchTerm.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        query = query.or(
          `location.ilike."%${safeSearch}%",ip_address.ilike."%${safeSearch}%",wifi_name.ilike."%${safeSearch}%"`,
        );
      }

      const { data, count, error } = await query;

      if (error) {
        console.error("Error loading network devices:", error);
        toast({
          title: t("networkDevices.dataLoadError"),
          description: t("networkDevices.dbLoadErrorDesc", {
            message: error.message,
          }),
          variant: "destructive",
        });
        setDevices([]);
        setTotalCount(0);
        return;
      }

      setDevices(data || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error("Error loading network devices:", error);
      toast({
        title: t("networkDevices.dataLoadError"),
        description: t("networkDevices.loadErrorDesc"),
        variant: "destructive",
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
      setSelectedIds(new Set(devices.map((d) => d.id)));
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
            .from("network_devices")
            .delete()
            .eq("id", id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting device ${id}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: t("networkDevices.deleteSuccess"),
          description:
            t("networkDevices.deleteSuccessCount", { count: successCount }) +
            (errorCount > 0 ? `, ${errorCount} ${t("common.error")}` : ""),
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: t("networkDevices.deleteFailed"),
          description: t("networkDevices.deleteFailedCount", {
            count: errorCount,
          }),
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadDevices();
    } catch (error) {
      console.error("Bulk delete error:", error);
      toast({
        title: t("networkDevices.bulkDeleteError"),
        description: t("networkDevices.bulkDeleteErrorDesc"),
        variant: "destructive",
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
        monthly_cost: formData.monthly_cost
          ? Number(formData.monthly_cost)
          : null,
        installation_date: formData.installation_date || null,
        updated_at: new Date().toISOString(),
      };

      if (editingDevice) {
        // Update existing device in database
        const { error } = await supabase
          .from("network_devices")
          .update(deviceData)
          .eq("id", editingDevice.id);

        if (error) {
          throw error;
        }

        toast({
          title: t("networkDevices.updateSuccess"),
          description: t("networkDevices.updateSuccessDesc"),
        });
      } else {
        // Create new device in network_devices table
        const { error } = await supabase.from("network_devices").insert([
          {
            ...deviceData,
            created_by: user.id,
          },
        ]);

        if (error) {
          throw error;
        }

        toast({
          title: t("networkDevices.createSuccess"),
          description: t("networkDevices.createSuccessDesc"),
        });
      }

      // Reload devices from database
      await loadDevices();

      handleCloseDialog();
    } catch (error) {
      console.error("Error saving network device:", error);
      toast({
        title: t("networkDevices.saveError"),
        description: t("networkDevices.saveErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (deviceId: string) => {
    try {
      const { error } = await supabase
        .from("network_devices")
        .delete()
        .eq("id", deviceId);

      if (error) {
        throw error;
      }

      toast({
        title: t("networkDevices.deleteSuccess"),
        description: t("networkDevices.deleteSingleSuccessDesc"),
      });

      // Reload devices from database
      await loadDevices();
    } catch (error) {
      console.error("Error deleting network device:", error);
      toast({
        title: t("networkDevices.deleteFailed"),
        description: t("networkDevices.deleteSingleErrorDesc"),
        variant: "destructive",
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
        installation_date: device.installation_date || "",
        notes: device.notes || "",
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
      title: t("networkDevices.copied"),
      description: t("networkDevices.copiedDesc"),
    });
  };

  // Note: Filtering is now done server-side in loadDevices()

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return (
      statusOptions.find((opt) => opt.value === status) || statusOptions[0]
    );
  };

  const getDeviceTypeInfo = (type: string) => {
    return (
      deviceTypeOptions.find((opt) => opt.value === type) ||
      deviceTypeOptions[deviceTypeOptions.length - 1]
    );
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
      {/* Header with Action Buttons */}
      <div className="flex flex-col lg:flex-row justify-end items-start lg:items-center gap-4">
        <HeaderActionButtonGroup>
          {can.addNetwork() && (
            <HeaderActionButton icon={Plus} onClick={() => handleOpenDialog()}>
              {t("networkDevices.addBtn")}
            </HeaderActionButton>
          )}
          <HeaderActionButton
            icon={showPasswords ? EyeOff : Eye}
            onClick={() => setShowPasswords(!showPasswords)}
          >
            {showPasswords
              ? t("networkDevices.hidePasswords")
              : t("networkDevices.showPasswords")}
          </HeaderActionButton>
          <HeaderActionButton icon={RefreshCw} onClick={() => loadDevices()}>
            {t("networkDevices.refresh")}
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

      {/* Unified Main Card */}
      <Card className="border-t-4 border-t-primary/20 shadow-md">
        <CardHeader className="p-4 sm:p-6 space-y-4">
          <div className="space-y-4">
            <AssetTableHeader
              searchValue={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder={t("networkDevices.searchPlaceholder")}
              filters={[
                { value: "all", label: t("networkDevices.allStatuses") },
                ...statusOptions.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                })),
              ]}
              activeFilter={statusFilter}
              onFilterChange={setStatusFilter}
            />
            {/* Additional type filter */}
            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-md">
              <Label
                htmlFor="type-filter"
                className="text-sm font-medium whitespace-nowrap"
              >
                {t("networkDevices.deviceType")}
              </Label>
              <select
                id="type-filter"
                title="Device type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="flex-1 p-2 border border-gray-300 rounded-md text-sm bg-white"
              >
                <option value="all">
                  {t("networkDevices.selectAllDeviceTypes")}
                </option>
                {deviceTypeOptions.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-2">
              <span className="font-medium">
                {t("networkDevices.totalDevices", { count: totalCount })}
              </span>
              <span>
                (
                {t("networkDevices.pageText", {
                  current: currentPage,
                  total: totalPages,
                })}
                )
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="bg-slate-50/50 border-b px-4 py-2">
            <BulkActionToolbar
              selectedCount={selectedIds.size}
              totalCount={devices.length}
              allSelected={
                selectedIds.size === devices.length && devices.length > 0
              }
              onSelectAll={handleSelectAll}
              onBulkDelete={() => setShowBulkDeleteDialog(true)}
              itemName={t("networkDevices.deviceItem")}
            />
          </div>
          <div className="overflow-visible">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <ResizableTableHead
                      columnKey="checkbox"
                      width={columnWidths.checkbox}
                      minWidth={50}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "checkbox"}
                      className="w-[50px]"
                    >
                      <input
                        type="checkbox"
                        checked={
                          selectedIds.size === devices.length &&
                          devices.length > 0
                        }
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
                      isResizing={resizingColumn === "location"}
                    >
                      {t("networkDevices.columns.location")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="ip_address"
                      width={columnWidths.ip_address}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "ip_address"}
                    >
                      {t("networkDevices.columns.ipAddress")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="wifi"
                      width={columnWidths.wifi}
                      minWidth={150}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "wifi"}
                    >
                      {t("networkDevices.columns.wifiInfo")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="isp"
                      width={columnWidths.isp}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "isp"}
                    >
                      {t("networkDevices.columns.isp")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="device_type"
                      width={columnWidths.device_type}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "device_type"}
                    >
                      {t("networkDevices.columns.deviceType")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="status"
                      width={columnWidths.status}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "status"}
                    >
                      {t("networkDevices.columns.status")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="cost"
                      width={columnWidths.cost}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "cost"}
                    >
                      {t("networkDevices.columns.cost")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="actions"
                      width={columnWidths.actions}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "actions"}
                    >
                      {t("networkDevices.columns.actions")}
                    </ResizableTableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {devices.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="text-center py-8 text-muted-foreground"
                      >
                        {t("networkDevices.noDevicesFound")}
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
                              <span className="font-medium">
                                {device.location}
                              </span>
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
                                onClick={() =>
                                  copyToClipboard(device.ip_address)
                                }
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Wifi className="h-3 w-3 text-blue-600" />
                                <span className="text-sm font-medium">
                                  {device.wifi_name}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    copyToClipboard(device.wifi_name)
                                  }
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
                              <div className="font-medium">
                                {device.isp_provider}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {device.service_package}
                              </div>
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
                              {device.monthly_cost
                                ? `${(device.monthly_cost / 1000000).toFixed(1)}M VND`
                                : "-"}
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
                                    <Button size="sm" variant="outline">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        {t("networkDevices.confirmDelete")}
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        {t("networkDevices.confirmDeleteDesc", {
                                          location: device.location,
                                        })}
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>
                                        {t("networkDevices.cancel")}
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDelete(device.id)}
                                      >
                                        {t("networkDevices.delete")}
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
          </div>
        </CardContent>
      </Card>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("networkDevices.confirmBulkDelete")}</DialogTitle>
            <DialogDescription>
              {t("networkDevices.confirmBulkDeleteDesc", {
                count: selectedIds.size,
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowBulkDeleteDialog(false)}
            >
              {t("networkDevices.cancel")}
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete}>
              {t("networkDevices.deleteSelectedDevices", {
                count: selectedIds.size,
              })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingDevice
                ? t("networkDevices.editDeviceTitle")
                : t("networkDevices.addDeviceTitle")}
            </DialogTitle>
            <DialogDescription>
              {editingDevice
                ? t("networkDevices.updateDeviceDesc")
                : t("networkDevices.addDeviceDesc")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">
                  {t("networkDevices.tabBasic")}
                </TabsTrigger>
                <TabsTrigger value="network">
                  {t("networkDevices.tabNetwork")}
                </TabsTrigger>
                <TabsTrigger value="billing">
                  {t("networkDevices.tabBilling")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">
                      {t("networkDevices.locationRequired")}
                    </Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          location: e.target.value,
                        }))
                      }
                      placeholder={t("networkDevices.locationPlaceholder")}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="device_type">
                      {t("networkDevices.deviceTypeRequired")}
                    </Label>
                    <select
                      id="device_type"
                      value={formData.device_type}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          device_type: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {deviceTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="status">
                      {t("networkDevices.statusLabel")}
                    </Label>
                    <select
                      id="status"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          status: e.target.value as FormData["status"],
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="installation_date">
                      {t("networkDevices.installationDate")}
                    </Label>
                    <Input
                      id="installation_date"
                      type="date"
                      value={formData.installation_date}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          installation_date: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="network" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ip_address">
                      {t("networkDevices.ipAddressRequired")}
                    </Label>
                    <Input
                      id="ip_address"
                      value={formData.ip_address}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          ip_address: e.target.value,
                        }))
                      }
                      placeholder="192.168.1.1"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="admin_username">
                      {t("networkDevices.adminUsernameRequired")}
                    </Label>
                    <Input
                      id="admin_username"
                      value={formData.admin_username}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          admin_username: e.target.value,
                        }))
                      }
                      placeholder="admin"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="admin_password">
                      {t("networkDevices.adminPasswordRequired")}
                    </Label>
                    <Input
                      id="admin_password"
                      type="password"
                      value={formData.admin_password}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          admin_password: e.target.value,
                        }))
                      }
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="wifi_name">
                      {t("networkDevices.wifiNameRequired")}
                    </Label>
                    <Input
                      id="wifi_name"
                      value={formData.wifi_name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          wifi_name: e.target.value,
                        }))
                      }
                      placeholder="CompanyWiFi"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="wifi_password">
                      {t("networkDevices.wifiPasswordRequired")}
                    </Label>
                    <Input
                      id="wifi_password"
                      type="password"
                      value={formData.wifi_password}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          wifi_password: e.target.value,
                        }))
                      }
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="isp_provider">
                      {t("networkDevices.ispRequired")}
                    </Label>
                    <select
                      id="isp_provider"
                      value={formData.isp_provider}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          isp_provider: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      <option value="">{t("networkDevices.selectIsp")}</option>
                      {ispProviders.map((isp) => (
                        <option key={isp} value={isp}>
                          {isp}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="service_package">
                    {t("networkDevices.servicePackage")}
                  </Label>
                  <Input
                    id="service_package"
                    value={formData.service_package}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        service_package: e.target.value,
                      }))
                    }
                    placeholder={t("networkDevices.servicePackagePlaceholder")}
                  />
                </div>
              </TabsContent>

              <TabsContent value="billing" className="space-y-4">
                <div>
                  <Label htmlFor="monthly_cost">
                    {t("networkDevices.monthlyCost")}
                  </Label>
                  <Input
                    id="monthly_cost"
                    type="number"
                    min="0"
                    value={formData.monthly_cost}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        monthly_cost: parseInt(e.target.value) || 0,
                      }))
                    }
                    placeholder="0"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">{t("networkDevices.notes")}</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    rows={6}
                    placeholder={t("networkDevices.notesPlaceholder")}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
              >
                <X className="h-4 w-4 mr-2" />
                {t("networkDevices.cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingDevice
                  ? t("networkDevices.update")
                  : t("networkDevices.createNew")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
