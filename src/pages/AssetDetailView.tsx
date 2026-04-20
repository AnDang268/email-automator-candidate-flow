
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { 
    Package, 
    User, 
    Building2, 
    MapPin, 
    Calendar, 
    CheckCircle2, 
    AlertTriangle, 
    Clock, 
    Cpu, 
    HardDrive, 
    Smartphone,
    ArrowLeft,
    Wrench,
    FileText,
    History
} from "lucide-react";
import { PageLoading } from "@/components/ui/loading-states";
import { cn } from "@/lib/utils";

export default function AssetDetailView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [asset, setAsset] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchAsset() {
            if (!id) return;

            try {
                setLoading(true);
                setError(null);

                // Helper to check if ID is likely a UUID
                const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
                
                let query = supabase
                    .from('assets')
                    .select('*, employees(full_name, email, department)');

                let result;
                
                if (isUUID) {
                    // Try ID first
                    result = await query.eq('id', id).single();
                    
                    // Handle 400 error - usually missing columns after a migration
                    if (result.error && result.error.code === '42703') {
                        console.warn("Schema mismatch detected, trying minimal query");
                        result = await supabase
                            .from('assets')
                            .select('id, asset_name, asset_code')
                            .eq('id', id)
                            .single();
                        
                        if (!result.error) {
                            setError("Lưu ý: Hệ thống cần cập nhật cấu trúc bảng. Vui lòng vào mục 'Quản lý tài sản' > 'Thiết kế & In Tem' > bấm nút 'Cập nhật cấu trúc Bảng' màu đỏ để sửa lỗi.");
                        }
                    }

                    // If UUID lookup fails, maybe the code happens to look like a UUID? 
                    if (result.error && result.error.code !== '42703') {
                        const fallbackResult = await supabase
                            .from('assets')
                            .select('id, asset_name, asset_code')
                            .or(`asset_code.eq."${id}",label_asset_code.eq."${id}"`)
                            .maybeSingle();
                        
                        if (fallbackResult.data) {
                            result = fallbackResult;
                        }
                    }
                } else {
                    // Not a UUID, search by code
                    result = await query
                        .or(`asset_code.eq."${id}",label_asset_code.eq."${id}"`)
                        .maybeSingle();

                    // Fallback for missing columns in .or() filter
                    if (result.error && (result.error.code === '42703' || result.error.message?.includes('column'))) {
                        result = await supabase
                            .from('assets')
                            .select('id, asset_name, asset_code')
                            .eq('asset_code', id)
                            .maybeSingle();
                    }
                }

                if (result.error && result.error.code !== 'PGRST116') throw result.error;
                if (!result.data) throw new Error("Không tìm thấy tài sản trong hệ thống");

                setAsset(result.data);
            } catch (err: any) {
                console.error("Error fetching asset:", err);
                if (err.code === '42703' || err.message?.includes('column')) {
                    setError("Cấu trúc bảng chưa đồng bộ. Vui lòng vào mục 'Quản lý tài sản' > 'Thiết kế & In Tem' > bấm nút 'Cập nhật cấu trúc Bảng' màu đỏ để sửa lỗi.");
                } else {
                    setError(err.message || "Có lỗi xảy ra khi tải thông tin tài sản");
                }
            } finally {
                setLoading(false);
            }
        }

        fetchAsset();
    }, [id]);

    const getStatusInfo = (status: string) => {
        switch (status) {
            case 'ACTIVE': return { label: 'Hoạt động', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 };
            case 'MAINTENANCE': return { label: 'Bảo trì', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Wrench };
            case 'RETIRED': return { label: 'Ngừng dùng', color: 'bg-zinc-100 text-zinc-700 border-zinc-200', icon: Clock };
            default: return { label: status, color: 'bg-zinc-100 text-zinc-700 border-zinc-200', icon: Package };
        }
    };

    if (loading) return <PageLoading message="Đang tải thông tin tài sản..." />;

    if (error || !asset) {
        return (
            <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6">
                    <AlertTriangle className="w-10 h-10" />
                </div>
                <h1 className="text-2xl font-black text-zinc-900 mb-2">Không tìm thấy tài sản</h1>
                <p className="text-zinc-500 mb-8 max-w-xs">{error || "Mã QR không hợp lệ hoặc tài sản đã bị xóa khỏi hệ thống."}</p>
                <Button onClick={() => navigate('/')} className="rounded-full px-8 bg-zinc-900">
                    Quay lại Trang chủ
                </Button>
            </div>
        );
    }

    const statusProps = getStatusInfo(asset.status);
    const StatusIcon = statusProps.icon;

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-12 font-geist">
            {/* Mobile-Friendly Header */}
            <div className="bg-white border-b sticky top-0 z-50 px-4 py-4 flex items-center justify-between shadow-sm">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full -ml-2">
                    <ArrowLeft className="w-5 h-5 text-zinc-600" />
                </Button>
                <h2 className="font-black text-zinc-900 tracking-tight">Thông tin Tài sản</h2>
                <div className="w-10" /> {/* Spacer */}
            </div>

            <div className="max-w-md mx-auto px-4 mt-6 space-y-6">
                {/* Hero Section */}
                <Card className="border-none shadow-xl shadow-zinc-200/50 rounded-3xl overflow-hidden bg-white">
                    <div className="h-2 w-full bg-gradient-to-r from-zinc-900 to-zinc-600" />
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                            <Badge variant="outline" className={cn("rounded-full px-3 py-1 font-bold text-[10px] uppercase tracking-wider", statusProps.color)}>
                                <StatusIcon className="w-3 h-3 mr-1.5" />
                                {statusProps.label}
                            </Badge>
                            <span className="text-[10px] font-black text-zinc-300 uppercase tracking-widest">
                                {asset.label_asset_code || asset.asset_code}
                            </span>
                        </div>

                        <h1 className="text-2xl font-black text-zinc-900 leading-tight mb-2">
                            {asset.asset_name}
                        </h1>
                        <p className="text-zinc-500 text-sm font-medium mb-6">
                            {asset.category} • {asset.manufacturer} {asset.model}
                        </p>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
                                <Label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Mã quản lý</Label>
                                <div className="font-bold text-zinc-800 font-mono tracking-tighter">{asset.label_asset_code || 'N/A'}</div>
                            </div>
                            <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
                                <Label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Ngày mua</Label>
                                <div className="font-bold text-zinc-800">{asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString('vi-VN') : 'N/A'}</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Assignment & Location */}
                <div className="grid grid-cols-1 gap-4">
                    <Card className="border-none shadow-lg shadow-zinc-100 rounded-3xl bg-white p-5">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                                <User className="w-6 h-6" />
                            </div>
                            <div>
                                <Label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Người sử dụng</Label>
                                <span className="font-black text-zinc-900">{asset.employees?.full_name || 'Chưa cấp phát'}</span>
                            </div>
                        </div>
                    </Card>

                    <Card className="border-none shadow-lg shadow-zinc-100 rounded-3xl bg-white p-5">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <div>
                                <Label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Phòng ban</Label>
                                <span className="font-black text-zinc-900">{asset.department || asset.employees?.department || 'N/A'}</span>
                            </div>
                        </div>
                    </Card>

                    <Card className="border-none shadow-lg shadow-zinc-100 rounded-3xl bg-white p-5">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600">
                                <MapPin className="w-6 h-6" />
                            </div>
                            <div>
                                <Label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Vị trí</Label>
                                <span className="font-black text-zinc-900">{asset.location || 'N/A'}</span>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Technical Specs Header */}
                <div className="flex items-center justify-between pt-4">
                    <h3 className="font-black text-zinc-900 uppercase tracking-widest text-xs flex items-center gap-2">
                        <Cpu className="w-4 h-4" /> Thông số kỹ thuật
                    </h3>
                </div>

                {/* Detailed Specs */}
                <div className="bg-white rounded-3xl shadow-lg shadow-zinc-100 border p-2 space-y-1">
                    {[
                        { icon: Cpu, label: 'CPU', value: asset.cpu },
                        { icon: HardDrive, label: 'RAM', value: asset.ram },
                        { icon: HardDrive, label: 'Ổ cứng', value: asset.storage },
                        { icon: Smartphone, label: 'S/N', value: asset.serial_number },
                        { icon: FileText, label: 'HĐH', value: asset.os },
                        { icon: History, label: 'Bảo hành', value: asset.warranty_end_date ? new Date(asset.warranty_end_date).toLocaleDateString('vi-VN') : null },
                    ].map((spec, i) => spec.value && (
                        <div key={i} className="flex items-center justify-between p-3 rounded-2xl hover:bg-zinc-50 transition-colors">
                            <div className="flex items-center gap-3">
                                <spec.icon className="w-4 h-4 text-zinc-400" />
                                <span className="text-sm font-bold text-zinc-500">{spec.label}</span>
                            </div>
                            <span className="text-sm font-black text-zinc-900">{spec.value}</span>
                        </div>
                    ))}
                </div>

                {/* Quick Actions */}
                <div className="pt-6 space-y-3">
                    <Button 
                        variant="destructive" 
                        className="w-full h-14 rounded-2xl shadow-lg shadow-red-100 gap-2 font-bold"
                        onClick={() => alert("Chức năng báo hỏng đang được phát triển")}
                    >
                        <AlertTriangle className="w-5 h-5" />
                        Báo hỏng / Cần bảo trì
                    </Button>
                    <p className="text-center text-[10px] text-zinc-400 italic">
                        Quét lúc: {new Date().toLocaleString('vi-VN')}
                    </p>
                </div>
            </div>
        </div>
    );
}
