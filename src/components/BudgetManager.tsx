import React, { useState, useEffect, useMemo, useRef, Fragment } from "react";
import { useSearchParams } from "react-router-dom";
import { daysUntilExp } from "./ResourceHelpers";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import {
  FileText,
  Plus,
  Download,
  Search,
  Trash2,
  Edit,
  X,
  ChevronRight,
  ChevronDown,
  PieChart,
  BarChart3,
  Printer,
  Layers,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Maximize2,
  ChevronsDown,
  ChevronsUp,
  Upload,
  Lock,
  ExternalLink,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FolderTree,
  List,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface BudgetItem {
  id: string;
  year: number;
  category: string;
  parent_category: string | null;
  name: string;
  planned_amount: number;
  actual_spent: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  note: string;
  priority: number;
  department_id?: number;
  departments?: { name: string; code: string };
}

export interface BudgetTransaction {
  id: string;
  title: string;
  amount: number;
  status: string;
  created_at: string;
  budget_item_id: string;
  type: "PR" | "ASSET" | "RESOURCE" | "MAINTENANCE" | "CONTRACT";
  requester_name?: string;
  quantity?: number;
  unit_price?: number;
}

type TabType = "overview" | "edit" | "reports" | "print" | "compare";

interface Department {
  id: number;
  name: string;
  code: string;
}

interface AppCategory {
  id: string;
  code: string;
  name: string;
  type: string;
  parent_id?: string | null;
}

export function BudgetManager() {
  const { toast } = useToast();
  const { t } = useTranslation();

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [transactions, setTransactions] = useState<BudgetTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear().toString(),
  );
  const [selectedYearEnd, setSelectedYearEnd] = useState(
    new Date().getFullYear().toString(),
  );
  const [isRangeMode, setIsRangeMode] = useState(false);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [selectedCostGroup, setSelectedCostGroup] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"tree" | "flat">("tree");
  const [expandedTreeGroups, setExpandedTreeGroups] = useState<Record<string, boolean>>({});
  const [sortConfig, setSortConfig] = useState<{
    key: "priority" | "parent_category" | "name" | "planned_amount" | "actual_spent";
    direction: "asc" | "desc";
  }>({ key: "priority", direction: "asc" });

  const [showDialog, setShowDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState(t("budget.categories.INVESTMENT"));
  const [parentCategory, setParentCategory] = useState("");
  const [plannedAmount, setPlannedAmount] = useState("0");
  const [actualSpent, setActualSpent] = useState("0");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">(
    "PENDING",
  );
  const [priority, setPriority] = useState("0");
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [availableDepartments, setAvailableDepartments] = useState<
    Department[]
  >([]);

  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [groupSearch, setGroupSearch] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupParentId, setNewGroupParentId] = useState<string | null>(null);
  const [editingGroup, setEditingGroup] = useState<AppCategory | null>(null);
  const [editGroupName, setEditGroupName] = useState("");
  const [editGroupParentId, setEditGroupParentId] = useState<string | null>(null);
  const [viewingLinkedItem, setViewingLinkedItem] = useState<BudgetItem | null>(null);
  const [editingGroupName, setEditingGroupName] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: keyof BudgetItem;
  } | null>(null);
  const [cellValue, setCellValue] = useState("");
  const [isSignoffMode, setIsSignoffMode] = useState(false);
  const [dbGroups, setDbGroups] = useState<AppCategory[]>([]);
  const [printMode, setPrintMode] = useState<"standard" | "budget_only">(
    "standard",
  );
  const [printOrientation, setPrintOrientation] = useState<
    "portrait" | "landscape"
  >("landscape");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(50);

  // Expiry notifications popup state
  const [userResources, setUserResources] = useState<any[]>([]);
  const [warningDays, setWarningDays] = useState(30);
  const [isExpiryDialogOpen, setIsExpiryDialogOpen] = useState(false);
  const [hasShownExpiryDialog, setHasShownExpiryDialog] = useState(false);

  const expiringResources = useMemo(() => {
    const today = new Date();
    return userResources
      .filter((r) => r.expiry_date)
      .map((r) => {
        const expDate = new Date(r.expiry_date);
        const days = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return {
          ...r,
          days,
          isExpired: days < 0,
          isExpiringSoon: days >= 0 && days <= warningDays,
        };
      })
      .filter((r) => r.isExpired || r.isExpiringSoon)
      .sort((a, b) => a.days - b.days);
  }, [userResources, warningDays]);

  useEffect(() => {
    if (expiringResources.length > 0 && !hasShownExpiryDialog) {
      setIsExpiryDialogOpen(true);
      setHasShownExpiryDialog(true);
    }
  }, [expiringResources, hasShownExpiryDialog]);

  // Expand/Collapse and Full-screen state
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [fullScreenPlan, setFullScreenPlan] = useState(false);
  const [fullScreenActual, setFullScreenActual] = useState(false);

  useEffect(() => {
    loadBudgetData();
    loadDepartments();
    loadCategories();
  }, [selectedYear, selectedYearEnd, isRangeMode]);

  const loadCategories = async () => {
    const { data } = await supabase
      .from("app_categories")
      .select("*")
      .in("type", ["BUDGET_GROUP", "BUDGET_CATEGORY"])
      .order("sort_order", { ascending: true });

    if (data) {
      setDbGroups(data.filter((c) => c.type === "BUDGET_GROUP"));
    }
  };

  const loadDepartments = async () => {
    const { data } = await supabase
      .from("departments")
      .select("id, name, code")
      .order("sort_order", { ascending: true });
    if (data) {
      setAvailableDepartments(data);
    }
  };

  const loadBudgetData = async () => {
    try {
      setLoading(true);

      // Load warning days config
      try {
        const { data: configData } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "it_budget.alert_days")
          .maybeSingle();
        if (configData && configData.value) {
          setWarningDays(parseInt(configData.value) || 30);
        }
      } catch (configErr) {
        console.warn("Failed to load warning days config in BudgetManager:", configErr);
      }

      let query = supabase
        .from("budget_items")
        .select("*, departments(name, code)")
        .order("priority", { ascending: true })
        .order("category", { ascending: true });

      if (isRangeMode) {
        const yearStart = Math.min(
          parseInt(selectedYear),
          parseInt(selectedYearEnd),
        );
        const yearEnd = Math.max(
          parseInt(selectedYear),
          parseInt(selectedYearEnd),
        );
        query = query.gte("year", yearStart).lte("year", yearEnd);
      } else {
        query = query.eq("year", parseInt(selectedYear));
      }

      const { data, error } = await query;
      if (error) throw error;
      setItems(data || []);

      // Load all active expiring resources for popup warning (unrestricted by budget item year)
      try {
        const { data: allActiveExpiringResources } = await supabase
          .from("user_resources")
          .select("id, resource_name, expiry_date, status")
          .eq("status", "ACTIVE")
          .not("expiry_date", "is", null);
        setUserResources(allActiveExpiringResources || []);
      } catch (resErr) {
        console.warn("Failed to load expiring resources for warning popup:", resErr);
      }

      if (data && data.length > 0) {
        const itemIds = data.map((i) => i.id);
        const [prRes, assetRes, resRes, maintRes, contractRes] = await Promise.all([
          supabase
            .from("purchase_requests")
            .select(
              "id, title, total_estimated_cost, status, created_at, budget_item_id, profiles(full_name)",
            )
            .in("budget_item_id", itemIds),
          supabase
            .from("assets")
            .select(
              "id, asset_code, asset_name, purchase_price, quantity, created_at, purchase_date, budget_item_id",
            )
            .in("budget_item_id", itemIds),
          supabase
            .from("user_resources")
            .select(
              "id, resource_name, purchase_price, quantity, created_at, allocated_date, budget_item_id, expiry_date",
            )
            .in("budget_item_id", itemIds),
          supabase
            .from("asset_maintenance_logs")
            .select(
              "id, maintenance_type, cost, maintenance_date, budget_item_id, assets(asset_name, asset_code)",
            )
            .in("budget_item_id", itemIds),
          supabase
            .from("contracts")
            .select(
              "id, contract_title, contract_number, contract_value, created_at, start_date, budget_item_id, status",
            )
            .in("budget_item_id", itemIds),
        ]);

        const allTrans: BudgetTransaction[] = [
          ...(prRes.data || []).map((pr) => ({
            id: pr.id,
            title: pr.title,
            amount: pr.total_estimated_cost,
            status: pr.status,
            created_at: pr.created_at,
            budget_item_id: pr.budget_item_id,
            type: "PR" as const,
            requester_name: (pr as any).profiles?.full_name,
          })),
          ...(assetRes.data || []).map((a) => ({
            id: a.id,
            title: `[Hardware] ${a.asset_name}${a.asset_code ? ` (${a.asset_code})` : ""}`,
            amount: (a.purchase_price || 0) * (a.quantity || 1),
            unit_price: a.purchase_price || 0,
            status: "COMPLETED",
            created_at: a.purchase_date || a.created_at,
            budget_item_id: a.budget_item_id,
            type: "ASSET" as const,
            quantity: a.quantity || 1,
          })),
          ...(resRes.data || []).map((r) => ({
            id: r.id,
            title: `[Resource] ${r.resource_name}`,
            amount: (r.purchase_price || 0) * (r.quantity || 1),
            unit_price: r.purchase_price || 0,
            status: "COMPLETED",
            created_at: (r as any).allocated_date || r.created_at,
            budget_item_id: r.budget_item_id,
            type: "RESOURCE" as const,
            quantity: r.quantity || 1,
          })),
          ...(maintRes.data || []).map((m) => {
            const assetInfo = (m as any).assets;
            const assetName = assetInfo?.asset_name || "Thiết bị";
            const assetCode = assetInfo?.asset_code ? ` (${assetInfo.asset_code})` : "";
            return {
              id: m.id,
              title: `[Bảo trì] ${m.maintenance_type}: ${assetName}${assetCode}`,
              amount: m.cost || 0,
              unit_price: m.cost || 0,
              quantity: 1,
              status: "COMPLETED",
              created_at: m.maintenance_date,
              budget_item_id: m.budget_item_id,
              type: "MAINTENANCE" as const,
            };
          }),
          ...(contractRes.data || []).map((c) => ({
            id: c.id,
            title: `[Hợp đồng] ${c.contract_title} (${c.contract_number})`,
            amount: c.contract_value || 0,
            unit_price: c.contract_value || 0,
            quantity: 1,
            status: c.status === "ACTIVE" || c.status === "COMPLETED" ? "COMPLETED" : "PENDING",
            created_at: c.start_date || c.created_at,
            budget_item_id: c.budget_item_id,
            type: "CONTRACT" as const,
          })),
        ].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );

        setTransactions(allTrans);
      } else {
        setTransactions([]);
      }
    } catch (err: any) {
      toast({
        title: t("purchaseRequests.loadError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const linkedItemsCountMap = useMemo(() => {
    const map: Record<
      string,
      { count: number; total: number; types: string[] }
    > = {};
    transactions.forEach((t) => {
      if (!t.budget_item_id) return;
      if (!map[t.budget_item_id]) {
        map[t.budget_item_id] = { count: 0, total: 0, types: [] };
      }
      map[t.budget_item_id].count += 1;
      map[t.budget_item_id].total += t.amount || 0;
      if (t.type && !map[t.budget_item_id].types.includes(t.type)) {
        map[t.budget_item_id].types.push(t.type);
      }
    });
    return map;
  }, [transactions]);

  const isEditingItemLinked = Boolean(
    editingItem && (linkedItemsCountMap[editingItem.id]?.count || 0) > 0,
  );

  const viewingLinkedTransactions = useMemo(() => {
    if (!viewingLinkedItem) return [];
    return transactions.filter((t) => t.budget_item_id === viewingLinkedItem.id);
  }, [viewingLinkedItem, transactions]);

  const openAddDialog = () => {
    setEditingItem(null);
    setName("");
    setCategory(t("budget.categories.INVESTMENT"));
    setParentCategory("none");
    setPlannedAmount("0");
    setActualSpent("0");
    setNote("");
    setPriority("0");
    setStatus("PENDING");
    setDepartmentId(null);
    setShowDialog(true);
  };

  const openEditDialog = (item: BudgetItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setParentCategory(item.parent_category || "none");
    setPlannedAmount((item.planned_amount || 0).toString());
    setActualSpent((item.actual_spent || 0).toString());
    setNote(item.note || "");
    setPriority((item.priority || 0).toString());
    setStatus(item.status);
    setDepartmentId(item.department_id || null);
    setShowDialog(true);
  };

  const startCellEdit = (
    item: BudgetItem,
    field: "planned_amount" | "actual_spent",
  ) => {
    if (field === "actual_spent") {
      const linkedInfo = linkedItemsCountMap[item.id];
      if (linkedInfo && linkedInfo.count > 0) {
        toast({
          title: "Hạng mục có liên kết tự động",
          description: `Hạng mục "${item.name}" đã liên kết với ${linkedInfo.count} bản ghi (${linkedInfo.types.join(", ")}). Thực chi được tính tự động từ hệ thống.`,
        });
        return;
      }
    }
    setEditingCell({ id: item.id, field });
    setCellValue((item[field] || 0).toString());
  };

  const commitCellEdit = (
    item: BudgetItem,
    field: "planned_amount" | "actual_spent",
  ) => {
    const num = Math.max(0, parseInt(cellValue) || 0);
    setEditingCell(null);
    if (num !== (item[field] || 0)) {
      handleSave({ ...item, [field]: num }, item.id);
    }
  };

  const handleSave = async (payloadOverride?: any, itemId?: string) => {
    try {
      setSubmitting(true);
      let cleanPayload: any;

      if (payloadOverride) {
        // Strip out joined relational objects or extra fields (e.g. departments)
        const { departments, ...rest } = payloadOverride;
        cleanPayload = {
          ...rest,
          updated_at: new Date().toISOString(),
        };
      } else {
        cleanPayload = {
          name,
          category,
          parent_category:
            parentCategory === "none" || !parentCategory ? null : parentCategory,
          year: parseInt(selectedYear),
          planned_amount: Math.max(0, parseInt(plannedAmount) || 0),
          actual_spent: isEditingItemLinked
            ? (editingItem?.actual_spent || 0)
            : Math.max(0, parseInt(actualSpent) || 0),
          note,
          status,
          priority: parseInt(priority) || 0,
          department_id: departmentId,
          updated_at: new Date().toISOString(),
        };
      }

      const targetId = itemId || editingItem?.id;
      if (targetId) {
        const { error } = await supabase
          .from("budget_items")
          .update(cleanPayload)
          .eq("id", targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("budget_items")
          .insert([cleanPayload]);
        if (error) throw error;
      }

      setShowDialog(false);
      setEditingCell(null);
      loadBudgetData();
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
      toast({
        title: t("common.success"),
        description: t("budget.groupUpdated"),
      });
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const rootGroups = useMemo(() => {
    return dbGroups
      .filter((g) => !g.parent_id)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [dbGroups]);

  const isDescendantOrSelfOfSelected = (itemCategory: string | null, targetGroupName: string): boolean => {
    if (!itemCategory) return false;
    let currentName: string | null = itemCategory;
    while (currentName) {
      if (currentName === targetGroupName) return true;
      const currentGroup = dbGroups.find((g) => g.name === currentName);
      if (!currentGroup || !currentGroup.parent_id) break;
      const parent = dbGroups.find((g) => g.id === currentGroup.parent_id);
      currentName = parent ? parent.name : null;
    }
    return false;
  };

  const filteredCostGroupItems = useMemo(() => {
    if (!selectedCostGroup || selectedCostGroup === "all") {
      return items;
    }
    return items.filter((item) =>
      isDescendantOrSelfOfSelected(item.parent_category, selectedCostGroup)
    );
  }, [items, selectedCostGroup, dbGroups]);

  const filteredTransactions = useMemo(() => {
    if (!selectedCostGroup || selectedCostGroup === "all") {
      return transactions;
    }
    const allowedItemIds = new Set(filteredCostGroupItems.map((i) => i.id));
    return transactions.filter((t) => allowedItemIds.has(t.budget_item_id));
  }, [transactions, filteredCostGroupItems, selectedCostGroup]);

  const stats = useMemo(() => {
    const totalApproved = filteredCostGroupItems
      .filter((i) => i.status === "APPROVED")
      .reduce((sum, i) => sum + i.planned_amount, 0);
    const totalProject = filteredCostGroupItems
      .filter(
        (i) =>
          i.category === t("budget.categories.INVESTMENT") &&
          i.status !== "APPROVED",
      )
      .reduce((sum, i) => sum + i.planned_amount, 0);
    const totalSpent = filteredCostGroupItems.reduce((sum, i) => sum + i.actual_spent, 0);
    return {
      totalApproved,
      totalProject,
      totalSpent,
      remaining: totalApproved - totalSpent,
      spentPercent: totalApproved > 0 ? (totalSpent / totalApproved) * 100 : 0,
      nearLimitItems: filteredCostGroupItems.filter(
        (i) => i.planned_amount > 0 && i.actual_spent / i.planned_amount >= 0.9,
      ),
      pendingCount: filteredCostGroupItems.filter((i) => i.status === "PENDING").length,
    };
  }, [filteredCostGroupItems]);

  const handleSort = (
    key: "priority" | "parent_category" | "name" | "planned_amount" | "actual_spent",
  ) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const filteredItems = useMemo(() => {
    const dir = sortConfig.direction === "asc" ? 1 : -1;
    return filteredCostGroupItems
      .filter(
        (i) =>
          i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (i.parent_category || "").toLowerCase().includes(searchTerm.toLowerCase()),
      )
      .sort((a, b) => {
        if (sortConfig.key === "parent_category") {
          const cmp = (a.parent_category || "").localeCompare(b.parent_category || "", "vi");
          if (cmp !== 0) return cmp * dir;
        } else if (sortConfig.key === "name") {
          const cmp = a.name.localeCompare(b.name, "vi");
          if (cmp !== 0) return cmp * dir;
        } else if (sortConfig.key === "planned_amount") {
          const diff = (a.planned_amount || 0) - (b.planned_amount || 0);
          if (diff !== 0) return diff * dir;
        } else if (sortConfig.key === "actual_spent") {
          const diff = (a.actual_spent || 0) - (b.actual_spent || 0);
          if (diff !== 0) return diff * dir;
        }
        return ((a.priority || 0) - (b.priority || 0)) * dir;
      });
  }, [filteredCostGroupItems, searchTerm, sortConfig]);

  interface BudgetTreeNode {
    id: string;
    name: string;
    depth: number;
    items: BudgetItem[];
    children: BudgetTreeNode[];
    totalPlanned: number;
    totalActual: number;
    totalItemCount: number;
  }

  const groupedTreeNodes = useMemo(() => {
    const itemsByGroupId = new Map<string, BudgetItem[]>();
    const unassignedItems: BudgetItem[] = [];

    filteredItems.forEach((item) => {
      const matchedGroup = dbGroups.find((g) => g.name === item.parent_category);
      if (matchedGroup) {
        const list = itemsByGroupId.get(matchedGroup.id) || [];
        list.push(item);
        itemsByGroupId.set(matchedGroup.id, list);
      } else {
        unassignedItems.push(item);
      }
    });

    const buildTreeNode = (group: AppCategory, depth: number): BudgetTreeNode | null => {
      const directItems = itemsByGroupId.get(group.id) || [];
      const childGroups = dbGroups.filter((g) => g.parent_id === group.id);
      const children = childGroups
        .map((cg) => buildTreeNode(cg, depth + 1))
        .filter((n): n is BudgetTreeNode => n !== null);

      const directPlanned = directItems.reduce((s, i) => s + (i.planned_amount || 0), 0);
      const directActual = directItems.reduce((s, i) => s + (i.actual_spent || 0), 0);

      const totalPlanned =
        directPlanned + children.reduce((s, c) => s + c.totalPlanned, 0);
      const totalActual =
        directActual + children.reduce((s, c) => s + c.totalActual, 0);
      const totalItemCount =
        directItems.length + children.reduce((s, c) => s + c.totalItemCount, 0);

      if (totalItemCount === 0) return null;

      return {
        id: group.id,
        name: group.name,
        depth,
        items: directItems,
        children,
        totalPlanned,
        totalActual,
        totalItemCount,
      };
    };

    const sortNodes = (nodes: BudgetTreeNode[]): BudgetTreeNode[] => {
      const dir = sortConfig.direction === "asc" ? 1 : -1;
      const sorted = [...nodes].sort((a, b) => {
        if (sortConfig.key === "planned_amount") {
          return (a.totalPlanned - b.totalPlanned) * dir;
        }
        if (sortConfig.key === "actual_spent") {
          return (a.totalActual - b.totalActual) * dir;
        }
        return a.name.localeCompare(b.name, "vi") * (sortConfig.key === "parent_category" ? dir : 1);
      });
      return sorted.map((n) => ({
        ...n,
        children: sortNodes(n.children),
      }));
    };

    const rootGroups =
      selectedCostGroup && selectedCostGroup !== "all"
        ? dbGroups.filter(
            (g) => g.name === selectedCostGroup || g.id === selectedCostGroup,
          )
        : dbGroups.filter((g) => !g.parent_id);

    const nodes = rootGroups
      .map((rg) => buildTreeNode(rg, 0))
      .filter((n): n is BudgetTreeNode => n !== null);

    const sortedNodes = sortNodes(nodes);

    if (unassignedItems.length > 0) {
      sortedNodes.push({
        id: "__unassigned__",
        name: "Chưa phân nhóm cha",
        depth: 0,
        items: unassignedItems,
        children: [],
        totalPlanned: unassignedItems.reduce((s, i) => s + (i.planned_amount || 0), 0),
        totalActual: unassignedItems.reduce((s, i) => s + (i.actual_spent || 0), 0),
        totalItemCount: unassignedItems.length,
      });
    }

    return sortedNodes;
  }, [filteredItems, dbGroups, selectedCostGroup, sortConfig]);

  const allTreeGroupIds = useMemo(() => {
    const ids: string[] = [];
    const collect = (nodes: BudgetTreeNode[]) => {
      nodes.forEach((n) => {
        ids.push(n.id);
        collect(n.children);
      });
    };
    collect(groupedTreeNodes);
    return ids;
  }, [groupedTreeNodes]);

  const isTreeGroupExpanded = (groupId: string) =>
    expandedTreeGroups[groupId] ?? true;

  const toggleTreeGroup = (groupId: string) => {
    setExpandedTreeGroups((prev) => ({
      ...prev,
      [groupId]: !(prev[groupId] ?? true),
    }));
  };

  const expandAllTreeGroups = () => {
    const next: Record<string, boolean> = {};
    allTreeGroupIds.forEach((id) => {
      next[id] = true;
    });
    setExpandedTreeGroups(next);
  };

  const collapseAllTreeGroups = () => {
    const next: Record<string, boolean> = {};
    allTreeGroupIds.forEach((id) => {
      next[id] = false;
    });
    setExpandedTreeGroups(next);
  };

  const totalPlannedSum = useMemo(() => {
    return filteredItems.reduce((sum, i) => sum + (i.planned_amount || 0), 0);
  }, [filteredItems]);

  const totalActualSum = useMemo(() => {
    return filteredItems.reduce((sum, i) => sum + (i.actual_spent || 0), 0);
  }, [filteredItems]);

  const groupTree = useMemo(() => {
    const roots = dbGroups.filter((g) => !g.parent_id);
    const buildNode = (node: AppCategory, depth: number): any[] => {
      const children = dbGroups.filter((g) => g.parent_id === node.id);
      return [
        { ...node, depth },
        ...children.flatMap((c) => buildNode(c, depth + 1)),
      ];
    };
    return roots.flatMap((r) => buildNode(r, 0));
  }, [dbGroups]);

  const comparisonData = useMemo(() => {
    const nodeMap = new Map<string, any>();
    dbGroups.forEach((g) => {
      nodeMap.set(g.id, {
        id: g.id,
        name: g.name,
        parent_id: g.parent_id,
        planned: 0,
        actual: 0,
        children: [],
        items: [],
        details: [],
      });
    });

    filteredCostGroupItems.forEach((item) => {
      const group = dbGroups.find((g) => g.name === item.parent_category);
      if (group) {
        const node = nodeMap.get(group.id);
        if (node) {
          node.planned += item.planned_amount;
          node.actual += item.actual_spent;
          node.items.push(item);
          node.details.push(
            ...transactions.filter((t) => t.budget_item_id === item.id),
          );
        }
      }
    });

    [...groupTree]
      .sort((a, b) => b.depth - a.depth)
      .forEach((info) => {
        const current = nodeMap.get(info.id);
        if (current && current.parent_id) {
          const parent = nodeMap.get(current.parent_id);
          if (parent) {
            parent.planned += current.planned;
            parent.actual += current.actual;
          }
        }
      });

    const roots: any[] = [];
    dbGroups.forEach((g) => {
      const node = nodeMap.get(g.id);
      if (node) {
        const isRoot = (!selectedCostGroup || selectedCostGroup === "all")
          ? !g.parent_id
          : g.name === selectedCostGroup;

        if (isRoot) {
          roots.push(node);
        } else {
          const parent = nodeMap.get(g.parent_id);
          if (parent && !parent.children.includes(node))
            parent.children.push(node);
        }
      }
    });
    return roots.sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredCostGroupItems, transactions, dbGroups, groupTree, selectedCostGroup]);

  const toggleNodeExpansion = (nodeId: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const expandAll = () => {
    const allIds = new Set<string>();
    const gatherIds = (nodes: any[]) => {
      nodes.forEach((n) => {
        allIds.add(n.id);
        if (n.children) gatherIds(n.children);
      });
    };
    gatherIds(comparisonData);
    setExpandedNodes(allIds);
  };

  const collapseAll = () => setExpandedNodes(new Set());

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("budget.confirmDelete"))) return;
    try {
      setLoading(true);
      const { error } = await supabase
        .from("budget_items")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast({
        title: t("budget.deleted"),
        description: t("budget.itemRemoved"),
      });
      loadBudgetData();
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
    } catch (err: any) {
      toast({
        title: t("budget.deleteError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRenameGroup = async (
    oldName: string,
    newName: string,
    parentId?: string | null,
  ) => {
    if (!newName.trim()) {
      setEditingGroupName(null);
      return;
    }
    try {
      setSubmitting(true);
      const existingGroup = dbGroups.find((g) => g.name === oldName);
      if (existingGroup) {
        const { error } = await supabase
          .from("app_categories")
          .update({
            name: newName,
            code: newName.toUpperCase().replace(/\s+/g, "_"),
            parent_id:
              parentId === undefined ? existingGroup.parent_id : parentId,
          })
          .eq("id", existingGroup.id);
        if (error) throw error;
      }
      if (oldName !== newName) {
        const { error: updateItemsErr } = await supabase
          .from("budget_items")
          .update({ parent_category: newName })
          .eq("parent_category", oldName);
        if (updateItemsErr) throw updateItemsErr;
      }
      toast({
        title: t("common.success"),
        description: t("budget.groupUpdated"),
      });
      setEditingGroupName(null);
      loadBudgetData();
      loadCategories();
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
    } catch (err: any) {
      toast({
        title: t("budget.updateError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getDescendantIds = (groupId: string): Set<string> => {
    const descendants = new Set<string>();
    const addChildren = (id: string) => {
      dbGroups
        .filter((g) => g.parent_id === id)
        .forEach((child) => {
          descendants.add(child.id);
          addChildren(child.id);
        });
    };
    addChildren(groupId);
    return descendants;
  };

  const startEditGroup = (cat: AppCategory) => {
    setEditingGroup(cat);
    setEditGroupName(cat.name);
    setEditGroupParentId(cat.parent_id || null);
  };

  const handleSaveGroupModal = async () => {
    if (!editingGroup || !editGroupName.trim()) return;
    try {
      setSubmitting(true);
      const oldName = editingGroup.name;
      const newName = editGroupName.trim();
      const parentId = editGroupParentId;

      if (parentId === editingGroup.id) {
        toast({
          title: "Lỗi cấu trúc nhóm",
          description: "Không thể chọn nhóm cha là chính nó.",
          variant: "destructive",
        });
        return;
      }
      const descendantIds = getDescendantIds(editingGroup.id);
      if (parentId && descendantIds.has(parentId)) {
        toast({
          title: "Lỗi cấu trúc nhóm",
          description: "Không thể chọn nhóm con/cháu làm nhóm cha (nguy cơ lặp vòng tròn).",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from("app_categories")
        .update({
          name: newName,
          code: newName.toUpperCase().replace(/\s+/g, "_"),
          parent_id: parentId,
        })
        .eq("id", editingGroup.id);
      if (error) throw error;

      if (oldName !== newName) {
        const { error: updateItemsErr } = await supabase
          .from("budget_items")
          .update({ parent_category: newName })
          .eq("parent_category", oldName);
        if (updateItemsErr) throw updateItemsErr;
      }

      toast({
        title: t("common.success"),
        description: `Đã cập nhật cấu trúc nhóm "${newName}".`,
      });
      setEditingGroup(null);
      loadBudgetData();
      loadCategories();
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
    } catch (err: any) {
      toast({
        title: t("budget.updateError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      setSubmitting(true);
      const code = newGroupName.toUpperCase().replace(/\s+/g, "_");
      const { error } = await supabase.from("app_categories").insert([
        {
          name: newGroupName,
          code,
          type: "BUDGET_GROUP",
          parent_id: newGroupParentId,
          sort_order: dbGroups.length * 10 + 10,
        },
      ]);
      if (error) throw error;
      toast({
        title: t("common.success"),
        description: t("budget.groupAdded", { name: newGroupName }),
      });
      setNewGroupName("");
      setNewGroupParentId(null);
      loadCategories();
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
    } catch (err: any) {
      toast({
        title: t("budget.addGroupError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async (groupName: string) => {
    const group = dbGroups.find((g) => g.name === groupName);
    if (!group) return;

    try {
      setLoading(true);
      const [
        { data: budgetItems, error: bErr },
        { data: assets, error: aErr },
        { data: resources, error: rErr },
      ] = await Promise.all([
        supabase
          .from("budget_items")
          .select("id")
          .or(`parent_category.eq."${groupName}",category.eq."${groupName}"`),
        supabase.from("assets").select("id").eq("category", groupName),
        supabase.from("user_resources").select("id").eq("category", groupName),
      ]);

      if (bErr || aErr || rErr) throw bErr || aErr || rErr;

      const hasChildren = dbGroups.some((g) => g.parent_id === group.id);
      const isUsed =
        (budgetItems?.length || 0) > 0 ||
        (assets?.length || 0) > 0 ||
        (resources?.length || 0) > 0;

      if (isUsed || hasChildren) {
        if (
          !window.confirm(
            `Hạng mục "${groupName}" đang chứa dữ liệu${hasChildren ? " và các nhóm con" : ""}. \n\nTiếp tục xóa sẽ chuyển tất cả dữ liệu liên quan về "CHƯA PHÂN LOẠI". Bạn có chắc chắn?`,
          )
        ) {
          setLoading(false);
          return;
        }

        const updates = [];
        if (budgetItems?.length) {
          updates.push(
            supabase
              .from("budget_items")
              .update({ parent_category: null })
              .eq("parent_category", groupName),
          );
          updates.push(
            supabase
              .from("budget_items")
              .update({ category: "CHƯA PHÂN LOẠI" })
              .eq("category", groupName),
          );
        }
        if (assets?.length)
          updates.push(
            supabase
              .from("assets")
              .update({ category: "CHƯA PHÂN LOẠI" })
              .eq("category", groupName),
          );
        if (resources?.length)
          updates.push(
            supabase
              .from("user_resources")
              .update({ category: "CHƯA PHÂN LOẠI" })
              .eq("category", groupName),
          );
        if (hasChildren)
          updates.push(
            supabase
              .from("app_categories")
              .update({ parent_id: null })
              .eq("parent_id", group.id),
          );

        const results = await Promise.all(updates);
        const firstErr = results.find((r) => r.error)?.error;
        if (firstErr) throw firstErr;
      } else {
        if (!window.confirm(`Xác nhận xóa hạng mục "${groupName}"?`)) {
          setLoading(false);
          return;
        }
      }

      const { error: delErr } = await supabase
        .from("app_categories")
        .delete()
        .eq("id", group.id);
      if (delErr) throw delErr;

      toast({
        title: t("budget.deleted"),
        description: t("budget.groupDeleted", { name: groupName }),
      });
      await Promise.all([loadBudgetData(), loadCategories()]);
      window.dispatchEvent(new CustomEvent("budget-categories-updated"));
      setGroupSearch("");
    } catch (err: any) {
      toast({
        title: t("budget.deleteGroupError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        setLoading(true);
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        const importedItems: any[] = [];
        for (let i = 1; i < data.length; i++) {
          if (!data[i][1]) continue;
          importedItems.push({
            name: data[i][1],
            category: data[i][2] || t("budget.categories.FIXED"),
            year: parseInt(selectedYear),
            planned_amount:
              parseFloat(String(data[i][5]).replace(/[^0-9]/g, "")) || 0,
            status: "APPROVED",
            note: data[i][6] || "",
          });
        }
        const { error } = await supabase
          .from("budget_items")
          .insert(importedItems);
        if (error) throw error;
        toast({
          title: t("budget.importSuccess"),
          description: t("budget.importedCount", {
            count: importedItems.length,
          }),
        });
        loadBudgetData();
      } catch (err: any) {
        toast({
          title: t("budget.excelError"),
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const handleExportExcel = () => {
    try {
      const rows: any[] = [];

      const processNode = (node: any, depth: number = 0) => {
        const indent = "  ".repeat(depth);
        const icon = depth === 0 ? "📁 " : "  └─ ";

        // 1. Add Category/Group row
        rows.push({
          [t("budget.columns.itemDetail")]:
            `${indent}${icon}${node.name.toUpperCase()}`,
          [t("common.date")]: "-",
          [t("budget.columns.plannedAmount")]: node.planned,
          [t("budget.columns.actualSpent")]: node.actual,
          [t("budget.columns.remaining")]: node.planned - node.actual,
          [t("budget.columns.ratio")]:
            node.planned > 0
              ? ((node.actual / node.planned) * 100).toFixed(1)
              : "0",
          [t("common.notes")]: "",
        });

        // 2. Add Budget Items (📄)
        if (node.items && node.items.length > 0) {
          node.items.forEach((item: any) => {
            const itemIndent = "  ".repeat(depth + 1);
            rows.push({
              [t("budget.columns.itemDetail")]: `${itemIndent}📄 ${item.name}`,
              [t("common.date")]: "-",
              [t("budget.columns.plannedAmount")]: item.planned_amount,
              [t("budget.columns.actualSpent")]: item.actual_spent || 0,
              [t("budget.columns.remaining")]:
                item.planned_amount - (item.actual_spent || 0),
              [t("budget.columns.ratio")]:
                item.planned_amount > 0
                  ? (
                      ((item.actual_spent || 0) / item.planned_amount) *
                      100
                    ).toFixed(1)
                  : "0",
              [t("common.notes")]: item.note || "",
            });

            // 3. Add Transaction Details for this item (💸)
            const itemTransactions = transactions.filter(
              (t) => t.budget_item_id === item.id,
            );
            if (itemTransactions.length > 0) {
              itemTransactions.forEach((t: any) => {
                const transIndent = "  ".repeat(depth + 2);
                rows.push({
                  [t("budget.columns.itemDetail")]:
                    `${transIndent}💸 [Chi tiết] ${t.title}`,
                  [t("common.date")]: new Date(t.created_at).toLocaleDateString(
                    "vi-VN",
                  ),
                  [t("budget.columns.plannedAmount")]: 0,
                  [t("budget.columns.actualSpent")]: t.amount,
                  [t("budget.columns.remaining")]: -t.amount,
                  [t("budget.columns.ratio")]: "-",
                  [t("common.notes")]: t.note || "",
                });
              });
            }
          });
        }

        // 4. Recursive process for Children
        if (node.children && node.children.length > 0) {
          node.children.forEach((child: any) => processNode(child, depth + 1));
        }
      };

      // Start processing from root nodes
      comparisonData.forEach((root) => processNode(root, 0));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "BaoCaoChiTiet");

      // Auto-fit columns
      const colWidths = [
        { wch: 60 }, // Hạng mục / Chi tiết
        { wch: 15 }, // Ngày
        { wch: 20 }, // Dự toán
        { wch: 20 }, // Thực chi
        { wch: 20 }, // Còn lại
        { wch: 10 }, // Tỷ lệ
        { wch: 40 }, // Ghi chú
      ];
      ws["!cols"] = colWidths;

      XLSX.writeFile(wb, `Bao-cao-Chi-tiet-Ngan-sach-${selectedYear}.xlsx`);
      toast({
        title: "Xuất Excel thành công",
        description: `Đã tải về báo cáo chi tiết năm ${selectedYear}`,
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

  const handlePrintSignoff = () => {
    setPrintMode("budget_only");
    setTimeout(() => {
      window.print();
      setPrintMode("standard");
    }, 100);
  };

  // Auto-default orientation when switching tabs
  useEffect(() => {
    if (activeTab === "print") setPrintOrientation("portrait");
    else if (activeTab === "compare") setPrintOrientation("landscape");
  }, [activeTab]);

  const RenderGroupTree = ({
    nodes,
    depth = 0,
    isPrint = false,
    mode = "analysis",
  }: {
    nodes: any[];
    depth?: number;
    isPrint?: boolean;
    mode?: "analysis" | "budget" | "actual" | "print";
  }) => {
    if (!nodes || nodes.length === 0) return null;
    return (
      <div className={cn("space-y-1", !isPrint && depth === 0 && "space-y-6")}>
        {nodes.map((node) => {
          const isGroup = depth === 0;
          const isExpanded = isPrint || expandedNodes.has(node.id);

          return (
            <div
              key={node.id}
              className={cn(
                "transition-all",
                isGroup &&
                  !isPrint &&
                  "border border-zinc-100 bg-white shadow-sm p-4 rounded-2xl",
                !isGroup && !isPrint && "ml-4",
                isPrint && "border-b border-zinc-100 last:border-0",
              )}
            >
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  {!isPrint && (
                    <div
                      className={cn(
                        "flex items-center justify-center rounded-xl shadow-sm cursor-pointer transition-transform active:scale-95",
                        isGroup
                          ? "w-10 h-10 bg-[#1A6B3C] text-white"
                          : "w-7 h-7 bg-zinc-50 text-zinc-400",
                      )}
                      onClick={() => toggleNodeExpansion(node.id)}
                    >
                      {isGroup ? (
                        isExpanded ? (
                          <ChevronDown className="w-5 h-5" />
                        ) : (
                          <Layers className="w-5 h-5" />
                        )
                      ) : isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </div>
                  )}
                  {isPrint && isGroup && (
                    <div className="w-1 h-4 bg-[#1A6B3C] rounded-full" />
                  )}
                  <div
                    className={cn(!isPrint && "cursor-pointer")}
                    onClick={() => !isPrint && toggleNodeExpansion(node.id)}
                  >
                    <h4
                      className={cn(
                        "font-black uppercase tracking-tighter",
                        isGroup
                          ? isPrint
                            ? "text-[11px] text-zinc-800"
                            : "text-sm text-zinc-800"
                          : "text-[10px] text-zinc-500",
                      )}
                    >
                      {node.name}
                    </h4>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {(mode === "budget" ||
                    mode === "analysis" ||
                    mode === "print") && (
                    <div className="text-right min-w-[80px]">
                      {isGroup && !isPrint && (
                        <div className="text-[8px] text-zinc-400 font-black uppercase mb-1">
                          Dự toán
                        </div>
                      )}
                      <div
                        className={cn(
                          "font-mono font-black text-xs",
                          isPrint ? "text-[#1A6B3C]" : "text-[#1A6B3C]",
                        )}
                      >
                        {formatCurrency(node.planned)}
                      </div>
                    </div>
                  )}
                  {(mode === "actual" ||
                    mode === "analysis" ||
                    mode === "print") && (
                    <div
                      className={cn(
                        "text-right min-w-[80px]",
                        !isPrint && "border-l-2 border-zinc-100 pl-4",
                      )}
                    >
                      {isGroup && !isPrint && (
                        <div className="text-[8px] text-zinc-400 font-black uppercase mb-1">
                          Thực tế
                        </div>
                      )}
                      <div
                        className={cn(
                          "font-mono font-black text-xs",
                          isPrint ? "text-zinc-800" : "text-zinc-800",
                        )}
                      >
                        {mode === "actual"
                          ? `-${formatCurrency(node.actual)}`
                          : formatCurrency(node.actual)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className={cn(isPrint && "pb-2")}>
                  {mode === "budget" && node.items && node.items.length > 0 && (
                    <div
                      className={cn(
                        "animate-in slide-in-from-left-2 duration-200",
                        isPrint
                          ? "ml-4 space-y-1"
                          : "mt-2 ml-12 space-y-1.5 border-l-2 border-[#1A6B3C]/10 pl-4 py-1",
                      )}
                    >
                      {node.items.map((item: any) => (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between",
                            !isPrint
                              ? "p-2.5 bg-[#FAFBF9]/50 rounded-xl hover:bg-[#1A6B3C]/5"
                              : "text-[10px] py-0.5",
                          )}
                        >
                          <span
                            className={cn(
                              isPrint
                                ? "text-zinc-500"
                                : "text-[11px] font-bold text-zinc-600",
                            )}
                          >
                            {item.name}
                          </span>
                          <span className="font-mono text-[10px] font-black text-[#1A6B3C]">
                            {formatCurrency(item.planned_amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {mode === "actual" &&
                    node.details &&
                    node.details.length > 0 && (
                      <div
                        className={cn(
                          "animate-in slide-in-from-left-2 duration-200",
                          isPrint
                            ? "ml-4 space-y-1"
                            : "mt-2 ml-12 space-y-1.5 border-l-2 border-dashed border-zinc-200 pl-4 py-1",
                        )}
                      >
                        {node.details.map((d: any) => (
                          <div
                            key={d.id}
                            className={cn(
                              "flex items-center justify-between",
                              !isPrint
                                ? "p-2.5 bg-white border border-zinc-100 rounded-xl"
                                : "text-[10px] py-0.5",
                            )}
                          >
                            <div className="flex flex-col">
                              <span
                                className={cn(
                                  isPrint
                                    ? "text-zinc-600"
                                    : "text-[10px] font-bold text-zinc-700",
                                )}
                              >
                                {d.title}
                              </span>
                              {isPrint && d.created_at && (
                                <span className="text-[8px] text-zinc-400">
                                  {new Date(d.created_at).toLocaleDateString(
                                    "vi-VN",
                                  )}
                                </span>
                              )}
                              {!isPrint && (
                                <span className="text-[8px] text-zinc-300">
                                  {new Date(d.created_at).toLocaleDateString(
                                    "vi-VN",
                                  )}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] font-black text-zinc-900">
                              -{formatCurrency(d.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  {node.children && node.children.length > 0 && (
                    <div
                      className={cn(
                        !isPrint && "mt-2 animate-in fade-in duration-300",
                      )}
                    >
                      <RenderGroupTree
                        nodes={node.children}
                        depth={depth + 1}
                        isPrint={isPrint}
                        mode={mode}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const RenderPrintReport = ({ isPreview = false }) => {
    if (!comparisonData || comparisonData.length === 0) return null;
    const printDate = new Date().toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const usageRate =
      stats.totalApproved > 0
        ? (stats.totalSpent / stats.totalApproved) * 100
        : 0;

    return (
      <div
        className={cn(
          "bg-white flex flex-col min-h-full",
          !isPreview && "print-paper p-0 w-full block h-auto overflow-visible",
        )}
      >
        {/* ZONE A — DOC HEADER */}
        <div className="rpt-zone-a flex justify-between items-start border-b-[3px] border-[#c8102e] pb-4 mb-6">
          <div className="zone-a-left">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">
              Báo cáo So sánh Ngân sách IT
            </h1>
            <p className="text-[11px] text-zinc-500 mt-1 font-medium">
              {printMode === "budget_only"
                ? "Kế hoạch Ngân sách Chi tiết"
                : "Phân tích Dự toán vs Thực chi"}{" "}
              ·{" "}
              {isRangeMode
                ? `Giai đoạn ${selectedYear} - ${selectedYearEnd}`
                : `Năm đơn ${selectedYear}`}{" "}
              · KTT · Tlexvn
            </p>
          </div>
          <div className="zone-a-right text-right">
            <div className="text-[10px] text-zinc-500 leading-relaxed font-bold">
              Ngày in: <span className="text-zinc-900">{printDate}</span>
              <br />
              Người xuất: <span className="text-zinc-900">Admin</span>
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#eaf3de] text-[#27500a] text-[9px] font-black uppercase tracking-wider">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1A6B3C] animate-pulse" />{" "}
              Realtime · Đã kết nối
            </div>
          </div>
        </div>

        {/* ZONE B — SUMMARY BAR */}
        <div
          className={cn(
            "rpt-zone-b grid gap-3 mb-6 p-4 bg-zinc-50 border border-zinc-200 rounded-lg",
            printMode === "budget_only" ? "grid-cols-1" : "grid-cols-3",
          )}
        >
          <div className="rpt-s-card bg-white p-3 rounded border border-zinc-200 shadow-sm">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
              Tổng dự toán {selectedYear}
            </div>
            <div className="text-lg font-black text-[#1A6B3C]">
              {formatCurrency(stats.totalApproved)}
            </div>
          </div>
          {printMode !== "budget_only" && (
            <>
              <div className="rpt-s-card bg-white p-3 rounded border border-zinc-200 shadow-sm">
                <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                  Thực chi đến nay
                </div>
                <div className="text-lg font-black text-zinc-800">
                  {formatCurrency(stats.totalSpent)}
                </div>
              </div>
              <div className="rpt-s-card bg-white p-3 rounded border border-zinc-200 shadow-sm">
                <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                  Còn lại / Tỷ lệ sử dụng
                </div>
                <div className="text-lg font-black text-[#1A6B3C]">
                  {formatCurrency(stats.remaining)}{" "}
                  <span className="text-[11px] text-zinc-400 font-bold ml-1">
                    ({usageRate.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* ZONE C — 2-COLUMN COMPARE */}
        <div
          className={cn(
            "rpt-zone-c",
            printMode === "budget_only"
              ? "block"
              : isPreview
                ? "grid grid-cols-2 gap-0 border border-zinc-200 bg-zinc-200 flex-1"
                : "flex flex-row",
          )}
        >
          {/* LEFT COLUMN: BUDGET */}
          <div
            className={cn(
              "bg-white flex flex-col border-r border-zinc-200 rpt-zone-c-col",
              printMode === "budget_only"
                ? "w-full"
                : isPreview
                  ? "flex-1"
                  : "w-1/2",
            )}
          >
            <div className="bg-[#0d3d2e] text-white p-2.5 flex justify-between items-center">
              <span className="text-[10px] font-black tracking-widest uppercase">
                Cấu trúc Dự toán
              </span>
              <span className="bg-[#1A6B3C] px-2.5 py-0.5 rounded-full text-[10px] font-black">
                {formatCurrency(stats.totalApproved)}
              </span>
            </div>
            <div
              className={cn(
                "p-4",
                isPreview ? "flex-1 overflow-auto" : "h-auto",
              )}
            >
              <RenderGroupTree
                nodes={comparisonData}
                mode="budget"
                isPrint={true}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: ACTUAL (Hide in budget_only) */}
          {printMode !== "budget_only" && (
            <div
              className={cn(
                "bg-white flex flex-col rpt-zone-c-col",
                isPreview ? "flex-1" : "w-1/2",
              )}
            >
              <div className="bg-[#1e1e1e] text-white p-2.5 flex justify-between items-center">
                <span className="text-[10px] font-black tracking-widest uppercase">
                  Giao dịch thực tế
                </span>
                <span className="bg-[#c8102e] px-2.5 py-0.5 rounded-full text-[10px] font-black">
                  {formatCurrency(stats.totalSpent)}
                </span>
              </div>
              <div
                className={cn(
                  "p-4",
                  isPreview ? "flex-1 overflow-auto" : "h-auto",
                )}
              >
                <RenderGroupTree
                  nodes={comparisonData}
                  mode="actual"
                  isPrint={true}
                />
              </div>
            </div>
          )}
        </div>

        {/* ZONE D — REMOVED AS REDUNDANT (INFO IS IN ZONE B) */}

        {/* SIGNATURES SECTION */}
        <div className="grid grid-cols-3 pt-12 pb-8 text-center bg-white border-t border-zinc-100">
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">
              Người lập biểu
            </div>
            <div className="border-b-2 border-zinc-100 mx-10" />
          </div>
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">
              Kế toán trưởng
            </div>
            <div className="border-b-2 border-zinc-100 mx-10" />
          </div>
          <div className="space-y-12">
            <div className="text-[10px] uppercase font-black text-zinc-900 tracking-widest">
              Ban giám đốc
            </div>
            <div className="border-b-[3px] border-zinc-900 mx-10" />
          </div>
        </div>

        {/* ZONE E — PAGE FOOTER */}
        <div className="rpt-zone-e flex justify-between items-center px-4 py-2 bg-zinc-100 text-[9px] text-zinc-400 font-bold uppercase tracking-wider">
          <span>Hệ thống Quản lý Ngân sách IT · KTT · Tlexvn</span>
          <span>Dữ liệu Realtime · Trang 1/1</span>
        </div>
      </div>
    );
  };

  const ITEMS_PER_PAGE =
    pageSize === 0 ? Math.max(1, filteredItems.length) : pageSize;

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCostGroup, searchTerm, pageSize, selectedYear, selectedYearEnd, isRangeMode]);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const PaginationControls = () => {
    if (filteredItems.length === 0) return null;
    const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#FAFBF9] border-t">
        <div className="flex items-center gap-3 text-xs text-[#888]">
          <span>
            Hiển thị{" "}
            {Math.min(
              filteredItems.length,
              (currentPage - 1) * ITEMS_PER_PAGE + 1,
            )}
            -{Math.min(filteredItems.length, currentPage * ITEMS_PER_PAGE)} /{" "}
            {filteredItems.length} hạng mục
          </span>
          <div className="flex items-center gap-1.5">
            <span>Số dòng:</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => setPageSize(Number(val))}
            >
              <SelectTrigger className="h-7 w-[92px] text-[11px] bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="50">50 / trang</SelectItem>
                <SelectItem value="100">100 / trang</SelectItem>
                <SelectItem value="0">Tất cả</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {totalPages > 1 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              Trước
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, i) => (
                <Button
                  key={i}
                  variant={currentPage === i + 1 ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "h-7 w-7 p-0 text-[10px]",
                    currentPage === i + 1 ? "bg-[#1A6B3C]" : "",
                  )}
                  onClick={() => setCurrentPage(i + 1)}
                >
                  {i + 1}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              Sau
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A]">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media screen {
          .print-paper { display: none; }
        }

        /* Dynamic Theme color overrides for hardcoded green #1A6B3C */
        .bg-\\[\\#1A6B3C\\], 
        .bg-\\[var\\(--primary\\)\\] {
          background-color: hsl(var(--primary)) !important;
        }
        .text-\\[\\#1A6B3C\\] {
          color: hsl(var(--primary)) !important;
        }
        .border-\\[\\#1A6B3C\\] {
          border-color: hsl(var(--primary)) !important;
        }
        .border-\\[\\#1A6B3C\\]\\/30 {
          border-color: hsla(var(--primary), 0.3) !important;
        }
        .border-\\[\\#1A6B3C\\]\\/10 {
          border-color: hsla(var(--primary), 0.1) !important;
        }
        .bg-\\[\\#1A6B3C\\]\\/10 {
          background-color: hsla(var(--primary), 0.1) !important;
        }
        .bg-\\[\\#1A6B3C\\]\\/5 {
          background-color: hsla(var(--primary), 0.05) !important;
        }
        .shadow-\\[\\#1A6B3C\\]\\/20 {
          --tw-shadow-color: hsla(var(--primary), 0.2) !important;
          box-shadow: 0 4px 6px -1px var(--tw-shadow-color), 0 2px 4px -2px var(--tw-shadow-color) !important;
        }
        .hover\\:bg-\\[\\#155730\\]:hover {
          background-color: hsl(var(--primary)) !important;
          opacity: 0.9 !important;
        }
        .border-l-\\[\\#1A6B3C\\] {
          border-left-color: hsl(var(--primary)) !important;
        }
        .border-l-4.border-l-\\[\\#1A6B3C\\] {
          border-left-color: hsl(var(--primary)) !important;
        }
        .border-t-\\[\\#1A6B3C\\] {
          border-top-color: hsl(var(--primary)) !important;
        }
        .border-l-2.border-\\[\\#1A6B3C\\]\\/10 {
          border-left-color: hsla(var(--primary), 0.1) !important;
        }
        .hover\\:bg-\\[\\#1A6B3C\\]\\/5:hover {
          background-color: hsla(var(--primary), 0.05) !important;
        }
        /* Override specifically for the tab state text */
        [data-state=active].font-heading {
          color: hsl(var(--primary)) !important;
        }

        @media print {
          @page { 
            size: A4 ${printOrientation}; 
            margin: 10mm 15mm; 
          }
          
          /* Force colors */
          * { 
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important; 
            color-adjust: exact !important;
          }

          /* General Hiding Strategy */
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

          /* Comparison Table fix for breaks */
          .rpt-zone-c {
            display: table !important;
            width: 100% !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
            background: transparent !important;
          }
          .rpt-zone-c-col {
            display: table-cell !important;
            width: 50% !important;
            vertical-align: top !important;
            border: 1px solid #e4e4e7 !important;
          }

          /* Budget Sign-off (1-column) adjustment */
          body[data-print-mode="budget_only"] .rpt-zone-c-col {
            width: 100% !important;
            display: block !important;
          }
          
          .rpt-zone-a, .rpt-zone-b, .rpt-zone-d, .rpt-zone-e, .rpt-s-card, .group-header-print {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          
          .text-zinc-500, .text-zinc-400 { color: #666 !important; }
          .text-zinc-900 { color: #000 !important; }
        }
      `,
        }}
      />

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportExcel}
        accept=".xlsx,.xls"
        className="hidden"
      />

      <Tabs
        value={activeTab}
        onValueChange={(v: string) => setActiveTab(v as TabType)}
        className="w-full space-y-6 bod-report-theme-root"
        style={
          {
            "--theme-border-radius": themeRadius,
            "--radius": themeRadius,
            "--primary": colorScheme.primary,
            "--ring": colorScheme.primary,
          } as React.CSSProperties
        }
      >
        {/* Full Header Navigation */}
        <div className="bg-white border-b -mx-6 -mt-6 px-6 pt-3 pb-3 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="flex flex-wrap gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm flex-shrink-0">
              {[
                {
                  id: "overview",
                  label: t("budget.tabs.overview"),
                  icon: FileText,
                },
                { id: "edit", label: t("budget.tabs.edit"), icon: Edit },
                {
                  id: "reports",
                  label: t("budget.tabs.reports"),
                  icon: PieChart,
                },
                {
                  id: "compare",
                  label: t("budget.tabs.compare"),
                  icon: BarChart3,
                },
                { id: "print", label: t("budget.tabs.print"), icon: Printer },
              ].map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
                >
                  <div className="flex items-center gap-1.5">
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </div>
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden 2xl:flex items-center gap-2.5 text-xs text-slate-400 font-medium mr-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {t("budget.realtime")}
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {t("budget.connected")}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold text-primary border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all px-3"
                onClick={handleExportExcel}
              >
                <Download className="w-3.5 h-3.5 mr-1" /> {t("common.export")}
              </Button>
              <Button
                size="sm"
                className="h-8 bg-primary hover:opacity-90 text-xs font-semibold shadow-sm transition-all text-white px-3"
                onClick={openAddDialog}
              >
                <Plus className="w-3.5 h-3.5 mr-1" />{" "}
                {t("budget.addCategoryBtn")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border-slate-200 px-2.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5 mr-1" />{" "}
                {t("budget.importFileBtn")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border-slate-200 px-2.5"
                onClick={() => setShowGroupDialog(true)}
              >
                <Layers className="w-3.5 h-3.5 mr-1" />{" "}
                {t("budget.costGroupBtn")}
              </Button>
            </div>
          </div>
        </div>

        {/* Global Filter Bar */}
        <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-white p-1 rounded-lg border">
              <button
                type="button"
                onClick={() => setIsRangeMode(false)}
                className={cn(
                  "px-3 py-1 rounded-md text-[11px] font-bold transition-all",
                  !isRangeMode
                    ? "bg-slate-100 shadow-sm text-[#1A6B3C]"
                    : "text-zinc-500 hover:text-zinc-700",
                )}
              >
                {t("budget.yearSingle")}
              </button>
              <button
                type="button"
                onClick={() => setIsRangeMode(true)}
                className={cn(
                  "px-3 py-1 rounded-md text-[11px] font-bold transition-all",
                  isRangeMode
                    ? "bg-slate-100 shadow-sm text-[#1A6B3C]"
                    : "text-zinc-500 hover:text-zinc-700",
                )}
              >
                {t("budget.yearRange")}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-8 w-[80px] text-xs font-bold bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["2024", "2025", "2026", "2027", "2028"].map((y) => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isRangeMode && (
                <>
                  <span className="text-xs font-bold text-muted-foreground font-heading">
                    {t("budget.yearTo")}
                  </span>
                  <Select
                    value={selectedYearEnd}
                    onValueChange={setSelectedYearEnd}
                  >
                    <SelectTrigger className="h-8 w-[80px] text-xs font-bold bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["2024", "2025", "2026", "2027", "2028"]
                        .filter((y) => parseInt(y) >= parseInt(selectedYear))
                        .map((y) => (
                          <SelectItem key={y} value={y}>
                            {y}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </>
              )}
            </div>

            <div className="h-5 w-px bg-zinc-200/80" />

            {/* Cost Group Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground font-heading">Nhóm chi phí:</span>
              <Select
                value={selectedCostGroup}
                onValueChange={setSelectedCostGroup}
              >
                <SelectTrigger className="h-8 w-[260px] text-xs font-bold bg-white">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả nhóm chi phí</SelectItem>
                  {groupTree.map((g: any) => {
                    const indent = "\u00A0".repeat(g.depth * 3);
                    const prefix = g.depth > 0 ? "↳ " : "";
                    return (
                      <SelectItem
                        key={g.id}
                        value={g.name}
                        className={cn(
                          "text-xs",
                          g.depth === 0 ? "font-bold text-[#1A6B3C]" : "font-normal text-zinc-600"
                        )}
                        style={{ paddingLeft: `${8 + g.depth * 10}px` }}
                      >
                        {indent}{prefix}{g.name}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white/50 backdrop-blur-sm rounded-3xl border-2 border-dashed border-zinc-100 animate-in fade-in duration-500">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-zinc-100 border-t-[#1A6B3C] animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <RefreshCw className="h-6 w-6 text-zinc-400" />
              </div>
            </div>
            <p className="mt-4 text-sm font-medium text-zinc-500 animate-pulse">
              {t("budget.loadingBudgetData")}
            </p>
          </div>
        ) : (
          <>
            <TabsContent
              value="overview"
              className="space-y-6 mt-0 border-none p-0 focus-visible:ring-0"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[
                  {
                    label: t("budget.kpis.approvedBudget"),
                    value: stats.totalApproved,
                    sub: t("budget.kpis.approvedBudgetSub", {
                      count: filteredCostGroupItems.filter(
                        (i) => i.status === "APPROVED",
                      ).length,
                    }),
                    color: "blue",
                  },
                  {
                    label: t("budget.kpis.projectItems"),
                    value: stats.totalProject,
                    sub: t("budget.kpis.projectItemsSub"),
                    color: "amber",
                  },
                  {
                    label: t("budget.kpis.actualSpent"),
                    value: stats.totalSpent,
                    sub: t("budget.kpis.actualSpentSub", {
                      percent: stats.spentPercent.toFixed(0),
                    }),
                    color: "green",
                  },
                  {
                    label: t("budget.kpis.remaining"),
                    value: stats.remaining,
                    sub: t("budget.kpis.remainingSub", {
                      percent: (100 - stats.spentPercent).toFixed(0),
                    }),
                    color: "gray",
                  },
                  {
                    label: t("budget.kpis.pendingApproval"),
                    value: 0,
                    sub: t("budget.kpis.pendingApprovalSub", {
                      count: stats.pendingCount,
                    }),
                    color: "orange",
                  },
                ].map((kpi, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "bg-white border p-3.5 rounded-xl border-l-4 shadow-sm",
                      kpi.color === "blue"
                        ? "border-l-[#1565C0]"
                        : kpi.color === "amber"
                          ? "border-l-[#D68910]"
                          : kpi.color === "green"
                            ? "border-l-[#1A6B3C]"
                            : kpi.color === "orange"
                              ? "border-l-[#E67E22]"
                              : "border-l-[#BBB]",
                    )}
                  >
                    <div className="text-[10px] text-[#BBB] font-bold uppercase mb-1">
                      {kpi.label}
                    </div>
                    <div className="text-lg font-bold">
                      {new Intl.NumberFormat("vi-VN").format(kpi.value)}
                    </div>
                    <div className="text-[10px] text-[#BBB] mt-1">
                      {kpi.sub}
                    </div>
                  </div>
                ))}
              </div>

              <Card className="border shadow-sm rounded-xl overflow-hidden">
                <div className="bg-[#FAFBF9] border-b px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-bold">
                      {t("budget.budgetDetails", { year: selectedYear })}
                    </h3>
                    <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setViewMode("tree")}
                        className={cn(
                          "flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all",
                          viewMode === "tree"
                            ? "bg-white text-[#1A6B3C] shadow-xs font-semibold"
                            : "text-slate-600 hover:text-slate-900",
                        )}
                      >
                        <FolderTree className="w-3.5 h-3.5" />
                        Cây nhóm cha
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("flat")}
                        className={cn(
                          "flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all",
                          viewMode === "flat"
                            ? "bg-white text-[#1A6B3C] shadow-xs font-semibold"
                            : "text-slate-600 hover:text-slate-900",
                        )}
                      >
                        <List className="w-3.5 h-3.5" />
                        Danh sách
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewMode === "tree" && (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={expandAllTreeGroups}
                          className="h-7 px-2 text-[11px] text-slate-600 bg-white"
                          title="Mở rộng tất cả nhóm cha"
                        >
                          <ChevronsDown className="w-3.5 h-3.5 mr-1" />
                          Mở rộng
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={collapseAllTreeGroups}
                          className="h-7 px-2 text-[11px] text-slate-600 bg-white"
                          title="Thu nhỏ tất cả nhóm cha"
                        >
                          <ChevronsUp className="w-3.5 h-3.5 mr-1" />
                          Thu nhỏ
                        </Button>
                      </div>
                    )}
                    <div className="relative w-64">
                      <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-[#BBB]" />
                      <Input
                        placeholder={t("budget.fastSearch")}
                        className="h-7 pl-8 text-xs bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <Table className="text-[12.5px]">
                    <TableHeader className="bg-[#FAFBF9]">
                      <TableRow>
                        <TableHead className="w-14 text-center font-bold text-slate-700">
                          STT
                        </TableHead>
                        <TableHead>
                          <button
                            type="button"
                            onClick={() => handleSort("parent_category")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-[#1A6B3C] transition-colors"
                          >
                            {t("budget.columnsDetail.parentGroup")}
                            {sortConfig.key === "parent_category" ? (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead>
                          <button
                            type="button"
                            onClick={() => handleSort("name")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-[#1A6B3C] transition-colors"
                          >
                            {t("budget.columnsDetail.itemName")}
                            {sortConfig.key === "name" ? (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead>
                          {t("budget.columnsDetail.department")}
                        </TableHead>
                        <TableHead>
                          {t("budget.columnsDetail.classification")}
                        </TableHead>
                        <TableHead>
                          {t("budget.columnsDetail.status")}
                        </TableHead>
                        <TableHead className="text-right">
                          <button
                            type="button"
                            onClick={() => handleSort("planned_amount")}
                            className="inline-flex items-center justify-end gap-1 font-semibold hover:text-[#1A6B3C] transition-colors ml-auto"
                          >
                            {t("budget.columnsDetail.planned")}
                            {sortConfig.key === "planned_amount" ? (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead className="text-right">
                          <button
                            type="button"
                            onClick={() => handleSort("actual_spent")}
                            className="inline-flex items-center justify-end gap-1 font-semibold hover:text-[#1A6B3C] transition-colors ml-auto"
                          >
                            {t("budget.columnsDetail.actual")}
                            {sortConfig.key === "actual_spent" ? (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#1A6B3C]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead>{t("budget.columnsDetail.notes")}</TableHead>
                        <TableHead className="text-center w-16">
                          Thao tác
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewMode === "tree" ? (
                        (() => {
                          let runningStt = 0;
                          const renderItemRow = (item: BudgetItem, depth: number) => {
                            runningStt += 1;
                            const linkedInfo = linkedItemsCountMap[item.id];
                            const isLinked = Boolean(linkedInfo && linkedInfo.count > 0);
                            return (
                              <TableRow
                                key={item.id}
                                className="hover:bg-[#FAFBF9] group/row"
                              >
                                <TableCell className="text-center text-slate-500 font-medium text-xs">
                                  {runningStt}
                                </TableCell>
                                <TableCell className="font-medium text-slate-400 text-[10px] uppercase">
                                  <span style={{ paddingLeft: `${Math.max(0, depth) * 14}px` }}>
                                    ↳ {item.parent_category || "—"}
                                  </span>
                                </TableCell>
                                <TableCell className="font-semibold">
                                  {item.name}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] font-normal"
                                  >
                                    {item.departments?.name || "Global"}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-[10px]">
                                    {item.category}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    className={cn(
                                      "text-[10px] shadow-none",
                                      item.status === "APPROVED"
                                        ? "bg-green-50 text-green-700"
                                        : "bg-amber-50 text-amber-700",
                                    )}
                                  >
                                    {item.status === "APPROVED"
                                      ? t("budget.statusApproved")
                                      : t("budget.statusPending")}
                                  </Badge>
                                </TableCell>
                                <TableCell key={`plan-${item.id}`} className="text-right font-mono">
                                  {isRangeMode ? (
                                    <span className="font-bold text-slate-700">
                                      {formatCurrency(item.planned_amount || 0)}
                                    </span>
                                  ) : editingCell?.id === item.id &&
                                    editingCell?.field === "planned_amount" ? (
                                    <Input
                                      type="number"
                                      min={0}
                                      className="h-8 w-28 text-right font-mono ml-auto"
                                      autoFocus
                                      value={cellValue}
                                      onChange={(e) => setCellValue(e.target.value)}
                                      onBlur={() => commitCellEdit(item, "planned_amount")}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") commitCellEdit(item, "planned_amount");
                                        else if (e.key === "Escape") setEditingCell(null);
                                      }}
                                    />
                                  ) : (
                                    <div
                                      className="cursor-pointer hover:bg-slate-100 py-1 px-1.5 rounded transition-colors text-right"
                                      onClick={() => startCellEdit(item, "planned_amount")}
                                      title="Click để sửa dự toán"
                                    >
                                      {formatCurrency(item.planned_amount || 0)}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell key={`actual-${item.id}`} className="text-right font-mono">
                                  {isRangeMode && !isLinked ? (
                                    <span className="font-bold text-emerald-700">
                                      {formatCurrency(item.actual_spent || 0)}
                                    </span>
                                  ) : editingCell?.id === item.id &&
                                    editingCell?.field === "actual_spent" ? (
                                    <Input
                                      type="number"
                                      min={0}
                                      className="h-8 w-28 text-right font-mono font-bold text-[#1A6B3C] ml-auto"
                                      autoFocus
                                      value={cellValue}
                                      onChange={(e) => setCellValue(e.target.value)}
                                      onBlur={() => commitCellEdit(item, "actual_spent")}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") commitCellEdit(item, "actual_spent");
                                        else if (e.key === "Escape") setEditingCell(null);
                                      }}
                                    />
                                  ) : (
                                    <div
                                      className={cn(
                                        "inline-flex items-center justify-end gap-1.5 py-1 px-1.5 rounded transition-colors text-right",
                                        isLinked
                                          ? "cursor-pointer text-[#1A6B3C]"
                                          : "cursor-pointer hover:bg-emerald-50 text-[#1A6B3C] group",
                                      )}
                                      onClick={() =>
                                        isLinked
                                          ? setViewingLinkedItem(item)
                                          : startCellEdit(item, "actual_spent")
                                      }
                                      title={
                                        isLinked
                                          ? `Tự động tính từ ${linkedInfo.count} bản ghi liên kết (${linkedInfo.types.join(", ")})`
                                          : "Phát sinh ngoài: Click để sửa số tiền thực chi"
                                      }
                                    >
                                      <span className="font-semibold">
                                        {formatCurrency(item.actual_spent || 0)}
                                      </span>
                                      {isLinked ? (
                                        <Badge
                                          variant="outline"
                                          className="text-[9px] px-1 py-0 h-4 bg-blue-50/70 border-blue-200 text-blue-700 font-medium inline-flex items-center gap-0.5 cursor-pointer hover:bg-blue-100 hover:border-blue-400 hover:shadow-sm transition-all"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setViewingLinkedItem(item);
                                          }}
                                          title={`Click để xem chi tiết ${linkedInfo.count} bản ghi liên kết (${linkedInfo.types.join(", ")})`}
                                        >
                                          <Lock className="w-2.5 h-2.5" />
                                          <span>{linkedInfo.count}</span>
                                        </Badge>
                                      ) : (
                                        <Badge
                                          variant="outline"
                                          className="text-[9px] px-1 py-0 h-4 bg-emerald-50 border-emerald-200 text-emerald-700 font-medium group-hover:border-emerald-400 inline-flex items-center gap-0.5"
                                        >
                                          <span>Tự nhập</span>
                                          <Edit className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                                        </Badge>
                                      )}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-zinc-400 italic text-[11px]">
                                  {item.note || ""}
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    {isLinked && (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                        onClick={() => setViewingLinkedItem(item)}
                                        title={`Xem chi tiết ${linkedInfo.count} nguồn liên kết`}
                                      >
                                        <Lock className="w-3.5 h-3.5" />
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-slate-500 hover:text-[#1A6B3C]"
                                      onClick={() => openEditDialog(item)}
                                      title="Sửa hạng mục"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          };

                          const renderTreeNode = (node: BudgetTreeNode): React.ReactNode => {
                            const expanded = isTreeGroupExpanded(node.id);
                            const pct =
                              node.totalPlanned > 0
                                ? Math.round((node.totalActual / node.totalPlanned) * 100)
                                : 0;

                            return (
                              <React.Fragment key={node.id}>
                                <TableRow
                                  onClick={() => toggleTreeGroup(node.id)}
                                  className={cn(
                                    "cursor-pointer transition-colors border-y",
                                    node.depth === 0
                                      ? "bg-emerald-50/70 hover:bg-emerald-100/70"
                                      : "bg-slate-50/80 hover:bg-slate-100/80",
                                  )}
                                >
                                  <TableCell className="text-center">
                                    <button
                                      type="button"
                                      className="p-0.5 rounded hover:bg-white/80 text-slate-600"
                                      aria-label={expanded ? "Thu nhỏ" : "Mở rộng"}
                                    >
                                      {expanded ? (
                                        <ChevronDown className="w-4 h-4 text-[#1A6B3C]" />
                                      ) : (
                                        <ChevronRight className="w-4 h-4 text-slate-500" />
                                      )}
                                    </button>
                                  </TableCell>
                                  <TableCell colSpan={5} className="py-2.5">
                                    <div
                                      className="flex items-center gap-2"
                                      style={{ paddingLeft: `${node.depth * 18}px` }}
                                    >
                                      <span
                                        className={cn(
                                          "font-bold uppercase tracking-wide",
                                          node.depth === 0
                                            ? "text-[11.5px] text-[#1A6B3C]"
                                            : "text-[11px] text-slate-700",
                                        )}
                                      >
                                        {node.name}
                                      </span>
                                      <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1.5 py-0 h-4 bg-white/90 text-slate-600 border border-slate-200"
                                      >
                                        {node.totalItemCount} hạng mục
                                      </Badge>
                                      {node.totalPlanned > 0 && (
                                        <Badge
                                          variant="outline"
                                          className={cn(
                                            "text-[10px] px-1.5 py-0 h-4",
                                            pct > 100
                                              ? "bg-red-50 text-red-700 border-red-200"
                                              : pct >= 80
                                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                                : "bg-emerald-50 text-emerald-700 border-emerald-200",
                                          )}
                                        >
                                          {pct}% đã dùng
                                        </Badge>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right font-mono font-bold text-slate-900">
                                    {formatCurrency(node.totalPlanned)}
                                  </TableCell>
                                  <TableCell className="text-right font-mono font-bold text-[#B91C1C]">
                                    {formatCurrency(node.totalActual)}
                                  </TableCell>
                                  <TableCell colSpan={2} className="text-right text-[11px] text-slate-500 pr-4">
                                    Còn lại: {formatCurrency(node.totalPlanned - node.totalActual)}
                                  </TableCell>
                                </TableRow>
                                {expanded && (
                                  <>
                                    {node.items.map((item) => renderItemRow(item, node.depth))}
                                    {node.children.map((child) => renderTreeNode(child))}
                                  </>
                                )}
                              </React.Fragment>
                            );
                          };

                          return groupedTreeNodes.map((node) => renderTreeNode(node));
                        })()
                      ) : (
                        paginatedItems.map((item, idx) => {
                        const linkedInfo = linkedItemsCountMap[item.id];
                        const isLinked = Boolean(linkedInfo && linkedInfo.count > 0);
                        return (
                          <TableRow
                            key={item.id}
                            className="hover:bg-[#FAFBF9] group/row"
                          >
                            <TableCell className="text-center text-slate-500 font-medium text-xs">
                              {((currentPage - 1) * ITEMS_PER_PAGE) + idx + 1}
                            </TableCell>
                            <TableCell className="font-bold text-[#1A6B3C] text-[10px] uppercase">
                              {item.parent_category || "—"}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {item.name}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {item.departments?.name || "Global"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px]">
                                {item.category}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={cn(
                                  "text-[10px] shadow-none",
                                  item.status === "APPROVED"
                                    ? "bg-green-50 text-green-700"
                                    : "bg-amber-50 text-amber-700",
                                )}
                              >
                                {item.status === "APPROVED"
                                  ? t("budget.statusApproved")
                                  : t("budget.statusPending")}
                              </Badge>
                            </TableCell>
                            <TableCell key={`plan-${item.id}`} className="text-right font-mono">
                              {editingCell?.id === item.id &&
                              editingCell?.field === "planned_amount" ? (
                                <Input
                                  type="number"
                                  min={0}
                                  className="h-8 w-28 text-right font-mono ml-auto"
                                  autoFocus
                                  value={cellValue}
                                  onChange={(e) => setCellValue(e.target.value)}
                                  onBlur={() => commitCellEdit(item, "planned_amount")}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCellEdit(item, "planned_amount");
                                    else if (e.key === "Escape") setEditingCell(null);
                                  }}
                                />
                              ) : (
                                <div
                                  className="cursor-pointer hover:bg-slate-100 py-1 px-1.5 rounded transition-colors text-right"
                                  onClick={() => startCellEdit(item, "planned_amount")}
                                  title="Click để sửa dự toán"
                                >
                                  {formatCurrency(item.planned_amount || 0)}
                                </div>
                              )}
                            </TableCell>
                            <TableCell key={`actual-${item.id}`} className="text-right font-mono">
                              {editingCell?.id === item.id &&
                              editingCell?.field === "actual_spent" ? (
                                <Input
                                  type="number"
                                  min={0}
                                  className="h-8 w-28 text-right font-mono font-bold text-[#1A6B3C] ml-auto"
                                  autoFocus
                                  value={cellValue}
                                  onChange={(e) => setCellValue(e.target.value)}
                                  onBlur={() => commitCellEdit(item, "actual_spent")}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCellEdit(item, "actual_spent");
                                    else if (e.key === "Escape") setEditingCell(null);
                                  }}
                                />
                              ) : (
                                <div
                                  className={cn(
                                    "inline-flex items-center justify-end gap-1.5 py-1 px-1.5 rounded transition-colors text-right",
                                    isLinked
                                      ? "cursor-default text-[#1A6B3C]"
                                      : "cursor-pointer hover:bg-emerald-50 text-[#1A6B3C] group"
                                  )}
                                  onClick={() => startCellEdit(item, "actual_spent")}
                                  title={
                                    isLinked
                                      ? `Tự động tính từ ${linkedInfo.count} bản ghi liên kết (${linkedInfo.types.join(", ")})`
                                      : "Phát sinh ngoài: Click để sửa số tiền thực chi"
                                  }
                                >
                                  <span className="font-semibold">{formatCurrency(item.actual_spent || 0)}</span>
                                  {isLinked ? (
                                    <Badge
                                      variant="outline"
                                      className="text-[9px] px-1 py-0 h-4 bg-blue-50/70 border-blue-200 text-blue-700 font-medium inline-flex items-center gap-0.5 cursor-pointer hover:bg-blue-100 hover:border-blue-400 hover:shadow-sm transition-all"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setViewingLinkedItem(item);
                                      }}
                                      title={`Click để xem chi tiết ${linkedInfo.count} bản ghi liên kết (${linkedInfo.types.join(", ")})`}
                                    >
                                      <Lock className="w-2.5 h-2.5" />
                                      <span>{linkedInfo.count}</span>
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="outline"
                                      className="text-[9px] px-1 py-0 h-4 bg-emerald-50 border-emerald-200 text-emerald-700 font-medium group-hover:border-emerald-400 inline-flex items-center gap-0.5"
                                    >
                                      <span>Tự nhập</span>
                                      <Edit className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-zinc-400 italic text-[11px]">
                              {item.note}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                {isLinked && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                    onClick={() => setViewingLinkedItem(item)}
                                    title={`Xem chi tiết ${linkedInfo.count} nguồn liên kết`}
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-slate-500 hover:text-[#1A6B3C]"
                                  onClick={() => openEditDialog(item)}
                                  title="Sửa hạng mục"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      }))}
                    </TableBody>
                    <TableFooter className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                      <TableRow className="hover:bg-slate-100">
                        <TableCell colSpan={6} className="text-right uppercase text-xs tracking-wider text-slate-700 py-3">
                          Tổng cộng ({filteredItems.length} hạng mục):
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold text-slate-900 py-3">
                          {formatCurrency(totalPlannedSum)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold text-[#1A6B3C] py-3">
                          {formatCurrency(totalActualSum)}
                        </TableCell>
                        <TableCell colSpan={2} className="text-left text-[11px] text-slate-500 py-3">
                          {totalPlannedSum > 0 ? (
                            <span className="font-semibold text-slate-600">
                              Đã chi: {((totalActualSum / totalPlannedSum) * 100).toFixed(1)}%
                            </span>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
                <PaginationControls />
              </Card>

              <div className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-[#1A6B3C]" /> Giao dịch
                  phát sinh gần đây
                </h3>
                <div className="bg-[#FAFBF9] border rounded-xl overflow-hidden shadow-sm">
                  <Table className="text-[12.5px]">
                    <TableBody>
                      {filteredTransactions.slice(0, 10).map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="text-[#BBB] font-mono w-24">
                            {new Date(t.created_at).toLocaleDateString("vi-VN")}
                          </TableCell>
                          <TableCell className="font-medium">
                            {t.title}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-[#1A6B3C]">
                            {formatCurrency(t.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="edit"
              className="mt-0 border-none p-0 focus-visible:ring-0"
            >
              <Card className="border shadow-sm rounded-xl">
                <div className="bg-[#FAFBF9] border-b px-4 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">
                    Biên tập ngân sách {selectedYear}
                  </h3>
                  <div className="relative w-64">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#BBB]" />
                    <Input
                      placeholder="Tìm để sửa..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8 h-8 text-xs bg-white"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <Table className="text-[12.5px]">
                    <TableHeader className="bg-[#FAFBF9]">
                      <TableRow>
                        <TableHead className="w-14 text-center font-bold text-slate-700">STT</TableHead>
                        <TableHead>Nhóm cha</TableHead>
                        <TableHead>Tên hạng mục</TableHead>
                        <TableHead className="text-right">Dự toán</TableHead>
                        <TableHead className="text-right">Thực chi</TableHead>
                        <TableHead className="text-center">Nguồn thực chi</TableHead>
                        <TableHead className="text-center w-24">
                          Thao tác
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedItems.map((item, idx) => {
                        const linkedInfo = linkedItemsCountMap[item.id];
                        const isLinked = Boolean(linkedInfo && linkedInfo.count > 0);
                        return (
                          <TableRow key={item.id} className="hover:bg-[#F0F7F3]">
                            <TableCell className="text-center text-slate-500 font-medium text-xs">
                              {((currentPage - 1) * ITEMS_PER_PAGE) + idx + 1}
                            </TableCell>
                            <TableCell className="font-bold text-[#1A6B3C] text-[10px] uppercase">
                              {item.parent_category || "—"}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {item.name}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {editingCell?.id === item.id && editingCell?.field === "planned_amount" ? (
                                <Input
                                  type="number"
                                  min={0}
                                  className="h-8 w-28 text-right font-mono ml-auto"
                                  autoFocus
                                  value={cellValue}
                                  onChange={(e) => setCellValue(e.target.value)}
                                  onBlur={() => commitCellEdit(item, "planned_amount")}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCellEdit(item, "planned_amount");
                                    else if (e.key === "Escape") setEditingCell(null);
                                  }}
                                />
                              ) : (
                                <div
                                  className="cursor-pointer hover:bg-slate-100 py-0.5 px-1 rounded transition-colors text-right underline decoration-dotted"
                                  onClick={() => startCellEdit(item, "planned_amount")}
                                  title="Click để sửa dự toán"
                                >
                                  {formatCurrency(item.planned_amount || 0)}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {editingCell?.id === item.id && editingCell?.field === "actual_spent" ? (
                                <Input
                                  type="number"
                                  min={0}
                                  className="h-8 w-28 text-right font-mono font-bold text-[#1A6B3C] ml-auto"
                                  autoFocus
                                  value={cellValue}
                                  onChange={(e) => setCellValue(e.target.value)}
                                  onBlur={() => commitCellEdit(item, "actual_spent")}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCellEdit(item, "actual_spent");
                                    else if (e.key === "Escape") setEditingCell(null);
                                  }}
                                />
                              ) : (
                                <div
                                  className={cn(
                                    "inline-flex items-center justify-end gap-1.5 py-0.5 px-1 rounded transition-colors text-right",
                                    isLinked
                                      ? "cursor-default text-[#1A6B3C]"
                                      : "cursor-pointer hover:bg-emerald-50 text-[#1A6B3C] group"
                                  )}
                                  onClick={() => startCellEdit(item, "actual_spent")}
                                  title={
                                    isLinked
                                      ? `Tự động tính từ ${linkedInfo.count} bản ghi liên kết`
                                      : "Phát sinh ngoài: Click để sửa số tiền thực chi"
                                  }
                                >
                                  <span className="font-semibold">{formatCurrency(item.actual_spent || 0)}</span>
                                  {!isLinked && (
                                    <Edit className="w-2.5 h-2.5 text-emerald-600 opacity-60 group-hover:opacity-100" />
                                  )}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {isLinked ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-blue-50/70 border-blue-200 text-blue-700 font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-blue-100 hover:border-blue-400 hover:shadow-sm transition-all"
                                  onClick={() => setViewingLinkedItem(item)}
                                  title={`Click để xem chi tiết ${linkedInfo.count} bản ghi liên kết (${linkedInfo.types.join(", ")})`}
                                >
                                  <Lock className="w-3 h-3" />
                                  Tự động ({linkedInfo.count})
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-emerald-50 border-emerald-200 text-emerald-700 font-medium"
                                >
                                  Phát sinh ngoài
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1 justify-center items-center">
                                {isLinked && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                    onClick={() => setViewingLinkedItem(item)}
                                    title={`Xem chi tiết ${linkedInfo.count} nguồn liên kết`}
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-[#1A6B3C]"
                                  onClick={() => openEditDialog(item)}
                                  title="Sửa hạng mục"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-500"
                                  onClick={() => handleDelete(item.id)}
                                  title="Xóa hạng mục"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                    <TableFooter className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                      <TableRow className="hover:bg-slate-100">
                        <TableCell colSpan={3} className="text-right uppercase text-xs tracking-wider text-slate-700 py-3">
                          Tổng cộng ({filteredItems.length} hạng mục):
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold text-slate-900 py-3">
                          {formatCurrency(totalPlannedSum)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold text-[#1A6B3C] py-3">
                          {formatCurrency(totalActualSum)}
                        </TableCell>
                        <TableCell colSpan={2} className="text-center text-[11px] text-slate-500 py-3">
                          {totalPlannedSum > 0 ? (
                            <span className="font-semibold text-slate-600">
                              Đã chi: {((totalActualSum / totalPlannedSum) * 100).toFixed(1)}%
                            </span>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
                <PaginationControls />
              </Card>
            </TabsContent>
            <TabsContent
              value="reports"
              className="mt-0 border-none p-0 focus-visible:ring-0"
            >
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="p-5 border-none shadow-sm bg-white rounded-2xl">
                    <div className="text-[10px] font-black text-zinc-400 uppercase mb-2 tracking-widest">
                      TỔNG DỰ TOÁN
                    </div>
                    <div className="text-2xl font-black text-zinc-800">
                      {formatCurrency(stats.totalApproved)}
                    </div>
                    <div className="mt-4 h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-zinc-800"
                        style={{ width: "100%" }}
                      />
                    </div>
                  </Card>
                  <Card className="p-5 border-none shadow-sm bg-white rounded-2xl">
                    <div className="text-[10px] font-black text-zinc-400 uppercase mb-2 tracking-widest">
                      THỰC CHI ĐẾN NAY
                    </div>
                    <div className="text-2xl font-black text-[#1A6B3C]">
                      {formatCurrency(stats.totalSpent)}
                    </div>
                    <div className="mt-4 h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1A6B3C]"
                        style={{
                          width: `${Math.min(100, stats.spentPercent)}%`,
                        }}
                      />
                    </div>
                  </Card>
                  <Card className="p-5 border-none shadow-sm bg-white rounded-2xl">
                    <div className="text-[10px] font-black text-zinc-400 uppercase mb-2 tracking-widest">
                      NGÂN SÁCH CÒN LẠI
                    </div>
                    <div className="text-2xl font-black text-zinc-600">
                      {formatCurrency(stats.remaining)}
                    </div>
                    <div className="mt-4 text-[10px] font-bold text-zinc-400">
                      {stats.remaining >= 0
                        ? "Khả dụng trong năm"
                        : "Đã vượt định mức"}
                    </div>
                  </Card>
                  <Card className="p-5 border-none shadow-sm bg-[#1A6B3C] rounded-2xl text-white">
                    <div className="text-[10px] font-black text-white/50 uppercase mb-2 tracking-widest">
                      TỶ LỆ GIẢI NGÂN
                    </div>
                    <div className="text-2xl font-black">
                      {stats.spentPercent.toFixed(1)}%
                    </div>
                    <div className="mt-4 flex gap-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            "h-1.5 flex-1 rounded-full",
                            i <= stats.spentPercent / 10
                              ? "bg-white"
                              : "bg-white/20",
                          )}
                        />
                      ))}
                    </div>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="p-6 border-none shadow-sm bg-white rounded-2xl">
                    <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2 decoration-zinc-200 underline-offset-8 underline">
                      <PieChart className="w-4 h-4 text-[#1A6B3C]" /> Phân bổ
                      theo nhóm chi phí
                    </h3>
                    <div className="space-y-4 max-h-[500px] overflow-auto pr-2 custom-scrollbar">
                      {comparisonData.map((node) => (
                        <div key={node.id} className="group">
                          <div className="flex justify-between items-end mb-1.5">
                            <span className="text-[11px] font-bold text-zinc-700 uppercase">
                              {node.name}
                            </span>
                            <span className="text-[10px] font-mono font-black text-zinc-400">
                              {formatCurrency(node.actual)} /{" "}
                              {formatCurrency(node.planned)}
                            </span>
                          </div>
                          <div className="h-2 w-full bg-zinc-50 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full transition-all duration-1000",
                                node.actual > node.planned
                                  ? "bg-red-500"
                                  : "bg-[#1A6B3C]",
                              )}
                              style={{
                                width: `${Math.min(100, node.planned > 0 ? (node.actual / node.planned) * 100 : 0)}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-6 border-none shadow-sm bg-white rounded-2xl overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#1A6B3C]/5 rounded-bl-full -mr-16 -mt-16" />
                    <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2">
                      <div className="w-1.5 h-4 bg-[#1A6B3C]" /> Hạng mục gần
                      chạm giới hạn
                    </h3>
                    <div className="space-y-3">
                      {stats.nearLimitItems.length > 0 ? (
                        stats.nearLimitItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-4 p-3 rounded-xl bg-red-50/30 border border-red-100/50"
                          >
                            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center text-red-500 shrink-0">
                              <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[11px] font-bold text-zinc-800 truncate">
                                {item.name}
                              </div>
                              <div className="text-[9px] text-zinc-400 uppercase font-black">
                                {item.parent_category}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs font-black text-red-600">
                                {(
                                  (item.actual_spent / item.planned_amount) *
                                  100
                                ).toFixed(0)}
                                %
                              </div>
                              <div className="text-[8px] text-zinc-400 font-bold uppercase">
                                Đã dùng
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-20 text-center text-zinc-300">
                          <CheckCircle2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
                          <p className="text-[11px] font-bold uppercase tracking-widest">
                            Mọi hạng mục vẫn an toàn
                          </p>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="compare"
              className="mt-0 border-none p-0 focus-visible:ring-0"
            >
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-[#1A6B3C]/10">
                  <div className="flex items-center gap-4">
                    <h3 className="text-sm font-black flex items-center gap-2 uppercase tracking-tighter">
                      <BarChart3 className="w-4 h-4 text-[#1A6B3C]" /> Phân tích
                      Dự toán vs Thực chi
                    </h3>
                    <div className="h-4 w-px bg-zinc-200" />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={expandAll}
                        className="h-7 text-[10px] px-3 font-bold text-[#1A6B3C] hover:bg-[#1A6B3C]/5"
                      >
                        <ChevronsDown className="w-3 h-3 mr-1" /> Mở rộng hết
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={collapseAll}
                        className="h-7 text-[10px] px-3 font-bold text-zinc-500 hover:bg-zinc-100"
                      >
                        <ChevronsUp className="w-3 h-3 mr-1" /> Thu gọn hết
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex bg-zinc-100 p-1 rounded-xl items-center mr-2">
                      <Button
                        size="sm"
                        variant={
                          printOrientation === "portrait" ? "default" : "ghost"
                        }
                        className={cn(
                          "h-7 text-[10px] px-3 font-bold rounded-lg",
                          printOrientation === "portrait"
                            ? "bg-white text-zinc-900 shadow-sm"
                            : "text-zinc-500",
                        )}
                        onClick={() => setPrintOrientation("portrait")}
                      >
                        <FileText className="w-3 h-3 mr-1" /> Khổ dọc
                      </Button>
                      <Button
                        size="sm"
                        variant={
                          printOrientation === "landscape" ? "default" : "ghost"
                        }
                        className={cn(
                          "h-7 text-[10px] px-3 font-bold rounded-lg",
                          printOrientation === "landscape"
                            ? "bg-white text-zinc-900 shadow-sm"
                            : "text-zinc-500",
                        )}
                        onClick={() => setPrintOrientation("landscape")}
                      >
                        <Maximize2 className="w-3 h-3 mr-1" /> Khổ ngang
                      </Button>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setPrintMode("standard");
                        setTimeout(() => window.print(), 100);
                      }}
                      variant="outline"
                      className="border-[#1A6B3C] text-[#1A6B3C] h-9 font-bold px-5 rounded-xl"
                    >
                      <Printer className="w-4 h-4 mr-2" /> Xuất bản in
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
                  <Card
                    className={cn(
                      "p-0 border-none shadow-xl rounded-3xl overflow-hidden bg-white transition-all duration-300",
                      fullScreenPlan
                        ? "fixed inset-4 z-[101] shadow-2xl overflow-auto"
                        : "relative h-[700px]",
                    )}
                  >
                    <div className="p-5 bg-zinc-900 text-white flex items-center justify-between sticky top-0 z-10">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-[#1A6B3C]" />
                        <h4 className="font-black text-sm uppercase tracking-widest">
                          Cấu trúc Dự toán
                        </h4>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className="bg-white/10 text-white font-mono h-8 px-4 border-none text-xs">
                          {formatCurrency(stats.totalApproved)}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setFullScreenPlan(!fullScreenPlan)}
                          className="text-white hover:bg-white/10"
                        >
                          {fullScreenPlan ? (
                            <X className="w-5 h-5" />
                          ) : (
                            <Maximize2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="p-8 h-full overflow-auto custom-scrollbar bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:20px_20px]">
                      <RenderGroupTree nodes={comparisonData} mode="budget" />
                    </div>
                  </Card>

                  <Card
                    className={cn(
                      "p-0 border-none shadow-xl rounded-3xl overflow-hidden bg-[#FAFBF9] transition-all duration-300",
                      fullScreenActual
                        ? "fixed inset-4 z-[101] shadow-2xl overflow-auto"
                        : "relative h-[700px]",
                    )}
                  >
                    <div className="p-5 bg-white border-b flex items-center justify-between sticky top-0 z-10">
                      <div className="flex items-center gap-3">
                        <RefreshCw className="w-5 h-5 text-[#1A6B3C]" />
                        <h4 className="font-black text-sm uppercase tracking-widest text-zinc-800">
                          Giao dịch thực tế
                        </h4>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className="bg-[#1A6B3C]/5 text-[#1A6B3C] border-none font-mono h-8 px-4 text-xs font-black">
                          {formatCurrency(stats.totalSpent)}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setFullScreenActual(!fullScreenActual)}
                          className="text-zinc-400 hover:bg-zinc-100"
                        >
                          {fullScreenActual ? (
                            <X className="w-5 h-5" />
                          ) : (
                            <Maximize2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="p-8 h-full overflow-auto custom-scrollbar">
                      <RenderGroupTree nodes={comparisonData} mode="actual" />
                    </div>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="print"
              className="mt-0 border-none p-0 focus-visible:ring-0"
            >
              <div className="bg-[#f0f0f0] -mx-6 -mb-6 p-12 flex flex-col items-center min-h-screen rounded-b-3xl space-y-8">
                <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border w-full max-w-[850px] justify-between">
                  <div>
                    <h3 className="text-sm font-bold uppercase">
                      Mẫu trình ký ngân sách
                    </h3>
                    <p className="text-[10px] text-zinc-400">
                      Bản in chính thức không bao gồm cột giao dịch thực tế
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex bg-zinc-100 p-1 rounded-xl items-center mr-2">
                      <Button
                        size="sm"
                        variant={
                          printOrientation === "portrait" ? "default" : "ghost"
                        }
                        className={cn(
                          "h-7 text-[10px] px-3 font-bold rounded-lg",
                          printOrientation === "portrait"
                            ? "bg-white text-zinc-900 shadow-sm"
                            : "text-zinc-500",
                        )}
                        onClick={() => setPrintOrientation("portrait")}
                      >
                        <FileText className="w-3 h-3 mr-1" /> Khổ dọc
                      </Button>
                      <Button
                        size="sm"
                        variant={
                          printOrientation === "landscape" ? "default" : "ghost"
                        }
                        className={cn(
                          "h-7 text-[10px] px-3 font-bold rounded-lg",
                          printOrientation === "landscape"
                            ? "bg-white text-zinc-900 shadow-sm"
                            : "text-zinc-500",
                        )}
                        onClick={() => setPrintOrientation("landscape")}
                      >
                        <Maximize2 className="w-3 h-3 mr-1" /> Khổ ngang
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPrintOrientation("landscape"); // Usually comparison needs landscape
                          setTimeout(() => window.print(), 100);
                        }}
                        className="h-9 px-4 font-bold border-zinc-200 text-zinc-600"
                      >
                        <Printer className="w-4 h-4 mr-2" /> In đối soát
                      </Button>
                      <Button
                        size="sm"
                        onClick={handlePrintSignoff}
                        className="h-9 bg-[#1A6B3C] hover:bg-[#155730] px-6 font-bold text-white shadow-lg shadow-[#1A6B3C]/20"
                      >
                        <FileText className="w-4 h-4 mr-2" /> In bản trình ký
                      </Button>
                    </div>
                  </div>
                </div>
                <Card className="bg-white w-[850px] shadow-2xl p-16 space-y-12 decoration-none">
                  <RenderPrintReport isPreview={true} />
                </Card>
              </div>
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* Hidden Print Content - Always Mounted but hidden from screen except in print */}
      <div className="print-paper">
        <RenderPrintReport isPreview={false} />
      </div>

      {/* Group Management Restoration */}
      <Dialog open={showGroupDialog} onOpenChange={setShowGroupDialog}>
        <DialogContent className="sm:max-w-[550px] font-['Be_Vietnam_Pro'] overflow-hidden p-0 border-none shadow-2xl rounded-2xl">
          <DialogHeader className="px-6 py-4 bg-[#1A6B3C]/5 border-b">
            <DialogTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#1A6B3C]" />
              Quản lý Cấu trúc Nhóm
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <div className="bg-zinc-50 p-4 rounded-xl border space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Tên nhóm mới..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                />
                <Select
                  value={newGroupParentId || "none"}
                  onValueChange={(val) =>
                    setNewGroupParentId(val === "none" ? null : val)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Nhóm cha (tùy chọn)" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[250px]">
                    <SelectItem value="none">
                      <span className="font-semibold text-[#1A6B3C]">📁 Cấp cao nhất (Gốc)</span>
                    </SelectItem>
                    {groupTree.map((g: any) => {
                      const indent = "\u00A0".repeat(g.depth * 3);
                      const prefix = g.depth > 0 ? "↳ " : "";
                      return (
                        <SelectItem key={g.id} value={g.id}>
                          {indent}{prefix}{g.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full bg-[#1A6B3C]" onClick={handleAddGroup}>
                Thêm nhóm chi phí
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <Input
                placeholder="Tìm kiếm nhóm..."
                className="pl-10 h-10 bg-zinc-50 border-none rounded-xl"
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
              />
            </div>

            <div className="border rounded-2xl overflow-hidden shadow-inner bg-white max-h-[400px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableBody>
                  {groupTree
                    .filter((g) =>
                      g.name.toLowerCase().includes(groupSearch.toLowerCase()),
                    )
                    .map((cat) => {
                      const parentGroup = dbGroups.find((p) => p.id === cat.parent_id);
                      return (
                        <TableRow
                          key={cat.id}
                          className="group hover:bg-[#1A6B3C]/5 border-zinc-100 transition-colors"
                        >
                          <TableCell
                            className="py-3"
                            style={{ paddingLeft: `${cat.depth * 24 + 18}px` }}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  cat.depth === 0
                                    ? "bg-[#1A6B3C]"
                                    : cat.depth === 1
                                    ? "bg-emerald-500"
                                    : "bg-zinc-300",
                                )}
                              />
                              <span
                                className={cn(
                                  cat.depth === 0
                                    ? "font-black text-zinc-800 uppercase tracking-tighter"
                                    : "font-bold text-zinc-600",
                                  "text-xs",
                                )}
                              >
                                {cat.name}
                              </span>
                              {cat.depth > 0 && parentGroup && (
                                <span className="text-[10px] text-slate-400 font-normal">
                                  (↳ thuộc: {parentGroup.name})
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="w-32 text-right pr-6">
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => startEditGroup(cat)}
                                title="Chỉnh sửa tên và cấu trúc nhóm cha"
                                className="h-8 w-8 text-zinc-400 hover:text-[#1A6B3C] hover:bg-white shadow-sm"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteGroup(cat.name)}
                                title="Xóa nhóm"
                                className="h-8 w-8 text-red-300 hover:text-red-500 hover:bg-white shadow-sm"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter className="px-6 py-3 bg-zinc-50 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowGroupDialog(false)}
              disabled={submitting}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Group Modal (Allows changing parent / re-parenting) */}
      <Dialog open={Boolean(editingGroup)} onOpenChange={(open) => !open && setEditingGroup(null)}>
        <DialogContent className="sm:max-w-[480px] font-['Be_Vietnam_Pro'] p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-800">
              <Layers className="w-5 h-5 text-[#1A6B3C]" />
              Chỉnh sửa Cấu trúc Nhóm
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Tên nhóm *</Label>
              <Input
                value={editGroupName}
                onChange={(e) => setEditGroupName(e.target.value)}
                placeholder="Nhập tên nhóm..."
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Nhóm cha trực thuộc</Label>
              <Select
                value={editGroupParentId || "none"}
                onValueChange={(val) => setEditGroupParentId(val === "none" ? null : val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nhóm cha..." />
                </SelectTrigger>
                <SelectContent className="max-h-[250px]">
                  <SelectItem value="none">
                    <span className="font-bold text-[#1A6B3C]">📁 Cấp cao nhất (Gốc - Root)</span>
                  </SelectItem>
                  {groupTree
                    .filter((g: any) => {
                      if (!editingGroup) return true;
                      if (g.id === editingGroup.id) return false;
                      const descendantIds = getDescendantIds(editingGroup.id);
                      return !descendantIds.has(g.id);
                    })
                    .map((g: any) => {
                      const indent = "\u00A0".repeat(g.depth * 3);
                      const prefix = g.depth > 0 ? "↳ " : "";
                      return (
                        <SelectItem key={g.id} value={g.id}>
                          {indent}{prefix}{g.name}
                        </SelectItem>
                      );
                    })}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-slate-500">
                Cho phép di chuyển nhóm này làm cây con của một nhóm khác hoặc đưa lên cấp cao nhất.
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingGroup(null)}
              disabled={submitting}
            >
              Hủy
            </Button>
            <Button
              type="button"
              className="bg-[#1A6B3C] hover:bg-[#155730] text-white"
              onClick={handleSaveGroupModal}
              disabled={submitting || !editGroupName.trim()}
            >
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Linked Cost Source Transactions Dialog */}
      <Dialog open={Boolean(viewingLinkedItem)} onOpenChange={(open) => !open && setViewingLinkedItem(null)}>
        <DialogContent className="sm:max-w-[750px] font-['Be_Vietnam_Pro'] p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
          <DialogHeader className="px-6 py-4 bg-slate-50 border-b">
            <div className="flex items-center justify-between w-full pr-6">
              <div>
                <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-800">
                  <Lock className="w-4 h-4 text-blue-600" />
                  Nguồn Chi phí Thực tế Liên kết Tự động
                </DialogTitle>
                <p className="text-xs text-slate-500 mt-1">
                  Hạng mục: <span className="font-bold text-slate-800">{viewingLinkedItem?.name}</span>
                  {viewingLinkedItem?.parent_category && (
                    <> • Nhóm: <span className="font-semibold text-[#1A6B3C]">{viewingLinkedItem?.parent_category}</span></>
                  )}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Tổng thực chi</span>
                <span className="text-base font-bold font-mono text-[#1A6B3C]">
                  {formatCurrency(viewingLinkedItem?.actual_spent || 0)}
                </span>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 max-h-[460px] overflow-y-auto custom-scrollbar">
            {viewingLinkedTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                Không tìm thấy bản ghi liên kết chi tiết nào.
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden shadow-sm bg-white">
                <Table>
                  <TableHeader className="bg-slate-50/90">
                    <TableRow>
                      <TableHead className="w-12 text-center text-xs font-semibold">STT</TableHead>
                      <TableHead className="w-40 text-xs font-semibold">Nguồn phát sinh</TableHead>
                      <TableHead className="text-xs font-semibold">Tên thiết bị / Hạng mục</TableHead>
                      <TableHead className="text-center text-xs font-semibold w-16">SL</TableHead>
                      <TableHead className="text-right text-xs font-semibold w-28">Đơn giá</TableHead>
                      <TableHead className="text-right text-xs font-semibold w-32">Thành tiền</TableHead>
                      <TableHead className="text-center text-xs font-semibold w-28">Ngày phát sinh</TableHead>
                      <TableHead className="text-center text-xs font-semibold w-24">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingLinkedTransactions.map((tx, idx) => (
                      <TableRow key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                        <TableCell className="text-center text-xs text-slate-500 font-medium">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          {tx.type === "ASSET" && (
                            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                              💻 Phần cứng (Asset)
                            </Badge>
                          )}
                          {tx.type === "RESOURCE" && (
                            <Badge variant="outline" className="text-[10px] bg-purple-50 text-purple-700 border-purple-200">
                              🔑 Tài nguyên License
                            </Badge>
                          )}
                          {tx.type === "MAINTENANCE" && (
                            <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                              🔧 Bảo trì, sửa chữa
                            </Badge>
                          )}
                          {tx.type === "CONTRACT" && (
                            <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                              📑 Hợp đồng
                            </Badge>
                          )}
                          {tx.type === "PR" && (
                            <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                              🛒 Yêu cầu mua sắm (PR)
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-medium text-xs text-slate-800">
                          <div>{tx.title}</div>
                          {tx.requester_name && (
                            <div className="text-[10px] text-slate-400">Yêu cầu bởi: {tx.requester_name}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-center text-xs font-mono">
                          {tx.quantity || 1}
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono text-slate-600">
                          {formatCurrency(tx.unit_price || tx.amount || 0)}
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono font-bold text-[#1A6B3C]">
                          {formatCurrency(tx.amount || 0)}
                        </TableCell>
                        <TableCell className="text-center text-[11px] text-slate-500 font-mono">
                          {tx.created_at ? new Date(tx.created_at).toLocaleDateString("vi-VN") : "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700 font-semibold gap-1 px-2.5 shadow-none"
                            onClick={() => {
                              let targetUrl = "";
                              if (tx.type === "ASSET") {
                                targetUrl = `/assets?editId=${tx.id}`;
                              } else if (tx.type === "RESOURCE") {
                                targetUrl = `/user-resources?editId=${tx.id}`;
                              } else if (tx.type === "CONTRACT") {
                                targetUrl = `/contracts?editId=${tx.id}`;
                              } else if (tx.type === "PR") {
                                targetUrl = `/purchase-requests?search=${encodeURIComponent(tx.id)}`;
                              } else if (tx.type === "MAINTENANCE") {
                                targetUrl = `/assets?tab=maintenance`;
                              }
                              if (targetUrl) {
                                window.open(targetUrl, "_blank");
                              }
                            }}
                            title="Mở form chi tiết trên màn hình này"
                          >
                            <ExternalLink className="w-3 h-3" /> Mở Form
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-3 bg-slate-50 border-t">
            <Button variant="outline" onClick={() => setViewingLinkedItem(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Item Editor Restoration */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px] font-['Be_Vietnam_Pro'] px-6 py-6 border-none shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#1A6B3C]" />
              {editingItem ? "Sửa hạng mục" : "Thêm hạng mục mới"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5">
              <Label className="text-[10px] font-bold uppercase text-[#666]">
                Tên hạng mục *
              </Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label className="text-[10px] font-bold uppercase text-[#666]">
                  Nhóm cha
                </Label>
                <Select
                  value={parentCategory}
                  onValueChange={setParentCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn nhóm" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[250px]">
                    <SelectItem value="none">Không có</SelectItem>
                    {groupTree.map((g: any) => {
                      const indent = "\u00A0".repeat(g.depth * 3);
                      const prefix = g.depth > 0 ? "↳ " : "";
                      return (
                        <SelectItem key={g.id} value={g.name}>
                          {indent}{prefix}{g.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-[10px] font-bold uppercase text-[#666]">
                  Bộ phận
                </Label>
                <Select
                  value={departmentId?.toString() || "none"}
                  onValueChange={(v) =>
                    setDepartmentId(v === "none" ? null : parseInt(v))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Global</SelectItem>
                    {availableDepartments.map((d) => (
                      <SelectItem key={d.id} value={d.id.toString()}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label className="text-[10px] font-bold uppercase text-[#666]">
                  Dự toán (VNĐ) *
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={plannedAmount}
                  onChange={(e) => setPlannedAmount(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-bold uppercase text-[#666]">
                    Thực chi (VNĐ)
                  </Label>
                  {isEditingItemLinked && (
                    <span className="text-[10px] text-blue-600 font-semibold flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> Tự động ({linkedItemsCountMap[editingItem!.id].count})
                    </span>
                  )}
                </div>
                <Input
                  type="number"
                  min={0}
                  value={actualSpent}
                  disabled={isEditingItemLinked}
                  onChange={(e) => setActualSpent(e.target.value)}
                  className={
                    isEditingItemLinked
                      ? "bg-slate-50 text-slate-500 cursor-not-allowed"
                      : ""
                  }
                />
                {isEditingItemLinked ? (
                  <p className="text-[10px] text-slate-400 italic">
                    Được tính tự động từ {linkedItemsCountMap[editingItem!.id].count} bản ghi liên kết.
                  </p>
                ) : (
                  <p className="text-[10px] text-emerald-600 italic">
                    Chi phí phát sinh ngoài (cho phép nhập và cập nhật thủ công).
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-[10px] font-bold uppercase text-[#666]">
                Ghi chú / Diễn giải
              </Label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập ghi chú hoặc lý do chi phí..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => handleSave()} className="bg-[#1A6B3C]">
              Lưu dữ liệu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isExpiryDialogOpen} onOpenChange={setIsExpiryDialogOpen}>
        <DialogContent className="sm:max-w-[700px] font-['Be_Vietnam_Pro'] px-6 py-6 border-none shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              Cảnh báo tài nguyên hết hạn & cần gia hạn
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-slate-50/70">
                  <TableRow>
                    <TableHead className="w-[60px] text-center font-bold text-slate-800">STT</TableHead>
                    <TableHead className="font-bold text-slate-800">Tài nguyên</TableHead>
                    <TableHead className="font-bold text-slate-800 text-center">Ngày hết hạn</TableHead>
                    <TableHead className="font-bold text-slate-800 text-center">Thời gian còn lại</TableHead>
                    <TableHead className="font-bold text-slate-800 text-center">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiringResources.map((resource, idx) => (
                    <TableRow key={resource.id} className="hover:bg-slate-50/50">
                      <TableCell className="text-center font-medium text-slate-500">{idx + 1}</TableCell>
                      <TableCell className="font-semibold text-slate-700">{resource.resource_name}</TableCell>
                      <TableCell className="text-center text-slate-600 font-medium">
                        {new Date(resource.expiry_date).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className={cn("text-center font-bold", resource.isExpired ? "text-red-600" : "text-amber-600")}>
                        {resource.isExpired
                          ? `Quá hạn ${Math.abs(resource.days)} ngày`
                          : `Còn ${resource.days} ngày`}
                      </TableCell>
                      <TableCell className="text-center">
                        {resource.isExpired ? (
                          <Badge variant="destructive" className="font-bold uppercase text-[9px] px-2 py-0.5 shadow-none">
                            Hết hạn
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-bold uppercase text-[9px] px-2 py-0.5 shadow-none border-none">
                            Sắp hết hạn
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsExpiryDialogOpen(false)}>
              Bỏ qua
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              onClick={() => {
                setIsExpiryDialogOpen(false);
                window.location.href = "/user-resources";
              }}
            >
              Quản lý tài nguyên
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {createPortal(
        <div
          data-print-portal=""
          data-print-mode={printMode}
          className="hidden print:block"
        >
          <div className="print-paper">
            <RenderPrintReport isPreview={false} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
