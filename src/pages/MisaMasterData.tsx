import { useState, useEffect, useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Loader2,
  RefreshCw,
  Search,
  Users,
  Box,
  DatabaseZap,
  FolderTree,
  Ruler,
  LayoutGrid,
  Warehouse,
  Plus,
  Edit,
  Trash2,
  FilterX,
  ShieldOff,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
} from "@/components/ui/alert-dialog";
import { MisaIntegrationService } from "@/services/misaIntegrationService";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ErrorBoundaryWrapper } from "@/components/ErrorBoundaryWrapper";
import { usePermissions } from "@/hooks/usePermissions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MasterDataTreeView } from "@/components/MasterDataTreeView";
import { PageHeader } from "@/components/ui/responsive-layout";

// ─── Helper Components ───────────────────────────────────────────────────────

const BoolBadge = ({
  val,
  trueLabel = "Active",
  falseLabel = "Inactive",
}: {
  val: boolean;
  trueLabel?: string;
  falseLabel?: string;
}) => (
  <Badge
    variant="outline"
    className={cn(
      "font-medium text-[10px] border-none px-2 py-0.5",
      val ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
    )}
  >
    {val ? trueLabel : falseLabel}
  </Badge>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function MisaMasterData() {
  const { t, i18n } = useTranslation();

  const [themeConfig, setThemeConfig] = useState<any>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      return stored
        ? JSON.parse(stored)
        : { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
    } catch {
      return { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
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
  const colorScheme = colors[themeConfig.primaryColor] || colors["Xanh lam"];
  const { toast } = useToast();
  const { can } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState(tabParam || "customers");
  const [syncing, setSyncing] = useState(false);
  const [syncingFull, setSyncingFull] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<
    Record<string, { count: number; time: Date; mode: string } | null>
  >({});
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, ACTIVE, INACTIVE
  const [groupFilter, setGroupFilter] = useState("ALL"); // For Products/Customers
  const [typeFilter, setTypeFilter] = useState("ALL"); // ALL, CUSTOMER, VENDOR
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Counts state for tab triggers
  const [counts, setCounts] = useState<Record<string, number>>({
    customers: 0,
    products: 0,
    groups: 0,
    units: 0,
    "cus-groups": 0,
    warehouses: 0,
  });

  const ITEMS_PER_PAGE = 15;
  const [pages, setPages] = useState<Record<string, number>>({
    customers: 1,
    products: 1,
    groups: 1,
    units: 1,
    "cus-groups": 1,
    warehouses: 1,
  });

  // Permission shortcuts
  const canView = can.viewMisaMasterData();
  const canSync = can.syncMisaMasterData();
  const canAdd = can.addMisaMasterData();
  const canEdit = can.editMisaMasterData();
  const canDelete = can.deleteMisaMasterData();

  // ─── Shared Fetch Logic ─────────────────────────────────────────────────────

  const fetchCounts = useCallback(async () => {
    const fetchCount = async (table: string) => {
      const { count } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true });
      return count || 0;
    };
    const [c, p, g, u, cg, w] = await Promise.all([
      fetchCount("dim_customers"),
      fetchCount("dim_products"),
      fetchCount("dim_product_groups"),
      fetchCount("dim_units"),
      fetchCount("dim_customer_groups"),
      fetchCount("inventory_warehouses"),
    ]);
    setCounts({
      customers: c,
      products: p,
      groups: g,
      units: u,
      "cus-groups": cg,
      warehouses: w,
    });
  }, []);

  useEffect(() => {
    if (canView) fetchCounts();
  }, [canView, fetchCounts]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
    setSearchTerm("");
    setStatusFilter("ALL");
    setGroupFilter("ALL");
    setTypeFilter("ALL");
    setExpandedIds(new Set());
  };

  const sync = async (
    fn: () => Promise<any>,
    refresh: () => void,
    isFull = false,
  ) => {
    if (!canSync) return;
    if (isFull) setSyncingFull(true);
    else setSyncing(true);
    try {
      const result = await fn();
      const count = result.count || 0;
      setLastSyncResult((prev) => ({
        ...prev,
        [activeTab]: {
          count,
          time: new Date(),
          mode: isFull ? "full" : "incremental",
        },
      }));
      if (count > 0) {
        toast({
          title: isFull ? `✅ ${t("misa.syncSuccess")}` : t("misa.syncSuccess"),
          description: t("misa.syncSuccessDesc", { count }),
        });
      } else {
        toast({
          title: t("misa.syncNoNew"),
          description: isFull
            ? t(
                "misa.syncNoNewDescFull",
                "Full check done — no new records found.",
              )
            : t("misa.syncNoNewDesc"),
        });
      }
      refresh();
      fetchCounts();
    } catch (err: any) {
      toast({
        title: t("misa.syncError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncing(false);
      setSyncingFull(false);
    }
  };

  // ─── Data State & Fetchers ──────────────────────────────────────────────────

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [customerGroups, setCustomerGroups] = useState<any[]>([]);
  const [productGroups, setProductGroups] = useState<any[]>([]);

  const fetchTabItems = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    let table = "";
    let sortCol = "";
    const page = pages[activeTab] || 1;

    switch (activeTab) {
      case "customers":
        table = "dim_customers";
        sortCol = "customer_name";
        break;
      case "products":
        table = "dim_products";
        sortCol = "product_name";
        break;
      case "groups":
        table = "dim_product_groups";
        sortCol = "group_name";
        break;
      case "units":
        table = "dim_units";
        sortCol = "unit_name";
        break;
      case "cus-groups":
        table = "dim_customer_groups";
        sortCol = "group_name";
        break;
      case "warehouses":
        table = "inventory_warehouses";
        sortCol = "name";
        break;
    }

    if (!table) return;

    let query = supabase.from(table).select("*", { count: "exact" });

    // Server-side Filtering
    if (searchTerm) {
      const search = `%${searchTerm}%`;
      const nameCol =
        activeTab === "warehouses"
          ? "name"
          : activeTab === "units" ||
              activeTab === "groups" ||
              activeTab === "cus-groups"
            ? "group_name"
            : activeTab === "customers"
              ? "customer_name"
              : "product_name";
      const codeCol =
        activeTab === "products"
          ? "sku_code"
          : activeTab === "warehouses"
            ? "code"
            : activeTab === "units"
              ? "unit_id"
              : "misa_code";
      // If it's units, it's unit_name
      const actualNameCol = activeTab === "units" ? "unit_name" : nameCol;

      query = query.or(
        `${actualNameCol}.ilike.${search},${codeCol}.ilike.${search}`,
      );
    }

    if (statusFilter !== "ALL") {
      const isInactive = statusFilter === "INACTIVE";
      const col = activeTab === "warehouses" ? "is_active" : "inactive";
      query = query.eq(
        col,
        activeTab === "warehouses" ? !isInactive : isInactive,
      );
    }

    if (
      groupFilter !== "ALL" &&
      (activeTab === "customers" || activeTab === "products")
    ) {
      const activeGroups =
        activeTab === "customers" ? customerGroups : productGroups;
      const ids = getDescendantIds(activeGroups, groupFilter);
      query = query.in("group_id", ids);
    }

    if (typeFilter !== "ALL" && activeTab === "customers") {
      query = query.eq("type", typeFilter.toLowerCase());
    }

    // Pagination
    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    const { data, count, error } = await query
      .order(sortCol, { ascending: true })
      .range(from, to);

    if (error) {
      toast({
        title: "Data Loading Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setItems(data || []);
      setTotalCount(count || 0);
    }
    setLoading(false);
  }, [activeTab, pages, searchTerm, statusFilter, groupFilter, canView, toast]);

  useEffect(() => {
    fetchTabItems();
  }, [fetchTabItems]);

  // Tree Helpers for Hierarchical Selection
  const buildTree = useCallback(
    (list: any[], parentId: string | null = null, level = 0): any[] => {
      return list
        .filter((item) => item.parent_id === parentId)
        .map((item) => ({
          ...item,
          level,
          children: buildTree(list, item.group_id, level + 1),
        }));
    },
    [],
  );

  const flattenTree = useCallback((tree: any[]): any[] => {
    return tree.reduce((acc, node) => {
      return [...acc, node, ...flattenTree(node.children)];
    }, []);
  }, []);

  const getDescendantIds = useCallback((list: any[], groupId: string) => {
    const ids: string[] = [groupId];
    const find = (id: string) => {
      list
        .filter((g) => g.parent_id === id)
        .forEach((g) => {
          ids.push(g.group_id);
          find(g.group_id);
        });
    };
    find(groupId);
    return ids;
  }, []);

  const productGroupTree = useMemo(
    () => buildTree(productGroups),
    [productGroups, buildTree],
  );
  const flatProductGroups = useMemo(
    () => flattenTree(productGroupTree),
    [productGroupTree, flattenTree],
  );

  const customerGroupTree = useMemo(
    () => buildTree(customerGroups),
    [customerGroups, buildTree],
  );
  const flatCustomerGroups = useMemo(
    () => flattenTree(customerGroupTree),
    [customerGroupTree, flattenTree],
  );

  useEffect(() => {
    if (canView) {
      // Extra fetches for dropdowns
      supabase
        .from("dim_customer_groups")
        .select("*")
        .order("group_name")
        .then((r) => setCustomerGroups(r.data || []));
      supabase
        .from("dim_product_groups")
        .select("*")
        .order("group_name")
        .then((r) => setProductGroups(r.data || []));
    }
  }, [canView]);

  // Reset page when filters change
  useEffect(() => {
    setPages((prev) => ({ ...prev, [activeTab]: 1 }));
  }, [searchTerm, statusFilter, groupFilter, activeTab]);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;

  // ─── CRUD Actions ───────────────────────────────────────────────────────────

  const [dialog, setDialog] = useState<{ open: boolean; item: any | null }>({
    open: false,
    item: null,
  });
  const [form, setForm] = useState<any>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openEdit = (item: any | null) => {
    let defaultForm = {};
    switch (activeTab) {
      case "customers":
        defaultForm = {
          customer_name: "",
          misa_code: "",
          address: "",
          tax_code: "",
          group_id: null,
          inactive: false,
        };
        break;
      case "products":
        defaultForm = {
          product_name: "",
          sku_code: "",
          unit_price: 0,
          tax_rate: "0%",
          group_id: null,
          inactive: false,
        };
        break;
      case "groups":
        defaultForm = { group_name: "", misa_code: "", inactive: false };
        break;
      case "units":
        defaultForm = { unit_name: "", description: "", inactive: false };
        break;
      case "cus-groups":
        defaultForm = {
          group_name: "",
          misa_code: "",
          description: "",
          inactive: false,
        };
        break;
      case "warehouses":
        defaultForm = { code: "", name: "", address: "", is_active: true };
        break;
    }
    setForm(item ? { ...item } : defaultForm);
    setDialog({ open: true, item });
  };

  const handleSave = async () => {
    try {
      let table = "";
      let idCol = "";
      switch (activeTab) {
        case "customers":
          table = "dim_customers";
          idCol = "customer_id";
          break;
        case "products":
          table = "dim_products";
          idCol = "sku_id";
          break;
        case "groups":
          table = "dim_product_groups";
          idCol = "group_id";
          break;
        case "units":
          table = "dim_units";
          idCol = "unit_id";
          break;
        case "cus-groups":
          table = "dim_customer_groups";
          idCol = "group_id";
          break;
        case "warehouses":
          table = "inventory_warehouses";
          idCol = "id";
          break;
      }

      const saveForm = { ...form, updated_at: new Date().toISOString() };

      if (dialog.item) {
        const { error } = await supabase
          .from(table)
          .update(saveForm)
          .eq(idCol, dialog.item[idCol]);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(table).insert(saveForm);
        if (error) throw error;
      }
      toast({ title: t("employees.saveSuccess", "Successfully Saved") });
      setDialog({ open: false, item: null });
      fetchTabItems();
      fetchCounts();
    } catch (e: any) {
      toast({
        title: t("common.error"),
        description: e.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      let table = "";
      let idCol = "";
      switch (activeTab) {
        case "customers":
          table = "dim_customers";
          idCol = "customer_id";
          break;
        case "products":
          table = "dim_products";
          idCol = "sku_id";
          break;
        case "groups":
          table = "dim_product_groups";
          idCol = "group_id";
          break;
        case "units":
          table = "dim_units";
          idCol = "unit_id";
          break;
        case "cus-groups":
          table = "dim_customer_groups";
          idCol = "group_id";
          break;
        case "warehouses":
          table = "inventory_warehouses";
          idCol = "id";
          break;
      }
      const { error, count } = await supabase
        .from(table)
        .delete({ count: "exact" })
        .eq(idCol, deletingId);
      if (error) throw error;

      if (count === 0) {
        toast({
          title: t("employees.deleteError", "Cannot Delete"),
          description: "Record does not exist or you do not have permission.",
          variant: "destructive",
        });
      } else {
        toast({ title: t("employees.deleteSuccess", "Successfully Deleted") });
      }

      setDeletingId(null);
      fetchTabItems();
      fetchCounts();
    } catch (e: any) {
      toast({
        title: t("common.error"),
        description: e.message,
        variant: "destructive",
      });
    }
  };

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
        <ShieldOff className="h-12 w-12 text-muted-foreground opacity-40" />
        <h2 className="text-xl font-semibold text-muted-foreground">
          {t("common.accessDenied", "Access Denied")}
        </h2>
        <p className="text-sm text-muted-foreground max-w-md">
          {t(
            "common.accessDeniedDesc",
            "You do not have permission to view MISA Master Data. Please contact your admin.",
          )}
        </p>
      </div>
    );
  }

  return (
    <ErrorBoundaryWrapper>
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden font-['Be_Vietnam_Pro'] animate-in fade-in duration-500"
        style={
          {
            "--theme-border-radius": themeRadius,
            "--radius": themeRadius,
            "--primary": colorScheme.primary,
            "--ring": colorScheme.primary,
          } as React.CSSProperties
        }
      >
        <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b flex-shrink-0">
          <PageHeader
            title={t("misa.title")}
            description={t("misa.description")}
            badge="MISA"
          />

          <div className="bg-white/95 backdrop-blur px-4 sm:px-6 py-3 border-t border-gray-100 flex-shrink-0">
            <TabsList className="flex flex-wrap gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm overflow-x-auto no-scrollbar justify-start">
              {[
                {
                  id: "customers",
                  label: t("misa.tabs.customers"),
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  id: "products",
                  label: t("misa.tabs.products"),
                  icon: <Box className="h-4 w-4" />,
                },
                {
                  id: "groups",
                  label: t("misa.tabs.groups"),
                  icon: <FolderTree className="h-4 w-4" />,
                },
                {
                  id: "units",
                  label: t("misa.tabs.units"),
                  icon: <Ruler className="h-4 w-4" />,
                },
                {
                  id: "cus-groups",
                  label: t("misa.tabs.cusGroups"),
                  icon: <LayoutGrid className="h-4 w-4" />,
                },
                {
                  id: "warehouses",
                  label: t("misa.tabs.warehouses"),
                  icon: <Warehouse className="h-4 w-4" />,
                },
              ].map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className={cn(
                    "flex items-center gap-2 px-4.5 py-2 rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading",
                    "text-sm font-semibold whitespace-nowrap",
                  )}
                >
                  {tab.icon}
                  {tab.label}
                  <Badge
                    variant="secondary"
                    className="bg-red-50 text-red-700 border-none ml-1 px-1.5 py-0"
                  >
                    {counts[tab.id] || 0}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </div>

        <div className="page-body flex-1 overflow-y-auto p-4 sm:p-8 pb-20 bg-slate-50/30">
          <div className="max-w-full mx-auto w-full space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <TabsContent value={activeTab} className="mt-0">
              <Card className="p-4 border shadow-sm rounded-xl overflow-hidden space-y-4">
                {/* Intelligent Filter Bar */}
                <div className="flex flex-wrap items-center gap-3 bg-slate-50/70 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={t("misa.searchPlaceholder")}
                      className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-9 text-xs"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center gap-2 border-l pl-3 border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
                      {t("misa.statusFilter")}
                    </span>
                    <select
                      className="h-9 px-3 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-primary"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">{t("common.all")}</option>
                      <option value="ACTIVE">{t("common.active")}</option>
                      <option value="INACTIVE">{t("common.inactive")}</option>
                    </select>
                  </div>

                  {/* Conditional Group Filter */}
                  {(activeTab === "customers" || activeTab === "products") && (
                    <div className="flex items-center gap-2 border-l pl-3 border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
                        {t("misa.groupFilter")}
                      </span>
                      <select
                        className="h-9 px-3 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-primary max-w-[200px]"
                        value={groupFilter}
                        onChange={(e) => setGroupFilter(e.target.value)}
                      >
                        <option value="ALL">{t("common.all")}</option>
                        {(activeTab === "customers"
                          ? flatCustomerGroups
                          : flatProductGroups
                        ).map((g) => (
                          <option key={g.group_id} value={String(g.group_id)}>
                            {Array(g.level).fill("\u00A0\u00A0").join("")}
                            {g.level > 0 ? "↳ " : ""}
                            {g.group_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Type Filter for Customers */}
                  {activeTab === "customers" && (
                    <div className="flex items-center gap-2 border-l pl-3 border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
                        {t("misa.typeFilter")}
                      </span>
                      <select
                        className="h-9 px-3 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-primary"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                      >
                        <option value="ALL">{t("common.all")}</option>
                        <option value="CUSTOMER">
                          {t("misa.classification.customer")}
                        </option>
                        <option value="VENDOR">
                          {t("misa.classification.vendor")}
                        </option>
                      </select>
                    </div>
                  )}

                  <div className="flex-1 flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setSearchTerm("");
                        setStatusFilter("ALL");
                        setGroupFilter("ALL");
                        setTypeFilter("ALL");
                      }}
                    >
                      <FilterX className="w-3.5 h-3.5 mr-1.5" />{" "}
                      {t("misa.clearFilters")}
                    </Button>

                    {/* Sync dropdown: Incremental vs Full */}
                    {canSync ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={syncing || syncingFull}
                            className="gap-1 border-primary/40 text-primary hover:bg-primary/10 h-9 text-xs"
                          >
                            {syncing || syncingFull ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" />
                            )}
                            {syncingFull
                              ? t("common.syncing", "Full Syncing...")
                              : syncing
                                ? t("common.syncing", "Syncing...")
                                : t("misa.syncBtn")}
                            <ChevronDown className="h-3 w-3 ml-1 opacity-50" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-64 font-['Be_Vietnam_Pro']"
                        >
                          <DropdownMenuItem
                            onClick={() => {
                              const apiMap: Record<
                                string,
                                keyof typeof MisaIntegrationService
                              > = {
                                customers: "syncCustomers",
                                products: "syncProducts",
                                groups: "syncGroups",
                                units: "syncUnits",
                                "cus-groups": "syncCustomerGroups",
                                warehouses: "syncWarehouses",
                              };
                              const method = (
                                MisaIntegrationService[
                                  apiMap[activeTab]
                                ] as () => Promise<any>
                              ).bind(MisaIntegrationService);
                              sync(method, fetchTabItems, false);
                            }}
                            className="gap-2"
                          >
                            <RefreshCw className="h-4 w-4 text-[#1A6B3C]" />
                            <div>
                              <div className="font-medium">
                                {t("misa.syncIncremental")}
                              </div>
                              <div className="text-[10px] text-[#888]">
                                {t("misa.syncIncrementalDesc")}
                              </div>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              const fullApiMap: Record<
                                string,
                                keyof typeof MisaIntegrationService
                              > = {
                                customers: "syncCustomersFull",
                                products: "syncProductsFull",
                                groups: "syncGroupsFull",
                                units: "syncUnitsFull",
                                "cus-groups": "syncCustomerGroupsFull",
                                warehouses: "syncWarehousesFull",
                              };
                              const method = (
                                MisaIntegrationService[
                                  fullApiMap[activeTab]
                                ] as () => Promise<any>
                              ).bind(MisaIntegrationService);
                              sync(method, fetchTabItems, true);
                            }}
                            className="gap-2 text-amber-700 focus:text-amber-800 focus:bg-amber-50"
                          >
                            <DatabaseZap className="h-4 w-4" />
                            <div>
                              <div className="font-medium">
                                {t("misa.syncFull")}
                              </div>
                              <div className="text-[10px] opacity-70">
                                {t("misa.syncFullDesc")}
                              </div>
                            </div>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}

                    {canAdd && (
                      <Button
                        size="sm"
                        onClick={() => openEdit(null)}
                        className="h-9 bg-[#1A6B3C] hover:bg-[#155730]"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        {t("misa.addNew")}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Summary Bar: count info + last sync */}
                <div className="flex items-center justify-between px-1 text-xs text-[#888]">
                  <div className="flex items-center gap-2">
                    <span>
                      {t("common.showing")}{" "}
                      <strong className="text-[#333] font-bold">
                        {items.length}
                      </strong>
                      {totalCount !== items.length && (
                        <>
                          {" "}
                          /{" "}
                          <strong className="text-[#333]">
                            {totalCount}
                          </strong>{" "}
                          {t("common.records", "records")}
                        </>
                      )}
                      {totalCount === items.length && totalCount > 0 && (
                        <span className="text-[#333] font-semibold">
                          {" "}
                          {t("common.records", "records")}
                        </span>
                      )}
                    </span>
                    {(searchTerm ||
                      statusFilter !== "ALL" ||
                      groupFilter !== "ALL") && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-2 py-0 border-amber-400 text-amber-700 bg-amber-50"
                      >
                        {t("common.filtering", "Filtering")}
                      </Badge>
                    )}
                  </div>
                  {lastSyncResult[activeTab] && (
                    <div className="flex items-center gap-1">
                      {lastSyncResult[activeTab]!.count > 0 ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <AlertCircle className="h-3 w-3 text-blue-500" />
                      )}
                      <span>
                        {lastSyncResult[activeTab]!.mode === "full"
                          ? t("misa.syncFull")
                          : t("misa.syncIncremental")}
                        {": "}
                        <strong>{lastSyncResult[activeTab]!.count}</strong>{" "}
                        {t("common.records", "records")} —{" "}
                        {lastSyncResult[activeTab]!.time.toLocaleTimeString(
                          i18n.language === "vi" ? "vi-VN" : "en-US",
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Table Section */}
                <div className="border rounded-lg overflow-hidden bg-white">
                  <Table>
                    <TableHeader className="bg-[#FAFBF9]">
                      <TableRow>
                        <TableHead className="font-bold text-[#888] text-xs uppercase">
                          {t("misa.codeLabel")}
                        </TableHead>
                        <TableHead className="font-bold text-[#888] text-xs uppercase">
                          {t("misa.nameLabel")}{" "}
                          {activeTab === "groups" && "(Tree View)"}
                        </TableHead>
                        {activeTab === "customers" && (
                          <>
                            <TableHead className="font-bold text-[#888] text-xs uppercase">
                              {t("misa.typeFilter")}
                            </TableHead>
                            <TableHead className="font-bold text-[#888] text-xs uppercase">
                              {t("misa.addressLabel")}
                            </TableHead>
                          </>
                        )}
                        {activeTab === "products" && (
                          <>
                            <TableHead className="font-bold text-[#888] text-xs uppercase text-right">
                              {t("misa.priceLabel")}
                            </TableHead>
                            <TableHead className="font-bold text-[#888] text-xs uppercase text-right">
                              {t("misa.taxLabel")}
                            </TableHead>
                          </>
                        )}
                        <TableHead className="font-bold text-[#888] text-xs uppercase">
                          {t("common.status")}
                        </TableHead>
                        <TableHead className="text-right text-xs uppercase">
                          {t("common.actions")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#1A6B3C] opacity-50" />
                          </TableCell>
                        </TableRow>
                      ) : items.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="text-center py-12 text-[#888] italic"
                          >
                            {t(
                              "common.noResults",
                              "No records found. Try syncing from MISA.",
                            )}
                          </TableCell>
                        </TableRow>
                      ) : (
                        (() => {
                          // For Groups tab, we render a professional tree
                          if (
                            activeTab === "groups" ||
                            activeTab === "cus-groups"
                          ) {
                            const tree =
                              activeTab === "groups"
                                ? productGroupTree
                                : customerGroupTree;

                            return (
                              <TableRow>
                                <TableCell
                                  colSpan={6}
                                  className="p-0 border-none"
                                >
                                  <MasterDataTreeView
                                    data={tree}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                    onEdit={openEdit}
                                    onDelete={setDeletingId}
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          }

                          // For standard list (with grouping support)
                          const renderRow = (item: any) => {
                            const id =
                              item.customer_id ||
                              item.sku_id ||
                              item.group_id ||
                              item.unit_id ||
                              item.id;
                            const code =
                              item.sku_code ||
                              item.misa_code ||
                              item.group_code ||
                              item.unit_id ||
                              item.code ||
                              "-";
                            const name =
                              item.customer_name ||
                              item.product_name ||
                              item.group_name ||
                              item.unit_name ||
                              item.name;
                            const isActive =
                              activeTab === "warehouses"
                                ? !!item.is_active
                                : !item.inactive;

                            return (
                              <TableRow
                                key={id}
                                className="hover:bg-slate-50/50 transition-colors border-b border-slate-100 group"
                              >
                                <TableCell className="font-medium text-[#1A6B3C] font-mono text-xs py-4 pl-6">
                                  {code}
                                </TableCell>
                                <TableCell className="py-4">
                                  <div className="font-semibold text-slate-800 text-sm">
                                    {name}
                                  </div>
                                  {item.description && (
                                    <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                                      {item.description}
                                    </div>
                                  )}
                                </TableCell>
                                {activeTab === "customers" && (
                                  <>
                                    <TableCell className="py-4">
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 border-none",
                                          item.type === "vendor"
                                            ? "bg-blue-50 text-blue-600"
                                            : item.type === "both"
                                              ? "bg-purple-50 text-purple-600"
                                              : "bg-emerald-50 text-emerald-600",
                                        )}
                                      >
                                        {item.type === "vendor"
                                          ? t("misa.classification.vendor")
                                          : item.type === "both"
                                            ? t("misa.classification.both")
                                            : t("misa.classification.customer")}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="py-4">
                                      <div className="text-xs font-semibold text-slate-600">
                                        {item.tax_code || "-"}
                                      </div>
                                      <div className="text-[10px] text-slate-400 mt-0.5 max-w-[250px] truncate">
                                        {item.address || "-"}
                                      </div>
                                    </TableCell>
                                  </>
                                )}
                                {activeTab === "products" && (
                                  <>
                                    <TableCell className="text-right font-mono font-bold text-slate-700 py-4 tabular-nums">
                                      {Number(
                                        item.unit_price || 0,
                                      ).toLocaleString("vi-VN")}
                                      <span className="text-[10px] ml-1 text-slate-400">
                                        đ
                                      </span>
                                    </TableCell>
                                    <TableCell className="text-right py-4">
                                      <Badge
                                        variant="secondary"
                                        className="bg-slate-100 text-slate-600 border-none text-[10px]"
                                      >
                                        {item.tax_rate || "0%"}
                                      </Badge>
                                    </TableCell>
                                  </>
                                )}
                                <TableCell className="py-4">
                                  <BoolBadge
                                    val={isActive}
                                    trueLabel={t("common.active", "Active")}
                                    falseLabel={t(
                                      "common.inactive",
                                      "Inactive",
                                    )}
                                  />
                                </TableCell>
                                <TableCell className="text-right py-4 pr-6">
                                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {canEdit && (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-emerald-600 hover:bg-emerald-50"
                                        onClick={() => openEdit(item)}
                                        aria-label={t(
                                          "common.edit",
                                          "Chỉnh sửa",
                                        )}
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    )}
                                    {canDelete && (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                        onClick={() => setDeletingId(id)}
                                        aria-label={t("common.delete", "Xóa")}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          };

                          // Grouping Logic for Products if requested (or just refine standard list)
                          return items.map((item) => renderRow(item));
                        })()
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-2 pt-2">
                    <div className="text-xs text-[#888]">
                      {t("common.showing")}{" "}
                      <b>{(pages[activeTab] - 1) * ITEMS_PER_PAGE + 1}</b> -{" "}
                      <b>
                        {Math.min(
                          pages[activeTab] * ITEMS_PER_PAGE,
                          totalCount,
                        )}
                      </b>{" "}
                      / <b>{totalCount}</b>
                    </div>
                    <PaginationControls
                      currentPage={pages[activeTab]}
                      totalPages={totalPages}
                      totalItems={totalCount}
                      itemsPerPage={ITEMS_PER_PAGE}
                      label="records"
                      onPageChange={(p) =>
                        setPages((prev) => ({ ...prev, [activeTab]: p }))
                      }
                    />
                  </div>
                )}
              </Card>
            </TabsContent>
          </div>
        </div>

        {/* Generic Edit Dialog */}
        <Dialog
          open={dialog.open}
          onOpenChange={(o) => {
            if (!o) setDialog({ open: false, item: null });
          }}
        >
          <DialogContent className="max-w-md font-['Be_Vietnam_Pro'] animate-in zoom-in-95 duration-200">
            <DialogHeader>
              <DialogTitle className="text-[#1A6B3C]">
                {dialog.item ? t("misa.editTitle") : t("misa.createTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {dialog.item ? t("misa.editDesc") : t("misa.createDesc")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              {/* Common Fields */}
              <div className="space-y-1">
                <Label className="text-xs text-[#888] font-bold">
                  {t("misa.nameLabel")} (*)
                </Label>
                <Input
                  value={
                    form.customer_name ||
                    form.product_name ||
                    form.group_name ||
                    form.unit_name ||
                    form.name ||
                    ""
                  }
                  onChange={(e) => {
                    const key =
                      activeTab === "customers"
                        ? "customer_name"
                        : activeTab === "products"
                          ? "product_name"
                          : activeTab === "warehouses"
                            ? "name"
                            : activeTab === "units" ||
                                activeTab === "cus-groups" ||
                                activeTab === "groups"
                              ? "group_name"
                              : "name";
                    // Special case for units
                    const actualNameKey =
                      activeTab === "units" ? "unit_name" : key;
                    setForm({ ...form, [actualNameKey]: e.target.value });
                  }}
                />
              </div>

              {(activeTab === "customers" ||
                activeTab === "products" ||
                activeTab === "warehouses" ||
                activeTab === "groups" ||
                activeTab === "cus-groups") && (
                <div className="space-y-1">
                  <Label className="text-xs text-[#888] font-bold">
                    {t("misa.codeLabel")}
                  </Label>
                  <Input
                    value={
                      form.misa_code ||
                      form.sku_code ||
                      form.code ||
                      form.unit_id ||
                      ""
                    }
                    disabled={!!dialog.item}
                    onChange={(e) => {
                      const key =
                        activeTab === "groups" ||
                        activeTab === "cus-groups" ||
                        activeTab === "customers"
                          ? "misa_code"
                          : activeTab === "products"
                            ? "sku_code"
                            : activeTab === "units"
                              ? "unit_id"
                              : "code";
                      setForm({ ...form, [key]: e.target.value });
                    }}
                  />
                </div>
              )}

              {activeTab === "products" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-[#888] font-bold">
                      {t("misa.priceLabel")}
                    </Label>
                    <Input
                      type="number"
                      value={form.unit_price}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          unit_price: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-[#888] font-bold">
                      {t("misa.taxLabel")}
                    </Label>
                    <Input
                      value={form.tax_rate}
                      onChange={(e) =>
                        setForm({ ...form, tax_rate: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}

              {activeTab === "customers" && (
                <div className="space-y-1">
                  <Label className="text-xs text-[#888] font-bold">
                    {t("misa.addressLabel")}
                  </Label>
                  <Input
                    value={form.address || ""}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                  />
                </div>
              )}

              {(activeTab === "customers" || activeTab === "products") && (
                <div className="space-y-1">
                  <Label className="text-xs text-[#888] font-bold">
                    {t("misa.groupLabel")}
                  </Label>
                  <select
                    className="w-full h-10 px-3 rounded-md border text-sm"
                    value={form.group_id || ""}
                    onChange={(e) =>
                      setForm({ ...form, group_id: e.target.value || null })
                    }
                  >
                    <option value="">-- None --</option>
                    {(activeTab === "customers"
                      ? flatCustomerGroups
                      : flatProductGroups
                    ).map((g) => (
                      <option key={g.group_id} value={g.group_id}>
                        {Array(g.level).fill("\u00A0\u00A0").join("")}
                        {g.level > 0 ? "↳ " : ""}
                        {g.group_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <Switch
                  checked={
                    activeTab === "warehouses"
                      ? !!form.is_active
                      : !form.inactive
                  }
                  onCheckedChange={(v) => {
                    if (activeTab === "warehouses")
                      setForm({ ...form, is_active: v });
                    else setForm({ ...form, inactive: !v });
                  }}
                />
                <Label className="text-sm font-medium">
                  {t("misa.activeLabel")}
                </Label>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setDialog({ open: false, item: null })}
              >
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleSave}
                className="bg-[#1A6B3C] hover:bg-[#155730]"
              >
                {t("common.saveChanges")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog
          open={!!deletingId}
          onOpenChange={(o) => {
            if (!o) setDeletingId(null);
          }}
        >
          <AlertDialogContent className="font-['Be_Vietnam_Pro']">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-red-600">
                {t("misa.deleteConfirmTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("misa.deleteConfirmDesc")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeletingId(null)}>
                {t("common.cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700"
              >
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Tabs>
    </ErrorBoundaryWrapper>
  );
}
