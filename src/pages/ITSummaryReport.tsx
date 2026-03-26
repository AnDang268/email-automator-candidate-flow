import { useState, useEffect, useMemo } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    Cell
} from 'recharts';
import { Loader2, RefreshCw, Laptop, Key, ShoppingCart } from "lucide-react";

interface AssetData {
    id: string;
    category: string;
    department: string;
    status: string;
    purchase_price: number;
    employee_id: string | null;
}

interface DigitalResourceData {
    id: string;
    resource_type: string;
    status: string;
}

interface PurchaseRequestData {
    id: string;
    status: string;
    total_estimated_cost: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function ITSummaryReport() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [assets, setAssets] = useState<AssetData[]>([]);
    const [resources, setResources] = useState<DigitalResourceData[]>([]);
    const [purchases, setPurchases] = useState<PurchaseRequestData[]>([]);

    const fetchData = async () => {
        try {
            setLoading(true);

            // 1. Fetch Hardware
            const { data: assetsData, error: assetsError } = await supabase
                .from('assets')
                .select('id, category, department, status, purchase_price, employee_id');
            if (assetsError) throw assetsError;

            // 2. Fetch Digital Resources
            const { data: resourcesData, error: resourcesError } = await supabase
                .from('user_resources')
                .select('id, resource_type, status')
                .neq('resource_type', 'HARDWARE_DEVICE');
            if (resourcesError) throw resourcesError;

            // 3. Fetch Purchase Requests
            const { data: purchasesData, error: purchasesError } = await supabase
                .from('purchase_requests')
                .select('id, status, total_estimated_cost');
            // If table doesn't exist yet in user's env, fail silently or handle
            if (purchasesError) {
                console.warn('Purchase requests table error:', purchasesError);
            }

            setAssets(assetsData || []);
            setResources(resourcesData || []);
            setPurchases(purchasesData || []);

        } catch (error: any) {
            console.error('Error fetching summary:', error);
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
        fetchData();
    }, []);

    // --- Calculators ---
    const hardwareSummary = useMemo(() => {
        const totalQuantity = assets.length;
        const totalAllocated = assets.filter(a => a.employee_id).length;
        const totalValue = assets.reduce((sum, a) => sum + (a.purchase_price || 0), 0);
        return { totalQuantity, totalAllocated, totalValue, activeCount: assets.filter(a => a.status === 'ACTIVE').length };
    }, [assets]);

    const softwareSummary = useMemo(() => {
        const activeResources = resources.filter(r => r.status === 'ACTIVE').length;
        const totalResources = resources.length;
        return { activeResources, totalResources };
    }, [resources]);

    const procurementSummary = useMemo(() => {
        const pendingValue = purchases.filter(p => p.status === 'PENDING').reduce((sum, p) => sum + (p.total_estimated_cost || 0), 0);
        const pendingCount = purchases.filter(p => p.status === 'PENDING').length;
        const approvedCount = purchases.filter(p => p.status === 'APPROVED').length;
        return { pendingValue, pendingCount, approvedCount, totalRequests: purchases.length };
    }, [purchases]);

    const assetChartData = useMemo(() => {
        const map = new Map<string, number>();
        assets.forEach(a => {
            const cat = a.category || 'Khác';
            map.set(cat, (map.get(cat) || 0) + 1);
        });
        return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
    }, [assets]);

    const resourceChartData = useMemo(() => {
        const map = new Map<string, number>();
        resources.forEach(r => {
            const type = r.resource_type || 'Khác';
            map.set(type, (map.get(type) || 0) + 1);
        });
        return Array.from(map.entries()).map(([name, Quantity]) => ({ name, Quantity })).sort((a, b) => b.Quantity - a.Quantity);
    }, [resources]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Đang tải báo cáo tổng hợp...</span>
            </div>
        );
    }

    return (
        <div className="page-container flex flex-col h-screen overflow-hidden">
            <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
                <PageHeader
                    title="Báo cáo Tổng hợp IT"
                    description="Tổng quan Phần cứng, Tài khoản/Phần mềm và Mua sắm"
                    breadcrumbs={[
                        { label: "Dashboard", href: "/" },
                        { label: "Báo cáo IT", href: "/it-report" }
                    ]}
                >
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={fetchData} className="bg-white/20 border-white/40 text-white hover:bg-white/30 transition-all font-medium">
                            <RefreshCw className="mr-2 h-4 w-4" /> Làm mới
                        </Button>
                    </div>
                </PageHeader>
            </div>

            <div className="page-body p-6 overflow-y-auto">
                <div className="container mx-auto space-y-8">

            {/* Overview Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Hardware */}
                <Card className="rounded-xl shadow-sm border-blue-200 bg-blue-50/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-base font-semibold text-blue-900">Phần cứng (Hardware)</CardTitle>
                        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <Laptop className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight text-blue-950">{hardwareSummary.totalQuantity.toLocaleString()}</div>
                        <p className="text-sm text-blue-700 mt-1 mb-3">Tổng thiết bị đang quản lý</p>
                        <div className="space-y-1 text-sm text-blue-800">
                            <div className="flex justify-between">
                                <span>Đã cấp phát:</span>
                                <strong>{hardwareSummary.totalAllocated}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span>Tồn kho:</span>
                                <strong>{hardwareSummary.totalQuantity - hardwareSummary.totalAllocated}</strong>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-blue-200 mt-2">
                                <span>Ước tính giá trị:</span>
                                <strong>{hardwareSummary.totalValue.toLocaleString('vi-VN')} đ</strong>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Software */}
                <Card className="rounded-xl shadow-sm border-purple-200 bg-purple-50/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-base font-semibold text-purple-900">Tài khoản & Phần mềm</CardTitle>
                        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-purple-100 text-purple-600">
                            <Key className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight text-purple-950">{softwareSummary.totalResources.toLocaleString()}</div>
                        <p className="text-sm text-purple-700 mt-1 mb-3">Tổng số tài khoản / license</p>
                        <div className="space-y-1 text-sm text-purple-800">
                            <div className="flex justify-between">
                                <span>Đang hoạt động (Active):</span>
                                <strong>{softwareSummary.activeResources}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span>Đã thu hồi / Khác:</span>
                                <strong>{softwareSummary.totalResources - softwareSummary.activeResources}</strong>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Procurement */}
                <Card className="rounded-xl shadow-sm border-emerald-200 bg-emerald-50/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-base font-semibold text-emerald-900">Mua sắm (Procurement)</CardTitle>
                        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <ShoppingCart className="h-4 w-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight text-emerald-950">{procurementSummary.totalRequests.toLocaleString()}</div>
                        <p className="text-sm text-emerald-700 mt-1 mb-3">Tổng số yêu cầu mua sắm</p>
                        <div className="space-y-1 text-sm text-emerald-800">
                            <div className="flex justify-between">
                                <span>Chờ duyệt (Pending):</span>
                                <strong>{procurementSummary.pendingCount}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span>Đã duyệt (Approved):</span>
                                <strong>{procurementSummary.approvedCount}</strong>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-emerald-200 mt-2">
                                <span>Ngân sách chờ duyệt:</span>
                                <strong>{procurementSummary.pendingValue.toLocaleString('vi-VN')} đ</strong>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid gap-6 md:grid-cols-2">
                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader>
                        <CardTitle className="text-lg">Phân bổ Thiết bị theo Danh mục</CardTitle>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        {assetChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={assetChartData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        outerRadius={100}
                                        fill="#8884d8"
                                        dataKey="value"
                                        nameKey="name"
                                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    >
                                        {assetChartData.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-muted-foreground">Không có dữ liệu thiết bị</div>
                        )}
                    </CardContent>
                </Card>

                <Card className="rounded-xl shadow-sm border-zinc-200/60">
                    <CardHeader>
                        <CardTitle className="text-lg">Tài khoản & License (Theo loại)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {resourceChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={resourceChartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                    <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                    <YAxis tickLine={false} axisLine={false} />
                                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                    <Bar dataKey="Quantity" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Số lượng" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-muted-foreground">Không có dữ liệu tài khoản</div>
                        )}
                    </CardContent>
                </Card>
            </div>
                </div>
            </div>
        </div>
    );
}
