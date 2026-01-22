
import { useState, useEffect, useMemo } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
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
import { Loader2, Download, Filter, RefreshCw, Calendar, User, Box } from "lucide-react";
import ExcelJS from 'exceljs';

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

    // Aggregate Logic (Sum by Warehouse + SKU + Lot)
    const summaryData = useMemo(() => {
        const map = new Map<string, {
            warehouse: string;
            sku: string;
            lot_no: string;
            product_name: string;
            total_qty: number;
            scan_count: number;
        }>();

        // Base filter: Warehouse Select & Search Term (Global)
        // If user wants specific column filters, we apply them AFTER aggregation or BEFORE?
        // Let's apply BEFORE aggregation if we want strict control, or AFTER if we want to filter the result list.
        // Applying AFTER aggregation is better for the "Summary" view.

        filteredScans.forEach(scan => {
            // Key: Warehouse | SKU | Lot
            const key = `${scan.warehouse}|${scan.sku}|${scan.lot_no}`;

            if (!map.has(key)) {
                map.set(key, {
                    warehouse: scan.warehouse,
                    sku: scan.sku,
                    lot_no: scan.lot_no,
                    product_name: scan.product_name,
                    total_qty: 0,
                    scan_count: 0
                });
            }
            const record = map.get(key)!;
            record.total_qty += Number(scan.scan_qty || 0);
            record.scan_count += 1;
        });

        const allAggregated = Array.from(map.values());

        // Apply Column Filters on Aggregated Data
        return allAggregated.filter(item => {
            const matchWarehouse = item.warehouse.toLowerCase().includes(summaryFilters.warehouse.toLowerCase());
            const matchSku = item.sku.toLowerCase().includes(summaryFilters.sku.toLowerCase());
            const matchName = item.product_name.toLowerCase().includes(summaryFilters.product_name.toLowerCase());
            const matchLot = item.lot_no.toLowerCase().includes(summaryFilters.lot_no.toLowerCase());
            return matchWarehouse && matchSku && matchName && matchLot;
        }).sort((a, b) => a.warehouse.localeCompare(b.warehouse) || a.sku.localeCompare(b.sku));

    }, [filteredScans, summaryFilters]);

    // Helper to get warehouse name
    const getWarehouseName = (code: string) => {
        const found = warehouses.find(w => w.code === code);
        return found ? found.name : code;
    };

    // Export Logic (Excel)
    const handleExport = async () => {
        if (filteredScans.length === 0) {
            toast({ title: "Không có dữ liệu để xuất", variant: "destructive" });
            return;
        }

        const workbook = new ExcelJS.Workbook();

        // Sheet 1: Tổng Hợp (Summary)
        const summarySheet = workbook.addWorksheet('Tong Hop');
        summarySheet.columns = [
            { header: 'STT', key: 'stt', width: 8 },
            { header: 'Kho', key: 'warehouse', width: 25 }, // Increased width
            { header: 'Mã SP (SKU)', key: 'sku', width: 20 },
            { header: 'Tên Sản Phẩm', key: 'product_name', width: 40 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'Tổng Qty', key: 'total_qty', width: 15 },
            { header: 'Số Dòng Quét', key: 'scan_count', width: 15 }
        ];

        summaryData.forEach((item, index) => {
            summarySheet.addRow({
                stt: index + 1,
                ...item,
                warehouse: getWarehouseName(item.warehouse) // Use Name
            });
        });

        // Style Header
        summarySheet.getRow(1).font = { bold: true };
        summarySheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        // Sheet 2: Chi Tiết (Details)
        const detailSheet = workbook.addWorksheet('Chi Tiet Quet');
        detailSheet.columns = [
            { header: 'STT', key: 'stt', width: 8 },
            { header: 'Ngày Giờ', key: 'time', width: 20 },
            { header: 'Kho', key: 'warehouse', width: 25 }, // Increased
            { header: 'Trạng Thái Phiếu', key: 'status', width: 15 },
            { header: 'SKU', key: 'sku', width: 20 },
            { header: 'Tên SP', key: 'product_name', width: 40 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'SL Quét', key: 'scan_qty', width: 10 },
            { header: 'Ghi Chú / Tem Gốc', key: 'note', width: 30 },
            { header: 'User ID', key: 'user', width: 20 }
        ];

        filteredScans.forEach((s, index) => {
            detailSheet.addRow({
                stt: index + 1,
                time: new Date(s.created_at).toLocaleString('vi-VN'),
                warehouse: getWarehouseName(s.warehouse), // Use Name
                status: s.status,
                sku: s.sku,
                product_name: s.product_name,
                lot_no: s.lot_no,
                scan_qty: s.scan_qty,
                note: s.note,
                user: s.user_id
            });
        });
        detailSheet.getRow(1).font = { bold: true };

        // Download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Bao_Cao_Kiem_Kho_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Đã xuất file Excel thành công!" });
    };

    if (loading && scans.length === 0) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Đang tải dữ liệu kiểm kho...</span>
            </div>
        );
    }

    const handleFilterChange = (field: keyof typeof summaryFilters, value: string) => {
        setSummaryFilters(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="space-y-6 p-6 pb-16 container max-w-[1400px]">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Báo Cáo Kiểm Kho</h1>
                    <p className="text-muted-foreground">Tổng hợp số lượng tồn kho thực tế từ dữ liệu Mobile Scanner</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {/* Search Input */}
                    <div className="relative">
                        <Box className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Tìm SKU, Tên, Lot..."
                            className="h-10 w-[250px] rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger className="w-[180px] bg-white">
                            <SelectValue placeholder="Chọn Kho" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tất cả Kho</SelectItem>
                            {warehouses.map(w => (
                                <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Button variant="outline" size="icon" onClick={fetchData} title="Làm mới">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button variant="default" onClick={handleExport} className="bg-green-600 hover:bg-green-700">
                        <Download className="mr-2 h-4 w-4" /> Xuất Excel
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="py-4">
                        <CardTitle className="text-sm font-medium text-gray-500">Tổng Số Lượng Tồn</CardTitle>
                        <div className="text-2xl font-bold text-blue-600">
                            {summaryData.reduce((s, i) => s + i.total_qty, 0).toLocaleString()}
                        </div>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="py-4">
                        <CardTitle className="text-sm font-medium text-gray-500">Số Mã Sản Phẩm (SKU)</CardTitle>
                        <div className="text-2xl font-bold">{summaryData.length}</div>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="py-4">
                        <CardTitle className="text-sm font-medium text-gray-500">Số Lượt Quét</CardTitle>
                        <div className="text-2xl font-bold">{filteredScans.length}</div>
                    </CardHeader>
                </Card>
            </div>

            <Tabs defaultValue="summary" className="w-full">
                <TabsList>
                    <TabsTrigger value="summary" className="px-8">Tổng Hợp Tồn Kho</TabsTrigger>
                    <TabsTrigger value="detail" className="px-8">Lịch Sử Quét Chi Tiết</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50px] font-bold">STT</TableHead>
                                        <TableHead className="w-[150px]">
                                            <div className="flex items-center gap-2">
                                                <span>Kho</span>
                                                <ColumnFilter
                                                    value={summaryFilters.warehouse}
                                                    onChange={(v) => handleFilterChange('warehouse', v)}
                                                    placeholder="Lọc kho..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[150px]">
                                            <div className="flex items-center gap-2">
                                                <span>SKU</span>
                                                <ColumnFilter
                                                    value={summaryFilters.sku}
                                                    onChange={(v) => handleFilterChange('sku', v)}
                                                    placeholder="Lọc SKU..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[300px]">
                                            <div className="flex items-center gap-2">
                                                <span>Tên Sản Phẩm</span>
                                                <ColumnFilter
                                                    value={summaryFilters.product_name}
                                                    onChange={(v) => handleFilterChange('product_name', v)}
                                                    placeholder="Lọc tên..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[120px]">
                                            <div className="flex items-center gap-2">
                                                <span>Lot No</span>
                                                <ColumnFilter
                                                    value={summaryFilters.lot_no}
                                                    onChange={(v) => handleFilterChange('lot_no', v)}
                                                    placeholder="Lọc Lot..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="text-right align-middle font-bold">Tổng SL</TableHead>
                                        <TableHead className="text-right align-middle font-bold">Lần Quét</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {summaryData.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-gray-500">Chưa có dữ liệu phù hợp</TableCell>
                                        </TableRow>
                                    ) : (
                                        summaryData.map((item, idx) => (
                                            <TableRow key={`${item.warehouse}-${item.sku}-${item.lot_no}-${idx}`}>
                                                <TableCell className="text-center text-gray-400 font-mono text-xs">{idx + 1}</TableCell>
                                                <TableCell className="font-medium">{getWarehouseName(item.warehouse)}</TableCell>
                                                <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                                                <TableCell>{item.product_name}</TableCell>
                                                <TableCell className="font-mono text-xs">{item.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-blue-600">
                                                    {item.total_qty.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right font-medium">{item.scan_count}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                                <tfoot className="bg-zinc-100 font-bold text-zinc-700">
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-right pr-4">TỔNG CỘNG:</TableCell>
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
                </TabsContent>

                <TabsContent value="detail" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50px] font-bold">STT</TableHead>
                                        <TableHead className="w-[150px]">Lần Quét</TableHead>
                                        <TableHead className="w-[120px]">
                                            <div className="flex items-center gap-2">
                                                <span>Kho</span>
                                                <ColumnFilter
                                                    value={detailFilters.warehouse}
                                                    onChange={(v) => setDetailFilters(p => ({ ...p, warehouse: v }))}
                                                    placeholder="Lọc kho..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[120px]">
                                            <div className="flex items-center gap-2">
                                                <span>SKU</span>
                                                <ColumnFilter
                                                    value={detailFilters.sku}
                                                    onChange={(v) => setDetailFilters(p => ({ ...p, sku: v }))}
                                                    placeholder="Lọc SKU..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead>
                                            <div className="flex items-center gap-2">
                                                <span>Tên SP</span>
                                                <ColumnFilter
                                                    value={detailFilters.product_name}
                                                    onChange={(v) => setDetailFilters(p => ({ ...p, product_name: v }))}
                                                    placeholder="Lọc tên..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="w-[100px]">
                                            <div className="flex items-center gap-2">
                                                <span>Lot</span>
                                                <ColumnFilter
                                                    value={detailFilters.lot_no}
                                                    onChange={(v) => setDetailFilters(p => ({ ...p, lot_no: v }))}
                                                    placeholder="Lọc Lot..."
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className="text-right">SL</TableHead>
                                        <TableHead>Ghi Chú</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredScans.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-8 text-gray-500">Chưa có dữ liệu</TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredScans.slice(0, 500).map((scan, idx) => (
                                            <TableRow key={scan.id}>
                                                <TableCell className="text-center text-gray-400 font-mono text-xs">{idx + 1}</TableCell>
                                                <TableCell className="whitespace-nowrap">
                                                    <div className="flex items-center gap-2 text-xs">
                                                        <Calendar className="w-3 h-3 text-gray-400" />
                                                        {new Date(scan.created_at).toLocaleString('vi-VN')}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs">{getWarehouseName(scan.warehouse)}</TableCell>
                                                <TableCell className="font-mono text-xs">{scan.sku}</TableCell>
                                                <TableCell className="max-w-[200px] truncate text-xs" title={scan.product_name}>{scan.product_name}</TableCell>
                                                <TableCell className="font-mono text-xs">{scan.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-sm">{scan.scan_qty}</TableCell>
                                                <TableCell className="max-w-[150px] truncate text-xs text-gray-400 italic">{scan.note}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                    {filteredScans.length > 500 && (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center text-sm text-gray-500">
                                                ... và {filteredScans.length - 500} dòng khác. Vui lòng xuất Excel để xem đầy đủ.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
