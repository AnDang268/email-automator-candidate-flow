
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { QRParser } from "@/utils/QRParser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
    SelectValue
} from "@/components/ui/select";
import { Loader2, Scan, AlertTriangle, History } from "lucide-react";
import { format } from "date-fns";
import { PageLoading } from "@/components/ui/loading-states";

interface ScanSessionItem {
    id: string; // valid UUID or temp ID
    sku: string;
    product_name: string;
    lot_no: string;
    qty: number;
    timestamp: Date;
    status: 'success' | 'warning' | 'error';
    note?: string;
}

export default function DesktopScannerPage() {
    const { user } = useAuth();
    const { can } = usePermissions();
    const { toast } = useToast();
    const [warehouse, setWarehouse] = useState<string>(localStorage.getItem('selected_warehouse') || 'KHO_TONG');
    const [recentScans, setRecentScans] = useState<ScanSessionItem[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [lastScanned, setLastScanned] = useState<ScanSessionItem | null>(null);

    // Initial Load of History? Maybe just show session history to keep it fast.

    const handleWarehouseChange = (val: string) => {
        setWarehouse(val);
        localStorage.setItem('selected_warehouse', val);
    };

    const processScan = async (rawContent: string) => {
        if (!user) return;
        setIsProcessing(true);
        const processingToast = toast({ title: "Đang xử lý...", description: rawContent, duration: 1000 });

        try {
            const parsed = QRParser.parse(rawContent);

            // 1. Master Data Lookup
            let finalSku = parsed.sku;
            let finalName = parsed.product_name || 'Unknown Product';
            let status: 'success' | 'warning' = 'success';
            let note = parsed.note || '';

            if (parsed.metadata?.search_key) {
                const { data: masterData } = await supabase
                    .from('master_products')
                    .select('product_code, product_name')
                    .eq('search_key', parsed.metadata.search_key)
                    .maybeSingle();

                if (masterData) {
                    finalSku = masterData.product_code;
                    finalName = masterData.product_name || finalName;
                } else {
                    status = 'warning';
                    finalSku = parsed.metadata.search_key; // Fallback
                    note = `Mã lạ: ${parsed.metadata.search_key}`;
                    toast({
                        title: "Cảnh báo: Mã lạ",
                        description: `Không tìm thấy trong danh mục. Đã lưu với mã gốc: ${finalSku}`,
                        className: "bg-yellow-100 border-yellow-400 text-yellow-800"
                    });
                }
            }

            const scanQty = parsed.quantity || 1;
            const lotNo = parsed.lot_no || 'N/A';

            // 2. Log to Database
            const { error } = await supabase.from('scan_history').insert({
                user_id: user.id,
                warehouse: warehouse,
                sku: finalSku,
                product_name: finalName,
                lot_no: lotNo,
                scan_qty: scanQty,
                note: note,
                raw_content: rawContent
            });

            if (error) throw error;

            // 3. Update UI
            const newItem: ScanSessionItem = {
                id: crypto.randomUUID(),
                sku: finalSku || 'Unknown',
                product_name: finalName,
                lot_no: lotNo,
                qty: scanQty,
                timestamp: new Date(),
                status: status,
                note: note
            };

            setLastScanned(newItem);
            setRecentScans(prev => [newItem, ...prev].slice(0, 50)); // Keep last 50

            if (status === 'success') {
                toast({
                    title: "Đã lưu thành công",
                    description: `${finalSku} - ${lotNo} (+${scanQty})`,
                    className: "bg-green-100 border-green-400 text-green-800"
                });
            }

        } catch (e: any) {
            console.error(e);
            toast({ title: "Lỗi lưu dữ liệu", description: e.message, variant: "destructive" });
        } finally {
            setIsProcessing(false);
            if (processingToast) processingToast.dismiss();
        }
    };

    // Keyboard Listener
    useEffect(() => {
        let buffer = "";
        let lastKeyTime = Date.now();

        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore inputs
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

            const now = Date.now();
            // Reset buffer if gap > 100ms (Manual typing filter)
            if (now - lastKeyTime > 100) {
                if (buffer.length > 0 && e.key !== 'Enter') buffer = "";
            }
            lastKeyTime = now;

            if (e.key === 'Enter') {
                if (buffer.length > 0) {
                    processScan(buffer);
                    buffer = "";
                }
            } else if (e.key.length === 1) {
                buffer += e.key;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [warehouse]); // Re-bind if warehouse changes? processScan uses state `warehouse`.
    // Actually `processScan` is not in dependency array of effect, but it uses state.
    // We should probably rely on `warehouse` being in a Ref or include it in dependency.
    // If we include it, listener is removed/added on change, which is fine.

    if (!user) return <PageLoading message="Đang kiểm tra quyền..." />;

    if (!can.check('mobile_scanner.add')) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Card className="w-[400px]">
                    <CardHeader>
                        <CardTitle className="text-red-600 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5" />
                            Truy cập bị từ chối
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-gray-600">
                            Bạn không có quyền truy cập chức năng quét Desktop.
                            Vui lòng liên hệ quản trị viên để cấp quyền <code>mobile_scanner.add</code>.
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Scan className="w-8 h-8 text-blue-600" />
                        Desktop Scanner
                    </h1>
                    <p className="text-gray-500">Chế độ kiểm kho bằng súng quét (Không cần chuột)</p>
                </div>

                <div className="w-[300px]">
                    <Label>Kho làm việc hiện tại</Label>
                    <Select value={warehouse} onValueChange={handleWarehouseChange}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Chọn kho" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="KHO_TONG">Kho Tổng</SelectItem>
                            <SelectItem value="KHO_SX">Kho Sản Xuất</SelectItem>
                            <SelectItem value="KHO_BH">Kho Bảo Hành</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Main Status Display */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Last Scanned Card */}
                <Card className={`md:col-span-2 border-2 ${lastScanned ? (lastScanned.status === 'warning' ? 'border-yellow-400 bg-yellow-50' : 'border-green-500 bg-green-50') : 'border-gray-200'}`}>
                    <CardHeader>
                        <CardTitle className="flex justify-between items-center text-lg">
                            Trạng thái Quét
                            {isProcessing && <Loader2 className="animate-spin" />}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="min-h-[160px] flex flex-col justify-center items-center text-center">
                        {lastScanned ? (
                            <div className="space-y-2">
                                <div className="text-sm text-gray-500 uppercase tracking-wide">Vừa quét thành công</div>
                                <div className="text-4xl font-bold text-gray-900">{lastScanned.sku}</div>
                                <div className="text-xl text-gray-700">{lastScanned.product_name}</div>
                                <div className="flex items-center justify-center gap-4 mt-2">
                                    <Badge variant="outline" className="text-lg px-3 py-1">Lot: {lastScanned.lot_no}</Badge>
                                    <Badge className="text-lg px-3 py-1 bg-blue-600">Qty: {lastScanned.qty}</Badge>
                                </div>
                                {lastScanned.status === 'warning' && (
                                    <div className="text-yellow-700 font-medium flex items-center justify-center gap-2 mt-2">
                                        <AlertTriangle className="w-4 h-4" />
                                        Mã chưa có trong danh mục (Unknown)
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-gray-400 flex flex-col items-center">
                                <Scan className="w-16 h-16 mb-2 opacity-20" />
                                <p className="text-lg">Sẵn sàng. Hãy bắn mã...</p>
                                <p className="text-sm">(Đảm bảo trỏ chuột không nằm trong ô nhập liệu)</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Session Stats */}
                <Card>
                    <CardHeader>
                        <CardTitle>Phiên làm việc</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-center p-3 bg-gray-100 rounded-lg">
                            <span className="text-gray-600">Tổng số lần quét</span>
                            <span className="text-2xl font-bold">{recentScans.length}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-gray-100 rounded-lg">
                            <span className="text-gray-600">Tổng số lượng</span>
                            <span className="text-2xl font-bold text-blue-600">
                                {recentScans.reduce((sum, item) => sum + item.qty, 0)}
                            </span>
                        </div>
                        <Button variant="outline" className="w-full" onClick={() => setRecentScans([])}>
                            Xóa lịch sử phiên
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Scans Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="w-5 h-5" />
                        Lịch sử quét gần đây (Phiên này)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Thời gian</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead>Tên hàng</TableHead>
                                <TableHead>Lot No</TableHead>
                                <TableHead className="text-right">SL</TableHead>
                                <TableHead>Ghi chú</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentScans.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                                        Chưa có dữ liệu quét trong phiên này.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                recentScans.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-mono text-xs">
                                            {format(item.timestamp, "HH:mm:ss")}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {item.sku}
                                            {item.status === 'warning' && <AlertTriangle className="w-3 h-3 text-yellow-500 inline ml-1" />}
                                        </TableCell>
                                        <TableCell>{item.product_name}</TableCell>
                                        <TableCell>{item.lot_no}</TableCell>
                                        <TableCell className="text-right font-bold">{item.qty}</TableCell>
                                        <TableCell className="text-gray-500 text-sm">{item.note}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
