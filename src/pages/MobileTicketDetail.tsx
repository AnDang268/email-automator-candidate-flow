
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Scan, Trash2, Search, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/loading-states";
import { BarcodeScanner } from "@/components/scanner/BarcodeScanner";
import { QRParser } from "@/utils/QRParser";
import { Input } from "@/components/ui/input";

export default function MobileTicketDetail() {
    const { id: ticketId } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [ticket, setTicket] = useState<any>(null);
    const [items, setItems] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

    // Scanner State
    const [isScanning, setIsScanning] = useState(false);
    const [pendingScan, setPendingScan] = useState<any>(null); // For split QR logic
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (ticketId) {
            fetchTicketData();
            fetchItems();
        }
    }, [ticketId]);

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

    // --- SCAN LOGIC ---
    const handleScan = async (decodedText: string) => {
        if (processing) return;
        setProcessing(true);

        try {
            const parsed = QRParser.parse(decodedText);

            // Normalize for comparison
            const normalize = (s?: string) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
            const parsedSkuNorm = normalize(parsed.sku || parsed.product_name); // Use name as fallback SKU for comparison if needed

            // Master Data Lookup (Optional but helpful)
            if (parsed.metadata?.search_key) {
                const { data: master } = await supabase
                    .from('master_products')
                    .select('*')
                    .eq('search_key', parsed.metadata.search_key)
                    .maybeSingle();

                if (master) {
                    parsed.sku = master.product_code;
                    parsed.product_name = master.product_name;
                }
            }

            // --- SMART MERGE LOGIC ---
            if (pendingScan) {
                const pendingSkuNorm = normalize(pendingScan.sku || pendingScan.product_name);

                // Check if it looks like the same product (SKU or Name match)
                const isSameProduct = parsedSkuNorm && pendingSkuNorm && (
                    parsedSkuNorm.includes(pendingSkuNorm) ||
                    pendingSkuNorm.includes(parsedSkuNorm)
                );

                if (isSameProduct) {
                    // MERGE STRATEGY
                    const merged = { ...pendingScan };

                    // 1. Merge Lot if available
                    if (parsed.lot_no) merged.lot_no = parsed.lot_no;

                    // 2. Merge Quantity if available
                    if (parsed.quantity) {
                        // If pending scan didn't have quantity, take new one
                        if (!merged.quantity) {
                            merged.quantity = parsed.quantity;
                        }
                        // If pending scan HAD quantity, and this new scan ALSO has quantity...
                        // Just overwrite? or Add? For now, overwrite is safer for "Correction".
                        else {
                            merged.quantity = parsed.quantity;
                        }
                    }

                    // 3. Fallback: If New Scan is just a short text (likely Lot) and Parsed didn't identify it as Lot
                    if (!parsed.lot_no && !parsed.quantity && parsed.raw.length < 20) {
                        merged.lot_no = parsed.raw;
                    }

                    await saveItem(merged, true); // true = isMerge
                    setPendingScan(null);
                    setProcessing(false);
                    setIsScanning(false);
                    return;
                } else {
                    // Different product? 
                    // Verify if User simply wants to switch to new product
                    // Auto-save pending as is?
                    toast({ title: "Khác sản phẩm", description: "Đã lưu cái cũ. Đang xử lý cái mới...", className: "bg-yellow-600 text-white" });
                    await saveItem(pendingScan);
                    setPendingScan(null);
                    // Continue to process new scan below as fresh
                }
            }

            // --- FRESH SCAN ---

            // Condition 1: Full Info (SKU + Lot + Qty)
            if (parsed.sku && parsed.lot_no && parsed.quantity) {
                await saveItem(parsed);
                setIsScanning(false);
                return;
            }

            // Condition 2: Partial Info (Missing Lot or Qty) -> PENDING
            setPendingScan(parsed);
            setProcessing(false);

            let missing = [];
            if (!parsed.lot_no) missing.push("Lot");
            if (!parsed.quantity) missing.push("Số lượng");

            toast({
                title: "Đang chờ ghép...",
                description: `Đã có: ${parsed.product_name || parsed.sku}. Thiếu: ${missing.join(', ')}. Quét tiếp mã thứ 2!`,
                className: "bg-blue-600 text-white",
                duration: 4000
            });

        } catch (e: any) {
            console.error(e);
            toast({ title: "Lỗi", description: "Không thể xử lý mã này.", variant: "destructive" });
            setProcessing(false);
        }
    };

    const saveItem = async (data: any, isMerge = false) => {
        try {
            await supabase.from('inventory_ticket_items').insert({
                ticket_id: ticketId,
                sku: data.sku,
                product_name: data.product_name,
                lot_no: data.lot_no || 'N/A',
                quantity: data.quantity || 1,
                raw_content: data.raw
            });
            await fetchItems(); // Refresh grid
            toast({
                title: isMerge ? "Đã ghép & Lưu!" : "Đã lưu!",
                description: `${data.product_name || data.sku} - SL: ${data.quantity || 1} - Lot: ${data.lot_no || 'N/A'}`,
                className: "bg-green-600 text-white"
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Lỗi lưu", variant: "destructive" });
        } finally {
            setProcessing(false);
        }
    };

    const handleForceSave = async () => {
        if (pendingScan) {
            await saveItem(pendingScan);
            setPendingScan(null);
            setIsScanning(false);
        }
    };

    const deleteItem = async (id: string) => {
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
        <div className="h-screen flex flex-col bg-zinc-50">
            {/* Header */}
            <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm shrink-0 sticky top-0 z-10">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/mobile-ticket')}>
                        <ArrowLeft className="text-zinc-600" />
                    </Button>
                    <div>
                        <h1 className="text-base font-bold text-zinc-800 leading-tight">
                            {ticket.warehouse}
                        </h1>
                        <p className="text-xs text-zinc-500">
                            {items.length} mặt hàng
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {/* Search logic could be expanded */}
                    <span className={`px-2 py-1 rounded text-xs font-bold ${ticket.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>
                        {ticket.status}
                    </span>
                </div>
            </div>

            {/* Table Content */}
            <div className="flex-1 overflow-auto bg-white relative">
                {/* Search Bar - Fixed or sticky? */}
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
                                <tr key={item.id} className="animate-in fade-in slide-in-from-top-1 bg-white hover:bg-zinc-50">
                                    <td className="px-3 py-2 text-zinc-400 text-xs">{filteredItems.length - index}</td>
                                    <td className="px-3 py-2 font-medium text-zinc-800 break-words max-w-[150px]">
                                        {item.product_name || '-'}
                                        <div className="text-[10px] text-zinc-400 font-normal">
                                            {new Date(item.scanned_at).toLocaleTimeString()}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 text-zinc-600 font-mono text-xs">{item.sku || '-'}</td>
                                    <td className="px-3 py-2 text-zinc-600 font-mono text-xs">{item.lot_no || '-'}</td>
                                    <td className="px-3 py-2 text-right font-bold text-blue-600">{item.quantity}</td>
                                    <td className="px-2 py-2 text-right">
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-400 hover:text-red-500" onClick={() => deleteItem(item.id)}>
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Floating Action Button */}
            <div className="absolute bottom-6 right-6 z-20">
                <Button
                    size="lg"
                    className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-xl flex items-center justify-center p-0"
                    onClick={() => setIsScanning(true)}
                >
                    <Scan className="w-6 h-6 text-white" />
                </Button>
            </div>

            {/* Scanner Overlay */}
            {isScanning && (
                <div className="fixed inset-0 z-50 bg-black flex flex-col">
                    <div className="flex justify-between items-center p-4 absolute top-0 w-full z-10 bg-gradient-to-b from-black/80 to-transparent">
                        <Button variant="ghost" className="text-white" onClick={() => setIsScanning(false)}>
                            <X className="mr-2" /> Đóng
                        </Button>
                        {pendingScan && (
                            <Button size="sm" variant="secondary" onClick={handleForceSave} className="bg-white text-black hover:bg-zinc-200">
                                <Save className="w-4 h-4 mr-1" /> Lưu dở
                            </Button>
                        )}
                    </div>

                    <div className="flex-1 relative">
                        <BarcodeScanner
                            onScanSuccess={handleScan}
                            qrbox={280}
                        />
                        {/* Pending Indicator */}
                        {pendingScan && (
                            <div className="absolute top-20 left-4 right-4 bg-blue-600/90 text-white p-3 rounded-lg backdrop-blur shadow-lg border border-blue-400">
                                <p className="font-bold text-sm">Đang chờ quét tiếp...</p>
                                <p className="text-xs opacity-90 truncate">{pendingScan.product_name || pendingScan.sku}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
