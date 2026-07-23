import { useState, useEffect, useMemo } from "react";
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
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTitle,
  FullScreenDialogContent,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import {
  Search,
  Plus,
  Trash2,
  Edit,
  RefreshCw,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FilterX,
  FileSpreadsheet,
  ShieldOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { SaleOrderForm } from "./SaleOrderForm";
import * as XLSX from "xlsx";
import { usePermissions } from "@/hooks/usePermissions";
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
import { Check, ChevronsUpDown } from "lucide-react";

export interface SaleOrder {
  order_id: string;
  order_code: string;
  customer_id: string;
  order_date: string;
  status: string;
  total_amount: number;
  final_amount: number;
  notes: string;
  customer?: { customer_name: string };
}

export function SaleOrdersManager() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { can } = usePermissions();

  // Permission shortcuts
  const canView = can.viewSaleOrders();
  const canAdd = can.addSaleOrder();
  const canEdit = can.editSaleOrder();
  const canDelete = can.deleteSaleOrder();
  const canExport = can.exportSaleOrders();

  const [orders, setOrders] = useState<SaleOrder[]>([]);
  const [customers, setCustomers] = useState<
    { customer_id: string; customer_name: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [customerFilter, setCustomerFilter] = useState("ALL"); // NEW: customer dropdown
  const [customerDropOpen, setCustomerDropOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>({ key: "order_date", direction: "desc" });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [showDialog, setShowDialog] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SaleOrder | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  useEffect(() => {
    loadOrders();
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("sale_orders")
        .select(`*, customer:dim_customers(customer_name)`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      const formatted = (data || []).map((d) => ({
        ...d,
        customer: Array.isArray(d.customer) ? d.customer[0] : d.customer,
      }));
      setOrders(formatted as SaleOrder[]);
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    const { data } = await supabase
      .from("dim_customers")
      .select("customer_id, customer_name")
      .eq("inactive", false)
      .order("customer_name");
    setCustomers(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("saleOrders.confirmDelete"))) return;
    try {
      await supabase.from("sale_order_details").delete().eq("order_id", id);
      const { error } = await supabase
        .from("sale_orders")
        .delete()
        .eq("order_id", id);
      if (error) throw error;
      toast({
        title: t("common.success"),
        description: t("saleOrders.toastDeleted"),
      });
      loadOrders();
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat(t("common.language") === "vi" ? "vi-VN" : "en-US", {
      style: "currency",
      currency: "VND",
    }).format(amount || 0);

  const statusLabel = (s: string) => {
    switch (s) {
      case "DRAFT":
        return t("saleOrders.statusDraft");
      case "CONFIRMED":
        return t("saleOrders.statusConfirmed");
      case "DONE":
        return t("saleOrders.statusDone");
      default:
        return t("saleOrders.statusCancelled");
    }
  };

  const processedOrders = useMemo(() => {
    let result = [...orders];
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(
        (o) =>
          o.order_code?.toLowerCase().includes(lowerSearch) ||
          o.customer?.customer_name?.toLowerCase().includes(lowerSearch),
      );
    }
    if (statusFilter !== "ALL")
      result = result.filter((o) => o.status === statusFilter);
    if (customerFilter !== "ALL")
      result = result.filter((o) => o.customer_id === customerFilter);
    if (dateFrom)
      result = result.filter(
        (o) => new Date(o.order_date) >= new Date(dateFrom),
      );
    if (dateTo)
      result = result.filter((o) => new Date(o.order_date) <= new Date(dateTo));
    if (sortConfig) {
      result.sort((a, b) => {
        let aValue: any =
          sortConfig.key === "customer_name"
            ? a.customer?.customer_name || ""
            : a[sortConfig.key as keyof SaleOrder];
        let bValue: any =
          sortConfig.key === "customer_name"
            ? b.customer?.customer_name || ""
            : b[sortConfig.key as keyof SaleOrder];
        if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [
    orders,
    searchTerm,
    statusFilter,
    customerFilter,
    dateFrom,
    dateTo,
    sortConfig,
  ]);

  const totalPages = Math.ceil(processedOrders.length / pageSize);
  const paginatedOrders = processedOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const handleSort = (key: string) => {
    setSortConfig((prev) =>
      prev?.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" },
    );
  };

  // Export master only (current view)
  const handleExportMaster = () => {
    if (processedOrders.length === 0) {
      toast({ title: t("saleOrders.noDataToExport"), variant: "destructive" });
      return;
    }
    const exportData = processedOrders.map((o) => ({
      [t("saleOrders.columns.code")]: o.order_code,
      [t("saleOrders.columns.date")]: format(
        new Date(o.order_date),
        "dd/MM/yyyy",
      ),
      [t("saleOrders.columns.customer")]:
        o.customer?.customer_name || t("saleOrders.retailCustomer"),
      [t("saleOrders.columns.total")]: o.total_amount,
      "Sau CK & Thuế": o.final_amount,
      [t("saleOrders.columns.status")]: statusLabel(o.status),
      "Ghi chú": o.notes,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DonHang");
    XLSX.writeFile(
      wb,
      `DonHangBan_${format(new Date(), "ddMMyyyy_HHmm")}.xlsx`,
    );
    setExportMenuOpen(false);
  };

  // Export master + detail (with async DB fetch)
  const handleExportFull = async () => {
    if (processedOrders.length === 0) {
      toast({ title: t("saleOrders.noDataToExport"), variant: "destructive" });
      return;
    }
    setExportMenuOpen(false);
    toast({
      title: t("saleOrders.exportingFile"),
      description: t("saleOrders.exportingDesc"),
    });

    try {
      const orderIds = processedOrders.map((o) => o.order_id);
      const { data: details, error } = await supabase
        .from("sale_order_details")
        .select("*, sku:dim_products(sku_code, product_name)")
        .in("order_id", orderIds);
      if (error) throw error;

      // Build master sheet
      const masterData = processedOrders.map((o) => ({
        [t("saleOrders.columns.code")]: o.order_code,
        [t("saleOrders.columns.date")]: format(
          new Date(o.order_date),
          "dd/MM/yyyy",
        ),
        [t("saleOrders.columns.customer")]:
          o.customer?.customer_name || t("saleOrders.retailCustomer"),
        [t("saleOrders.columns.total")]: o.total_amount,
        "Sau CK & Thuế": o.final_amount,
        [t("saleOrders.columns.status")]: statusLabel(o.status),
        "Ghi chú": o.notes,
      }));

      // Build detail sheet
      const orderMap = Object.fromEntries(
        processedOrders.map((o) => [o.order_id, o]),
      );
      const detailData = (details || []).map((d) => {
        const order = orderMap[d.order_id];
        const sku = Array.isArray(d.sku) ? d.sku[0] : d.sku;
        return {
          [t("saleOrders.columns.code")]: order?.order_code || d.order_id,
          "Ngày lập": order
            ? format(new Date(order.order_date), "dd/MM/yyyy")
            : "",
          "Khách hàng": order?.customer?.customer_name || "",
          "Mã SP": sku?.sku_code || "",
          "Tên SP": sku?.product_name || d.description || "",
          SL: d.quantity,
          "Đơn giá": d.unit_price,
          "GG (%)": d.discount_rate || 0,
          "Tiền GG": d.discount_amount || 0,
          "VAT (%)": d.tax_rate || 0,
          "Tiền VAT": d.tax_amount || 0,
          "Thành tiền": d.total_amount,
          "Trạng thái HH": d.product_status || "",
          "Ghi chú dòng": d.description || "",
        };
      });

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(masterData),
        "Master",
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(detailData),
        "Chi tiết",
      );
      XLSX.writeFile(
        wb,
        `DonHangBan_Full_${format(new Date(), "ddMMyyyy_HHmm")}.xlsx`,
      );
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    }
  };

  // Export detail only
  const handleExportDetailOnly = async () => {
    if (processedOrders.length === 0) {
      toast({ title: t("saleOrders.noDataToExport"), variant: "destructive" });
      return;
    }
    setExportMenuOpen(false);
    toast({
      title: t("saleOrders.exportingFile"),
      description: t("saleOrders.exportingFile"),
    });
    try {
      const orderIds = processedOrders.map((o) => o.order_id);
      const { data: details, error } = await supabase
        .from("sale_order_details")
        .select("*, sku:dim_products(sku_code, product_name)")
        .in("order_id", orderIds);
      if (error) throw error;

      const orderMap = Object.fromEntries(
        processedOrders.map((o) => [o.order_id, o]),
      );
      const detailData = (details || []).map((d) => {
        const order = orderMap[d.order_id];
        const sku = Array.isArray(d.sku) ? d.sku[0] : d.sku;
        return {
          [t("saleOrders.columns.code")]: order?.order_code || d.order_id,
          "Mã SP": sku?.sku_code || "",
          "Tên SP": sku?.product_name || d.description || "",
          SL: d.quantity,
          "Đơn giá": d.unit_price,
          "GG (%)": d.discount_rate || 0,
          "Tiền GG": d.discount_amount || 0,
          "VAT (%)": d.tax_rate || 0,
          "Tiền VAT": d.tax_amount || 0,
          "Thành tiền": d.total_amount,
          "Trạng thái HH": d.product_status || "",
          "Ghi chú dòng": d.description || "",
        };
      });

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(detailData),
        "Chi tiết HH",
      );
      XLSX.writeFile(
        wb,
        `ChiTietHH_${format(new Date(), "ddMMyyyy_HHmm")}.xlsx`,
      );
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, customerFilter, dateFrom, dateTo]);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
        <ShieldOff className="h-12 w-12 text-muted-foreground opacity-40" />
        <h2 className="text-xl font-semibold text-muted-foreground">
          {t("saleOrders.noAccessTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("saleOrders.noAccessDesc", { permission: "sale_orders.view" })}
        </p>
      </div>
    );
  }

  const selectedCustomerName = customers.find(
    (c) => c.customer_id === customerFilter,
  )?.customer_name;

  return (
    <div className="space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A] animate-in fade-in duration-500">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">
              {t("saleOrders.title")}
            </h1>
            <p className="text-sm text-[#888] mt-1">
              {t("saleOrders.description")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {canExport && (
              <Popover open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-[#1A6B3C] text-[#1A6B3C] hover:bg-[#F0F7F3]"
                  >
                    <Download className="w-4 h-4 mr-2" />{" "}
                    {t("saleOrders.exportExcel")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-52 p-1" align="end">
                  <button
                    onClick={handleExportMaster}
                    className="flex items-center w-full px-3 py-2 text-sm rounded-md hover:bg-[#F0F7F3] gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#1A6B3C]" />
                    {t("saleOrders.exportMaster")}
                  </button>
                  <button
                    onClick={handleExportDetailOnly}
                    className="flex items-center w-full px-3 py-2 text-sm rounded-md hover:bg-[#F0F7F3] gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-orange-500" />
                    {t("saleOrders.exportDetail")}
                  </button>
                  <button
                    onClick={handleExportFull}
                    className="flex items-center w-full px-3 py-2 text-sm rounded-md hover:bg-[#F0F7F3] gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-blue-500" />
                    {t("saleOrders.exportFull")}
                  </button>
                </PopoverContent>
              </Popover>
            )}
            {canAdd && (
              <Button
                className="bg-[#1A6B3C] hover:bg-[#155730] text-white"
                onClick={() => {
                  setEditingOrder(null);
                  setShowDialog(true);
                }}
              >
                <Plus className="w-4 h-4 mr-2" /> {t("saleOrders.addBtn")}
              </Button>
            )}
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-lg border shadow-sm">
          {/* Search */}
          <div className="relative w-56">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#888]" />
            <Input
              placeholder={t("saleOrders.searchPlaceholder")}
              className="pl-9 bg-white border-[#E8E8E3] h-9 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Customer dropdown with search */}
          <div className="flex items-center gap-2 border-l pl-3 ml-1 border-[#E8E8E3]">
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">
              {t("saleOrders.filterCustomer")}
            </span>
            <Popover open={customerDropOpen} onOpenChange={setCustomerDropOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="h-9 min-w-[180px] max-w-[240px] font-normal text-sm justify-between truncate"
                >
                  <span className="truncate">
                    {selectedCustomerName || t("common.all")}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[280px] p-0" align="start">
                <Command>
                  <CommandInput
                    placeholder={t("saleOrders.searchCustomerPlaceholder")}
                  />
                  <CommandList>
                    <CommandEmpty>
                      {t("saleOrders.noCustomerFound")}
                    </CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="ALL"
                        onSelect={() => {
                          setCustomerFilter("ALL");
                          setCustomerDropOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            customerFilter === "ALL"
                              ? "opacity-100"
                              : "opacity-0",
                          )}
                        />
                        {t("saleOrders.allCustomers")}
                      </CommandItem>
                      {customers.map((c) => (
                        <CommandItem
                          key={c.customer_id}
                          value={c.customer_name}
                          onSelect={() => {
                            setCustomerFilter(c.customer_id);
                            setCustomerDropOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              customerFilter === c.customer_id
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          {c.customer_name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2 border-l pl-3 ml-1 border-[#E8E8E3]">
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">
              {t("saleOrders.filterStatus")}
            </span>
            <select
              className="h-9 px-3 text-sm rounded-md border border-[#E8E8E3] bg-white outline-none focus:border-[#1A6B3C]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">{t("common.all")}</option>
              <option value="DRAFT">{t("saleOrders.statusDraft")}</option>
              <option value="CONFIRMED">
                {t("saleOrders.statusConfirmed")}
              </option>
              <option value="DONE">{t("saleOrders.statusDone")}</option>
              <option value="CANCELLED">
                {t("saleOrders.statusCancelled")}
              </option>
            </select>
          </div>

          {/* Date range */}
          <div className="flex items-center gap-2 border-l pl-3 ml-1 border-[#E8E8E3]">
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">
              {t("saleOrders.filterDateFrom")}
            </span>
            <Input
              type="date"
              className="h-9 w-36 text-sm"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">
              {t("saleOrders.filterDateTo")}
            </span>
            <Input
              type="date"
              className="h-9 w-36 text-sm"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="text-[#888] hover:text-[#1A1A1A] ml-auto h-9"
            onClick={() => {
              setSearchTerm("");
              setStatusFilter("ALL");
              setCustomerFilter("ALL");
              setDateFrom("");
              setDateTo("");
            }}
          >
            <FilterX className="w-4 h-4 mr-2" /> {t("saleOrders.clearFilters")}
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm rounded-xl border overflow-hidden">
        <Table className="text-sm">
          <TableHeader className="bg-[#FAFBF9]">
            <TableRow className="hover:bg-transparent">
              <TableHead
                className="font-bold text-[#888] uppercase text-xs w-[120px] cursor-pointer hover:text-[#1A6B3C]"
                onClick={() => handleSort("order_code")}
              >
                {t("saleOrders.columns.code")}{" "}
                {sortConfig?.key === "order_code" && (
                  <ArrowUpDown className="inline w-3 h-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]"
                onClick={() => handleSort("order_date")}
              >
                {t("saleOrders.columns.date")}{" "}
                {sortConfig?.key === "order_date" && (
                  <ArrowUpDown className="inline w-3 h-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]"
                onClick={() => handleSort("customer_name")}
              >
                {t("saleOrders.columns.customer")}{" "}
                {sortConfig?.key === "customer_name" && (
                  <ArrowUpDown className="inline w-3 h-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="font-bold text-[#888] uppercase text-xs text-right cursor-pointer hover:text-[#1A6B3C]"
                onClick={() => handleSort("final_amount")}
              >
                {t("saleOrders.columns.total")}{" "}
                {sortConfig?.key === "final_amount" && (
                  <ArrowUpDown className="inline w-3 h-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]"
                onClick={() => handleSort("status")}
              >
                {t("saleOrders.columns.status")}{" "}
                {sortConfig?.key === "status" && (
                  <ArrowUpDown className="inline w-3 h-3 ml-1" />
                )}
              </TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs text-right">
                {t("saleOrders.columns.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-12 text-[#BBB]"
                >
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />
                  {t("saleOrders.loadingOrders")}
                </TableCell>
              </TableRow>
            ) : paginatedOrders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-12 text-[#888] italic"
                >
                  {t("saleOrders.noOrders")}
                </TableCell>
              </TableRow>
            ) : (
              paginatedOrders.map((order) => (
                <TableRow
                  key={order.order_id}
                  className="hover:bg-[#FAFBF9] transition-colors"
                >
                  <TableCell className="font-semibold text-[#1A6B3C]">
                    {order.order_code}
                  </TableCell>
                  <TableCell>
                    {format(new Date(order.order_date), "dd/MM/yyyy")}
                  </TableCell>
                  <TableCell className="font-medium text-[#333]">
                    {order.customer?.customer_name ||
                      t("saleOrders.retailCustomer")}
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold">
                    {formatCurrency(order.final_amount)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-semibold text-[10px] border-none px-2 py-0.5",
                        order.status === "CONFIRMED"
                          ? "bg-[#E8F5E9] text-[#1A6B3C]"
                          : order.status === "DONE"
                            ? "bg-[#E3F2FD] text-[#1565C0]"
                            : order.status === "CANCELLED"
                              ? "bg-[#FCE4EC] text-[#C0392B]"
                              : "bg-[#FFF8E1] text-[#D68910]",
                      )}
                    >
                      {statusLabel(order.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#1A6B3C]"
                          onClick={() => {
                            setEditingOrder(order);
                            setShowDialog(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(order.order_id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t">
            <div className="text-xs text-[#888]">
              {t("saleOrders.paginationText", {
                start: (currentPage - 1) * pageSize + 1,
                end: Math.min(currentPage * pageSize, processedOrders.length),
                total: processedOrders.length,
              })}
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center px-3 text-sm font-medium">
                {currentPage} / {totalPages}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <FullScreenDialogContent>
          <div className="bg-[#1A6B3C] p-3 sm:p-4 text-white flex justify-between items-center shrink-0">
            <DialogTitle className="text-lg font-bold">
              {editingOrder
                ? t("saleOrders.editOrderTitle", {
                    code: editingOrder.order_code,
                  })
                : t("saleOrders.createOrderTitle")}
            </DialogTitle>
            <button
              onClick={() => setShowDialog(false)}
              className="text-white/80 hover:text-white transition-colors p-1 rounded"
              aria-label={t("purchaseRequests.close")}
            >
              ✕
            </button>
          </div>
          <div className="p-0 flex-1 overflow-hidden bg-[#FAFBF9]">
            <SaleOrderForm
              orderId={editingOrder?.order_id}
              onClose={() => setShowDialog(false)}
              onSaved={() => {
                setShowDialog(false);
                loadOrders();
              }}
            />
          </div>
        </FullScreenDialogContent>
      </Dialog>
    </div>
  );
}
