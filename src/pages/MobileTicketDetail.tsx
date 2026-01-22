
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Scan, Trash2, Search, Save, X, Edit2, CheckCircle2, AlertTriangle, Clock, Plus, FileSpreadsheet, RotateCcw } from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/loading-states";
import { BarcodeScanner } from "@/components/scanner/BarcodeScanner";
import { QRParser } from "@/utils/QRParser";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { usePermissions } from "@/hooks/usePermissions";

export default function MobileTicketDetail() {
    const { id: ticketId } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { can } = usePermissions();

    const [loading, setLoading] = useState(true);
    const [ticket, setTicket] = useState<any>(null);
    const [items, setItems] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

    // Scanner State
    const [isScanning, setIsScanning] = useState(false);
    const [pendingScan, setPendingScan] = useState<any>(null); // WAITING_QR2
    const [processing, setProcessing] = useState(false);

    // Confirmation State (CONFIRMING)
    const [confirmData, setConfirmData] = useState<any>(null); // Data ready to save
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [editQty, setEditQty] = useState<string>("1");
    // Duplicate Warning State
    const [duplicateWarning, setDuplicateWarning] = useState<{
        isOpen: boolean;
        item?: any;
        newData?: any;
    }>({ isOpen: false });

    // Timeout State
    const [timeLeft, setTimeLeft] = useState<number>(30);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (ticketId) {
            fetchTicketData();
            fetchItems();
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [ticketId]);

    // Timer Logic for Waiting QR2
    useEffect(() => {
        if (pendingScan && isScanning) {
            setTimeLeft(30);
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        if (timerRef.current) clearInterval(timerRef.current);

                        // Timeout Action: Auto-open Manual Entry
                        toast({
                            title: "Hết thời gian chờ mã 2!",
                            description: "Vui lòng nhập số lượng thủ công để hoàn tất.",
                            className: "bg-blue-600 text-white"
                        });

                        // Execute Manual Entry Transition
                        setIsScanning(false);
                        setConfirmData(pendingScan);
                        setEditQty(String(pendingScan.quantity || 1));
                        setIsConfirmOpen(true);
                        setPendingScan(null);

                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
            setTimeLeft(30);
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [pendingScan, isScanning]);

    const fetchTicketData = async () => {
        const { data } = await supabase.from('inventory_tickets').select('*').eq('id', ticketId).single();
        if (data) setTicket(data);
    };

    const fetchItems = async () => {
        const { data } = await supabase
            .from('inventory_ticket_items')
            .select('*')
            .eq('ticket_id', ticketId)
            .order('scanned_at', { ascending: false });

        if (data) setItems(data);
        setLoading(false);
    };

    // Ref for synchronous scanning state
    const pendingScanRef = useRef<any>(null);

    // Sync Ref with State (for UI updates/initial load)
    useEffect(() => {
        pendingScanRef.current = pendingScan;
    }, [pendingScan]);

    // --- SCAN LOGIC ---
    const handleScan = async (decodedText: string) => {
        if (processing) return;

        // Prevent rapid scans if dialogs are open
        if (duplicateWarning.isOpen || isConfirmOpen) return;

        setProcessing(true);
        console.log("Processing Scan:", decodedText);

        try {
            const parsed = QRParser.parse(decodedText);
            console.log("Parsed Data:", parsed);

            // Normalize for comparison
            const normalize = (s?: string) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
            const parsedSkuNorm = normalize(parsed.sku || parsed.product_name);

            // --- WAITING_QR2 LOGIC (Use Ref for Sync Check) ---
            if (pendingScanRef.current) {
                console.log("Found Pending Scan (Ref):", pendingScanRef.current);
                // ALWAYS MERGE if pending scan exists (Trust User Intent)
                const merged = {
                    ...pendingScanRef.current,
                    // Concatenate Raw for full history
                    raw: `${pendingScanRef.current.raw} + ${parsed.raw}`,
                    // Merge metadata (preserve invoice_no from QR2 if present)
                    metadata: { ...pendingScanRef.current.metadata, ...parsed.metadata }
                };

                // 1. Fill missing SKU/Lot/Qty
                if (!merged.sku && parsed.sku) merged.sku = parsed.sku;
                if (!merged.lot_no && parsed.lot_no) merged.lot_no = parsed.lot_no;
                if (!merged.quantity && parsed.quantity) merged.quantity = parsed.quantity;

                // 2. Name Strategy: Trust QR2 for Name if provided
                if (parsed.product_name) {
                    merged.product_name = parsed.product_name;
                }

                // 3. Fallback: Raw code to Lot or SKU
                // Modified strategy: If SKU is still missing but we have a Name (which might be the code), use Name as SKU.
                if (!merged.sku && merged.product_name) {
                    merged.sku = merged.product_name;
                }

                if (!merged.lot_no && !parsed.lot_no && !parsed.sku && !parsed.quantity && parsed.raw.length < 30) {
                    // If the other scan was just a short string, maybe it's the Lot?
                    merged.lot_no = parsed.raw;
                }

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
                    // CHECK FOR NO CHANGE (Debounce)
                    if (pendingScanRef.current &&
                        merged.sku === pendingScanRef.current.sku &&
                        merged.lot_no === pendingScanRef.current.lot_no &&
                        merged.product_name === pendingScanRef.current.product_name &&
                        merged.quantity === pendingScanRef.current.quantity) {
                        setProcessing(false);
                        return;
                    }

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
                // Partial -> Pending
                console.log("Partial Scan -> Setting Pending");

                toast({
                    title: "Đã nhận mã 1",
                    description: `SKU: ${parsed.sku || '?'}, Lot: ${parsed.lot_no || '?'}. Hãy quét mã 2!`,
                    className: "bg-blue-600 text-white"
                });

                setPendingScan(parsed);
                pendingScanRef.current = parsed; // Update Ref immediately
            }

            setProcessing(false);

        } catch (e: any) {
            console.error(e);
            toast({ title: "Lỗi", description: "Không thể xử lý mã này.", variant: "destructive" });
            setProcessing(false);
        }
    };

    const prepareConfirmation = (data: any) => {
        console.log("Preparing Confirmation Data:", data);

        // Ensure robustness: Fallback Name to SKU if missing, default defaults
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

    const handleConfirmSave = async () => {
        if (!confirmData) return;

        const finalQty = parseFloat(editQty);
        if (isNaN(finalQty) || finalQty <= 0) {
            toast({ title: "Lỗi", description: "Số lượng không hợp lệ", variant: "destructive" });
            return;
        }

        const dataToSave = { ...confirmData, quantity: finalQty };
        await saveItemToDb(dataToSave);

        setIsConfirmOpen(false);
        setConfirmData(null);

        // Auto-reopen scanner for next item per user request
        setIsScanning(true);
    };

    const handleForceSavePending = async () => {
        if (pendingScan) {
            prepareConfirmation(pendingScan); // Go to edit screen first
            setPendingScan(null);
        }
    };

    const handleDuplicateProceed = async () => {
        // User confirmed it's a different box
        const data = duplicateWarning.newData;
        setDuplicateWarning({ isOpen: false });

        // Resume logic (check if full or pending)
        if (data.sku && data.lot_no && data.quantity) {
            prepareConfirmation(data);
        } else {
            setPendingScan(data);
            setIsScanning(true); // Re-enable scanner if it was pending
        }
    };

    const saveItemToDb = async (data: any) => {
        try {
            if (data.id) {
                // UPDATE existing item
                await supabase.from('inventory_ticket_items').update({
                    sku: data.sku,
                    product_name: data.product_name,
                    lot_no: data.lot_no || 'N/A',
                    quantity: data.quantity,
                    // raw_content: data.raw // Don't change raw on edit usually
                }).eq('id', data.id);
            } else {
                // INSERT new item
                await supabase.from('inventory_ticket_items').insert({
                    ticket_id: ticketId,
                    sku: data.sku,
                    product_name: data.product_name,
                    lot_no: data.lot_no || 'N/A',
                    quantity: data.quantity || 1,
                    raw_content: data.raw || 'Manual Input'
                });
            }
            await fetchItems();
            toast({
                title: "Đã lưu!",
                description: `${data.product_name || data.sku} - SL: ${data.quantity}`,
                className: "bg-green-600 text-white"
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Lỗi lưu", variant: "destructive" });
        }
    };

    const handleCompleteTicket = async () => {
        if (!window.confirm("Xác nhận hoàn tất kiểm kê? Phiếu sẽ được đóng lại.")) return;

        try {
            const { error } = await supabase
                .from('inventory_tickets')
                .update({ status: 'completed' })
                .eq('id', ticketId);

            if (error) throw error;

            toast({ title: "Thành công", description: "Đã hoàn tất phiếu kiểm kê." });
            setTicket({ ...ticket, status: 'completed' });
            navigate('/mobile-ticket'); // Back to list
        } catch (e) {
            toast({ title: "Lỗi", variant: "destructive" });
        }
    };

    const handleReopenTicket = async () => {
        if (!window.confirm("Khôi phục phiếu này để tiếp tục kiểm kê?")) return;

        try {
            const { error } = await supabase
                .from('inventory_tickets')
                .update({ status: 'scanning' })
                .eq('id', ticketId);

            if (error) throw error;

            toast({ title: "Đã khôi phục", description: "Phiếu đã được mở lại." });
            setTicket({ ...ticket, status: 'scanning' });
        } catch (e) {
            toast({ title: "Lỗi", variant: "destructive" });
        }
    };

    const handleExportExcel = () => {
        if (items.length === 0) {
            toast({ title: "Chưa có dữ liệu", description: "Vui lòng quét hàng trước khi xuất file.", variant: "destructive" });
            return;
        }

        try {
            // Extract Checker from Note (Format: "Checker - Note" or just "Note")
            let checkerName = "";
            let ticketNote = ticket?.note || "";

            if (ticketNote.includes(" - ")) {
                checkerName = ticketNote.split(" - ")[0];
            } else {
                checkerName = ticketNote;
            }

            // Sort items by Scanned At ASC (Oldest first)
            const sortedItems = [...items].sort((a, b) => new Date(a.scanned_at).getTime() - new Date(b.scanned_at).getTime());

            // Flatten data for Excel
            const dataToExport = sortedItems.map((item, index) => ({
                STT: index + 1,
                "Mã Phiếu": ticket?.code || ticket?.id, // Add Ticket Code
                "Kho": ticket?.warehouse || "",
                "Người Kiểm": checkerName,
                "Tên Hàng": item.product_name,
                "Mã SKU": item.sku,
                "Số Lot": item.lot_no,
                "Số Lượng": item.quantity,
                "Thời Gian": new Date(item.scanned_at).toLocaleString('vi-VN'),
                "Tem Gốc (Raw)": item.raw_content
            }));

            // Create Worksheet
            const ws = XLSX.utils.json_to_sheet(dataToExport);

            // Auto-width columns
            const colWidths = [
                { wch: 5 },  // STT
                { wch: 15 }, // Kho
                { wch: 20 }, // Nguoi Kiem
                { wch: 30 }, // Name
                { wch: 15 }, // SKU
                { wch: 15 }, // Lot
                { wch: 10 }, // Qty
                { wch: 20 }, // Date
                { wch: 30 }  // Raw
            ];
            ws['!cols'] = colWidths;

            // Create Workbook
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "KiemKe");

            // Filename: KiemKe_WAREHOUSE_YYYYMMDD_HHMM.xlsx
            const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 12);
            const fileName = `KiemKe_${ticket?.warehouse || 'Unknown'}_${timestamp}.xlsx`;

            XLSX.writeFile(wb, fileName);
            toast({ title: "Đã tải xuống", description: fileName });
        } catch (e) {
            console.error(e);
            toast({ title: "Lỗi xuất file", variant: "destructive" });
        }
    };

    const handleEditItem = (item: any) => {
        setConfirmData({ ...item }); // Load item data into form
        setEditQty(String(item.quantity));
        setIsConfirmOpen(true);
    };

    const deleteItem = async (id: string) => {
        if (!window.confirm("Xóa dòng này?")) return;
        await supabase.from('inventory_ticket_items').delete().eq('id', id);
        fetchItems();
    };

    if (loading) return <PageLoading />;
    if (!ticket) return <div className="p-4">Không tìm thấy phiếu.</div>;

    // Filtered Items
    const filteredItems = items.filter(i =>
        (i.product_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (i.sku?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (i.lot_no?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    );

    return (
        <div className="h-screen flex flex-col bg-zinc-50 font-sans">
            {/* Header */}
            <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm shrink-0 sticky top-0 z-10">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/mobile-ticket')}>
                        <ArrowLeft className="text-zinc-600" />
                    </Button>
                    <div>
                        <h1 className="text-base font-bold text-zinc-800 leading-tight">
                            <span className="text-zinc-500 font-normal mr-2">
                                {ticket.code || '...'}
                            </span>
                            {ticket.warehouse}
                        </h1>
                        <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${ticket.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                {ticket.status === 'open' ? 'ĐANG KIỂM' : 'ĐÃ KHÓA'}
                            </span>
                            {ticket.status !== 'open' && can.check("mobile_scanner.edit") && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-6 px-2 text-xs gap-1 border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                                    onClick={handleReopenTicket}
                                >
                                    <RotateCcw className="h-3 w-3" /> Khôi phục
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {/* Export is always visible */}
                    <Button size="icon" variant="ghost" onClick={handleExportExcel} className="text-green-600 bg-green-50 hover:bg-green-100">
                        <FileSpreadsheet className="w-5 h-5" />
                    </Button>

                    {/* Edit/Add Controls only for Open tickets */}
                    {ticket.status === 'open' && (
                        <>
                            {can.check("mobile_scanner.edit") && (
                                <Button size="icon" variant="ghost" onClick={() => {
                                    setIsConfirmOpen(true);
                                    setConfirmData({ product_name: '', sku: '', lot_no: '', quantity: 1 });
                                    setEditQty("1");
                                }} className="text-blue-600 bg-blue-50 hover:bg-blue-100">
                                    <Plus className="w-5 h-5" />
                                </Button>
                            )}
                            {can.check("mobile_scanner.edit") && (
                                <Button size="sm" variant="default" className="bg-zinc-800 hover:bg-zinc-900 h-8 ml-1" onClick={handleCompleteTicket}>
                                    <CheckCircle2 className="w-4 h-4 mr-1" /> Hoàn tất
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* List Content */}
            <div className="flex-1 overflow-auto bg-white relative pb-20">
                <div className="p-2 border-b sticky top-0 bg-white z-10">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                        <Input
                            placeholder="Tìm hàng, SKU, Lot..."
                            className="pl-9 bg-zinc-50 border-zinc-200 h-9"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="text-center py-20 text-zinc-400 text-sm">
                        Chưa có dữ liệu. Hãy bấm nút Scan.
                    </div>
                ) : (
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-zinc-500 bg-zinc-50 border-b font-medium">
                            <tr>
                                <th className="px-3 py-2 w-10">#</th>
                                <th className="px-3 py-2">Tên hàng</th>
                                <th className="px-3 py-2">SKU</th>
                                <th className="px-3 py-2">Lot</th>
                                <th className="px-3 py-2 text-right">SL</th>
                                <th className="px-2 py-2 w-8"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {filteredItems.map((item, index) => (
                                <tr key={item.id} className="bg-white hover:bg-zinc-50">
                                    <td className="px-3 py-2 text-zinc-400 text-xs">{filteredItems.length - index}</td>
                                    <td className="px-3 py-2 font-medium text-zinc-800 break-words max-w-[120px]">
                                        {item.product_name || '-'}
                                        <div className="text-[10px] text-zinc-400 font-normal">
                                            {new Date(item.scanned_at).toLocaleTimeString()}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 text-zinc-600 font-mono text-xs">{item.sku || '-'}</td>
                                    <td className="px-3 py-2 text-zinc-600 font-mono text-xs">{item.lot_no || '-'}</td>
                                    <td className="px-3 py-2 text-right font-bold text-blue-600">{item.quantity}</td>
                                    <td className="px-2 py-2 text-right">
                                        {ticket.status === 'open' && (
                                            <div className="flex justify-end gap-1">
                                                {can.check("mobile_scanner.edit") && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:bg-blue-50" onClick={() => handleEditItem(item)}>
                                                        <Edit2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                                {can.check("mobile_scanner.delete") && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-red-500 hover:bg-red-50" onClick={() => deleteItem(item.id)}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Floating Action Button */}
            {ticket.status === 'open' && (
                <div className="absolute bottom-6 right-6 z-20">
                    <Button
                        size="lg"
                        className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-xl flex items-center justify-center p-0"
                        onClick={() => setIsScanning(true)}
                    >
                        <Scan className="w-6 h-6 text-white" />
                    </Button>
                </div>
            )}

            {/* Scanner Overlay */}
            {isScanning && (
                <div className="fixed inset-0 z-[50] bg-black flex flex-col">
                    {/* Header Bar - High Z-Index to stay above Scanner Overlay */}
                    <div className="flex justify-between items-center p-4 absolute top-0 w-full z-[100] bg-gradient-to-b from-black/60 to-transparent">
                        <Button
                            variant="destructive"
                            className="bg-red-600 hover:bg-red-700 text-white font-bold shadow-md"
                            onClick={() => {
                                setIsScanning(false);
                                setPendingScan(null);
                                if (timerRef.current) clearInterval(timerRef.current);
                            }}>
                            <X className="mr-2 h-5 w-5" /> Bỏ qua
                        </Button>
                        {pendingScan && (
                            <Button size="sm" onClick={handleForceSavePending} className="bg-blue-600 text-white hover:bg-blue-700 font-bold shadow-lg border border-white/20">
                                <Save className="w-4 h-4 mr-1" /> Lưu Ngay
                            </Button>
                        )}
                    </div>

                    <div className="flex-1 relative">
                        <BarcodeScanner
                            onScanSuccess={handleScan}
                            qrbox={250}
                        />
                        {/* Pending Indicator */}
                        {pendingScan && (
                            <div className="absolute top-20 left-4 right-4 bg-white text-zinc-900 p-4 rounded-xl shadow-2xl border-2 border-orange-500 animate-in fade-in slide-in-from-top-4 z-40">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="font-extrabold text-orange-600 flex items-center gap-2 text-base uppercase">
                                        <Clock className="w-5 h-5 animate-pulse" />
                                        Chờ mã 2... ({timeLeft}s)
                                    </span>
                                </div>

                                <div className="space-y-2 mb-3">
                                    <div className="flex gap-2 text-sm">
                                        <span className="text-zinc-500 w-12 shrink-0">SKU:</span>
                                        <span className="font-mono font-bold text-lg">{pendingScan.sku || '---'}</span>
                                    </div>
                                    <div className="flex gap-2 text-sm">
                                        <span className="text-zinc-500 w-12 shrink-0">Lot:</span>
                                        <span className="font-mono font-bold text-lg">{pendingScan.lot_no || '---'}</span>
                                    </div>
                                    {pendingScan.product_name && pendingScan.product_name !== pendingScan.sku && (
                                        <div className="flex gap-2 text-sm">
                                            <span className="text-zinc-500 w-12 shrink-0">Tên:</span>
                                            <span className="font-medium">{pendingScan.product_name}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="text-xs text-zinc-400 italic text-center border-t pt-2">
                                    Đang chờ quét mã Tên & Số Lượng...
                                </div>
                            </div>
                        )}

                        {/* Manual Input Fallback */}
                        {!pendingScan && (
                            <div className="absolute bottom-24 left-0 right-0 flex justify-center z-20 pointer-events-auto">
                                <Button
                                    variant="outline"
                                    className="bg-black/40 text-white border-white/30 backdrop-blur hover:bg-black/60"
                                    onClick={() => {
                                        setIsScanning(false);
                                        prepareConfirmation({
                                            sku: "",
                                            product_name: "",
                                            quantity: 1,
                                            lot_no: ""
                                        });
                                    }}
                                >
                                    <Edit2 className="w-4 h-4 mr-2" /> Không quét được? Nhập tay
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Confirmation Screen */}
            <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <DialogContent className="max-w-[95vw] w-full rounded-xl top-1/2 -translate-y-1/2 max-h-[85vh] overflow-y-auto p-4 gap-4">
                    <DialogHeader>
                        <DialogTitle className="text-center">Xác nhận thông tin</DialogTitle>
                    </DialogHeader>
                    {confirmData && (
                        <div className="space-y-4 py-2">
                            <div className="bg-zinc-50 p-3 rounded-lg border text-sm space-y-3">
                                <div className="space-y-1">
                                    <div className="flex justify-between items-center">
                                        <Label className="text-xs text-zinc-500">Tên hàng hóa</Label>
                                    </div>
                                    <Input
                                        value={confirmData.product_name || ''}
                                        onChange={(e) => setConfirmData({ ...confirmData, product_name: e.target.value })}
                                        className="bg-white"
                                        placeholder="Tên sản phẩm..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                        <Label className="text-xs text-zinc-500">SKU / Mã</Label>
                                        <Input
                                            value={confirmData.sku || ''}
                                            onChange={(e) => setConfirmData({ ...confirmData, sku: e.target.value })}
                                            className="bg-white font-mono"
                                            placeholder="Mã SKU..."
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center">
                                            <Label className="text-xs text-zinc-500">Lot Number</Label>
                                        </div>
                                        <Input
                                            value={confirmData.lot_no || ''}
                                            onChange={(e) => setConfirmData({ ...confirmData, lot_no: e.target.value })}
                                            className="bg-white font-mono"
                                            placeholder="Số Lô (Lot)..."
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <Label>Số lượng thực tế</Label>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="icon" onClick={() => setEditQty(prev => Math.max(1, parseFloat(prev) - 1).toString())}>
                                        -
                                    </Button>
                                    <Input
                                        type="number"
                                        className="text-center text-lg font-bold"
                                        value={editQty} // Always controlled
                                        onChange={(e) => setEditQty(e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        autoFocus
                                    />
                                    <Button variant="outline" size="icon" onClick={() => setEditQty(prev => (parseFloat(prev) + 1).toString())}>
                                        +
                                    </Button>
                                </div>
                            </div>

                            {/* Additional Info (Invoice, Raw) */}
                            <div className="space-y-2 pt-2 border-t border-dashed">
                                {confirmData.metadata?.invoice_no && (
                                    <div className="flex gap-2 text-xs items-center">
                                        <span className="text-zinc-500 w-16">Invoice:</span>
                                        <span className="font-mono font-bold text-zinc-700 bg-zinc-100 px-2 py-1 rounded">
                                            {confirmData.metadata.invoice_no}
                                        </span>
                                    </div>
                                )}
                                <div className="text-[10px] text-zinc-400 break-all bg-zinc-50 p-2 rounded border">
                                    <span className="font-semibold block mb-0.5">Mã gốc Scan:</span>
                                    {confirmData.raw || '---'}
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" className="w-full" onClick={() => setIsConfirmOpen(false)}>Hủy</Button>
                        <Button onClick={handleConfirmSave} className="w-full bg-blue-600">Lưu</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Duplicate Warning Dialog */}
            <AlertDialog open={duplicateWarning.isOpen} onOpenChange={(open) => !open && setDuplicateWarning({ ...duplicateWarning, isOpen: false })}>
                <AlertDialogContent className="max-w-xs rounded-xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2 text-orange-600">
                            <AlertTriangle className="w-5 h-5" /> Cảnh báo trùng lặp
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Sản phẩm <b>{duplicateWarning.item?.product_name}</b> (Lot: {duplicateWarning.item?.lot_no}) vừa được quét lúc {duplicateWarning.item && new Date(duplicateWarning.item.scanned_at).toLocaleTimeString()}.
                            <br /><br />
                            Đây là thùng khác hay bạn quét nhầm?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-col gap-2">
                        <AlertDialogCancel onClick={() => setDuplicateWarning({ isOpen: false })}>
                            Quét nhầm (Hủy)
                        </AlertDialogCancel>
                        <AlertDialogAction onClick={handleDuplicateProceed} className="bg-orange-600 hover:bg-orange-700">
                            Đúng, là thùng khác
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
