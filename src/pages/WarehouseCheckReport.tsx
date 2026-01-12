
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

export default function WarehouseCheckReport() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [scans, setScans] = useState<ScanRecord[]>([]);
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
    const [warehouses, setWarehouses] = useState<string[]>([]);

    // Fetch Data
    const fetchData = async () => {
        setLoading(true);
        try {
            // Join with profiles/users? Supabase Auth users table is private.
            // We usually can't join auth.users directly unless we have a public view or use profiles table.
            // Assuming we have 'profiles' table or we just show ID for now.
            // Actually our previous successful pattern is querying the main table first.

            const { data, error } = await supabase
                .from('scan_history')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            setScans(data || []);

            // Extract unique warehouses
            const wars = Array.from(new Set(data?.map(i => i.warehouse || 'Default') || [])).sort();
            setWarehouses(wars);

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
    const filteredScans = useMemo(() => {
        if (selectedWarehouse === 'all') return scans;
        return scans.filter(s => (s.warehouse || 'Default') === selectedWarehouse);
    }, [scans, selectedWarehouse]);

    // Aggregate Logic
    const summaryData = useMemo(() => {
        const map = new Map<string, {
            warehouse: string;
            sku: string;
            lot_no: string;
            product_name: string;
            total_qty: number;
            scan_count: number;
        }>();

        filteredScans.forEach(scan => {
            const key = `${scan.warehouse || 'Default'}|${scan.sku}|${scan.lot_no}`;
            if (!map.has(key)) {
                map.set(key, {
                    warehouse: scan.warehouse || 'Default',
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

        return Array.from(map.values()).sort((a, b) => a.warehouse.localeCompare(b.warehouse) || a.sku.localeCompare(b.sku));
    }, [filteredScans]);

    // Export Logic (Excel)
    const handleExport = async () => {
        if (filteredScans.length === 0) {
            toast({ title: "No data to export" });
            return;
        }

        const workbook = new ExcelJS.Workbook();

        // Sheet 1: Summary
        const summarySheet = workbook.addWorksheet('Tong Hop');
        summarySheet.columns = [
            { header: 'Kho', key: 'warehouse', width: 15 },
            { header: 'Mã SP (SKU)', key: 'sku', width: 15 },
            { header: 'Tên Sản Phẩm', key: 'product_name', width: 30 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'Tổng Qty', key: 'total_qty', width: 15 },
            { header: 'Số Lần Quét', key: 'scan_count', width: 10 }
        ];
        summaryData.forEach(item => summarySheet.addRow(item));

        // Style Header
        summarySheet.getRow(1).font = { bold: true };

        // Sheet 2: Details
        const detailSheet = workbook.addWorksheet('Chi Tiet Quet');
        detailSheet.columns = [
            { header: 'Ngày Giờ', key: 'time', width: 20 },
            { header: 'User ID', key: 'user', width: 30 },
            { header: 'Kho', key: 'warehouse', width: 15 },
            { header: 'SKU', key: 'sku', width: 15 },
            { header: 'Tên SP', key: 'product_name', width: 30 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'Qty', key: 'qty', width: 10 },
            { header: 'Ghi chú', key: 'note', width: 20 }
        ];

        filteredScans.forEach(s => {
            detailSheet.addRow({
                time: new Date(s.created_at).toLocaleString('vi-VN'),
                user: s.user_id,
                warehouse: s.warehouse || 'Default',
                sku: s.sku,
                product_name: s.product_name,
                lot_no: s.lot_no,
                qty: s.scan_qty,
                note: s.note
            });
        });
        detailSheet.getRow(1).font = { bold: true };

        // Font Fix
        [summarySheet, detailSheet].forEach(sheet => {
            sheet.eachRow(row => {
                row.font = { name: 'Times New Roman', family: 4, size: 11 };
            });
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Kiem_Kho_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Exported successfully" });
    };

    if (loading && scans.length === 0) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Đang tải lịch sử kiểm kho...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6 pb-16 container max-w-[1400px]">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Báo Cáo Kiểm Kho</h1>
                    <p className="text-muted-foreground">Lịch sử quét mã và tổng hợp tồn kho từ Mobile Scanner</p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger className="w-[180px] bg-white">
                            <SelectValue placeholder="Chọn Kho" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tất cả Kho</SelectItem>
                            {warehouses.map(w => (
                                <SelectItem key={w} value={w}>{w}</SelectItem>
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
                        <CardTitle className="text-sm font-medium text-gray-500">Tổng Số Lượng Quét</CardTitle>
                        <div className="text-2xl font-bold">{summaryData.reduce((s, i) => s + i.total_qty, 0).toLocaleString()}</div>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="py-4">
                        <CardTitle className="text-sm font-medium text-gray-500">Số Mã Sản Phẩm</CardTitle>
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
                    <TabsTrigger value="summary" className="px-8">Tổng Hợp</TabsTrigger>
                    <TabsTrigger value="detail" className="px-8">Chi Tiết Lịch Sử</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kho</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead>Tên Sản Phẩm</TableHead>
                                        <TableHead>Lot No</TableHead>
                                        <TableHead className="text-right">Tổng SL</TableHead>
                                        <TableHead className="text-right">Số Lượt Quét</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {summaryData.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-gray-500">Chưa có dữ liệu</TableCell>
                                        </TableRow>
                                    ) : (
                                        summaryData.map((item, idx) => (
                                            <TableRow key={`${item.warehouse}-${item.sku}-${item.lot_no}-${idx}`}>
                                                <TableCell className="font-medium">{item.warehouse}</TableCell>
                                                <TableCell>{item.sku}</TableCell>
                                                <TableCell>{item.product_name}</TableCell>
                                                <TableCell>{item.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold text-blue-600">{item.total_qty}</TableCell>
                                                <TableCell className="text-right">{item.scan_count}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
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
                                        <TableHead>Thời gian</TableHead>
                                        <TableHead>User ID</TableHead>
                                        <TableHead>Kho</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead>Tên SP</TableHead>
                                        <TableHead>Lot</TableHead>
                                        <TableHead className="text-right">SL</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredScans.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">Chưa có dữ liệu</TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredScans.slice(0, 500).map((scan) => (
                                            <TableRow key={scan.id}>
                                                <TableCell className="whitespace-nowrap flex items-center gap-2">
                                                    <Calendar className="w-3 h-3 text-gray-400" />
                                                    {new Date(scan.created_at).toLocaleString('vi-VN')}
                                                </TableCell>
                                                <TableCell className="text-xs text-gray-500" title={scan.user_id}>
                                                    {scan.user_id.slice(0, 8)}...
                                                </TableCell>
                                                <TableCell>{scan.warehouse}</TableCell>
                                                <TableCell>{scan.sku}</TableCell>
                                                <TableCell className="max-w-[200px] truncate" title={scan.product_name}>{scan.product_name}</TableCell>
                                                <TableCell>{scan.lot_no}</TableCell>
                                                <TableCell className="text-right font-bold">{scan.scan_qty}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                    {filteredScans.length > 500 && (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center text-sm text-gray-500">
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
