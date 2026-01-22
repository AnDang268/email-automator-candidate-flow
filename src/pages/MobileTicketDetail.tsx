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
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';
import { QRParser } from "@/utils/QRParser";
import { ExtractedData } from "@/types/mobileScanner";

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
    const { user, profile } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [ticket, setTicket] = useState<any>(null);
    const [items, setItems] = useState<TicketItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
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

        const { data, error, count } = await supabase
            .from('inventory_ticket_items')
            .select('*', { count: 'exact' })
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
        const parsed = QRParser.parse(raw);

        // --- 2-STEP MERGE LOGIC ---
        // 1. Create a potential merged result based on pendingScan + new parsed data
        //    (Does NOT modify pendingScan yet, just calculates what it WOULD look like)
        const mergedBase = {
            sku: pendingScan?.sku || parsed.sku || '',
            lot_no: pendingScan?.lot_no || parsed.lot_no || '',
            product_name: pendingScan?.product_name || parsed.product_name || '',
            quantity: parsed.quantity || pendingScan?.quantity || 0,
            unit: parsed.unit || pendingScan?.unit || '',
            raw: raw // The NEW raw content
        };

        // 2. Normalize for comparison (treat undefined/null as empty string)
        const normalize = (s: any) => String(s || '').trim();

        // 3. CHECK FOR DUPLICATE SCAN (Debounce)
        // If the new scan doesn't add any new info compared to what we already have pending, ignore it.
        // Or if it's identical to the CURRENT pending scan (e.g. scanning same QR1 twice).
        const isIdenticalToPending = pendingScan &&
            normalize(parsed.sku) === normalize(pendingScan.sku) &&
            normalize(parsed.lot_no) === normalize(pendingScan.lot_no) &&
            (!parsed.product_name && !parsed.quantity); // Ensure QR1 doesn't have Name/Qty usually

        if (isIdenticalToPending) {
            console.log("Duplicate partial scan ignored");
            return;
        }

        // 4. Determine if we have a "Complete" set of data
        //    Condition: Must have (Product Name OR SKU) AND Quantity > 0
        const isComplete = (mergedBase.product_name || mergedBase.sku) && mergedBase.quantity > 0;

        // 5. Check if this is a "New" scan sequence or a "Merge"
        //    If we already have pending data, and this new scan adds to it -> Merge
        //    If no pending data -> New

        if (isComplete) {
            // FULL DATA - Show Confirmation
            // Reset pending state
            setPendingScan(null);
            pendingScanRef.current = null;
            if (timerRef.current) clearInterval(timerRef.current);

            // Trigger Confirmation
            prepareConfirmation(mergedBase);
            toast({ title: "Đã quét xong", description: `${mergedBase.product_name} - ${mergedBase.quantity}` });

        } else {
            // PARTIAL DATA - Wait for second code
            setPendingScan(mergedBase);
            pendingScanRef.current = mergedBase;

            // Reset/Start Timer
            if (timerRef.current) clearInterval(timerRef.current);
            setTimeLeft(30);
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current!);
                        setPendingScan(null);
                        pendingScanRef.current = null;
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            // Feedback
            if (!parsed.product_name && !parsed.quantity) {
                toast({ title: "Đã quét Mã 1", description: "Vui lòng quét tiếp Mã Tên & Số lượng", className: "bg-blue-100 text-blue-800" });
            } else {
                toast({ title: "Thông tin chưa đủ", description: "Thiếu Tên hoặc Số lượng", variant: "destructive" });
            }
        }
    }, [pendingScan]);

    useEffect(() => {
        if (isScanning && videoRef.current) {
            codeReaderRef.current = new BrowserMultiFormatReader();
            codeReaderRef.current.decodeFromVideoDevice(
                selectedDeviceId,
                videoRef.current,
                (result, err) => {
                    if (result) {
                        handleScan(result.getText());
                    }
                }
            ).catch(err => console.error(err));
        } else {
            codeReaderRef.current?.reset();
        }
        return () => {
            codeReaderRef.current?.reset();
        };
    }, [isScanning, selectedDeviceId, handleScan]);


    // Added Logic for Editing
    const prepareConfirmation = (data: any, isEditMode: boolean = false, itemId: string | null = null) => {
        const robustData = {
            ...data,
            product_name: data.product_name || data.sku || '',
            sku: data.sku || '',
            lot_no: data.lot_no || '',
            quantity: data.quantity || 1
        };
        setConfirmData(robustData);
        setEditQty(String(robustData.quantity));
        setEditingItemId(isEditMode ? itemId : null); // Set editing ID
        setIsConfirmOpen(true);
        setIsScanning(false);
    };

    const handleSaveItem = async (qtyOverride?: number) => {
        const finalQty = qtyOverride !== undefined ? qtyOverride : parseFloat(editQty);

        if (!confirmData.product_name) {
            toast({ title: "Thiếu tên hàng", variant: "destructive" });
            return;
        }

        const itemPayload = {
            ticket_id: id,
            product_name: confirmData.product_name,
            sku: confirmData.sku || confirmData.product_name,
            lot_no: confirmData.lot_no || 'N/A',
            quantity: finalQty, // FIXED: Used 'quantity' instead of 'quantity_actual'
            unit: confirmData.unit || 'PCS',
            scanned_at: new Date().toISOString(),
            scanned_by: user?.id,
            metadata: {
                raw_qr: confirmData.raw,
                ...confirmData.metadata
            }
        };

        let result;

        if (editingItemId) {
            // UPDATE EXISTING ITEM
            result = await supabase
                .from('inventory_ticket_items')
                .update(itemPayload)
                .eq('id', editingItemId)
                .select()
                .single();
        } else {
            // INSERT NEW ITEM
            result = await supabase
                .from('inventory_ticket_items')
                .insert(itemPayload)
                .select()
                .single();
        }

        const { data: savedData, error } = result;

        if (error) {
            toast({ title: "Lỗi lưu", description: error.message, variant: "destructive" });
        } else if (savedData) {
            toast({ title: editingItemId ? "Đã cập nhật" : "Đã lưu", className: "bg-green-600 text-white" });
            setIsConfirmOpen(false);
            setDuplicateWarning({ isOpen: false });
            setEditingItemId(null); // Reset edit mode

            // Optimistic Update
            const newTicketItem: TicketItem = savedData as any;
            setItems(prev => {
                if (editingItemId) {
                    return prev.map(p => p.id === editingItemId ? newTicketItem : p);
                } else {
                    return [newTicketItem, ...prev];
                }
            });

            // Re-open scanner automatically ONLY if adding new
            if (!editingItemId) {
                setIsScanning(true);
            }
        }
    };

    const handleEditItem = (item: TicketItem) => {
        prepareConfirmation(item, true, item.id);
    };

    const handleDeleteItem = async (itemId: string) => {
        if (!confirm("Bạn có chắc chắn muốn xóa dòng này không?")) return;

        const { error } = await supabase
            .from('inventory_ticket_items')
            .delete()
            .eq('id', itemId);

        if (error) {
            toast({ title: "Lỗi xóa", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Đã xóa", className: "bg-green-600 text-white" });
            setItems(prev => prev.filter(i => i.id !== itemId));
        }
    };



    const startScanner = () => {
        setIsScanning(true);
    };


    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col">
            {/* Header */}
            <div className="bg-white border-b p-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm">
                <Button variant="ghost" size="icon" onClick={() => navigate('/mobile-ticket')}>
                    <ArrowLeft className="w-6 h-6" />
                </Button>
                <div>
                    <h1 className="font-bold text-lg">{ticket?.code}</h1>
                    <p className="text-xs text-zinc-500">{items.length} mặt hàng đã quét</p>
                </div>
            </div>

            {/* Pending Scan Alert */}
            {pendingScan && (
                <div className="bg-orange-50 p-4 border-b border-orange-200 animate-in slide-in-from-top">
                    <div className="flex justify-between items-start mb-2">
                        <div>
                            <h3 className="font-bold text-orange-800">Vẫn thiếu thông tin</h3>
                            <p className="text-sm text-orange-700">
                                Đang có: {pendingScan.sku || '?'}. Cần thêm: Tên & SL.
                            </p>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => {
                            setPendingScan(null);
                            pendingScanRef.current = null;
                            if (timerRef.current) clearInterval(timerRef.current);
                        }}>
                            <X className="w-4 h-4 text-orange-800" />
                        </Button>
                    </div>

                    <div className="flex items-center gap-2 text-orange-800 font-medium">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>CHỜ MÃ 2... ({timeLeft}S)</span>
                    </div>

                    <div className="mt-2 text-xs bg-white/50 p-2 rounded">
                        <p><strong>SKU:</strong> {pendingScan.sku}</p>
                        <p><strong>Lot:</strong> {pendingScan.lot_no}</p>
                    </div>
                    <p className="mt-2 text-xs text-center italic text-orange-600">Đang chờ quét mã Tên & Số Lượng...</p>
                </div>
            )}

            {/* Scanner View */}
            {isScanning ? (
                <div className="relative bg-black h-80 shrink-0 flex flex-col justify-center overflow-hidden">
                    <video ref={videoRef} className="w-full h-full object-cover opacity-80" />

                    {/* Overlay Guide */}
                    <div className="absolute inset-0 border-2 border-white/20 m-10 rounded-lg flex items-center justify-center pointer-events-none">
                        <div className="w-56 h-56 border-2 border-green-400 rounded-lg relative animate-pulse">
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-white -mb-1 -mr-1"></div>

                            {/* Scanning Line */}
                            <div className="absolute left-0 right-0 h-0.5 bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                        </div>
                    </div>

                    <div className="absolute bottom-4 left-0 right-0 flex justify-center z-20">
                        <div className="bg-black/60 px-4 py-2 rounded-full text-white text-xs">
                            Đưa mã QR vào khung hình
                        </div>
                    </div>

                    <div className="absolute top-4 right-4 z-20">
                        <Button variant="secondary" size="sm" onClick={() => setIsScanning(false)}>
                            Đóng Camera
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="h-40 flex flex-col items-center justify-center p-4 text-center text-zinc-400 bg-zinc-100 border-b">
                    <Scan className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-sm">Nhấn để quét</p>
                    <Button className="mt-2" size="sm" onClick={startScanner}>
                        <Scan className="w-4 h-4 mr-2" /> Bật Camera
                    </Button>
                </div>
            )}

            {/* Scanned Items List - Reverse Order */}
            <div className="bg-white border-t max-h-[40vh] overflow-y-auto">
                {items.length === 0 ? (
                    <div className="p-8 text-center text-zinc-400 text-sm">Chưa có ai quét</div>
                ) : (
                    <div className="divide-y">
                        {items.map((item, idx) => (
                            <div key={item.id} className={`p-3 ${idx === 0 ? 'bg-blue-50' : ''}`}>
                                <div className="flex justify-between items-start">
                                    <div className="flex-1 mr-2">
                                        <div className="font-medium text-zinc-900">{item.product_name}</div>
                                        <div className="text-xs text-zinc-500 font-mono mt-0.5">
                                            {item.sku} | Lot: {item.lot_no}
                                        </div>
                                        {item.metadata?.raw_qr && (
                                            <div className="text-[10px] text-zinc-400 mt-1 truncate max-w-[200px]">
                                                Raw: {item.metadata.raw_qr}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="font-bold text-blue-600 text-lg">
                                            {item.quantity} <span className="text-xs font-normal text-zinc-500">{item.unit}</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-400">
                                            {new Date(item.scanned_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                        <div className="flex gap-2 mt-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 w-8 p-0"
                                                onClick={() => handleEditItem(item)}
                                            >
                                                <Pencil className="h-4 w-4 text-zinc-600" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 w-8 p-0 border-red-200 text-red-500 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => handleDeleteItem(item.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Load More Button */}
                {hasMore && items.length > 0 && (
                    <div className="p-4 flex justify-center">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={loadMore}
                            disabled={isLoadingMore}
                            className="w-full text-zinc-500"
                        >
                            {isLoadingMore ? (
                                <><Loader2 className="w-3 h-3 animate-spin mr-2" /> Đang tải thêm...</>
                            ) : (
                                "Tải thêm cũ hơn"
                            )}
                        </Button>
                    </div>
                )}
            </div>

            {/* Confirmation Dialog */}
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

            {/* Duplicate Warning Dialog */}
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
        </div>
    );
}
