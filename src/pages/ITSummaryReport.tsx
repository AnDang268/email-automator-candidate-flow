import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/responsive-layout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Loader2,
  RefreshCw,
  Laptop,
  Key,
  ShoppingCart,
  Download,
  Filter,
  Search,
  LayoutDashboard,
  ClipboardList,
  History,
  ShieldAlert,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  DollarSign,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { initialLicenseData, LicenseRecord } from "@/constants/licenseMockData";
import { calculateAuditStats, analyzeLicenseRecord } from "@/utils/licenseAuditEngine";
import { exportLicenseAuditExcel } from "@/utils/licenseReportExcel";
import { LicenseAuditReportModal } from "@/components/license/LicenseAuditReportModal";

// --- Types ---
interface AssetData {
  id: string;
  asset_code: string;
  asset_name: string;
  category: string;
  department: string;
  status: string;
  condition: string;
  purchase_price: number;
  purchase_date?: string;
  assigned_date?: string;
  quantity: number;
  quantity_allocated: number;
}

interface TransactionData {
  id: string;
  date: string;
  category: string;
  name: string;
  code: string;
  quantity: number;
  value: number;
  status: string;
  type: "ASSET" | "RESOURCE" | "PR" | "MAINTENANCE";
  condition?: string;
}

interface DigitalResourceData {
  id: string;
  resource_type: string;
  status: string;
  purchase_price?: number;
  handover_date?: string;
}

interface PurchaseRequestData {
  id: string;
  status: string;
  total_estimated_cost: number;
  item_name?: string;
  category?: string;
  quantity?: number;
  created_at: string;
}

interface BudgetItemData {
  id: string;
  year: number;
  category: string;
  parent_category?: string;
  name: string;
  planned_amount: number;
  actual_spent: number;
  priority: number;
  department_id: number | null;
  departments?: { name: string; code: string };
}

interface MaintenanceLogWithAsset {
  id: string;
  asset_id: string;
  maintenance_date: string;
  maintenance_type: string;
  cost: number;
  performed_by: string;
  notes: string;
  status: string;
  assets: {
    asset_code: string;
    asset_name: string;
    category: string;
    department: string;
  };
}

interface HandoverRecord {
  id: string;
  employee_id: string;
  token: string;
  status: string;
  signed_at: string;
  resources: any;
  metadata: any;
}

const COLORS = [
  "#dc2626",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#4f46e5",
];

export default function ITSummaryReport({
  hideHeader = false,
}: {
  hideHeader?: boolean;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const { t, i18n } = useTranslation();

  // License Audit state for BOD & ITO reporting
  const [licenseData] = useState<LicenseRecord[]>(() => {
    try {
      const stored = localStorage.getItem("license-management-data");
      return stored ? JSON.parse(stored) : initialLicenseData;
    } catch {
      return initialLicenseData;
    }
  });
  const [isAuditReportModalOpen, setIsAuditReportModalOpen] = useState(false);
  const licenseStats = useMemo(() => calculateAuditStats(licenseData), [licenseData]);
  const licenseRows = useMemo(() => licenseData.map(analyzeLicenseRecord), [licenseData]);
  const nonCompliantLicenseRows = useMemo(() => licenseRows.filter((r) => !r.isCompliant), [licenseRows]);

  const [themeConfig, setThemeConfig] = useState<any>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      return stored
        ? JSON.parse(stored)
        : { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    } catch {
      return { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    }
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "6px",
    "Mặc định": "12px",
    "Bo nhiều": "24px",
  };

  const colors: Record<string, { primary: string; gradient: string }> = {
    "Đỏ Kiên Thành Tín": {
      primary: "0 100% 31%",
      gradient: "linear-gradient(135deg, #990000 0%, #660000 100%)",
    },
    "Xám tối giản": {
      primary: "215 25% 27%",
      gradient: "linear-gradient(135deg, #334155 0%, #1e293b 100%)",
    },
    "Xanh lam": {
      primary: "220 79% 15%",
      gradient: "linear-gradient(135deg, #0f1b3d 0%, #0a1026 100%)",
    },
    "Xanh lục bảo": {
      primary: "161 94% 20%",
      gradient: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
    },
    "Xanh chàm": {
      primary: "243 75% 30%",
      gradient: "linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)",
    },
  };

  const themeRadius = radii[themeConfig.borderRadius] || radii["Mặc định"];
  const colorScheme =
    colors[themeConfig.primaryColor] || colors["Đỏ Kiên Thành Tín"];

  // Unified Data State
  const [assets, setAssets] = useState<AssetData[]>([]);
  const [resources, setResources] = useState<DigitalResourceData[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRequestData[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<
    MaintenanceLogWithAsset[]
  >([]);
  const [budgetItems, setBudgetItems] = useState<BudgetItemData[]>([]);
  const [handovers, setHandovers] = useState<HandoverRecord[]>([]);

  // UI Filters
  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString(),
  );
  const [inventoryGroupBy, setInventoryGroupBy] = useState<
    "category" | "department" | "status"
  >("category");
  const [maintFilters, setMaintFilters] = useState<any>({
    year: "ALL",
    type: "ALL",
    category: "ALL",
    department: "ALL",
    search: "",
    budgetDepartment: "ALL",
    budgetYear: new Date().getFullYear().toString(),
    budgetCategory: "ALL",
    budgetSearch: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch everything in parallel
      const [
        assetsRes,
        resourcesRes,
        purchasesRes,
        logsRes,
        budgetItemsRes,
        handoversRes,
      ] = await Promise.all([
        supabase.from("assets").select("*"),
        supabase
          .from("user_resources")
          .select("*")
          .neq("resource_type", "HARDWARE_DEVICE"),
        supabase.from("purchase_requests").select("*"),
        supabase
          .from("asset_maintenance_logs")
          .select(
            `
                    *,
                    assets (
                        asset_code,
                        asset_name,
                        category,
                        department
                    )
                `,
          )
          .order("maintenance_date", { ascending: false }),
        supabase
          .from("budget_items")
          .select("*, departments(name, code)")
          .order("category", { ascending: true }),
        supabase.from("asset_handovers").select("*").eq("status", "SIGNED"),
      ]);

      if (assetsRes.error) throw assetsRes.error;
      if (resourcesRes.error) throw resourcesRes.error;
      if (logsRes.error) throw logsRes.error;
      if (budgetItemsRes.error) throw budgetItemsRes.error;

      setAssets(assetsRes.data || []);
      setResources(resourcesRes.data || []);
      setPurchases(purchasesRes.data || []);
      setMaintenanceLogs((logsRes.data as any) || []);
      setBudgetItems(budgetItemsRes.data || []);
      setHandovers(handoversRes.data || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Transactions Logic (Filtered by Year & Condition) ---
  const recentTransactions = useMemo(() => {
    const transactions: TransactionData[] = [];

    // 1. Assets from Handovers (Filtered by year)
    handovers.forEach((h) => {
      const handoverYear = new Date(h.signed_at).getFullYear().toString();
      if (selectedYear !== "ALL" && handoverYear !== selectedYear) return;

      const res =
        h.resources?.resources ||
        (Array.isArray(h.resources) ? h.resources : []);
      res.forEach((r: any) => {
        // Find matching asset to get price and condition
        const asset = assets.find(
          (a) =>
            a.asset_code === r.resource_code ||
            a.asset_name === r.resource_name,
        );

        // Rules: Cost is only attributed if condition is New/Like New
        const isNew = ["New", "Like New", "Mới"].includes(
          asset?.condition || r.condition || "",
        );
        const value = isNew ? asset?.purchase_price || 0 : 0;

        transactions.push({
          id: `${h.id}-${r.resource_code}`,
          date: h.signed_at,
          category: asset?.category || "Phần cứng",
          name: asset?.asset_name || r.resource_name || "Tài sản",
          code: asset?.asset_code || r.resource_code || "",
          quantity: r.quantity || 1,
          value: value,
          status: "Đã bàn giao",
          type: "ASSET",
          condition: asset?.condition || r.condition,
        });
      });
    });

    // 2. Resources (from user_resources)
    resources.forEach((r) => {
      if (!r.handover_date) return;
      const resYear = new Date(r.handover_date).getFullYear().toString();
      if (selectedYear !== "ALL" && resYear !== selectedYear) return;

      transactions.push({
        id: r.id,
        date: r.handover_date,
        category: "Phần mềm / Account",
        name: r.resource_type,
        code: "USR-" + r.id.slice(0, 4),
        quantity: 1,
        value: r.purchase_price || 0,
        status: r.status,
        type: "RESOURCE",
      });
    });

    // 3. Maintenance Logs (Added for detailing)
    maintenanceLogs.forEach((log) => {
      if (!log.maintenance_date) return;
      const logYear = new Date(log.maintenance_date).getFullYear().toString();
      if (selectedYear !== "ALL" && logYear !== selectedYear) return;

      transactions.push({
        id: log.id,
        date: log.maintenance_date,
        category: "Bảo trì / Sửa chữa",
        name: `${log.maintenance_type}: ${log.assets?.asset_name || "Thiết bị"}`,
        code: log.assets?.asset_code || "MTN-" + log.id.slice(0, 4),
        quantity: 1,
        value: log.cost || 0,
        status: log.status || "COMPLETED",
        type: "MAINTENANCE",
      });
    });

    return transactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [handovers, assets, resources, maintenanceLogs, selectedYear]);

  // --- Overview Logic ---
  const overviewStats = useMemo(() => {
    const filteredAssetsForStats =
      selectedYear === "ALL"
        ? assets
        : assets.filter(
            (a) =>
              a.purchase_date &&
              new Date(a.purchase_date).getFullYear().toString() ===
                selectedYear,
          );
    const filteredResourcesForStats =
      selectedYear === "ALL"
        ? resources
        : resources.filter(
            (r) =>
              r.handover_date &&
              new Date(r.handover_date).getFullYear().toString() ===
                selectedYear,
          );
    const filteredPurchasesForStats =
      selectedYear === "ALL"
        ? purchases
        : purchases.filter(
            (p) =>
              p.created_at &&
              new Date(p.created_at).getFullYear().toString() === selectedYear,
          );
    const filteredMaintForStats =
      selectedYear === "ALL"
        ? maintenanceLogs
        : maintenanceLogs.filter(
            (m) =>
              m.maintenance_date &&
              new Date(m.maintenance_date).getFullYear().toString() ===
                selectedYear,
          );

    const totalValue = filteredAssetsForStats.reduce(
      (sum, a) => sum + (a.purchase_price || 0) * (a.quantity || 1),
      0,
    );
    const totalAllocated = filteredAssetsForStats.reduce(
      (sum, a) => sum + (a.quantity_allocated || 0),
      0,
    );
    const totalQuantity = filteredAssetsForStats.reduce(
      (sum, a) => sum + (a.quantity || 1),
      0,
    );
    const totalMaintCostYear = filteredMaintForStats.reduce(
      (sum, m) => sum + (m.cost || 0),
      0,
    );

    return {
      totalValue,
      totalAllocated,
      totalQuantity,
      totalMaintCostYear,
      softwareActive: filteredResourcesForStats.filter(
        (r) => r.status === "ACTIVE",
      ).length,
      softwareTotal: filteredResourcesForStats.length,
      prPending: filteredPurchasesForStats.filter((p) => p.status === "PENDING")
        .length,
      prPendingValue: filteredPurchasesForStats
        .filter((p) => p.status === "PENDING")
        .reduce((sum, p) => sum + (p.total_estimated_cost || 0), 0),
    };
  }, [assets, resources, purchases, maintenanceLogs, selectedYear]);

  const hardwareChartData = useMemo(() => {
    const map = new Map<string, number>();
    const targetAssets =
      selectedYear === "ALL"
        ? assets
        : assets.filter(
            (a) =>
              a.purchase_date &&
              new Date(a.purchase_date).getFullYear().toString() ===
                selectedYear,
          );

    targetAssets.forEach((a) => {
      const cat = a.category || "Khác";
      map.set(cat, (map.get(cat) || 0) + (a.quantity || 1));
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [assets, selectedYear]);

  // --- Inventory Tab Logic ---
  const filteredAssets = useMemo(() => {
    if (selectedYear === "ALL") return assets;
    return assets.filter((a) => {
      if (!a.purchase_date) return false;
      return (
        new Date(a.purchase_date).getFullYear().toString() === selectedYear
      );
    });
  }, [assets, selectedYear]);

  const inventoryGrouped = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        count: number;
        quantity: number;
        allocated: number;
        value: number;
      }
    >();

    filteredAssets.forEach((asset) => {
      const key = (asset[inventoryGroupBy] as string) || "Chưa xác định";
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          count: 0,
          quantity: 0,
          allocated: 0,
          value: 0,
        });
      }
      const item = map.get(key)!;
      item.count += 1;
      item.quantity += asset.quantity || 1;
      item.allocated += asset.quantity_allocated || 0;
      item.value += (asset.purchase_price || 0) * (asset.quantity || 1);
    });

    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [filteredAssets, inventoryGroupBy]);

  // --- Maintenance Tab Logic ---
  const filteredLogs = useMemo(() => {
    return maintenanceLogs.filter((log) => {
      const matchYear =
        selectedYear === "ALL" ||
        (log.maintenance_date &&
          new Date(log.maintenance_date).getFullYear().toString() ===
            selectedYear);
      const matchType =
        maintFilters.type === "ALL" ||
        log.maintenance_type === maintFilters.type;
      const matchCategory =
        maintFilters.category === "ALL" ||
        log.assets?.category === maintFilters.category;
      const matchDepartment =
        maintFilters.department === "ALL" ||
        log.assets?.department === maintFilters.department;

      if (maintFilters.search) {
        const searchLower = maintFilters.search.toLowerCase();
        const matchSearch =
          log.assets?.asset_name?.toLowerCase().includes(searchLower) ||
          log.assets?.asset_code?.toLowerCase().includes(searchLower) ||
          log.performed_by?.toLowerCase().includes(searchLower) ||
          log.notes?.toLowerCase().includes(searchLower);
        return (
          matchYear &&
          matchType &&
          matchCategory &&
          matchDepartment &&
          matchSearch
        );
      }

      return matchYear && matchType && matchCategory && matchDepartment;
    });
  }, [maintenanceLogs, maintFilters, selectedYear]);

  const totalMaintCost = filteredLogs.reduce(
    (sum, log) => sum + (log.cost || 0),
    0,
  );

  const exportToExcel = (type: "inventory" | "maintenance" | "budget") => {
    let exportData: any[] = [];
    let fileName = "";

    if (type === "inventory") {
      exportData = inventoryGrouped.map((item) => ({
        Nhóm: item.name,
        "Số mã TS": item.count,
        "Tổng SL": item.quantity,
        "Đã cấp": item.allocated,
        "Giá trị (VND)": item.value,
      }));
      fileName = `Bao_cao_ton_kho_${inventoryGroupBy}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    } else if (type === "maintenance") {
      exportData = filteredLogs.map((log) => ({
        Ngày: log.maintenance_date
          ? format(new Date(log.maintenance_date), "dd/MM/yyyy")
          : "",
        "Tên tài sản": log.assets?.asset_name,
        "Mã TS": log.assets?.asset_code,
        "Loại hình": log.maintenance_type,
        "Chi phí": log.cost,
        "Người thực hiện": log.performed_by,
        "Trạng thái": log.status,
      }));
      fileName = `Bao_cao_bao_tri_${new Date().toISOString().slice(0, 10)}.xlsx`;
    } else {
      exportData = budgetItems.map((item) => ({
        "Khoản mục": item.name,
        "Danh mục": item.category,
        "Dự toán (Planned)": item.planned_amount,
        "Thực tế (Actual)": item.actual_spent,
        "Chênh lệch (Delta)": item.planned_amount - item.actual_spent,
        "% Đã dùng":
          item.planned_amount > 0
            ? ((item.actual_spent / item.planned_amount) * 100).toFixed(1) + "%"
            : "0%",
      }));
      fileName = `Bao_cao_ngan_sach_${new Date().getFullYear()}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    }

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    XLSX.writeFile(workbook, fileName);
  };

  const filteredBudgetItems = useMemo(() => {
    let list = [...budgetItems];

    // Filter by Year
    if (maintFilters.budgetYear !== "ALL") {
      list = list.filter((i) => i.year === parseInt(maintFilters.budgetYear));
    }

    // Filter by Department
    if (maintFilters.budgetDepartment !== "ALL") {
      list = list.filter(
        (i) =>
          i.departments?.name === maintFilters.budgetDepartment ||
          (maintFilters.budgetDepartment === "Global" && !i.departments),
      );
    }

    // Filter by Category (Cost Type)
    if (maintFilters.budgetCategory !== "ALL") {
      list = list.filter((i) => i.category === maintFilters.budgetCategory);
    }

    // Filter by Search
    if (maintFilters.budgetSearch) {
      const s = maintFilters.budgetSearch.toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(s) ||
          (i.parent_category || "").toLowerCase().includes(s),
      );
    }

    // Sort by Priority, then Category, then Name
    return list.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const pComp = (a.parent_category || "").localeCompare(
        b.parent_category || "",
      );
      if (pComp !== 0) return pComp;
      return a.category.localeCompare(b.category);
    });
  }, [budgetItems, maintFilters]);

  const totalBudgetPlanned = filteredBudgetItems.reduce(
    (s, i) => s + (i.planned_amount || 0),
    0,
  );
  const totalBudgetActual = filteredBudgetItems.reduce(
    (s, i) => s + (i.actual_spent || 0),
    0,
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-red-600" />
          <span className="text-muted-foreground font-medium animate-pulse">
            {t("reports.preparingReport")}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bod-report-theme-root flex flex-col bg-slate-50/50",
        hideHeader
          ? "h-full w-full flex-1"
          : "page-container h-screen overflow-hidden",
      )}
      style={
        {
          "--theme-border-radius": themeRadius,
          "--radius": themeRadius,
          "--primary": colorScheme.primary,
          "--ring": colorScheme.primary,
        } as React.CSSProperties
      }
    >
      {!hideHeader && (
        <div className="page-header-wrapper sticky top-0 z-[50] shadow-sm border-b flex-shrink-0">
          <PageHeader
            title={t("reports.itTitle")}
            description={t("reports.itDesc")}
            breadcrumbs={[
              { label: t("sidebar.menu.Dashboard"), href: "/" },
              { label: t("reports.itTitle") },
            ]}
            actions={
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchData}
                  className="header-action-button transition-all text-xs"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> {t("common.refresh")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (activeTab === "license-audit") {
                      setIsAuditReportModalOpen(true);
                    } else {
                      window.print();
                    }
                  }}
                  className="header-action-button transition-all text-xs"
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
                  In Báo cáo
                </Button>
                {activeTab === "license-audit" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportLicenseAuditExcel(licenseData)}
                    className="header-action-button text-xs"
                  >
                    <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                    Excel (3 Sheet)
                  </Button>
                ) : activeTab !== "overview" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportToExcel(activeTab as any)}
                    className="header-action-button text-xs"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Excel
                  </Button>
                )}
              </div>
            }
          />
        </div>
      )}

      <div
        className={cn(
          "page-body flex-1 overflow-hidden flex flex-col",
          hideHeader && "p-0",
        )}
      >
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col h-full"
        >
          <div className="px-6 py-3 border-b bg-white flex-shrink-0 flex items-center justify-between">
            <TabsList className="flex gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm">
              <TabsTrigger
                value="overview"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
              >
                <LayoutDashboard className="w-4 h-4" /> {t("reports.overview")}
              </TabsTrigger>
              <TabsTrigger
                value="inventory"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
              >
                <ClipboardList className="w-4 h-4" />{" "}
                {t("reports.deviceStructure")}
              </TabsTrigger>
              <TabsTrigger
                value="maintenance"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
              >
                <History className="w-4 h-4" /> {t("reports.maintenanceCosts")}
              </TabsTrigger>
              <TabsTrigger
                value="budget"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
              >
                <ShoppingCart className="w-4 h-4" />{" "}
                {t("reports.estimatedBudget")}
              </TabsTrigger>
              <TabsTrigger
                value="license-audit"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
              >
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Kiểm định Bản quyền
              </TabsTrigger>
            </TabsList>

            {hideHeader && (
              <div className="flex items-center gap-2 flex-shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchData}
                  className="header-action-button transition-all text-xs"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> {t("common.refresh")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (activeTab === "license-audit") {
                      setIsAuditReportModalOpen(true);
                    } else {
                      window.print();
                    }
                  }}
                  className="header-action-button transition-all text-xs"
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
                  In Báo cáo
                </Button>
                {activeTab === "license-audit" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportLicenseAuditExcel(licenseData)}
                    className="header-action-button text-xs"
                  >
                    <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                    Excel (3 Sheet)
                  </Button>
                ) : activeTab !== "overview" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportToExcel(activeTab as any)}
                    className="header-action-button text-xs"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Excel
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* --- Tab Overview --- */}
            <TabsContent
              value="overview"
              className="mt-0 space-y-8 animate-in fade-in slide-in-from-bottom-2"
            >
              <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold uppercase text-slate-500">
                      {t("reports.filterByYear")}
                    </Label>
                    <Select
                      value={selectedYear}
                      onValueChange={setSelectedYear}
                    >
                      <SelectTrigger className="w-[180px] h-10 border-slate-200 bg-slate-50/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {i18n.language === "vi"
                            ? "Tất cả thời gian"
                            : "All Time"}
                        </SelectItem>
                        {[2026, 2025, 2024, 2023, 2022].map((y) => (
                          <SelectItem key={y} value={y.toString()}>
                            {t("reports.year")} {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="pt-5">
                    <p className="text-xs text-slate-400 italic">
                      {t("reports.filterByYearDesc")}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportToExcel("inventory")}
                    className="text-xs"
                  >
                    <Download className="w-3.5 h-3.5 mr-2" />{" "}
                    {i18n.language === "vi"
                      ? `Xuất báo cáo năm ${selectedYear}`
                      : `Export report year ${selectedYear}`}
                  </Button>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {/* ... stats cards remain same but will be filtered ... */}
                <Card className="border-l-4 border-l-blue-600 shadow-sm overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-blue-600 uppercase tracking-wider mb-1">
                          {t("reports.hardwareDevices")}
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900">
                          {overviewStats.totalQuantity.toLocaleString()}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 italic">
                          {t("reports.allocated")}:{" "}
                          {overviewStats.totalAllocated}
                        </p>
                      </div>
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <Laptop className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-slate-400">
                        {t("reports.estimatedValue")}:
                      </span>
                      <span className="text-lg font-bold text-slate-900">
                        {overviewStats.totalValue.toLocaleString(
                          i18n.language === "vi" ? "vi-VN" : "en-US",
                        )}{" "}
                        {i18n.language === "vi" ? "đ" : "VND"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-600 shadow-sm overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-purple-600 uppercase tracking-wider mb-1">
                          {t("reports.softwareAccounts")}
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900">
                          {overviewStats.softwareTotal.toLocaleString()}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 italic">
                          {t("reports.active")}: {overviewStats.softwareActive}
                        </p>
                      </div>
                      <div className="p-3 bg-purple-50 rounded-lg">
                        <Key className="w-6 h-6 text-purple-600" />
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-slate-400">
                        {t("reports.usageRate")}:
                      </span>
                      <span className="text-lg font-bold text-purple-700">
                        {overviewStats.softwareTotal > 0
                          ? (
                              (overviewStats.softwareActive /
                                overviewStats.softwareTotal) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-emerald-600 shadow-sm overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-emerald-600 uppercase tracking-wider mb-1">
                          {t("reports.purchaseRequests")}
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900">
                          {overviewStats.prPending.toLocaleString()}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 italic">
                          {t("reports.pendingApproval")}
                        </p>
                      </div>
                      <div className="p-3 bg-emerald-50 rounded-lg">
                        <ShoppingCart className="w-6 h-6 text-emerald-600" />
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-slate-400">
                        {t("reports.estimatedBudget")}:
                      </span>
                      <span className="text-lg font-bold text-slate-900">
                        {overviewStats.prPendingValue.toLocaleString(
                          i18n.language === "vi" ? "vi-VN" : "en-US",
                        )}{" "}
                        {i18n.language === "vi" ? "đ" : "VND"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-red-600 shadow-sm overflow-hidden bg-red-50/5">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-red-600 uppercase tracking-wider mb-1">
                          {t("reports.maintenanceCosts")}
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900">
                          {overviewStats.totalMaintCostYear.toLocaleString(
                            i18n.language === "vi" ? "vi-VN" : "en-US",
                          )}{" "}
                          {i18n.language === "vi" ? "đ" : "VND"}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 italic">
                          {t("reports.year")} {selectedYear}
                        </p>
                      </div>
                      <div className="p-3 bg-red-50 rounded-lg">
                        <History className="w-6 h-6 text-red-600" />
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-slate-400">
                        {t("reports.viewDetailsBelow")}
                      </span>
                      <span className="text-xs font-bold text-red-600 tracking-tighter uppercase">
                        {t("reports.incurred")}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="shadow-sm border-slate-200">
                  <CardHeader className="pb-2 border-b mb-6 bg-slate-50/50">
                    <CardTitle className="text-lg font-bold text-slate-800">
                      {t("reports.deviceStructure")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={hardwareChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={80}
                            outerRadius={120}
                            paddingAngle={5}
                            dataKey="value"
                            label={({ name, percent }) =>
                              `${name} (${(percent * 100).toFixed(0)}%)`
                            }
                          >
                            {hardwareChartData.map((_, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm border-slate-200">
                  <CardHeader className="pb-2 border-b mb-6 bg-slate-50/50">
                    <CardTitle className="text-lg font-bold text-slate-800">
                      {t("reports.allocationRate")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={inventoryGrouped.slice(0, 5)}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f1f5f9"
                          />
                          <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            fontSize={12}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            fontSize={12}
                          />
                          <Tooltip cursor={{ fill: "#f8fafc" }} />
                          <Bar
                            dataKey="quantity"
                            name="Tổng SL"
                            fill="#3b82f6"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="allocated"
                            name="Đã cấp"
                            fill="#ef4444"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* --- Recent Transactions Table --- */}
              <Card className="shadow-sm border-slate-200 overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b py-4">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <ClipboardList className="w-5 h-5 text-red-600" />
                      {i18n.language === "vi"
                        ? `Giao dịch gần đây (Bàn giao & Cấp phát) - Năm ${selectedYear}`
                        : `Recent Transactions (Handover & Allocation) - Year ${selectedYear}`}
                    </CardTitle>
                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none">
                      {i18n.language === "vi"
                        ? `${recentTransactions.length} Giao dịch`
                        : `${recentTransactions.length} Transactions`}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-slate-50/30">
                      <TableRow>
                        <TableHead className="w-12 text-center">
                          {i18n.language === "vi" ? "STT" : "No."}
                        </TableHead>
                        <TableHead>{t("common.date")}</TableHead>
                        <TableHead>{t("assets.columns.category")}</TableHead>
                        <TableHead>
                          {i18n.language === "vi"
                            ? "Tên tài sản / Nội dung"
                            : "Asset Name / Content"}
                        </TableHead>
                        <TableHead>
                          {i18n.language === "vi"
                            ? "Mã TS/Mã YC"
                            : "Asset Code / PR Code"}
                        </TableHead>
                        <TableHead className="text-center">
                          {t("assets.columns.quantity")}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("reports.value")}
                        </TableHead>
                        <TableHead className="text-center">
                          {t("common.status")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentTransactions.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="h-32 text-center text-slate-400 italic"
                          >
                            {i18n.language === "vi"
                              ? `Không có giao dịch nào được ghi nhận trong năm ${selectedYear}`
                              : `No transactions recorded in year ${selectedYear}`}
                          </TableCell>
                        </TableRow>
                      ) : (
                        recentTransactions.map((tr, idx) => (
                          <TableRow
                            key={tr.id}
                            className="hover:bg-slate-50/50 transition-colors"
                          >
                            <TableCell className="text-center text-slate-500 font-mono text-xs">
                              {idx + 1}
                            </TableCell>
                            <TableCell className="font-medium text-slate-600">
                              {format(new Date(tr.date), "dd/MM/yyyy")}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="text-[10px] uppercase font-bold text-slate-400 border-slate-200"
                              >
                                {tr.category}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-bold text-slate-800">
                              {tr.name}
                              {tr.condition && (
                                <span className="ml-2 text-[10px] font-normal text-slate-400">
                                  ({tr.condition})
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-blue-600">
                              {tr.code}
                            </TableCell>
                            <TableCell className="text-center font-bold text-slate-700">
                              {tr.quantity}
                            </TableCell>
                            <TableCell className="text-right font-black text-slate-900">
                              {tr.value > 0
                                ? tr.value.toLocaleString("vi-VN")
                                : "-"}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                className={cn(
                                  "text-[10px] font-bold px-2 py-0.5",
                                  tr.value > 0
                                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-100",
                                )}
                              >
                                {tr.value > 0
                                  ? i18n.language === "vi"
                                    ? "Mua mới"
                                    : "New Purchase"
                                  : i18n.language === "vi"
                                    ? "Thu hồi/Tái cấp"
                                    : "Recall / Reallocate"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* --- Tab Inventory --- */}
            <TabsContent
              value="inventory"
              className="mt-0 space-y-6 animate-in fade-in slide-in-from-bottom-2"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold uppercase text-slate-500">
                      {i18n.language === "vi"
                        ? "Năm lựa chọn"
                        : "Selected Year"}
                    </Label>
                    <Select
                      value={selectedYear}
                      onValueChange={setSelectedYear}
                    >
                      <SelectTrigger className="w-[180px] h-10 border-slate-200 bg-slate-50/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {i18n.language === "vi"
                            ? "Tất cả thời gian"
                            : "All Time"}
                        </SelectItem>
                        {[2026, 2025, 2024, 2023, 2022].map((y) => (
                          <SelectItem key={y} value={y.toString()}>
                            {i18n.language === "vi" ? `Năm ${y}` : `Year ${y}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold uppercase text-slate-500">
                      {i18n.language === "vi" ? "Nhóm theo" : "Group By"}
                    </Label>
                    <Select
                      value={inventoryGroupBy}
                      onValueChange={(val: any) => setInventoryGroupBy(val)}
                    >
                      <SelectTrigger className="w-[180px] h-10 border-slate-200 bg-slate-50/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="category">
                          {t("assets.columns.category")}
                        </SelectItem>
                        <SelectItem value="department">
                          {t("assets.columns.department")}
                        </SelectItem>
                        <SelectItem value="status">
                          {t("assets.columns.status")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500">
                    Tổng giá trị (Theo năm):
                  </p>
                  <p className="text-2xl font-bold text-red-600">
                    {inventoryGrouped
                      .reduce((s, i) => s + i.value, 0)
                      .toLocaleString("vi-VN")}{" "}
                    đ
                  </p>
                </div>
              </div>

              <Card className="shadow-sm border-slate-200 overflow-hidden">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-slate-50/30">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="font-bold py-4">NHÓM</TableHead>
                        <TableHead className="text-right font-bold">
                          Số Mã TSCĐ
                        </TableHead>
                        <TableHead className="text-right font-bold">
                          TỔNG SL
                        </TableHead>
                        <TableHead className="text-right font-bold">
                          ĐÃ CẤP
                        </TableHead>
                        <TableHead className="text-right font-bold">
                          GIÁ TRỊ (VND)
                        </TableHead>
                        <TableHead className="text-right font-bold">
                          % SỬ DỤNG
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inventoryGrouped.map((item) => (
                        <TableRow
                          key={item.name}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <TableCell className="font-semibold text-slate-900">
                            {item.name}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-slate-600">
                            {item.count}
                          </TableCell>
                          <TableCell className="text-right font-bold text-blue-900 tabular-nums">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right font-medium text-emerald-600 tabular-nums">
                            {item.allocated}
                          </TableCell>
                          <TableCell className="text-right font-bold text-slate-900 tabular-nums">
                            {item.value.toLocaleString("vi-VN")}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 rounded-full"
                                  style={{
                                    width: `${Math.min(100, item.quantity > 0 ? (item.allocated / item.quantity) * 100 : 0)}%`,
                                  }}
                                />
                              </div>
                              <span className="text-sm font-medium text-slate-500 w-10">
                                {item.quantity > 0
                                  ? (
                                      (item.allocated / item.quantity) *
                                      100
                                    ).toFixed(0)
                                  : 0}
                                %
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="bg-slate-100/50 font-black border-t-2">
                        <TableCell>TỔNG CỘNG</TableCell>
                        <TableCell className="text-right">
                          {inventoryGrouped.reduce((s, i) => s + i.count, 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {inventoryGrouped.reduce((s, i) => s + i.quantity, 0)}
                        </TableCell>
                        <TableCell className="text-right text-blue-700">
                          {inventoryGrouped.reduce(
                            (s, i) => s + i.allocated,
                            0,
                          )}
                        </TableCell>
                        <TableCell className="text-right text-red-600 font-black text-lg">
                          {inventoryGrouped
                            .reduce((s, i) => s + i.value, 0)
                            .toLocaleString("vi-VN")}
                        </TableCell>
                        <TableCell className="text-right">
                          {(
                            (inventoryGrouped.reduce(
                              (s, i) => s + i.allocated,
                              0,
                            ) /
                              (inventoryGrouped.reduce(
                                (s, i) => s + i.quantity,
                                0,
                              ) || 1)) *
                            100
                          ).toFixed(1)}
                          %
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* --- Tab Maintenance --- */}
            <TabsContent
              value="maintenance"
              className="mt-0 space-y-6 animate-in fade-in slide-in-from-bottom-2"
            >
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="bg-slate-50/50 border-b py-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Filter className="w-4 h-4 text-slate-500" /> Bộ lọc Lịch
                      sử Bảo trì
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className="bg-red-50 text-red-700 border-red-200"
                    >
                      Tổng chi phí: {totalMaintCost.toLocaleString("vi-VN")} đ
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-500">
                        Danh mục TS
                      </Label>
                      <Select
                        value={maintFilters.category}
                        onValueChange={(val) =>
                          setMaintFilters({ ...maintFilters, category: val })
                        }
                      >
                        <SelectTrigger className="h-10 border-slate-200 bg-slate-50/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Tất cả danh mục</SelectItem>
                          {Array.from(
                            new Set(
                              assets.map((a) => a.category).filter(Boolean),
                            ),
                          ).map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-500">
                        Loại hình
                      </Label>
                      <Select
                        value={maintFilters.type}
                        onValueChange={(val) =>
                          setMaintFilters({ ...maintFilters, type: val })
                        }
                      >
                        <SelectTrigger className="h-10 border-slate-200 bg-slate-50/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Tất cả loại hình</SelectItem>
                          <SelectItem value="PURCHASE">Mua mới</SelectItem>
                          <SelectItem value="WARRANTY">Bảo hành</SelectItem>
                          <SelectItem value="REPAIR">Sửa chữa</SelectItem>
                          <SelectItem value="MAINTENANCE">Bảo trì</SelectItem>
                          <SelectItem value="UPGRADE">Nâng cấp</SelectItem>
                          <SelectItem value="INSPECTION">
                            Kiểm kê / Kiểm tra
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 lg:col-span-2">
                      <Label className="text-xs font-bold uppercase text-slate-500">
                        Tìm kiếm nhanh
                      </Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                          placeholder="Tìm theo tên TS, mã TS, người thực hiện..."
                          className="pl-9 h-10 border-slate-200 bg-slate-50/50"
                          value={maintFilters.search}
                          onChange={(e) =>
                            setMaintFilters({
                              ...maintFilters,
                              search: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50/80">
                    <TableRow>
                      <TableHead className="w-[60px] text-center font-bold">
                        STT
                      </TableHead>
                      <TableHead className="font-bold">Ngày</TableHead>
                      <TableHead className="font-bold">Tài sản</TableHead>
                      <TableHead className="font-bold">Loại hình</TableHead>
                      <TableHead className="font-bold">Nội dung</TableHead>
                      <TableHead className="font-bold text-right">
                        Chi phí (VND)
                      </TableHead>
                      <TableHead className="font-bold">Thực hiện</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-40 text-center text-slate-400 italic"
                        >
                          Không tìm thấy dữ lịch sử bảo trì phù hợp
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLogs.map((log, idx) => (
                        <TableRow
                          key={log.id}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <TableCell className="text-center font-mono text-xs text-slate-400">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="font-medium text-slate-600">
                            {log.maintenance_date
                              ? format(
                                  new Date(log.maintenance_date),
                                  "dd/MM/yyyy",
                                )
                              : "-"}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800 text-sm">
                                {log.assets?.asset_name}
                              </span>
                              <span className="text-xs text-slate-500">
                                {log.assets?.asset_code}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className="bg-blue-50 text-blue-700 border-blue-100"
                            >
                              {log.maintenance_type}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className="max-w-xs truncate text-sm"
                            title={log.notes}
                          >
                            {log.notes || "-"}
                          </TableCell>
                          <TableCell className="text-right font-bold text-red-600">
                            {log.cost ? log.cost.toLocaleString("vi-VN") : "-"}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {log.performed_by || "-"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent
              value="budget"
              className="mt-0 space-y-6 animate-in fade-in slide-in-from-bottom-2"
            >
              <div className="bg-white p-4 rounded-xl border shadow-sm space-y-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-400">
                      Tìm kiếm hạng mục
                    </Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Tên hạng mục, nhóm cha..."
                        className="pl-9 h-10 border-slate-200 rounded-lg text-sm"
                        value={maintFilters.budgetSearch}
                        onChange={(e) =>
                          setMaintFilters({
                            ...maintFilters,
                            budgetSearch: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-400">
                      Năm tài chính
                    </Label>
                    <Select
                      value={maintFilters.budgetYear}
                      onValueChange={(val) =>
                        setMaintFilters({ ...maintFilters, budgetYear: val })
                      }
                    >
                      <SelectTrigger className="h-10 border-slate-200 rounded-lg">
                        <SelectValue placeholder="Chọn năm" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tất cả các năm</SelectItem>
                        <SelectItem value="2024">2024</SelectItem>
                        <SelectItem value="2025">2025</SelectItem>
                        <SelectItem value="2026">2026</SelectItem>
                        <SelectItem value="2027">2027</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-400">
                      Loại chi phí
                    </Label>
                    <Select
                      value={maintFilters.budgetCategory}
                      onValueChange={(val) =>
                        setMaintFilters({
                          ...maintFilters,
                          budgetCategory: val,
                        })
                      }
                    >
                      <SelectTrigger className="h-10 border-slate-200 rounded-lg">
                        <SelectValue placeholder="Loại chi phí" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tất cả loại chi phí</SelectItem>
                        <SelectItem value="Đầu tư">Đầu tư (CAPEX)</SelectItem>
                        <SelectItem value="Định phí">
                          Định phí (OPEX)
                        </SelectItem>
                        <SelectItem value="Biến phí">Biến phí</SelectItem>
                        <SelectItem value="Đào tạo">Đào tạo</SelectItem>
                        <SelectItem value="Vendor">Vendor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-400">
                      Bộ phận
                    </Label>
                    <div className="flex gap-2">
                      <Select
                        value={maintFilters.budgetDepartment}
                        onValueChange={(val) =>
                          setMaintFilters({
                            ...maintFilters,
                            budgetDepartment: val,
                          })
                        }
                      >
                        <SelectTrigger className="h-10 border-slate-200 rounded-lg flex-1">
                          <SelectValue placeholder="Phòng ban" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Tất cả phòng ban</SelectItem>
                          {Array.from(
                            new Set(
                              budgetItems
                                .map((i) => i.departments?.name)
                                .filter(Boolean),
                            ),
                          )
                            .sort()
                            .map((dept) => (
                              <SelectItem
                                key={dept as string}
                                value={dept as string}
                              >
                                {dept as string}
                              </SelectItem>
                            ))}
                          <SelectItem value="Global">
                            Global / Không xác định
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => exportToExcel("budget")}
                        className="h-10 w-10 border-slate-200 shadow-sm shrink-0"
                        title="Xuất Excel"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-4">
                <Card className="bg-white border-l-4 border-l-slate-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-tighter">
                      Tổng Ngân sách{" "}
                      {maintFilters.budgetYear === "ALL"
                        ? ""
                        : maintFilters.budgetYear}
                    </p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                      {totalBudgetPlanned.toLocaleString("vi-VN")} đ
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-white border-l-4 border-l-orange-600 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-orange-600 uppercase tracking-tighter">
                      Đã thực chi (Actual)
                    </p>
                    <p className="text-xl font-bold text-orange-600 mt-1">
                      {totalBudgetActual.toLocaleString("vi-VN")} đ
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-white border-l-4 border-l-emerald-600 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-emerald-600 uppercase tracking-tighter">
                      Tiết kiệm / Còn lại
                    </p>
                    <p className="text-xl font-bold text-emerald-600 mt-1">
                      {(totalBudgetPlanned - totalBudgetActual).toLocaleString(
                        "vi-VN",
                      )}{" "}
                      đ
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-white border-l-4 border-l-blue-600 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-tighter">
                      Tỉ lệ giải ngân
                    </p>
                    <p className="text-xl font-bold text-blue-600 mt-1">
                      {totalBudgetPlanned > 0
                        ? (
                            (totalBudgetActual / totalBudgetPlanned) *
                            100
                          ).toFixed(1) + "%"
                        : "0%"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="w-[60px] text-center font-bold text-slate-700">
                        STT
                      </TableHead>
                      <TableHead className="font-bold text-slate-700 w-16">
                        # Ưu tiên
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        Phòng ban
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        Khoản mục
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        Nhóm cha
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        Danh mục
                      </TableHead>
                      <TableHead className="text-right font-bold text-slate-700">
                        Dự toán
                      </TableHead>
                      <TableHead className="text-right font-bold text-slate-700">
                        Thực chi
                      </TableHead>
                      <TableHead className="text-right font-bold text-slate-700">
                        Chênh lệch
                      </TableHead>
                      <TableHead className="text-right font-bold text-slate-700">
                        % Dùng
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBudgetItems.map((item, idx) => {
                      const delta =
                        (item.planned_amount || 0) - (item.actual_spent || 0);
                      const percent =
                        (item.planned_amount || 0) > 0
                          ? ((item.actual_spent || 0) /
                              (item.planned_amount || 1)) *
                            100
                          : 0;
                      return (
                        <TableRow
                          key={item.id}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <TableCell className="text-center font-mono text-xs text-slate-400">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className="text-slate-400 font-bold border-slate-100 bg-slate-50/50"
                            >
                              {item.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className="bg-slate-100 text-slate-600 border-none font-medium"
                            >
                              {item.departments?.name || "Global"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium text-slate-900">
                            {item.name}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className="text-[10px] bg-indigo-50 text-indigo-700 uppercase font-bold border-indigo-100"
                            >
                              {item.parent_category || "Chưa phân nhóm"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className="text-[11px] border-slate-200 text-slate-500 uppercase"
                            >
                              {item.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono text-slate-600">
                            {item.planned_amount?.toLocaleString("vi-VN")} đ
                          </TableCell>
                          <TableCell className="text-right font-mono text-blue-600 font-bold">
                            {item.actual_spent?.toLocaleString("vi-VN")} đ
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-right font-mono font-bold",
                              delta < 0 ? "text-red-500" : "text-emerald-600",
                            )}
                          >
                            {delta.toLocaleString("vi-VN")} đ
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full",
                                    percent > 90 ? "bg-red-500" : "bg-blue-500",
                                  )}
                                  style={{
                                    width: `${Math.min(100, percent)}%`,
                                  }}
                                />
                              </div>
                              <span
                                className={cn(
                                  "text-xs font-bold",
                                  percent > 100
                                    ? "text-red-600"
                                    : "text-slate-600",
                                )}
                              >
                                {percent.toFixed(0)}%
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* --- Tab License Audit (Kiểm định bản quyền trình ITO & BOD) --- */}
            <TabsContent
              value="license-audit"
              className="mt-0 space-y-4 animate-in fade-in slide-in-from-bottom-2 focus-visible:outline-none"
            >
              {/* Header Toolbar */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    Báo cáo Kiểm định Bản quyền Máy tính & Phương án Xử lý
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Số liệu tổng thể tình trạng bản quyền Windows & Office, phát hiện crack/sai phiên bản và phương án xử lý trình Khối Vận hành CNTT (ITO) & Ban Giám đốc (BOD).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => exportLicenseAuditExcel(licenseData)}
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                    Xuất Excel (3 Sheet)
                  </Button>
                  <Button
                    onClick={() => setIsAuditReportModalOpen(true)}
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-800"
                  >
                    <Printer className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                    In / Xuất Báo cáo A4
                  </Button>
                </div>
              </div>

              {/* 4 Thẻ KPI Tổng thể */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-medium text-slate-500 block">Số máy đã kiểm tra</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-2xl font-bold text-slate-800">{licenseStats.checked}</span>
                    <span className="text-xs text-slate-400 font-medium">/ {licenseStats.total} máy</span>
                  </div>
                  <span className="text-[10px] font-semibold text-blue-600 mt-1 block">
                    Đạt tỷ lệ quét {licenseStats.auditRate}%
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-xs">
                  <span className="text-[11px] font-medium text-emerald-700 block flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Số máy ĐẠT (Tuân thủ)
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-2xl font-bold text-emerald-700">{licenseStats.compliantCount}</span>
                    <span className="text-xs text-emerald-600/70 font-medium">máy</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 mt-1 block">
                    Tỷ lệ hợp lệ: {licenseStats.complianceRate}%
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-red-200/80 shadow-xs">
                  <span className="text-[11px] font-medium text-red-700 block flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 text-red-600" />
                    Số máy KHÔNG ĐẠT (Vi phạm)
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-2xl font-bold text-red-700">{licenseStats.nonCompliantCount}</span>
                    <span className="text-xs text-red-600/70 font-medium">máy</span>
                  </div>
                  <span className="text-[10px] font-bold text-red-700 mt-1 block">
                    Tỷ lệ vi phạm: {100 - licenseStats.complianceRate}%
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-medium text-slate-500 block flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-600" />
                    Dự toán chi phí khắc phục
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-bold text-red-600">
                      {licenseStats.totalEstimatedCost.toLocaleString("vi-VN")}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">đ</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
                    Tiết kiệm {licenseStats.savedCostFromOem.toLocaleString("vi-VN")} đ từ OEM BIOS
                  </span>
                </div>
              </div>

              {/* 2 Bảng phân bổ Windows & Office */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2">
                  <span className="text-xs font-bold text-slate-800 block">
                    Hiện trạng Bản quyền Windows:
                  </span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Đúng bản quyền (Genuine / OEM / Retail)
                      </span>
                      <span className="font-bold text-emerald-700">{licenseStats.winGenuineCount} máy</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500"></span>
                        Crack / Kích hoạt KMS lậu
                      </span>
                      <span className="font-bold text-red-700">{licenseStats.winCrackCount} máy</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        Sai phiên bản (Có key OEM BIOS - Tái sử dụng 0đ)
                      </span>
                      <span className="font-bold text-amber-700">
                        {licenseStats.winWrongEditionCount} máy
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                        Chưa kích hoạt / Cần đối chiếu hóa đơn
                      </span>
                      <span className="font-bold text-slate-700">
                        {licenseStats.winUnlicensedCount + licenseStats.winManualCount} máy
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2">
                  <span className="text-xs font-bold text-slate-800 block">
                    Hiện trạng Bản quyền Microsoft Office:
                  </span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Chính hãng / Microsoft 365
                      </span>
                      <span className="font-bold text-emerald-700">{licenseStats.officeGenuineCount} máy</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500"></span>
                        Crack / KMS / Ohook DLL lậu
                      </span>
                      <span className="font-bold text-red-700">{licenseStats.officeCrackCount} máy</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        Chưa kích hoạt / Cần cấp bản quyền
                      </span>
                      <span className="font-bold text-amber-700">{licenseStats.officeUnlicensedCount} máy</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                        Không cài Office (Không phát sinh chi phí)
                      </span>
                      <span className="font-medium text-slate-500">{licenseStats.officeNotInstalledCount} máy</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cảnh báo an ninh */}
              {(licenseStats.crackToolsCount > 0 || licenseStats.suspiciousTasksCount > 0 || licenseStats.externalKmsCount > 0) && (
                <div className="bg-red-50/80 border border-red-200 p-3 rounded-xl text-xs text-red-900 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Cảnh báo An toàn thông tin (Báo cáo ITO):</span>{" "}
                    Phát hiện <strong>{licenseStats.crackToolsCount} máy</strong> chứa tool crack,{" "}
                    <strong>{licenseStats.suspiciousTasksCount} máy</strong> có Scheduled Tasks kích hoạt ngầm, và{" "}
                    <strong>{licenseStats.externalKmsCount} máy</strong> trỏ ra KMS Server ngoại vi. ITO cần cho chạy script dọn dẹp để phòng ngừa Ransomware và Backdoor.
                  </div>
                </div>
              )}

              {/* Bảng chi tiết từng máy vi phạm */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Danh sách các máy vi phạm bản quyền & Phương án xử lý cụ thể ({nonCompliantLicenseRows.length} máy)
                  </h4>
                </div>

                <div className="overflow-x-auto border border-slate-200/60 rounded-lg">
                  <Table>
                    <TableHeader className="bg-slate-50/80">
                      <TableRow>
                        <TableHead className="w-12 text-center font-bold text-slate-700">STT</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[160px]">Nhân viên & Phòng ban</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[160px]">Tên máy & Cấu hình</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[130px]">Windows</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[130px]">Office</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[220px]">Bằng chứng kỹ thuật</TableHead>
                        <TableHead className="font-bold text-slate-700 min-w-[260px]">Phương án xử lý của IT</TableHead>
                        <TableHead className="font-bold text-slate-700 text-right min-w-[110px]">Dự toán</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {nonCompliantLicenseRows.map((row, idx) => (
                        <TableRow key={row.id} className="hover:bg-slate-50/60 text-xs">
                          <TableCell className="text-center font-mono text-slate-500">{idx + 1}</TableCell>
                          <TableCell>
                            <div className="font-semibold text-slate-800">{row.user}</div>
                            <div className="text-[10px] text-slate-400">{row.department || "Chưa phân phòng"}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-mono font-bold text-blue-700">{row.hostname}</div>
                            <div className="text-[10px] text-slate-500">
                              {row.cpu} {row.ram && `• ${row.ram}`} {row.disk && `• ${row.disk}`}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-slate-800">{row.windows || "Windows"}</div>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] mt-0.5",
                                row.winAnalysis === "crack"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : row.winAnalysis === "wrong_edition"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-slate-50 text-slate-600 border-slate-200",
                              )}
                            >
                              {row.winAnalysis === "crack"
                                ? "KMS / Crack"
                                : row.winAnalysis === "wrong_edition"
                                ? "Sai bản (Có BIOS)"
                                : row.winAnalysis === "unlicensed"
                                ? "Chưa active"
                                : "Chính hãng"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-slate-800">{row.office || "Chưa cài"}</div>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] mt-0.5",
                                row.officeAnalysis === "crack"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : row.officeAnalysis === "unlicensed"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-slate-50 text-slate-600 border-slate-200",
                              )}
                            >
                              {row.officeAnalysis === "crack"
                                ? "KMS / Crack"
                                : row.officeAnalysis === "unlicensed"
                                ? "Chưa active"
                                : row.officeAnalysis === "not_installed"
                                ? "Không cài"
                                : "Bản quyền"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-[11px] text-slate-600 space-y-0.5">
                              {(row.technicalEvidences || (row as any).technicalEvidence || []).length > 0 ? (
                                (row.technicalEvidences || (row as any).technicalEvidence || []).map((ev: string, eIdx: number) => (
                                  <div key={eIdx} className="text-red-600 font-medium">
                                    • {ev}
                                  </div>
                                ))
                              ) : (
                                <span className="text-slate-400 italic">Không có dấu hiệu độc hại</span>
                              )}
                              {row.biosKey && (
                                <div className="text-emerald-700 font-mono text-[10px]">
                                  Key BIOS: {row.biosKey}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-[11px] font-medium text-slate-800 leading-relaxed">
                              {row.actionPlan}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-red-600">
                            {row.calculatedCost > 0 ? `${row.calculatedCost.toLocaleString("vi-VN")} đ` : "0 đ"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Modal Báo cáo Kiểm định Bản quyền Khổ A4 */}
      <LicenseAuditReportModal
        open={isAuditReportModalOpen}
        onOpenChange={setIsAuditReportModalOpen}
        data={licenseData}
      />
    </div>
  );
}
