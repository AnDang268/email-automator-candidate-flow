import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDebounce } from "@/hooks/use-debounce";
import { fetchHandoverData, generateBatchId } from "./resources/resourceUtils";
import { UserResourceDialog } from "./resources/UserResourceDialog";
import { UserResourceTableRow } from "./resources/UserResourceTableRow";
import { getPrintTheme } from "@/utils/printTheme";
const NEW_UI_CSS = `
.ur-page-container { 
  --bg: #FAFAFA; --bg2: #F4F4F5; --bg3: #FFFFFF;
  --b1: #E4E4E7; --b2: #D4D4D8; --b3: #A1A1AA;
  --tx1: #09090B; --tx2: #52525B; --tx3: #A1A1AA;
  --acc: #18181B;
  --blue: #DC2626; --blue-bg: #FEF2F2; --blue-bd: #FECACA; --blue-tx: #B91C1C;
  --grn: #16A34A; --grn-bg: #F0FDF4; --grn-bd: #BBF7D0; --grn-tx: #15803D;
  --amb: #D97706; --amb-bg: #FFFBEB; --amb-bd: #FDE68A; --amb-tx: #B45309;
  --red: #DC2626; --red-bg: #FEF2F2; --red-bd: #FECACA; --red-tx: #B91C1C;
  --purp: #7C3AED; --purp-bg: #F5F3FF; --purp-bd: #DDD6FE; --purp-tx: #6D28D9;
  --r: 6px; --r2: 8px; --r3: 10px;
  --font: var(--theme-font-family, inherit);
  --mono: 'JetBrains Mono', monospace;
  --shadow: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
  font-family: var(--font) !important;
  width: 100%;
}

.dark .ur-page-container {
  --bg: #09090B; --bg2: #18181B; --bg3: #27272A;
  --b1: #27272A; --b2: #3F3F46; --b3: #71717A;
  --tx1: #FAFAFA; --tx2: #A1A1AA; --tx3: #52525B;
  --acc: #FAFAFA;
  --blue-bg: #1E3A5F; --blue-bd: #1D4ED8; --blue-tx: #93C5FD;
  --grn-bg: #14532D; --grn-bd: #15803D; --grn-tx: #86EFAC;
  --amb-bg: #451A03; --amb-bd: #B45309; --amb-tx: #FCD34D;
  --red-bg: #450A0A; --red-bd: #B91C1C; --red-tx: #FCA5A5;
  --purp-bg: #2E1065; --purp-bd: #6D28D9; --purp-tx: #C4B5FD;
}

.ur-body { padding: 0; display: flex; flex-direction: column; gap: 12px; width: 100%; }

/* Stats */
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.stat-card { background: var(--bg3); border: 1px solid var(--b1); border-radius: var(--r2); padding: 12px; box-shadow: var(--shadow); }
.stat-label { font-size: 10px; color: var(--tx3); font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px; font-family: var(--font); }
.stat-val { font-size: 22px; font-weight: 700; color: var(--tx1); line-height: 1; margin-bottom: 2px; font-family: var(--font); }
.stat-sub { font-size: 10px; color: var(--tx3); }
.stat-val.green { color: var(--grn); }
.stat-val.amber { color: var(--amb); }
.stat-val.red { color: var(--red); }

/* Filter bar styling */
.filter-card { background: var(--bg3); border: 1px solid var(--b1); border-radius: var(--r2); padding: 8px 10px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; box-shadow: var(--shadow); }

/* Segment Control */
.seg-styled { 
  display: flex; 
  background: #f1f5f9; 
  border: 1px solid #e2e8f0; 
  border-radius: 6px; 
  padding: 2px; 
  gap: 2px; 
  align-items: center; 
  height: 32px; 
  box-sizing: border-box;
}
.seg-btn-styled { 
  padding: 4px 10px; 
  height: 26px;
  border-radius: 4px; 
  font-size: 10px; 
  font-weight: 600; 
  cursor: pointer; 
  border: none; 
  background: transparent !important; 
  color: #64748b !important; 
  transition: all 0.1s; 
  white-space: nowrap; 
  text-transform: uppercase; 
  letter-spacing: 0.3px; 
  display: flex;
  align-items: center;
  justify-content: center;
}
.seg-btn-styled:hover {
  color: #0f172a !important;
}
.seg-btn-styled.on { 
  background: #ffffff !important; 
  color: #0f172a !important; 
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); 
}

/* Row Styling */
.data-row-styled { display: grid; grid-template-columns: 50px 40px 140px 120px 1fr 110px 120px 100px 100px 120px; gap: 0; padding: 0 12px; min-height: 42px; align-items: center; border-bottom: 1px solid var(--b1); transition: background 0.07s; }
.data-row-styled:hover { background: var(--bg2); }
`;
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "./ui/button";
import {
  ResourceHandoverPrintTemplate,
  ResourceHandoverData,
} from "./ResourceHandoverPrintTemplate";
import { HandoverHistoryDialog } from "./HandoverHistoryDialog";
import { HandoverConfigDialog } from "./HandoverConfigDialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "./ui/dropdown-menu";
// Tabs removed (unused)
import {
  Search,
  Plus,
  Trash2,
  Users,
  Printer,
  Check,
  Link as LinkIcon,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  RefreshCw,
  FileText,
  ChevronsUpDown,
  Copy,
} from "lucide-react";
import TemplateSelectorDialog from "./TemplateSelectorDialog";
import { cn } from "../lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./ui/command";
import { supabase } from "../integrations/supabase/client";
import { useToast } from "../hooks/use-toast";
import { useAuth } from "../hooks/useAuth";
import { UserResource } from "@/types/user-resource";
import { BatchGroupComponent } from "./BatchGroupComponent";
import {
  fmtDate,
  daysUntilExp,
  isExpiredDate,
  isExpiringSoon,
  RESOURCE_TYPE_LABELS,
} from "./ResourceHelpers";

// Redundant import removed
// TEMPORARILY DISABLED: Causing bundling errors
import { ImportButton, ExportButton } from "./ImportExport";
import { userResourcesImportConfig } from "../config/unifiedImportConfigs";

// Constants Moved to Top for Hoisting Consistency
// Export Configuration
const userResourcesExportConfig = {
  tableName: "user_resources",
  columns: [
    "resource_type",
    "resource_name",
    "employee_id",
    "username",
    "password",
    "email_assigned",
    "status",
    "allocated_date",
    "expiry_date",
    "notes",
  ],
  filename: `user_resources_export_${new Date().toISOString().split("T")[0]}`,
};

// Types
export interface AllocationItem {
  id?: string;
  resource_id?: string;
  user_id?: string;
  resource_name: string;
  user_name?: string;
  allocated_date?: string;
  status?: string;
  type?: string;
  asset_id?: string;
  quantity?: number;
  resource_type?: string;
  details?: any;
  condition?: string;
  notes?: string;
  registered_email?: string;
}

const defaultFormData: any = {
  user_id: "",
  employee_id: "",
  related_asset_id: null,
  related_asset_ids: [],
  related_network_device_id: null,
  related_contract_id: null,
  resource_type: "HARDWARE_DEVICE",
  resource_name: "",
  resource_description: "",
  username: "",
  password: "",
  access_url: "",
  license_key: "",
  allocated_date: new Date().toISOString().split("T")[0],
  expiry_date: "",
  status: "ACTIVE",
  handover_status: "NOT_STARTED",
  handover_to_user_id: null,
  handover_date: "",
  handover_notes: "",
  notes: "",
  monthly_cost: 0,
  device_serial: "",
  sub_modules: "",
  condition: "Tốt",
  details: {},
  quantity: 1,
  unit_monthly_cost: 0,
  allocation_items: [],
  billing_cycle: "na",
  next_billing_date: "",
  purchase_price: 0,
  software_license_id: "",
  credential_vault_id: "",
  registered_email: "",
  mfa_enabled: false,
  mfa_method: "",
  recovery_contact: "",
  invoice_ref: "",
  vendor_name: "",
  apply_to_batch: false,
  receiver_confirmed: false,
  installed_on_asset: "",
  os_environment: "",
  physical_location: "",
  accessories: "",
};

// Options will be defined dynamically inside the component function

// Form data interface (Updated for new schema)
interface FormData {
  user_id: string;
  employee_id: string; // ✅ Added support for employee_id

  // Linked resources
  related_asset_id: string;
  related_asset_ids: string[]; // ✅ Multi-select support

  related_network_device_id: string;
  related_contract_id: string;

  resource_type:
    | "HARDWARE_DEVICE"
    | "EMAIL_ACCOUNT"
    | "SYSTEM_ACCESS"
    | "SOFTWARE_LICENSE"
    | "VPN_ACCESS"
    | "CLOUD_SERVICE"
    | "DATABASE_ACCESS"
    | "APPLICATION_ACCESS"
    | "OTHER";
  resource_name: string;
  resource_description: string;
  username: string; // ✅ Added username field
  password: string; // ✅ Added password field
  access_url: string;
  sub_modules?: string; // ✅ Support for multi-module names (comma separated)
  license_key: string;
  allocated_date: string;
  expiry_date: string;
  status: "ACTIVE" | "INACTIVE" | "EXPIRED" | "REVOKED" | "PENDING";
  handover_status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "NA";
  handover_to_user_id: string;
  handover_date: string;
  handover_notes: string;
  notes: string;
  condition: string; // ✅ Added support for condition

  // Optional fields to fix TS errors if used in UI
  it_support_contact?: string;
  documentation_url?: string;
  backup_contact?: string;
  device_serial?: string;
  software_version?: string;
  installation_date?: string;
  monthly_cost?: number; // Changed to number or string based on usage, likely string in Input
  annual_cost?: number;
  currency?: string;
  cost_center?: string;

  // Dynamic details
  details: Record<string, any>;
  quantity: number;
  unit_monthly_cost?: number; // Helper for UI calculation
  allocation_items: AllocationItem[]; // ✅ New field for multi-allocation

  // New schema fields
  billing_cycle: "monthly" | "yearly" | "one_time" | "na";
  next_billing_date: string;
  purchase_price: number;
  software_license_id: string;
  credential_vault_id: string;
  registered_email: string;
  mfa_enabled: boolean;
  mfa_method: string;
  recovery_contact: string;
  invoice_ref: string;
  vendor_name: string;
  receiver_confirmed: boolean;
  installed_on_asset: string;
  os_environment?: string;
  physical_location?: string;
  accessories?: string;

  // Batch assignment fields
  batch_id?: string;
  assigned_at?: string;
  it_name?: string;
  it_dept?: string;
  it_user_id?: string;
  sender_name?: string;
  sender_dept?: string;
  sender_user_id?: string;
  apply_to_batch?: boolean;

  // Budget integration
  budget_item_id?: string;
}

// Data structures moved to shared types or file top for consistency

export const UserResourcesManager = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { can } = usePermissions();

  const resourceTypeOptions = useMemo(
    () => [
      {
        label: t("userResources.types.HARDWARE_DEVICE", "Thiết bị"),
        value: "HARDWARE_DEVICE",
      },
      {
        label: t("userResources.types.EMAIL_ACCOUNT", "Tài khoản Email"),
        value: "EMAIL_ACCOUNT",
      },
      {
        label: t("userResources.types.SYSTEM_ACCESS", "Truy cập Hệ thống"),
        value: "SYSTEM_ACCESS",
      },
      {
        label: t("userResources.types.SOFTWARE_LICENSE", "License Phần mềm"),
        value: "SOFTWARE_LICENSE",
      },
      {
        label: t("userResources.types.VPN_ACCESS", "Truy cập VPN"),
        value: "VPN_ACCESS",
      },
      {
        label: t("userResources.types.CLOUD_SERVICE", "Dịch vụ Cloud"),
        value: "CLOUD_SERVICE",
      },
      {
        label: t("userResources.types.DATABASE_ACCESS", "Truy cập Database"),
        value: "DATABASE_ACCESS",
      },
      {
        label: t("userResources.types.APPLICATION_ACCESS", "Truy cập Ứng dụng"),
        value: "APPLICATION_ACCESS",
      },
      { label: t("userResources.types.OTHER", "Khác"), value: "OTHER" },
    ],
    [t],
  );

  const statusOptions = useMemo(
    () => [
      { label: t("userResources.statuses.ACTIVE", "Active"), value: "ACTIVE" },
      {
        label: t("userResources.statuses.INACTIVE", "Inactive"),
        value: "INACTIVE",
      },
      {
        label: t("userResources.statuses.EXPIRED", "Expired"),
        value: "EXPIRED",
      },
      {
        label: t("userResources.statuses.REVOKED", "Revoked"),
        value: "REVOKED",
      },
      {
        label: t("userResources.statuses.PENDING", "Pending"),
        value: "PENDING",
      },
    ],
    [t],
  );

  const handoverStatusOptions = useMemo(
    () => [
      {
        label: t("userResources.handovers.NOT_STARTED", "Chưa bắt đầu"),
        value: "NOT_STARTED",
      },
      {
        label: t("userResources.handovers.IN_PROGRESS", "Đang xử lý"),
        value: "IN_PROGRESS",
      },
      {
        label: t("userResources.handovers.COMPLETED", "Hoàn thành"),
        value: "COMPLETED",
      },
      { label: t("userResources.handovers.NA", "N/A"), value: "NA" },
    ],
    [t],
  );

  // State management
  const [resources, setResources] = useState<UserResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [statusFilter, _setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [allocationYearFilter, setAllocationYearFilter] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<
    "all" | "active" | "expiring" | "expired" | "handover"
  >("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<UserResource | null>(
    null,
  );
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [sortField, setSortField] = useState<string>("allocated_date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);
  const [globalStats, setGlobalStats] = useState({
    active: 0,
    expiring: 0,
    expired: 0,
    batches: 0,
  });
  const totalPages = Math.ceil(totalCount / pageSize);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  /* Handover States */
  const [showHandoverDialog, setShowHandoverDialog] = useState(false);
  const [showHandoverHistory, setShowHandoverHistory] = useState(false);
  const [showHandoverConfig, setShowHandoverConfig] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [printData, setPrintData] = useState<any>(null);
  const [handoverLink, setHandoverLink] = useState("");
  const [handoverLinks, setHandoverLinks] = useState<
    { label: string; url: string }[]
  >([]);

  // Template Selection for Signing
  const [showSignTemplateSelect, setShowSignTemplateSelect] = useState(false);
  const [selectedSignTemplate, setSelectedSignTemplate] = useState<string>("");
  const [signHrRepId, setSignHrRepId] = useState<string>("");
  const [signItRepId, setSignItRepId] = useState<string>("");
  const [signDelivererId, setSignDelivererId] = useState<string>("");
  const [pendingSignData, setPendingSignData] = useState<{
    employeeId: string;
    resources: any;
    batchId?: string;
    resourceId?: string;
    existingHandoverId?: string;
    isRecall?: boolean;
    recallReason?: string;
    recallDate?: string;
  } | null>(null);

  // Recall State
  const [showRecallDialog, setShowRecallDialog] = useState(false);
  const [recallingResources, setRecallingResources] = useState<UserResource[]>(
    [],
  );
  const [recallReason, setRecallReason] = useState("Nhân viên nghỉ việc");
  const [recallDate, setRecallDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = useState(false); // ✅ Added state for combobox
  const [expandedBatches, setExpandedBatches] = useState<Set<string>>(
    new Set(),
  );

  // Clone Batch State
  const [showCloneDialog, setShowCloneDialog] = useState(false);
  const [cloningBatchId, setCloningBatchId] = useState<string | null>(null);
  const [cloningResources, setCloningResources] = useState<UserResource[]>([]);
  const [cloneNewRecipientId, setCloneNewRecipientId] = useState("");
  const [cloneItDelivererId, setCloneItDelivererId] = useState("");
  const [cloneHrDelivererId, setCloneHrDelivererId] = useState("");
  const [cloneHandoverDate, setCloneHandoverDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [openCloneRecipientCombobox, setOpenCloneRecipientCombobox] =
    useState(false);
  const [cloneCreateSignLink, setCloneCreateSignLink] = useState(true);

  // Dropdown options state - MOVED TO TOP to fix ReferenceError
  const [profiles, setProfiles] = useState<
    Array<{ id: string; full_name: string; email: string; department: string }>
  >([]);
  const [employeesList, setEmployeesList] = useState<
    Array<{
      id: string;
      full_name: string;
      email: string;
      department: string;
      employee_code: string;
      position?: string;
    }>
  >([]);
  const [assets, setAssets] = useState<
    Array<{
      id: string;
      asset_name: string;
      asset_code: string;
      label_asset_code?: string;
      quantity: number;
      quantity_allocated: number;
      status: string;
      category: string;
      employee_id?: string;
      asset_class?: string;
      notes?: string;
      supplier?: string;
      purchase_price?: number;
    }>
  >([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);

  // Memoized representatives for defaults
  const itRep = useMemo(
    () => employeesList.find((e) => e.full_name === "Đặng Hoàng Ân"),
    [employeesList],
  );
  const hrRep = useMemo(
    () => employeesList.find((e) => e.full_name === "Trần Thúy Ngọc"),
    [employeesList],
  );

  // Template System State
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [templateSelectorContext, setTemplateSelectorContext] = useState<{
    employeeId: string;
    resourceIds: string[];
    initialData: Record<string, any>;
  } | null>(null);

  // Helper to format comprehensive notes from across tabs (excluding Cost)
  const formatResourceNotes = (item: UserResource): string => {
    const parts: string[] = [];

    // 1. Existing notes & description
    if (item.notes) parts.push(item.notes);
    if (
      item.resource_description &&
      item.resource_description !== item.resource_name
    ) {
      parts.push(`Mô tả: ${item.resource_description}`);
    }

    if (item.registered_email && item.registered_email !== item.username) {
      parts.push(`Email đăng ký: ${item.registered_email}`);
    }

    if (item.mfa_enabled) {
      let mfaLabel = `2FA: Bật`;
      if (item.mfa_method) mfaLabel += ` (${item.mfa_method})`;
      if (item.recovery_contact)
        mfaLabel += ` - Phục hồi: ${item.recovery_contact}`;
      parts.push(mfaLabel);
    }

    // 3. Technical & Location
    if (item.physical_location) parts.push(`Vị trí: ${item.physical_location}`);
    if (item.os_environment) parts.push(`HĐH/Cấu hình: ${item.os_environment}`);
    if (item.software_version)
      parts.push(`Phiên bản: ${item.software_version}`);
    if (item.device_serial && !item.related_asset_id)
      parts.push(`S/N: ${item.device_serial}`);
    if (item.installation_date)
      parts.push(`Ngày cài: ${fmtDate(item.installation_date)}`);

    // 4. Contact & Support
    if (item.it_support_contact)
      parts.push(`HT kỹ thuật: ${item.it_support_contact}`);
    if (item.documentation_url)
      parts.push(`Tài liệu: ${item.documentation_url}`);
    if (item.backup_contact) parts.push(`Liên hệ DP: ${item.backup_contact}`);

    // 5. Billing & Cost (if applicable)
    if (item.billing_cycle && item.billing_cycle !== "na") {
      const cycle =
        item.billing_cycle === "monthly"
          ? "Tháng"
          : item.billing_cycle === "yearly"
            ? "Năm"
            : "Một lần";
      parts.push(`Chu kỳ: ${cycle}`);
      if (item.next_billing_date)
        parts.push(`Hạn thanh toán: ${fmtDate(item.next_billing_date)}`);
      if (item.purchase_price)
        parts.push(`Chi phí: ${item.purchase_price.toLocaleString()} VND`);
    }

    // 6. Type specific details
    if (item.resource_type === "VPN_ACCESS" && item.details?.protocol) {
      parts.push(`Protocol: ${item.details.protocol}`);
      if (item.details.ip_whitelist)
        parts.push(`Whitelist: ${item.details.ip_whitelist}`);
    }

    // 7. Handover info
    if (item.handover_notes)
      parts.push(`Ghi chú bàn giao: ${item.handover_notes}`);

    return parts.join("\n");
  };

  const handlePrintFromTemplate = useCallback(
    (item: UserResource) => {
      setTemplateSelectorContext({
        employeeId: item.employee_id || item.user_id || "",
        resourceIds: [item.id],
        initialData: {
          ho_ten: item.profiles?.full_name || "",
          ma_nv: item.profiles?.employee_code || "",
          bo_phan: item.profiles?.department || "",
          vi_tri: item.profiles?.position || "",
          ten_tai_san: item.resource_name,
          loai_tai_san:
            RESOURCE_TYPE_LABELS[item.resource_type] || item.resource_type,
          ngay_ban_giao: fmtDate(item.allocated_date),
          so_luong: item.quantity || 1,
          tinh_trang: item.details?.condition || "Tốt",
          ghi_chu: formatResourceNotes(item),
        },
      });
      setShowTemplateSelector(true);
    },
    [employeesList, profiles],
  );

  const handlePrintBatchFromTemplate = useCallback(
    (batchId: string, batchResources: UserResource[]) => {
      const selectedBatchResources = batchResources.filter((r) =>
        selectedIds.has(r.id),
      );
      const targetResources =
        selectedBatchResources.length > 0
          ? selectedBatchResources
          : batchResources;
      if (targetResources.length === 0) return;

      const firstItem = targetResources[0];
      const itemsText = targetResources
        .map((r) => {
          const notes = formatResourceNotes(r);
          return `- ${r.resource_name} (${r.quantity || 1})${notes ? `\n  [Ghi chú: ${notes.replace(/\n/g, "; ")}]` : ""}`;
        })
        .join("\n");

      setTemplateSelectorContext({
        employeeId: firstItem.employee_id || firstItem.user_id || "",
        resourceIds: targetResources.map((r) => r.id),
        initialData: {
          ho_ten: firstItem.profiles?.full_name || "",
          ma_nv: firstItem.profiles?.employee_code || "",
          bo_phan: firstItem.profiles?.department || "",
          vi_tri: firstItem.profiles?.position || "",
          danh_sach_tai_san: itemsText,
          ngay_ban_giao: fmtDate(firstItem.allocated_date),
          ma_bien_ban: batchId,
          ghi_chu: `Tổng hợp ${targetResources.length} tài nguyên.`,
        },
      });
      setShowTemplateSelector(true);
    },
    [selectedIds],
  );

  const toggleBatch = useCallback((id: string) => {
    setExpandedBatches((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Signing Link states consolidated into Handover states

  // Signing Link states consolidated into Handover states

  // Load resources from database with server-side pagination
  const loadResources = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate pagination range
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      // TEMPORARY FIX: Load without JOINs first (until foreign keys are added)
      // TODO: Re-enable JOINs after foreign keys are created
      let query = supabase
        .from("user_resources")
        .select("*", { count: "exact" })
        .order("allocated_date", { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== "all") {
        query = query.eq("resource_type", typeFilter);
      }

      // Apply employee filter
      if (employeeFilter && employeeFilter !== "all") {
        // Search in both employee_id and user_id to be safe
        query = query.or(
          `employee_id.eq.${employeeFilter},user_id.eq.${employeeFilter}`,
        );
      }

      // TEMPORARY: Disable department filter (requires JOIN)
      // TODO: Re-enable after foreign keys are added
      // if (departmentFilter && departmentFilter !== 'all') {
      //   query = query.eq('profiles.department', departmentFilter);
      // }

      // Apply search filter (simple fields only, no JOINs)
      if (debouncedSearchTerm) {
        const safeSearch = debouncedSearchTerm.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        query = query.or(
          `resource_name.ilike."%${safeSearch}%",username.ilike."%${safeSearch}%",resource_description.ilike."%${safeSearch}%"`,
        );
      }

      // Apply allocation year filter
      if (allocationYearFilter && allocationYearFilter !== "all") {
        const startOfYear = `${allocationYearFilter}-01-01`;
        const endOfYear = `${allocationYearFilter}-12-31`;
        query = query
          .gte("allocated_date", startOfYear)
          .lte("allocated_date", endOfYear);
      }

      // Apply employee filter
      if (employeeFilter && employeeFilter !== "all") {
        query = query.eq("employee_id", employeeFilter);
      }

      // ─── PART 1: Fetch Global Stats for Filtered Set (No pagination) ───
      let statsQuery = supabase
        .from("user_resources")
        .select("status, expiry_date, batch_id");

      // Mirror the same filters to statsQuery
      if (statusFilter && statusFilter !== "all")
        statsQuery = statsQuery.eq("status", statusFilter);
      if (typeFilter && typeFilter !== "all")
        statsQuery = statsQuery.eq("resource_type", typeFilter);
      if (debouncedSearchTerm) {
        const safeSearch = debouncedSearchTerm.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        statsQuery = statsQuery.or(
          `resource_name.ilike."%${safeSearch}%",username.ilike."%${safeSearch}%",resource_description.ilike."%${safeSearch}%"`,
        );
      }
      if (allocationYearFilter && allocationYearFilter !== "all") {
        const start = `${allocationYearFilter}-01-01`;
        const end = `${allocationYearFilter}-12-31`;
        statsQuery = statsQuery
          .gte("allocated_date", start)
          .lte("allocated_date", end);
      }
      if (employeeFilter && employeeFilter !== "all")
        statsQuery = statsQuery.eq("employee_id", employeeFilter);

      const [{ data, count, error }, { data: allMatching }] = await Promise.all(
        [query, statsQuery],
      );

      if (error) {
        if (
          error.message.includes("does not exist") ||
          error.code === "PGRST204"
        ) {
          console.warn("User resources table does not exist yet.");
          setResources([]);
          setTotalCount(0);
          return;
        }

        console.error("Error loading user resources:", error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: `Không thể tải danh sách tài nguyên từ database: ${error.message} (Mã: ${error.code})`,
          variant: "destructive",
        });
        setResources([]);
        setTotalCount(0);
        return;
      }

      // Fetch employee info manually to join
      if (data && data.length > 0) {
        // Collect all IDs needed for lookup
        const userIds = [
          ...new Set(data.map((r) => r.user_id).filter(Boolean)),
        ];
        const employeeIds = [
          ...new Set(data.map((r) => r.employee_id).filter(Boolean)),
        ];

        // Fetch profiles (for user_id)
        let profilesMap = new Map();
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from("profiles")
            .select("id, full_name, email, department, position, employee_code")
            .in("id", userIds);
          profilesMap = new Map(profilesData?.map((p) => [p.id, p]) || []);
        }

        // Fetch employees (for employee_id)
        let employeesMap = new Map();
        if (employeeIds.length > 0) {
          const { data: employeesData } = await supabase
            .from("employees")
            .select("id, full_name, email, department, position, employee_code")
            .in("id", employeeIds);
          employeesMap = new Map(employeesData?.map((e) => [e.id, e]) || []);
        }

        const enrichedData = data.map((resource) => {
          // Prioritize linked employee, then profile
          let profileData = undefined;

          if (resource.employee_id && employeesMap.has(resource.employee_id)) {
            profileData = employeesMap.get(resource.employee_id);
          } else if (resource.user_id && profilesMap.has(resource.user_id)) {
            profileData = profilesMap.get(resource.user_id);
          }

          return {
            ...resource,
            profiles: profileData,
          };
        });

        setResources(enrichedData);
      } else {
        setResources(data || []);
      }
      setTotalCount(count || 0);

      // Update global stats
      if (allMatching) {
        setGlobalStats({
          active: allMatching.filter((r) => r.status === "ACTIVE").length,
          expiring: allMatching.filter((r) => isExpiringSoon(r.expiry_date))
            .length,
          expired: allMatching.filter((r) => isExpiredDate(r.expiry_date))
            .length,
          batches: new Set(allMatching.map((r) => r.batch_id).filter(Boolean))
            .size,
        });
      }
    } catch (error) {
      console.error("Error loading user resources:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Có lỗi xảy ra khi tải dữ liệu",
        variant: "destructive",
      });
      setResources([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    pageSize,
    statusFilter,
    typeFilter,
    departmentFilter,
    allocationYearFilter,
    employeeFilter,
    debouncedSearchTerm,
    toast,
  ]);

  // Load dropdown options for form
  const loadDropdownOptions = useCallback(async () => {
    try {
      // Load profiles (for backward compatibility and system users)
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email, department")
        .order("full_name");

      // Load employees (Source of truth for all staff)
      console.log("Fetching employees...");
      const { data: employeesData, error: empError } = await supabase
        .from("employees")
        .select(
          "id, full_name, email, department, employee_code, employment_status, position",
        )
        .order("full_name");

      // Load companies with error handling for missing table
      // Found 'company_info' in database screenshot
      const { data: companiesData, error: companiesError } = await supabase
        .from("company_info")
        .select("*")
        .order("company_name", { ascending: true });

      if (!companiesError) {
        setCompanies(companiesData || []);
        if (companiesData && companiesData.length > 0) {
          const defaultComp =
            companiesData.find((c: any) => c.is_default) || companiesData[0];
          setFormData((prev: any) => ({ ...prev, company_id: defaultComp.id }));
        }
      } else {
        console.warn("company_info table error:", companiesError.message);
      }

      if (empError) {
        console.error("Error fetching employees:", empError);
        toast({
          title: "Lỗi tải nhân viên",
          description: `Chi tiết: ${empError.message} (Code: ${empError.code})`,
          variant: "destructive",
        });
      }

      // Set default template if available
      if (!companiesError && companiesData && companiesData.length > 0) {
        const defaultComp =
          companiesData.find((c: any) => c.is_default) || companiesData[0];
        setSelectedSignTemplate(defaultComp.code || defaultComp.id);
      }

      console.log("Employees fetched:", (employeesData as any)?.length);
      // TEMPORARY DEBUG: Show count
      if (!empError && (!employeesData || employeesData.length === 0)) {
        toast({
          title: "Debug: Không tìm thấy nhân viên",
          description:
            "Query thành công nhưng trả về 0 bản ghi. Hãy kiểm tra lại dữ liệu trong bảng employees.",
          variant: "destructive",
        });
      }

      setEmployeesList(employeesData || []);

      // Load assets with comprehensive fields and availability filters
      const { data: assetsData } = await supabase
        .from("assets")
        .select(
          "id, asset_name, asset_code, label_asset_code, status, category, asset_class, quantity, quantity_allocated, notes, supplier, purchase_price, purchase_date, employee_id, seat_count, condition",
        )
        .in("status", [
          "ACTIVE",
          "Active",
          "IN_STOCK",
          "In Stock",
          "RESERVED",
          "Reserved",
          "AVAILABLE",
          "Available",
          "READY",
          "Ready",
        ])
        .order("asset_name");

      // Skip network devices and contracts fetching as they are currently unused in this view

      // Load budget items for current year
      const currentYear = new Date().getFullYear();
      const { data: budgetData } = await supabase
        .from("budget_items")
        .select("id, name, category, year")
        .eq("year", currentYear)
        .order("category");

      // Filter only available assets (consistency with AssetAssignmentWizard and BasicAssetsManager)
      const availableAssets = (assetsData || []).filter((a) => {
        const isSoftware = a.category?.toUpperCase() === "SOFTWARE";
        const quantity = Number(a.quantity || 1);
        const seatCount = a.seat_count !== null ? Number(a.seat_count) : null;
        const quantityAllocated = Number(a.quantity_allocated || 0);
        const employeeId = a.employee_id;

        // For hardware, it's available if employee_id is null OR quantity_allocated is 0 (last owner hasn't been cleared yet)
        if (!isSoftware && quantity === 1) {
          return !employeeId || employeeId === "" || quantityAllocated === 0;
        }

        // For bulk hardware
        if (!isSoftware && quantity > 1) {
          return quantityAllocated < quantity;
        }

        // For software
        if (isSoftware) {
          return (
            seatCount === null || quantityAllocated < (seatCount || quantity)
          );
        }

        return false;
      });

      setProfiles(profilesData || []);
      setAssets(availableAssets);
      setBudgetItems(budgetData || []);
    } catch (error: any) {
      console.error("Error loading dropdown options:", error);
      if (
        error.message?.includes('relation "employees" does not exist') ||
        error.code === "42P01"
      ) {
        toast({
          title: "Thiếu bảng dữ liệu",
          description:
            "Bảng 'employees' chưa được tạo. Vui lòng chạy migration '20251216000002_create_employees_table.sql'",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Lỗi tải dữ liệu tùy chọn",
          description:
            error.message || "Không thể tải danh sách nhân viên/tài sản",
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  // Load data on component mount
  useEffect(() => {
    loadResources();
    loadDropdownOptions();

    const handleBudgetUpdate = () => {
      loadDropdownOptions();
    };
    window.addEventListener("budget-categories-updated", handleBudgetUpdate);
    return () => {
      window.removeEventListener("budget-categories-updated", handleBudgetUpdate);
    };
  }, [loadResources, loadDropdownOptions]);

  // Reset pagination and selection when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [
    debouncedSearchTerm,
    statusFilter,
    typeFilter,
    departmentFilter,
    expiryFilter,
    allocationYearFilter,
    employeeFilter,
    activeTab,
  ]);

  const stats = useMemo(() => {
    return {
      total: totalCount,
      active: globalStats.active,
      expiring: globalStats.expiring,
      expired: globalStats.expired,
      batches: globalStats.batches,
    };
  }, [totalCount, globalStats]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc"); // Default to descending for new fields (like dates)
    }
  };

  // Apply client-side expiry & activeTab filter
  const filteredResourcesByExpiry = useMemo(() => {
    let filtered = resources;

    // Handle active tab
    if (activeTab === "handover") {
      filtered = filtered.filter(
        (r) =>
          r.handover_status === "IN_PROGRESS" ||
          r.handover_status === "COMPLETED",
      );
    } else if (activeTab === "active") {
      filtered = filtered.filter((r) => r.status === "ACTIVE" || !r.status);
    } else if (activeTab === "expiring") {
      filtered = filtered.filter(
        (r) => isExpiringSoon(r.expiry_date) || isExpiredDate(r.expiry_date),
      );
    } else if (activeTab === "expired") {
      filtered = filtered.filter((r) => isExpiredDate(r.expiry_date));
    }

    // Handle expiry filter
    if (expiryFilter !== "all") {
      filtered = filtered.filter((resource) => {
        if (expiryFilter === "expired")
          return isExpiredDate(resource.expiry_date);
        if (expiryFilter === "expiring_urgent") {
          const days = daysUntilExp(resource.expiry_date);
          return days !== null && days >= 0 && days <= 7;
        }
        if (expiryFilter === "expiring_soon")
          return isExpiringSoon(resource.expiry_date);
        return true;
      });
    }

    // Handle sorting
    filtered = [...filtered].sort((a, b) => {
      let valA: any = "";
      let valB: any = "";

      switch (sortField) {
        case "employee":
          valA = a.profiles?.full_name || "";
          valB = b.profiles?.full_name || "";
          break;
        case "employee_code":
          valA = a.profiles?.employee_code || "";
          valB = b.profiles?.employee_code || "";
          break;
        case "department":
          valA = a.profiles?.department || "";
          valB = b.profiles?.department || "";
          break;
        case "resource_name":
          valA = a.resource_name || "";
          valB = b.resource_name || "";
          break;
        case "status":
          valA = a.status || "";
          valB = b.status || "";
          break;
        case "allocated_date":
          valA = a.allocated_date || "";
          valB = b.allocated_date || "";
          break;
        case "expiry_date":
          valA = a.expiry_date || "";
          valB = b.expiry_date || "";
          break;
        default:
          valA = (a as any)[sortField] || "";
          valB = (b as any)[sortField] || "";
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [resources, expiryFilter, activeTab, sortField, sortOrder]);

  // Group by batch
  const groupedBatches = useMemo(() => {
    const groups: Record<string, UserResource[]> = {};
    const noBatch: UserResource[] = [];

    filteredResourcesByExpiry.forEach((r) => {
      if (r.batch_id) {
        if (!groups[r.batch_id]) groups[r.batch_id] = [];
        groups[r.batch_id].push(r);
      } else {
        noBatch.push(r);
      }
    });

    return { groups, noBatch };
  }, [filteredResourcesByExpiry]);

  // Compute flat list of display elements (batches and no-batch) for proper STT numbering
  const displayList = useMemo(() => {
    const list: (
      | { type: "batch"; batchId: string; resources: UserResource[] }
      | { type: "individual"; resource: UserResource }
    )[] = [];

    Object.entries(groupedBatches.groups).forEach(([bid, res]) => {
      list.push({ type: "batch", batchId: bid, resources: res });
    });

    groupedBatches.noBatch.forEach((item) => {
      list.push({ type: "individual", resource: item });
    });

    return list;
  }, [groupedBatches]);

  // Bulk selection handlers
  const handleSelectToggle = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (prev.size === filteredResourcesByExpiry.length) {
        return new Set();
      } else {
        return new Set(filteredResourcesByExpiry.map((r) => r.id));
      }
    });
  }, [filteredResourcesByExpiry]);

  // Bulk delete handler

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedIds.size === 0) return;
    setLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const updateData: any = {
        handover_status: newStatus,
        updated_at: new Date().toISOString(),
        updated_by: user?.id,
      };

      if (newStatus === "COMPLETED") {
        updateData.handover_date = new Date().toISOString().split("T")[0];
        updateData.receiver_confirmed = true;
        updateData.status = "ACTIVE";
      }

      const { error } = await supabase
        .from("user_resources")
        .update(updateData)
        .in("id", ids)
        .neq("status", "REVOKED");

      if (error) throw error;

      // Sync related assets if the resources are marked as COMPLETED
      if (newStatus === "COMPLETED") {
        const { data: updatedResources } = await supabase
          .from("user_resources")
          .select("id, related_asset_id, employee_id, status")
          .in("id", ids)
          .neq("status", "REVOKED");

        if (updatedResources && updatedResources.length > 0) {
          for (const res of updatedResources) {
            if (res.related_asset_id) {
              const { data: asset } = await supabase
                .from("assets")
                .select("id, category, quantity, status")
                .eq("id", res.related_asset_id)
                .single();

              if (asset) {
                const isSoftware = asset.category?.toUpperCase() === "SOFTWARE";
                const quantity = Number(asset.quantity || 1);

                if (!isSoftware && quantity === 1) {
                  await supabase
                    .from("assets")
                    .update({
                      employee_id: res.employee_id || null,
                      status: "ALLOCATED",
                      quantity_allocated: res.employee_id ? 1 : 0,
                    })
                    .eq("id", res.related_asset_id);
                } else {
                  const { data: allocations } = await supabase
                    .from("user_resources")
                    .select("quantity")
                    .eq("related_asset_id", res.related_asset_id)
                    .not("status", "eq", "REVOKED");

                  const totalAllocated = (allocations || []).reduce(
                    (sum, item) => sum + Number(item.quantity || 1),
                    0,
                  );

                  await supabase
                    .from("assets")
                    .update({ quantity_allocated: totalAllocated })
                    .eq("id", res.related_asset_id);
                }
              }
            }
          }
        }
      }

      toast({
        title: "Cập nhật hàng loạt thành công",
        description: `Đã cập nhật ${ids.length} tài nguyên thành ${newStatus === "COMPLETED" ? "Hoàn thành" : "Đang thực hiện"}.`,
      });

      await loadResources();
      await loadDropdownOptions();
      setSelectedIds(new Set());
    } catch (err: any) {
      toast({
        title: "Lỗi cập nhật",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      // ─── RELEASE ASSETS ───
      try {
        const resourcesToDelete = resources.filter((r) =>
          selectedIds.has(r.id),
        );
        for (const res of resourcesToDelete) {
          if (!res || !res.related_asset_id) continue;

          const { data: asset } = await supabase
            .from("assets")
            .select("id, category, quantity, status")
            .eq("id", res.related_asset_id)
            .single();

          if (asset) {
            if (
              asset.category?.toUpperCase() !== "SOFTWARE" &&
              (asset.quantity || 1) === 1
            ) {
              await supabase
                .from("assets")
                .update({ employee_id: null, status: "ACTIVE" })
                .eq("id", asset.id);
            }
          }
        }
      } catch (syncErr) {
        console.error("Bulk sync failed:", syncErr);
      }

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from("user_resources")
            .delete()
            .eq("id", id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting resource ${id}:`, error);
          errorCount++;
        }
      }

      // ─── FINAL RE-COUNT FOR MULTI-ASSETS ───
      try {
        const uniqueMultiAssetIds = new Set(
          resources
            .filter((r) => selectedIds.has(r.id) && r.related_asset_id)
            .map((r) => r.related_asset_id),
        );
        for (const assetId of uniqueMultiAssetIds) {
          const { data: allocations } = await supabase
            .from("user_resources")
            .select("quantity")
            .eq("related_asset_id", assetId)
            .not("status", "eq", "REVOKED");

          const totalAllocated = (allocations || []).reduce(
            (sum, item) => sum + Number(item.quantity || 1),
            0,
          );

          await supabase
            .from("assets")
            .update({ quantity_allocated: totalAllocated })
            .eq("id", assetId);
        }
      } catch (finalSyncErr) {
        console.error("Final bulk sync count failed:", finalSyncErr);
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} tài nguyên${errorCount > 0 ? `, ${errorCount} lỗi` : ""}`,
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: "Xóa thất bại",
          description: `Không thể xóa ${errorCount} tài nguyên`,
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadResources();
      await loadDropdownOptions();
    } catch (error) {
      console.error("Bulk delete error:", error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Có lỗi xảy ra khi xóa tài nguyên",
        variant: "destructive",
      });
    }
  };

  // ─── Resilient DB helpers ────────────────────────────────────────────────
  // Tries the full payload; if 400 (new columns missing pre-migration), strips
  // them and retries with only the original-schema columns that are guaranteed.
  // Updated to include ONLY columns that might genuinely be missing from legacy DBs
  // but are still sent by some parts of the frontend.
  const NEW_COLS = [
    "billing_cycle",
    "next_billing_date",
    "purchase_price",
    "software_license_id",
    "credential_vault_id",
    "registered_email",
    "mfa_enabled",
    "mfa_method",
    "recovery_contact",
    "invoice_ref",
    "vendor_name",
    "receiver_confirmed",
    "installed_on_asset",
    "os_environment",
    "physical_location",
    "it_support_contact",
    "backup_contact",
    "documentation_url",
    "device_serial",
    "software_version",
    "installation_date",
    "permissions",
    "budget_item_id",
    "it_name",
    "sender_name",
    "sender_dept",
    "it_dept",
    "it_user_id",
    "sender_user_id",
    "updated_by",
    "batch_id",
    "assigned_at",
    "recall_date",
    "recall_reason",
  ];

  const stripToCoreCols = (row: Record<string, unknown>) => {
    const stripped = { ...row };
    // DO NOT strip critical columns like user_id, employee_id, or details
    for (const col of NEW_COLS) delete stripped[col];
    return stripped;
  };

  const safeInsertUserResources = async (
    payload: Record<string, unknown>[],
  ) => {
    const { data, error } = await supabase
      .from("user_resources")
      .insert(payload)
      .select();
    if (error && (error as any).code === "PGRST204") {
      // PGRST204 = column not found; strip new cols and retry
      const { data: d2, error: e2 } = await supabase
        .from("user_resources")
        .insert(payload.map(stripToCoreCols))
        .select();
      return { data: d2, error: e2 ?? null };
    }
    if (
      error &&
      error.message?.includes("column") &&
      error.message?.includes("does not exist")
    ) {
      const { data: d2, error: e2 } = await supabase
        .from("user_resources")
        .insert(payload.map(stripToCoreCols))
        .select();
      return { data: d2, error: e2 ?? null };
    }
    return { data, error: error ?? null };
  };

  const safeUpdateUserResource = async (
    row: Record<string, unknown>,
    id: string,
  ) => {
    const { data, error } = await supabase
      .from("user_resources")
      .update(row)
      .eq("id", id)
      .select();
    if (error && (error as any).code === "PGRST204") {
      const { data: d2, error: e2 } = await supabase
        .from("user_resources")
        .update(stripToCoreCols(row))
        .eq("id", id)
        .select();
      return { data: d2, error: e2 ?? null };
    }
    if (
      error &&
      error.message?.includes("column") &&
      error.message?.includes("does not exist")
    ) {
      const { data: d2, error: e2 } = await supabase
        .from("user_resources")
        .update(stripToCoreCols(row))
        .eq("id", id)
        .select();
      return { data: d2, error: e2 ?? null };
    }
    return { data, error: error ?? null };
  };

  // Handle form submission
  const handleSubmit = async (
    e: React.FormEvent,
    shouldPrint: boolean = false,
  ) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      // Validate required fields (Employee/User is common)
      if (
        (!formData.employee_id || !formData.employee_id.trim()) &&
        (!formData.user_id || !formData.user_id.trim())
      ) {
        toast({
          title: "Lỗi nhập liệu",
          description: "Vui lòng chọn nhân viên",
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      // 1. Define Helper Function FIRST
      const constructResourceData = (
        name: string,
        type: string,
        qty: number = 1,
        assetId?: string | null,
        detailsOverride?: any,
        condition?: string,
        itemNotes?: string,
        batchId?: string,
        registeredEmailOverride?: string, // ✅ New parameter
      ) => {
        // Prepare dynamic details including displaced columns
        const mergedDetails = {
          ...formData.details,
          ...detailsOverride,
          condition: condition || "Tốt",
          monthly_cost: (formData.unit_monthly_cost || 0) * qty,
          cost_center: formData.cost_center?.trim() || null,
          employee_id_legacy: formData.employee_id?.trim() || null,

          // Technical & Access fields (Moved to details to avoid 400 errors)
          billing_cycle: formData.billing_cycle || "na",
          next_billing_date: formData.next_billing_date || null,
          purchase_price: formData.purchase_price || 0,
          software_license_id: formData.software_license_id || null,
          credential_vault_id: formData.credential_vault_id || null,
          registered_email:
            detailsOverride?.registered_email ||
            registeredEmailOverride ||
            formData.registered_email ||
            null,
          mfa_enabled:
            detailsOverride?.mfa_enabled !== undefined
              ? detailsOverride.mfa_enabled
              : formData.mfa_enabled || false,
          mfa_method:
            detailsOverride?.mfa_method || formData.mfa_method || null,
          recovery_contact:
            detailsOverride?.recovery_contact ||
            formData.recovery_contact ||
            null,
          invoice_ref: formData.invoice_ref || null,
          vendor_name:
            detailsOverride?.vendor_name || formData.vendor_name || null,
          installed_on_asset:
            detailsOverride?.installed_on_asset ||
            formData.installed_on_asset ||
            null,
          os_environment:
            detailsOverride?.os_environment || formData.os_environment || null,
          physical_location:
            detailsOverride?.physical_location ||
            formData.physical_location ||
            null,
          it_support_contact: formData.it_support_contact || null,
          backup_contact: formData.backup_contact || null,
          documentation_url: formData.documentation_url || null,
          device_serial: formData.device_serial || null,
          software_version: formData.software_version || null,
          installation_date: formData.installation_date || null,
          budget_item_id: formData.budget_item_id || null,
          sub_modules: formData.sub_modules || null,
          accessories:
            detailsOverride?.accessories ||
            formData.accessories ||
            formData.details?.accessories ||
            null,

          // Store denormalized info in details since columns were dropped
          _employee_name: undefined as string | undefined,
          _employee_dept: undefined as string | undefined,
          _employee_pos: undefined as string | null | undefined,
        };

        // Find the selected employee/user info (for details only)
        const selectedId =
          formData.employee_id?.trim() || formData.user_id?.trim() || null;
        let empName = "Unknown";
        let empDept = "Unknown";
        let empPos = null;

        if (selectedId) {
          const emp = employeesList.find((e) => e.id === selectedId);
          const prof = profiles.find((p) => p.id === selectedId);
          if (emp) {
            empName = emp.full_name || "Unknown";
            empDept = emp.department || "Unknown";
            empPos = emp.position || null;
          } else if (prof) {
            empName = prof.full_name || "Unknown";
            empDept = prof.department || "Unknown";
          }
        }

        // Populate employee info into details after lookup
        mergedDetails._employee_name = empName;
        mergedDetails._employee_dept = empDept;
        mergedDetails._employee_pos = empPos ?? undefined;

        const data: any = {
          // ── FK columns — must match their respective FK targets ───────────
          user_id: formData.user_id?.trim() || null,
          asset_id: assetId || formData.related_asset_id || null,
          related_asset_id: assetId || formData.related_asset_id || null,
          related_network_device_id: formData.related_network_device_id || null,
          related_contract_id: formData.related_contract_id || null,
          access_url:
            detailsOverride?.access_url || formData.access_url?.trim() || null,
          details: {
            ...mergedDetails,
            _source_id: selectedId,
            _selected_from: formData.employee_id ? "employees" : "profiles",
          },
          handover_to_user_id: formData.handover_to_user_id?.trim() || null,

          // employee_id: only include if it's actually from employees list (UUID)
          ...(formData.employee_id?.trim()
            ? { employee_id: formData.employee_id.trim() }
            : {}),

          // ── Shared columns ───────────────────────────────────────────────
          resource_type: type,
          resource_name: name.trim(),
          resource_description: formData.resource_description?.trim() || null,
          username:
            detailsOverride?.username || formData.username?.trim() || null,
          password:
            detailsOverride?.password || formData.password?.trim() || null,

          license_key: formData.license_key?.trim() || null,
          allocated_date:
            formData.allocated_date || new Date().toISOString().split("T")[0],
          expiry_date: formData.expiry_date || null,
          status: formData.status,
          handover_status:
            shouldPrint && formData.handover_status === "NOT_STARTED"
              ? "IN_PROGRESS"
              : formData.handover_status,
          handover_date:
            shouldPrint && !formData.handover_date
              ? new Date().toISOString().split("T")[0]
              : formData.handover_date || null,
          handover_notes: formData.handover_notes?.trim() || null,
          notes: itemNotes?.trim() || formData.notes?.trim() || null,

          quantity: qty,
          created_by: user!.id,

          // Batch info
          batch_id: batchId || formData.batch_id || null,
          assigned_at: formData.assigned_at || new Date().toISOString(),
          it_name: formData.it_name || null,
          it_dept: formData.it_dept || null,
          it_user_id: formData.it_user_id || null,
          sender_user_id: formData.sender_user_id || null,
          updated_by: user!.id,
        };
        return data;
      };

      // 2. Validate Single vs Multi
      // Prioritize allocation items if they exist (even if editing?? No, usually only for create.
      // But if user somehow populated list, we should respect it).
      const hasAllocationItems =
        formData.allocation_items && formData.allocation_items.length > 0;
      const isMultiAllocation = hasAllocationItems && !editingResource;

      if (!isMultiAllocation && !editingResource) {
        // Validation for Single Item Create
        if (!formData.resource_name || !formData.resource_name.trim()) {
          toast({
            title: "Lỗi nhập liệu",
            description: "Tên tài nguyên là bắt buộc",
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }

      let savedResources: UserResource[] = [];

      // 3. Execution Logic
      if (isMultiAllocation) {
        // CREATE MULTIPLE (Bulk Allocation)
        const batchId = formData.batch_id || (await generateNextBatchId());

        // ─── PART A: Prepare Module List ───
        const itemsToProcess = [...(formData.allocation_items || [])];

        // If sub_modules string is provided, split it and add as items
        if (formData.sub_modules && formData.sub_modules.trim()) {
          const moduleNames = formData.sub_modules
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean);
          moduleNames.forEach((mv) => {
            itemsToProcess.push({
              id: Math.random().toString(36).substr(2, 9),
              type: "CUSTOM", // Treat as custom so it doesn't try to link to a fixed asset ID
              resource_name: mv,
              quantity: 1,
              resource_type: formData.resource_type,
              details: {},
            });
          });
        }

        // ─── PART B: Auto-create Assets for CUSTOM items ───
        const finalPayload = [];
        for (const item of itemsToProcess) {
          let assetId = item.asset_id;

          if (item.type === "CUSTOM") {
            // Create in assets table first
            const assetCode = `AS-${new Date().getTime().toString().substr(-6)}-${Math.floor(Math.random() * 100)}`;
            const { data: newAsset, error: assetErr } = await supabase
              .from("assets")
              .insert([
                {
                  asset_name: item.resource_name,
                  asset_code: assetCode,
                  quantity:
                    item.quantity !== undefined && item.quantity !== null
                      ? item.quantity
                      : 1,
                  quantity_allocated: item.quantity,
                  status: "Allocated",
                  created_by: user.id,
                },
              ])
              .select()
              .single();

            if (!assetErr && newAsset) {
              assetId = newAsset.id;
              console.log("Auto-created asset:", assetId);
            } else {
              console.error("Failed to auto-create asset:", assetErr);
            }
          }

          finalPayload.push(
            constructResourceData(
              item.resource_name || formData.resource_name,
              item.resource_type || formData.resource_type,
              item.quantity,
              assetId,
              item.details,
              item.condition,
              item.notes,
              batchId,
              item.registered_email, // ✅ Pass the individual email
            ),
          );
        }

        const { data: insertedData, error: bulkError } =
          await safeInsertUserResources(finalPayload);
        if (bulkError) throw bulkError;
        savedResources = (insertedData as UserResource[]) || [];

        toast({
          title: "Cấp phát thành công",
          description: `Đã cấp phát ${finalPayload.length} tài nguyên cho nhân viên (Batch: ${batchId}).`,
        });
      } else if (editingResource) {
        // UPDATE EXISTING (Support Multi-Item Additions during Update)
        const itemsToProcess =
          formData.allocation_items && formData.allocation_items.length > 0
            ? formData.allocation_items
            : [{ ...formData, id: editingResource.id }];

        for (let i = 0; i < itemsToProcess.length; i++) {
          const item = itemsToProcess[i];
          const isMainRecord = i === 0 || item.id === editingResource.id;

          // For additional items, we link them to the main asset if it exists
          const detailsWithParent = {
            ...(item.details || {}),
            ...(isMainRecord
              ? {}
              : { installed_on_asset: formData.related_asset_id }),
          };

          const resourceData = constructResourceData(
            item.resource_name || formData.resource_name,
            item.resource_type || formData.resource_type,
            item.quantity || 1,
            item.asset_id || (isMainRecord ? formData.related_asset_id : null),
            detailsWithParent,
            item.condition || formData.condition,
            item.notes || formData.notes,
            formData.batch_id,
            item.registered_email || formData.registered_email,
          );

          if (isMainRecord) {
            // Update the main record
            resourceData.updated_by = user.id;
            delete resourceData.created_by;
            const { data: updatedData, error: updateError } =
              await safeUpdateUserResource(resourceData, editingResource.id);
            if (updateError) throw updateError;
            if (updatedData)
              savedResources.push(...(updatedData as UserResource[]));
          } else if (
            !item.id ||
            item.id.startsWith("0.") ||
            typeof item.id === "number"
          ) {
            // Insert NEW records for items added during edit (those without a real DB ID)
            const { data: insertedData, error: insertError } =
              await safeInsertUserResources([resourceData]);
            if (insertError) throw insertError;
            if (insertedData)
              savedResources.push(...(insertedData as UserResource[]));
          }
        }

        toast({
          title: "Cập nhật thành công",
          description:
            savedResources.length > 1
              ? `Đã cập nhật tài nguyên và thêm ${savedResources.length - 1} mục mới.`
              : "Thông tin tài nguyên đã được cập nhật",
        });

        // ─── BATCH UPDATE (If requested) ───
        if (formData.apply_to_batch && formData.batch_id) {
          const batchUpdateData: any = {
            handover_status: formData.handover_status,
            handover_date: formData.handover_date,
            receiver_confirmed: formData.receiver_confirmed,
            updated_at: new Date().toISOString(),
            updated_by: user?.id,
          };

          const { error: batchError } = await supabase
            .from("user_resources")
            .update(batchUpdateData)
            .eq("batch_id", formData.batch_id);

          if (batchError) {
            console.error("Batch update error:", batchError);
          } else {
            console.log(`Sync completed for batch ${formData.batch_id}`);
          }
        }
      } else {
        // CREATE SINGLE (Legacy/Fallback)
        const batchId = formData.batch_id || (await generateNextBatchId());

        const resourceData = constructResourceData(
          formData.resource_name,
          formData.resource_type,
          formData.quantity || 1,
          formData.related_asset_id,
          formData.details,
          formData.condition,
          formData.notes,
          batchId,
          formData.registered_email,
        );

        const { data: insertedData, error: singleError } =
          await safeInsertUserResources([resourceData]);
        if (singleError) throw singleError;
        savedResources = (insertedData as UserResource[]) || [];

        toast({
          title: "Tạo mới thành công",
          description: "Tài nguyên mới đã được thêm vào hệ thống",
        });
      }

      // ─── PART D: Synchronization with Assets Table ───
      try {
        const resourcesToSync =
          savedResources.length > 0 ? savedResources : [editingResource];
        for (const res of resourcesToSync) {
          if (!res || !res.related_asset_id) continue;

          // Find asset info
          const { data: asset } = await supabase
            .from("assets")
            .select("id, category, quantity, quantity_allocated, status")
            .eq("id", res.related_asset_id)
            .single();

          if (!asset) continue;

          const isSoftware = asset.category?.toUpperCase() === "SOFTWARE";
          const quantity = Number(asset.quantity || 1);

          if (!isSoftware && quantity === 1) {
            // Hardware - Single item: Bind employee_id
            await supabase
              .from("assets")
              .update({
                employee_id: res.employee_id || null, // Could be null if unassigned
                status: res.status === "ACTIVE" ? "ALLOCATED" : asset.status,
                quantity_allocated: res.employee_id ? 1 : 0,
              })
              .eq("id", res.related_asset_id);
          } else {
            // Multi-item / Software: Update quantity_allocated
            // Fetch fresh allocations from user_resources to sum quantities
            const { data: allocations } = await supabase
              .from("user_resources")
              .select("quantity")
              .eq("related_asset_id", res.related_asset_id)
              .not("status", "eq", "REVOKED"); // Only count active allocations

            const totalAllocated = (allocations || []).reduce(
              (sum, item) => sum + Number(item.quantity || 1),
              0,
            );

            await supabase
              .from("assets")
              .update({ quantity_allocated: totalAllocated })
              .eq("id", res.related_asset_id);
          }
        }
      } catch (syncErr) {
        console.error("Asset sync failed:", syncErr);
      }

      await loadResources();
      await loadDropdownOptions();

      // If print was requested, trigger it before closing dialog
      if (shouldPrint && savedResources.length > 0) {
        const printData = await prepareHandoverData(savedResources);
        if (printData) {
          setPrintData(printData);
          setShowPrintDialog(true);
        }
      }

      handleCloseDialog();
    } catch (error) {
      console.error("Error saving user resource:", error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description:
          error instanceof Error
            ? error.message
            : "Không thể lưu thông tin tài nguyên",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateBatchStatus = useCallback(
    async (batchId: string, newStatus: string) => {
      try {
        setLoading(true);
        const updateData: any = {
          handover_status: newStatus,
          updated_at: new Date().toISOString(),
          updated_by: user?.id,
        };

        if (newStatus === "COMPLETED") {
          updateData.handover_date = new Date().toISOString().split("T")[0];
          updateData.receiver_confirmed = true;
          updateData.status = "ACTIVE";
        }

        const { error } = await supabase
          .from("user_resources")
          .update(updateData)
          .eq("batch_id", batchId)
          .neq("status", "REVOKED");

        if (error) throw error;

        // Sync related assets if the batch is marked as COMPLETED
        if (newStatus === "COMPLETED") {
          const { data: batchResources } = await supabase
            .from("user_resources")
            .select("id, related_asset_id, employee_id, status")
            .eq("batch_id", batchId)
            .neq("status", "REVOKED");

          if (batchResources && batchResources.length > 0) {
            for (const res of batchResources) {
              if (res.related_asset_id) {
                const { data: asset } = await supabase
                  .from("assets")
                  .select("id, category, quantity, status")
                  .eq("id", res.related_asset_id)
                  .single();

                if (asset) {
                  const isSoftware =
                    asset.category?.toUpperCase() === "SOFTWARE";
                  const quantity = Number(asset.quantity || 1);

                  if (!isSoftware && quantity === 1) {
                    await supabase
                      .from("assets")
                      .update({
                        employee_id: res.employee_id || null,
                        status: "ALLOCATED",
                        quantity_allocated: res.employee_id ? 1 : 0,
                      })
                      .eq("id", res.related_asset_id);
                  } else {
                    const { data: allocations } = await supabase
                      .from("user_resources")
                      .select("quantity")
                      .eq("related_asset_id", res.related_asset_id)
                      .not("status", "eq", "REVOKED");

                    const totalAllocated = (allocations || []).reduce(
                      (sum, item) => sum + Number(item.quantity || 1),
                      0,
                    );

                    await supabase
                      .from("assets")
                      .update({ quantity_allocated: totalAllocated })
                      .eq("id", res.related_asset_id);
                  }
                }
              }
            }
          }
        }

        toast({
          title: "Cập nhật thành công",
          description: `Đã cập nhật trạng thái đợt ${batchId} thành ${newStatus === "COMPLETED" ? "Hoàn thành" : "Đang thực hiện"}.`,
        });

        await loadResources();
        await loadDropdownOptions();
      } catch (error) {
        console.error("Error updating batch status:", error);
        toast({
          title: "Lỗi cập nhật",
          description: "Không thể cập nhật trạng thái đợt bàn giao",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    },
    [user, supabase, loadResources, toast],
  );

  // Handle delete
  const handleDelete = useCallback(
    async (resourceId: string) => {
      try {
        // Fetch resource first to know what to release
        const { data: resource } = await supabase
          .from("user_resources")
          .select("*")
          .eq("id", resourceId)
          .single();

        const { error } = await supabase
          .from("user_resources")
          .delete()
          .eq("id", resourceId);

        if (error) throw error;

        // Release asset
        if (resource?.related_asset_id) {
          const { data: asset } = await supabase
            .from("assets")
            .select(
              "id, category, quantity, quantity_allocated, employee_id, status",
            )
            .eq("id", resource.related_asset_id)
            .single();

          if (asset) {
            if (
              asset.category?.toUpperCase() !== "SOFTWARE" &&
              (asset.quantity || 1) === 1
            ) {
              await supabase
                .from("assets")
                .update({
                  employee_id: null,
                  status: "ACTIVE",
                  quantity_allocated: 0,
                })
                .eq("id", asset.id);
              // Sync for multi-item or software
              const { data: allocations } = await supabase
                .from("user_resources")
                .select("quantity")
                .eq("related_asset_id", asset.id)
                .not("status", "eq", "REVOKED");

              const totalAllocated = (allocations || []).reduce(
                (sum, item) => sum + Number(item.quantity || 1),
                0,
              );

              await supabase
                .from("assets")
                .update({
                  quantity_allocated: totalAllocated,
                  employee_id: totalAllocated === 0 ? null : asset.employee_id,
                  status: totalAllocated === 0 ? "ACTIVE" : asset.status,
                })
                .eq("id", asset.id);
            }
          }
        }

        toast({
          title: "Xóa thành công",
          description: "Tài nguyên đã được xóa khỏi hệ thống",
        });

        await loadResources();
        await loadDropdownOptions();
      } catch (error) {
        console.error("Error deleting user resource:", error);
        toast({
          title: "Lỗi xóa dữ liệu",
          description: "Không thể xóa tài nguyên",
          variant: "destructive",
        });
      }
    },
    [loadResources, toast],
  );

  // Unused handler removed

  // Handle dialog open
  const handleOpenDialog = useCallback(
    (resource?: UserResource) => {
      if (resource) {
        setEditingResource(resource);
        setFormData({
          ...defaultFormData, // Ensure all default fields are present
          user_id: resource.user_id || "",
          employee_id: resource.employee_id || "",
          related_asset_id: resource.related_asset_id || "",
          // If resource has related_asset_ids (array), use it. If not, default to []
          related_asset_ids: (resource as any).related_asset_ids || [],
          related_network_device_id: resource.related_network_device_id || "",
          related_contract_id: resource.related_contract_id || "",
          resource_type: resource.resource_type || "SOFTWARE_LICENSE",
          resource_name: resource.resource_name || "",
          resource_description: resource.resource_description || "",
          username: resource.username || "",
          password: resource.password || "",
          access_url: resource.access_url || "",
          license_key: resource.license_key || "",
          allocated_date: resource.allocated_date || "",
          expiry_date: resource.expiry_date || "",
          status: resource.status || "ACTIVE",
          handover_status: resource.handover_status || "NOT_STARTED",
          handover_to_user_id: resource.handover_to_user_id || "",
          handover_date: resource.handover_date || "",
          handover_notes: resource.handover_notes || "",
          notes: resource.notes || "",
          quantity: resource.quantity ?? 1,
          condition: resource.details?.condition || "Tốt",
          details: resource.details || {},
          // Prevent batch detach on update
          physical_location: resource.physical_location || "",

          // Batch info
          batch_id: resource.batch_id || "",
          assigned_at: resource.assigned_at || "",

          // New schema fields mappings
          billing_cycle: resource.billing_cycle || "na",
          next_billing_date: resource.next_billing_date || "",
          purchase_price: resource.purchase_price || 0,
          software_license_id: resource.software_license_id || "",
          credential_vault_id: resource.credential_vault_id || "",
          registered_email: resource.registered_email || "",
          mfa_enabled: resource.mfa_enabled || false,
          mfa_method: resource.mfa_method || "None",
          recovery_contact: resource.recovery_contact || "",
          invoice_ref: resource.invoice_ref || "",
          vendor_name: resource.vendor_name || "",
          receiver_confirmed: resource.receiver_confirmed || false,
          installed_on_asset: resource.installed_on_asset || "",
          os_environment:
            resource.os_environment ||
            (resource.details as any)?.os_environment ||
            "",
          sub_modules:
            resource.details?.sub_modules ||
            (resource as any).sub_modules ||
            "",
          accessories: (resource.details as any)?.accessories || "",

          // Access & Technical from resource or details
          it_support_contact:
            resource.it_support_contact ||
            (resource.details as any)?.it_support_contact ||
            "",
          backup_contact:
            resource.backup_contact ||
            (resource.details as any)?.backup_contact ||
            "",
          documentation_url:
            resource.documentation_url ||
            (resource.details as any)?.documentation_url ||
            "",
          device_serial:
            resource.device_serial ||
            (resource.details as any)?.device_serial ||
            "",
          software_version:
            resource.software_version ||
            (resource.details as any)?.software_version ||
            "",
          installation_date:
            resource.installation_date ||
            (resource.details as any)?.installation_date ||
            "",

          // Populate reps if missing
          it_user_id: resource.it_user_id || itRep?.id || "",
          sender_user_id: resource.sender_user_id || hrRep?.id || "",
          it_name: resource.it_name || itRep?.full_name || "",
          sender_name: resource.sender_name || hrRep?.full_name || "",
          it_dept: resource.it_dept || itRep?.department || "",
          sender_dept: resource.sender_dept || hrRep?.department || "Nhân sự",

          // Load allocation items for editing (initial list contains current resource)
          allocation_items: [
            {
              id: resource.id,
              resource_name: resource.resource_name,
              asset_id: resource.related_asset_id,
              resource_type: resource.resource_type,
              details: {
                ...(resource.details || {}),
                os_environment:
                  resource.os_environment ||
                  (resource.details as any)?.os_environment ||
                  "",
                accessories: (resource.details as any)?.accessories || "",
              },
            },
          ],
        });
      } else {
        setEditingResource(null);
        setFormData({
          ...defaultFormData,
          it_user_id: itRep?.id || "",
          sender_user_id: hrRep?.id || "",
          it_name: itRep?.full_name || "",
          sender_name: hrRep?.full_name || "",
          it_dept: itRep?.department || "",
          sender_dept: hrRep?.department || "Nhân sự",
        });
      }
      setIsDialogOpen(true);
    },
    [itRep, hrRep],
  );

  // Auto-open edit dialog if URL has ?editId=...
  useEffect(() => {
    const editId = searchParams.get("editId");
    if (editId) {
      const openTarget = async () => {
        const found = resources.find((r) => r.id === editId);
        if (found) {
          handleOpenDialog(found);
        } else {
          const { data, error } = await supabase
            .from("user_resources")
            .select("*")
            .eq("id", editId)
            .maybeSingle();
          if (data && !error) {
            handleOpenDialog(data);
          }
        }
      };
      openTarget();
    }
  }, [searchParams, resources, handleOpenDialog]);

  // Handlers for Select changes to work with both ID types
  // handleEmployeeSelect removed

  const handleAppendToBatch = useCallback(
    (batchId: string, resources: UserResource[]) => {
      if (!resources || resources.length === 0) return;
      const firstResource = resources[0];

      setEditingResource(null); // Open as CREATE mode

      setFormData({
        ...defaultFormData,
        user_id: firstResource.user_id || "",
        employee_id: firstResource.employee_id || "",
        batch_id: batchId, // Lock to target batch
        allocated_date: firstResource.allocated_date
          ? new Date(firstResource.allocated_date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0], // Match date

        // Keep original sender/receiver details
        it_user_id: firstResource.it_user_id || itRep?.id || "",
        sender_user_id: firstResource.sender_user_id || hrRep?.id || "",
        it_name: firstResource.it_name || itRep?.full_name || "",
        sender_name: firstResource.sender_name || hrRep?.full_name || "",
        it_dept: firstResource.it_dept || itRep?.department || "",
        sender_dept:
          firstResource.sender_dept || hrRep?.department || "Nhân sự",
      });

      setIsDialogOpen(true);
    },
    [itRep, hrRep],
  );

  const handleRecoverResource = useCallback((resource: UserResource) => {
    setRecallingResources([resource]);
    setRecallReason("Nhân viên nghỉ việc");
    setRecallDate(new Date().toISOString().split("T")[0]);
    setShowRecallDialog(true);
  }, []);

  const handleBatchRecall = useCallback(
    (batchResources: UserResource[]) => {
      const selectedBatchResources = batchResources.filter((r) =>
        selectedIds.has(r.id),
      );
      const targetResources =
        selectedBatchResources.length > 0
          ? selectedBatchResources
          : batchResources;
      setRecallingResources(targetResources);
      setRecallReason("Nhân viên nghỉ việc");
      setRecallDate(new Date().toISOString().split("T")[0]);
      setShowRecallDialog(true);
    },
    [selectedIds],
  );

  const handleConfirmRecall = async () => {
    if (recallingResources.length === 0) return;
    setSaving(true);
    try {
      const dateStr = fmtDate(recallDate);

      const results = [];
      for (const resource of recallingResources) {
        const newNote =
          `[Thu hồi ${dateStr}] Lý do: ${recallReason}` +
          (resource.notes ? `\n--- Ghi chú cũ ---\n${resource.notes}` : "");

        const { error } = await supabase
          .from("user_resources")
          .update({
            status: "REVOKED",
            handover_status: "NA",
            notes: newNote,
            recall_date: recallDate,
            recall_reason: recallReason,
            updated_at: new Date().toISOString(),
          })
          .eq("id", resource.id);

        if (error) throw error;

        // ─── RELEASE ASSET ───
        if (resource.related_asset_id) {
          const { data: assetInfo } = await supabase
            .from("assets")
            .select(
              "id, category, quantity, quantity_allocated, employee_id, status",
            )
            .eq("id", resource.related_asset_id)
            .single();

          if (assetInfo) {
            if (
              assetInfo.category?.toUpperCase() !== "SOFTWARE" &&
              (assetInfo.quantity || 1) === 1
            ) {
              await supabase
                .from("assets")
                .update({
                  employee_id: null,
                  status: "ACTIVE",
                  quantity_allocated: 0,
                })
                .eq("id", assetInfo.id);
            } else {
              // Decrement / Sync for multi-item or software
              const { data: allocations } = await supabase
                .from("user_resources")
                .select("quantity")
                .eq("related_asset_id", assetInfo.id)
                .not("status", "eq", "REVOKED");

              const totalAllocated = (allocations || []).reduce(
                (sum, item) => sum + Number(item.quantity || 1),
                0,
              );

              await supabase
                .from("assets")
                .update({
                  quantity_allocated: totalAllocated,
                  employee_id:
                    totalAllocated === 0 ? null : assetInfo.employee_id,
                  status: totalAllocated === 0 ? "ACTIVE" : assetInfo.status,
                })
                .eq("id", assetInfo.id);
            }
          }
        }

        results.push(resource.resource_name);
      }

      toast({
        title: "Thu hồi thành công",
        description:
          recallingResources.length === 1
            ? `Đã thu hồi tài nguyên: ${results[0]}`
            : `Đã thu hồi ${recallingResources.length} tài nguyên trong đợt này.`,
      });

      await loadResources();
      await loadDropdownOptions();

      // Print handling for the first one or consolidated?
      // For now, let's keep existing print logic for single/multiple
      const recalledDataList = recallingResources.map(
        (r) => ({ ...r, status: "REVOKED" }) as UserResource,
      );
      const printData = await prepareHandoverData(recalledDataList);

      if (printData) {
        setPrintData({
          ...printData,
          isRecall: true,
          recallReason,
          recallDate,
        });
        setShowPrintDialog(true);
      }
    } catch (error) {
      console.error("Error recalling resources:", error);
      toast({
        title: "Lỗi thu hồi",
        description: "Không thể thu hồi một hoặc nhiều tài nguyên.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
      setShowRecallDialog(false);
      setRecallingResources([]);
    }
  };

  const handleCreateRecallSigningLink = async () => {
    if (recallingResources.length === 0 || !recallReason.trim()) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập lý do thu hồi.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const dateStr = fmtDate(recallDate);
      const firstResource = recallingResources[0];
      const employeeId =
        firstResource.employee_id || firstResource.user_id || "";

      // 1. Mark resources as REVOKED first
      for (const resource of recallingResources) {
        const newNote =
          `[Thu hồi ${dateStr}] Lý do: ${recallReason}` +
          (resource.notes ? `\n--- Ghi chú cũ ---\n${resource.notes}` : "");

        const { error: updateError } = await supabase
          .from("user_resources")
          .update({
            status: "REVOKED",
            handover_status: "NA",
            notes: newNote,
            recall_date: recallDate,
            recall_reason: recallReason,
            updated_at: new Date().toISOString(),
          })
          .eq("id", resource.id);

        if (updateError) throw updateError;

        // ─── RELEASE ASSET ───
        if (resource.related_asset_id) {
          const { data: assetInfo } = await supabase
            .from("assets")
            .select(
              "id, category, quantity, quantity_allocated, employee_id, status",
            )
            .eq("id", resource.related_asset_id)
            .single();

          if (assetInfo) {
            if (
              assetInfo.category?.toUpperCase() !== "SOFTWARE" &&
              (assetInfo.quantity || 1) === 1
            ) {
              await supabase
                .from("assets")
                .update({ employee_id: null, status: "ACTIVE" })
                .eq("id", assetInfo.id);
            } else {
              // Decrement quantity_allocated
              const { data: allocations } = await supabase
                .from("user_resources")
                .select("quantity")
                .eq("related_asset_id", assetInfo.id)
                .not("status", "eq", "REVOKED");

              const remainingCount = (allocations || []).reduce(
                (sum, item) => sum + Number(item.quantity || 1),
                0,
              );

              await supabase
                .from("assets")
                .update({
                  quantity_allocated: remainingCount,
                  employee_id:
                    remainingCount === 0 ? null : assetInfo.employee_id,
                  status: remainingCount === 0 ? "ACTIVE" : assetInfo.status,
                })
                .eq("id", assetInfo.id);
            }
          }
        }
      }

      // Reload resources and dropdown state to reflect release instantly
      await loadResources();
      await loadDropdownOptions();

      // 2. Prepare data for Signing
      const recalledDataList = recallingResources.map(
        (r) => ({ ...r, status: "REVOKED" }) as UserResource,
      );
      const handoverData = await prepareHandoverData(recalledDataList);

      if (!handoverData) {
        toast({
          title: "Lỗi dữ liệu",
          description: "Không thể chuẩn bị dữ liệu biên bản.",
          variant: "destructive",
        });
        return;
      }

      // Check if there is an existing PENDING recall handover for this batch/resource
      const { data: existingHandover } = await supabase
        .from("asset_handovers")
        .select("id, token")
        .eq("status", "PENDING")
        .eq("is_recall", true)
        .eq("batch_id", firstResource.batch_id || "")
        .maybeSingle();

      setPendingSignData({
        employeeId,
        resources: handoverData,
        resourceId:
          recallingResources.length === 1 ? firstResource.id : undefined,
        batchId: firstResource.batch_id || undefined,
        isRecall: true,
        recallReason,
        recallDate,
        existingHandoverId: existingHandover?.token,
      });

      setSelectedSignTemplate("KTT");
      setSignHrRepId(hrRep?.id || "");
      setSignItRepId(itRep?.id || "");
      setSignDelivererId(itRep?.id || hrRep?.id || "");
      setShowRecallDialog(false);
      setShowSignTemplateSelect(true);
    } catch (error: any) {
      console.error("Error creating recall signing link:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tạo link ký online.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // HANDOVER DUPLICATION & CLONING HANDLERS
  // ==========================================
  const handleOpenCloneDialog = useCallback(
    (batchId: string | null, resources: UserResource[]) => {
      setCloningBatchId(batchId);
      setCloningResources(resources);

      const firstItem = resources[0];
      setCloneNewRecipientId(""); // Must choose a new recipient

      // Default deliverers to original values if present, otherwise fallback to itRep/hrRep
      setCloneItDelivererId(firstItem?.it_user_id || itRep?.id || "");
      setCloneHrDelivererId(firstItem?.sender_user_id || hrRep?.id || "");
      setCloneHandoverDate(new Date().toISOString().split("T")[0]);
      setCloneCreateSignLink(true);
      setShowCloneDialog(true);
    },
    [itRep, hrRep],
  );

  const handleConfirmCloneBatch = async () => {
    if (!cloneNewRecipientId) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng chọn nhân viên nhận bàn giao mới.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      // Find selected employee
      const newRecipient = employeesList.find(
        (e) => e.id === cloneNewRecipientId,
      );
      if (!newRecipient) {
        toast({
          title: "Lỗi dữ liệu",
          description: "Không tìm thấy thông tin nhân viên nhận.",
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      const itDeliverer = employeesList.find(
        (e) => e.id === cloneItDelivererId,
      );
      const hrDeliverer = employeesList.find(
        (e) => e.id === cloneHrDelivererId,
      );

      // Generate new batch ID (checks both user_resources and asset_handovers)
      const newBatchId = await generateNextBatchId();

      // Find old employee for cleanup comparison
      const firstOldItem = cloningResources[0];
      const oldRecipient = firstOldItem
        ? employeesList.find(
            (e) =>
              e.id === firstOldItem.employee_id ||
              (e as any).user_id === firstOldItem.user_id,
          )
        : null;

      // Prepare list of new resources to insert
      const newResourcesToInsert = cloningResources.map((original) => {
        const originalDetails = original.details || {};

        // Strip ALL old signature and old recipient trace properties
        const cleanDetails: Record<string, any> = { ...originalDetails };
        delete cleanDetails.signature_url;
        delete cleanDetails.signature_data;
        delete cleanDetails.signed_at;
        delete cleanDetails.signed;
        delete cleanDetails.digital_signature;
        delete cleanDetails.token;
        delete cleanDetails.handover_id;
        delete cleanDetails.receiver_signature;
        delete cleanDetails.deliverer_signature;
        delete cleanDetails.employee_id_legacy;

        // If registered_email in details belongs to old employee, update with new recipient email
        if (
          oldRecipient?.email &&
          cleanDetails.registered_email === oldRecipient.email
        ) {
          cleanDetails.registered_email = newRecipient.email || null;
        }

        const mergedDetails = {
          ...cleanDetails,
          condition: originalDetails.condition || "Tốt",
          _employee_name: newRecipient.full_name,
          _employee_dept: newRecipient.department,
          _employee_pos: newRecipient.position || null,
          _source_id: cloneNewRecipientId,
          _selected_from: "employees",
        };

        // Clean notes of any automated signing stamps (e.g., "[2026-09-28] Đã ký nhận bàn giao.")
        let cleanedNotes = original.notes || null;
        if (cleanedNotes) {
          cleanedNotes = cleanedNotes
            .replace(/\\n\[\d{4}-\d{2}-\d{2}\] Đã ký nhận bàn giao\./g, "")
            .replace(/\[\d{4}-\d{2}-\d{2}\] Đã ký nhận bàn giao\./g, "")
            .trim();
          if (cleanedNotes === "") cleanedNotes = null;
        }

        // Check if username was the old recipient's email/username
        let newUsername = original.username || null;
        if (
          oldRecipient?.email &&
          original.username === oldRecipient.email &&
          newRecipient.email
        ) {
          newUsername = newRecipient.email;
        }

        const clonedResource: any = {
          employee_id: cloneNewRecipientId,
          user_id: (newRecipient as any).user_id || null,

          resource_type: original.resource_type,
          resource_name: original.resource_name,
          resource_description: original.resource_description || null,
          username: newUsername,
          password: original.password || null,
          license_key: original.license_key || null,
          quantity: original.quantity || 1,
          details: mergedDetails,

          related_asset_id: original.related_asset_id || null,
          related_network_device_id: original.related_network_device_id || null,
          related_contract_id: original.related_contract_id || null,
          access_url: original.access_url || null,

          batch_id: newBatchId,
          allocated_date: cloneHandoverDate,
          handover_date: cloneHandoverDate,
          handover_notes: null,
          notes: cleanedNotes,

          status: "ACTIVE",
          handover_status: "NOT_STARTED", // Fresh state so new recipient can sign
          receiver_confirmed: false,

          it_user_id: cloneItDelivererId || null,
          it_name: itDeliverer?.full_name || "",
          it_dept: itDeliverer?.department || "IT",

          sender_user_id: cloneHrDelivererId || null,
          sender_name: hrDeliverer?.full_name || "",
          sender_dept: hrDeliverer?.department || "Nhân sự",

          recall_date: null,
          recall_reason: null,

          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        return clonedResource;
      });

      // Insert into database
      const { error: insertError } = await supabase
        .from("user_resources")
        .insert(newResourcesToInsert);

      if (insertError) throw insertError;

      // Update related assets if physical
      const hardwareAssetsToUpdate = cloningResources.filter(
        (r) => r.resource_type === "HARDWARE_DEVICE" && r.related_asset_id,
      );

      if (hardwareAssetsToUpdate.length > 0) {
        const assetIds = hardwareAssetsToUpdate.map(
          (r) => r.related_asset_id as string,
        );
        const { error: updateAssetsError } = await supabase
          .from("assets")
          .update({
            employee_id: cloneNewRecipientId,
            status: "ALLOCATED",
            quantity_allocated: 1,
          })
          .in("id", assetIds);

        if (updateAssetsError) {
          console.warn(
            "Failed to update related assets during cloning:",
            updateAssetsError,
          );
        }
      }

      toast({
        title: "Nhân bản thành công",
        description: `Đã tạo đợt bàn giao mới ${newBatchId} cho ${newRecipient.full_name} với ${newResourcesToInsert.length} tài nguyên. Trạng thái: Chờ ký nhận.`,
      });

      setShowCloneDialog(false);
      await loadResources();

      // If user chose to create signing link immediately
      if (cloneCreateSignLink) {
        setTimeout(() => {
          handleCreateBatchSigningLink(newBatchId);
        }, 300);
      }
    } catch (error: any) {
      console.error("Error cloning batch:", error);
      toast({
        title: "Lỗi nhân bản",
        description: error.message || "Không thể nhân bản đợt bàn giao này.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Print handover form

  // Print functionality (uses current page resources)
  const handlePrintList = () => {
    const theme = getPrintTheme();
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    // Sort resources by employee name for grouping
    const sortedResources = [...resources].sort((a, b) => {
      const nameA = a.profiles?.full_name || "";
      const nameB = b.profiles?.full_name || "";
      return nameA.localeCompare(nameB);
    });

    const totalCount = sortedResources.length;
    let currentEmployeeId = "";
    const tableRows = sortedResources
      .map((resource) => {
        const empId =
          resource.profiles?.employee_code || resource.user_id || "unknown";
        const empName = resource.profiles?.full_name || "N/A";
        const dept = resource.profiles?.department || "N/A";

        let groupHeader = "";
        if (empId !== currentEmployeeId) {
          currentEmployeeId = empId;
          groupHeader = `
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="8" style="padding: 8px 10px; border: 1px solid #1e293b; text-align: left;">
              Nhân viên: ${empName} (${empId}) - Phòng ban: ${dept}
            </td>
          </tr>
        `;
        }

        const typeLabel =
          resourceTypeOptions.find((t) => t.value === resource.resource_type)
            ?.label || resource.resource_type;
        const statusLabel =
          statusOptions.find((s) => s.value === resource.status)?.label ||
          resource.status;
        const allocatedDate = resource.allocated_date
          ? new Date(resource.allocated_date).toLocaleDateString("vi-VN")
          : "---";
        const expiryDate = resource.expiry_date
          ? new Date(resource.expiry_date).toLocaleDateString("vi-VN")
          : "Không có";

        // Build extra info for the resource name cell (Access, Technical, Notes)
        let extraInfoHtml = "";

        // Access Info
        if (
          resource.registered_email ||
          (resource.username && resource.resource_type !== "EMAIL_ACCOUNT")
        ) {
          extraInfoHtml +=
            '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; border-top: 1px solid #efefef; padding-top: 2px;">';
          if (resource.registered_email)
            extraInfoHtml += `<span style="font-size: 8pt; color: #3b82f6;">📧 ${resource.registered_email}</span>`;
          if (resource.username && resource.resource_type !== "EMAIL_ACCOUNT")
            extraInfoHtml += `<span style="font-size: 8pt; color: #64748b;">👤 ${resource.username}</span>`;
          extraInfoHtml += "</div>";
        }

        // Technical Info
        if (resource.device_serial || resource.license_key) {
          extraInfoHtml +=
            '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px;">';
          if (resource.device_serial)
            extraInfoHtml += `<span style="font-size: 8pt; color: #0d9488;">🔢 SN: ${resource.device_serial}</span>`;
          if (resource.license_key)
            extraInfoHtml += `<span style="font-size: 8pt; color: #7c3aed; font-family: monospace; background: #f5f3ff; padding: 0 2px;">🔑 ${resource.license_key}</span>`;
          extraInfoHtml += "</div>";
        }

        // Notes
        if (resource.notes) {
          extraInfoHtml += `<div style="font-size: 8pt; color: #71717a; font-style: italic; margin-top: 4px; border-top: 1px dotted #e4e4e7; padding-top: 2px;">📝 ${resource.notes}</div>`;
        }

        return `
        ${groupHeader}
        <tr>
          <td style="text-align: center;">${resource.profiles?.employee_code || "---"}</td>
          <td>${empName}</td>
          <td>${dept}</td>
          <td>${typeLabel}</td>
          <td>
            <div style="font-weight: 700; color: #1f2937;">${resource.resource_name}</div>
            ${extraInfoHtml}
          </td>
          <td class="status ${resource.status.toLowerCase()}">${statusLabel}</td>
          <td style="text-align: center;">${allocatedDate}</td>
          <td style="text-align: center;">${expiryDate}</td>
        </tr>
      `;
      })
      .join("");

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Danh sách Tài nguyên Người dùng</title>
          ${theme.fontLink}
          <style>
            @page {
              size: landscape;
              margin: 10mm 15mm 15mm 15mm;
            }
            body { 
              font-family: ${theme.fontFamily}; 
              color: #0f172a; 
              margin: 0; 
              padding: 0; 
              font-size: ${theme.sizes.body};
              line-height: 1.3;
            }
            /* Header */
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              border-bottom: 1.5px solid #1e293b;
              padding-bottom: 5px;
              margin-bottom: 15px;
            }
            .header-company {
              font-weight: bold;
              font-size: ${theme.sizes.subtitle};
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .header-doc {
              text-align: right;
              font-size: ${theme.sizes.small};
              color: #475569;
              font-style: italic;
            }
            
            h1 { 
              text-align: center; 
              font-size: ${theme.sizes.title}; 
              margin: 15px 0 10px 0;
              text-transform: uppercase;
              font-weight: bold;
              letter-spacing: 0.5px;
            }
            
            .meta-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 12px;
              font-size: ${theme.sizes.subtitle};
              font-style: italic;
              color: #334155;
            }
            
            /* Table */
            table { 
              width: 100%; 
              border-collapse: collapse; 
              table-layout: fixed; 
              border: 1px solid #1e293b;
            }
            th, td { 
              border: 1px solid #1e293b; 
              padding: 6px 8px; 
              text-align: left; 
              word-wrap: break-word; 
              vertical-align: middle;
            }
            th { 
              background-color: #f1f5f9; 
              font-weight: bold; 
              text-align: center;
              font-size: ${theme.sizes.tableHeader};
            }
            td {
              font-size: ${theme.sizes.tableCell};
            }
            
            /* Status Badges */
            .status { 
              font-weight: bold;
              text-align: center;
            }
            .active { color: #15803d; }
            .inactive { color: #b91c1c; }
            .expired { color: #b91c1c; }
            .pending { color: #b45309; }
            
            /* Footer */
            .footer {
              margin-top: 25px;
              text-align: center;
              font-size: ${theme.sizes.footer};
              font-style: italic;
              color: #475569;
              border-top: 1px dashed #cbd5e1;
              padding-top: 6px;
            }
            
            /* Print Specifics */
            @media print {
              body { margin: 0; }
              thead { display: table-header-group; }
              tr { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-company">CÔNG TY TNHH KIÊN THÀNH TÍN</div>
            <div class="header-doc">Hệ thống quản lý tài sản & nhân sự</div>
          </div>
          
          <h1>DANH SÁCH TÀI NGUYÊN NGƯỜI DÙNG</h1>
          
          <div class="meta-info">
            <div><strong>Ngày in:</strong> ${new Date().toLocaleDateString("vi-VN")}</div>
            <div><strong>Tổng số:</strong> ${totalCount} tài nguyên</div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th style="width: 8%;">Mã NV</th>
                <th style="width: 15%;">Tên nhân viên</th>
                <th style="width: 15%;">Phòng ban</th>
                <th style="width: 12%;">Loại tài nguyên</th>
                <th style="width: 24%;">Tên tài nguyên</th>
                <th style="width: 8%;">Trạng thái</th>
                <th style="width: 9%;">Ngày cấp</th>
                <th style="width: 9%;">Ngày hết hạn</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
          
          <div class="footer">
             Tài liệu nội bộ - In từ Hệ thống
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };
  // Helper to prepare data for Print or Digital Signature
  const prepareHandoverData = async (
    resourceOrResources: UserResource | UserResource[],
  ): Promise<ResourceHandoverData | null> => {
    return await fetchHandoverData(
      resourceOrResources,
      employeesList,
      supabase,
      formatResourceNotes,
    );
  };

  // Create signing link for a specific batch (Added for Grouping Feature)
  const handleCreateBatchSigningLink = useCallback(
    async (batchId: string) => {
      try {
        const batchResourcesList = resources.filter(
          (r) => r.batch_id === batchId,
        );
        if (batchResourcesList.length === 0) {
          toast({
            title: "Lỗi",
            description: "Không tìm thấy tài nguyên trong đợt này.",
            variant: "destructive",
          });
          return;
        }

        const selectedBatchResources = batchResourcesList.filter((r) =>
          selectedIds.has(r.id),
        );
        const baseTargetResources =
          selectedBatchResources.length > 0
            ? selectedBatchResources
            : batchResourcesList;

        const targetEmployeeId =
          baseTargetResources[0]?.employee_id ||
          baseTargetResources[0]?.user_id;

        // Fetch all signed handovers for this batch to find out which resources are ACTUALLY signed for this employee
        let signedQuery = supabase
          .from("asset_handovers")
          .select("resources, employee_id")
          .eq("batch_id", batchId)
          .eq("status", "SIGNED");

        if (targetEmployeeId) {
          signedQuery = signedQuery.eq("employee_id", targetEmployeeId);
        }

        const { data: signedHandovers } = await signedQuery;

        const signedResourceIds = new Set<string>();
        if (signedHandovers) {
          for (const h of signedHandovers) {
            const list =
              h.resources?.resources ||
              (Array.isArray(h.resources) ? h.resources : []);
            for (const item of list) {
              if (item && item.id) {
                signedResourceIds.add(item.id);
              }
            }
          }
        }

        // Filter to only include resources that have not been signed yet
        const unsignedResources = baseTargetResources.filter(
          (r) => !signedResourceIds.has(r.id),
        );

        if (unsignedResources.length === 0) {
          // All targeted resources are already signed. Check for an existing signed batch handover for THIS employee.
          let existingSignedQuery = supabase
            .from("asset_handovers")
            .select("token, status, resources, created_at, employee_id")
            .eq("batch_id", batchId)
            .eq("status", "SIGNED")
            .order("created_at", { ascending: false });

          if (targetEmployeeId) {
            existingSignedQuery = existingSignedQuery.eq(
              "employee_id",
              targetEmployeeId,
            );
          }

          const { data: existingSignedBatches } = await existingSignedQuery;

          if (existingSignedBatches && existingSignedBatches.length > 0) {
            if (existingSignedBatches.length > 1) {
              const links = existingSignedBatches.map((b) => {
                const list =
                  b.resources?.resources ||
                  (Array.isArray(b.resources) ? b.resources : []);
                const assetNames = list
                  .map((r: any) => r.resource_name)
                  .join(", ");
                const dateStr = b.created_at
                  ? new Date(b.created_at).toLocaleDateString("vi-VN")
                  : "";
                return {
                  label: `Biên bản ngày ${dateStr} (${assetNames})`,
                  url: `${window.location.origin}/handover/sign/${b.token}`,
                };
              });
              setHandoverLinks(links);
              setHandoverLink(links[0].url);
            } else {
              const link = `${window.location.origin}/handover/sign/${existingSignedBatches[0].token}`;
              setHandoverLink(link);
              setHandoverLinks([]);
            }
            setShowHandoverDialog(true);
            toast({
              title: "Đã ký",
              description: "Đợt này đã được ký biên bản gộp.",
            });
          } else {
            toast({
              title: "Thông báo",
              description:
                "Tất cả tài sản đã hoàn thành bàn giao nhưng không tìm thấy biên bản ký.",
            });
          }
          return;
        }

        const targetResources = unsignedResources;
        const data = await prepareHandoverData(targetResources);
        if (!data) return;

        const employeeId = targetResources[0].employee_id;
        if (!employeeId) {
          toast({ title: "Thiếu thông tin nhân viên", variant: "destructive" });
          return;
        }

        // Check for an existing PENDING batch handover for this employee to potentially update it
        let pendingQuery = supabase
          .from("asset_handovers")
          .select("token, status, employee_id")
          .eq("batch_id", batchId)
          .eq("status", "PENDING")
          .order("created_at", { ascending: false });

        if (employeeId) {
          pendingQuery = pendingQuery.eq("employee_id", employeeId);
        }

        const { data: existingPendingBatch } = await pendingQuery
          .limit(1)
          .maybeSingle();

        // Show template selection
        const defaultComp = companies.find((c) => c.is_default) || companies[0];
        const tflexComp = companies.find(
          (c) =>
            (c.code || c.company_code || "").toUpperCase() === "TFL" ||
            (c.code || c.company_code || "").toUpperCase() === "TFLEX" ||
            (c.company_name || c.name || "").toUpperCase().includes("FLEX"),
        );
        const isTflexBatch = Boolean(
          data?.employee_code?.toUpperCase().includes("TFLEX") ||
          data?.department?.toUpperCase().includes("TFLEX")
        );
        setSelectedSignTemplate(
          isTflexBatch
            ? (tflexComp?.code || tflexComp?.company_code || tflexComp?.id || "TFLEX")
            : (defaultComp?.code || defaultComp?.company_code || defaultComp?.id || "KTT"),
        );
        const initialHrId =
          employeesList.find((e) => e.full_name === data.senderName)?.id ||
          hrRep?.id ||
          "";
        const initialItId =
          employeesList.find((e) => e.full_name === data.itName)?.id ||
          itRep?.id ||
          "";
        setSignHrRepId(initialHrId);
        setSignItRepId(initialItId);
        setSignDelivererId(initialItId || itRep?.id || initialHrId || "");
        setPendingSignData({
          employeeId: employeeId,
          resources: data,
          batchId: batchId,
          existingHandoverId: existingPendingBatch
            ? existingPendingBatch.token
            : undefined, // Store token for update if pending
        });
        setShowSignTemplateSelect(true);
      } catch (error: any) {
        console.error("Create Batch Link Error", error);
        toast({
          title: "Lỗi tạo link ký",
          description: error.message,
          variant: "destructive",
        });
      }
    },
    [resources, prepareHandoverData, toast, companies, selectedIds],
  );

  const handlePrintBatchHandover = useCallback(
    async (batchId: string) => {
      try {
        const { data: batchRes, error } = await supabase
          .from("user_resources")
          .select(
            `
          *,
          profiles:user_id (*),
          assets:related_asset_id (*)
        `,
          )
          .eq("batch_id", batchId);

        if (error) throw error;
        if (!batchRes || batchRes.length === 0) return;

        let targetResources = batchRes as UserResource[];
        const selectedBatchResources = targetResources.filter((r) =>
          selectedIds.has(r.id),
        );
        if (selectedBatchResources.length > 0) {
          targetResources = selectedBatchResources;
        }

        const data = await prepareHandoverData(targetResources);
        if (data) {
          setPrintData(data);
          setShowPrintDialog(true);
        }
      } catch (error: any) {
        console.error("Print Batch Error", error);
        toast({
          title: "Lỗi in ấn",
          description: error.message,
          variant: "destructive",
        });
      }
    },
    [prepareHandoverData, toast, selectedIds],
  );

  const handlePrintHandoverForm = useCallback(
    async (resource: UserResource) => {
      if (resource.batch_id) {
        return handlePrintBatchHandover(resource.batch_id);
      }
      try {
        const data = await prepareHandoverData(resource);
        if (data) {
          setPrintData(data);
          setShowPrintDialog(true);
        }
      } catch (error) {
        console.error("Print Setup Error", error);
        toast({ title: "Lỗi chuẩn bị in", variant: "destructive" });
      }
    },
    [handlePrintBatchHandover, prepareHandoverData, toast],
  );

  const handleCreateSigningLink = useCallback(
    async (resource: UserResource) => {
      // If it has a batch_id, delegate to batch signing for consistent batch-level handling
      if (resource.batch_id) {
        return handleCreateBatchSigningLink(resource.batch_id);
      }

      const empId = resource.employee_id || resource.user_id;

      // If resource is already completed/signed, find the signed handover record for this resource and employee
      if (resource.handover_status === "COMPLETED" && empId) {
        try {
          // Search in nested resources format
          let { data: existingHandover } = await supabase
            .from("asset_handovers")
            .select("token, status, employee_id")
            .contains("resources", { resources: [{ id: resource.id }] })
            .eq("employee_id", empId)
            .eq("status", "SIGNED")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          // Search in direct array format if not found
          if (!existingHandover) {
            const { data: arrayFormatHandover } = await supabase
              .from("asset_handovers")
              .select("token, status, employee_id")
              .contains("resources", [{ id: resource.id }])
              .eq("employee_id", empId)
              .eq("status", "SIGNED")
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            if (arrayFormatHandover) {
              existingHandover = arrayFormatHandover;
            }
          }

          // If found, show the signed link
          if (existingHandover) {
            const link = `${window.location.origin}/handover/sign/${existingHandover.token}`;
            setHandoverLink(link);
            setHandoverLinks([]); // Clear links list
            setShowHandoverDialog(true);
            toast({
              title: "Đã ký",
              description: "Tài nguyên này đã được ký biên bản.",
            });
            return;
          }
        } catch (err) {
          console.error(
            "Error looking up signed handover for completed resource:",
            err,
          );
        }
      }

      try {
        const data = await prepareHandoverData(resource);
        if (!data) return;

        // Ensure we have a valid employee_id (UUID)
        if (!empId) {
          toast({
            title: "Thiếu thông tin nhân viên",
            description:
              "Tài nguyên cần được liên kết với một bản ghi Nhân viên để tạo link ký online.",
            variant: "destructive",
          });
          return;
        }

        // 1. Check for existing PENDING or SIGNED handover for this resource and employee
        let { data: existingHandover } = await supabase
          .from("asset_handovers")
          .select("token, status, employee_id")
          .contains("resources", { resources: [{ id: resource.id }] })
          .eq("employee_id", empId)
          .order("status", { ascending: false }) // 'SIGNED' first
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!existingHandover) {
          const { data: arrayFormatHandover } = await supabase
            .from("asset_handovers")
            .select("token, status, employee_id")
            .contains("resources", [{ id: resource.id }])
            .eq("employee_id", empId)
            .order("status", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (arrayFormatHandover) {
            existingHandover = arrayFormatHandover;
          }
        }

        if (existingHandover && existingHandover.status === "SIGNED") {
          // Reuse existing token only for SIGNED
          const link = `${window.location.origin}/handover/sign/${existingHandover.token}`;
          setHandoverLink(link);
          setHandoverLinks([]); // Clear links list
          setShowHandoverDialog(true);
          toast({
            title: "Đã ký",
            description: "Tài nguyên này đã được ký biên bản.",
          });
          return;
        }

        // Show template selection instead of creating immediately
        const defaultComp = companies.find((c) => c.is_default) || companies[0];
        const tflexComp = companies.find(
          (c) =>
            (c.code || c.company_code || "").toUpperCase() === "TFL" ||
            (c.code || c.company_code || "").toUpperCase() === "TFLEX" ||
            (c.company_name || c.name || "").toUpperCase().includes("FLEX"),
        );
        const isTflexRes = Boolean(
          data?.employee_code?.toUpperCase().includes("TFLEX") ||
          data?.department?.toUpperCase().includes("TFLEX")
        );
        setSelectedSignTemplate(
          isTflexRes
            ? (tflexComp?.code || tflexComp?.company_code || tflexComp?.id || "TFLEX")
            : (defaultComp?.code || defaultComp?.company_code || defaultComp?.id || "KTT"),
        );
        const initialHrId =
          employeesList.find((e) => e.full_name === data.senderName)?.id ||
          hrRep?.id ||
          "";
        const initialItId =
          employeesList.find((e) => e.full_name === data.itName)?.id ||
          itRep?.id ||
          "";
        setSignHrRepId(initialHrId);
        setSignItRepId(initialItId);
        setSignDelivererId(initialItId || itRep?.id || initialHrId || "");
        setPendingSignData({
          employeeId: empId,
          resources: data,
          resourceId: resource.id,
          existingHandoverId:
            existingHandover && (existingHandover as any).status === "PENDING"
              ? (existingHandover as any).token
              : undefined, // Store token for update if pending
        });
        setShowSignTemplateSelect(true);
      } catch (error: any) {
        console.error("Create Link Error", error);
        toast({
          title: "Lỗi tạo link ký",
          description: error.message || "Không thể tạo link ký online",
          variant: "destructive",
        });
      }
    },
    [prepareHandoverData, toast, handleCreateBatchSigningLink, companies],
  );

  const confirmCreateSigningLink = async () => {
    if (!pendingSignData || !user) return;

    try {
      setSaving(true);
      const token = crypto.randomUUID();

      const payload: any = {
        employee_id: pendingSignData.employeeId,
        created_by: user.id,
        resources: pendingSignData.resources,
        token: pendingSignData.existingHandoverId || token, // Use existing token if updating
        status: "PENDING",
        batch_id: pendingSignData.batchId || null,
        template_type: selectedSignTemplate,
        is_recall: pendingSignData.isRecall || false,
        recall_reason: pendingSignData.recallReason || null,
        recall_date: pendingSignData.recallDate || null,
      };

      const hrEmp = employeesList.find((e) => e.id === signHrRepId);
      const itEmp = employeesList.find((e) => e.id === signItRepId);
      const delivererEmp = employeesList.find((e) => e.id === signDelivererId);

      const delivererName =
        delivererEmp?.full_name ||
        itEmp?.full_name ||
        hrEmp?.full_name ||
        "Đặng Hoàng Ân";

      const delivererSigUrl =
        delivererEmp?.signature_url ||
        (delivererName === "Đặng Hoàng Ân" ? itRep?.signature_url : undefined);

      if (payload.resources) {
        if (hrEmp) {
          payload.resources.senderName = hrEmp.full_name;
          payload.resources.senderDept = hrEmp.department || "HR Department";
          payload.resources.sender_user_id = hrEmp.id;
        } else if (signHrRepId === "none") {
          payload.resources.senderName = "";
          payload.resources.senderDept = "";
          delete payload.resources.sender_user_id;
        }

        if (itEmp) {
          payload.resources.itName = itEmp.full_name;
          payload.resources.itDept = itEmp.department || "IT Department";
          payload.resources.it_user_id = itEmp.id;
        } else if (signItRepId === "none") {
          payload.resources.itName = "";
          payload.resources.itDept = "";
          delete payload.resources.it_user_id;
        }

        payload.resources.deliverer_name = delivererName;
        if (delivererSigUrl) {
          payload.resources.deliverer_signature_url = delivererSigUrl;
        }
      }

      console.log(
        pendingSignData.existingHandoverId
          ? "Updating signing link..."
          : "Creating signing link with payload:",
        payload,
      );

      let error;
      if (pendingSignData.existingHandoverId) {
        // Update existing record
        const { error: updateError } = await supabase
          .from("asset_handovers")
          .update(payload)
          .eq("token", pendingSignData.existingHandoverId);
        error = updateError;
      } else {
        // Insert new record
        const { error: insertError } = await supabase
          .from("asset_handovers")
          .insert([payload]);
        error = insertError;
      }

      if (error) {
        // Handle common schema errors: PGRST204 (column not found), 42703 (undefined column)
        const errorCode = (error as any).code;
        const errorMessage = error.message || "";

        if (
          errorCode === "PGRST204" ||
          errorCode === "42703" ||
          errorMessage.includes("column")
        ) {
          console.warn(
            "Retrying insert/update without template_type/batch_id due to legacy schema:",
            error,
          );

          const legacyPayload: any = {
            employee_id: payload.employee_id,
            created_by: payload.created_by,
            resources: payload.resources,
            token: payload.token,
            status: payload.status,
            batch_id: payload.batch_id,
            template_type: payload.template_type,
          };

          let retryError;
          if (pendingSignData.existingHandoverId) {
            const { error: rError } = await supabase
              .from("asset_handovers")
              .update(legacyPayload)
              .eq("token", pendingSignData.existingHandoverId);
            retryError = rError;
          } else {
            const { error: rError } = await supabase
              .from("asset_handovers")
              .insert([legacyPayload]);
            retryError = rError;
          }

          if (retryError) throw retryError;
        } else {
          throw error;
        }
      }

      const tokenToUse = pendingSignData.existingHandoverId || token;
      const link = `${window.location.origin}/handover/sign/${tokenToUse}`;
      setHandoverLink(link);
      setHandoverLinks([]); // Clear links list
      setShowSignTemplateSelect(false);
      setPendingSignData(null);
      setShowHandoverDialog(true);
      toast({
        title: "Thành công",
        description: "Đã tạo link ký online thành công!",
      });
    } catch (error: any) {
      console.error("Confirm Create Link Error", error);
      toast({
        title: "Lỗi tạo link ký",
        description: error.message || "Không thể khởi tạo yêu cầu ký online.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const generateNextBatchId = async () => {
    return await generateBatchId(supabase);
  };

  // Group Print for selected resources (Added for Batch Printing Feature)
  const handleBulkPrintHandover = async () => {
    try {
      if (selectedIds.size === 0) {
        toast({
          title: "Thông báo",
          description: "Vui lòng chọn ít nhất một tài nguyên để in.",
        });
        return;
      }

      const selectedResources = resources.filter((r) => selectedIds.has(r.id));
      const data = await prepareHandoverData(selectedResources);
      if (data) {
        setPrintData(data);
        setShowPrintDialog(true);
      }
    } catch (error: any) {
      console.error("Bulk Print Error", error);
      toast({
        title: "Lỗi in ấn",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingResource(null);
    setFormData(defaultFormData);
    setActiveTab("active"); // Reset tab
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <div className="ur-page-container">
        <style>{NEW_UI_CSS}</style>

        <div className="ur-body pt-2">
          {/* Stats Grid */}
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">
                {t("userResources.totalResources")}
              </div>
              <div className="stat-val num">{stats.total}</div>
              <div className="stat-sub">{t("userResources.allocatedDesc")}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">{t("userResources.active")}</div>
              <div className="stat-val green num">{stats.active}</div>
              <div className="stat-sub">
                {t("userResources.activeStableDesc")}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">
                {t("userResources.handoverBatches")}
              </div>
              <div className="stat-val amber num">{stats.batches}</div>
              <div className="stat-sub">
                {t("userResources.totalHandoverBatchesDesc")}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">
                {t("userResources.expiredOrExpiring")}
              </div>
              <div className="stat-val red num">
                {stats.expired + stats.expiring}
              </div>
              <div className="stat-sub">
                {t("userResources.expiredCountDesc", {
                  expired: stats.expired,
                  expiring: stats.expiring,
                })}
              </div>
            </div>
          </div>

          {/* Compact & Unified Toolbar Card */}
          <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 shadow-sm">
            {/* Left Section: Search, Segmented Filters, Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {/* Search input with defined width */}
              <div className="relative w-56 sm:w-64 shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <Input
                  placeholder={t("userResources.searchPlaceholder")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-8 text-[11px] pl-8 border-slate-200 bg-white shadow-none focus-visible:ring-1 focus-visible:ring-primary/30"
                />
              </div>

              {/* Segmented Tab Filter */}
              <div className="seg-styled shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className={cn("seg-btn-styled", activeTab === "all" && "on")}
                >
                  {t("userResources.tabAll", "Tất cả")}{" "}
                  <span className="ml-1 text-[9px] opacity-70">({stats.total})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("active")}
                  className={cn("seg-btn-styled", activeTab === "active" && "on")}
                >
                  {t("userResources.tabActive", "Đang dùng")}{" "}
                  <span className="ml-1 text-[9px] opacity-70">({stats.active})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("handover")}
                  className={cn("seg-btn-styled", activeTab === "handover" && "on")}
                >
                  {t("userResources.tabHandover", "Bàn giao")}{" "}
                  <span className="ml-1 text-[9px] opacity-70">({stats.batches})</span>
                </button>
                {(stats.expiring > 0 || stats.expired > 0) && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("expiring")}
                    className={cn("seg-btn-styled", activeTab === "expiring" && "on")}
                  >
                    {t("userResources.tabExpiring", "Sắp hết")}{" "}
                    <span className="ml-1 text-[9px] opacity-70">
                      ({stats.expiring + stats.expired})
                    </span>
                  </button>
                )}
              </div>

              {/* Employee Filter Combobox */}
              <Popover
                open={openEmployeeCombobox}
                onOpenChange={setOpenEmployeeCombobox}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openEmployeeCombobox}
                    className="h-8 w-[160px] sm:w-[170px] justify-between text-[11px] font-normal border-slate-200 bg-white shrink-0"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {employeeFilter !== "all"
                          ? employeesList.find(
                              (emp) => emp.id === employeeFilter,
                            )?.full_name
                          : t("userResources.allEmployees")}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-1 h-3.5 w-3.5 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[200px] p-0" align="start">
                  <Command>
                    <CommandInput
                      placeholder={t("userResources.searchEmployees")}
                      className="h-8 text-[11px]"
                    />
                    <CommandList className="max-h-[220px]">
                      <CommandEmpty className="text-[11px] p-2">
                        {t("userResources.employeeNotFound")}
                      </CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="all"
                          onSelect={() => {
                            setEmployeeFilter("all");
                            setOpenEmployeeCombobox(false);
                          }}
                          className="text-[11px]"
                        >
                          <Check
                            className={cn(
                              "mr-2 h-3.5 w-3.5",
                              employeeFilter === "all"
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          {t("userResources.allEmployees")}
                        </CommandItem>
                        {employeesList.map((emp) => (
                          <CommandItem
                            key={emp.id}
                            value={
                              emp.id +
                              " " +
                              emp.full_name +
                              " " +
                              (emp.employee_code || "")
                            }
                            onSelect={() => {
                              setEmployeeFilter(emp.id);
                              setOpenEmployeeCombobox(false);
                            }}
                            className="text-[11px]"
                          >
                            <Check
                              className={cn(
                                "mr-2 h-3.5 w-3.5",
                                employeeFilter === emp.id
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <div className="flex flex-col">
                              <span className="font-medium text-slate-800">
                                {emp.full_name}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {emp.employee_code || "N/A"}
                              </span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {/* Dropdown Filters */}
              <select
                title={t("userResources.colDepartment")}
                className="h-8 text-[11px] border border-slate-200 rounded-md px-2 bg-white min-w-[110px] shrink-0"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
              >
                <option value="all">{t("userResources.allDepartments")}</option>
                {Array.from(
                  new Set(
                    employeesList.map((e) => e.department).filter(Boolean),
                  ),
                )
                  .sort()
                  .map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
              </select>

              <select
                title="Loại"
                className="h-8 text-[11px] border border-slate-200 rounded-md px-2 bg-white min-w-[110px] shrink-0"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">{t("userResources.allTypes")}</option>
                {resourceTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                title="Năm"
                className="h-8 text-[11px] border border-slate-200 rounded-md px-2 bg-white min-w-[80px] shrink-0"
                value={allocationYearFilter}
                onChange={(e) => setAllocationYearFilter(e.target.value)}
              >
                <option value="all">{t("userResources.allYears")}</option>
                {[...Array(5)].map((_, i) => {
                  const y = new Date().getFullYear() - i;
                  return (
                    <option key={y} value={y.toString()}>
                      {t("userResources.yearPrefix", { year: y })}
                    </option>
                  );
                })}
              </select>

              {(searchTerm ||
                employeeFilter !== "all" ||
                departmentFilter !== "all" ||
                typeFilter !== "all" ||
                allocationYearFilter !== "all" ||
                expiryFilter !== "all" ||
                activeTab !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-[11px] text-slate-400 hover:text-red-600 px-2 shrink-0"
                  onClick={() => {
                    setSearchTerm("");
                    setEmployeeFilter("all");
                    setDepartmentFilter("all");
                    setTypeFilter("all");
                    setAllocationYearFilter("all");
                    setExpiryFilter("all");
                    setActiveTab("all");
                  }}
                >
                  {t("userResources.clearFilters")}
                </Button>
              )}
            </div>

            {/* Right Section: Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {can.addUserResource() && (
                <Button
                  onClick={() => handleOpenDialog()}
                  variant="default"
                  className="h-8 text-[11px] gap-1 px-3 font-bold shadow-sm transition-all active:scale-[0.98] shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />{" "}
                  {t("userResources.allocateBtn")}
                </Button>
              )}
              <ImportButton
                config={userResourcesImportConfig}
                onImportComplete={() => loadResources()}
                className="h-8 text-[11px] gap-1 px-2.5 border-slate-200 bg-white shadow-sm shrink-0"
              />
              <ExportButton
                exportConfig={userResourcesExportConfig}
                importConfig={userResourcesImportConfig}
                className="h-8 text-[11px] gap-1 px-2.5 border-slate-200 bg-white shadow-sm shrink-0"
              />
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-[11px] gap-1 border-slate-200 bg-white shadow-sm px-2.5 shrink-0"
                onClick={handlePrintList}
              >
                <Printer className="w-3.5 h-3.5" />{" "}
                {t("userResources.printList")}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-400 hover:bg-slate-100 shrink-0"
                onClick={() => loadResources()}
                title="Làm mới"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
              </Button>
            </div>
          </div>

          {/* Main Resource List */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
            {selectedIds.size > 0 && (
              <div className="bg-blue-50/80 px-4 py-2 flex justify-between items-center border-b border-blue-100 animate-in fade-in slide-in-from-top-1">
                <span className="text-xs font-semibold text-blue-700">
                  {t("userResources.selectedCount", {
                    count: selectedIds.size,
                  })}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[10px] border-blue-200 bg-white"
                    onClick={() => handleBulkPrintHandover()}
                  >
                    <Printer className="w-3 h-3 mr-1" />{" "}
                    {t("userResources.printBulkHandover")}
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-[10px] border-blue-200 bg-white"
                      >
                        <Check className="w-3 h-3 mr-1" />{" "}
                        {t("userResources.updateStatus")}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuLabel className="text-[10px] uppercase text-slate-400">
                        {t("userResources.selectNewStatus")}
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleBulkStatusUpdate("NOT_STARTED")}
                      >
                        {t("userResources.pendingHandover")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleBulkStatusUpdate("IN_PROGRESS")}
                      >
                        {t("userResources.inProgress")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleBulkStatusUpdate("COMPLETED")}
                      >
                        {t("userResources.completedAndSigned")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleBulkStatusUpdate("NA")}
                      >
                        {t("userResources.naStatus")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-7 text-[10px]"
                    onClick={() => setShowBulkDeleteDialog(true)}
                  >
                    <Trash2 className="w-3 h-3 mr-1" />{" "}
                    {t("userResources.bulkDelete")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[10px]"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    {t("userResources.cancel")}
                  </Button>
                </div>
              </div>
            )}

            {/* Scrollable grid container for small devices */}
            <div className="w-full overflow-x-auto">
              <div className="min-w-[1100px] flex flex-col">
                {/* Table Header */}
                <div className="grid grid-cols-[50px_40px_140px_120px_1fr_110px_120px_100px_100px_120px] bg-slate-50 border-b border-slate-200 py-3 px-3 items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider font-heading">
                  <div className="text-center font-heading">STT</div>
                  <div className="flex justify-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.size === filteredResourcesByExpiry.length &&
                        filteredResourcesByExpiry.length > 0
                      }
                      onChange={handleSelectAll}
                      className="h-4 w-4 rounded border-gray-300 text-primary"
                    />
                  </div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("employee")}
                  >
                    {t("userResources.colEmployee")}{" "}
                    {sortField === "employee" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("department")}
                  >
                    {t("userResources.colDepartment")}{" "}
                    {sortField === "department" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("resource_name")}
                  >
                    {t("userResources.colResourceInfo")}{" "}
                    {sortField === "resource_name" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("status")}
                  >
                    {t("userResources.colStatus")}{" "}
                    {sortField === "status" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div>{t("userResources.colHandover")}</div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("allocated_date")}
                  >
                    {t("userResources.colAllocatedDate")}{" "}
                    {sortField === "allocated_date" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors"
                    onClick={() => handleSort("expiry_date")}
                  >
                    {t("userResources.colExpiryDate")}{" "}
                    {sortField === "expiry_date" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                  <div className="text-right">
                    {t("userResources.colActions")}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[calc(100vh-380px)] bg-slate-50/10">
                  {filteredResourcesByExpiry.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center gap-2">
                      <FileText className="w-8 h-8 text-slate-200" />
                      <p className="text-sm text-slate-400">
                        Không tìm thấy dữ liệu tài nguyên phù hợp
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Render unified displayList with sequential STT numbers */}
                      {displayList.map((item, index) => {
                        const sttNumber =
                          (currentPage - 1) * pageSize + index + 1;
                        if (item.type === "batch") {
                          return (
                            <BatchGroupComponent
                              key={item.batchId}
                              batchId={item.batchId}
                              resources={item.resources}
                              selectedIds={selectedIds}
                              onToggleItem={handleSelectToggle}
                              isOpen={expandedBatches.has(item.batchId)}
                              onToggleExpand={toggleBatch}
                              onPrintBatch={handlePrintBatchHandover}
                              onSignBatch={handleCreateBatchSigningLink}
                              onAddToBatch={handleAppendToBatch}
                              onRecall={handleRecoverResource}
                              onEdit={handleOpenDialog}
                              onDelete={handleDelete}
                              onPrintSingle={handlePrintHandoverForm}
                              onSignSingle={handleCreateSigningLink}
                              onPrintFromTemplate={handlePrintFromTemplate}
                              onPrintBatchFromTemplate={
                                handlePrintBatchFromTemplate
                              }
                              onRecallBatch={handleBatchRecall}
                              onUpdateBatchStatus={handleUpdateBatchStatus}
                              onCloneBatch={handleOpenCloneDialog}
                              canEdit={can.editUserResource()}
                              canDelete={can.deleteUserResource()}
                              stt={sttNumber}
                            />
                          );
                        } else {
                          return (
                            <UserResourceTableRow
                              key={item.resource.id}
                              resource={item.resource}
                              selectedIds={selectedIds}
                              onSelectToggle={handleSelectToggle}
                              onRecall={handleRecoverResource}
                              onEdit={handleOpenDialog}
                              onDelete={handleDelete}
                              onPrint={handlePrintHandoverForm}
                              onSign={handleCreateSigningLink}
                              onPrintFromTemplate={handlePrintFromTemplate}
                              onClone={(res) =>
                                handleOpenCloneDialog(null, [res])
                              }
                              canEdit={can.editUserResource()}
                              canDelete={can.deleteUserResource()}
                              stt={sttNumber}
                            />
                          );
                        }
                      })}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200 sm:px-6">
                <div className="flex flex-1 justify-between sm:hidden">
                  <Button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    variant="outline"
                    size="sm"
                  >
                    {t("userResources.previous")}
                  </Button>
                  <Button
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                    variant="outline"
                    size="sm"
                  >
                    {t("userResources.next")}
                  </Button>
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-slate-700">
                      {t("userResources.showingResults", {
                        start: (currentPage - 1) * pageSize + 1,
                        end: Math.min(currentPage * pageSize, totalCount),
                        total: totalCount,
                      })}
                    </p>
                    <div className="flex items-center gap-1.5 ml-4">
                      <span className="text-xs text-slate-500">
                        {t("userResources.pageSize")}
                      </span>
                      <select
                        className="h-8 rounded border-slate-200 bg-white text-xs"
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(parseInt(e.target.value));
                          setCurrentPage(1);
                        }}
                      >
                        <option value="20">20</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                        <option value="200">200</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <nav
                      className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                      aria-label="Pagination"
                    >
                      <Button
                        variant="outline"
                        className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={currentPage === 1}
                      >
                        <span className="sr-only">Previous</span>❮
                      </Button>
                      <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-offset-0">
                        {currentPage} / {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                      >
                        <span className="sr-only">Next</span>❯
                      </Button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bulk Delete Confirmation Dialog */}
          <Dialog
            open={showBulkDeleteDialog}
            onOpenChange={setShowBulkDeleteDialog}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {t("userResources.confirmBulkDelete")}
                </DialogTitle>
                <DialogDescription>
                  {t("userResources.confirmBulkDeleteDesc", {
                    count: selectedIds.size,
                  })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowBulkDeleteDialog(false)}
                >
                  {t("userResources.cancel")}
                </Button>
                <Button variant="destructive" onClick={handleBulkDelete}>
                  {t("userResources.deleteSelected", {
                    count: selectedIds.size,
                  })}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Handover History Dialog */}
          <HandoverHistoryDialog
            open={showHandoverHistory}
            onOpenChange={setShowHandoverHistory}
            employees={employeesList}
          />

          {/* Handover Config Dialog */}
          <HandoverConfigDialog
            open={showHandoverConfig}
            onOpenChange={setShowHandoverConfig}
          />

          {/* Print Dialog */}
          {printData && (
            <ResourceHandoverPrintTemplate
              data={printData}
              open={showPrintDialog}
              onOpenChange={setShowPrintDialog}
              isRecall={printData.isRecall}
              recallReason={printData.recallReason}
              recallDate={printData.recallDate}
            />
          )}

          {/* Recall Dialog */}
          <Dialog open={showRecallDialog} onOpenChange={setShowRecallDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-red-600">
                  {t("userResources.confirmRecall")}
                </DialogTitle>
                <DialogDescription>
                  {recallingResources.length === 1 ? (
                    <>
                      {t(
                        "userResources.recallSingleDesc",
                        "Bạn chuẩn bị thu hồi tài nguyên {{name}} từ nhân viên {{employee}}.",
                        {
                          name: recallingResources[0]?.resource_name,
                          employee: recallingResources[0]?.profiles?.full_name,
                        },
                      )}
                    </>
                  ) : (
                    <>
                      {t(
                        "userResources.recallMultipleDesc",
                        "Bạn chuẩn bị thu hồi {{count}} tài nguyên trong đợt này từ nhân viên {{employee}}.",
                        {
                          count: recallingResources.length,
                          employee: recallingResources[0]?.profiles?.full_name,
                        },
                      )}
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid items-center gap-2">
                  <Label htmlFor="recallReason">
                    {t("userResources.recallReason", "Lý do thu hồi")}
                  </Label>
                  <Input
                    id="recallReason"
                    value={recallReason}
                    onChange={(e) => setRecallReason(e.target.value)}
                    placeholder={t(
                      "userResources.recallReasonPlaceholder",
                      "VD: Nhân viên nghỉ việc, Đổi thiết bị mới...",
                    )}
                  />
                </div>
                <div className="grid items-center gap-2">
                  <Label htmlFor="recallDate">
                    {t("userResources.recallDate", "Ngày thu hồi")}
                  </Label>
                  <Input
                    id="recallDate"
                    type="date"
                    value={recallDate}
                    onChange={(e) => setRecallDate(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowRecallDialog(false)}
                  className="sm:flex-1"
                >
                  {t("userResources.cancel")}
                </Button>
                <Button
                  variant="outline"
                  className="border-blue-200 text-blue-700 hover:bg-blue-50 sm:flex-1"
                  onClick={handleCreateRecallSigningLink}
                  disabled={saving || !recallReason.trim()}
                >
                  {saving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4 mr-2" />
                  )}
                  {t(
                    "userResources.confirmAndCreateSigningLink",
                    "Xác nhận & Tạo link ký online",
                  )}
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleConfirmRecall}
                  disabled={saving || !recallReason.trim()}
                  className="sm:flex-1"
                >
                  {saving
                    ? t("common.loading")
                    : t(
                        "userResources.confirmRecallAndPrint",
                        "Xác nhận thu hồi & In",
                      )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {/* Sign Template Selection Dialog */}
          <Dialog
            open={showSignTemplateSelect}
            onOpenChange={setShowSignTemplateSelect}
          >
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <LinkIcon className="h-5 w-5 text-blue-600" />
                  {t("userResources.selectSignTemplate", "Tạo Link Ký Online & Thiết Lập Bên Giao")}
                </DialogTitle>
                <DialogDescription>
                  {t(
                    "userResources.selectSignTemplateDesc",
                    "Chọn mẫu công ty và người đại diện bàn giao Bên A cho biên bản.",
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">
                    1. Mẫu công ty bàn giao:
                  </Label>
                  <div className="flex flex-col gap-2">
                    {(() => {
                      const dbTemplates = Array.isArray(companies)
                        ? companies
                        : [];
                      const staticTflex = {
                        id: "TFLEX",
                        company_name: "TFLEXVN",
                        code: "TFLEX",
                      };

                      // Merge and avoid double show if it already exists in DB
                      const hasTflex = dbTemplates.some(
                        (c) =>
                          (c.company_name || c.name || "")
                            .toUpperCase()
                            .includes("TFLEX") ||
                          (c.company_name || c.name || "")
                            .toUpperCase()
                            .includes("T-FLEX") ||
                          (c.code || c.company_code || "").toUpperCase() ===
                            "TFLEX" ||
                          (c.code || c.company_code || "").toUpperCase() ===
                            "TFL",
                      );

                      const list = hasTflex
                        ? dbTemplates
                        : [...dbTemplates, staticTflex];

                      return list.map((company) => (
                        <div
                          key={company.id}
                          onClick={() =>
                            setSelectedSignTemplate(
                              company.code || company.company_code || company.id,
                            )
                          }
                          className={cn(
                            "flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all duration-200",
                            selectedSignTemplate ===
                              (company.code || company.company_code || company.id)
                              ? "border-blue-600 bg-blue-50/50 shadow-sm"
                              : "border-slate-100 hover:border-slate-200 hover:bg-slate-50",
                          )}
                        >
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800">
                              {company.name ||
                                company.company_name ||
                                "Standard Template"}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">
                              {company.code || company.company_code || "TEMPLATE"}
                            </span>
                          </div>
                          {selectedSignTemplate ===
                            (company.code ||
                              company.company_code ||
                              company.id) && (
                            <div className="bg-blue-600 rounded-full p-1">
                              <Check className="h-3 w-3 text-white" />
                            </div>
                          )}
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                {/* 2. Cấu hình Bên Giao (Bên A) */}
                <div className="flex flex-col gap-3 p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl">
                  <Label className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    2. Thành phần Bên Giao (Bên A):
                  </Label>

                  {/* Đại diện Nhân sự (HR) */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] text-slate-600 font-medium">
                      Đại diện Nhân sự (HR):
                    </Label>
                    <select
                      value={signHrRepId}
                      onChange={(e) => setSignHrRepId(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="none">-- Không có đại diện HR --</option>
                      {employeesList.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name} ({emp.department || "Nhân sự"})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Đại diện Kỹ thuật (IT) */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] text-slate-600 font-medium">
                      Đại diện Kỹ thuật (IT):
                    </Label>
                    <select
                      value={signItRepId}
                      onChange={(e) => setSignItRepId(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="none">-- Không có đại diện IT --</option>
                      {employeesList.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name} ({emp.department || "IT"})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Người ký xác nhận Bên Giao */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] text-slate-600 font-medium">
                      Người ký tên ở ô BÊN GIAO (Bên A):
                    </Label>
                    <select
                      value={signDelivererId}
                      onChange={(e) => setSignDelivererId(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold text-blue-700"
                    >
                      {employeesList.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name} - {emp.department || "Bên Giao"}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 italic">
                      Hệ thống sẽ tự động tải chữ ký mẫu của người ký này từ bảng nhân viên vào biên bản ký online.
                    </span>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => setShowSignTemplateSelect(false)}
                  className="text-slate-500"
                >
                  {t("userResources.cancel")}
                </Button>
                <Button
                  onClick={confirmCreateSigningLink}
                  disabled={!selectedSignTemplate || saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2 font-bold min-w-[140px]"
                >
                  {saving ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                  {t("userResources.createSigningLinkBtn", "Tạo link ký ngay")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Handover Link Dialog */}
          <Dialog
            open={showHandoverDialog}
            onOpenChange={setShowHandoverDialog}
          >
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-slate-800">
                  <span>✅</span>{" "}
                  {handoverLinks.length > 1
                    ? t(
                        "userResources.signedDocumentsList",
                        "Danh sách biên bản đã ký",
                      )
                    : t(
                        "userResources.handoverLinkCreated",
                        "Link Bàn giao đã tạo",
                      )}
                </DialogTitle>
                <DialogDescription>
                  {handoverLinks.length > 1
                    ? t(
                        "userResources.multipleSignedDocsDesc",
                        "Đợt này có nhiều biên bản đã ký riêng biệt. Vui lòng chọn biên bản tương ứng bên dưới:",
                      )
                    : t(
                        "userResources.sendLinkToEmployee",
                        "Gửi link này cho nhân viên để thực hiện ký nhận bàn giao kỹ thuật số.",
                      )}
                </DialogDescription>
              </DialogHeader>

              {handoverLinks.length > 1 ? (
                <div className="space-y-3 mt-4 max-h-[300px] overflow-y-auto pr-1">
                  {handoverLinks.map((linkObj, idx) => (
                    <div
                      key={idx}
                      className="p-3 border rounded-lg bg-slate-50 flex flex-col gap-2 hover:bg-slate-100/70 transition-colors"
                    >
                      <div className="text-xs font-bold text-slate-700 leading-tight">
                        {linkObj.label}
                      </div>
                      <div className="flex items-center gap-1.5 justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs px-2.5"
                          onClick={() => {
                            navigator.clipboard.writeText(linkObj.url);
                            toast({
                              title: t("userResources.copied", "Đã sao chép"),
                              description: t(
                                "userResources.handoverLinkCopied",
                                "Link bàn giao đã được copy vào clipboard",
                              ),
                            });
                          }}
                        >
                          📋 Sao chép
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 text-xs px-2.5 bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => window.open(linkObj.url, "_blank")}
                        >
                          🔗 Mở link
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center space-x-2 mt-4">
                  <Input value={handoverLink} readOnly />
                  <Button
                    onClick={() => {
                      navigator.clipboard.writeText(handoverLink);
                      toast({
                        title: t("userResources.copied", "Đã sao chép"),
                        description: t(
                          "userResources.handoverLinkCopied",
                          "Link bàn giao đã được copy vào clipboard",
                        ),
                      });
                    }}
                    size="icon"
                  >
                    <span className="sr-only">Copy</span>
                    📋
                  </Button>
                </div>
              )}

              <DialogFooter className="mt-4">
                <Button onClick={() => setShowHandoverDialog(false)}>
                  {t("common.close", "Đóng")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <UserResourceDialog
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            editingResource={editingResource}
            formData={formData}
            setFormData={setFormData}
            employeesList={employeesList}
            assets={assets}
            budgetItems={budgetItems}
            resourceTypeOptions={resourceTypeOptions}
            statusOptions={statusOptions}
            handoverStatusOptions={handoverStatusOptions}
            onClose={handleCloseDialog}
            onSubmit={handleSubmit}
            saving={saving}
          />

          {/* Clone Batch Dialog */}
          <Dialog open={showCloneDialog} onOpenChange={setShowCloneDialog}>
            <DialogContent className="max-w-[500px] border-none shadow-2xl p-0 overflow-hidden rounded-xl">
              <DialogHeader className="p-6 pb-4 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100">
                <DialogTitle className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                  <Copy className="w-5 h-5 text-amber-500" />
                  {t("userResources.cloneBatchTitle")}
                </DialogTitle>
                <DialogDescription className="text-slate-500 font-medium">
                  {t("userResources.cloneBatchDesc", {
                    batchId:
                      cloningBatchId || t("userResources.individualResource"),
                  })}
                </DialogDescription>
              </DialogHeader>

              <div className="p-6 space-y-4">
                {/* 1. New Recipient Selection */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="cloneNewRecipient"
                    className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <Users className="w-4 h-4 text-slate-400" />{" "}
                    {t("userResources.newRecipient")}
                  </Label>
                  <Popover
                    open={openCloneRecipientCombobox}
                    onOpenChange={setOpenCloneRecipientCombobox}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openCloneRecipientCombobox}
                        className="w-full justify-between font-medium border-slate-200 h-10 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
                      >
                        <div className="flex items-center gap-2 truncate">
                          {cloneNewRecipientId ? (
                            <span className="truncate">
                              {employeesList.find(
                                (emp) => emp.id === cloneNewRecipientId,
                              )?.full_name ||
                                t("userResources.dialog.beneficiary")}
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              {t("userResources.selectNewRecipient")}
                            </span>
                          )}
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[450px] p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder={t(
                            "userResources.searchEmployeePlaceholder",
                          )}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>
                            {t("userResources.dialog.noEmployeeFound")}
                          </CommandEmpty>
                          <CommandGroup>
                            {employeesList.map((emp) => (
                              <CommandItem
                                key={emp.id}
                                value={
                                  emp.id +
                                  " " +
                                  emp.full_name +
                                  " " +
                                  (emp.employee_code || "")
                                }
                                onSelect={() => {
                                  setCloneNewRecipientId(emp.id);
                                  setOpenCloneRecipientCombobox(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4 text-amber-500",
                                    cloneNewRecipientId === emp.id
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="text-sm font-semibold text-slate-700">
                                    {emp.full_name}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {emp.employee_code || "N/A"} -{" "}
                                    {emp.department || "N/A"}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* 2. New Handover Date */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="cloneHandoverDate"
                    className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                  >
                    {t("userResources.newHandoverDate")}
                  </Label>
                  <Input
                    id="cloneHandoverDate"
                    type="date"
                    value={cloneHandoverDate}
                    onChange={(e) => setCloneHandoverDate(e.target.value)}
                    className="h-10 border-slate-200 focus:ring-amber-500 bg-white"
                  />
                </div>

                {/* 3. Deliverer HR / Deliverer IT */}
                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="cloneHrDeliverer"
                      className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {t("userResources.delivererHr")}
                    </Label>
                    <select
                      id="cloneHrDeliverer"
                      title="Sender HR representative"
                      value={cloneHrDelivererId}
                      onChange={(e) => setCloneHrDelivererId(e.target.value)}
                      className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-sm text-slate-700 font-medium shadow-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">
                        {t("userResources.selectHrDeliverer")}
                      </option>
                      {employeesList.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="cloneItDeliverer"
                      className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {t("userResources.delivererIt")}
                    </Label>
                    <select
                      id="cloneItDeliverer"
                      title="Sender IT representative"
                      value={cloneItDelivererId}
                      onChange={(e) => setCloneItDelivererId(e.target.value)}
                      className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-sm text-slate-700 font-medium shadow-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">
                        {t("userResources.selectItDeliverer")}
                      </option>
                      {employeesList.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 4. Cloned Items Preview Badge List */}
                <div className="pt-2">
                  <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t("userResources.resourcesToClone", {
                      count: cloningResources.length,
                    })}
                  </Label>
                  <div className="mt-1.5 max-h-[100px] overflow-y-auto border border-slate-100 bg-slate-50/50 rounded-lg p-2.5 space-y-1">
                    {cloningResources.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="flex justify-between items-center text-xs font-medium text-slate-600 bg-white px-2 py-1 border border-slate-100 rounded shadow-sm"
                      >
                        <span className="truncate max-w-[280px] font-bold text-slate-700">
                          {item.resource_name}
                        </span>
                        <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-mono uppercase">
                          {RESOURCE_TYPE_LABELS[item.resource_type] ||
                            item.resource_type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. Create signing link immediately option */}
                <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
                  <input
                    type="checkbox"
                    id="cloneCreateSignLink"
                    checked={cloneCreateSignLink}
                    onChange={(e) => setCloneCreateSignLink(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <Label
                    htmlFor="cloneCreateSignLink"
                    className="text-xs font-medium text-slate-700 cursor-pointer select-none"
                  >
                    Tạo link ký online ngay sau khi nhân bản
                  </Label>
                </div>
              </div>

              <DialogFooter className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between sm:justify-between w-full">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCloneDialog(false)}
                  disabled={saving}
                  className="border-slate-200"
                >
                  {t("userResources.cancelBtn")}
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmCloneBatch}
                  disabled={saving || !cloneNewRecipientId}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-md shadow-amber-600/10"
                >
                  {saving ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Copy className="h-4 w-4 mr-2" />
                  )}
                  {t("userResources.confirmCloneBtn")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* New Template Selector Dialog */}
          {showTemplateSelector && templateSelectorContext && (
            <TemplateSelectorDialog
              open={showTemplateSelector}
              onOpenChange={(open) => {
                setShowTemplateSelector(open);
                if (!open) setTemplateSelectorContext(null);
              }}
              initialData={templateSelectorContext.initialData}
            />
          )}
        </div>
      </div>
    </>
  );
};
