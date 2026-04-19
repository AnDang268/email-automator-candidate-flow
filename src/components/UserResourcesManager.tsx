import { useState, useEffect, useCallback, useMemo } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import { 
  fetchHandoverData, 
  handleOpenHandoverWindow,
  generateBatchId,
  formatResourceNotes
} from "./resources/resourceUtils";
import { UserResourceDialog } from "./resources/UserResourceDialog";
import { UserResourceTableRow } from "./resources/UserResourceTableRow";
const NEW_UI_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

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
  --font: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
  --shadow: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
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

.ur-body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }

/* Stats */
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.stat-card { background: var(--bg3); border: 1px solid var(--b1); border-radius: var(--r2); padding: 12px 14px; box-shadow: var(--shadow); }
.stat-label { font-size: 12px; color: var(--tx3); font-weight: 500; text-transform: uppercase; letter-spacing: .4px; margin-bottom: 6px; }
.stat-val { font-size: 24px; font-weight: 600; color: var(--tx1); line-height: 1; margin-bottom: 3px; }
.stat-sub { font-size: 12px; color: var(--tx3); }
.stat-val.green { color: var(--grn); }
.stat-val.amber { color: var(--amb); }
.stat-val.red { color: var(--red); }

/* Filter bar */
.filter-card { background: var(--bg3); border: 1px solid var(--b1); border-radius: var(--r2); padding: 10px 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; box-shadow: var(--shadow); }

/* Batch header */
.batch-hdr-styled { display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--bg2); border-bottom: 1px solid var(--b1); cursor: pointer; user-select: none; }
.batch-hdr-styled:hover { background: var(--bg); }
.batch-code-styled { font-family: var(--mono); font-size: 13px; font-weight: 600; color: var(--tx1); }
.batch-sep-styled { color: var(--b1); font-size: 13px; }
.batch-date-styled { font-size: 12px; color: var(--tx3); }
.batch-cnt-styled { font-size: 11px; padding: 1px 7px; border-radius: 20px; background: var(--bg3); border: 1px solid var(--b1); color: var(--tx3); font-weight: 500; }

/* Segment Control */
.seg-styled { display: flex; background: var(--bg2); border: 1px solid var(--b1); border-radius: var(--r); padding: 2px; gap: 2px; }
.seg-btn-styled { padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 500; cursor: pointer; border: none; background: transparent; color: var(--tx3); transition: all 0.1s; white-space: nowrap; }
.seg-btn-styled.on { background: var(--bg3); color: var(--tx1); box-shadow: var(--shadow); }

/* Row Styling */
.data-row-styled { display: grid; grid-template-columns: 40px 140px 140px 1fr 140px 140px 120px 120px 160px; gap: 0; padding: 0 12px; min-height: 52px; align-items: center; border-bottom: 1px solid var(--b1); transition: background 0.07s; }
.data-row-styled:hover { background: var(--bg2); }
`;
import * as XLSX from 'xlsx';
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "./ui/button";
import { ResourceHandoverPrintTemplate, ResourceHandoverData } from "./ResourceHandoverPrintTemplate";
import { HandoverHistoryDialog } from "./HandoverHistoryDialog";
import { HandoverConfigDialog } from "./HandoverConfigDialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./ui/tabs";
import {
  Search,
  Plus,
  Trash2,
  Users,
  Printer,
  Download,
  Upload,
  RefreshCw,
  FileText,
  X,
  Edit,
  ChevronsUpDown,
  Check,
  Save,
  Link as LinkIcon,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Wrench,
  Box
} from "lucide-react";
import TemplateSelectorDialog from "./TemplateSelectorDialog";
import { cn } from "../lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./ui/command";
import { supabase } from "../integrations/supabase/client";
import { useToast } from "../hooks/use-toast";
import { useAuth } from "../hooks/useAuth";
import { UserResource } from "@/types/user-resource";
import { BatchGroupComponent } from "./BatchGroupComponent";
import { 
  fmtDate, daysUntilExp, isExpiredDate, isExpiringSoon, 
  RESOURCE_TYPE_LABELS, InternalStatusBadge, 
  InternalHandoverBadge, InternalExpiryCell 
} from "./ResourceHelpers";
// Redundant import removed
// TEMPORARILY DISABLED: Causing bundling errors
import { ImportButton, ExportButton } from "./ImportExport";
import { userResourcesImportConfig } from "../config/unifiedImportConfigs";


// Constants Moved to Top for Hoisting Consistency
// Export Configuration
const userResourcesExportConfig = {
  tableName: 'user_resources',
  columns: [
    'resource_type', 
    'resource_name', 
    'employee_id', 
    'username', 
    'password', 
    'email_assigned', 
    'status', 
    'allocated_date', 
    'expiry_date',
    'notes'
  ],
  filename: `user_resources_export_${new Date().toISOString().split('T')[0]}`
};

// Types
export interface AllocationItem {
  id?: string;
  resource_id: string;
  user_id: string;
  resource_name: string;
  user_name: string;
  allocated_date: string;
  status: string;
}

const defaultFormData: any = {
  user_id: '',
  employee_id: '',
  related_asset_id: null,
  related_asset_ids: [],
  related_network_device_id: null,
  related_contract_id: null,
  resource_type: 'HARDWARE_DEVICE',
  resource_name: '',
  resource_description: '',
  username: '',
  password: '',
  access_url: '',
  license_key: '',
  allocated_date: new Date().toISOString().split('T')[0],
  expiry_date: '',
  status: 'ACTIVE',
  handover_status: 'NOT_STARTED',
  handover_to_user_id: null,
  handover_date: '',
  handover_notes: '',
  notes: '',
  monthly_cost: 0,
  device_serial: '',
  sub_modules: '',
  condition: 'Tốt',
  details: {},
  quantity: 1,
  unit_monthly_cost: 0,
  allocation_items: [],
  billing_cycle: 'na',
  next_billing_date: '',
  purchase_price: 0,
  software_license_id: '',
  credential_vault_id: '',
  registered_email: '',
  mfa_enabled: false,
  mfa_method: '',
  recovery_contact: '',
  invoice_ref: '',
  vendor_name: '',
  receiver_confirmed: false,
  installed_on_asset: '',
  os_environment: '',
  physical_location: '',
};

const resourceTypeOptions = [
  { label: 'Hardware/Thiết bị', value: 'HARDWARE_DEVICE' },
  { label: 'Email/Tài khoản', value: 'EMAIL_ACCOUNT' },
  { label: 'System Access', value: 'SYSTEM_ACCESS' },
  { label: 'Software License', value: 'SOFTWARE_LICENSE' },
  { label: 'VPN Access', value: 'VPN_ACCESS' },
  { label: 'Cloud Service', value: 'CLOUD_SERVICE' },
  { label: 'Database Access', value: 'DATABASE_ACCESS' },
  { label: 'Application Access', value: 'APPLICATION_ACCESS' },
  { label: 'Khác', value: 'OTHER' },
];

const statusOptions = [
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Revoked', value: 'REVOKED' },
  { label: 'Pending', value: 'PENDING' },
];

const handoverStatusOptions = [
  { label: 'Chưa bắt đầu', value: 'NOT_STARTED' },
  { label: 'Đang xử lý', value: 'IN_PROGRESS' },
  { label: 'Hoàn thành', value: 'COMPLETED' },
  { label: 'N/A', value: 'NA' },
];



// Form data interface (Updated for new schema)
interface FormData {
  user_id: string;
  employee_id: string; // ✅ Added support for employee_id

  // Linked resources
  related_asset_id: string;
  related_asset_ids: string[]; // ✅ Multi-select support

  related_network_device_id: string;
  related_contract_id: string;

  resource_type: 'HARDWARE_DEVICE' | 'EMAIL_ACCOUNT' | 'SYSTEM_ACCESS' | 'SOFTWARE_LICENSE' | 'VPN_ACCESS' | 'CLOUD_SERVICE' | 'DATABASE_ACCESS' | 'APPLICATION_ACCESS' | 'OTHER';
  resource_name: string;
  resource_description: string;
  username: string; // ✅ Added username field
  password: string; // ✅ Added password field
  access_url: string;
  sub_modules?: string; // ✅ Support for multi-module names (comma separated)
  license_key: string;
  allocated_date: string;
  expiry_date: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'REVOKED' | 'PENDING';
  handover_status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'NA';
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
  billing_cycle: 'monthly' | 'yearly' | 'one_time' | 'na';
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
  os_environment: string;
  physical_location: string;

  // Batch assignment fields
  batch_id?: string;
  assigned_at?: string;
  it_name?: string;
  it_dept?: string;
  it_user_id?: string;
  sender_name?: string;
  sender_dept?: string;
  sender_user_id?: string;

  // Budget integration
  budget_item_id?: string;
}


// Data structures moved to shared types or file top for consistency


export const UserResourcesManager = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { can } = usePermissions();

  // State management
  const [resources, setResources] = useState<UserResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [statusFilter, _setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');
  const [allocationYearFilter, setAllocationYearFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'expiring' | 'expired' | 'handover'>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<UserResource | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [sortField, setSortField] = useState<string>('allocated_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);
  const [globalStats, setGlobalStats] = useState({
    active: 0,
    expiring: 0,
    expired: 0,
    batches: 0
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
  const [handoverLink, setHandoverLink] = useState('');

  // Template Selection for Signing
  const [showSignTemplateSelect, setShowSignTemplateSelect] = useState(false);
  const [selectedSignTemplate, setSelectedSignTemplate] = useState<string>('');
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
  const [recallingResources, setRecallingResources] = useState<UserResource[]>([]);
  const [recallReason, setRecallReason] = useState('Nhân viên nghỉ việc');
  const [recallDate, setRecallDate] = useState(new Date().toISOString().split('T')[0]);
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = useState(false); // ✅ Added state for combobox
  const [openFormEmployeeCombobox, setOpenFormEmployeeCombobox] = useState(false); // For modal form
  const [openAssetCombobox, setOpenAssetCombobox] = useState(false); // ✅ Asset combobox state
  const [expandedBatches, setExpandedBatches] = useState<Set<string>>(new Set());
  
  // Dropdown options state - MOVED TO TOP to fix ReferenceError
  const [profiles, setProfiles] = useState<Array<{ id: string; full_name: string; email: string; department: string }>>([]);
  const [employeesList, setEmployeesList] = useState<Array<{ id: string; full_name: string; email: string; department: string; employee_code: string; position?: string }>>([]);
  const [assets, setAssets] = useState<Array<{ id: string; asset_name: string; asset_code: string; label_asset_code?: string; quantity: number; quantity_allocated: number }>>([]);
  const [networkDevices, setNetworkDevices] = useState<Array<{ id: string; location: string; ip_address: string }>>([]);
  const [contracts, setContracts] = useState<Array<{ id: string; contract_title: string; contract_number: string }>>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);

  // Memoized representatives for defaults
  const itRep = useMemo(() => employeesList.find(e => e.full_name === 'Đặng Hoàng Ân'), [employeesList]);
  const hrRep = useMemo(() => employeesList.find(e => e.full_name === 'Trần Thúy Ngọc'), [employeesList]);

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
    if (item.resource_description && item.resource_description !== item.resource_name) {
      parts.push(`Mô tả: ${item.resource_description}`);
    }
    
    if (item.registered_email && item.registered_email !== item.username) {
      parts.push(`Email đăng ký: ${item.registered_email}`);
    }
    
    if (item.mfa_enabled) {
      let mfaLabel = `2FA: Bật`;
      if (item.mfa_method) mfaLabel += ` (${item.mfa_method})`;
      if (item.recovery_contact) mfaLabel += ` - Phục hồi: ${item.recovery_contact}`;
      parts.push(mfaLabel);
    }

    // 3. Technical & Location
    if (item.physical_location) parts.push(`Vị trí: ${item.physical_location}`);
    if (item.os_environment) parts.push(`HĐH/Cấu hình: ${item.os_environment}`);
    if (item.software_version) parts.push(`Phiên bản: ${item.software_version}`);
    if (item.device_serial && !item.related_asset_id) parts.push(`S/N: ${item.device_serial}`);
    if (item.installation_date) parts.push(`Ngày cài: ${fmtDate(item.installation_date)}`);
    
    // 4. Contact & Support
    if (item.it_support_contact) parts.push(`HT kỹ thuật: ${item.it_support_contact}`);
    if (item.documentation_url) parts.push(`Tài liệu: ${item.documentation_url}`);
    if (item.backup_contact) parts.push(`Liên hệ DP: ${item.backup_contact}`);

    // 5. Billing & Cost (if applicable)
    if (item.billing_cycle && item.billing_cycle !== 'na') {
      const cycle = item.billing_cycle === 'monthly' ? 'Tháng' : (item.billing_cycle === 'yearly' ? 'Năm' : 'Một lần');
      parts.push(`Chu kỳ: ${cycle}`);
      if (item.next_billing_date) parts.push(`Hạn thanh toán: ${fmtDate(item.next_billing_date)}`);
      if (item.purchase_price) parts.push(`Chi phí: ${item.purchase_price.toLocaleString()} VND`);
    }

    // 6. Type specific details
    if (item.resource_type === 'VPN_ACCESS' && item.details?.protocol) {
      parts.push(`Protocol: ${item.details.protocol}`);
      if (item.details.ip_whitelist) parts.push(`Whitelist: ${item.details.ip_whitelist}`);
    }

    // 7. Handover info
    if (item.handover_notes) parts.push(`Ghi chú bàn giao: ${item.handover_notes}`);

    return parts.join('\n');
  };

  const handlePrintFromTemplate = useCallback((item: UserResource) => {
    setTemplateSelectorContext({
      employeeId: item.employee_id || item.user_id || '',
      resourceIds: [item.id],
      initialData: {
        ho_ten: item.profiles?.full_name || '',
        ma_nv: item.profiles?.employee_code || '',
        bo_phan: item.profiles?.department || '',
        vi_tri: item.profiles?.position || '',
        ten_tai_san: item.resource_name,
        loai_tai_san: RESOURCE_TYPE_LABELS[item.resource_type] || item.resource_type,
        ngay_ban_giao: fmtDate(item.allocated_date),
        so_luong: item.quantity || 1,
        tinh_trang: item.details?.condition || 'Tốt',
        ghi_chu: formatResourceNotes(item),
      }
    });
    setShowTemplateSelector(true);
  }, [employeesList, profiles]);

  const handlePrintBatchFromTemplate = useCallback((batchId: string, resources: UserResource[]) => {
    const firstItem = resources[0];
    const itemsText = resources.map(r => {
      const notes = formatResourceNotes(r);
      return `- ${r.resource_name} (${r.quantity || 1})${notes ? `\n  [Ghi chú: ${notes.replace(/\n/g, '; ')}]` : ''}`;
    }).join('\n');
    
    setTemplateSelectorContext({
      employeeId: firstItem.employee_id || firstItem.user_id || '',
      resourceIds: resources.map(r => r.id),
      initialData: {
        ho_ten: firstItem.profiles?.full_name || '',
        ma_nv: firstItem.profiles?.employee_code || '',
        bo_phan: firstItem.profiles?.department || '',
        vi_tri: firstItem.profiles?.position || '',
        danh_sach_tai_san: itemsText,
        ngay_ban_giao: fmtDate(firstItem.allocated_date),
        ma_bien_ban: batchId,
        ghi_chu: `Tổng hợp ${resources.length} tài nguyên.`,
      }
    });
    setShowTemplateSelector(true);
  }, []);

  const toggleBatch = useCallback((id: string) => {
    setExpandedBatches(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  // Import state
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importStats, setImportStats] = useState<{
    imported: number;
    errors: string[];
    success: boolean;
  } | null>(null);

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
        .from('user_resources')
        .select('*', { count: 'exact' })
        .order('allocated_date', { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== 'all') {
        query = query.eq('resource_type', typeFilter);
      }

      // Apply employee filter
      if (employeeFilter && employeeFilter !== 'all') {
        // Search in both employee_id and user_id to be safe
        query = query.or(`employee_id.eq.${employeeFilter},user_id.eq.${employeeFilter}`);
      }

      // TEMPORARY: Disable department filter (requires JOIN)
      // TODO: Re-enable after foreign keys are added
      // if (departmentFilter && departmentFilter !== 'all') {
      //   query = query.eq('profiles.department', departmentFilter);
      // }

      // Apply search filter (simple fields only, no JOINs)
      if (debouncedSearchTerm) {
        query = query.or(`resource_name.ilike.%${debouncedSearchTerm}%,username.ilike.%${debouncedSearchTerm}%,resource_description.ilike.%${debouncedSearchTerm}%`);
      }

      // Apply allocation year filter
      if (allocationYearFilter && allocationYearFilter !== 'all') {
        const startOfYear = `${allocationYearFilter}-01-01`;
        const endOfYear = `${allocationYearFilter}-12-31`;
        query = query.gte('allocated_date', startOfYear).lte('allocated_date', endOfYear);
      }

      // Apply employee filter
      if (employeeFilter && employeeFilter !== 'all') {
        query = query.eq('employee_id', employeeFilter);
      }

      // ─── PART 1: Fetch Global Stats for Filtered Set (No pagination) ───
      let statsQuery = supabase
        .from('user_resources')
        .select('status, expiry_date, batch_id');
      
      // Mirror the same filters to statsQuery
      if (statusFilter && statusFilter !== 'all') statsQuery = statsQuery.eq('status', statusFilter);
      if (typeFilter && typeFilter !== 'all') statsQuery = statsQuery.eq('resource_type', typeFilter);
      if (debouncedSearchTerm) statsQuery = statsQuery.or(`resource_name.ilike.%${debouncedSearchTerm}%,username.ilike.%${debouncedSearchTerm}%,resource_description.ilike.%${debouncedSearchTerm}%`);
      if (allocationYearFilter && allocationYearFilter !== 'all') {
        const start = `${allocationYearFilter}-01-01`; const end = `${allocationYearFilter}-12-31`;
        statsQuery = statsQuery.gte('allocated_date', start).lte('allocated_date', end);
      }
      if (employeeFilter && employeeFilter !== 'all') statsQuery = statsQuery.eq('employee_id', employeeFilter);

      const [{ data, count, error }, { data: allMatching }] = await Promise.all([
        query,
        statsQuery
      ]);

      if (error) {
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          console.warn('User resources table does not exist yet.');
          setResources([]);
          setTotalCount(0);
          return;
        }

        console.error('Error loading user resources:', error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: "Không thể tải danh sách tài nguyên từ database",
          variant: "destructive"
        });
        setResources([]);
        setTotalCount(0);
        return;
      }

      // Fetch employee info manually to join
      if (data && data.length > 0) {
        // Collect all IDs needed for lookup
        const userIds = [...new Set(data.map(r => r.user_id).filter(Boolean))];
        const employeeIds = [...new Set(data.map(r => r.employee_id).filter(Boolean))];

        // Fetch profiles (for user_id)
        let profilesMap = new Map();
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name, email, department, position, employee_code')
            .in('id', userIds);
          profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
        }

        // Fetch employees (for employee_id)
        let employeesMap = new Map();
        if (employeeIds.length > 0) {
          const { data: employeesData } = await supabase
            .from('employees')
            .select('id, full_name, email, department, position, employee_code')
            .in('id', employeeIds);
          employeesMap = new Map(employeesData?.map(e => [e.id, e]) || []);
        }

        const enrichedData = data.map(resource => {
          // Prioritize linked employee, then profile
          let profileData = undefined;

          if (resource.employee_id && employeesMap.has(resource.employee_id)) {
            profileData = employeesMap.get(resource.employee_id);
          } else if (resource.user_id && profilesMap.has(resource.user_id)) {
            profileData = profilesMap.get(resource.user_id);
          }

          return {
            ...resource,
            profiles: profileData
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
          active: allMatching.filter(r => r.status === 'ACTIVE').length,
          expiring: allMatching.filter(r => isExpiringSoon(r.expiry_date)).length,
          expired: allMatching.filter(r => isExpiredDate(r.expiry_date)).length,
          batches: new Set(allMatching.map(r => r.batch_id).filter(Boolean)).size
        });
      }
    } catch (error) {
      console.error('Error loading user resources:', error);
      toast({
        title: "Lỗi hệ thống",
        description: "Có lỗi xảy ra khi tải dữ liệu",
        variant: "destructive"
      });
      setResources([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, typeFilter, departmentFilter, allocationYearFilter, employeeFilter, debouncedSearchTerm, toast]);

  // Load dropdown options for form
  const loadDropdownOptions = useCallback(async () => {
    try {
      // Load profiles (for backward compatibility and system users)
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, email, department')
        .order('full_name');

      // Load employees (Source of truth for all staff)
      console.log('Fetching employees...');
      const { data: employeesData, error: empError } = await supabase
        .from('employees')
        .select('id, full_name, email, department, employee_code, employment_status, position')
        .order('full_name');

      if (empError) {
        console.error('Error fetching employees:', empError);
        toast({
          title: "Lỗi tải nhân viên",
          description: `Chi tiết: ${empError.message} (Code: ${empError.code})`,
          variant: "destructive"
        });
      } else {
        // Load other options
        const [
          { data: profilesData },
          { data: assetsData },
          { data: networkDevicesData },
          { data: contractsData },
          { data: companiesData }
        ] = await Promise.all([
          supabase.from('profiles').select('id, full_name, email, department').order('full_name'),
          supabase.from('assets').select('id, asset_name, asset_code, quantity, quantity_allocated').order('asset_name'),
          supabase.from('network_devices').select('id, location, ip_address').order('location'),
          supabase.from('contracts').select('id, contract_title, contract_number').order('contract_title'),
          supabase.from('company_info').select('*').eq('is_active', true).order('is_default', { ascending: false }).order('company_name')
        ]);

        setProfiles(profilesData || []);
        setEmployeesList(employeesData || []);
        setAssets(assetsData || []);
        setNetworkDevices(networkDevicesData || []);
        setContracts(contractsData || []);
        setCompanies(companiesData || []);
        
        // Set default template if available
        if (companiesData && companiesData.length > 0) {
          const defaultComp = companiesData.find(c => c.is_default) || companiesData[0];
          setSelectedSignTemplate(defaultComp.code || defaultComp.id);
        }

        console.log('Employees fetched:', employeesData?.length);
        // TEMPORARY DEBUG: Show count
        if (!employeesData || employeesData.length === 0) {
          toast({
            title: "Debug: Không tìm thấy nhân viên",
            description: "Query thành công nhưng trả về 0 bản ghi. Hãy kiểm tra lại dữ liệu trong bảng employees.",
            variant: "destructive"
          });
        }
      }

      setEmployeesList(employeesData || []);

      // Load assets
      const { data: assetsData } = await supabase
        .from('assets')
        .select('id, asset_name, asset_code, label_asset_code, quantity, quantity_allocated, asset_type, renew_date, total_seats, billing_cycle, vendor')
        .order('asset_name');

      // Load network devices
      const { data: networkDevicesData } = await supabase
        .from('network_devices')
        .select('id, location, ip_address')
        .order('location');

      // Load contracts
      const { data: contractsData } = await supabase
        .from('contracts')
        .select('id, contract_title, contract_number')
        .order('contract_title');

      // Load budget items for current year
      const currentYear = new Date().getFullYear();
      const { data: budgetData } = await supabase
        .from('budget_items')
        .select('id, name, category, year')
        .eq('year', currentYear)
        .eq('status', 'APPROVED')
        .order('category');

      setProfiles(profilesData || []);
      setAssets(assetsData || []);
      setNetworkDevices(networkDevicesData || []);
      setContracts(contractsData || []);
      setBudgetItems(budgetData || []);
    } catch (error: any) {
      console.error('Error loading dropdown options:', error);
      if (error.message?.includes('relation "employees" does not exist') || error.code === '42P01') {
        toast({
          title: "Thiếu bảng dữ liệu",
          description: "Bảng 'employees' chưa được tạo. Vui lòng chạy migration '20251216000002_create_employees_table.sql'",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Lỗi tải dữ liệu tùy chọn",
          description: error.message || "Không thể tải danh sách nhân viên/tài sản",
          variant: "destructive"
        });
      }
    }
  }, [toast]);

  // Load data on component mount
  useEffect(() => {
    loadResources();
    loadDropdownOptions();
  }, [loadResources, loadDropdownOptions]);

  // Reset pagination and selection when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [debouncedSearchTerm, statusFilter, typeFilter, departmentFilter, expiryFilter, allocationYearFilter, employeeFilter]);

  const stats = useMemo(() => {
    return {
      total: totalCount,
      active: globalStats.active,
      expiring: globalStats.expiring,
      expired: globalStats.expired,
      batches: globalStats.batches
    };
  }, [totalCount, globalStats]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc'); // Default to descending for new fields (like dates)
    }
  };

  // Apply client-side expiry filter
  const filteredResourcesByExpiry = useMemo(() => {
    let filtered = resources;

    // Handle handover tab
    if (activeTab === 'handover') {
      filtered = filtered.filter(r =>
        r.handover_status === 'IN_PROGRESS' || r.handover_status === 'COMPLETED'
      );
    }

    // Handle expiry filter
    if (expiryFilter !== 'all') {
      filtered = filtered.filter(resource => {
        if (expiryFilter === 'expired') return isExpiredDate(resource.expiry_date);
        if (expiryFilter === 'expiring_urgent') {
          const days = daysUntilExp(resource.expiry_date);
          return days !== null && days >= 0 && days <= 7;
        }
        if (expiryFilter === 'expiring_soon') return isExpiringSoon(resource.expiry_date);
        return true;
      });
    }

    // Handle sorting
    filtered = [...filtered].sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      switch (sortField) {
        case 'employee':
          valA = a.profiles?.full_name || '';
          valB = b.profiles?.full_name || '';
          break;
        case 'employee_code':
          valA = a.profiles?.employee_code || '';
          valB = b.profiles?.employee_code || '';
          break;
        case 'department':
          valA = a.profiles?.department || '';
          valB = b.profiles?.department || '';
          break;
        case 'resource_name':
          valA = a.resource_name || '';
          valB = b.resource_name || '';
          break;
        case 'status':
          valA = a.status || '';
          valB = b.status || '';
          break;
        case 'allocated_date':
          valA = a.allocated_date || '';
          valB = b.allocated_date || '';
          break;
        case 'expiry_date':
          valA = a.expiry_date || '';
          valB = b.expiry_date || '';
          break;
        default:
          valA = (a as any)[sortField] || '';
          valB = (b as any)[sortField] || '';
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [resources, expiryFilter, activeTab, sortField, sortOrder]);

  // Group by batch
  const groupedBatches = useMemo(() => {
    const groups: Record<string, UserResource[]> = {};
    const noBatch: UserResource[] = [];
    
    filteredResourcesByExpiry.forEach(r => {
      if (r.batch_id) {
        if (!groups[r.batch_id]) groups[r.batch_id] = [];
        groups[r.batch_id].push(r);
      } else {
        noBatch.push(r);
      }
    });

    return { groups, noBatch };
  }, [filteredResourcesByExpiry]);

  // Bulk selection handlers
  const handleSelectToggle = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(prev => {
      if (prev.size === filteredResourcesByExpiry.length) {
        return new Set();
      } else {
        return new Set(filteredResourcesByExpiry.map(r => r.id));
      }
    });
  }, [filteredResourcesByExpiry]);

  // Bulk delete handler




  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from('user_resources')
            .delete()
            .eq('id', id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting resource ${id}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} tài nguyên${errorCount > 0 ? `, ${errorCount} lỗi` : ''}`,
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: "Xóa thất bại",
          description: `Không thể xóa ${errorCount} tài nguyên`,
          variant: "destructive"
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadResources();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Có lỗi xảy ra khi xóa tài nguyên",
        variant: "destructive"
      });
    }
  };


  // ─── Resilient DB helpers ────────────────────────────────────────────────
  // Tries the full payload; if 400 (new columns missing pre-migration), strips
  // them and retries with only the original-schema columns that are guaranteed.
  // Updated to include ONLY columns that might genuinely be missing from legacy DBs
  // but are still sent by some parts of the frontend.
  const NEW_COLS = [
    'billing_cycle', 'next_billing_date', 'purchase_price', 'software_license_id', 
    'credential_vault_id', 'registered_email', 'mfa_enabled', 'mfa_method', 
    'recovery_contact', 'invoice_ref', 'vendor_name', 'receiver_confirmed', 
    'installed_on_asset', 'os_environment', 'physical_location',
    'it_support_contact', 'backup_contact', 'documentation_url', 
    'device_serial', 'software_version', 'installation_date', 'permissions',
    'budget_item_id', 'it_name', 'sender_name', 'sender_dept', 'it_dept',
    'it_user_id', 'sender_user_id', 'updated_by', 'batch_id', 'assigned_at',
    'recall_date', 'recall_reason'
  ];

  const stripToCoreCols = (row: Record<string, unknown>) => {
    const stripped = { ...row };
    // DO NOT strip critical columns like user_id, employee_id, or details
    for (const col of NEW_COLS) delete stripped[col];
    return stripped;
  };

  const safeInsertUserResources = async (payload: Record<string, unknown>[]) => {
    const { data, error } = await supabase.from('user_resources').insert(payload).select();
    if (error && (error as any).code === 'PGRST204') {
      // PGRST204 = column not found; strip new cols and retry
      const { data: d2, error: e2 } = await supabase.from('user_resources').insert(payload.map(stripToCoreCols)).select();
      return { data: d2, error: e2 ?? null };
    }
    if (error && error.message?.includes('column') && error.message?.includes('does not exist')) {
      const { data: d2, error: e2 } = await supabase.from('user_resources').insert(payload.map(stripToCoreCols)).select();
      return { data: d2, error: e2 ?? null };
    }
    return { data, error: error ?? null };
  };

  const safeUpdateUserResource = async (row: Record<string, unknown>, id: string) => {
    const { data, error } = await supabase.from('user_resources').update(row).eq('id', id).select();
    if (error && (error as any).code === 'PGRST204') {
      const { data: d2, error: e2 } = await supabase.from('user_resources').update(stripToCoreCols(row)).eq('id', id).select();
      return { data: d2, error: e2 ?? null };
    }
    if (error && error.message?.includes('column') && error.message?.includes('does not exist')) {
      const { data: d2, error: e2 } = await supabase.from('user_resources').update(stripToCoreCols(row)).eq('id', id).select();
      return { data: d2, error: e2 ?? null };
    }
    return { data, error: error ?? null };
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent, shouldPrint: boolean = false) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      // Validate required fields (Employee/User is common)
      if ((!formData.employee_id || !formData.employee_id.trim()) && (!formData.user_id || !formData.user_id.trim())) {
        toast({
          title: "Lỗi nhập liệu",
          description: "Vui lòng chọn nhân viên",
          variant: "destructive"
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
        registeredEmailOverride?: string // ✅ New parameter
      ) => {
        // Prepare dynamic details including displaced columns
        const mergedDetails = {
          ...formData.details,
          ...detailsOverride,
          condition: condition || 'Tốt',
          monthly_cost: (formData.unit_monthly_cost || 0) * qty,
          cost_center: formData.cost_center?.trim() || null,
          employee_id_legacy: formData.employee_id?.trim() || null,
          
          // Technical & Access fields (Moved to details to avoid 400 errors)
          billing_cycle: formData.billing_cycle || 'na',
          next_billing_date: formData.next_billing_date || null,
          purchase_price: formData.purchase_price || 0,
          software_license_id: formData.software_license_id || null,
          credential_vault_id: formData.credential_vault_id || null,
          registered_email: registeredEmailOverride || formData.registered_email || null,
          mfa_enabled: formData.mfa_enabled || false,
          mfa_method: formData.mfa_method || null,
          recovery_contact: formData.recovery_contact || null,
          invoice_ref: formData.invoice_ref || null,
          vendor_name: formData.vendor_name || null,
          receiver_confirmed: formData.receiver_confirmed || false,
          installed_on_asset: formData.installed_on_asset || null,
          os_environment: formData.os_environment || null,
          physical_location: formData.physical_location || null,
          it_support_contact: formData.it_support_contact || null,
          backup_contact: formData.backup_contact || null,
          documentation_url: formData.documentation_url || null,
          device_serial: formData.device_serial || null,
          software_version: formData.software_version || null,
          installation_date: formData.installation_date || null,
          budget_item_id: formData.budget_item_id || null,
          sub_modules: formData.sub_modules || null,

          // Store denormalized info in details since columns were dropped
          _employee_name: undefined as string | undefined,
          _employee_dept: undefined as string | undefined,
          _employee_pos: undefined as string | null | undefined,
        };

        // Find the selected employee/user info (for details only)
        const selectedId = formData.employee_id?.trim() || formData.user_id?.trim() || null;
        let empName = 'Unknown';
        let empDept = 'Unknown';
        let empPos = null;

        if (selectedId) {
          const emp = employeesList.find(e => e.id === selectedId);
          const prof = profiles.find(p => p.id === selectedId);
          if (emp) {
            empName = emp.full_name || 'Unknown';
            empDept = emp.department || 'Unknown';
            empPos = emp.position || null;
          } else if (prof) {
            empName = prof.full_name || 'Unknown';
            empDept = prof.department || 'Unknown';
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
          access_url: formData.access_url?.trim() || null,
          details: {
            ...mergedDetails,
            _source_id: selectedId,
            _selected_from: formData.employee_id ? 'employees' : 'profiles',
          },
          handover_to_user_id: formData.handover_to_user_id?.trim() || null,

          // employee_id: only include if it's actually from employees list (UUID)
          ...(formData.employee_id?.trim() ? { employee_id: formData.employee_id.trim() } : {}),

          // ── Shared columns ───────────────────────────────────────────────
          resource_type: type,
          resource_name: name.trim(),
          resource_description: formData.resource_description?.trim() || null,
          username: formData.username?.trim() || null,
          password: formData.password?.trim() || null,

          license_key: formData.license_key?.trim() || null,
          allocated_date: formData.allocated_date || new Date().toISOString().split('T')[0],
          expiry_date: formData.expiry_date || null,
          status: formData.status,
          handover_status: shouldPrint && formData.handover_status === 'NOT_STARTED' 
            ? 'IN_PROGRESS' 
            : formData.handover_status,
          handover_date: (shouldPrint && !formData.handover_date) 
            ? new Date().toISOString().split('T')[0] 
            : (formData.handover_date || null),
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
          updated_by: user!.id
        };
        return data;
      };

      // 2. Validate Single vs Multi 
      // Prioritize allocation items if they exist (even if editing?? No, usually only for create. 
      // But if user somehow populated list, we should respect it).
      const hasAllocationItems = formData.allocation_items && formData.allocation_items.length > 0;
      const isMultiAllocation = hasAllocationItems && !editingResource;

      if (!isMultiAllocation && !editingResource) {
        // Validation for Single Item Create
        if (!formData.resource_name || !formData.resource_name.trim()) {
          toast({
            title: "Lỗi nhập liệu",
            description: "Tên tài nguyên là bắt buộc",
            variant: "destructive"
          });
          setSaving(false);
          return;
        }
      }

      let savedResources: UserResource[] = [];

      // 3. Execution Logic
      if (isMultiAllocation) {
        // CREATE MULTIPLE (Bulk Allocation)
        const batchId = formData.batch_id || await generateNextBatchId();

        // ─── PART A: Prepare Module List ───
        const itemsToProcess = [...(formData.allocation_items || [])];
        
        // If sub_modules string is provided, split it and add as items
        if (formData.sub_modules && formData.sub_modules.trim()) {
           const moduleNames = formData.sub_modules.split(',').map(m => m.trim()).filter(Boolean);
           moduleNames.forEach(mv => {
              itemsToProcess.push({
                 id: Math.random().toString(36).substr(2, 9),
                 type: 'CUSTOM', // Treat as custom so it doesn't try to link to a fixed asset ID
                 resource_name: mv,
                 quantity: 1,
                 resource_type: formData.resource_type,
                 details: {}
              });
           });
        }

        // ─── PART B: Auto-create Assets for CUSTOM items ───
        const finalPayload = [];
        for (const item of itemsToProcess) {
          let assetId = item.asset_id;
          
          if (item.type === 'CUSTOM') {
            // Create in assets table first
            const assetCode = `AS-${new Date().getTime().toString().substr(-6)}-${Math.floor(Math.random() * 100)}`;
            const { data: newAsset, error: assetErr } = await supabase
              .from('assets')
              .insert([{
                asset_name: item.resource_name,
                asset_code: assetCode,
                quantity: (item.quantity !== undefined && item.quantity !== null) ? item.quantity : 1,
                quantity_allocated: item.quantity,
                status: 'Allocated',
                created_by: user.id
              }])
              .select()
              .single();
              
            if (!assetErr && newAsset) {
              assetId = newAsset.id;
              console.log('Auto-created asset:', assetId);
            } else {
              console.error('Failed to auto-create asset:', assetErr);
            }
          }
          
          finalPayload.push(constructResourceData(
            item.resource_name,
            item.resource_type || formData.resource_type,
            item.quantity,
            assetId,
            item.details,
            item.condition,
            item.notes,
            batchId,
            item.registered_email // ✅ Pass the individual email
          ));
        }

        const { data: insertedData, error: bulkError } = await safeInsertUserResources(finalPayload);
        if (bulkError) throw bulkError;
        savedResources = insertedData as UserResource[] || [];
        
        toast({
          title: "Cấp phát thành công",
          description: `Đã cấp phát ${finalPayload.length} tài nguyên cho nhân viên (Batch: ${batchId}).`
        });

      } else if (editingResource) {
        // UPDATE EXISTING (Single)
        const resourceData = constructResourceData(
          formData.resource_name,
          formData.resource_type,
          formData.quantity || 1,
          formData.related_asset_id, // Pass asset ID if available
          formData.details,
          formData.condition,
          formData.notes,
          formData.batch_id,
          formData.registered_email // ✅ Explicitly pass email
        );
        resourceData.updated_by = user.id;
        delete resourceData.created_by;

        const { data: updatedData, error: updateError } = await safeUpdateUserResource(resourceData, editingResource.id);
        if (updateError) throw updateError;
        savedResources = updatedData as UserResource[] || [];
        
        toast({ title: "Cập nhật thành công", description: "Thông tin tài nguyên đã được cập nhật" });

      } else {
        // CREATE SINGLE (Legacy/Fallback)
        const batchId = formData.batch_id || await generateNextBatchId();
        
        const resourceData = constructResourceData(
          formData.resource_name,
          formData.resource_type,
          formData.quantity || 1,
          formData.related_asset_id,
          formData.details,
          formData.condition,
          formData.notes,
          batchId,
          formData.registered_email
        );

        const { data: insertedData, error: singleError } = await safeInsertUserResources([resourceData]);
        if (singleError) throw singleError;
        savedResources = insertedData as UserResource[] || [];
        
        toast({ title: "Tạo mới thành công", description: "Tài nguyên mới đã được thêm vào hệ thống" });
      }

      await loadResources();
      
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
      console.error('Error saving user resource:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: error instanceof Error ? error.message : "Không thể lưu thông tin tài nguyên",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = useCallback(async (resourceId: string) => {
    try {
      const { error } = await supabase
        .from('user_resources')
        .delete()
        .eq('id', resourceId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Tài nguyên đã được xóa khỏi hệ thống"
      });

      await loadResources();
    } catch (error) {
      console.error('Error deleting user resource:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa tài nguyên",
        variant: "destructive"
      });
    }
  }, [loadResources, toast]);

  const handleAssetSelect = (assetId: string) => {
    const asset = assets.find(a => a.id === assetId);
    if (!asset) {
      setFormData(prev => ({ 
        ...prev, 
        related_asset_id: '',
        vendor_name: '',
        billing_cycle: 'na',
        purchase_price: 0,
        expiry_date: ''
      }));
      return;
    }

    // Auto-fill from asset, prioritize asset data as "Single Source of Truth"
    setFormData(prev => ({
      ...prev,
      related_asset_id: assetId,
      resource_name: prev.resource_name || asset.asset_name,
      vendor_name: (asset as any).vendor || '',
      billing_cycle: (asset as any).billing_cycle || 'na',
      purchase_price: (asset as any).purchase_price || 0,
      expiry_date: (asset as any).renew_date || '',
    }));
  };

  // Handle dialog open
  const handleOpenDialog = useCallback((resource?: UserResource) => {
    if (resource) {
      setEditingResource(resource);
      setFormData({
        ...defaultFormData, // Ensure all default fields are present
        user_id: resource.user_id || '',
        employee_id: resource.employee_id || '',
        related_asset_id: resource.related_asset_id || '',
        // If resource has related_asset_ids (array), use it. If not, default to []
        related_asset_ids: (resource as any).related_asset_ids || [],
        related_network_device_id: resource.related_network_device_id || '',
        related_contract_id: resource.related_contract_id || '',
        resource_type: resource.resource_type || 'SOFTWARE_LICENSE',
        resource_name: resource.resource_name || '',
        resource_description: resource.resource_description || '',
        username: resource.username || '',
        password: resource.password || '',
        access_url: resource.access_url || '',
        license_key: resource.license_key || '',
        allocated_date: resource.allocated_date || '',
        expiry_date: resource.expiry_date || '',
        status: resource.status || 'ACTIVE',
        handover_status: resource.handover_status || 'NOT_STARTED',
        handover_to_user_id: resource.handover_to_user_id || '',
        handover_date: resource.handover_date || '',
        handover_notes: resource.handover_notes || '',
        notes: resource.notes || '',
        quantity: resource.quantity ?? 1,
        condition: resource.details?.condition || 'Tốt',
        details: resource.details || {},
        // Prevent batch detach on update
        physical_location: resource.physical_location || '',
        
        // Batch info
        batch_id: resource.batch_id || '',
        assigned_at: resource.assigned_at || '',
        
        // New schema fields mappings
        billing_cycle: resource.billing_cycle || 'na',
        next_billing_date: resource.next_billing_date || '',
        purchase_price: resource.purchase_price || 0,
        software_license_id: resource.software_license_id || '',
        credential_vault_id: resource.credential_vault_id || '',
        registered_email: resource.registered_email || '',
        mfa_enabled: resource.mfa_enabled || false,
        mfa_method: resource.mfa_method || 'None',
        recovery_contact: resource.recovery_contact || '',
        invoice_ref: resource.invoice_ref || '',
        vendor_name: resource.vendor_name || '',
        receiver_confirmed: resource.receiver_confirmed || false,
        installed_on_asset: resource.installed_on_asset || '',
        os_environment: resource.os_environment || '',
        sub_modules: resource.details?.sub_modules || (resource as any).sub_modules || '',

        // Access & Technical from resource or details
        it_support_contact: resource.it_support_contact || (resource.details as any)?.it_support_contact || '',
        backup_contact: resource.backup_contact || (resource.details as any)?.backup_contact || '',
        documentation_url: resource.documentation_url || (resource.details as any)?.documentation_url || '',
        device_serial: resource.device_serial || (resource.details as any)?.device_serial || '',
        software_version: resource.software_version || (resource.details as any)?.software_version || '',
        installation_date: resource.installation_date || (resource.details as any)?.installation_date || '',

        // Populate reps if missing
        it_user_id: resource.it_user_id || itRep?.id || '',
        sender_user_id: resource.sender_user_id || hrRep?.id || '',
        it_name: resource.it_name || itRep?.full_name || '',
        sender_name: resource.sender_name || hrRep?.full_name || '',
        it_dept: resource.it_dept || itRep?.department || '',
        sender_dept: resource.sender_dept || hrRep?.department || 'Nhân sự'
      });
    } else {
      setEditingResource(null);
      setFormData({
        ...defaultFormData,
        it_user_id: itRep?.id || '',
        sender_user_id: hrRep?.id || '',
        it_name: itRep?.full_name || '',
        sender_name: hrRep?.full_name || '',
        it_dept: itRep?.department || '',
        sender_dept: hrRep?.department || 'Nhân sự'
      });
    }
    setIsDialogOpen(true);
  }, [itRep, hrRep]);

  // Handlers for Select changes to work with both ID types
  const handleEmployeeSelect = (value: string) => {
    // Value will be either an employee_id or a user_id
    // We check our lists to see which one it is

    // First check employees list
    const employee = employeesList.find(e => e.id === value);
    if (employee) {
      setFormData({
        ...formData,
        employee_id: value,
        user_id: '', // Clear user_id if selecting from employees list
        handover_to_user_id: '' // ❌ Do NOT sync to handover_to_user_id because it references `profiles` table, not `employees`
      });
      return;
    }

    // Then check profiles list
    const profile = profiles.find(p => p.id === value);
    if (profile) {
      setFormData({
        ...formData,
        user_id: value,
        employee_id: '', // Clear employee_id if selecting from profiles list
        handover_to_user_id: value // ✅ Safe to sync here because `value` is from profiles
      });
      return;
    }
  };

  const handleAppendToBatch = useCallback((batchId: string, resources: UserResource[]) => {
    if (!resources || resources.length === 0) return;
    const firstResource = resources[0];

    setEditingResource(null); // Open as CREATE mode

    setFormData({
      ...defaultFormData,
      user_id: firstResource.user_id || '',
      employee_id: firstResource.employee_id || '',
      batch_id: batchId, // Lock to target batch
      allocated_date: firstResource.allocated_date ? new Date(firstResource.allocated_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0], // Match date

      // Keep original sender/receiver details
      it_user_id: firstResource.it_user_id || itRep?.id || '',
      sender_user_id: firstResource.sender_user_id || hrRep?.id || '',
      it_name: firstResource.it_name || itRep?.full_name || '',
      sender_name: firstResource.sender_name || hrRep?.full_name || '',
      it_dept: firstResource.it_dept || itRep?.department || '',
      sender_dept: firstResource.sender_dept || hrRep?.department || 'Nhân sự'
    });

    setIsDialogOpen(true);
  }, [itRep, hrRep]);

  const handleRecoverResource = useCallback((resource: UserResource) => {
    setRecallingResources([resource]);
    setRecallReason('Nhân viên nghỉ việc');
    setRecallDate(new Date().toISOString().split('T')[0]);
    setShowRecallDialog(true);
  }, []);

  const handleBatchRecall = useCallback((resources: UserResource[]) => {
    setRecallingResources(resources);
    setRecallReason('Nhân viên nghỉ việc');
    setRecallDate(new Date().toISOString().split('T')[0]);
    setShowRecallDialog(true);
  }, []);

  const handleConfirmRecall = async () => {
    if (recallingResources.length === 0) return;
    setSaving(true);
    try {
      const dateStr = fmtDate(recallDate);
      
      const results = [];
      for (const resource of recallingResources) {
        const newNote = `[Thu hồi ${dateStr}] Lý do: ${recallReason}` + 
          (resource.notes ? `\n--- Ghi chú cũ ---\n${resource.notes}` : '');

        const { error } = await supabase
          .from('user_resources')
          .update({
            status: 'REVOKED',
            handover_status: 'NA',
            notes: newNote,
            recall_date: recallDate,
            recall_reason: recallReason,
            updated_at: new Date().toISOString()
          })
          .eq('id', resource.id);

        if (error) throw error;
        results.push(resource.resource_name);
      }

      toast({
        title: "Thu hồi thành công",
        description: recallingResources.length === 1 
          ? `Đã thu hồi tài nguyên: ${results[0]}`
          : `Đã thu hồi ${recallingResources.length} tài nguyên trong đợt này.`
      });

      await loadResources();
      
      // Print handling for the first one or consolidated?
      // For now, let's keep existing print logic for single/multiple
      const recalledDataList = recallingResources.map(r => ({ ...r, status: 'REVOKED' } as UserResource));
      const printData = await prepareHandoverData(recalledDataList);
      
      if (printData) {
        setPrintData({ ...printData, isRecall: true, recallReason, recallDate });
        setShowPrintDialog(true);
      }

    } catch (error) {
       console.error('Error recalling resources:', error);
       toast({
         title: "Lỗi thu hồi",
         description: "Không thể thu hồi một hoặc nhiều tài nguyên.",
         variant: "destructive"
       });
    } finally {
      setSaving(false);
      setShowRecallDialog(false);
      setRecallingResources([]);
    }
  };

  const handleCreateRecallSigningLink = async () => {
    if (recallingResources.length === 0 || !recallReason.trim()) {
      toast({ title: "Thiếu thông tin", description: "Vui lòng nhập lý do thu hồi.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const dateStr = fmtDate(recallDate);
      const firstResource = recallingResources[0];
      const employeeId = firstResource.employee_id || firstResource.user_id || '';

      // 1. Mark resources as REVOKED first
      for (const resource of recallingResources) {
        const newNote = `[Thu hồi ${dateStr}] Lý do: ${recallReason}` + 
          (resource.notes ? `\n--- Ghi chú cũ ---\n${resource.notes}` : '');

        const { error: updateError } = await supabase
          .from('user_resources')
          .update({
            status: 'REVOKED',
            handover_status: 'NA',
            notes: newNote,
            recall_date: recallDate,
            recall_reason: recallReason,
            updated_at: new Date().toISOString()
          })
          .eq('id', resource.id);

        if (updateError) throw updateError;
      }
      
      // 2. Prepare data for Signing
      const recalledDataList = recallingResources.map(r => ({ ...r, status: 'REVOKED' } as UserResource));
      const handoverData = await prepareHandoverData(recalledDataList);

      if (!handoverData) {
        toast({ title: "Lỗi dữ liệu", description: "Không thể chuẩn bị dữ liệu biên bản.", variant: "destructive" });
        return;
      }

      // Check if there is an existing PENDING recall handover for this batch/resource
      const { data: existingHandover } = await supabase
        .from('asset_handovers')
        .select('id, token')
        .eq('status', 'PENDING')
        .eq('is_recall', true)
        .eq('batch_id', firstResource.batch_id || '')
        .maybeSingle();

      setPendingSignData({
        employeeId,
        resources: handoverData,
        resourceId: recallingResources.length === 1 ? firstResource.id : undefined,
        batchId: firstResource.batch_id || undefined,
        isRecall: true,
        recallReason,
        recallDate,
        existingHandoverId: existingHandover?.token 
      });

      setSelectedSignTemplate('KTT');
      setShowRecallDialog(false); 
      setShowSignTemplateSelect(true); 

    } catch (error: any) {
      console.error('Error creating recall signing link:', error);
      toast({ title: "Lỗi", description: "Không thể tạo link ký online.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Import handlers
  const handleImportFile = async (file: File) => {
    if (!file) return;

    try {
      setImporting(true);
      setImportStats(null);

      // Read file content
      const fileContent = await file.text();

      // Import the data
      const result = await UserResourceImportService.importFromCSV(fileContent);

      setImportStats(result);

      if (result.success) {
        toast({
          title: "Import thành công",
          description: `Đã import ${result.imported} tài nguyên. ${result.errors.length > 0 ? `${result.errors.length} lỗi.` : ''}`,
        });

        // Reload resources after successful import
        await loadResources();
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

  // Print handover form


  // Export to Excel
  const handleExportExcel = () => {
    try {
      // Sort resources by employee name for grouping, matching handlePrintList logic
      const sortedResources = [...filteredResourcesByExpiry].sort((a, b) => {
        const nameA = a.profiles?.full_name || '';
        const nameB = b.profiles?.full_name || '';
        return nameA.localeCompare(nameB);
      });

      const exportData: any[] = [];
      let currentEmployeeId = '';

      sortedResources.forEach(resource => {
        const empId = resource.profiles?.employee_code || resource.user_id || 'unknown';
        const empName = resource.profiles?.full_name || 'N/A';
        const dept = resource.profiles?.department || 'N/A';

        // Add a group header row if the employee changes
        if (empId !== currentEmployeeId) {
          currentEmployeeId = empId;
          exportData.push({
            'Mã NV': `👤 NHÂN VIÊN: ${empName} (${empId})`,
            'Nhân viên': '',
            'Phòng ban': `Bộ phận: ${dept}`,
            'Chức vụ': '',
            'Loại tài nguyên': '',
            'Tên tài nguyên': '',
            'Trạng thái': '',
            'Ngày cấp phát': '',
            'Ngày hết hạn': '',
            'Ghi chú': ''
          });
        }

        const typeInfo = getTypeInfo(resource.resource_type);
        const statusInfo = getStatusInfo(resource.status);
        
        // Build detailed resource name with technical focus
        let resourceDetails = resource.resource_name;
        const subDetails = [];
        
        // 1. Access Info (Email, Username)
        if (resource.registered_email) subDetails.push(`📧 Email: ${resource.registered_email}`);
        if (resource.username && resource.resource_type !== 'EMAIL_ACCOUNT') subDetails.push(`👤 Acc: ${resource.username}`);
        
        // 2. Technical Info (SN, Key)
        if (resource.device_serial) subDetails.push(`🔢 SN: ${resource.device_serial}`);
        if (resource.license_key) subDetails.push(`🔑 Key: ${resource.license_key}`);
        
        // 3. Notes
        if (resource.notes) subDetails.push(`📝 Note: ${resource.notes}`);
        
        if (subDetails.length > 0) {
          resourceDetails += "\n" + subDetails.join("\n");
        }
        
        exportData.push({
          'Mã NV': resource.profiles?.employee_code || '---',
          'Nhân viên': resource.profiles?.full_name || 'N/A',
          'Phòng ban': resource.profiles?.department || 'N/A',
          'Chức vụ': resource.profiles?.position || '-',
          'Loại tài nguyên': typeInfo.label,
          'Tên tài nguyên': resourceDetails,
          'Trạng thái': statusInfo.label,
          'Ngày cấp phát': resource.allocated_date ? new Date(resource.allocated_date).toLocaleDateString('vi-VN') : '---',
          'Ngày hết hạn': resource.expiry_date ? new Date(resource.expiry_date).toLocaleDateString('vi-VN') : 'Không có',
          'Ghi chú': resource.notes || ''
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Resources");

      // Auto-size columns
      const colWidths = [
        { wch: 30 }, // Mã NV (Increased for header row)
        { wch: 25 }, // Nhân viên
        { wch: 20 }, // Phòng ban
        { wch: 20 }, // Chức vụ
        { wch: 20 }, // Loại tài nguyên
        { wch: 40 }, // Tên tài nguyên (Increased for notes/details)
        { wch: 15 }, // Trạng thái
        { wch: 15 }, // Ngày cấp phát
        { wch: 15 }, // Ngày hết hạn
        { wch: 30 }  // Ghi chú
      ];
      worksheet['!cols'] = colWidths;

      XLSX.writeFile(workbook, `Danh_sach_tai_nguyen_group_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast({
        title: "Export thành công",
        description: "File Excel đã được tải xuống.",
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Lỗi Export",
        description: "Không thể tạo file Excel.",
        variant: "destructive"
      });
    }
  };

  // Print functionality (uses current page resources)
  const handlePrintList = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // Sort resources by employee name for grouping
    const sortedResources = [...resources].sort((a, b) => {
      const nameA = a.profiles?.full_name || '';
      const nameB = b.profiles?.full_name || '';
      return nameA.localeCompare(nameB);
    });

    let currentEmployeeId = '';
    const tableRows = sortedResources.map(resource => {
      const empId = resource.profiles?.employee_code || resource.user_id || 'unknown';
      const empName = resource.profiles?.full_name || 'N/A';
      const dept = resource.profiles?.department || 'N/A';
      
      let groupHeader = '';
      if (empId !== currentEmployeeId) {
        currentEmployeeId = empId;
        groupHeader = `
          <tr style="background-color: #f1f5f9; font-weight: bold;">
            <td colspan="8" style="padding: 10px 8px; border-bottom: 2px solid #cbd5e1;">
              👤 Nhân viên: ${empName} (${empId}) - Phòng ban: ${dept}
            </td>
          </tr>
        `;
      }

      const typeLabel = resourceTypeOptions.find(t => t.value === resource.resource_type)?.label || resource.resource_type;
      const statusLabel = statusOptions.find(s => s.value === resource.status)?.label || resource.status;
      const allocatedDate = resource.allocated_date ? new Date(resource.allocated_date).toLocaleDateString('vi-VN') : '---';
      const expiryDate = resource.expiry_date ? new Date(resource.expiry_date).toLocaleDateString('vi-VN') : 'Không có';

      // Build extra info for the resource name cell (Access, Technical, Notes)
      let extraInfoHtml = '';
      
      // Access Info
      if (resource.registered_email || (resource.username && resource.resource_type !== 'EMAIL_ACCOUNT')) {
        extraInfoHtml += '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; border-top: 1px solid #efefef; padding-top: 2px;">';
        if (resource.registered_email) extraInfoHtml += `<span style="font-size: 8pt; color: #3b82f6;">📧 ${resource.registered_email}</span>`;
        if (resource.username && resource.resource_type !== 'EMAIL_ACCOUNT') extraInfoHtml += `<span style="font-size: 8pt; color: #64748b;">👤 ${resource.username}</span>`;
        extraInfoHtml += '</div>';
      }

      // Technical Info
      if (resource.device_serial || resource.license_key) {
        extraInfoHtml += '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px;">';
        if (resource.device_serial) extraInfoHtml += `<span style="font-size: 8pt; color: #0d9488;">🔢 SN: ${resource.device_serial}</span>`;
        if (resource.license_key) extraInfoHtml += `<span style="font-size: 8pt; color: #7c3aed; font-family: monospace; background: #f5f3ff; padding: 0 2px;">🔑 ${resource.license_key}</span>`;
        extraInfoHtml += '</div>';
      }

      // Notes
      if (resource.notes) {
        extraInfoHtml += `<div style="font-size: 8pt; color: #71717a; font-style: italic; margin-top: 4px; border-top: 1px dotted #e4e4e7; padding-top: 2px;">📝 ${resource.notes}</div>`;
      }

      return `
        ${groupHeader}
        <tr>
          <td style="text-align: center;">${resource.profiles?.employee_code || '---'}</td>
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
    }).join('');

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Danh sách Tài nguyên Người dùng</title>
          <style>
            @page {
              size: landscape;
              margin: 15mm 15mm 15mm 15mm;
            }
            body { 
              font-family: 'Times New Roman', Times, serif; 
              color: #333; 
              margin: 0; 
              padding: 0; 
              font-size: 11pt;
            }
            /* Header */
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #333;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }
            .header-company {
              font-weight: bold;
              font-size: 14pt;
              text-transform: uppercase;
            }
            .header-doc {
              text-align: right;
              font-size: 10pt;
              color: #666;
            }
            
            h1 { 
              text-align: center; 
              font-size: 18pt; 
              margin: 20px 0;
              text-transform: uppercase;
            }
            
            .meta-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 15px;
              font-style: italic;
              font-size: 10pt;
            }
            
            /* Table */
            table { 
              width: 100%; 
              border-collapse: collapse; 
              table-layout: fixed; /* Ensures the table fits the width */
            }
            th, td { 
              border: 1px solid #000; 
              padding: 6px 8px; 
              text-align: left; 
              word-wrap: break-word; /* Prevents long text from overflowing */
              vertical-align: middle;
            }
            th { 
              background-color: #f2f2f2; 
              font-weight: bold; 
              text-align: center;
              font-size: 11pt;
            }
            td {
              font-size: 10pt;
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
              margin-top: 30px;
              text-align: center;
              font-size: 10pt;
              font-style: italic;
              position: fixed;
              bottom: 0;
              width: 100%;
            }
            
            /* Print Specifics */
            @media print {
              body { margin: 0; }
              .footer { position: fixed; bottom: 0; }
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
            <div><strong>Ngày in:</strong> ${new Date().toLocaleDateString('vi-VN')}</div>
            <div><strong>Tổng số:</strong> ${totalCount} tài nguyên</div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th style="width: 8%;">Mã NV</th>
                <th style="width: 15%;">Tên nhân viên</th>
                <th style="width: 15%;">Phòng ban</th>
                <th style="width: 12%;">Loại tài nguyên</th>
                <th style="width: 25%;">Tên tài nguyên</th>
                <th style="width: 10%;">Trạng thái</th>
                <th style="width: 10%;">Ngày cấp</th>
                <th style="width: 10%;">Ngày hết hạn</th>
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
  // Helper to prepare data for Print or Digital Signature
  const prepareHandoverData = async (resourceOrResources: UserResource | UserResource[]): Promise<ResourceHandoverData | null> => {
    return await fetchHandoverData(resourceOrResources, employeesList, supabase, formatResourceNotes);
  };

  // Create signing link for a specific batch (Added for Grouping Feature)
  const handleCreateBatchSigningLink = useCallback(async (batchId: string) => {
    try {
      const batchResourcesList = resources.filter(r => r.batch_id === batchId);
      if (batchResourcesList.length === 0) {
        toast({ title: "Lỗi", description: "Không tìm thấy tài nguyên trong đợt này.", variant: "destructive" });
        return;
      }
      
      const data = await prepareHandoverData(batchResourcesList);
      if (!data) return;

      const employeeId = batchResourcesList[0].employee_id;
      if (!employeeId) {
        toast({ title: "Thiếu thông tin nhân viên", variant: "destructive" });
        return;
      }

      // 1. Check for existing batch handover
      const { data: existingBatch } = await supabase
        .from('asset_handovers')
        .select('token, status')
        .eq('batch_id', batchId)
        .order('status', { ascending: false }) // 'SIGNED' first
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingBatch && existingBatch.status === 'SIGNED') {
        const link = `${window.location.origin}/handover/sign/${existingBatch.token}`;
        setHandoverLink(link);
        setShowHandoverDialog(true);
        toast({ 
          title: "Đã ký", 
          description: "Đợt này đã được ký biên bản gộp." 
        });
        return;
      }

      // Show template selection
      const defaultComp = companies.find(c => c.is_default) || companies[0];
      setSelectedSignTemplate(defaultComp?.code || defaultComp?.id || ''); 
      setPendingSignData({
        employeeId: employeeId,
        resources: data,
        batchId: batchId,
        existingHandoverId: (existingBatch && (existingBatch as any).status === 'PENDING') ? (existingBatch as any).token : undefined // Store token for update if pending
      });
      setShowSignTemplateSelect(true);

    } catch (error: any) {
      console.error("Create Batch Link Error", error);
      toast({ title: "Lỗi tạo link ký", description: error.message, variant: "destructive" });
    }
  }, [resources, prepareHandoverData, toast, companies]);

  const handlePrintBatchHandover = useCallback(async (batchId: string) => {
    try {
      const { data: batchRes, error } = await supabase
        .from('user_resources')
        .select(`
          *,
          profiles:user_id (*),
          assets:related_asset_id (*)
        `)
        .eq('batch_id', batchId);
        
      if (error) throw error;
      if (!batchRes || batchRes.length === 0) return;
      
      const data = await prepareHandoverData(batchRes as UserResource[]);
      if (data) {
        setPrintData(data);
        setShowPrintDialog(true);
      }
    } catch (error: any) {
      console.error("Print Batch Error", error);
      toast({ title: "Lỗi in ấn", description: error.message, variant: "destructive" });
    }
  }, [prepareHandoverData, toast]);

  const handlePrintHandoverForm = useCallback(async (resource: UserResource) => {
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
  }, [handlePrintBatchHandover, prepareHandoverData, toast]);

  const handleCreateSigningLink = useCallback(async (resource: UserResource) => {
    if (resource.batch_id) {
      return handleCreateBatchSigningLink(resource.batch_id);
    }
    try {
      const data = await prepareHandoverData(resource);
      if (!data) return;

      // Ensure we have a valid employee_id (UUID)
      const empId = resource.employee_id;
      if (!empId) {
        toast({ 
          title: "Thiếu thông tin nhân viên", 
          description: "Tài nguyên cần được liên kết với một bản ghi Nhân viên để tạo link ký online.", 
          variant: "destructive" 
        });
        return;
      }

      // 1. Check for existing PENDING or SIGNED handover for this resource
      const { data: existingHandover } = await supabase
        .from('asset_handovers')
        .select('token, status')
        .contains('resources', { resources: [{ id: resource.id }] })
        .order('status', { ascending: false }) // 'SIGNED' first
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingHandover && existingHandover.status === 'SIGNED') {
        // Reuse existing token only for SIGNED
        const link = `${window.location.origin}/handover/sign/${existingHandover.token}`;
        setHandoverLink(link);
        setShowHandoverDialog(true);
        toast({ 
          title: "Đã ký", 
          description: "Tài nguyên này đã được ký biên bản." 
        });
        return;
      }

      // Show template selection instead of creating immediately
      setSelectedSignTemplate('KTT'); // Reset to default
      setPendingSignData({
        employeeId: empId,
        resources: data,
        resourceId: resource.id,
        existingHandoverId: (existingHandover && (existingHandover as any).status === 'PENDING') ? (existingHandover as any).token : undefined // Store token for update if pending
      });
      setShowSignTemplateSelect(true);

    } catch (error: any) {
      console.error("Create Link Error", error);
      toast({ 
        title: "Lỗi tạo link ký", 
        description: error.message || "Không thể tạo link ký online", 
        variant: "destructive" 
      });
    }
  }, [prepareHandoverData, toast, handleCreateBatchSigningLink]);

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
        status: 'PENDING',
        batch_id: pendingSignData.batchId || null,
        template_type: selectedSignTemplate,
        is_recall: pendingSignData.isRecall || false,
        recall_reason: pendingSignData.recallReason || null,
        recall_date: pendingSignData.recallDate || null
      };

      console.log(pendingSignData.existingHandoverId ? "Updating signing link..." : "Creating signing link with payload:", payload);

      let error;
      if (pendingSignData.existingHandoverId) {
        // Update existing record
        const { error: updateError } = await supabase
          .from('asset_handovers')
          .update(payload)
          .eq('token', pendingSignData.existingHandoverId);
        error = updateError;
      } else {
        // Insert new record
        const { error: insertError } = await supabase
          .from('asset_handovers')
          .insert([payload]);
        error = insertError;
      }

      if (error) {
        // Handle common schema errors: PGRST204 (column not found), 42703 (undefined column)
        const errorCode = (error as any).code;
        const errorMessage = error.message || '';
        
        if (errorCode === 'PGRST204' || errorCode === '42703' || errorMessage.includes('column')) {
          console.warn("Retrying insert/update without template_type/batch_id due to legacy schema:", error);
          
          const legacyPayload = {
            employee_id: payload.employee_id,
            created_by: payload.created_by,
            resources: payload.resources,
            token: payload.token,
            status: payload.status
          };

          let retryError;
          if (pendingSignData.existingHandoverId) {
            const { error: rError } = await supabase
              .from('asset_handovers')
              .update(legacyPayload)
              .eq('token', pendingSignData.existingHandoverId);
            retryError = rError;
          } else {
            const { error: rError } = await supabase
              .from('asset_handovers')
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
      setShowSignTemplateSelect(false);
      setPendingSignData(null);
      setShowHandoverDialog(true);
      toast({ title: "Thành công", description: "Đã tạo link ký online thành công!" });
    } catch (error: any) {
      console.error("Confirm Create Link Error", error);
      toast({ 
        title: "Lỗi tạo link ký", 
        description: error.message || "Không thể khởi tạo yêu cầu ký online.", 
        variant: "destructive" 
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
        toast({ title: "Thông báo", description: "Vui lòng chọn ít nhất một tài nguyên để in." });
        return;
      }
      
      const selectedResources = resources.filter(r => selectedIds.has(r.id));
      const data = await prepareHandoverData(selectedResources);
      if (data) {
        setPrintData(data);
        setShowPrintDialog(true);
      }
    } catch (error: any) {
      console.error("Bulk Print Error", error);
      toast({ title: "Lỗi in ấn", description: error.message, variant: "destructive" });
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
      
      <div className="ur-body">
        {/* Top Header */}
        <div className="flex justify-between items-center mb-2 mt-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Tài Nguyên Người Dùng</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {can.addUserResource() && (
              <Button onClick={() => handleOpenDialog()} className="bg-red-600 hover:bg-red-700 text-white border-none h-8 text-xs gap-1.5 px-4 font-bold shadow-lg shadow-red-200 transition-all active:scale-[0.98]">
                <Plus className="w-3.5 h-3.5" /> Cấp phát tài nguyên
              </Button>
            )}
            <div className="flex items-center gap-1 bg-slate-100/50 p-1 rounded-lg border border-slate-200/60">
              <ImportButton 
                config={userResourcesImportConfig} 
                onImportComplete={() => loadResources()}
              />
              <ExportButton 
                exportConfig={userResourcesExportConfig} 
                importConfig={userResourcesImportConfig}
              />
            </div>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-slate-200" onClick={handlePrintList}><Printer className="w-3.5 h-3.5" /> In danh sách</Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => loadResources()}><RefreshCw className="w-3.5 h-3.5" /></Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Tổng tài nguyên</div>
            <div className="stat-val">{stats.total}</div>
            <div className="stat-sub">Đã được cấp phát</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Đang hoạt động</div>
            <div className="stat-val green">{stats.active}</div>
            <div className="stat-sub">Sử dụng ổn định</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Đợt bàn giao</div>
            <div className="stat-val amber">{stats.batches}</div>
            <div className="stat-sub">Tổng số đợt cấp phát</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Hết hạn / Sắp hết</div>
            <div className="stat-val red">{stats.expired + stats.expiring}</div>
            <div className="stat-sub">{stats.expired} đã hết, {stats.expiring} sắp hết</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="filter-card">
          {/* Employee Filter Combobox */}
          <Popover open={openEmployeeCombobox} onOpenChange={setOpenEmployeeCombobox}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openEmployeeCombobox}
                className="h-9 w-[220px] justify-between text-xs font-normal border-slate-200 bg-white"
              >
                <div className="flex items-center gap-2 truncate">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">
                    {employeeFilter !== "all"
                      ? employeesList.find((emp) => emp.id === employeeFilter)?.full_name
                      : "Mọi nhân viên"}
                  </span>
                </div>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[220px] p-0">
              <Command>
                <CommandInput placeholder="Tìm nhân viên..." className="h-9" />
                <CommandList className="max-h-[300px]">
                  <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="all"
                      onSelect={() => {
                        setEmployeeFilter("all");
                        setOpenEmployeeCombobox(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          employeeFilter === "all" ? "opacity-100" : "opacity-0"
                        )}
                      />
                      Mọi nhân viên
                    </CommandItem>
                    {employeesList.map((emp) => (
                      <CommandItem
                        key={emp.id}
                        value={emp.id + " " + emp.full_name + " " + (emp.employee_code || "")}
                        onSelect={() => {
                          setEmployeeFilter(emp.id);
                          setOpenEmployeeCombobox(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            employeeFilter === emp.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-medium">{emp.full_name}</span>
                          <span className="text-[10px] text-slate-400">{emp.employee_code || "N/A"}</span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <div className="relative flex-1 min-w-[180px]">
            <Input 
              placeholder="Tìm tên tài nguyên, nội dung..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
              className="h-9 text-xs pl-8 border-slate-200 shadow-none focus-visible:ring-0"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.75 text-slate-400" />
          </div>

          <div className="seg-styled">
            <button className={cn("seg-btn-styled", activeTab==='all' && "on")} onClick={()=>setActiveTab('all')}>Tất cả</button>
            <button className={cn("seg-btn-styled", activeTab==='active' && "on")} onClick={()=>setActiveTab('active')}>Đang hoạt động</button>
            <button className={cn("seg-btn-styled", activeTab==='expiring' && "on")} onClick={()=>setActiveTab('expiring')}>Sắp hết hạn</button>
            <button className={cn("seg-btn-styled", activeTab==='expired' && "on")} onClick={()=>setActiveTab('expired')}>Hết hạn</button>
            <button className={cn("seg-btn-styled", activeTab==='handover' && "on")} onClick={()=>setActiveTab('handover')}>Bàn giao</button>
          </div>

          <select title="Phòng ban" className="h-9 text-xs border border-slate-200 rounded px-3 bg-white min-w-[140px]" value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)}>
            <option value="all">Mọi phòng ban</option>
            {Array.from(new Set(employeesList.map(e => e.department).filter(Boolean))).sort().map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <select title="Loại" className="h-9 text-xs border border-slate-200 rounded px-3 bg-white min-w-[140px]" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">Mọi loại hình</option>
            {Object.entries(RESOURCE_TYPE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
          </select>

          <select title="Năm" className="h-9 text-xs border border-slate-200 rounded px-3 bg-white min-w-[100px]" value={allocationYearFilter} onChange={e => setAllocationYearFilter(e.target.value)}>
            <option value="all">Mọi năm</option>
            {[...Array(5)].map((_,i) => { const y = new Date().getFullYear()-i; return <option key={y} value={y.toString()}>Năm {y}</option>; })}
          </select>

          <Button variant="ghost" size="sm" className="h-9 text-xs text-slate-400 px-3" onClick={() => {
             setSearchTerm(''); setEmployeeFilter('all'); setDepartmentFilter('all'); setTypeFilter('all'); setAllocationYearFilter('all'); setExpiryFilter('all');
          }}>Xóa lọc</Button>
        </div>

        {/* Main Resource List */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
          {selectedIds.size > 0 && (
            <div className="bg-blue-50/80 px-4 py-2 flex justify-between items-center border-b border-blue-100 animate-in fade-in slide-in-from-top-1">
              <span className="text-xs font-semibold text-blue-700">Đã chọn {selectedIds.size} tài nguyên</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="h-7 text-[10px] border-blue-200 bg-white" onClick={() => handleBulkPrintHandover()}>
                  <Printer className="w-3 h-3 mr-1" /> In gộp biên bản
                </Button>
                <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={() => setShowBulkDeleteDialog(true)}>
                  <Trash2 className="w-3 h-3 mr-1" /> Xóa hàng loạt
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={() => setSelectedIds(new Set())}>Hủy</Button>
              </div>
            </div>
          )}

          {/* Table Header */}
          <div className="grid grid-cols-[40px_140px_140px_1fr_140px_140px_120px_120px_160px] bg-slate-50/50 border-bottom border-slate-200 py-2 px-3 items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex justify-center">
              <input type="checkbox" checked={selectedIds.size === filteredResourcesByExpiry.length && filteredResourcesByExpiry.length > 0} onChange={handleSelectAll} className="h-4 w-4 rounded border-gray-300 text-primary" />
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('employee')}>
              Mã NV / Nhân viên {sortField === 'employee' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('department')}>
              Phòng ban {sortField === 'department' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('resource_name')}>
              Thông tin tài nguyên {sortField === 'resource_name' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('status')}>
              Trạng thái {sortField === 'status' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div>Bàn giao</div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('allocated_date')}>
              Ngày cấp {sortField === 'allocated_date' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-600 transition-colors" onClick={() => handleSort('expiry_date')}>
              Hạn dùng / Thu hồi {sortField === 'expiry_date' ? (sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
            </div>
            <div className="text-right">Thao tác</div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[calc(100vh-380px)]">
            {filteredResourcesByExpiry.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center gap-2">
                <FileText className="w-8 h-8 text-slate-200" />
                <p className="text-sm text-slate-400">Không tìm thấy dữ liệu tài nguyên phù hợp</p>
              </div>
            ) : (
              <>
                {/* Batches */}
                {Object.entries(groupedBatches.groups).map(([bid, res]) => (
                   <BatchGroupComponent 
                    key={bid}
                    batchId={bid}
                    resources={res}
                    selectedIds={selectedIds}
                    onToggleItem={handleSelectToggle}
                    isOpen={expandedBatches.has(bid)}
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
                    onPrintBatchFromTemplate={handlePrintBatchFromTemplate}
                    onRecallBatch={handleBatchRecall}
                    canEdit={can.editUserResource()}
                    canDelete={can.deleteUserResource()}
                  />
                ))}
                
                {/* No Batch Items */}
                <div className="bg-slate-50/30">
                    <div className="px-5 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 flex items-center gap-2">
                       <div className="w-1.5 h-1.5 rounded-full bg-slate-300" /> Tài nguyên lẻ (Không thuộc đợt)
                    </div>
                    {groupedBatches.noBatch.map(item => (
                      <UserResourceTableRow
                        key={item.id}
                        resource={item}
                        selectedIds={selectedIds}
                        onSelectToggle={handleSelectToggle}
                        onRecall={handleRecoverResource}
                        onEdit={handleOpenDialog}
                        onDelete={handleDelete}
                        onPrint={handlePrintHandoverForm}
                        onSign={handleCreateSigningLink}
                        onPrintFromTemplate={handlePrintFromTemplate}
                        canEdit={can.editUserResource()}
                        canDelete={can.deleteUserResource()}
                      />
                    ))}
                  </div>
              </>
            )}
          </div>


          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200 sm:px-6">
              <div className="flex flex-1 justify-between sm:hidden">
                <Button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} variant="outline" size="sm">Trước</Button>
                <Button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} variant="outline" size="sm">Sau</Button>
              </div>
              <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <p className="text-sm text-slate-700">
                    Hiển thị <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span> đến <span className="font-medium">{Math.min(currentPage * pageSize, totalCount)}</span> trong số <span className="font-medium">{totalCount}</span> kết quả
                  </p>
                  <div className="flex items-center gap-1.5 ml-4">
                    <span className="text-xs text-slate-500">Số dòng:</span>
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
                  <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                    <Button variant="outline" className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <span className="sr-only">Previous</span>❮
                    </Button>
                    <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-offset-0">
                      {currentPage} / {totalPages}
                    </span>
                    <Button variant="outline" className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      <span className="sr-only">Next</span>❯
                    </Button>
                  </nav>
                </div>
              </div>
            </div>
          )}
      </div>
      
      {/* Bulk Delete Confirmation Dialog */}
      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa hàng loạt</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa {selectedIds.size} tài nguyên đã chọn?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete}>
              Xóa {selectedIds.size} tài nguyên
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
            <DialogTitle className="text-red-600">Xác nhận Thu hồi Tài nguyên</DialogTitle>
            <DialogDescription>
              {recallingResources.length === 1 ? (
                <>Bạn chuẩn bị thu hồi tài nguyên <span className="font-bold text-slate-800">{recallingResources[0]?.resource_name}</span> từ nhân viên <span className="font-bold text-slate-800">{recallingResources[0]?.profiles?.full_name}</span>.</>
              ) : (
                <>Bạn chuẩn bị thu hồi <span className="font-bold text-slate-800 text-red-600">{recallingResources.length} tài nguyên</span> trong đợt này từ nhân viên <span className="font-bold text-slate-800">{recallingResources[0]?.profiles?.full_name}</span>.</>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid items-center gap-2">
              <Label htmlFor="recallReason">Lý do thu hồi</Label>
              <Input
                id="recallReason"
                value={recallReason}
                onChange={(e) => setRecallReason(e.target.value)}
                placeholder="VD: Nhân viên nghỉ việc, Đổi thiết bị mới..."
              />
            </div>
            <div className="grid items-center gap-2">
              <Label htmlFor="recallDate">Ngày thu hồi</Label>
              <Input
                id="recallDate"
                type="date"
                value={recallDate}
                onChange={(e) => setRecallDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowRecallDialog(false)} className="sm:flex-1">
              Hủy
            </Button>
            <Button 
              variant="outline" 
              className="border-blue-200 text-blue-700 hover:bg-blue-50 sm:flex-1"
              onClick={handleCreateRecallSigningLink} 
              disabled={saving || !recallReason.trim()}
            >
              {saving ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <ExternalLink className="h-4 w-4 mr-2" />}
              Xác nhận & Tạo link ký online
            </Button>
            <Button variant="destructive" onClick={handleConfirmRecall} disabled={saving || !recallReason.trim()} className="sm:flex-1">
              {saving ? 'Đang xử lý...' : 'Xác nhận thu hồi & In'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Handover Link Dialog */}
      <Dialog open={showHandoverDialog} onOpenChange={setShowHandoverDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>✅ Link Bàn giao đã tạo</DialogTitle>
            <DialogDescription>
              Gửi link này cho nhân viên để thực hiện ký nhận bàn giao kỹ thuật số.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2 mt-4">
            <Input value={handoverLink} readOnly />
            <Button onClick={() => {
              navigator.clipboard.writeText(handoverLink);
              toast({ title: "Đã sao chép", description: "Link bàn giao đã được copy vào clipboard" });
            }} size="icon">
              <span className="sr-only">Copy</span>
              📋
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowHandoverDialog(false)}>Đóng</Button>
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

      {/* Import Dialog */}
      < Dialog open={showImportDialog} onOpenChange={setShowImportDialog} >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>📤 Import Tài nguyên từ CSV</DialogTitle>
            <DialogDescription>
              Upload file CSV chứa thông tin tài nguyên người dùng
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
                    File CSV với cấu trúc: user_id, resource_type, resource_name, username, access_url, license_key, allocated_date, expiry_date, status, handover_status, handover_to_user_id, handover_date, handover_notes, notes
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

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="text-sm font-medium text-blue-800 mb-2">💡 Hướng dẫn:</div>
                  <ul className="text-xs text-blue-700 space-y-1">
                    <li>• Tải mẫu CSV từ button "Mẫu CSV" ở header</li>
                    <li>• Điền thông tin theo đúng format cột</li>
                    <li>• resource_type: EMAIL_ACCOUNT, SYSTEM_ACCESS, SOFTWARE_LICENSE, VPN_ACCESS, CLOUD_SERVICE, DATABASE_ACCESS, APPLICATION_ACCESS, OTHER</li>
                    <li>• status: ACTIVE, INACTIVE, EXPIRED, REVOKED, PENDING</li>
                    <li>• handover_status: NOT_STARTED, IN_PROGRESS, COMPLETED, NA</li>
                  </ul>
                </div>
              </div>
            )}

            {importStats && (
              <div className="space-y-3">
                <div className={`p-3 rounded-lg ${importStats.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border`}>
                  <div className="font-medium text-sm">
                    {importStats.success ? '✅ Import thành công' : '❌ Import thất bại'}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Đã import: {importStats.imported} tài nguyên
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

      {/* Template Selection Modal for Signing */}
      {showSignTemplateSelect && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md border border-zinc-100 animate-in zoom-in-95 duration-200">
                <h3 className="text-xl font-bold mb-1 text-zinc-900">Chọn mẫu ký online</h3>
                <p className="text-sm text-zinc-500 mb-6">Chọn mẫu biên bản bàn giao để nhân viên ký online.</p>
                <div className="grid grid-cols-1 gap-4 mb-8 max-h-[400px] overflow-y-auto pr-1">
                    {companies.length > 0 ? (
                      companies.map((company) => (
                        <button
                            key={company.id}
                            onClick={() => setSelectedSignTemplate(company.code || company.id)}
                            className={`flex items-center gap-4 border-2 rounded-xl p-5 text-left transition-all ${
                                selectedSignTemplate === (company.code || company.id)
                                    ? 'border-zinc-900 bg-zinc-50 ring-4 ring-zinc-900/5'
                                    : 'border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50/50'
                            }`}
                            style={selectedSignTemplate === (company.code || company.id) ? { borderColor: company.color_theme || '#18181b', backgroundColor: `${company.color_theme}08` || '#fafafa' } : {}}
                        >
                            <div 
                              className={`w-12 h-12 rounded-lg flex items-center justify-center ${selectedSignTemplate === (company.code || company.id) ? 'text-white' : 'bg-zinc-100 text-zinc-400'}`}
                              style={selectedSignTemplate === (company.code || company.id) ? { backgroundColor: company.color_theme || '#18181b' } : {}}
                            >
                                {company.company_logo_url ? (
                                  <img src={company.company_logo_url} className="w-8 h-8 object-contain brightness-0 invert" alt="" />
                                ) : (
                                  <FileText className="w-6 h-6" />
                                )}
                            </div>
                            <div className="flex-1">
                                <span className="font-bold text-sm block text-zinc-900">{company.company_name}</span>
                                <span className="text-xs text-zinc-500 line-clamp-1">{company.company_full_name}</span>
                            </div>
                            {selectedSignTemplate === (company.code || company.id) && (
                              <div 
                                className="w-5 h-5 rounded-full flex items-center justify-center"
                              >
                                <Check className="w-3 h-3 text-white" />
                              </div>
                            )}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="notes">Ghi chú chung</Label>
                        <Textarea
                          id="notes"
                          value={formData.notes}
                          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                          rows={4}
                          placeholder="Các thông tin bổ sung, lưu ý đặc biệt..."
                        />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs >

                <DialogFooter className="mt-6 flex justify-between sm:justify-between w-full">
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>
                    <X className="h-4 w-4 mr-2" />
                    Hủy
                  </Button>
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="secondary" 
                      onClick={(e) => handleSubmit(e, true)} 
                      disabled={saving}
                      className="bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
                    >
                      {saving ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Printer className="h-4 w-4 mr-2" />
                      )}
                      Xác nhận & In phiếu
                    </Button>
                    <Button type="submit" disabled={saving}>
                      {saving ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      {editingResource ? 'Cập nhật' : 'Xác nhận'}
                    </Button>
                  </div>
                </DialogFooter>
                  </form >
                );
              })()}
            </DialogContent >
          </Dialog >

          {/* Import Dialog */}
          < Dialog open={showImportDialog} onOpenChange={setShowImportDialog} >
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>📤 Import Tài nguyên từ CSV</DialogTitle>
                <DialogDescription>
                  Upload file CSV chứa thông tin tài nguyên người dùng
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
                        File CSV với cấu trúc: user_id, resource_type, resource_name, username, access_url, license_key, allocated_date, expiry_date, status, handover_status, handover_to_user_id, handover_date, handover_notes, notes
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

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="text-sm font-medium text-blue-800 mb-2">💡 Hướng dẫn:</div>
                      <ul className="text-xs text-blue-700 space-y-1">
                        <li>• Tải mẫu CSV từ button "Mẫu CSV" ở header</li>
                        <li>• Điền thông tin theo đúng format cột</li>
                        <li>• resource_type: EMAIL_ACCOUNT, SYSTEM_ACCESS, SOFTWARE_LICENSE, VPN_ACCESS, CLOUD_SERVICE, DATABASE_ACCESS, APPLICATION_ACCESS, OTHER</li>
                        <li>• status: ACTIVE, INACTIVE, EXPIRED, REVOKED, PENDING</li>
                        <li>• handover_status: NOT_STARTED, IN_PROGRESS, COMPLETED, NA</li>
                      </ul>
                    </div>
                  </div>
                )}

                {importStats && (
                  <div className="space-y-3">
                    <div className={`p-3 rounded-lg ${importStats.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border`}>
                      <div className="font-medium text-sm">
                        {importStats.success ? '✅ Import thành công' : '❌ Import thất bại'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Đã import: {importStats.imported} tài nguyên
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

          {/* Template Selection Modal for Signing */}
          {showSignTemplateSelect && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md border border-zinc-100 animate-in zoom-in-95 duration-200">
                    <h3 className="text-xl font-bold mb-1 text-zinc-900">Chọn mẫu ký online</h3>
                    <p className="text-sm text-zinc-500 mb-6">Chọn mẫu biên bản bàn giao để nhân viên ký online.</p>
                    <div className="grid grid-cols-1 gap-4 mb-8 max-h-[400px] overflow-y-auto pr-1">
                        {companies.length > 0 ? (
                          companies.map((company) => (
                            <button
                                key={company.id}
                                onClick={() => setSelectedSignTemplate(company.code || company.id)}
                                className={`flex items-center gap-4 border-2 rounded-xl p-5 text-left transition-all ${
                                    selectedSignTemplate === (company.code || company.id)
                                        ? 'border-zinc-900 bg-zinc-50 ring-4 ring-zinc-900/5'
                                        : 'border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50/50'
                                }`}
                                style={selectedSignTemplate === (company.code || company.id) ? { borderColor: company.color_theme || '#18181b', backgroundColor: `${company.color_theme}08` || '#fafafa' } : {}}
                            >
                                <div 
                                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${selectedSignTemplate === (company.code || company.id) ? 'text-white' : 'bg-zinc-100 text-zinc-400'}`}
                                  style={selectedSignTemplate === (company.code || company.id) ? { backgroundColor: company.color_theme || '#18181b' } : {}}
                                >
                                    {company.company_logo_url ? (
                                      <img src={company.company_logo_url} className="w-8 h-8 object-contain brightness-0 invert" alt="" />
                                    ) : (
                                      <FileText className="w-6 h-6" />
                                    )}
                                </div>
                                <div className="flex-1">
                                    <span className="font-bold text-sm block text-zinc-900">{company.company_name}</span>
                                    <span className="text-xs text-zinc-500 line-clamp-1">{company.company_full_name}</span>
                                </div>
                                {selectedSignTemplate === (company.code || company.id) && (
                                  <div 
                                    className="w-5 h-5 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: company.color_theme || '#18181b' }}
                                  >
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                )}
                            </button>
                          ))
                        ) : (
                          <div className="py-8 text-center border-2 border-dashed border-zinc-100 rounded-xl">
                            <RefreshCw className="w-8 h-8 mx-auto text-zinc-200 animate-spin mb-2" />
                            <p className="text-xs text-zinc-400">Đang tải danh sách công ty...</p>
                          </div>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold" onClick={() => { setShowSignTemplateSelect(false); setPendingSignData(null); }}>Hủy</Button>
                        <Button 
                          className={cn(
                            "flex-1 h-12 rounded-xl font-bold transition-all active:scale-[0.98]",
                            selectedSignTemplate ? "text-white shadow-xl" : "bg-zinc-100 text-zinc-400 opacity-50"
                          )}
                          style={selectedSignTemplate ? { 
                            backgroundColor: companies.find(c => (c.code || c.id) === selectedSignTemplate)?.color_theme || '#18181b',
                            boxShadow: `0 10px 15px -3px ${companies.find(c => (c.code || c.id) === selectedSignTemplate)?.color_theme}40`
                          } : {}}
                          onClick={confirmCreateSigningLink}
                          disabled={saving || !selectedSignTemplate}
                        >
                            {saving ? (
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <ExternalLink className="w-4 h-4 mr-2" />
                            )}
                            Tạo link ngay
                        </Button>
                    </div>
                </div>
            </div>
          )}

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
