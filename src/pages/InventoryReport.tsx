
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
import { Badge } from "@/components/ui/badge";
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
    Cell
} from 'recharts';
import { Loader2, Download, Filter, RefreshCw } from "lucide-react";

interface AssetData {
    id: string;
    asset_code: string;
    asset_name: string;
    category: string;
    department: string;
    status: string;
    condition: string;
    purchase_price: number;
    purchase_date?: string; // ✅ Added purchase_date
    quantity: number;
    quantity_allocated: number;
}

interface InventorySummary {
    totalAssets: number;
    totalQuantity: number;
    totalAllocated: number;
    totalValue: number;
    utilizationRate: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function InventoryReport() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [assets, setAssets] = useState<AssetData[]>([]);
    const [groupBy, setGroupBy] = useState<'category' | 'department' | 'status'>('category');
    const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString()); // ✅ Default to current year

    const fetchInventoryData = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('assets')
                .select('id, asset_code, asset_name, category, department, status, condition, purchase_price, purchase_date, quantity, quantity_allocated');

            if (error) throw error;

            setAssets(data || []);
            console.log("Fetched assets:", data?.length);
        } catch (error: any) {
            console.error('Error fetching inventory:', error);
            toast({
                title: "Lỗi tải dữ liệu",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInventoryData();
    }, []);

    // Filter assets by year
    const filteredAssets = useMemo(() => {
        if (selectedYear === 'ALL') return assets;
        return assets.filter(a => {
            if (!a.purchase_date) return false;
            return new Date(a.purchase_date).getFullYear().toString() === selectedYear;
        });
    }, [assets, selectedYear]);

    // Summary Calculations
    const summary: InventorySummary = useMemo(() => {
        const totalAssets = filteredAssets.length; 
        const totalQuantity = filteredAssets.reduce((sum, a) => sum + (a.quantity || 1), 0);
        const totalAllocated = filteredAssets.reduce((sum, a) => sum + (a.quantity_allocated || 0), 0);
        const totalValue = filteredAssets.reduce((sum, a) => sum + ((a.purchase_price || 0) * (a.quantity || 1)), 0);

        return {
            totalAssets,
            totalQuantity,
            totalAllocated,
            totalValue,
            utilizationRate: totalQuantity > 0 ? (totalAllocated / totalQuantity) * 100 : 0
        };
    }, [filteredAssets]);

    // Pivot / Grouping Logic
    const groupedData = useMemo(() => {
        const map = new Map<string, {
            name: string;
            count: number;
            quantity: number;
            allocated: number;
            value: number;
        }>();

        filteredAssets.forEach(asset => {
            const key = asset[groupBy] || 'Unassigned';
            if (!map.has(key)) {
                map.set(key, { name: key, count: 0, quantity: 0, allocated: 0, value: 0 });
            }
            const item = map.get(key)!;
            item.count += 1;
            item.quantity += (asset.quantity || 1);
            item.allocated += (asset.quantity_allocated || 0);
            item.value += ((asset.purchase_price || 0) * (asset.quantity || 1));
        });

        return Array.from(map.values()).sort((a, b) => b.value - a.value);
    }, [filteredAssets, groupBy]);

    // Chart Data format
    const chartData = groupedData.map(item => ({
        name: item.name,
        Quantity: item.quantity,
        Allocated: item.allocated,
        Value: item.value
    })).slice(0, 10); // Top 10

    const handleExport = () => {
        // Simple CSV Export
        const headers = ['Group', 'Asset Records', 'Total Quantity', 'Allocated', 'Total Value'];
        const rows = groupedData.map(item => [
            `"${item.name}"`,
            item.count,
            item.quantity,
            item.allocated,
            item.value
        ].join(','));

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `inventory_report_by_${groupBy}_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Đang tải báo cáo tồn kho...</span>
            </div>
        );
    }

    return (
        <div className="space-y-8 p-6 pb-16 bg-gray-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Báo cáo Tài sản & Tồn kho</h1>
                    <p className="text-muted-foreground mt-1">Tổng hợp số lượng, giá trị và tình trạng phân bổ tài sản toàn công ty</p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                        <SelectTrigger className="w-[140px] shadow-sm">
                            <SelectValue placeholder="Chọn năm" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Tất cả các năm</SelectItem>
                            {[2026, 2025, 2024, 2023, 2022].map(y => (
                                <SelectItem key={y} value={y.toString()}>Năm {y}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" onClick={fetchInventoryData} className="shadow-sm">
                        <RefreshCw className="mr-2 h-4 w-4" /> Làm mới
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExport} className="shadow-sm">
                        <Download className="mr-2 h-4 w-4" /> Xuất Excel
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Tổng Số Lượng Tài Sản</CardTitle>
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-muted-foreground"
                        >
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight tabular-nums">{summary.totalQuantity.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {summary.totalAssets} mã tài sản quản lý
                        </p>
                    </CardContent>
                </Card>
                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Tổng Giá Trị (VND)</CardTitle>
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-muted-foreground"
                        >
                            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight tabular-nums">{summary.totalValue.toLocaleString('vi-VN')}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Ước tính theo giá mua ban đầu
                        </p>
                    </CardContent>
                </Card>
                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Đã Cấp Phát</CardTitle>
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-muted-foreground"
                        >
                            <rect width="20" height="14" x="2" y="5" rx="2" />
                            <path d="M2 10h20" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight tabular-nums">{summary.totalAllocated.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {summary.utilizationRate.toFixed(1)}% Tổng tài sản
                        </p>
                    </CardContent>
                </Card>
                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Tồn Kho Sẵn Sàng</CardTitle>
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-muted-foreground"
                        >
                            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight tabular-nums">{(summary.totalQuantity - summary.totalAllocated).toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Tài sản chưa được cấp phát
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Main Content Area: Charts & Table */}
            <div className="grid gap-6 md:grid-cols-7">

                {/* Left: Charts (Span 3) */}
                <Card className="col-span-3 rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader>
                        <CardTitle>Phân bổ theo {groupBy === 'category' ? 'Danh mục' : groupBy === 'department' ? 'Bộ phận' : 'Trạng thái'}</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <ResponsiveContainer width="100%" height={350}>
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#6b7280"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => value.length > 10 ? value.substring(0, 10) + '...' : value}
                                    dy={10}
                                />
                                <YAxis
                                    stroke="#6b7280"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `${value}`}
                                />
                                <Tooltip
                                    cursor={{ fill: 'transparent' }}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                />
                                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                <Bar dataKey="Quantity" fill="#adfa1d" radius={[4, 4, 0, 0]} name="Tổng số lượng" />
                                <Bar dataKey="Allocated" fill="#2563eb" radius={[4, 4, 0, 0]} name="Đã cấp phát" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Right: Detailed Pivot Table (Span 4) */}
                <Card className="col-span-4 rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div className="space-y-1">
                            <CardTitle>Chi tiết Tồn kho</CardTitle>
                            <CardDescription>
                                Dữ liệu đang được nhóm theo
                                <span className="font-semibold text-primary ml-1 uppercase text-xs">{groupBy}</span>
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Filter className="h-4 w-4 text-muted-foreground" />
                            <Select value={groupBy} onValueChange={(val: any) => setGroupBy(val)}>
                                <SelectTrigger className="w-[180px] h-9">
                                    <SelectValue placeholder="Nhóm theo" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="category">Danh mục</SelectItem>
                                    <SelectItem value="department">Bộ phận</SelectItem>
                                    <SelectItem value="status">Trạng thái</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="font-semibold">Nhóm</TableHead>
                                    <TableHead className="text-right font-semibold">Số Mã TS</TableHead>
                                    <TableHead className="text-right font-semibold">Tổng SL</TableHead>
                                    <TableHead className="text-right font-semibold">Đã Cấp</TableHead>
                                    <TableHead className="text-right font-semibold">Giá Trị (VND)</TableHead>
                                    <TableHead className="text-right font-semibold">% SD</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {groupedData.map((item) => (
                                    <TableRow key={item.name} className="hover:bg-zinc-50/50">
                                        <TableCell className="font-medium text-sm">
                                            {item.name === 'undefined' ? 'Chưa xác định' : item.name}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums text-sm text-muted-foreground">{item.count}</TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums text-sm">{item.quantity}</TableCell>
                                        <TableCell className="text-right text-blue-600 tabular-nums text-sm">{item.allocated}</TableCell>
                                        <TableCell className="text-right tabular-nums text-sm">
                                            {item.value.toLocaleString('vi-VN')}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums text-sm text-muted-foreground">
                                            {item.quantity > 0 ? ((item.allocated / item.quantity) * 100).toFixed(1) : 0}%
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {/* Total Row */}
                                <TableRow className="bg-muted/50 font-bold border-t-2 border-zinc-100">
                                    <TableCell>TỔNG CỘNG</TableCell>
                                    <TableCell className="text-right tabular-nums">{summary.totalAssets}</TableCell>
                                    <TableCell className="text-right tabular-nums">{summary.totalQuantity}</TableCell>
                                    <TableCell className="text-right tabular-nums text-blue-700">{summary.totalAllocated}</TableCell>
                                    <TableCell className="text-right tabular-nums">{summary.totalValue.toLocaleString('vi-VN')}</TableCell>
                                    <TableCell className="text-right tabular-nums">{summary.utilizationRate.toFixed(1)}%</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
