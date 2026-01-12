
import { useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { BarcodeScanner } from "@/components/scanner/BarcodeScanner";
import { QRParser, ExtractedData } from "@/utils/QRParser";
import { DataDiff } from "@/utils/DataDiff";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RefreshCw, Settings, Database, History, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export default function MobileScannerPage() {
    const { toast } = useToast();
    const navigate = useNavigate();
    const { profile } = useAuth();

    // State
    const [scanning, setScanning] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);

    // Config state
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>(localStorage.getItem('selected_warehouse') || 'KHO_TONG');

    // Data State
    const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
    const [pendingScanData, setPendingScanData] = useState<ExtractedData | null>(null);

    // Update warehouse and persist
    const changeWarehouse = (val: string) => {
        setSelectedWarehouse(val);
        localStorage.setItem('selected_warehouse', val);
        toast({ title: "Kho làm việc", description: `Đã chuyển sang: ${val}` });
    };

    const handleScanSuccess = async (decodedText: string) => {
        if (!scanning) return;
        setAnalyzing(true);

        try {
            // 1. Parse Data
            const parsed = QRParser.parse(decodedText);

            // --- MASTER DATA LOOKUP ---
            if (parsed.metadata?.search_key) {
                const { data: masterData } = await supabase
                    .from('master_products')
                    .select('*')
                    .eq('search_key', parsed.metadata.search_key)
                    .maybeSingle();

                if (masterData) {
                    parsed.sku = masterData.product_code;
                    parsed.product_name = masterData.product_name || parsed.product_name; // Use Master Name if available
                } else {
                    // Fallback: Use Search Key as SKU
                    parsed.sku = parsed.metadata.search_key;
                    parsed.note = `Mã lạ: ${parsed.metadata.search_key}`;
                }
            }

            // --- MERGE LOGIC (Simplified) ---
            // If we have pending data (e.g. valid product waiting for lot), verify compatibility
            if (pendingScanData) {
                if (parsed.lot_no) {
                    // Merge!
                    const merged = { ...pendingScanData, lot_no: parsed.lot_no, raw: pendingScanData.raw + ' + ' + parsed.raw };
                    setPendingScanData(null);
                    setScanning(false);
                    await processFinalData(merged);
                    return;
                }
                // If scanned another product, forbid or replace? Let's replace.
                if (parsed.sku) {
                    setPendingScanData(parsed);
                    toast({ title: "Updated Product", description: "Scan Lot Code next (or save as is).", variant: "default" });
                    return;
                }
            }

            // --- SINGLE SCAN LOGIC ---
            // If we found a valid SKU (either from QR or Master Lookup), we can probably save immediately.
            // Unless configured to enforce Lot.
            // For now, let's Auto-Save if SKU is found.

            if (parsed.sku || parsed.product_name) {
                // If Lot is missing, we *could* ask for it, but user complained about this.
                // Let's just SAVE, defaulting Lot to 'N/A' or empty.
                // If they really need accurate Lot tracking, they should use the composite QR or Multi-mode (later).

                setScanning(false);
                await processFinalData(parsed);
                return;
            }

            // If we only have Lot No but no SKU?
            if (parsed.lot_no && !parsed.sku) {
                toast({ title: "Lot Code Scanned", description: "Please scan Product Code.", className: "bg-yellow-600 text-white" });
                setPendingScanData(parsed);
                setAnalyzing(false);
                return;
            }

            // Fallback for raw text
            setScanning(false);
            await processFinalData(parsed);

        } catch (err: any) {
            console.error("Scan processing error", err);
            toast({ title: "Error", description: err.message, variant: "destructive" });
            setAnalyzing(false); // allow retry
        }
    };

    const processFinalData = async (parsed: ExtractedData) => {
        try {
            setExtractedData(parsed);

            // 2. Lookup in Printing/Inventory (Optional, just for extra info)
            // We mainly care about saving to history now.
            let matchedId = undefined;
            if (parsed.sku) {
                const { data: p } = await supabase.from('printing_products').select('id').eq('sku', parsed.sku).limit(1).maybeSingle();
                if (p) matchedId = p.id;
            }

            // 3. Log to History
            const finalData = { ...parsed, lot_no: parsed.lot_no || 'N/A' };

            if (profile?.id) {
                await supabase.from('scan_history').insert({
                    user_id: profile.id,
                    warehouse: selectedWarehouse,
                    sku: finalData.sku || 'UNKNOWN',
                    product_name: finalData.product_name || 'Unknown Product',
                    lot_no: finalData.lot_no,
                    scan_qty: finalData.quantity || 1,
                    note: finalData.note,
                    raw_content: finalData.raw
                });

                toast({
                    title: "Đã lưu vào lịch sử",
                    description: <div className="flex flex-col gap-1">
                        <span className="font-bold">{finalData.product_name}</span>
                        <span className="text-xs opacity-90">{finalData.sku} | Lot: {finalData.lot_no}</span>
                    </div>,
                    className: "bg-green-600 border-green-700 text-white",
                    duration: 2000
                });
            }

            // 4. Reset
            setTimeout(() => {
                setScanning(true);
                setAnalyzing(false);
                setPendingScanData(null);
            }, 1000); // 1s delay to see success

        } catch (e: any) {
            console.error(e);
            toast({ title: "Error saving", description: e.message });
            setAnalyzing(false);
            setScanning(true);
        }
    };

    return (
        <div className="h-screen flex flex-col bg-black text-white">
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-zinc-900 z-10 border-b border-zinc-800">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="text-white" />
                </Button>

                <Select value={selectedWarehouse} onValueChange={changeWarehouse}>
                    <SelectTrigger className="w-[140px] h-9 bg-zinc-800 border-zinc-700 text-white text-sm font-medium">
                        <SelectValue placeholder="Kho" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 text-white border-zinc-700">
                        {['KHO_TONG', 'KHO_SX', 'KHO_BH'].map(w => (
                            <SelectItem key={w} value={w}>{w}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/master-data')}>
                        <Database className="text-blue-400 w-5 h-5" />
                    </Button>
                    {/* Settings / Info Sheet */}
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <Settings className="text-zinc-400 w-5 h-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="right" className="bg-zinc-900 border-l border-zinc-800 text-white w-[320px]">
                            <SheetHeader>
                                <SheetTitle className="text-white">Cài đặt Scanner</SheetTitle>
                                <SheetDescription className="text-zinc-500">
                                    Cấu hình cách hoạt động của máy quét.
                                </SheetDescription>
                            </SheetHeader>
                            <div className="py-6 space-y-6">
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Dữ liệu</h4>
                                    <Button variant="outline" className="w-full justify-start text-zinc-300 border-zinc-700 hover:bg-zinc-800" onClick={() => navigate('/master-data')}>
                                        <Database className="mr-2 h-4 w-4 text-blue-400" />
                                        Master Data
                                    </Button>
                                    <p className="text-xs text-zinc-500">
                                        Import danh sách mã hàng vắn tắt (VD: "TAKA B30" -&gt; "RECMF-8300")
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Lịch sử</h4>
                                    <Button variant="outline" className="w-full justify-start text-zinc-300 border-zinc-700 hover:bg-zinc-800" onClick={() => navigate('/warehouse-check-report')}>
                                        <History className="mr-2 h-4 w-4 text-green-400" />
                                        Xem báo cáo kiểm kho
                                    </Button>
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>

            {/* Scanner Area */}
            <div className="flex-1 relative bg-black overflow-hidden">
                {scanning ? (
                    <BarcodeScanner
                        onScanSuccess={handleScanSuccess}
                        qrbox={260}
                    />
                ) : (
                    // Success State / Paused State
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 animate-in fade-in zoom-in duration-300">
                        <div className="bg-green-600 rounded-full p-4 mb-4 shadow-[0_0_30px_rgba(22,163,74,0.6)]">
                            <Check className="w-12 h-12 text-white" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Đã quét!</h3>
                        <p className="text-zinc-400 text-center max-w-xs px-4">
                            {extractedData?.product_name || extractedData?.raw}
                        </p>
                        <p className="text-sm text-zinc-500 mt-1">Đang lưu...</p>
                    </div>
                )}

                {analyzing && scanning && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
                        <div className="bg-white/10 p-4 rounded-xl flex items-center gap-3 border border-white/20 shadow-2xl backdrop-blur-md">
                            <RefreshCw className="animate-spin text-blue-400 w-6 h-6" />
                            <span className="text-white font-medium tracking-wide">Đang xử lý...</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer / Info Panel */}
            <div className="bg-zinc-900 border-t border-zinc-800 p-4 pb-8">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-medium text-zinc-500 uppercase">Gần đây nhất</span>
                    <span className="text-xs text-zinc-600">Auto-save: ON</span>
                </div>
                {extractedData ? (
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-900/30 flex items-center justify-center border border-blue-800/50">
                            <Check className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-white line-clamp-1">
                                {extractedData.product_name || 'Sản phẩm'}
                            </h4>
                            <div className="flex gap-3 text-xs text-zinc-400 mt-1">
                                <span className="bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-700">
                                    {extractedData.sku || 'N/A'}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded border ${extractedData.lot_no ? 'bg-zinc-800 border-zinc-700' : 'bg-yellow-900/20 border-yellow-800/30 text-yellow-500'}`}>
                                    Lot: {extractedData.lot_no || 'N/A'}
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-zinc-600 italic text-center py-2">
                        Chưa có dữ liệu nào trong phiên này.
                    </p>
                )}
            </div>
        </div>
    );
}
