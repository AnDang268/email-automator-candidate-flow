/**
 * 📦 Basic Assets Manager - Vercel UI Standard
 *
 * Complete CRUD with pagination, bulk actions, and responsive design
 * Follows Pattern 8 (Bulk Operations) + Pattern 9 (Pagination & Sorting)
 */

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  HeaderActionButton,
  HeaderActionButtonGroup,
} from "@/components/ui/header-action-button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  FullScreenDialogContent,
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
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { BulkActionToolbar } from "@/components/ui/bulk-action-toolbar";
import {
  AssetTableHeader,
  FilterOption,
} from "@/components/ui/asset-table-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AssetLabelDesigner } from "./printing/AssetLabelDesigner";
import {
  Plus,
  X,
  Package,
  RefreshCw,
  User,
  RotateCcw,
  Download,
  Check,
  ChevronsUpDown,
  Upload,
  Wrench,
  ClipboardList,
  BarChart3,
  History,
  FileText,
  Printer,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { DatabaseSetupService } from "@/services/databaseSetupService";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import * as XLSX from "xlsx";
import { AssetImportWizard } from "@/components/AssetImportWizard";
import { AssetAssignmentWizard } from "@/components/AssetAssignmentWizard";
import { AssetMaintenanceDialog } from "./AssetMaintenanceDialog";
import { AssetFormDialog } from "./assets/AssetFormDialog";
import { AssetTableRow } from "./assets/AssetTableRow";
import { AssetRotationHistoryDialog } from "./assets/AssetRotationHistoryDialog";
import { AssetDisposalReport } from "./assets/AssetDisposalReport";

interface BasicAsset {
  id: string;
  asset_code: string;
  asset_name: string;
  description?: string;
  category: string;
  department: string;
  department_code?: string;
  location?: string;
  status:
    | "ACTIVE"
    | "MAINTENANCE"
    | "RETIRED"
    | "LOST"
    | "DAMAGED"
    | "DISPOSED"
    | "TRANSFERRED"
    | "RESERVED";
  condition: "NEW" | "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "BROKEN";
  purchase_date?: string;
  purchase_price?: number;
  assigned_to?: string; // Legacy field, kept for UI display if needed
  employee_id?: string;
  serial_number?: string;
  manufacturer?: string;
  model?: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  gpu?: string;
  os?: string;
  os_version?: string;
  hostname?: string;
  ip_address?: string;
  mac_address?: string;
  phone_number?: string;
  imei?: string;
  carrier?: string;
  data_plan?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  quantity?: number;
  quantity_allocated?: number;
  warranty_end_date?: string;
  supplier?: string;
  current_value?: number;
  software_license_id?: string;
  licensing_type?: string;
  seat_count?: number;
  billing_cycle?: string;
  budget_item_id?: string | null;
  label_asset_code?: string;
  vendor_name?: string;
  subscription_renew_date?: string;
  is_subscription?: boolean;
  disposal_date?: string;
  disposal_price?: number;
  disposal_recipient?: string;
  disposal_reason?: string;
  disposal_method?: string;
}

type FormData = Omit<
  BasicAsset,
  "id" | "created_at" | "updated_at" | "created_by"
>;

const defaultFormData: FormData = {
  asset_code: "",
  asset_name: "",
  category: "OTHER",
  description: "",
  department: "",
  department_code: "",
  location: "",
  status: "ACTIVE",
  condition: "GOOD",
  purchase_date: "",
  purchase_price: 0,
  employee_id: "",
  notes: "",
  quantity: 1,
  serial_number: "",
  manufacturer: "",
  model: "",
  cpu: "",
  ram: "",
  storage: "",
  gpu: "",
  os: "",
  os_version: "",
  hostname: "",
  ip_address: "",
  mac_address: "",
  phone_number: "",
  imei: "",
  carrier: "",
  data_plan: "",
  warranty_end_date: "",
  supplier: "",
  current_value: 0,
  software_license_id: "",
  licensing_type: "SUBSCRIPTION",
  seat_count: 1,
  billing_cycle: "YEARLY",
  vendor_name: "",
  subscription_renew_date: "",
  is_subscription: true,
  budget_item_id: "",
  label_asset_code: "",
  disposal_date: "",
  disposal_price: 0,
  disposal_recipient: "",
  disposal_reason: "",
  disposal_method: "SOLD",
};

const defaultCategoryOptions = [
  { value: "COMPUTER", label: "Computer", icon: "💻" },
  { value: "SERVER", label: "Server", icon: "🖥️" },
  { value: "MOBILE", label: "Mobile Device", icon: "📱" },
  { value: "PRINTER", label: "Printer", icon: "🖨️" },
  { value: "CAMERA", label: "Camera", icon: "📷" },
  { value: "MEETING_EQUIPMENT", label: "Meeting Equipment", icon: "📽️" },
  { value: "SOFTWARE", label: "Software", icon: "💿" },
  { value: "CABLE", label: "Cable", icon: "🔌" },
  { value: "ACCESSORY", label: "Accessory / CCDC", icon: "⌨️" },
  { value: "OTHER", label: "Other", icon: "📦" },
];

const conditionOptions = [
  {
    value: "NEW",
    label: "New",
    color: "bg-green-100 text-green-800",
    icon: "✨",
  },
  {
    value: "GOOD",
    label: "Good",
    color: "bg-blue-100 text-blue-800",
    icon: "👍",
  },
  {
    value: "FAIR",
    label: "Fair",
    color: "bg-yellow-100 text-yellow-800",
    icon: "⚡",
  },
  {
    value: "POOR",
    label: "Poor",
    color: "bg-red-100 text-red-800",
    icon: "💀",
  },
];
// Hardcoded departments removed in favor of dynamic fetching

// Column configurations for resizable table
const tableColumns = [
  { key: "checkbox", minWidth: 50, defaultWidth: 50 },
  { key: "stt", minWidth: 60, defaultWidth: 60 },
  { key: "asset_code", minWidth: 120, defaultWidth: 130 },
  { key: "label_asset_code", minWidth: 120, defaultWidth: 120 },
  { key: "printQty", minWidth: 80, defaultWidth: 80 },
  { key: "asset_name", minWidth: 150, defaultWidth: 220 },
  { key: "category", minWidth: 110, defaultWidth: 120 },
  { key: "department", minWidth: 100, defaultWidth: 120 },
  { key: "status", minWidth: 110, defaultWidth: 120 },
  { key: "condition", minWidth: 100, defaultWidth: 110 },
  { key: "quantity", minWidth: 80, defaultWidth: 90 },
  { key: "price", minWidth: 110, defaultWidth: 120 },
  { key: "actions", minWidth: 90, defaultWidth: 100 },
];

const ASSET_MANAGER_STYLE = `
  .asset-container {
    background: #fafafa;
    min-height: 100vh;
  }
  .asset-card {
    border-radius: 24px;
    border: 1px solid #f4f4f5;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  }
  .header-gradient {
    background: linear-gradient(to bottom, #fff, #fafafa);
    border-bottom: 1px solid #f4f4f5;
    padding: 32px 32px 24px;
  }
  .asset-table-row {
    transition: all 0.2s ease;
  }
  .asset-table-row:hover {
    background: #fafafa !important;
  }
  .asset-badge-new {
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 2px 8px;
  }
  .rpt-zone-c table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8pt;
  }
  .rpt-zone-c th {
    background: #f4f4f5;
    color: #1a1a1a;
    font-weight: 700;
    text-transform: uppercase;
    padding: 8px;
    border: 1px solid #e4e4e7;
    text-align: left;
  }
  .rpt-zone-c td {
    padding: 6px 8px;
    border: 1px solid #e4e4e7;
  }
  @media print {
    @page { 
      size: A4 landscape; 
      margin: 10mm 15mm; 
    }
    * { 
      -webkit-print-color-adjust: exact !important; 
      print-color-adjust: exact !important; 
      color-adjust: exact !important;
    }

    /* General Hiding Strategy — Visibility hidden allows Portals to stay active but hides UI */
    body { 
      visibility: hidden !important; 
      background: white !important;
    }

    /* EXPLICITLY SHOW AND POSITION THE PORTALED CONTENT */
    [data-print-portal], [data-print-portal] * {
      visibility: visible !important;
    }

    [data-print-portal] {
      display: block !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: auto !important;
      overflow: visible !important;
      z-index: 99999 !important;
    }

    .print-paper {
      display: block !important;
      width: 100% !important;
      height: auto !important;
      min-height: auto !important;
      overflow: visible !important;
    }

    /* Table optimization for breaking */
    .rpt-zone-c table {
      width: 100% !important;
      page-break-inside: auto !important;
      border-collapse: collapse !important;
      table-layout: fixed !important;
    }

    .rpt-zone-c tr {
      page-break-inside: avoid !important;
      page-break-after: auto !important;
    }

    /* Prevent breaking inside key blocks */
    .zone-a-left, .zone-a-right, .grid-cols-4, .signatures-section {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  }
`;

export const BasicAssetsManager = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  const statusOptions = [
    {
      value: "ACTIVE",
      label: t("assets.status.ACTIVE"),
      color: "bg-green-100 text-green-800",
      icon: "✅",
    },
    {
      value: "MAINTENANCE",
      label: t("assets.status.MAINTENANCE"),
      color: "bg-yellow-100 text-yellow-800",
      icon: "⚠️",
    },
    {
      value: "RETIRED",
      label: t("assets.status.RETIRED"),
      color: "bg-red-100 text-red-800",
      icon: "📴",
    },
    {
      value: "DISPOSED",
      label: t("assets.status.DISPOSED"),
      color: "bg-slate-100 text-slate-800",
      icon: "🗑️",
    },
    {
      value: "LOST",
      label: t("assets.status.LOST"),
      color: "bg-zinc-800 text-white",
      icon: "❓",
    },
    {
      value: "DAMAGED",
      label: t("assets.status.DAMAGED"),
      color: "bg-orange-100 text-orange-800",
      icon: "💥",
    },
  ];

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } =
    useResizableColumns({
      columns: tableColumns,
      storageKey: "basic-assets-column-widths",
    });

  // State
  const [assets, setAssets] = useState<BasicAsset[]>([]);
  const [employees, setEmployees] = useState<
    Array<{
      id: string;
      full_name: string;
      employee_code: string;
      department: string;
      email: string;
    }>
  >([]);
  const [departments, setDepartments] = useState<any[]>([]); // Array of department objects
  const [categoryOptions, setCategoryOptions] = useState(defaultCategoryOptions);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [purchaseYearFilter, setPurchaseYearFilter] = useState("all"); // Show all years by default
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [openEmployeeFilterCombobox, setOpenEmployeeFilterCombobox] =
    useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<BasicAsset | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Bulk selection state
  // Bulk selection state (Map used to persist full asset objects across pages)
  const [selectedAssets, setSelectedAssets] = useState<Map<string, BasicAsset>>(
    new Map(),
  );
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [isPrintDesignerOpen, setIsPrintDesignerOpen] = useState(false);
  const [assetsToPrint, setAssetsToPrint] = useState<any[]>([]);
  const [showManualMigrationDialog, setShowManualMigrationDialog] =
    useState(false);
  const [manualMigrationSql, setManualMigrationSql] = useState("");
  const [manualMigrationType, setManualMigrationType] = useState<
    "AUTO" | "SCHEMA"
  >("SCHEMA");
  const [printQuantities, setPrintQuantities] = useState<
    Record<string, number>
  >({});
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [selectedAssetForMaintenance, setSelectedAssetForMaintenance] =
    useState<{ id: string; name: string } | null>(null);
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState<{
    id: string;
    name: string;
    code: string;
  } | null>(null);
  const [assetsForDisposalReport, setAssetsForDisposalReport] = useState<
    BasicAsset[]
  >([]);
  const [isDisposalReportOpen, setIsDisposalReportOpen] = useState(false);
  const [showAssignmentWizard, setShowAssignmentWizard] = useState(false);
  const [showRecallDialog, setShowRecallDialog] = useState(false);
  const [assetToRecall, setAssetToRecall] = useState<BasicAsset | null>(null);
  const [recallReason, setRecallReason] = useState(
    t("assets.recallReasonDefault"),
  );
  const [recallDate, setRecallDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  // Calculate totalPages
  const totalPages = Math.ceil(totalCount / pageSize);

  // Load assets with pagination
  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate range for pagination
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      console.log("🔍 Fetching assets:", {
        currentPage,
        pageSize,
        from,
        to,
        statusFilter,
        searchTerm,
      });

      // Build query with count
      let query = supabase
        .from("assets")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

      if (statusFilter !== "UNASSIGNED") {
        query = query.range(from, to);
      }

      // Apply filters
      if (statusFilter && statusFilter !== "all") {
        if (statusFilter === "UNASSIGNED") {
          // Broaden the "Unassigned" logic to match the Handovers/Wizard logic
          // Include: null employee_id, zero allocations, or stock-ready statuses
          query = query.or(
            "employee_id.is.null,quantity_allocated.eq.0,status.in.(IN_STOCK,AVAILABLE,READY,In Stock,Available,Ready)",
          );
        } else {
          query = query.eq("status", statusFilter);
        }
      }

      // Apply category filter
      if (categoryFilter && categoryFilter !== "all") {
        query = query.eq("category", categoryFilter);
      }

      // Apply purchase year filter
      if (purchaseYearFilter && purchaseYearFilter !== "all") {
        const startOfYear = `${purchaseYearFilter}-01-01`;
        const endOfYear = `${purchaseYearFilter}-12-31`;
        query = query
          .gte("purchase_date", startOfYear)
          .lte("purchase_date", endOfYear);
      }

      // Apply employee filter
      if (employeeFilter && employeeFilter !== "all") {
        query = query.eq("employee_id", employeeFilter);
      }

      // Apply department filter
      if (departmentFilter && departmentFilter !== "all") {
        query = query.eq("department", departmentFilter);
      }

      if (searchTerm) {
        const safeSearch = searchTerm.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        query = query.or(
          `asset_name.ilike."%${safeSearch}%",asset_code.ilike."%${safeSearch}%",label_asset_code.ilike."%${safeSearch}%",department.ilike."%${safeSearch}%"`,
        );
      }

      const { data, count, error } = await query;

      if (error) {
        // Handle table not exists error
        if (
          error.message.includes("does not exist") ||
          error.code === "PGRST204"
        ) {
          console.warn(
            "assets table does not exist yet. Please run database migrations.",
          );
          toast({
            title: t("assets.dbNotSetupTitle"),
            description: (
              <div className="space-y-2">
                <p>Bảng assets chưa được tạo. Vui lòng setup database.</p>
                <button
                  onClick={async () => {
                    try {
                      const result =
                        await DatabaseSetupService.setupRequiredTables();
                      if (result.success) {
                        toast({
                          title: t("assets.dbSetupSuccessTitle"),
                          description: t("assets.dbSetupSuccessDesc"),
                        });
                        setTimeout(() => loadAssets(), 1000);
                      } else {
                        toast({
                          title: t("assets.dbSetupFailedTitle"),
                          description: result.errors.join(", "),
                          variant: "destructive",
                        });
                      }
                    } catch (error) {
                      console.error("Database setup failed:", error);
                      toast({
                        title: "Database Setup Error",
                        description: t("assets.dbSetupErrorDesc"),
                        variant: "destructive",
                      });
                    }
                  }}
                  className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 font-semibold"
                >
                  Setup Database
                </button>
              </div>
            ),
            variant: "destructive",
          });
          setAssets([]);
          setTotalCount(0);
          return;
        }
        throw error;
      }

      let filteredData = data || [];
      let finalCount = count || 0;

      if (statusFilter === "UNASSIGNED") {
        // Lọc client-side để loại bỏ các tài sản đã cấp phát hết (số lượng cấp phát >= số lượng tổng)
        filteredData = filteredData.filter(
          (asset) => Number(asset.quantity_allocated || 0) < Number(asset.quantity || 1)
        );
        finalCount = filteredData.length;
        // Phân trang trên client
        filteredData = filteredData.slice(from, to + 1);
      }

      setAssets(filteredData);
      setTotalCount(finalCount);
      console.log(`✅ Loaded ${filteredData.length} assets (total: ${finalCount})`);
    } catch (error: any) {
      console.error("Error loading assets:", error);

      const isSchemaMismatch =
        error.code === "42703" ||
        error.code === "42P01" ||
        error.message?.includes("column") ||
        (error.status === 400 &&
          !["23502", "23505", "23503", "23514"].includes(error.code));

      if (isSchemaMismatch) {
        console.warn(
          "Schema mismatch detected on load. Showing manual migration dialog.",
        );
        setManualMigrationSql(DatabaseSetupService.getAssetsMigrationSQL());
        setManualMigrationType("SCHEMA");
        setShowManualMigrationDialog(true);

        toast({
          title: t("assets.schemaMismatchTitle"),
          description: t("assets.schemaMismatchDesc"),
          variant: "destructive",
        });
      } else {
        toast({
          title: t("assets.loadErrorTitle"),
          description: t("assets.loadErrorDesc"),
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    pageSize,
    statusFilter,
    categoryFilter,
    purchaseYearFilter,
    employeeFilter,
    departmentFilter,
    searchTerm,
    toast,
  ]);

  const loadEmployeesAndDepartments = useCallback(async () => {
    // 1. Load employees - Resilient try-catch
    let empData: any[] = [];
    try {
      const { data, error } = await supabase
        .from("employees")
        .select("id, full_name, employee_code, department, email")
        .order("full_name");

      if (error) {
        console.warn("Error loading employees specifically:", error);
      } else {
        empData = data || [];
        setEmployees(empData);
      }
    } catch (err) {
      console.error("Exception loading employees:", err);
    }

    // 2. Load departments - Resilient try-catch
    try {
      const { data: deptData, error: deptError } = await supabase
        .from("departments")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (deptError) {
        console.warn(
          "Failed to load departments table, falling back to employees:",
          deptError,
        );
        const uniqueDepartments = Array.from(
          new Set(empData.map((e) => e.department).filter(Boolean)),
        ) as string[];
        setDepartments(
          uniqueDepartments.sort().map((name) => ({ name, code: "" })),
        );
      } else {
        setDepartments(deptData || []);
      }
    } catch (err) {
      console.error("Exception loading departments:", err);
      // Final fallback
      const uniqueDepartments = Array.from(
        new Set(empData.map((e) => e.department).filter(Boolean)),
      ) as string[];
      setDepartments(
        uniqueDepartments.sort().map((name) => ({ name, code: "" })),
      );
    }
  }, []);

  const loadBudgetItems = useCallback(async () => {
    try {
      const [budgetRes, catRes] = await Promise.all([
        supabase
          .from("budget_items")
          .select("*")
          .order("year", { ascending: false })
          .order("name", { ascending: true }),
        supabase
          .from("app_categories")
          .select("id, name, code, type")
          .order("sort_order", { ascending: true }),
      ]);

      if (budgetRes.data) {
        setBudgetItems(budgetRes.data);
      }

      // Collect all dynamic budget groups and categories:
      // 1. From app_categories
      const fromAppCategories = (catRes.data || []).map((c) => ({
        value: c.code || c.name,
        label: c.name,
        icon: c.type === "BUDGET_GROUP" ? "📁" : "📦",
      }));

      // 2. From budget_items' parent_category & category
      const fromBudgetItems = Array.from(
        new Set(
          (budgetRes.data || [])
            .map((b) => b.parent_category || b.category)
            .filter(Boolean),
        ),
      ).map((catName) => ({
        value: catName,
        label: catName,
        icon: "💰",
      }));

      const existingValues = new Set(defaultCategoryOptions.map((o) => o.value));
      const newCatsMap = new Map<string, { value: string; label: string; icon: string }>();

      [...fromAppCategories, ...fromBudgetItems].forEach((c) => {
        if (!existingValues.has(c.value) && !newCatsMap.has(c.value)) {
          newCatsMap.set(c.value, c);
        }
      });

      setCategoryOptions([...defaultCategoryOptions, ...Array.from(newCatsMap.values())]);
    } catch (error) {
      console.error("Error loading budget items:", error);
    }
  }, []);

  useEffect(() => {
    loadAssets();
    loadEmployeesAndDepartments();
    loadBudgetItems();

    const handleBudgetUpdate = () => {
      loadBudgetItems();
      loadAssets();
    };
    window.addEventListener("budget-categories-updated", handleBudgetUpdate);

    // Supabase Realtime channel for automatic sync across clients & tabs
    const channel = supabase
      .channel("basic-assets-budget-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "budget_items" },
        () => handleBudgetUpdate(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_categories" },
        () => handleBudgetUpdate(),
      )
      .subscribe();

    return () => {
      window.removeEventListener("budget-categories-updated", handleBudgetUpdate);
      supabase.removeChannel(channel);
    };
  }, [loadAssets, loadEmployeesAndDepartments, loadBudgetItems]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedAssets(new Map()); // Clear selection on filter change
  }, [
    searchTerm,
    statusFilter,
    categoryFilter,
    purchaseYearFilter,
    employeeFilter,
    departmentFilter,
  ]);

  // Handle auto-increment for label_asset_code
  const suggestNextLabelCode = useCallback(
    async (category: string, purchaseDate: string | undefined) => {
      try {
        if (editingAsset) return; // Don't auto-suggest when editing existing

        const year = purchaseDate
          ? new Date(purchaseDate).getFullYear()
          : new Date().getFullYear();
        const prefix = category || "IT";

        // Query for the highest current sequence for this prefix and year
        const { data, error } = await supabase
          .from("assets")
          .select("label_asset_code")
          .ilike("label_asset_code", `${prefix}-${year}-%`)
          .order("label_asset_code", { ascending: false })
          .limit(1);

        if (error) throw error;

        let nextNum = 1;
        if (data && data.length > 0 && data[0].label_asset_code) {
          const lastCode = data[0].label_asset_code;
          const parts = lastCode.split("-");
          const lastNum = parseInt(parts[parts.length - 1]);
          if (!isNaN(lastNum)) {
            nextNum = lastNum + 1;
          }
        }

        const nextCode = `${prefix}-${year}-${String(nextNum).padStart(4, "0")}`;
        setFormData((prev) => ({ ...prev, label_asset_code: nextCode }));
      } catch (err) {
        console.error("Error suggesting label code:", err);
      }
    },
    [editingAsset],
  );

  // Re-suggest code when category or purchase date changes (only for new assets)
  useEffect(() => {
    if (!isDialogOpen || editingAsset) return;
    suggestNextLabelCode(formData.category, formData.purchase_date);
  }, [
    formData.category,
    formData.purchase_date,
    isDialogOpen,
    editingAsset,
    suggestNextLabelCode,
  ]);

  // Handle form submission
  const RenderAssetReport = () => {
    const printDate = new Date().toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const totalValue = assets.reduce(
      (sum, a) => sum + (a.purchase_price || 0),
      0,
    );
    const activeCount = assets.filter((a) => a.status === "ACTIVE").length;

    return (
      <div className="bg-white flex flex-col h-auto overflow-visible print-paper">
        {/* ZONE A — DOC HEADER */}
        <div className="flex justify-between items-start border-b-[3px] border-[#c8102e] pb-4 mb-6">
          <div className="zone-a-left">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">
              {t("assets.report.title")}
            </h1>
            <p className="text-[11px] text-zinc-500 mt-1 font-medium">
              {categoryFilter === "all"
                ? t("assets.report.allCategories")
                : categoryFilter}{" "}
              ·{" "}
              {departmentFilter === "all"
                ? t("assets.report.allDepartments")
                : departmentFilter}{" "}
              · Năm{" "}
              {purchaseYearFilter === "all"
                ? t("common.all")
                : purchaseYearFilter}
            </p>
          </div>
          <div className="zone-a-right text-right">
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
              KTT/Tflexvn Asset Manager
            </div>
            <div className="text-[10px] text-zinc-400 mt-1">
              {t("assets.report.printDate")}: {printDate}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#eaf3de] text-[#27500a] text-[9px] font-black uppercase">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1A6B3C]" /> Verified
              Inventory
            </div>
          </div>
        </div>

        {/* ZONE B — SUMMARY BAR */}
        <div className="grid grid-cols-4 gap-3 mb-6 p-4 bg-zinc-50 border border-zinc-200 rounded-lg">
          <div className="bg-white p-3 rounded border border-zinc-200 shadow-sm">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
              {t("assets.report.totalQty")}
            </div>
            <div className="text-lg font-black text-zinc-900">
              {totalCount}{" "}
              <span className="text-[10px] text-zinc-400 font-normal">
                {t("assets.report.unit")}
              </span>
            </div>
          </div>
          <div className="bg-white p-3 rounded border border-zinc-200 shadow-sm">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
              {t("assets.report.activeQty")}
            </div>
            <div className="text-lg font-black text-[#1A6B3C]">
              {activeCount}{" "}
              <span className="text-[10px] text-zinc-400 font-normal">
                ({((activeCount / assets.length) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
          <div className="bg-white p-3 rounded border border-zinc-200 shadow-sm">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
              {t("assets.report.totalPrice")}
            </div>
            <div className="text-lg font-black text-blue-600">
              {new Intl.NumberFormat("vi-VN", {
                style: "currency",
                currency: "VND",
              }).format(totalValue)}
            </div>
          </div>
          <div className="bg-white p-3 rounded border border-zinc-200 shadow-sm">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
              {t("assets.report.maintenanceQty")}
            </div>
            <div className="text-lg font-black text-amber-600">
              {assets.filter((a) => a.status === "MAINTENANCE").length}{" "}
              <span className="text-[10px] text-zinc-400 font-normal">
                {t("assets.report.machineUnit")}
              </span>
            </div>
          </div>
        </div>

        {/* ZONE C — CONTENT TABLE */}
        <div className="rpt-zone-c h-auto overflow-visible">
          <table>
            <thead>
              <tr>
                <th className="w-[100px]">{t("assets.columns.code")}</th>
                <th>{t("assets.columns.name")}</th>
                <th className="w-[120px]">{t("assets.columns.category")}</th>
                <th className="w-[100px]">{t("assets.columns.department")}</th>
                <th className="w-[100px]">{t("assets.columns.user")}</th>
                <th className="w-[100px]">{t("assets.columns.status")}</th>
                <th className="w-[120px] text-right">
                  {t("assets.columns.price")}
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id}>
                  <td className="font-mono font-bold text-zinc-500">
                    {a.asset_code}
                  </td>
                  <td>
                    <div className="font-bold text-zinc-800">
                      {a.asset_name}
                    </div>
                    {a.serial_number && (
                      <div className="text-[8px] text-zinc-400 uppercase">
                        S/N: {a.serial_number}
                      </div>
                    )}
                  </td>
                  <td className="text-[9px] font-medium">{a.category}</td>
                  <td className="text-[9px] font-medium">{a.department}</td>
                  <td className="text-[9px] font-medium">
                    {employees.find((e) => e.id === a.employee_id)?.full_name ||
                      "—"}
                  </td>
                  <td>
                    <div
                      className={cn(
                        "inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase text-center w-full",
                        a.status === "ACTIVE"
                          ? "bg-green-100 text-green-700"
                          : a.status === "MAINTENANCE"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-zinc-100 text-zinc-500",
                      )}
                    >
                      {a.status}
                    </div>
                  </td>
                  <td className="text-right font-mono font-bold">
                    {a.purchase_price
                      ? new Intl.NumberFormat("vi-VN").format(a.purchase_price)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SIGNATURES */}
        <div className="grid grid-cols-3 pt-12 pb-8 text-center bg-white border-t border-zinc-100 mt-6">
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">
              {t("assets.report.creator")}
            </div>
            <div className="border-b-2 border-zinc-100 mx-10" />
          </div>
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">
              {t("assets.report.departmentSign")}
            </div>
            <div className="border-b-2 border-zinc-100 mx-10" />
          </div>
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-900 tracking-widest">
              {t("assets.report.director")}
            </div>
            <div className="border-b-[3px] border-zinc-900 mx-10" />
          </div>
        </div>

        {/* ZONE E — PAGE FOOTER */}
        <div className="flex justify-between items-center px-4 py-2 bg-zinc-100 text-[9px] text-zinc-400 font-bold uppercase tracking-wider">
          <span>Asset Management System · Internal Use Only</span>
          <span>Trang 1 / 1</span>
        </div>
      </div>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.department || formData.department.trim() === "") {
      toast({
        title: "Thiếu thông tin",
        description: t(
          "assets.form.selectDepartmentRequired",
          "Vui lòng chọn bộ phận sử dụng tài sản.",
        ),
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);

      // Clean payload - dynamically handle empty strings to null and type conversions
      const cleanPayload: any = {};
      Object.entries(formData).forEach(([key, value]) => {
        // Skip legacy/helper fields
        if (key === "assigned_to") return;

        // Numeric fields
        if (
          [
            "purchase_price",
            "quantity",
            "seat_count",
            "current_value",
            "quantity_allocated",
          ].includes(key)
        ) {
          cleanPayload[key] =
            value !== "" && value !== null ? Number(value) : null;
          return;
        }

        // Date fields
        if (
          [
            "purchase_date",
            "warranty_end_date",
            "subscription_renew_date",
          ].includes(key)
        ) {
          cleanPayload[key] = value || null;
          return;
        }

        // Text/String fields - Convert empty string to null for all other nullable columns
        // STRICT UUID Sanitization for specific fields
        if (["employee_id", "budget_item_id"].includes(key)) {
          cleanPayload[key] = value === "" || value === null ? null : value;
        } else {
          cleanPayload[key] = value === "" ? null : value;
        }
      });

      const finalPayload = {
        ...cleanPayload,
        updated_at: new Date().toISOString(),
      };

      // Defensively sanitize category to strictly comply with Postgres CHECK constraint:
      // CHECK (category IN ('COMPUTER', 'SERVER', 'MOBILE', 'PRINTER', 'CAMERA', 'MEETING_EQUIPMENT', 'SOFTWARE', 'CABLE', 'ACCESSORY', 'OTHER'))
      const ALLOWED_ASSET_CATEGORIES = [
        "COMPUTER",
        "SERVER",
        "MOBILE",
        "PRINTER",
        "CAMERA",
        "MEETING_EQUIPMENT",
        "SOFTWARE",
        "CABLE",
        "ACCESSORY",
        "OTHER",
      ];
      if (finalPayload.category && !ALLOWED_ASSET_CATEGORIES.includes(finalPayload.category)) {
        if (!finalPayload.subcategory) {
          finalPayload.subcategory = finalPayload.category;
        }
        finalPayload.category = "OTHER";
      }

      if (editingAsset) {
        // Update existing asset - STRIP immutable fields (id, created_at, created_by)
        const { id, created_at, created_by, ...updatePayload } = finalPayload;

        const { error } = await supabase
          .from("assets")
          .update(updatePayload)
          .eq("id", editingAsset.id);

        if (error) throw error;

        // Sync selectedAssets Map if the edited asset was selected
        if (selectedAssets.has(editingAsset.id)) {
          const updatedMap = new Map(selectedAssets);
          updatedMap.set(editingAsset.id, {
            ...editingAsset,
            ...updatePayload,
          });
          setSelectedAssets(updatedMap);
        }

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin tài sản đã được cập nhật",
        });
      } else {
        // Create new asset
        const { error } = await supabase.from("assets").insert([
          {
            ...finalPayload,
            created_by: user.id,
            created_at: new Date().toISOString(),
          },
        ]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Tài sản mới đã được tạo",
        });
      }

      await loadAssets();
      handleCloseDialog();
    } catch (error: any) {
      console.error("Error saving asset:", error);

      // Handle schema mismatch (only if it is a real missing column/relation error, not a constraint violation)
      const isSchemaMismatch =
        error.code === "42703" ||
        error.code === "42P01" ||
        error.message?.includes("column") ||
        (error.status === 400 &&
          !["23502", "23505", "23503", "23514"].includes(error.code));

      if (isSchemaMismatch) {
        // Silent auto-fix attempt
        console.warn("Schema mismatch detected. Attempting silent auto-fix...");
        DatabaseSetupService.setupRequiredTables().then((result) => {
          if (result.success) {
            console.log(
              "✅ Silent auto-fix successful. Please refresh if needed.",
            );
            loadAssets();
            toast({
              title: "Cập nhật thành công",
              description: "Hệ thống đã tự động nâng cấp cấu trúc dữ liệu.",
            });
          } else {
            // Show manual migration dialog if auto-fix fails
            setManualMigrationSql(DatabaseSetupService.getAssetsMigrationSQL());
            setManualMigrationType("SCHEMA");
            setShowManualMigrationDialog(true);

            toast({
              title: t("assets.schemaMismatchTitle"),
              description:
                "Không thể tự động nâng cấp. Vui lòng thực hiện cập nhật thủ công.",
              variant: "destructive",
            });
          }
        });
      } else {
        let errorDesc = error.message || "Không thể lưu thông tin tài sản";
        if (error.code === "23505") {
          errorDesc = error.message?.includes("label_asset_code")
            ? "Mã in tem (Mã vạch) đã tồn tại. Vui lòng chọn mã khác."
            : "Mã tài sản đã tồn tại. Vui lòng chọn mã khác.";
        } else if (error.code === "23502") {
          errorDesc = "Vui lòng điền đầy đủ các thông tin bắt buộc.";
        }

        toast({
          title: "Lỗi lưu dữ liệu",
          description: errorDesc,
          variant: "destructive",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyMigrationSql = () => {
    navigator.clipboard.writeText(manualMigrationSql).then(() => {
      toast({
        title: "Đã sao chép",
        description: "Mã SQL đã được sao chép vào bộ nhớ tạm.",
      });
    });
  };

  // Handle delete single
  const handleDelete = async (assetId: string) => {
    try {
      const { error } = await supabase
        .from("assets")
        .delete()
        .eq("id", assetId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Tài sản đã được xóa",
      });

      await loadAssets();
    } catch (error) {
      console.error("Error deleting asset:", error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa tài sản",
        variant: "destructive",
      });
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedAssets.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedAssets.keys()) {
        try {
          const { error } = await supabase.from("assets").delete().eq("id", id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`Failed to delete asset ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} tài sản`,
        });
      }

      if (errorCount > 0) {
        toast({
          title: "Lỗi một phần",
          description: `Lỗi khi xóa ${errorCount} tài sản`,
          variant: "destructive",
        });
      }

      setSelectedAssets(new Map());
      setShowBulkDeleteDialog(false);
      await loadAssets();
    } catch (error) {
      console.error("Error in bulk delete:", error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Không thể xóa tài sản",
        variant: "destructive",
      });
    }
  };

  // Handle Excel Export
  const handleExportExcel = () => {
    try {
      const dataToExport = assets.map((asset) => ({
        "Mã tài sản": asset.asset_code,
        "Mã in tem": asset.label_asset_code,
        "Tên tài sản": asset.asset_name,
        "Danh mục": asset.category,
        "Bộ phận": asset.department,
        "Trạng thái": asset.status,
        "Tình trạng": asset.condition,
        "Số lượng": asset.quantity,
        "Nguyên giá (VNĐ)": asset.purchase_price,
        "S/N": asset.serial_number || "",
        "Người sử dụng":
          employees.find((e) => e.id === asset.employee_id)?.full_name || "",
        "Ngày mua": asset.purchase_date
          ? new Date(asset.purchase_date).toLocaleDateString("vi-VN")
          : "",
        "Hạn bảo hành": asset.warranty_end_date
          ? new Date(asset.warranty_end_date).toLocaleDateString("vi-VN")
          : "",
        "Vị trí": asset.location || "",
        "Ghi chú": asset.notes || "",
      }));

      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "DanhSachTaiSan");

      // Auto-fit columns
      const colWidths = [
        { wch: 15 }, // Mã
        { wch: 15 }, // Mã tem
        { wch: 30 }, // Tên
        { wch: 15 }, // Danh mục
        { wch: 15 }, // Bộ phận
        { wch: 15 }, // Trạng thái
        { wch: 15 }, // Tình trạng
        { wch: 10 }, // SL
        { wch: 15 }, // Giá
        { wch: 20 }, // SN
        { wch: 20 }, // Người dùng
        { wch: 15 }, // Ngày mua
        { wch: 15 }, // Bảo hành
        { wch: 15 }, // Vị trí
        { wch: 30 }, // Ghi chú
      ];
      ws["!cols"] = colWidths;

      XLSX.writeFile(
        wb,
        `Danh-sach-Tai-san-IT-${new Date().getFullYear()}.xlsx`,
      );
      toast({
        title: "Xuất Excel thành công",
        description: `Đã tải về danh sách ${assets.length} tài sản`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Lỗi xuất Excel",
        description: "Có lỗi xảy ra khi tạo file Excel",
        variant: "destructive",
      });
    }
  };

  // Handle Printing
  const handlePrintLabels = async (assetsToSync: BasicAsset[]) => {
    if (assetsToSync.length === 0) return;

    try {
      setLoading(true); // Reuse loading state for fetch

      // RE-FETCH FRESH DATA: Ensure all selected assets have current data before printing
      const ids = assetsToSync.map((a) => a.id);
      const { data: freshAssets, error } = await supabase
        .from("assets")
        .select("*")
        .in("id", ids);

      if (error) throw error;

      // Expand assets based on quantities using fresh data
      const expandedAssets: any[] = [];
      const assetMap = new Map((freshAssets || []).map((a) => [a.id, a]));

      assetsToSync.forEach((originalAsset) => {
        const freshAsset = assetMap.get(originalAsset.id) || originalAsset;
        const qty = printQuantities[originalAsset.id] || 1;

        for (let i = 0; i < qty; i++) {
          expandedAssets.push({
            ...freshAsset,
            employee_name:
              employees.find((e) => e.id === freshAsset.employee_id)
                ?.full_name || "N/A",
          });
        }
      });

      setAssetsToPrint(expandedAssets);
      setIsPrintDesignerOpen(true);
    } catch (error) {
      console.error("Error fetching fresh data for print:", error);
      toast({
        title: "Lỗi chuẩn bị in",
        description: "Không thể lấy dữ liệu mới nhất để in tem.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle selection
  // Handle selection (Preserves full asset record for cross-page printing)
  const handleSelectToggle = (asset: BasicAsset) => {
    const newSelected = new Map(selectedAssets);
    if (newSelected.has(asset.id)) {
      newSelected.delete(asset.id);
    } else {
      newSelected.set(asset.id, asset);
    }
    setSelectedAssets(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedAssets.size === assets.length) {
      setSelectedAssets(new Map());
    } else {
      const newMap = new Map(selectedAssets);
      assets.forEach((a) => newMap.set(a.id, a));
      setSelectedAssets(newMap);
    }
  };

  const handleRecallAsset = (asset: BasicAsset) => {
    setAssetToRecall(asset);
    setShowRecallDialog(true);
  };

  const confirmRecallAsset = async () => {
    if (!assetToRecall) return;
    setSaving(true);
    try {
      const dateStr = new Date(recallDate).toLocaleDateString("vi-VN");

      // 1. Find the active resource record for this asset if it exists
      const { data: resources } = await supabase
        .from("user_resources")
        .select("*")
        .eq("related_asset_id", assetToRecall.id)
        .eq("status", "ACTIVE")
        .order("created_at", { ascending: false })
        .limit(1);

      if (resources && resources.length > 0) {
        const resource = resources[0];
        const newNote =
          `[Thu hồi từ kho ${dateStr}] Lý do: ${recallReason}` +
          (resource.notes ? `\n--- Ghi chú cũ ---\n${resource.notes}` : "");

        // Update resource to REVOKED
        await supabase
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

        // 1.5 Create automatic Recall Handover (Biên bản thu hồi)
        try {
          const recallToken = crypto.randomUUID();
          const emp = employees.find((e) => e.id === assetToRecall.employee_id);

          const handoverResourceData = {
            id: resource.id,
            resource_name: resource.resource_name,
            resource_type: resource.resource_type,
            quantity: resource.quantity || 1,
            device_serial: assetToRecall.serial_number || "",
            allocated_date: resource.allocated_date
              ? new Date(resource.allocated_date).toLocaleDateString("vi-VN")
              : "",
            recall_date: new Date(recallDate).toLocaleDateString("vi-VN"),
            notes: recallReason,
            status: "REVOKED",
          };

          const handoverPayload = {
            employee_id: assetToRecall.employee_id,
            created_by: user?.id,
            resources: {
              id: `TH-${assetToRecall.asset_code}-${Date.now().toString().slice(-4)}`,
              employee_name: emp?.full_name || "N/A",
              department: emp?.department || "N/A",
              resources: [handoverResourceData],
              created_at: new Date().toISOString(),
            },
            token: recallToken,
            status: "PENDING",
            is_recall: true,
            recall_reason: recallReason,
            recall_date: recallDate,
            template_type: "KTT",
          };

          await supabase.from("asset_handovers").insert([handoverPayload]);
        } catch (hError) {
          console.error("Error creating recall handover record:", hError);
        }
      }

      // 2. Update the asset itself
      const { error } = await supabase
        .from("assets")
        .update({
          employee_id: null,
          status: "ACTIVE",
          quantity_allocated: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", assetToRecall.id);

      if (error) throw error;

      toast({
        title: "Thu hồi thành công",
        description: `Đã thu hồi tài sản ${assetToRecall.asset_name} về kho.`,
      });
      // Reload assets
      loadAssets();
    } catch (error: any) {
      console.error("Recall error:", error);
      toast({
        title: "Lỗi thu hồi",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
      setShowRecallDialog(false);
      setAssetToRecall(null);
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
        description: asset.description || "",
        department: asset.department,
        department_code: asset.department_code || "",
        status: asset.status,
        condition: asset.condition,
        location: asset.location || "",
        purchase_date: asset.purchase_date || "",
        purchase_price: asset.purchase_price || 0,
        assigned_to: "", // Removing legacy field
        employee_id: asset.employee_id || "",
        notes: asset.notes || "",
        quantity: asset.quantity || 1,
        quantity_allocated: asset.quantity_allocated || 0,
        serial_number: asset.serial_number || "",
        manufacturer: asset.manufacturer || "",
        model: asset.model || "",
        cpu: asset.cpu || "",
        ram: asset.ram || "",
        storage: asset.storage || "",
        gpu: asset.gpu || "",
        os: asset.os || "",
        os_version: asset.os_version || "",
        hostname: asset.hostname || "",
        ip_address: asset.ip_address || "",
        mac_address: asset.mac_address || "",
        phone_number: asset.phone_number || "",
        imei: asset.imei || "",
        carrier: asset.carrier || "",
        data_plan: asset.data_plan || "",
        warranty_end_date: asset.warranty_end_date || "",
        supplier: asset.supplier || "",
        current_value: asset.current_value || 0,
        software_license_id: asset.software_license_id || "",
        licensing_type: asset.licensing_type || "SUBSCRIPTION",
        seat_count: asset.seat_count || 1,
        billing_cycle: asset.billing_cycle || "YEARLY",
        vendor_name: asset.vendor_name || "",
        subscription_renew_date: asset.subscription_renew_date || "",
        is_subscription:
          asset.is_subscription !== undefined ? asset.is_subscription : true,
        budget_item_id: asset.budget_item_id || "",
        label_asset_code: asset.label_asset_code || "",
      });
    } else {
      setEditingAsset(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  // Auto-open edit dialog if URL has ?editId=...
  useEffect(() => {
    const editId = searchParams.get("editId");
    if (editId) {
      const openTargetAsset = async () => {
        const found = assets.find((a) => a.id === editId);
        if (found) {
          handleOpenDialog(found);
        } else {
          const { data, error } = await supabase
            .from("assets")
            .select("*")
            .eq("id", editId)
            .maybeSingle();
          if (data && !error) {
            handleOpenDialog(data);
          }
        }
      };
      openTargetAsset();
    }
  }, [searchParams, assets]);

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingAsset(null);
    setFormData(defaultFormData);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const csvHeaders = [
      "Mã tài sản",
      "Mã in tem",
      "Tên tài sản",
      "Danh mục",
      "Bộ phận",
      "Trạng thái",
      "Tình trạng",
      "Số lượng",
      "Giá mua",
      "Ngày mua",
      "Bản quyền ID",
      "Nhà cung cấp",
      "Số Seat",
      "Loại License",
      "Ngày gia hạn",
      "Người sử dụng",
      "Hãng SX",
      "Model",
      "CPU",
      "RAM",
      "Ổ cứng",
      "GPU",
      "HĐH",
      "Hostname",
      "IP Address",
      "MAC Address",
      "SĐT/IMEI",
      "Ghi chú",
    ].join(",");

    const csvRows = assets.map((asset) =>
      [
        asset.asset_code || "",
        asset.label_asset_code || "",
        `"${asset.asset_name || ""}"`,
        asset.category || "",
        asset.department || "",
        asset.status || "",
        asset.condition || "",
        asset.quantity || 1,
        asset.purchase_price || 0,
        asset.purchase_date || "",
        `"${asset.software_license_id || ""}"`,
        `"${asset.vendor_name || ""}"`,
        asset.seat_count || "",
        asset.licensing_type || "",
        asset.subscription_renew_date || "",
        `"${asset.employee_id ? employees.find((e) => e.id === asset.employee_id)?.full_name || "" : ""}"`,
        `"${asset.manufacturer || ""}"`,
        `"${asset.model || ""}"`,
        `"${asset.cpu || ""}"`,
        `"${asset.ram || ""}"`,
        `"${asset.storage || ""}"`,
        `"${asset.gpu || ""}"`,
        `"${asset.os || ""}"`,
        `"${asset.hostname || ""}"`,
        `"${asset.ip_address || ""}"`,
        `"${asset.mac_address || ""}"`,
        `"${asset.phone_number || asset.imei || ""}"`,
        `"${asset.notes || ""}"`,
      ].join(","),
    );

    const csvContent = [csvHeaders, ...csvRows].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `assets_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    toast({
      title: "Export thành công",
      description: `Đã export ${assets.length} tài sản`,
    });
  };

  const handlePrintDisposalReport = (selectedAssetsToPrint: BasicAsset[]) => {
    if (selectedAssetsToPrint.length === 0) {
      toast({
        title: "Chưa chọn tài sản",
        description: "Vui lòng chọn ít nhất một tài sản đã thanh lý.",
        variant: "destructive",
      });
      return;
    }
    setAssetsForDisposalReport(selectedAssetsToPrint);
    setIsDisposalReportOpen(true);
  };

  const getStatusInfo = (status: string) => {
    return (
      statusOptions.find((opt) => opt.value === status) || statusOptions[0]
    );
  };

  const getConditionInfo = (condition: string) => {
    const opt =
      conditionOptions.find((opt) => opt.value === condition) ||
      conditionOptions[1];
    return {
      ...opt,
      label: t(`assets.conditions.${opt.value}`, opt.label),
    };
  };

  const getCategoryInfo = (category: string) => {
    const opt =
      categoryOptions.find((opt) => opt.value === category) ||
      categoryOptions[categoryOptions.length - 1];
    return {
      ...opt,
      label: t(`assets.categories.${opt.value}`, opt.label),
    };
  };

  const filterOptions: FilterOption[] = [
    { value: "all", label: t("common.all"), count: totalCount },
    { value: "ACTIVE", label: t("assets.status.ACTIVE") },
    { value: "UNASSIGNED", label: t("assets.status.UNASSIGNED") },
    { value: "MAINTENANCE", label: t("assets.status.MAINTENANCE") },
    { value: "RETIRED", label: t("assets.status.RETIRED") },
  ];

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 11 }, (_, i) => currentYear - i);

  return (
    <div className="asset-container p-0 animate-in fade-in duration-500 overflow-x-hidden">
      <style dangerouslySetInnerHTML={{ __html: ASSET_MANAGER_STYLE }} />
      <div className="w-full space-y-6">
        <Card className="asset-card overflow-hidden border-none shadow-xl">
          <div className="header-gradient !py-3.5 !px-6 bg-slate-50/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                  Thao tác dữ liệu
                </span>
              </div>

              <HeaderActionButtonGroup className="bg-zinc-100/50 p-1.5 rounded-2xl border border-zinc-100/50 flex flex-wrap items-center gap-1.5">
                <HeaderActionButton
                  icon={RefreshCw}
                  onClick={() => loadAssets()}
                >
                  {t("common.refresh")}
                </HeaderActionButton>
                <HeaderActionButton
                  icon={Upload}
                  onClick={() => setShowImportDialog(true)}
                >
                  Import
                </HeaderActionButton>
                <HeaderActionButton icon={Download} onClick={handleExportCSV}>
                  Export CSV
                </HeaderActionButton>
                <HeaderActionButton
                  icon={RotateCcw}
                  onClick={resetColumnWidths}
                  title="Reset Columns"
                >
                  Reset
                </HeaderActionButton>

                <div className="w-px h-6 bg-zinc-200 mx-1 hidden lg:block"></div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <HeaderActionButton
                      icon={ClipboardList}
                      className="bg-white text-red-600 hover:bg-red-50 border-red-200 shadow-sm"
                    >
                      {t("assets.reportsTitle")}
                    </HeaderActionButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 rounded-xl shadow-xl border-zinc-100 p-2"
                  >
                    <DropdownMenuLabel className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest px-2 py-1.5">
                      {t("assets.reportsSystem")}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => navigate("/reports/inventory")}
                      className="rounded-lg gap-2 cursor-pointer py-2.5"
                    >
                      <BarChart3 className="h-4 w-4 text-blue-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">
                          {t("assets.reports.inventoryReport")}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {t("assets.reports.inventoryReportDesc")}
                        </span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/reports/asset-maintenance")}
                      className="rounded-lg gap-2 cursor-pointer py-2.5"
                    >
                      <History className="h-4 w-4 text-orange-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">
                          {t("assets.reports.maintenanceHistory")}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {t("assets.reports.maintenanceHistoryDesc")}
                        </span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/budget?tab=report")}
                      className="rounded-lg gap-2 cursor-pointer py-2.5"
                    >
                      <FileText className="h-4 w-4 text-green-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">
                          {t("assets.reports.itSummary")}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {t("assets.reports.itSummaryDesc")}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <HeaderActionButton
                  icon={Download}
                  onClick={handleExportExcel}
                  className="bg-white text-blue-600 hover:bg-blue-50 border-blue-200 shadow-sm font-bold"
                >
                  {t("common.export")}
                </HeaderActionButton>

                <HeaderActionButton
                  icon={Printer}
                  onClick={() => window.print()}
                  className="bg-white text-[#1A6B3C] hover:bg-[#1A6B3C]/5 border-[#1A6B3C]/20 shadow-sm font-bold"
                >
                  {t("assets.printReport")}
                </HeaderActionButton>

                {can.addAsset() && (
                  <HeaderActionButton
                    icon={Plus}
                    onClick={() => setShowAssignmentWizard(true)}
                    className="bg-red-600 text-white hover:bg-red-700 border-transparent shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t("assets.allocateBtn")}
                  </HeaderActionButton>
                )}
                {can.addAsset() && (
                  <HeaderActionButton
                    icon={Plus}
                    onClick={() => handleOpenDialog()}
                    className="bg-zinc-900 text-white hover:bg-zinc-800 border-transparent shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t("assets.addBtn")}
                  </HeaderActionButton>
                )}
              </HeaderActionButtonGroup>
            </div>
          </div>

          <CardHeader className="p-8 pb-4 space-y-6 border-b border-zinc-100">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
              <div className="xl:col-span-5 w-full">
                <AssetTableHeader
                  searchValue={searchTerm}
                  onSearchChange={setSearchTerm}
                  searchPlaceholder={t("assets.searchPlaceholder")}
                  filters={filterOptions}
                  activeFilter={statusFilter}
                  onFilterChange={setStatusFilter}
                />
              </div>

              <div className="xl:col-span-7 flex flex-wrap items-center gap-2 justify-end">
                <div className="bg-zinc-50 p-1 rounded-xl border border-zinc-100 flex items-center gap-1 flex-wrap">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[160px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {categoryFilter === "all"
                              ? t("assets.allCategories")
                              : t(
                                  `assets.categories.${categoryFilter}`,
                                  categoryOptions.find(
                                    (opt) => opt.value === categoryFilter,
                                  )?.label ||
                                    t("assets.columns.category") + "...",
                                )}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100"
                      align="start"
                    >
                      <Command>
                        <CommandInput
                          placeholder={t("common.search")}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>{t("common.none")}</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setCategoryFilter("all")}
                              className="cursor-pointer"
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  categoryFilter === "all"
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {t("assets.allCategories")}
                            </CommandItem>
                            {categoryOptions.map((opt) => (
                              <CommandItem
                                key={opt.value}
                                value={t(
                                  `assets.categories.${opt.value}`,
                                  opt.label,
                                )}
                                onSelect={() => setCategoryFilter(opt.value)}
                                className="cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    categoryFilter === opt.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {opt.icon}{" "}
                                {t(`assets.categories.${opt.value}`, opt.label)}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[130px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {purchaseYearFilter === "all"
                              ? t("assets.allYears")
                              : purchaseYearFilter}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[150px] p-0 rounded-xl shadow-xl border-zinc-100"
                      align="start"
                    >
                      <Command>
                        <CommandInput
                          placeholder={t("common.search")}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>{t("common.none")}</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setPurchaseYearFilter("all")}
                              className="cursor-pointer"
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  purchaseYearFilter === "all"
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {t("assets.allYears")}
                            </CommandItem>
                            {yearOptions.map((year) => (
                              <CommandItem
                                key={year}
                                value={year.toString()}
                                onSelect={() =>
                                  setPurchaseYearFilter(year.toString())
                                }
                                className="cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    purchaseYearFilter === year.toString()
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {year}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[160px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {departmentFilter === "all"
                              ? t("assets.allDepartments")
                              : departmentFilter}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100"
                      align="start"
                    >
                      <Command>
                        <CommandInput
                          placeholder={t("common.search")}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>{t("common.none")}</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setDepartmentFilter("all")}
                              className="cursor-pointer"
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  departmentFilter === "all"
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {t("assets.allDepartments")}
                            </CommandItem>
                            {departments.map((dept) => {
                              const deptName = dept.name || (typeof dept === "string" ? dept : "");
                              return (
                                <CommandItem
                                  key={deptName}
                                  value={deptName}
                                  onSelect={() => setDepartmentFilter(deptName)}
                                  className="cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      departmentFilter === deptName
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  {deptName}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>

                  <Popover
                    open={openEmployeeFilterCombobox}
                    onOpenChange={setOpenEmployeeFilterCombobox}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        role="combobox"
                        aria-expanded={openEmployeeFilterCombobox}
                        className="h-9 w-[180px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <User className="h-4 w-4 shrink-0 opacity-50" />
                          <span className="truncate">
                            {employeeFilter === "all"
                              ? t("assets.allEmployees")
                              : employees.find((e) => e.id === employeeFilter)
                                  ?.full_name ||
                                t("sidebar.menu.Nhân viên") + "..."}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100">
                      <Command>
                        <CommandInput
                          placeholder={t("common.search")}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>{t("common.none")}</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => {
                                setEmployeeFilter("all");
                                setOpenEmployeeFilterCombobox(false);
                              }}
                              className="flex items-center gap-2"
                            >
                              <Check
                                className={cn(
                                  "h-4 w-4",
                                  employeeFilter === "all"
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {t("assets.allEmployees")}
                            </CommandItem>
                            {employees.map((emp) => (
                              <CommandItem
                                key={emp.id}
                                value={emp.full_name}
                                onSelect={() => {
                                  setEmployeeFilter(emp.id);
                                  setOpenEmployeeFilterCombobox(false);
                                }}
                                className="flex items-center gap-2"
                              >
                                <Check
                                  className={cn(
                                    "h-4 w-4",
                                    employeeFilter === emp.id
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {emp.full_name}
                                  </span>
                                  <span className="text-[10px] text-zinc-400">
                                    {emp.department}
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
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-3">
                <Badge
                  variant="secondary"
                  className="bg-zinc-100 text-zinc-600 border-none rounded-lg px-3 py-1 font-bold"
                >
                  {t("assets.countSummary", { count: totalCount })}
                </Badge>
                <span className="text-zinc-400 text-sm font-medium">
                  {t("assets.pageOf", {
                    current: currentPage,
                    total: totalPages,
                  })}
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="bg-zinc-50/50">
              <BulkActionToolbar
                selectedCount={selectedAssets.size}
                totalCount={assets.length}
                allSelected={
                  selectedAssets.size > 0 &&
                  assets.every((a) => selectedAssets.has(a.id))
                }
                onSelectAll={handleSelectAll}
                onBulkDelete={() => setShowBulkDeleteDialog(true)}
                onPrint={() =>
                  handlePrintLabels(Array.from(selectedAssets.values()))
                }
                itemName={t("assets.unit").toLowerCase()}
                actions={
                  <Button
                    onClick={() =>
                      handlePrintDisposalReport(
                        Array.from(selectedAssets.values()),
                      )
                    }
                    variant="outline"
                    size="sm"
                    className="min-h-[44px] md:min-h-[40px] font-bold border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {t("assets.disposal.reportTitle")} ({selectedAssets.size})
                  </Button>
                }
              />
            </div>

            <div className="overflow-x-auto">
              <Table className="table-fixed min-w-[1300px]">
                <TableHeader>
                  <TableRow>
                    <ResizableTableHead
                      columnKey="checkbox"
                      width={columnWidths.checkbox || 50}
                      minWidth={50}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "checkbox"}
                      className="w-[50px]"
                    />
                    <ResizableTableHead
                      columnKey="stt"
                      width={columnWidths.stt || 60}
                      minWidth={60}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "stt"}
                    >
                      STT
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="asset_code"
                      width={columnWidths.asset_code || 130}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "asset_code"}
                    >
                      {t("assets.columns.code")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="label_asset_code"
                      width={columnWidths.label_asset_code || 120}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "label_asset_code"}
                    >
                      {t("assets.columns.labelCode")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="printQty"
                      width={columnWidths.printQty || 80}
                      minWidth={80}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "printQty"}
                      className="font-bold text-blue-600"
                    >
                      {t("assets.columns.printQty")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="asset_name"
                      width={columnWidths.asset_name || 220}
                      minWidth={150}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "asset_name"}
                    >
                      {t("assets.columns.name")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="category"
                      width={columnWidths.category || 120}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "category"}
                    >
                      {t("assets.columns.category")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="department"
                      width={columnWidths.department || 120}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "department"}
                    >
                      {t("assets.columns.department")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="status"
                      width={columnWidths.status || 120}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "status"}
                    >
                      {t("assets.columns.status")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="condition"
                      width={columnWidths.condition || 110}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "condition"}
                    >
                      {t("assets.columns.condition")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="quantity"
                      width={columnWidths.quantity || 90}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "quantity"}
                    >
                      {t("assets.columns.quantity")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="price"
                      width={columnWidths.price || 120}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "price"}
                    >
                      {t("assets.columns.price")}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="actions"
                      width={columnWidths.actions || 100}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === "actions"}
                    >
                      {t("common.actions")}
                    </ResizableTableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: pageSize }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={13}>
                          <div className="h-12 bg-muted animate-pulse rounded" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : assets.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={13} className="text-center py-8">
                        <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          {t("assets.noAssetsFound")}
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    assets.map((asset, idx) => (
                      <AssetTableRow
                        key={asset.id}
                        asset={asset}
                        index={((currentPage - 1) * pageSize) + idx + 1}
                        selectedIds={new Set(selectedAssets.keys())}
                        onSelectToggle={handleSelectToggle}
                        printQuantities={printQuantities}
                        onPrintQuantityChange={(id, qty) =>
                          setPrintQuantities((prev) => ({ ...prev, [id]: qty }))
                        }
                        employees={employees}
                        columnWidths={columnWidths}
                        canEdit={can.editAsset()}
                        canDelete={can.deleteAsset()}
                        onEdit={handleOpenDialog}
                        onMaintenance={(a: BasicAsset) =>
                          setSelectedAssetForMaintenance({
                            id: a.id,
                            name: a.asset_name,
                          })
                        }
                        onDelete={handleDelete}
                        onPrint={handlePrintLabels}
                        onHistory={(a: BasicAsset) =>
                          setSelectedAssetForHistory({
                            id: a.id,
                            name: a.asset_name,
                            code: a.asset_code,
                          })
                        }
                        onRecall={(a: BasicAsset) => handleRecallAsset(a)}
                        onDisposalReport={handlePrintDisposalReport}
                        getStatusInfo={getStatusInfo}
                        getConditionInfo={getConditionInfo}
                        getCategoryInfo={getCategoryInfo}
                      />
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {!loading && totalCount > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={totalCount}
                itemsPerPage={pageSize}
                label={t("assets.unit").toLowerCase()}
              />
            )}
          </CardContent>
        </Card>

        <AlertDialog
          open={showBulkDeleteDialog}
          onOpenChange={setShowBulkDeleteDialog}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t("assets.bulkDeleteConfirmTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("assets.bulkDeleteConfirmDesc", {
                  count: selectedAssets.size,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleBulkDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {t("assets.deleteSelectedCount", {
                  count: selectedAssets.size,
                })}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AssetFormDialog
          isOpen={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          editingAsset={editingAsset}
          formData={formData}
          setFormData={setFormData}
          employees={employees}
          budgetItems={budgetItems}
          departments={departments}
          categoryOptions={categoryOptions}
          statusOptions={statusOptions}
          conditionOptions={conditionOptions}
          onClose={handleCloseDialog}
          onSubmit={handleSubmit}
          saving={saving}
        />
        {/* Import Dialog */}
        <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              {/* Header is handled inside AssetImportWizard */}
            </DialogHeader>
            <AssetImportWizard
              onClose={() => setShowImportDialog(false)}
              onImportComplete={(result) => {
                if (result.success) {
                  loadAssets();
                  // Optional: keep dialog open to show success or close it
                  // setShowImportDialog(false);
                }
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Asset Rotation History Dialog */}
        {selectedAssetForHistory && (
          <AssetRotationHistoryDialog
            isOpen={!!selectedAssetForHistory}
            onOpenChange={(open) => !open && setSelectedAssetForHistory(null)}
            assetId={selectedAssetForHistory.id}
            assetName={selectedAssetForHistory.name}
            assetCode={selectedAssetForHistory.code}
          />
        )}

        {/* Asset Disposal Report Dialog */}
        <Dialog
          open={isDisposalReportOpen}
          onOpenChange={setIsDisposalReportOpen}
        >
          <FullScreenDialogContent className="no-print">
            <div className="p-6 bg-white border-b flex justify-between items-center sticky top-0 z-10 shadow-sm">
              <div>
                <DialogTitle className="text-2xl font-black tracking-tight text-zinc-900 leading-none mb-1 font-geist uppercase text-red-600">
                  Biên bản thanh lý tài sản
                </DialogTitle>
                <DialogDescription>
                  Xuất biên bản thanh lý cho {assetsForDisposalReport.length}{" "}
                  tài sản đã chọn
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsDisposalReportOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto w-full max-w-none p-0 overflow-x-hidden">
              <AssetDisposalReport
                assets={assetsForDisposalReport}
                onClose={() => setIsDisposalReportOpen(false)}
              />
            </div>
          </FullScreenDialogContent>
        </Dialog>

        {/* Asset Recall Confirmation Dialog */}
        <Dialog open={showRecallDialog} onOpenChange={setShowRecallDialog}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
            <div className="bg-amber-600 px-6 py-8 text-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <History className="w-6 h-6 text-white rotate-180" />
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-tight leading-none mb-1 uppercase">
                    {t("assets.recall.confirmTitle")}
                  </h3>
                  <p className="text-amber-100 text-xs font-medium opacity-90">
                    {t("assets.recall.confirmDesc")}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6 bg-white">
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <p
                  className="text-xs text-amber-800 font-medium leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: t("assets.recall.warning", {
                      name: assetToRecall?.asset_name || "",
                    }),
                  }}
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider ml-1">
                    {t("assets.recall.reason")}
                  </label>
                  <Input
                    value={recallReason}
                    onChange={(e) => setRecallReason(e.target.value)}
                    placeholder={t("assets.recall.reasonPlaceholder")}
                    className="rounded-xl border-zinc-100 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider ml-1">
                    {t("assets.recall.date")}
                  </label>
                  <Input
                    type="date"
                    value={recallDate}
                    onChange={(e) => setRecallDate(e.target.value)}
                    className="rounded-xl border-zinc-100 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  className="flex-1 rounded-xl font-bold py-6 border-zinc-100 text-zinc-500"
                  onClick={() => setShowRecallDialog(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  className="flex-1 rounded-xl font-bold py-6 bg-amber-600 hover:bg-amber-700 text-white"
                  onClick={confirmRecallAsset}
                  disabled={saving}
                >
                  {saving ? t("common.saving") : t("assets.recall.confirmBtn")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Asset Assignment Wizard */}
        <AssetAssignmentWizard
          open={showAssignmentWizard}
          onOpenChange={setShowAssignmentWizard}
          onSuccess={() => {
            loadAssets();
          }}
        />

        {/* Label Printing Designer Dialog */}
        <Dialog
          open={isPrintDesignerOpen}
          onOpenChange={setIsPrintDesignerOpen}
        >
          <FullScreenDialogContent className="no-print">
            <div className="p-6 bg-white border-b flex justify-between items-center sticky top-0 z-10 shadow-sm">
              <div>
                <DialogTitle className="text-2xl font-black tracking-tight text-zinc-900 leading-none mb-1 font-geist uppercase">
                  Thiết kế & In tem tài sản
                </DialogTitle>
                <DialogDescription>
                  Tùy chỉnh mẫu tem và thực hiện in {assetsToPrint.length} tem
                  đã chọn
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPrintDesignerOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto w-full max-w-none p-0 overflow-x-hidden">
              <AssetLabelDesigner
                assetsForPrint={assetsToPrint}
                onClose={() => setIsPrintDesignerOpen(false)}
              />
            </div>
          </FullScreenDialogContent>
        </Dialog>
        {/* Manual Migration Dialog */}
        <Dialog
          open={showManualMigrationDialog}
          onOpenChange={setShowManualMigrationDialog}
        >
          <DialogContent className="sm:max-w-[700px] bg-white border-2 border-red-100 shadow-2xl rounded-3xl overflow-hidden p-0">
            <div className="h-2 w-full bg-red-500" />
            <div className="p-8">
              <DialogHeader className="mb-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black text-zinc-900 tracking-tight leading-none mb-2">
                      Cập nhật cấu trúc thủ công
                    </DialogTitle>
                    <DialogDescription className="text-zinc-500 font-medium leading-normal">
                      Quyền hạn Supabase hiện tại đang chặn việc cập nhật tự
                      động. Bạn cần chạy mã SQL sau đây trong{" "}
                      <strong>Supabase SQL Editor</strong> để tiếp tục.
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <Tabs
                defaultValue={manualMigrationType}
                onValueChange={(v) => {
                  setManualMigrationType(v as any);
                  setManualMigrationSql(
                    v === "AUTO"
                      ? DatabaseSetupService.getFixAutomationSQL()
                      : DatabaseSetupService.getAssetsMigrationSQL(),
                  );
                }}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-zinc-100 p-1 mb-6">
                  <TabsTrigger
                    value="SCHEMA"
                    className="rounded-xl font-bold py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                  >
                    1. Cập nhật bảng Assets
                  </TabsTrigger>
                  <TabsTrigger
                    value="AUTO"
                    className="rounded-xl font-bold py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                  >
                    2. Sửa lỗi Tự động (exec_sql)
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="SCHEMA" className="mt-0">
                  <div className="space-y-4">
                    <div className="bg-zinc-900 text-zinc-300 p-6 rounded-2xl font-mono text-sm max-h-[300px] overflow-y-auto border border-zinc-800 shadow-inner relative group">
                      <pre className="whitespace-pre-wrap word-break-all leading-relaxed">
                        {manualMigrationSql}
                      </pre>
                    </div>
                    <Alert className="bg-yellow-50 border-yellow-200 text-yellow-800 rounded-2xl py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          <History className="w-4 h-4" />
                        </div>
                        <div className="text-sm font-medium">
                          Lưu ý: Bạn chỉ cần chạy mã này một lần duy nhất. Sau
                          đó tài sản của bạn sẽ lưu được bình thường.
                        </div>
                      </div>
                    </Alert>
                  </div>
                </TabsContent>

                <TabsContent value="AUTO" className="mt-0">
                  <div className="space-y-4">
                    <div className="bg-zinc-900 text-zinc-300 p-6 rounded-2xl font-mono text-sm max-h-[300px] overflow-y-auto border border-zinc-800 shadow-inner relative group">
                      <pre className="whitespace-pre-wrap word-break-all leading-relaxed">
                        {manualMigrationSql}
                      </pre>
                    </div>
                    <Alert className="bg-blue-50 border-blue-200 text-blue-800 rounded-2xl py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          <Wrench className="w-4 h-4" />
                        </div>
                        <div className="text-sm font-medium">
                          Chạy mã này để cho phép hệ thống tự động cập nhật
                          trong tương lai mà không cần chạy thủ công.
                        </div>
                      </div>
                    </Alert>
                  </div>
                </TabsContent>
              </Tabs>

              <DialogFooter className="mt-8 flex gap-3 sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowManualMigrationDialog(false)}
                  className="rounded-2xl h-12 px-8 font-bold border-zinc-200"
                >
                  Bỏ qua
                </Button>
                <Button
                  onClick={handleCopyMigrationSql}
                  className="rounded-2xl h-12 px-8 font-bold bg-zinc-900 gap-2 hover:bg-zinc-800"
                >
                  <ClipboardList className="w-5 h-5" />
                  Sao chép Mã SQL
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>

        {/* Asset Maintenance History Dialog */}
        <AssetMaintenanceDialog
          open={!!selectedAssetForMaintenance}
          onOpenChange={(open) => !open && setSelectedAssetForMaintenance(null)}
          assetId={selectedAssetForMaintenance?.id || ""}
          assetName={selectedAssetForMaintenance?.name || ""}
        />

        {!isPrintDesignerOpen &&
          createPortal(
            <div data-print-portal="" className="hidden print:block">
              <div className="print-paper">
                <RenderAssetReport />
              </div>
            </div>,
            document.body,
          )}
      </div>
    </div>
  );
};
