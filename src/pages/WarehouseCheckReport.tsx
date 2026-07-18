
import { useState, useEffect, useMemo } from "react";
import {
    Card,
    CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Download, Filter, RefreshCw, Calendar as CalendarIcon, Box, Check, ChevronsUpDown } from "lucide-react";
import { exportToExcel } from "@/utils/tableExport";
import { format, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { X, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { PageHeader } from "@/components/ui/responsive-layout";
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
import { useTranslation } from "react-i18next";





interface AdvancedFilterState {
    mode: 'contains' | 'in' | 'not_in';
    keyword: string;
    selectedValues: string[];
}

const AdvancedColumnFilter = ({
    value,
    onChange,
    placeholder,
    options
}: {
    value: AdvancedFilterState,
    onChange: (val: AdvancedFilterState) => void,
    placeholder: string,
    options: string[]
}) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [listSearch, setListSearch] = useState("");

    const filteredOptions = options.filter(opt =>
        (opt || "").toLowerCase().includes(listSearch.toLowerCase())
    );

    const toggleValue = (val: string) => {
        const currentSet = new Set(value.selectedValues);
        if (currentSet.has(val)) currentSet.delete(val);
        else currentSet.add(val);
        onChange({ ...value, selectedValues: Array.from(currentSet) });
    };

    const selectAll = () => onChange({ ...value, selectedValues: options });
    const clearAll = () => onChange({ ...value, selectedValues: [] });

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className={`h-6 w-6 p-0 hover:bg-slate-200 ${value.keyword || value.selectedValues.length > 0 ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}>
                    <Filter className="h-3 w-3" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-3" align="start">
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="font-medium text-xs text-gray-500">{placeholder}</h4>
                        {/* Mode Toggler */}
                        <Select
                            value={value.mode}
                            onValueChange={(m: any) => onChange({ ...value, mode: m })}
                        >
                            <SelectTrigger className="h-7 w-[110px] text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="contains">{t('warehouseReport.filterMode.contains', 'Chứa')}</SelectItem>
                                <SelectItem value="in">{t('warehouseReport.filterMode.inList', 'Trong DS')}</SelectItem>
                                <SelectItem value="not_in">{t('warehouseReport.filterMode.notInList', 'Không trong DS')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {value.mode === 'contains' ? (
                        <div className="flex gap-1">
                            <Input
                                autoFocus
                                className="h-8 text-xs"
                                placeholder={`${t('common.search', 'Tìm kiếm')}...`}
                                value={value.keyword}
                                onChange={e => onChange({ ...value, keyword: e.target.value })}
                            />
                            {value.keyword && (
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onChange({ ...value, keyword: '' })}>
                                    <X className="h-3 w-3" />
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="flex gap-2">
                                <Input
                                    className="h-7 text-xs"
                                    placeholder={t('warehouseReport.filterMode.searchList', 'Tìm trong danh sách...')}
                                    value={listSearch}
                                    onChange={(e) => setListSearch(e.target.value)}
                                />
                                <div className="flex gap-1">
                                    <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={selectAll}>{t('common.all')}</Button>
                                    <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={clearAll}>{t('common.none')}</Button>
                                </div>
                            </div>
                            <div className="max-h-[200px] overflow-y-auto border rounded-md p-1 space-y-1">
                                {filteredOptions.map(opt => (
                                    <div
                                        key={opt}
                                        className="flex items-center space-x-2 p-1 hover:bg-slate-100 rounded cursor-pointer"
                                        onClick={() => toggleValue(opt)}
                                    >
                                        <div className={`w-4 h-4 border rounded flex items-center justify-center ${value.selectedValues.includes(opt) ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300'}`}>
                                            {value.selectedValues.includes(opt) && <Check className="w-3 h-3" />}
                                        </div>
                                        <span className="text-xs break-all">{opt || '(Trống)'}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
};

import { usePermissions } from "@/hooks/usePermissions";

export default function WarehouseCheckReport() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const { can } = usePermissions();

    const [loading, setLoading] = useState(true);
    const [scans, setScans] = useState<any[]>([]); // Use any for flexibility with join
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
    const [selectedChecker, setSelectedChecker] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [warehouses, setWarehouses] = useState<{ code: string, name: string }[]>([]);
    const [employees, setEmployees] = useState<{ id: string, full_name: string, user_id?: string }[]>([]);
    const [isExportSummary, setIsExportSummary] = useState(false);
    const [isFilterInitialized, setIsFilterInitialized] = useState(false);
    const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
    const [toDate, setToDate] = useState<Date | undefined>(undefined);
    const [openWarehouseCombo, setOpenWarehouseCombo] = useState(false);
    const [openCheckerCombo, setOpenCheckerCombo] = useState(false);

    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => {
            setCurrentUserId(data.user?.id || null);
        });
    }, []);

    // Fetch Data from Real Inventory Tables

    // Fetch Data from Real Inventory Tables
    // Fetch Data from Real Inventory Tables
    const fetchData = async () => {
        if (!currentUserId && !can.check) return; // Wait for user/permissions

        setLoading(true);
        try {
            // ... (fetch warehouses, employees)
            // Fetch Warehouses Master Data
            const { data: ws } = await supabase
                .from('inventory_warehouses')
                .select('code, name')
                .eq('is_active', true)
                .order('name');

            if (ws) setWarehouses(ws);

            // Fetch Employees for Checker Filter
            const { data: emps } = await supabase
                .from('employees')
                .select('id, full_name, user_id')
                .eq('employment_status', 'ACTIVE')
                .order('full_name');

            if (emps) setEmployees(emps);

            // Fetch items with Loop for ALL Data
            let allData: any[] = [];
            let from = 0;
            const FETCH_SIZE = 1000;

            while (true) {
                let query = supabase
                    .from('inventory_ticket_items')
                    .select(`
                        *,
                        inventory_tickets!inner (
                            warehouse,
                            status,
                            created_by,
                            employees (
                                id,
                                full_name
                            )
                        )
                    `)
                    .order('scanned_at', { ascending: false })
                    .order('id', { ascending: true }) // Stable sort
                    .range(from, from + FETCH_SIZE - 1);

                // Date Range Filter
                if (fromDate) {
                    query = query.gte('scanned_at', startOfDay(fromDate).toISOString());
                }
                if (toDate) {
                    query = query.lte('scanned_at', endOfDay(toDate).toISOString());
                }

                const { data, error } = await query;
                if (error) throw error;

                if (!data || data.length === 0) break;
                allData = [...allData, ...data];

                if (data.length < FETCH_SIZE) break;
                from += FETCH_SIZE;
            }

            const data = allData;


            // Create Map for fast Employee lookup
            const empMap = new Map<string, { full_name: string, id: string }>();
            if (emps) {
                emps.forEach((e: any) => empMap.set(e.id, { full_name: e.full_name, id: e.id }));
            }

            // Flatten data slightly for easier consumption
            const flatten = data?.map((item: any) => {
                // Resolve Actual Scanner Name
                // 1. Try to find employee by 'scanned_by' (which stores employee_id usually)
                let actualScannerName = 'N/A';
                let actualScannerId = '';

                if (item.scanned_by) {
                    const foundEmp = empMap.get(item.scanned_by);
                    if (foundEmp) {
                        actualScannerName = foundEmp.full_name;
                        actualScannerId = foundEmp.id;
                    } else {
                        // Fallback if scanned_by is set but not found in active employees list (e.g. inactive)
                        // Or if scanned_by stores a raw user_id instead of employee_id (depends on app logic)
                        // For now we assume scanned_by IS employee_id as per MobileTicket logic
                        actualScannerName = 'Unknown (' + item.scanned_by + ')';
                        actualScannerId = item.scanned_by;
                    }
                } else {
                    // Fallback to Ticket Owner if scanned_by is null (old data)
                    actualScannerName = item.inventory_tickets?.employees?.full_name || 'N/A';
                    actualScannerId = item.inventory_tickets?.employees?.id || '';
                }

                return {
                    id: item.id,
                    created_at: item.scanned_at || new Date().toISOString(), // Fallback
                    sku: item.sku,
                    product_name: item.product_name,
                    lot_no: item.lot_no,
                    scan_qty: item.quantity,
                    note: item.raw_content,
                    warehouse: item.inventory_tickets?.warehouse || 'Unknown',
                    status: item.inventory_tickets?.status,
                    user_id: item.inventory_tickets?.created_by || 'system',
                    checker_name: actualScannerName,
                    checker_id: actualScannerId
                };
            }) || [];

            setScans(flatten);

            // If user is restricted, set their name in the filter UI automatically
            // REMOVED: Since we now allow everyone to view all data
            // if (!canViewAll && currentUserId) { ... }
            // Find employee ID for current user... might involve looking up profile vs employee table linkage
            // The current checker filter users employees.id. 
            // We assume employees.id == auth.users.id OR employees table is linked.
            // In flatten logic: checker_id comes from inventory_tickets.employees.id.
            // We will assume for now detailed linkage is handled by the join.
            // We won't force-set UI state here to avoid confusion, but specific data is filtered.


        } catch (error: any) {
            console.error("Fetch error", error);
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentUserId) {
            fetchData();
        }
    }, [currentUserId, can]); // Re-run when user or permissions loaded

    // Default Filter Logic: Set Checker filter to current user if they are an employee
    useEffect(() => {
        if (!isFilterInitialized && currentUserId && employees.length > 0) {
            const myEmployeeProfile = employees.find(e => e.user_id === currentUserId);
            if (myEmployeeProfile) {
                setSelectedChecker(myEmployeeProfile.id);
            }
            setIsFilterInitialized(true);
        }
    }, [currentUserId, employees, isFilterInitialized]);

    // Filter Logic
    // Helper to get warehouse name
    const getWarehouseName = (code: string) => {
        const found = warehouses.find(w => w.code === code);
        return found ? found.name : code;
    };

    // Filter Logic
    const [detailFilters, setDetailFilters] = useState<Record<string, AdvancedFilterState>>({
        warehouse: { mode: 'contains', keyword: '', selectedValues: [] },
        sku: { mode: 'contains', keyword: '', selectedValues: [] },
        product_name: { mode: 'contains', keyword: '', selectedValues: [] },
        lot_no: { mode: 'contains', keyword: '', selectedValues: [] },
        checker: { mode: 'contains', keyword: '', selectedValues: [] }
    });

    // Helper to extract unique options for a column
    const getUniqueOptions = (key: string) => {
        const unique = new Set(scans.map(s => {
            if (key === 'checker') return s.checker_name;
            if (key === 'warehouse') return getWarehouseName(s.warehouse); // Filter by name not code for UI matching
            return s[key];
        }));
        return Array.from(unique).filter(Boolean).sort();
    };

    // Helper check advanced match
    const checkAdvancedMatch = (itemValue: string, filter: AdvancedFilterState) => {
        const val = String(itemValue || '').toLowerCase();

        if (filter.mode === 'in') {
            return filter.selectedValues.length === 0 || filter.selectedValues.some(v => String(v).toLowerCase() === val);
        }
        if (filter.mode === 'not_in') {
            return filter.selectedValues.length === 0 || !filter.selectedValues.some(v => String(v).toLowerCase() === val);
        }
        // contains
        return val.includes(filter.keyword.toLowerCase());
    };

    const filteredScans = useMemo(() => {
        return scans.filter(s => {
            const matchWarehouse = selectedWarehouse === 'all' || s.warehouse === selectedWarehouse;
            const matchChecker = selectedChecker === 'all' || s.checker_id === selectedChecker;
            const matchSearch = searchTerm === '' ||
                s.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.lot_no?.toLowerCase().includes(searchTerm.toLowerCase());

            // Detail specific filters
            // Note: For warehouse column filter, we compare against name because options are names
            const matchDetWarehouse = checkAdvancedMatch(getWarehouseName(s.warehouse), detailFilters.warehouse);
            const matchDetSku = checkAdvancedMatch(s.sku, detailFilters.sku);
            const matchDetName = checkAdvancedMatch(s.product_name, detailFilters.product_name);
            const matchDetLot = checkAdvancedMatch(s.lot_no, detailFilters.lot_no);
            const matchDetChecker = checkAdvancedMatch(s.checker_name, detailFilters.checker);

            return matchWarehouse && matchChecker && matchSearch && matchDetWarehouse && matchDetSku && matchDetName && matchDetLot && matchDetChecker;
        });
    }, [scans, selectedWarehouse, selectedChecker, searchTerm, detailFilters]);

    // Filter State for Summary
    const [summaryFilters, setSummaryFilters] = useState<Record<string, AdvancedFilterState>>({
        warehouse: { mode: 'contains', keyword: '', selectedValues: [] },
        sku: { mode: 'contains', keyword: '', selectedValues: [] },
        product_name: { mode: 'contains', keyword: '', selectedValues: [] },
        lot_no: { mode: 'contains', keyword: '', selectedValues: [] }
    });





    // Calculate Summary Data Grouped by Warehouse + SKU + Lot + Date
    const summaryData = useMemo(() => {
        const groups: Record<string, any> = {};

        filteredScans.forEach(scan => {
            const dateStr = new Date(scan.created_at).toLocaleDateString('vi-VN');
            const key = `${scan.warehouse}|${scan.sku}|${scan.lot_no}|${dateStr}`;

            if (!groups[key]) {
                groups[key] = {
                    date: dateStr,
                    warehouse: scan.warehouse,
                    sku: scan.sku,
                    product_name: scan.product_name,
                    lot_no: scan.lot_no,
                    total_qty: 0,
                    scan_count: 0
                };
            }
            groups[key].total_qty += (Number(scan.scan_qty) || 0);
            groups[key].scan_count += 1;
        });

        return Object.values(groups).sort((a: any, b: any) => {
            return a.warehouse.localeCompare(b.warehouse) || a.sku.localeCompare(b.sku);
        });
    }, [filteredScans]);

    // Helper to extract unique options for summary columns
    const getSummaryUniqueOptions = (key: string) => {
        const unique = new Set(summaryData.map((s: any) => {
            if (key === 'warehouse') return getWarehouseName(s.warehouse);
            return s[key];
        }));
        return Array.from(unique).filter(Boolean).sort();
    };

    // Filter Summary Data
    const filteredSummaryData = useMemo(() => {
        return summaryData.filter((item: any) => {
            const matchWarehouse = checkAdvancedMatch(getWarehouseName(item.warehouse), summaryFilters.warehouse);
            const matchSku = checkAdvancedMatch(item.sku, summaryFilters.sku);
            const matchName = checkAdvancedMatch(item.product_name, summaryFilters.product_name);
            const matchLot = checkAdvancedMatch(item.lot_no, summaryFilters.lot_no);

            return matchWarehouse && matchSku && matchName && matchLot;
        });
    }, [summaryData, summaryFilters]);

    // Pagination State
    const [summaryPage, setSummaryPage] = useState(1);
    const [summaryPageSize] = useState(50);
    const [detailPage, setDetailPage] = useState(1);
    const [detailPageSize] = useState(50);

    // Reset pagination when filters change
    useEffect(() => {
        setSummaryPage(1);
    }, [summaryFilters]);

    useEffect(() => {
        setDetailPage(1);
    }, [filteredScans.length]);

    // Paginated Data
    const paginatedSummary = useMemo(() => {
        const start = (summaryPage - 1) * summaryPageSize;
        return filteredSummaryData.slice(start, start + summaryPageSize);
    }, [filteredSummaryData, summaryPage, summaryPageSize]);

    const paginatedDetails = useMemo(() => {
        const start = (detailPage - 1) * detailPageSize;
        return filteredScans.slice(start, start + detailPageSize);
    }, [filteredScans, detailPage, detailPageSize]);

    // Bulk Delete State
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    // Toggle Select All
    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            // Select all visible items in DETAIL tab (filteredScans)
            const allIds = new Set(filteredScans.map(s => s.id));
            setSelectedIds(allIds);
        } else {
            setSelectedIds(new Set());
        }
    };

    // Toggle Single Row
    const toggleSelectRow = (id: string, checked: boolean) => {
        const newSet = new Set(selectedIds);
        if (checked) {
            newSet.add(id);
        } else {
            newSet.delete(id);
        }
        setSelectedIds(newSet);
    };

    // Handle Bulk Delete
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0) return;
        setLoading(true);
        try {
            // Check permission again just in case (though UI should hide it)
            if (!can.check("mobile_scanner.delete")) {
                throw new Error(t('mobileTicket.permissionDeleteError', 'Bạn không có quyền xóa phiếu kiểm kê.'));
            }

            const { error } = await supabase
                .from('inventory_tickets')
                .delete()
                .in('id', Array.from(selectedIds));

            if (error) throw error;

            toast({ title: t('warehouseReport.deleteConfirmTitle', 'Đã xóa thành công'), description: t('mobileTicket.deleteSuccessDesc', { count: selectedIds.size }) });
            setSelectedIds(new Set());
            setIsDeleteDialogOpen(false);
            fetchData(); // Reload data
        } catch (error: any) {
            console.error("Delete error", error);
            toast({ title: t('common.error'), description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
            <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
                <PageHeader
                    title={t('warehouseReport.title')}
                    description={t('warehouseReport.description')}
                    breadcrumbs={[
                        { label: t('warehouseReport.breadcrumbs.home'), href: "/" },
                        { label: t('warehouseReport.breadcrumbs.report'), href: "/warehouse/report" }
                    ]}
                    actions={
                        <div className="flex items-center gap-2">
                            <div className="flex items-center space-x-2 mr-2">
                                <Checkbox
                                    id="export-mode"
                                    checked={isExportSummary}
                                    onCheckedChange={(checked) => setIsExportSummary(checked as boolean)}
                                />
                                <Label htmlFor="export-mode" className="text-sm cursor-pointer whitespace-nowrap">{t('warehouseReport.exportSummary')}</Label>
                            </div>

                            {selectedIds.size > 0 && can.check("mobile_scanner.delete") && (
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => setIsDeleteDialogOpen(true)}
                                    className="gap-2"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    <span className="hidden sm:inline">{t('common.delete')} ({selectedIds.size})</span>
                                </Button>
                            )}

                            <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} className="gap-2">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                <span className="hidden sm:inline">{t('warehouseReport.reloadBtn')}</span>
                            </Button>
                            <Button
                                variant="default"
                                size="sm"
                                disabled={loading || scans.length === 0}
                                className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => {
                                    if (isExportSummary) {
                                        const groups: Record<string, any> = {};
                                        filteredScans.forEach(item => {
                                            const dateStr = new Date(item.created_at).toLocaleDateString('vi-VN');
                                            const key = `${item.warehouse}|${item.sku}|${item.product_name}|${item.lot_no}|${dateStr}`;
                                            if (!groups[key]) {
                                                groups[key] = {
                                                    date: dateStr,
                                                    warehouse: item.warehouse,
                                                    sku: item.sku,
                                                    product_name: item.product_name,
                                                    lot_no: item.lot_no,
                                                    total_qty: 0
                                                };
                                            }
                                            groups[key].total_qty += (Number(item.scan_qty) || 0);
                                        });

                                        const summaryExport = Object.values(groups).map((item, idx) => ({
                                            STT: idx + 1,
                                            'Ngày': item.date,
                                            'Kho hàng': getWarehouseName(item.warehouse),
                                            'Mã SKU': item.sku,
                                            'Tên sản phẩm': item.product_name,
                                            'Lot No': item.lot_no,
                                            'Tổng số lượng': item.total_qty
                                        }));

                                        exportToExcel(summaryExport, { filename: 'Bao_Cao_Tong_Hop_Theo_Ma' });
                                        toast({ title: t('warehouseReport.toastExportSummary') });
                                    } else {
                                        const detailExport = filteredScans.map((item, idx) => ({
                                            STT: idx + 1,
                                            'Thời gian': new Date(item.created_at).toLocaleString('vi-VN'),
                                            'Kho hàng': getWarehouseName(item.warehouse),
                                            'NV Kiểm kho': item.checker_name,
                                            'Mã SKU': item.sku,
                                            'Tên sản phẩm': item.product_name,
                                            'Lot No': item.lot_no,
                                            'SL Quét': item.scan_qty,
                                            'Ghi chú': item.note
                                        }));
                                        exportToExcel(detailExport, { filename: 'Bao_Cao_Chi_Tiet_Kiem_Ke' });
                                        toast({ title: t('warehouseReport.toastExportDetail') });
                                    }
                                }}
                            >
                                <Download className="w-4 h-4" />
                                <span className="hidden sm:inline">{t('warehouseReport.exportExcel')}</span>
                            </Button>
                        </div>
                    }
                />
            </div>

            <div className="page-body flex-1 overflow-y-auto p-6">
                <div className="w-full space-y-6">

            <Card className="bg-blue-50/50 border-blue-100">
                <CardContent className="p-4 flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">{t('warehouseReport.filterTitle')}</span>
                    </div>

                    {/* Warehouse Combobox */}
                    <Popover open={openWarehouseCombo} onOpenChange={setOpenWarehouseCombo}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={openWarehouseCombo}
                                className="w-[200px] justify-between bg-white border-blue-200"
                            >
                                {selectedWarehouse === 'all'
                                    ? t('warehouseReport.selectWarehouse')
                                    : warehouses.find((w) => w.code === selectedWarehouse)?.name || selectedWarehouse}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[200px] p-0">
                            <Command>
                                <CommandInput placeholder="Tìm kho..." />
                                <CommandList>
                                    <CommandEmpty>Không tìm thấy kho.</CommandEmpty>
                                    <CommandGroup>
                                        <CommandItem
                                            value="all"
                                            onSelect={() => {
                                                setSelectedWarehouse("all");
                                                setOpenWarehouseCombo(false);
                                            }}
                                        >
                                            <Check
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    selectedWarehouse === "all" ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {t('warehouseReport.selectWarehouse')}
                                        </CommandItem>
                                        {warehouses.map((w) => (
                                            <CommandItem
                                                key={w.code}
                                                value={w.name} // Search by Name
                                                onSelect={() => {
                                                    setSelectedWarehouse(w.code);
                                                    setOpenWarehouseCombo(false);
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        selectedWarehouse === w.code ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {w.name}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    {/* Checker Combobox */}
                    <Popover open={openCheckerCombo} onOpenChange={setOpenCheckerCombo}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={openCheckerCombo}
                                className="w-[200px] justify-between bg-white border-blue-200"
                            >
                                {selectedChecker === 'all'
                                    ? t('warehouseReport.selectChecker')
                                    : employees.find((e) => e.id === selectedChecker)?.full_name || "Nhân viên..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[200px] p-0">
                            <Command>
                                <CommandInput placeholder="Tìm nhân viên..." />
                                <CommandList>
                                    <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                                    <CommandGroup>
                                        <CommandItem
                                            value="all"
                                            onSelect={() => {
                                                setSelectedChecker("all");
                                                setOpenCheckerCombo(false);
                                            }}
                                        >
                                            <Check
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    selectedChecker === "all" ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {t('warehouseReport.selectChecker')}
                                        </CommandItem>
                                        {employees.map((e) => (
                                            <CommandItem
                                                key={e.id}
                                                value={e.full_name}
                                                onSelect={() => {
                                                    setSelectedChecker(e.id);
                                                    setOpenCheckerCombo(false);
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        selectedChecker === e.id ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {e.full_name}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    <div className="flex items-center gap-2">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-[140px] justify-start text-left font-normal border-blue-200 bg-white",
                                        !fromDate && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {fromDate ? format(fromDate, "dd/MM/yyyy") : <span>{t('warehouseReport.dateFrom')}</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={fromDate}
                                    onSelect={setFromDate}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>

                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-[140px] justify-start text-left font-normal border-blue-200 bg-white",
                                        !toDate && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {toDate ? format(toDate, "dd/MM/yyyy") : <span>{t('warehouseReport.dateTo')}</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={toDate}
                                    onSelect={setToDate}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>

                        {/* Clear Date Filter Button */}
                        {(fromDate || toDate) && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-gray-500 hover:text-red-500"
                                onClick={() => { setFromDate(undefined); setToDate(undefined); }}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[300px]">
                        <Input
                            placeholder={t('warehouseReport.searchPlaceholder')}
                            className="bg-white border-blue-200 pl-9"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Filter className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                </CardContent>
            </Card>

            <Tabs defaultValue="summary" className="w-full">
                <TabsList className="bg-gray-100 p-1">
                    <TabsTrigger value="summary" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        {t('warehouseReport.tabs.summary', { count: filteredSummaryData.length })}
                    </TabsTrigger>
                    <TabsTrigger value="detail" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        {t('warehouseReport.tabs.detail', { count: filteredScans.length })}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-50/50">
                                        <TableHead className="w-[50px] text-center">{t('warehouseReport.columns.stt')}</TableHead>
                                        <TableHead className="w-[100px]">{t('warehouseReport.columns.date')}</TableHead>
                                        <TableHead className="w-[180px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.warehouse')}
                                                <AdvancedColumnFilter
                                                    value={summaryFilters.warehouse}
                                                    onChange={v => setSummaryFilters(prev => ({ ...prev, warehouse: v }))}
                                                    placeholder="Lọc kho"
                                                    options={getSummaryUniqueOptions('warehouse')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[150px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.sku')}
                                                <AdvancedColumnFilter
                                                    value={summaryFilters.sku}
                                                    onChange={v => setSummaryFilters(prev => ({ ...prev, sku: v }))}
                                                    placeholder="Lọc SKU"
                                                    options={getSummaryUniqueOptions('sku')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead>
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.product')}
                                                <AdvancedColumnFilter
                                                    value={summaryFilters.product_name}
                                                    onChange={v => setSummaryFilters(prev => ({ ...prev, product_name: v }))}
                                                    placeholder="Lọc tên"
                                                    options={getSummaryUniqueOptions('product_name')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[120px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.lot')}
                                                <AdvancedColumnFilter
                                                    value={summaryFilters.lot_no}
                                                    onChange={v => setSummaryFilters(prev => ({ ...prev, lot_no: v }))}
                                                    placeholder="Lọc Lot"
                                                    options={getSummaryUniqueOptions('lot_no')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="text-right w-[120px]">{t('warehouseReport.columns.totalQty')}</TableHead>
                                        <TableHead className="text-right w-[100px]">{t('warehouseReport.columns.scanCount')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedSummary.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-12 text-gray-500">
                                                <Box className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                                                <p>{t('warehouseReport.noData')}</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedSummary.map((item, idx) => (
                                            <TableRow key={`${item.warehouse}-${item.sku}-${item.lot_no}-${idx}`} className="hover:bg-gray-50">
                                                <TableCell className="text-center text-gray-400 font-mono text-xs">
                                                    {(summaryPage - 1) * summaryPageSize + idx + 1}
                                                </TableCell>
                                                <TableCell className="text-sm text-gray-600">{item.date}</TableCell>
                                                <TableCell className="font-medium text-sm text-gray-700">{getWarehouseName(item.warehouse)}</TableCell>
                                                <TableCell className="font-mono text-xs font-semibold text-blue-700">{item.sku}</TableCell>
                                                <TableCell className="text-sm">{item.product_name}</TableCell>
                                                <TableCell className="font-mono text-xs">{item.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-blue-600 bg-blue-50/30">
                                                    {item.total_qty.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-gray-600">{item.scan_count}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                                <tfoot className="bg-zinc-100 font-bold text-zinc-700 border-t">
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-right pr-4 uppercase text-xs tracking-wider">{t('warehouseReport.totalAll')}</TableCell>
                                        <TableCell className="text-right text-blue-700 text-lg">
                                            {filteredSummaryData.reduce((sum: number, i: any) => sum + i.total_qty, 0).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {filteredSummaryData.reduce((sum: number, i: any) => sum + i.scan_count, 0)}
                                        </TableCell>
                                    </TableRow>
                                </tfoot>
                            </Table>
                        </CardContent>
                    </Card>

                    <div className="mt-4">
                        <PaginationControls
                            currentPage={summaryPage}
                            totalPages={Math.ceil(filteredSummaryData.length / summaryPageSize)}
                            itemsPerPage={summaryPageSize}
                            totalItems={filteredSummaryData.length}
                            label={t('common.records', { defaultValue: 'records' })}
                            onPageChange={setSummaryPage}
                        />
                    </div>
                </TabsContent>

                <TabsContent value="detail" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-50/50">
                                        <TableHead className="w-[40px] pl-4">
                                            <Checkbox
                                                checked={filteredScans.length > 0 && selectedIds.size === filteredScans.length}
                                                onCheckedChange={toggleSelectAll}
                                            />
                                        </TableHead>
                                        <TableHead className="w-[50px] text-center">{t('warehouseReport.columns.stt')}</TableHead>
                                        <TableHead className="w-[120px]">{t('warehouseReport.columns.time')}</TableHead>
                                        <TableHead className="w-[150px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.warehouse')}
                                                <AdvancedColumnFilter
                                                    value={detailFilters.warehouse}
                                                    onChange={v => setDetailFilters(prev => ({ ...prev, warehouse: v }))}
                                                    placeholder={t('warehouseReport.filters.warehouse')}
                                                    options={getUniqueOptions('warehouse')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[150px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.checker')}
                                                <AdvancedColumnFilter
                                                    value={detailFilters.checker}
                                                    onChange={v => setDetailFilters(prev => ({ ...prev, checker: v }))}
                                                    placeholder={t('warehouseReport.filters.checker')}
                                                    options={getUniqueOptions('checker')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[140px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.sku')}
                                                <AdvancedColumnFilter
                                                    value={detailFilters.sku}
                                                    onChange={v => setDetailFilters(prev => ({ ...prev, sku: v }))}
                                                    placeholder={t('warehouseReport.filters.sku')}
                                                    options={getUniqueOptions('sku')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead>
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.product')}
                                                <AdvancedColumnFilter
                                                    value={detailFilters.product_name}
                                                    onChange={v => setDetailFilters(prev => ({ ...prev, product_name: v }))}
                                                    placeholder={t('warehouseReport.filters.product')}
                                                    options={getUniqueOptions('product_name')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[100px]">
                                            <div className="flex items-center gap-1">
                                                {t('warehouseReport.columns.lot')}
                                                <AdvancedColumnFilter
                                                    value={detailFilters.lot_no}
                                                    onChange={v => setDetailFilters(prev => ({ ...prev, lot_no: v }))}
                                                    placeholder={t('warehouseReport.filters.lot')}
                                                    options={getUniqueOptions('lot_no')}
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="text-right w-[100px]">{t('warehouseReport.columns.scanQty')}</TableHead>
                                        <TableHead className="w-[150px]">{t('warehouseReport.columns.note')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedDetails.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="text-center py-12 text-gray-500">
                                                <p>{t('warehouseReport.noData')}</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedDetails.map((scan, idx) => (
                                            <TableRow key={scan.id} className="hover:bg-gray-50">
                                                <TableCell className="w-[40px] pl-4">
                                                    <Checkbox
                                                        checked={selectedIds.has(scan.id)}
                                                        onCheckedChange={(c) => toggleSelectRow(scan.id, !!c)}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-center text-gray-400 font-mono text-xs">
                                                    {(detailPage - 1) * detailPageSize + idx + 1}
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs font-medium text-gray-700">
                                                            {new Date(scan.created_at).toLocaleDateString('vi-VN')}
                                                        </span>
                                                        <span className="text-[10px] text-gray-400">
                                                            {new Date(scan.created_at).toLocaleTimeString('vi-VN')}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-gray-700">{getWarehouseName(scan.warehouse)}</TableCell>
                                                <TableCell className="text-xs font-medium text-purple-700">{scan.checker_name}</TableCell>
                                                <TableCell className="font-mono text-xs text-blue-700">{scan.sku}</TableCell>
                                                <TableCell className="max-w-[200px] truncate text-xs font-medium" title={scan.product_name}>{scan.product_name}</TableCell>
                                                <TableCell className="font-mono text-xs text-gray-500">{scan.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-xs text-gray-900">{scan.scan_qty}</TableCell>
                                                <TableCell className="max-w-[150px] truncate text-xs text-gray-400 italic">
                                                    {scan.note || '-'}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <div className="mt-4">
                        <PaginationControls
                            currentPage={detailPage}
                            totalPages={Math.ceil(filteredScans.length / detailPageSize)}
                            itemsPerPage={detailPageSize}
                            totalItems={filteredScans.length}
                            label={t('warehouseReport.columns.scanCount')}
                            onPageChange={setDetailPage}
                        />
                    </div>
                </TabsContent>
            </Tabs>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('warehouseReport.deleteConfirmTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('warehouseReport.deleteConfirmDesc', { count: selectedIds.size })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleBulkDelete} className="bg-red-600 hover:bg-red-700">
                            {t('common.delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
                </div>
            </div>
        </div>
    );
}
