import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom"; // Fixed: Added imports
import { usePermissions } from "@/hooks/usePermissions";
import { useAuth } from "@/hooks/useAuth"; // Fixed: Added hook
import { useToast } from "@/hooks/use-toast"; // Fixed: Added hook
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Scan, ArrowLeft, Save, Keyboard, RefreshCw, X, Pencil, Trash2, Filter } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { QRParser } from "@/utils/QRParser";
import { ExtractedData } from "@/types/mobileScanner";
import { BrowserMultiFormatReader, BarcodeFormat, DecodeHintType } from "@zxing/library";
import { exportToExcel } from "@/utils/tableExport"; // Fixed: Correct path

interface TicketItem {
    id: string;
    ticket_id: string;
    product_name: string;
    sku: string;
    lot_no: string | null;
    quantity: number;
    unit: string;
    scanned_at: string;
    scanned_by: string;
    employees?: {
        full_name: string;
        employee_code: string;
    };
    metadata?: any;
}

export default function MobileTicketDetail() {
    // ... (existing state) ...
    const { id } = useParams<{ id: string }>();
    const { user, profile } = useAuth();
    const { can } = usePermissions(); // Added hook usage
    const navigate = useNavigate();
    const { toast } = useToast();
    const [ticket, setTicket] = useState<any>(null);
    const [items, setItems] = useState<TicketItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    // const [processing, setProcessing] = useState(false);
    // const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedDeviceId] = useState<string>("");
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

    // Manual Input State
    const [isManualOpen, setIsManualOpen] = useState(false);
    const [manualForm, setManualForm] = useState({
        sku: "",
        product_name: "",
        quantity: "",
        lot_no: ""
    });

    // NEW: Editing Mode
    const [editingItemId, setEditingItemId] = useState<string | null>(null);

    // Duplicate Warning Modal State
    const [duplicateWarning, setDuplicateWarning] = useState<{ isOpen: boolean, item?: TicketItem, newData?: any }>({ isOpen: false });

    // Filter Logic
    const [selectedScanner, setSelectedScanner] = useState<string>("all");

    // Extract unique scanners
    const uniqueScanners = items.reduce<{ id: string, name: string }[]>((acc, item) => {
        // Prefer employee info, fallback to scanned_by raw ID
        const empName = item.employees?.full_name || 'Unknown';
        const empId = item.scanned_by;

        if (!acc.find(s => s.id === empId)) {
            acc.push({ id: empId, name: empName });
        }
        return acc;
    }, []);

    const filteredItems = items.filter(item => {
        if (selectedScanner === "all") return true;
        return item.scanned_by === selectedScanner;
    });


    const fetchTicketDetails = async () => {
        // DEBUG PERMISSION
        console.log("MOBILE SCANNER PERMS:", {
            checkDelete: can.check("mobile_scanner.delete"),
            userRole: profile?.role_code,
            fullPerms: can
        });

        if (!id) return;
        const { data, error } = await supabase
            .from('inventory_tickets')
            .select('*, warehouse:inventory_warehouses(name)')
            .eq('id', id)
            .maybeSingle();

        if (error) {
            console.error("Fetch Error:", error);
            toast({ title: "Lỗi tải phiếu", description: error.message, variant: "destructive" });
        } else if (!data) {
            toast({ title: "Không tìm thấy", description: "Phiếu kiểm kê không tồn tại hoặc đã bị xóa.", variant: "destructive" });
        } else {
            // Robust handling for warehouse join (sometimes returns array depending on FK uniqueness)
            const safeData = {
                ...data,
                warehouse: Array.isArray(data.warehouse) ? data.warehouse[0] : data.warehouse
            };
            setTicket(safeData);
        }
    };

    const fetchTicketItems = async (isLoadMore = false) => {
        if (!id) return;
        setLoading(!isLoadMore);
        setIsLoadingMore(isLoadMore);

        const from = isLoadMore ? items.length : 0;
        const to = from + PAGE_SIZE - 1;

        // Fetch items with employee info (scanned_by -> employees)
        // Robust query: Try join, fallback to normal query if relationship missing
        let result = await supabase
            .from('inventory_ticket_items')
            .select('*, employees(full_name, employee_code)', { count: 'exact' })
            .eq('ticket_id', id)
            .order('scanned_at', { ascending: false })
            .range(from, to);

        if (result.error && result.error.message.includes('relationship')) {
            console.warn("Falling back to non-join query for inventory_ticket_items");
            result = await supabase
                .from('inventory_ticket_items')
                .select('*', { count: 'exact' })
                .eq('ticket_id', id)
                .order('scanned_at', { ascending: false })
                .range(from, to);
        }

        if (result.error) {
            toast({ title: "Lỗi tải hàng hóa", description: result.error.message, variant: "destructive" });
        } else {
            const data = result.data || [];
            const count = result.count;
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
        const mergedBase = {
            sku: pendingScan?.sku || parsed.sku || '',
            lot_no: pendingScan?.lot_no || parsed.lot_no || '',
            product_name: pendingScan?.product_name || parsed.product_name || '',
            quantity: parsed.quantity || pendingScan?.quantity || 0,
            unit: parsed.unit || pendingScan?.unit || '',
            raw: raw
        };

        const normalize = (s: any) => String(s || '').trim();

        const isIdenticalToPending = pendingScan &&
            normalize(parsed.sku) === normalize(pendingScan.sku) &&
            normalize(parsed.lot_no) === normalize(pendingScan.lot_no) &&
            (!parsed.product_name && !parsed.quantity);

        if (isIdenticalToPending) {
            console.log("Duplicate partial scan ignored");
            return;
        }

        const isComplete = (mergedBase.product_name || mergedBase.sku) && mergedBase.quantity > 0;

        if (isComplete) {
            setPendingScan(null);
            pendingScanRef.current = null;
            if (timerRef.current) clearInterval(timerRef.current);
            prepareConfirmation(mergedBase);
            toast({ title: "Đã quét xong", description: `${mergedBase.product_name} - ${mergedBase.quantity}` });
        } else {
            setPendingScan(mergedBase);
            pendingScanRef.current = mergedBase;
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

            if (!parsed.product_name && !parsed.quantity) {
                toast({ title: "Đã quét Mã 1", description: "Vui lòng quét tiếp Mã Tên & Số lượng", className: "bg-blue-100 text-blue-800" });
            } else {
                toast({ title: "Thông tin chưa đủ", description: "Thiếu Tên hoặc Số lượng", variant: "destructive" });
            }
        }
    }, [pendingScan]);

    useEffect(() => {
        if (isScanning && videoRef.current) {
            // Optimization: Restrict specific formats for faster detection
            const hints = new Map();
            const formats = [
                BarcodeFormat.QR_CODE,
                BarcodeFormat.CODE_128,
                BarcodeFormat.EAN_13,
                BarcodeFormat.EAN_8,
                BarcodeFormat.CODE_39,
                BarcodeFormat.UPC_A,
                BarcodeFormat.UPC_E
            ];
            hints.set(DecodeHintType.POSSIBLE_FORMATS, formats);

            codeReaderRef.current = new BrowserMultiFormatReader(hints);

            codeReaderRef.current.decodeFromVideoDevice(
                selectedDeviceId,
                videoRef.current,
                (result) => {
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
        setEditingItemId(isEditMode ? itemId : null);
        setIsConfirmOpen(true);
        setIsScanning(false);
    };

    const handleSaveItem = async (qtyOverride?: number) => {
        const finalQty = qtyOverride !== undefined ? qtyOverride : parseFloat(editQty);

        if (!confirmData.product_name) {
            toast({ title: "Thiếu tên hàng", variant: "destructive" });
            return;
        }

        // Fix: Prioritize Current User (Scanner) over Ticket Owner
        const scannedBy = profile?.employee_id || ticket?.checker_id;

        if (!scannedBy) {
            toast({
                title: "Lỗi người quét",
                description: "Phiếu hoặc tài khoản của bạn chưa được liên kết với nhân viên. Vui lòng kiểm tra lại.",
                variant: "destructive"
            });
            console.error("Save denied: No employee mapping found.", { ticket_checker: ticket?.checker_id, profile_emp: profile?.employee_id });
            return;
        }

        const itemPayload = {
            ticket_id: id,
            product_name: confirmData.product_name,
            sku: confirmData.sku || confirmData.product_name,
            lot_no: confirmData.lot_no || 'N/A',
            quantity: finalQty,
            unit: confirmData.unit || 'PCS',
            scanned_at: new Date().toISOString(),
            scanned_by: scannedBy,
            metadata: {
                raw_qr: confirmData.raw,
                ...confirmData.metadata
            }
        };

        let result;

        if (editingItemId) {
            result = await supabase
                .from('inventory_ticket_items')
                .update(itemPayload)
                .eq('id', editingItemId)
                .select()
                .single();
        } else {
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
            setEditingItemId(null);

            // Optimistic Update with profile shim if needed or refetch
            // For now just spread savedData
            const newTicketItem: TicketItem = savedData as any;
            setItems(prev => {
                if (editingItemId) {
                    return prev.map(p => p.id === editingItemId ? newTicketItem : p);
                } else {
                    return [newTicketItem, ...prev];
                }
            });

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

    const handleExport = async () => {
        try {
            toast({ title: "Đang chuẩn bị dữ liệu...", description: "Vui lòng đợi trong giây lát." });

            // Fetch ALL items for this ticket from DB to ensure completeness (ignoring UI pagination)
            let allTicketItems: TicketItem[] = [];
            let from = 0;
            const FETCH_SIZE = 1000;

            while (true) {
                const { data, error } = await supabase
                    .from('inventory_ticket_items')
                    .select('*, employees(full_name, employee_code)')
                    .eq('ticket_id', id)
                    .order('scanned_at', { ascending: false })
                    .order('id', { ascending: true }) // Stable sort
                    .range(from, from + FETCH_SIZE - 1);

                if (error) throw error;
                if (!data || data.length === 0) break;

                const castedData = data as unknown as TicketItem[];
                allTicketItems = [...allTicketItems, ...castedData];

                if (data.length < FETCH_SIZE) break;
                from += FETCH_SIZE;
            }

            if (allTicketItems.length === 0) {
                toast({ title: "Thông báo", description: "Chưa có dữ liệu để xuất", variant: "default" });
                return;
            }

            // Fetch UNIQUE Scanners from DB to build a robust Name Map
            // (We do this to avoid issues where the 'employees' join in ticket_items might be ambiguous or incorrect)
            const { data: scannersData } = await supabase
                .from('inventory_ticket_items')
                .select('scanned_by, employees(full_name)')
                .eq('ticket_id', id);

            const scannerNameMap = new Map<string, string>();
            if (scannersData) {
                scannersData.forEach((item: any) => {
                    if (item.scanned_by && item.employees?.full_name) {
                        scannerNameMap.set(item.scanned_by, item.employees.full_name);
                    }
                    // Apply User Filter to the COMPLETE dataset
                    const itemsToExport = allTicketItems.filter(item => {
                        const effectiveScannedBy = item.scanned_by || ticket.checker_id;

                        if (selectedScanner === "all") return true;
                        return effectiveScannedBy === selectedScanner;
                    });

                    if (itemsToExport.length === 0) {
                        toast({ title: "Thông báo", description: "Không tìm thấy dữ liệu phù hợp với bộ lọc", variant: "default" });
                        return;
                    }

                    // Prepare data with all fields
                    const exportData = itemsToExport.map((item, index) => {
                        // Resolve name robustly
                        let scannerName: string;
                        if (item.scanned_by) {
                            scannerName = scannerNameMap.get(item.scanned_by) || (item as any).employees?.full_name || item.scanned_by || 'Unknown';
                        } else {
                            // Fallback to Owner Name if scanned_by is missing (Matching Report logic)
                            scannerName = ticket?.employees?.full_name || 'N/A';
                        }

                        return {
                            stt: index + 1,
                            warehouse: ticket?.warehouse?.name || 'N/A',
                            product_name: item.product_name,
                            sku: item.sku,
                            lot_no: item.lot_no || '',
                            quantity: item.quantity,
                            unit: item.unit,
                            scanned_at: new Date(item.scanned_at).toLocaleString('vi-VN'),
                            scanned_by: scannerName
                        };
                    });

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
            };

            return (
                <div className="min-h-screen bg-zinc-50 flex flex-col">
                    <div className="bg-white border-b p-3 flex items-center gap-3 sticky top-0 z-10 shadow-sm shrink-0">
                        <Button variant="ghost" size="icon" onClick={() => navigate('/mobile-ticket')}>
                            <ArrowLeft className="w-6 h-6" />
                        </Button>
                        <div className="flex-1 min-w-0">
                            <h1 className="font-bold text-base truncate">{ticket?.code}</h1>
                            <p className="text-xs text-zinc-500">{filteredItems.length} sp đã quét</p>
                        </div>
                        <div className="flex gap-1 items-center">
                            {uniqueScanners.length > 1 && (
                                <Select value={selectedScanner} onValueChange={setSelectedScanner}>
                                    <SelectTrigger className="h-9 w-[130px] text-xs bg-zinc-50 border-zinc-200">
                                        <Filter className="w-3.5 h-3.5 mr-1 text-zinc-500" />
                                        <SelectValue placeholder="Người quét" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả</SelectItem>
                                        {uniqueScanners.map(s => (
                                            <SelectItem key={s.id} value={s.id}>{s.name.split(' ').pop()}</SelectItem> // Show last name
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={handleExport}>
                                <Save className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={() => setIsManualOpen(true)}>
                                <Keyboard className="w-4 h-4" />
                            </Button>
                            <Button variant="default" size="sm" className="bg-blue-600 hover:bg-blue-700 h-9 px-3" onClick={startScanner}>
                                <Scan className="w-4 h-4 mr-2" /> Quét
                            </Button>
                        </div>
                    </div>

                    {/* Manual Input Dialog */}
                    <Dialog open={isManualOpen} onOpenChange={setIsManualOpen}>
                        <DialogContent className="w-[95%] max-w-md rounded-xl flex flex-col max-h-[85vh] p-0 gap-0 overflow-hidden" style={{ margin: '0 auto' }}>
                            <DialogHeader className="p-4 border-b space-y-1 bg-white shrink-0">
                                <DialogTitle className="text-xl text-center">Nhập mã thủ công</DialogTitle>
                                <DialogDescription className="text-center">
                                    Nhập thông tin sản phẩm để thêm vào phiếu
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-zinc-900">Mã sản phẩm (SKU)</Label>
                                    <Input
                                        placeholder="VD: TAKA RECMF-6300"
                                        value={manualForm.sku}
                                        onChange={(e) => setManualForm(prev => ({ ...prev, sku: e.target.value }))}
                                        className="h-12 border-zinc-300 focus:border-blue-500 font-mono text-base"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-zinc-900">Tên sản phẩm</Label>
                                    <Input
                                        placeholder="VD: Taka! RECMF-6300"
                                        value={manualForm.product_name}
                                        onChange={(e) => setManualForm(prev => ({ ...prev, product_name: e.target.value }))}
                                        className="h-12 border-zinc-300 focus:border-blue-500 text-base"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium text-zinc-900">Số lượng</Label>
                                        <Input
                                            type="number"
                                            placeholder="0"
                                            value={manualForm.quantity}
                                            onChange={(e) => setManualForm(prev => ({ ...prev, quantity: e.target.value }))}
                                            className="h-12 border-zinc-300 focus:border-blue-500 font-bold text-center text-lg"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium text-zinc-900">Lot No</Label>
                                        <Input
                                            placeholder="Optional"
                                            value={manualForm.lot_no}
                                            onChange={(e) => setManualForm(prev => ({ ...prev, lot_no: e.target.value }))}
                                            className="h-12 border-zinc-300 focus:border-blue-500 font-mono text-base"
                                        />
                                    </div>
                                </div>
                            </div>

                            <DialogFooter className="p-4 border-t bg-zinc-50 shrink-0 flex-col gap-3 sm:flex-row sm:gap-2">
                                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 shadow-sm text-base font-medium order-1 sm:order-2" onClick={() => {
                                    if (manualForm.sku || manualForm.product_name) {
                                        prepareConfirmation({
                                            sku: manualForm.sku,
                                            product_name: manualForm.product_name,
                                            quantity: parseFloat(manualForm.quantity) || 0,
                                            lot_no: manualForm.lot_no,
                                            raw: 'MANUAL_ENTRY'
                                        });
                                        setManualForm({ sku: "", product_name: "", quantity: "", lot_no: "" });
                                        setIsManualOpen(false);
                                    } else {
                                        toast({ title: "Thiếu thông tin", description: "Vui lòng nhập Mã hoặc Tên sản phẩm", variant: "destructive" });
                                    }
                                }}>
                                    Tiếp tục
                                </Button>
                                <Button variant="outline" className="w-full h-12 border-zinc-300 text-zinc-700 hover:bg-zinc-100 order-2 sm:order-1" onClick={() => setIsManualOpen(false)}>
                                    Hủy
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    {/* Pending Scan Alert */}
                    {
                        pendingScan && (
                            <div className="bg-orange-50 p-3 border-b border-orange-200 shrink-0">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="font-bold text-orange-800 text-sm flex items-center gap-2">
                                        <RefreshCw className="w-3 h-3 animate-spin" /> Chờ mã 2 ({timeLeft}s)
                                    </span>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => {
                                        setPendingScan(null);
                                        pendingScanRef.current = null;
                                        if (timerRef.current) clearInterval(timerRef.current);
                                    }}>
                                        <X className="w-5 h-5 text-orange-800" />
                                    </Button>
                                </div>
                                <div className="flex justify-between items-center bg-white/60 p-2 rounded text-orange-900 shadow-sm border border-orange-100">
                                    <div className="text-sm">
                                        Có: <strong>{pendingScan.sku || '?'}</strong>. Thiếu: Tên & SL.
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-8 text-xs border-orange-300 hover:bg-orange-100 text-orange-700"
                                        onClick={() => {
                                            if (timerRef.current) clearInterval(timerRef.current);
                                            // Prepare confirmation with current partial data
                                            prepareConfirmation(pendingScan);
                                            // Clear pending state
                                            setPendingScan(null);
                                            pendingScanRef.current = null;
                                        }}
                                    >
                                        Lưu ngay
                                    </Button>
                                </div>
                            </div>
                        )
                    }

                    {/* Scanner View (Full width/height overlay style or condensed) */}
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
                                    <Button variant="secondary" size="sm" className="h-8 px-3 text-xs bg-white/20 hover:bg-white/40 text-white border-none backdrop-blur-sm" onClick={() => setIsScanning(false)}>
                                        Đóng
                                    </Button>
                                </div>
                            </div>
                        )
                    }

                    {/* Scanned Items List - Flexible Height */}
                    <div className="flex-1 bg-white overflow-y-auto min-h-0">
                        {loading ? (
                            <div className="h-full flex items-center justify-center p-8">
                                <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                            </div>
                        ) : filteredItems.length === 0 && items.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-zinc-400 text-sm p-8">
                                <Scan className="w-16 h-16 mb-4 opacity-20" />
                                <p className="text-base text-zinc-500">Chưa có dữ liệu</p>
                                <Button variant="outline" className="mt-6 h-12 px-6" onClick={startScanner}>Bắt đầu quét</Button>
                            </div>
                        ) : (
                            <div className="divide-y pb-safe-area-bottom">
                                {filteredItems.map((item, idx) => (
                                    <div key={item.id} className={`p-4 ${idx === 0 ? 'bg-blue-50/50' : ''}`}>
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-zinc-900 text-base truncate mb-1">{item.product_name}</div>
                                                <div className="text-sm text-zinc-500 font-mono flex flex-wrap items-center gap-2">
                                                    <span>{item.sku}</span>
                                                    {item.lot_no && (
                                                        <span className="bg-zinc-100 px-2 py-0.5 rounded text-xs border">
                                                            Lot: {item.lot_no}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="shrink-0 flex flex-col items-end">
                                                <div className="font-bold text-blue-600 text-lg">
                                                    {item.quantity} <span className="text-xs font-normal text-zinc-400">{item.unit}</span>
                                                </div>

                                                <div className="flex items-center gap-3 mt-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-10 w-10 p-0 hover:bg-zinc-100 rounded-full"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleEditItem(item);
                                                        }}
                                                    >
                                                        <Pencil className="h-5 w-5 text-zinc-500" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-10 w-10 p-0 hover:bg-red-50 text-red-500 hover:text-red-700 rounded-full"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteItem(item.id);
                                                        }}
                                                    >
                                                        <Trash2 className="h-5 w-5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Load More Trigger */}
                                {hasMore && (
                                    <div className="p-6 flex justify-center">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={loadMore}
                                            disabled={isLoadingMore}
                                            className="text-sm text-zinc-500 w-full h-12"
                                        >
                                            {isLoadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : "Tải thêm"}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Confirmation Dialog */}
                    <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                        <DialogContent className="w-[95%] max-w-md rounded-xl flex flex-col max-h-[85vh] p-0 gap-0 overflow-hidden" style={{ margin: '0 auto' }}>
                            <DialogHeader className="p-4 border-b space-y-1 bg-white shrink-0">
                                <DialogTitle className="text-xl text-center">Xác nhận thông tin</DialogTitle>
                                <DialogDescription className="text-center">
                                    Kiểm tra và sửa lại thông tin nếu cần
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="edit-name" className="text-sm font-medium text-zinc-900">Tên sản phẩm</Label>
                                    <Input
                                        id="edit-name"
                                        value={confirmData.product_name || ''}
                                        onChange={(e) => setConfirmData(prev => ({ ...prev, product_name: e.target.value }))}
                                        className="h-12 border-zinc-300 focus:border-blue-500 text-base"
                                        placeholder="Nhập tên sản phẩm"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="edit-sku" className="text-sm font-medium text-zinc-900">Mã SKU</Label>
                                        <Input
                                            id="edit-sku"
                                            value={confirmData.sku || ''}
                                            onChange={(e) => setConfirmData(prev => ({ ...prev, sku: e.target.value }))}
                                            className="h-12 border-zinc-300 focus:border-blue-500 font-mono text-base"
                                            placeholder="SKU"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="edit-lot" className="text-sm font-medium text-zinc-900">Lot No</Label>
                                        <Input
                                            id="edit-lot"
                                            value={confirmData.lot_no || ''}
                                            onChange={(e) => setConfirmData(prev => ({ ...prev, lot_no: e.target.value }))}
                                            className="h-12 border-zinc-300 focus:border-blue-500 font-mono text-base"
                                            placeholder="N/A"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-sm font-medium text-zinc-900">Số lượng thực tế</Label>
                                        <span className="text-xs text-zinc-500 font-normal">Đơn vị: {confirmData.unit || 'PCS'}</span>
                                    </div>

                                    <div className="flex items-center justify-center gap-3">
                                        <Button
                                            variant="outline"
                                            className="h-14 w-14 rounded-xl border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 touch-manipulation shadow-sm transition-transform active:scale-95"
                                            onClick={() => setEditQty(prev => String(Math.max(0, parseFloat(prev || '0') - 1)))}
                                        >
                                            -
                                        </Button>
                                        <Input
                                            type="number"
                                            className="h-14 flex-1 text-center text-2xl font-bold border-zinc-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl shadow-inner"
                                            style={{ fontSize: '24px' }} // Explicit font size prevent zoom
                                            value={editQty}
                                            onChange={e => setEditQty(e.target.value)}
                                            onClick={e => e.currentTarget.select()}
                                        />
                                        <Button
                                            variant="outline"
                                            className="h-14 w-14 rounded-xl border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 touch-manipulation shadow-sm transition-transform active:scale-95"
                                            onClick={() => setEditQty(prev => String(parseFloat(prev || '0') + 1))}
                                        >
                                            +
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            <DialogFooter className="p-4 border-t bg-zinc-50 shrink-0 flex-col gap-3 sm:flex-row sm:gap-2">
                                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 shadow-sm text-base font-medium order-1 sm:order-2" onClick={() => handleSaveItem()}>
                                    <Save className="w-5 h-5 mr-2" /> Lưu Phiếu
                                </Button>
                                <Button variant="outline" className="w-full h-12 border-zinc-300 text-zinc-700 hover:bg-zinc-100 order-2 sm:order-1" onClick={() => setIsConfirmOpen(false)}>
                                    Hủy
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    {/* Duplicate Warning Dialog */}
                    <Dialog open={duplicateWarning.isOpen} onOpenChange={(open) => !open && setDuplicateWarning({ isOpen: false })}>
                        <DialogContent className="sm:max-w-md w-[95%] rounded-xl border-red-100">
                            <DialogHeader>
                                <DialogTitle className="text-red-600 flex items-center gap-2">
                                    ⚠️ Cảnh báo trùng lặp
                                </DialogTitle>
                                <DialogDescription>
                                    Mã này vừa được quét cách đây ít phút.
                                </DialogDescription>
                            </DialogHeader>

                            {duplicateWarning.item && (
                                <div className="bg-red-50/50 p-4 rounded-lg text-sm space-y-2 border border-red-100">
                                    <div className="flex justify-between">
                                        <span className="text-zinc-500">Đã quét:</span>
                                        <span className="font-medium text-zinc-900">{new Date(duplicateWarning.item.scanned_at).toLocaleTimeString()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-zinc-500">Tên:</span>
                                        <span className="font-medium text-zinc-900 text-right truncate max-w-[200px]">{duplicateWarning.item.product_name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-zinc-500">SKU:</span>
                                        <span className="font-mono text-zinc-900">{duplicateWarning.item.sku}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-zinc-500">SL cũ:</span>
                                        <span className="font-bold text-red-700">{duplicateWarning.item.quantity}</span>
                                    </div>
                                </div>
                            )}

                            <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between pt-2">
                                <Button variant="ghost" className="w-full sm:w-auto text-zinc-500 hover:text-zinc-900" onClick={() => {
                                    setDuplicateWarning({ isOpen: false });
                                    setIsScanning(true);
                                }}>
                                    Hủy bỏ (Không lưu)
                                </Button>
                                <Button variant="destructive" className="w-full sm:w-auto order-first sm:order-last" onClick={() => handleSaveItem(duplicateWarning.newData?.quantity)}>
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
