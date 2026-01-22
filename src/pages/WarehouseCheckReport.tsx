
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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Download, Filter, RefreshCw, Calendar, Box } from "lucide-react";
import { exportToExcel } from "@/utils/tableExport";
import { PaginationControls } from "@/components/ui/pagination-controls";

import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";

interface ScanRecord {
    id: string;
    created_at: string;
    user_id: string;
    warehouse: string;
    sku: string;
    product_name: string;
    lot_no: string;
    scan_qty: number;
    note: string;
    user_email?: string; // Loaded via join if possible, or separate fetch
}

const ColumnFilter = ({ value, onChange, placeholder }: { value: string, onChange: (val: string) => void, placeholder: string }) => {
    const [open, setOpen] = useState(false);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className={`h-6 w-6 p-0 hover:bg-slate-200 ${value ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}>
                    <Filter className="h-3 w-3" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-60 p-2" align="start">
                <div className="space-y-2">
                    <h4 className="font-medium text-xs text-gray-500">{placeholder}</h4>
                    <div className="flex gap-1">
                        <Input
                            autoFocus
                            className="h-8 text-xs"
                            placeholder={placeholder}
                            value={value}
                            onChange={e => onChange(e.target.value)}
                        />
                        {value && (
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onChange('')}>
                                <X className="h-3 w-3" />
                            </Button>
                        )}
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default function WarehouseCheckReport() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [scans, setScans] = useState<any[]>([]); // Use any for flexibility with join
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [warehouses, setWarehouses] = useState<{ code: string, name: string }[]>([]);

    // Fetch Data from Real Inventory Tables
    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch Warehouses Master Data
            const { data: ws } = await supabase
                .from('inventory_warehouses')
                .select('code, name')
                .eq('is_active', true)
                .order('name');

            if (ws) {
                setWarehouses(ws); // Store full objects {code, name}
            }
            const warehouseList = ws || [];

            // Fetch items with ticket info to get Warehouse
            const { data, error } = await supabase
                .from('inventory_ticket_items')
                .select(`
                    *,
                    inventory_tickets (
                        warehouse,
                        status,
                        created_by
                    )
                `)
                .order('scanned_at', { ascending: false });

            if (error) throw error;

            // Flatten data slightly for easier consumption
            const flatten = data?.map((item: any) => ({
                id: item.id,
                created_at: item.scanned_at || new Date().toISOString(), // Fallback
                sku: item.sku,
                product_name: item.product_name,
                lot_no: item.lot_no,
                scan_qty: item.quantity,
                note: item.raw_content,
                warehouse: item.inventory_tickets?.warehouse || 'Unknown',
                status: item.inventory_tickets?.status,
                user_id: item.inventory_tickets?.created_by || 'system'
            })) || [];

            setScans(flatten);

        } catch (error: any) {
            console.error("Fetch error", error);
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Filter Logic
    const [detailFilters, setDetailFilters] = useState({
        warehouse: '',
        sku: '',
        product_name: '',
        lot_no: ''
    });

    const filteredScans = useMemo(() => {
        return scans.filter(s => {
            const matchWarehouse = selectedWarehouse === 'all' || s.warehouse === selectedWarehouse;
            const matchSearch = searchTerm === '' ||
                s.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.lot_no?.toLowerCase().includes(searchTerm.toLowerCase());

            // Detail specific filters
            const matchDetWarehouse = s.warehouse.toLowerCase().includes(detailFilters.warehouse.toLowerCase());
            const matchDetSku = s.sku.toLowerCase().includes(detailFilters.sku.toLowerCase());
            const matchDetName = s.product_name.toLowerCase().includes(detailFilters.product_name.toLowerCase());
            const matchDetLot = s.lot_no.toLowerCase().includes(detailFilters.lot_no.toLowerCase());

            return matchWarehouse && matchSearch && matchDetWarehouse && matchDetSku && matchDetName && matchDetLot;
        });
    }, [scans, selectedWarehouse, searchTerm, detailFilters]);

    // Filter State for Summary
    const [summaryFilters, setSummaryFilters] = useState({
        warehouse: '',
        sku: '',
        product_name: '',
        lot_no: ''
    });



    // Helper to get warehouse name
    const getWarehouseName = (code: string) => {
        const found = warehouses.find(w => w.code === code);
        return found ? found.name : code;
    };

    // Calculate Summary Data Grouped by Warehouse + SKU + Lot
    const summaryData = useMemo(() => {
        const groups: Record<string, any> = {};

        filteredScans.forEach(scan => {
            const key = `${scan.warehouse}|${scan.sku}|${scan.lot_no}`;
            if (!groups[key]) {
                groups[key] = {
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

    // Pagination State
    const [summaryPage, setSummaryPage] = useState(1);
    const [summaryPageSize, setSummaryPageSize] = useState(50);
    const [detailPage, setDetailPage] = useState(1);
    const [detailPageSize, setDetailPageSize] = useState(50);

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
        return summaryData.slice(start, start + summaryPageSize);
    }, [summaryData, summaryPage, summaryPageSize]);

    const paginatedDetails = useMemo(() => {
        const start = (detailPage - 1) * detailPageSize;
        return filteredScans.slice(start, start + detailPageSize);
    }, [filteredScans, detailPage, detailPageSize]);

    // ... (rest of filtering/export logic) ...

    return (
        <div className="space-y-6 p-6 pb-16 container max-w-[1400px]">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
                        <Box className="w-6 h-6 text-blue-600" />
                        Báo cáo kiểm kê kho
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Tổng hợp số liệu từ các phiếu kiểm kê mobile
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button variant="outline" onClick={fetchData} disabled={loading} className="gap-2">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                        Tải lại
                    </Button>
                    <Button
                        variant="default"
                        disabled={loading || scans.length === 0}
                        className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => {
                            // Implement export logic (reusing Utils.exportToExcel)
                            const exportData = summaryData.map((item, idx) => ({
                                STT: idx + 1,
                                'Kho hàng': getWarehouseName(item.warehouse),
                                'Mã SKU': item.sku,
                                'Tên sản phẩm': item.product_name,
                                'Lot No': item.lot_no,
                                'Tổng SL': item.total_qty,
                                'Số lần quét': item.scan_count
                            }));
                            exportToExcel(exportData, { filename: 'Bao_Cao_Tong_Hop_Kiem_Ke' });
                            toast({ title: "Đã xuất file Excel" });
                        }}
                    >
                        <Download className="w-4 h-4" />
                        Xuất Excel
                    </Button>
                </div>
            </div>

            <Card className="bg-blue-50/50 border-blue-100">
                <CardContent className="p-4 flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Bộ lọc:</span>
                    </div>

                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger className="w-[220px] bg-white border-blue-200">
                            <SelectValue placeholder="Chọn kho hàng" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tất cả kho</SelectItem>
                            {warehouses.map(w => (
                                <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="relative flex-1 min-w-[300px]">
                        <Input
                            placeholder="Tìm kiếm theo Mã SP, Tên SP hoặc Lot No..."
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
                        Tổng hợp ({summaryData.length})
                    </TabsTrigger>
                    <TabsTrigger value="detail" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        Chi tiết lượt quét ({filteredScans.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-50/50">
                                        <TableHead className="w-[50px] text-center">STT</TableHead>
                                        <TableHead className="w-[180px]">Kho hàng</TableHead>
                                        <TableHead className="w-[150px]">Mã SKU</TableHead>
                                        <TableHead>Tên sản phẩm</TableHead>
                                        <TableHead className="w-[120px]">Lot No</TableHead>
                                        <TableHead className="text-right w-[120px]">Tổng SL</TableHead>
                                        <TableHead className="text-right w-[100px]">Số lần quét</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedSummary.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                                                <Box className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                                                <p>Chưa có dữ liệu phù hợp</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedSummary.map((item, idx) => (
                                            <TableRow key={`${item.warehouse}-${item.sku}-${item.lot_no}-${idx}`} className="hover:bg-gray-50">
                                                <TableCell className="text-center text-gray-400 font-mono text-xs">
                                                    {(summaryPage - 1) * summaryPageSize + idx + 1}
                                                </TableCell>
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
                                        <TableCell colSpan={5} className="text-right pr-4 uppercase text-xs tracking-wider">Tổng cộng (Toàn bộ):</TableCell>
                                        <TableCell className="text-right text-blue-700 text-lg">
                                            {summaryData.reduce((sum, i) => sum + i.total_qty, 0).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {summaryData.reduce((sum, i) => sum + i.scan_count, 0)}
                                        </TableCell>
                                    </TableRow>
                                </tfoot>
                            </Table>
                        </CardContent>
                    </Card>

                    <div className="mt-4">
                        <PaginationControls
                            currentPage={summaryPage}
                            totalPages={Math.ceil(summaryData.length / summaryPageSize)}
                            pageSize={summaryPageSize}
                            totalCount={summaryData.length}
                            onPageChange={setSummaryPage}
                            onPageSizeChange={setSummaryPageSize}
                        />
                    </div>
                </TabsContent>

                <TabsContent value="detail" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-50/50">
                                        <TableHead className="w-[50px] text-center">STT</TableHead>
                                        <TableHead className="w-[150px]">Thời gian</TableHead>
                                        <TableHead className="w-[150px]">Kho hàng</TableHead>
                                        <TableHead className="w-[140px]">SKU</TableHead>
                                        <TableHead>Tên sản phẩm</TableHead>
                                        <TableHead className="w-[100px]">Lot No</TableHead>
                                        <TableHead className="text-right w-[100px]">SL Quét</TableHead>
                                        <TableHead className="w-[150px]">Ghi chú</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedDetails.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-12 text-gray-500">
                                                <p>Chưa có dữ liệu</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedDetails.map((scan, idx) => (
                                            <TableRow key={scan.id} className="hover:bg-gray-50">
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
                                                <TableCell className="text-xs text-gray-600">{getWarehouseName(scan.warehouse)}</TableCell>
                                                <TableCell className="font-mono text-xs text-blue-700">{scan.sku}</TableCell>
                                                <TableCell className="max-w-[200px] truncate text-xs font-medium" title={scan.product_name}>{scan.product_name}</TableCell>
                                                <TableCell className="font-mono text-xs text-gray-500">{scan.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-sm text-gray-900">{scan.scan_qty}</TableCell>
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
                            pageSize={detailPageSize}
                            totalCount={filteredScans.length}
                            onPageChange={setDetailPage}
                            onPageSizeChange={setDetailPageSize}
                        />
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
