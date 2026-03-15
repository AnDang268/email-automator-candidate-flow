
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
    Download,
    Search,
    Wrench,
    Filter
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, startOfYear, endOfYear } from 'date-fns';
import * as XLSX from 'xlsx';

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

interface MaintenanceType {
    value: string;
    label: string;
    color: string;
}

const defaultMaintenanceTypes: MaintenanceType[] = [
    { value: 'ALL', label: 'Tất cả', color: 'bg-transparent' },
    { value: 'WARRANTY', label: 'Bảo hành', color: 'bg-purple-100 text-purple-800' },
    { value: 'REPAIR', label: 'Sửa chữa', color: 'bg-red-100 text-red-800' },
    { value: 'MAINTENANCE', label: 'Bảo trì định kỳ', color: 'bg-blue-100 text-blue-800' },
    { value: 'UPGRADE', label: 'Nâng cấp', color: 'bg-green-100 text-green-800' },
    { value: 'INSPECTION', label: 'Kiểm kê / Kiểm tra', color: 'bg-gray-100 text-gray-800' },
    { value: 'DISPOSAL', label: 'Hủy / Thanh lý', color: 'bg-gray-800 text-white' },
    { value: 'LIQUIDATION', label: 'Thanh lý (Bán)', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'LOST', label: 'Báo mất', color: 'bg-orange-100 text-orange-800' },
    { value: 'OTHER', label: 'Khác', color: 'bg-gray-100 text-gray-800' },
];

const defaultCategoryOptions = [
    { value: 'ALL', label: 'Tất cả' },
];

export default function AssetMaintenanceReport() {
    const { toast } = useToast();
    const [logs, setLogs] = useState<MaintenanceLogWithAsset[]>([]);
    const [loading, setLoading] = useState(true);
    const [departments, setDepartments] = useState<string[]>([]);
    const [categoryOptions, setCategoryOptions] = useState<{ value: string, label: string }[]>(defaultCategoryOptions);

    const [dateRange, setDateRange] = useState({
        from: format(startOfYear(new Date()), 'yyyy-MM-dd'),
        to: format(endOfYear(new Date()), 'yyyy-MM-dd')
    });
    const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
    const [filters, setFilters] = useState({
        type: 'ALL',
        category: 'ALL',
        department: 'ALL',
        search: '',
    });

    // Update date range when year changes
    useEffect(() => {
        if (selectedYear !== 'ALL') {
             const year = parseInt(selectedYear);
             setDateRange({
                 from: format(startOfYear(new Date(year, 0, 1)), 'yyyy-MM-dd'),
                 to: format(endOfYear(new Date(year, 0, 1)), 'yyyy-MM-dd')
             });
        }
    }, [selectedYear]);
    const [maintenanceTypes, setMaintenanceTypes] = useState<MaintenanceType[]>(defaultMaintenanceTypes);

    useEffect(() => {
        fetchDepartments();
        fetchAppCategories();
        fetchLogs();
    }, [dateRange]);





    const fetchAppCategories = async () => {
        try {
            const { data, error } = await supabase
                .from('app_categories')
                .select('code, name, type, color')
                .in('type', ['ASSET', 'MAINTENANCE'])
                .order('sort_order');

            if (error) {
                console.warn("Could not fetch app_categories", error);
                return;
            }

            if (data) {
                const assetCats = data.filter(c => c.type === 'ASSET').map(c => ({ value: c.code, label: c.name }));
                if (assetCats.length > 0) {
                    setCategoryOptions([{ value: 'ALL', label: 'Tất cả' }, ...assetCats]);
                }

                const maintTypes = data.filter(c => c.type === 'MAINTENANCE').map(c => ({
                    value: c.code,
                    label: c.name,
                    color: c.color || 'bg-gray-100'
                }));
                if (maintTypes.length > 0) {
                    setMaintenanceTypes([{ value: 'ALL', label: 'Tất cả', color: '' }, ...maintTypes]);
                }
            }
        } catch (e) { console.error(e) }
    };

    const fetchDepartments = async () => {
        try {
            const { data } = await supabase
                .from('assets')
                .select('department')
                .not('department', 'is', null);

            if (data) {
                const uniqueDepts = Array.from(new Set(data.map(item => item.department).filter(Boolean))).sort();
                setDepartments(uniqueDepts);
            }
        } catch (e) { console.error(e) }
    };

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('asset_maintenance_logs')
                .select(`
                    *,
                    assets (
                        asset_code,
                        asset_name,
                        category,
                        department
                    )
                `)
                .gte('maintenance_date', dateRange.from)
                .lte('maintenance_date', dateRange.to)
                .order('maintenance_date', { ascending: false });

            if (error) throw error;
            setLogs(data as any || []);
        } catch (error) {
            console.error('Error fetching logs:', error);
            toast({
                title: "Lỗi",
                description: "Không thể tải dữ liệu báo cáo",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const filteredLogs = logs.filter(log => {
        const matchType = filters.type === 'ALL' || log.maintenance_type === filters.type;
        const matchCategory = filters.category === 'ALL' || log.assets?.category === filters.category;
        const matchDepartment = filters.department === 'ALL' || log.assets?.department === filters.department;

        const searchLower = filters.search.toLowerCase();
        const matchSearch =
            log.assets?.asset_name.toLowerCase().includes(searchLower) ||
            log.assets?.asset_code.toLowerCase().includes(searchLower) ||
            log.performed_by?.toLowerCase().includes(searchLower) ||
            log.notes?.toLowerCase().includes(searchLower);

        return matchType && matchCategory && matchDepartment && matchSearch;
    });

    const totalCost = filteredLogs.reduce((sum, log) => sum + (log.cost || 0), 0);

    const getTypeLabel = (value: string) => {
        const type = maintenanceTypes.find(t => t.value === value);
        return type ? type.label : value;
    }

    const getTypeColor = (value: string) => {
        const type = maintenanceTypes.find(t => t.value === value);
        return type ? type.color : 'bg-gray-100';
    }

    const exportToExcel = () => {
        const data = filteredLogs.map(log => ({
            'Mã tài sản': log.assets?.asset_code,
            'Tên tài sản': log.assets?.asset_name,
            'Danh mục': log.assets?.category,
            'Bộ phận': log.assets?.department,
            'Ngày thực hiện': format(new Date(log.maintenance_date), 'dd/MM/yyyy'),
            'Loại hình': getTypeLabel(log.maintenance_type),
            'Người thực hiện': log.performed_by,
            'Chi phí': log.cost,
            'Ghi chú': log.notes,
            'Trạng thái': log.status
        }));

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "BaoCaoBaoTri");
        XLSX.writeFile(workbook, `BaoCaoBaoTri_${dateRange.from}_${dateRange.to}.xlsx`);

        toast({
            title: "Thành công",
            description: "Đã xuất file Excel",
        });
    };

    return (
        <div className="container-main py-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                        <Wrench className="h-8 w-8 text-primary" />
                        Báo cáo bảo trì & sửa chữa
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Thống kê lịch sử thay thế, sửa chữa tài sản theo thời gian
                    </p>
                </div>
                <Button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700">
                    <Download className="mr-2 h-4 w-4" />
                    Xuất Excel
                </Button>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-medium flex items-center gap-2">
                        <Filter className="h-5 w-5" />
                        Bộ lọc tìm kiếm
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label>Năm báo cáo</Label>
                            <Select value={selectedYear} onValueChange={setSelectedYear}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Chọn năm" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Tất cả các năm</SelectItem>
                                    {[2026, 2025, 2024, 2023].map(y => (
                                        <SelectItem key={y} value={y.toString()}>Năm {y}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Từ ngày</Label>
                            <Input
                                type="date"
                                value={dateRange.from}
                                onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Đến ngày</Label>
                            <Input
                                type="date"
                                value={dateRange.to}
                                onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                            />
                        </div>

                        {/* Other Filters */}
                        <div className="space-y-2">
                            <Label>Loại hình bảo trì</Label>
                            <Select value={filters.type} onValueChange={(val) => setFilters({ ...filters, type: val })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {maintenanceTypes.map(t => (
                                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Danh mục tài sản</Label>
                            <Select value={filters.category} onValueChange={(val) => setFilters({ ...filters, category: val })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {categoryOptions.map(c => (
                                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Phòng ban</Label>
                            <Select value={filters.department} onValueChange={(val) => setFilters({ ...filters, department: val })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Tất cả phòng ban</SelectItem>
                                    {departments.map(dept => (
                                        <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 lg:col-span-3">
                            <Label>Tìm kiếm chung</Label>
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Tìm theo tên tài sản, mã, người thực hiện, ghi chú..."
                                    className="pl-8"
                                    value={filters.search}
                                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-50 gap-2">
                    <div className="text-sm font-medium text-muted-foreground">
                        Tổng số: <span className="text-foreground font-bold">{filteredLogs.length}</span> lượt
                    </div>
                    <div className="text-sm font-medium text-muted-foreground">
                        Tổng chi phí: <span className="text-red-600 font-bold text-lg">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalCost)}
                        </span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead onClick={() => { }} className="cursor-pointer hover:bg-gray-100">Ngày</TableHead>
                                <TableHead>Tài sản</TableHead>
                                <TableHead>Danh mục / Bộ phận</TableHead>
                                <TableHead>Loại hình</TableHead>
                                <TableHead>Nội dung / Ghi chú</TableHead>
                                <TableHead>Người thực hiện</TableHead>
                                <TableHead className="text-right">Chi phí</TableHead>
                                <TableHead>Trạng thái</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                                            Đang tải dữ liệu...
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : filteredLogs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                        Không có dữ liệu phù hợp
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredLogs.map((log) => (
                                    <TableRow key={log.id} className="hover:bg-slate-50">
                                        <TableCell className="font-medium whitespace-nowrap">
                                            {format(new Date(log.maintenance_date), 'dd/MM/yyyy')}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-sm">{log.assets?.asset_name}</span>
                                                <span className="text-xs text-muted-foreground">{log.assets?.asset_code}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="text-sm">{log.assets?.category}</span>
                                                <span className="text-xs text-muted-foreground">{log.assets?.department}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className={`whitespace-nowrap ${getTypeColor(log.maintenance_type)}`}>
                                                {getTypeLabel(log.maintenance_type)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="max-w-[250px]">
                                            <p className="truncate text-sm" title={log.notes}>
                                                {log.notes || '-'}
                                            </p>
                                        </TableCell>
                                        <TableCell className="max-w-[150px] truncate" title={log.performed_by}>
                                            {log.performed_by || '-'}
                                        </TableCell>
                                        <TableCell className="text-right font-medium whitespace-nowrap">
                                            {log.cost ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(log.cost) : '-'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="whitespace-nowrap">{log.status}</Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}
