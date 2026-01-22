import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Scan, Save, ArrowLeft, RefreshCw, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';
import { QRParser } from "@/utils/QRParser";
import { ExtractedData } from "@/types/mobileScanner";

interface TicketItem {
    id: string;
    ticket_id: string;
    product_name: string;
    sku: string; // SKU is mandatory in DB, but might be missing from partial scan
    lot_no: string;
    quantity_expected: number;
    quantity_actual: number;
    unit: string;
    scanned_at: string;
    scanned_by: string;
    notes?: string;
    metadata?: any;
}

export default function MobileTicketDetail() {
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
    const PAGE_SIZE = 50;
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // --- NEW STATE FOR 2-STEP SCANNING ---
    const [pendingScan, setPendingScan] = useState<ExtractedData | null>(null);
    const pendingScanRef = useRef<ExtractedData | null>(null); // Ref for immediate access in loop
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const [timeLeft, setTimeLeft] = useState(0);

    // Confirmation Modal State
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmData, setConfirmData] = useState<Partial<TicketItem>>({});
    const [editQty, setEditQty] = useState("");

    // Duplicate Warning Modal State
    const [duplicateWarning, setDuplicateWarning] = useState<{ isOpen: boolean, item?: TicketItem, newData?: any }>({ isOpen: false });

    useEffect(() => {
        fetchTicketDetails();
        return () => {
            stopScanner();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [id]);

    const fetchTicketDetails = async () => {
        if (!id) return;
        setLoading(true);
        const { data: t, error: te } = await supabase.from('inventory_tickets').select('*').eq('id', id).single();
        if (te) {
            toast({ title: "Lỗi", description: "Không tìm thấy phiếu", variant: "destructive" });
            navigate('/mobile/tickets');
            return;
        }
        setTicket(t);

        // Initial fetch (first page)
        await fetchItems(0, true);
        setLoading(false);
    };

    const fetchItems = async (offset: number, isRefresh: boolean = false) => {
        if (!id) return;
        const { data: i, error: ie } = await supabase
            .from('inventory_ticket_items')
            .select('*')
            .eq('ticket_id', id)
            .order('scanned_at', { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);

        if (ie) {
            toast({ title: "Lỗi tải dữ liệu", variant: "destructive" });
            return;
        }

        const newItems = i || [];
        if (isRefresh) {
            setItems(newItems);
        } else {
            setItems(prev => [...prev, ...newItems]);
        }

        // Determine if there are more items
        if (newItems.length < PAGE_SIZE) {
            setHasMore(false);
        } else {
            setHasMore(true);
        }
    };

    const loadMore = async () => {
        if (!hasMore || isLoadingMore) return;
        setIsLoadingMore(true);
        await fetchItems(items.length);
        setIsLoadingMore(false);
    };

    const startScanner = async () => {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(d => d.kind === 'videoinput');
            setDevices(videoDevices);
            if (videoDevices.length > 0) {
                // Prefer back camera
                const backCamera = videoDevices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('environment'));
                setSelectedDeviceId(backCamera ? backCamera.deviceId : videoDevices[0].deviceId);
            }
            setIsScanning(true);
        } catch (e) {
            toast({ title: "Lỗi Camera", description: "Không thể truy cập camera", variant: "destructive" });
        }
    };

    useEffect(() => {
        if (isScanning && selectedDeviceId && videoRef.current) {
            const codeReader = new BrowserMultiFormatReader();
            codeReaderRef.current = codeReader;
            codeReader.decodeFromVideoDevice(selectedDeviceId, videoRef.current, (result, err) => {
                if (result) {
                    handleScan(result.getText());
                }
            });
        } else {
            stopScanner();
        }
    }, [isScanning, selectedDeviceId]);

    const stopScanner = () => {
        if (codeReaderRef.current) {
            codeReaderRef.current.reset();
            codeReaderRef.current = null;
        }
    };

    const handleScan = async (text: string) => {
        if (processing) return;
        setProcessing(true);

        try {
            console.log("Raw Scan:", text);
            const parsed = QRParser.parse(text);
            console.log("Parsed Data:", parsed);

            // Normalize for comparison
            const normalize = (s?: string) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
            const parsedSkuNorm = normalize(parsed.sku || parsed.product_name);

            // --- WAITING_QR2 LOGIC (Use Ref for Sync Check) ---
            if (pendingScanRef.current) {
                console.log("Found Pending Scan (Ref):", pendingScanRef.current);

                // 0. Create Merged Base (WITHOUT Modifying Raw yet)
                // This allows us to check if the new scan actually adds anything new
                const mergedBase = {
                    ...pendingScanRef.current,
                    // Merge metadata (preserve invoice_no from QR2 if present)
                    metadata: { ...pendingScanRef.current.metadata, ...parsed.metadata }
                };

                // 1. Fill missing SKU/Lot/Qty
                if (!mergedBase.sku && parsed.sku) mergedBase.sku = parsed.sku;
                if (!mergedBase.lot_no && parsed.lot_no) mergedBase.lot_no = parsed.lot_no;
                if (!mergedBase.quantity && parsed.quantity) mergedBase.quantity = parsed.quantity;

                // 2. Name Strategy: Trust QR2 for Name if provided
                if (parsed.product_name) {
                    mergedBase.product_name = parsed.product_name;
                }

                // 3. Fallback: Raw code to Lot or SKU
                // Modified strategy: If SKU is still missing but we have a Name (which might be the code), use Name as SKU.
                if (!mergedBase.sku && mergedBase.product_name) {
                    mergedBase.sku = mergedBase.product_name;
                }

                if (!mergedBase.lot_no && !parsed.lot_no && !parsed.sku && !parsed.quantity && parsed.raw.length < 30) {
                    // If the other scan was just a short string, maybe it's the Lot?
                    mergedBase.lot_no = parsed.raw;
                }

                // 4. CHECK FOR NO CHANGE (Debounce/Flicker Prevention)
                const safeStr = (v: any) => (v === null || v === undefined) ? '' : String(v).trim();
                const isSame = (
                    safeStr(mergedBase.sku) === safeStr(pendingScanRef.current.sku) &&
                    safeStr(mergedBase.lot_no) === safeStr(pendingScanRef.current.lot_no) &&
                    safeStr(mergedBase.product_name) === safeStr(pendingScanRef.current.product_name) &&
                    safeStr(mergedBase.quantity) === safeStr(pendingScanRef.current.quantity)
                );

                if (isSame) {
                    // Ignored duplicate scan to prevent flicker & raw string growth
                    setProcessing(false);
                    return;
                }

                // 5. Construct Final Merged Object (Append Raw only if changing)
                const merged = {
                    ...mergedBase,
                    raw: `${pendingScanRef.current.raw} + ${parsed.raw}`
                };

                console.log("Merged Result:", merged);

                // VALIDATION: Only confirm if we have enough info (Name & Qty)
                // Note: quantity can be 0 theoretically, but usually > 0.
                if (merged.product_name && merged.quantity !== undefined && merged.quantity !== null) {
                    // Reset Pending State
                    setPendingScan(null);
                    pendingScanRef.current = null; // Clear Ref immediately
                    if (timerRef.current) clearInterval(timerRef.current);

                    // Proceed to Confirmation
                    toast({
                        title: "Đã gộp mã 2",
                        description: `Đã cập nhật đủ thông tin.`,
                        className: "bg-green-600 text-white"
                    });

                    prepareConfirmation(merged);
                } else {
                    // STILL INCOMPLETE -> Update Pending State with merged data
                    console.log("Merged but still incomplete:", merged);
                    setPendingScan(merged);
                    pendingScanRef.current = merged;

                    toast({
                        title: "Vẫn thiếu thông tin",
                        description: `Đang có: ${merged.sku || '?'}. Cần thêm: Tên & SL.`,
                        className: "bg-orange-600 text-white"
                    });
                }

                setProcessing(false);
                return;
            }

            // --- FRESH SCAN LOGIC ---

            // 1. Check Duplicates (5 mins)
            const recentDuplicate = items.find(i => {
                const itemSkuNorm = normalize(i.sku || i.product_name);
                const isMatch = itemSkuNorm && parsedSkuNorm && itemSkuNorm === parsedSkuNorm;
                if (!isMatch) return false;

                const timeDiff = new Date().getTime() - new Date(i.scanned_at).getTime();
                return timeDiff < 5 * 60 * 1000; // 5 minutes
            });

            if (recentDuplicate) {
                // Show Duplicate Warning
                setDuplicateWarning({
                    isOpen: true,
                    item: recentDuplicate,
                    newData: parsed
                });
                setIsScanning(false); // Pause scanner
                setProcessing(false);
                return;
            }

            // 2. Determine Next Step
            // Require Product Name to be considered "Complete"
            if (parsed.sku && parsed.lot_no && parsed.quantity && parsed.product_name) {
                // Full Info -> Confirm
                prepareConfirmation(parsed);
            } else {
                // Partial Info -> Wait for QR2
                console.log("Partial Scan Detected, waiting for QR2...");
                setPendingScan(parsed);
                pendingScanRef.current = parsed; // Sync Ref
                startTimer();

                toast({
                    title: "Đã quét Mã 1",
                    description: `Đang chờ quét mã Tên & Số Lượng... (${parsed.sku || 'Unknown'})`,
                    className: "bg-blue-600 text-white"
                });
            }

        } catch (e) {
            console.error(e);
            toast({ title: "Lỗi xử lý", variant: "destructive" });
        } finally {
            setTimeout(() => setProcessing(false), 1000); // Debounce scan interval
        }
    };

    const startTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setTimeLeft(30);
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    // Timeout -> Clear Pending
                    setPendingScan(null);
                    pendingScanRef.current = null;
                    if (timerRef.current) clearInterval(timerRef.current);
                    toast({ title: "Hết thời gian chờ", description: "Vui lòng quét lại", variant: "destructive" });
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const prepareConfirmation = (data: any) => {
        const robustData = {
            ...data,
            product_name: data.product_name || data.sku || '',
            sku: data.sku || '',
            lot_no: data.lot_no || '',
            quantity: data.quantity || 1
        };
        setConfirmData(robustData);
        setEditQty(String(robustData.quantity));
        setIsConfirmOpen(true);
        setIsScanning(false); // Close scanner to show dialog
    };

    const handleSaveItem = async (qtyOverride?: number) => {
        const finalQty = qtyOverride !== undefined ? qtyOverride : parseFloat(editQty);

        if (!confirmData.product_name) { // Validate Name
            toast({ title: "Thiếu tên hàng", variant: "destructive" });
            return;
        }

        const newItem = {
            ticket_id: id,
            product_name: confirmData.product_name,
            sku: confirmData.sku || confirmData.product_name, // Fallback
            lot_no: confirmData.lot_no || 'N/A',
            quantity_actual: finalQty,
            quantity_expected: 0, // Default for blind count
            unit: confirmData.unit || 'PCS',
            scanned_at: new Date().toISOString(),
            scanned_by: user?.id,
            metadata: {
                raw_qr: confirmData.raw,
                ...confirmData.metadata
            }
        };

        const { data: insertedData, error } = await supabase
            .from('inventory_ticket_items')
            .insert(newItem)
            .select()
            .single();

        if (error) {
            toast({ title: "Lỗi lưu", description: error.message, variant: "destructive" });
        } else if (insertedData) {
            toast({ title: "Đã lưu", className: "bg-green-600 text-white" });
            setIsConfirmOpen(false);
            setDuplicateWarning({ isOpen: false });

            // Manual state update to avoid full re-fetch
            const newTicketItem: TicketItem = insertedData as any;
            setItems(prev => [newTicketItem, ...prev]);

            // Re-open scanner automatically
            setIsScanning(true);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col">
            {/* Header */}
            <div className="bg-white border-b p-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm">
                <Button variant="ghost" size="icon" onClick={() => navigate('/mobile/tickets')}>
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
                <div className="relative bg-black flex-1 flex flex-col justify-center overflow-hidden">
                    <video ref={videoRef} className="w-full h-full object-cover opacity-80" />

                    {/* Overlay Guide */}
                    <div className="absolute inset-0 border-2 border-white/20 m-12 rounded-lg flex items-center justify-center pointer-events-none">
                        <div className="w-64 h-64 border-2 border-green-400 rounded-lg relative animate-pulse">
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-white -mb-1 -mr-1"></div>

                            {/* Scanning Line */}
                            <div className="absolute left-0 right-0 h-0.5 bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                        </div>
                    </div>

                    <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                        <div className="bg-black/60 px-4 py-2 rounded-full text-white text-sm">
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
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-400">
                    <Scan className="w-16 h-16 mb-4 opacity-20" />
                    <p>Nhấn nút quét để bắt đầu</p>
                    <Button className="mt-4" onClick={startScanner}>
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
                                    <div>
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
                                    <div className="text-right">
                                        <div className="font-bold text-blue-600 text-lg">
                                            {item.quantity_actual} <span className="text-xs font-normal text-zinc-500">{item.unit}</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-400 mt-1">
                                            {new Date(item.scanned_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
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
                <DialogContent className="sm:max-w-md top-[20%] translate-y-0">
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
                            <p><strong>SL cũ:</strong> {duplicateWarning.item.quantity_actual}</p>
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
