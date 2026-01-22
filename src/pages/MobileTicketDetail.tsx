import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Scan, Save, ArrowLeft, RefreshCw, X, Pencil, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { BrowserMultiFormatReader } from '@zxing/library';
import { QRParser } from "@/utils/QRParser";
import { ExtractedData } from "@/types/mobileScanner";
import { exportToExcel } from "@/utils/tableExport"; // Added import

interface TicketItem {
    id: string;
    ticket_id: string;
    product_name: string;
    sku: string;
    lot_no: string;
    quantity: number; // Changed from quantity_actual
    unit: string;
    scanned_at: string;
    scanned_by: string;
    notes?: string;
    metadata?: any;
}

export default function MobileTicketDetail() {
    // ... (existing state) ...
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [ticket, setTicket] = useState<any>(null);
    const [items, setItems] = useState<TicketItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    // const [processing, setProcessing] = useState(false);
    // const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
    const videoRef = useRef<HTMLVideoElement>(null);
    const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

    // Pagination State
    const PAGE_SIZE = 100;
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // --- NEW STATE FOR 2-STEP SCANNING ---
    const [pendingScan, setPendingScan] = useState<ExtractedData | null>(null);
    const pendingScanRef = useRef<ExtractedData | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const [timeLeft, setTimeLeft] = useState(0);

    // Confirmation Modal State
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmData, setConfirmData] = useState<any>({});
    const [editQty, setEditQty] = useState("");

    // NEW: Editing Mode
    const [editingItemId, setEditingItemId] = useState<string | null>(null);

    // Duplicate Warning Modal State
    const [duplicateWarning, setDuplicateWarning] = useState<{ isOpen: boolean, item?: TicketItem, newData?: any }>({ isOpen: false });


    const fetchTicketDetails = async () => {
        if (!id) return;
        const { data, error } = await supabase
            .from('inventory_tickets')
            .select('*, warehouse:inventory_warehouses(name)')
            .eq('id', id)
            .single();
        if (error) {
            toast({ title: "Lỗi tải phiếu", description: error.message, variant: "destructive" });
        } else {
            setTicket(data);
        }
    };

    const fetchTicketItems = async (isLoadMore = false) => {
        if (!id) return;
        setLoading(!isLoadMore);
        setIsLoadingMore(isLoadMore);

        const from = isLoadMore ? items.length : 0;
        const to = from + PAGE_SIZE - 1;

        // Fetch items with profile info (scanned_by -> profiles)
        const { data, error, count } = await supabase
            .from('inventory_ticket_items')
            .select('*, profiles:scanned_by(email, full_name)', { count: 'exact' })
            .eq('ticket_id', id)
            .order('scanned_at', { ascending: false })
            .range(from, to);

        if (error) {
            toast({ title: "Lỗi tải hàng hóa", description: error.message, variant: "destructive" });
        } else {
            const castedData = data as unknown as TicketItem[];
            setItems(prev => isLoadMore ? [...prev, ...castedData] : castedData);
            if (count !== null) {
                setHasMore(from + data.length < count);
            }
        }
        setLoading(false);
        setIsLoadingMore(false);
    };

    const loadMore = () => {
        fetchTicketItems(true);
    };

    useEffect(() => {
        fetchTicketDetails();
        fetchTicketItems();
    }, [id]);

    const handleScan = useCallback((raw: string) => {
        // ... existing handleScan content ...
    }, [pendingScan]);

// ... skipping to handleExport replacement ...

                    <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={() => {
                        try {
                            if (items.length === 0) {
                                toast({ title: "Thông báo", description: "Chưa có dữ liệu để xuất", variant: "default" });
                                return;
                            }
                            
                            // Prepare data with all fields
                            const exportData = items.map((item, index) => ({
                                stt: index + 1,
                                warehouse: ticket?.warehouse?.name || 'N/A',
                                product_name: item.product_name,
                                sku: item.sku,
                                lot_no: item.lot_no || '',
                                quantity: item.quantity,
                                unit: item.unit,
                                scanned_at: new Date(item.scanned_at).toLocaleString('vi-VN'),
                                scanned_by: (item as any).profiles?.full_name || (item as any).profiles?.email || item.scanned_by
                            }));

                            // Define explicit columns to prevent auto-formatting issues with Unicode
                            const columns = [
                                { key: 'stt', label: 'STT' },
                                { key: 'warehouse', label: 'Kho hàng' },
                                { key: 'product_name', label: 'Tên Sản Phẩm' },
                                { key: 'sku', label: 'Mã SKU' },
                                { key: 'lot_no', label: 'Lot No' },
                                { key: 'quantity', label: 'Số Lượng' },
                                { key: 'unit', label: 'Đơn Vị' },
                                { key: 'scanned_at', label: 'Ngày Quét' },
                                { key: 'scanned_by', label: 'Người Kiểm Kê' }
                            ];

                            exportToExcel(exportData, { 
                                filename: `Phieu_Kiem_Ke_${ticket?.code || id}`,
                                columns: columns
                            });
                            
                            toast({ title: "Thành công", description: "Đã xuất file Excel", className: "bg-green-600 text-white" });
                        } catch (err) {
                            console.error(err);
                            toast({ title: "Lỗi Export", description: "Không thể xuất file", variant: "destructive" });
                        }
                    }}>
                        <Save className="w-4 h-4" />
                    </Button>
                    <Button variant="default" size="sm" className="bg-blue-600 hover:bg-blue-700 h-9 px-3" onClick={startScanner}>
                        <Scan className="w-4 h-4 mr-2" /> Quét
                    </Button>
                </div >
            </div >

        {/* Pending Scan Alert */ }
    {
        pendingScan && (
            <div className="bg-orange-50 p-3 border-b border-orange-200 shrink-0">
                <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-orange-800 text-sm flex items-center gap-2">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Chờ mã 2 ({timeLeft}s)
                    </span>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => {
                        setPendingScan(null);
                        pendingScanRef.current = null;
                        if (timerRef.current) clearInterval(timerRef.current);
                    }}>
                        <X className="w-4 h-4 text-orange-800" />
                    </Button>
                </div>
                <div className="text-xs bg-white/60 p-1.5 rounded text-orange-900">
                    Có: <strong>{pendingScan.sku || '?'}</strong>. Thiếu: Tên & SL.
                </div>
            </div>
        )
    }

    {/* Scanner View (Full width/height overlay style or condensed) */ }
    {
        isScanning && (
            <div className="relative bg-black h-64 shrink-0 flex flex-col justify-center overflow-hidden">
                <video ref={videoRef} className="w-full h-full object-cover opacity-80" />
                <div className="absolute inset-0 border-2 border-white/20 m-8 rounded-lg flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-green-400 rounded-lg relative animate-pulse">
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -mr-1"></div>
                        <div className="absolute left-0 right-0 h-0.5 bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                    </div>
                </div>
                <div className="absolute top-2 right-2 z-20">
                    <Button variant="secondary" size="sm" className="h-8 text-xs bg-white/20 hover:bg-white/40 text-white border-none" onClick={() => setIsScanning(false)}>
                        Đóng
                    </Button>
                </div>
            </div>
        )
    }

    {/* Scanned Items List - Flexible Height */ }
    <div className="flex-1 bg-white overflow-y-auto min-h-0">
        {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400 text-sm p-8">
                <Scan className="w-12 h-12 mb-3 opacity-20" />
                <p>Chưa có dữ liệu</p>
                <Button variant="outline" className="mt-4" onClick={startScanner}>Bắt đầu quét</Button>
            </div>
        ) : (
            <div className="divide-y pb-20"> {/* pb-20 to ensure last item not hidden by potential fab if we used one */}
                {items.map((item, idx) => (
                    <div key={item.id} className={`p-3 ${idx === 0 ? 'bg-blue-50/50' : ''}`}>
                        <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                                <div className="font-medium text-zinc-900 text-sm truncate">{item.product_name}</div>
                                <div className="text-xs text-zinc-500 font-mono mt-0.5 flex items-center gap-2">
                                    <span>{item.sku}</span>
                                    {item.lot_no && (
                                        <span className="bg-zinc-100 px-1.5 py-0.5 rounded text-[10px] border">
                                            Lot: {item.lot_no}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="shrink-0 flex flex-col items-end">
                                <div className="font-bold text-blue-600 text-base">
                                    {item.quantity} <span className="text-[10px] font-normal text-zinc-400">{item.unit}</span>
                                </div>

                                <div className="flex items-center gap-1 mt-1.5">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 hover:bg-zinc-100"
                                        onClick={() => handleEditItem(item)}
                                    >
                                        <Pencil className="h-3.5 w-3.5 text-zinc-500" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 hover:bg-red-50 text-red-400 hover:text-red-600"
                                        onClick={() => handleDeleteItem(item.id)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Load More Trigger */}
                {hasMore && (
                    <div className="p-4 flex justify-center">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={loadMore}
                            disabled={isLoadingMore}
                            className="text-xs text-zinc-500 w-full"
                        >
                            {isLoadingMore ? <Loader2 className="w-3 h-3 animate-spin" /> : "Tải thêm"}
                        </Button>
                    </div>
                )}
            </div>
        )}
    </div>

    {/* Confirmation Dialog */ }
    <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="sm:max-w-md w-[95%] fixed left-1/2 top-[20%] -translate-x-1/2 translate-y-0 rounded-xl">
            <DialogHeader>
                <DialogTitle>Xác nhận thông tin</DialogTitle>
                <DialogDescription>Kiểm tra và sửa lại số lượng nếu cần</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
                <div className="space-y-1">
                    <Label>Tên hàng hóa</Label>
                    <div className="p-2 bg-zinc-100 rounded text-sm font-medium">
                        {confirmData.product_name}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <Label>SKU / Mã</Label>
                        <div className="p-2 bg-zinc-100 rounded text-sm font-mono">
                            {confirmData.sku}
                        </div>
                    </div>
                    <div className="space-y-1">
                        <Label>Lot Number</Label>
                        <div className="p-2 bg-zinc-100 rounded text-sm font-mono">
                            {confirmData.lot_no}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>Số lượng thực tế</Label>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            className="h-12 w-12 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setEditQty(prev => String(Math.max(0, parseFloat(prev || '0') - 1)))}
                        >
                            -
                        </Button>
                        <Input
                            type="number"
                            className="h-12 text-center text-lg font-bold border-blue-200 focus:border-blue-500"
                            value={editQty}
                            onChange={e => setEditQty(e.target.value)}
                            onFocus={e => e.target.select()}
                        />
                        <Button
                            variant="outline"
                            className="h-12 w-12 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setEditQty(prev => String(parseFloat(prev || '0') + 1))}
                        >
                            +
                        </Button>
                    </div>
                </div>

                {/* Debug Raw for Transparency */}
                <div className="mt-2 p-2 bg-zinc-50 rounded border border-zinc-100 max-h-20 overflow-y-auto">
                    <p className="text-[10px] text-zinc-400 font-mono break-all leading-tight">
                        <span className="font-bold">Mã gốc Scan:</span><br />
                        {confirmData.raw}
                    </p>
                </div>

            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-row">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={() => handleSaveItem()}>
                    <Save className="w-4 h-4 mr-2" /> Lưu Phiếu
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    {/* Duplicate Warning Dialog */ }
            <Dialog open={duplicateWarning.isOpen} onOpenChange={(open) => !open && setDuplicateWarning({ isOpen: false })}>
                <DialogContent className="border-red-200">
                    <DialogHeader>
                        <DialogTitle className="text-red-600 flex items-center gap-2">
                            ⚠️ Cảnh báo trùng lặp
                        </DialogTitle>
                        <DialogDescription>
                            Mã này vừa được quét cách đây ít phút.
                        </DialogDescription>
                    </DialogHeader>

                    {duplicateWarning.item && (
                        <div className="bg-red-50 p-3 rounded text-sm space-y-1">
                            <p><strong>Đã quét:</strong> {new Date(duplicateWarning.item.scanned_at).toLocaleTimeString()}</p>
                            <p><strong>Tên:</strong> {duplicateWarning.item.product_name}</p>
                            <p><strong>SKU:</strong> {duplicateWarning.item.sku}</p>
                            <p><strong>SL cũ:</strong> {duplicateWarning.item.quantity}</p>
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:justify-start">
                        <Button variant="outline" onClick={() => {
                            setDuplicateWarning({ isOpen: false });
                            setIsScanning(true);
                        }}>
                            Hủy bỏ (Không lưu)
                        </Button>
                        <Button variant="destructive" onClick={() => handleSaveItem(duplicateWarning.newData?.quantity)}>
                            Vẫn lưu tiếp
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <style>{`
                @keyframes scan {
                    0%, 100% { top: 0%; opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { top: 100%; opacity: 0; }
                }
            `}</style>
        </div >
    );
}
