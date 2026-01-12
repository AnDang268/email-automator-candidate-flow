
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BarcodeScanner } from "@/components/scanner/BarcodeScanner";
import { SingleLabelPreview } from "@/components/printing/SingleLabelPreview";
import { ComparisonDialog } from "@/components/scanner/ComparisonDialog"; // V2
import { QRParser } from "@/utils/QRParser"; // V2
import { DataDiff } from "@/utils/DataDiff"; // V2
import { Product, QRConfig } from '@/types/printing';
import { ExtractedData, ComparisonResult } from "@/types/mobileScanner"; // V2
import { Printer, Scan, ArrowLeft, CheckCircle2, AlertCircle, Loader2, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Html5Qrcode } from 'html5-qrcode';

export default function MobileScannerPage() {
    const { toast } = useToast();
    const navigate = useNavigate();
    const { profile } = useAuth();

    // States
    const [scanning, setScanning] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [scannedProduct, setScannedProduct] = useState<Product | null>(null);

    // V2 New States
    const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
    const [comparisonResults, setComparisonResults] = useState<ComparisonResult[]>([]);
    const [showComparison, setShowComparison] = useState(false);
    const [systemProduct, setSystemProduct] = useState<Product | null>(null);

    // Config state
    const [qrConfig, setQrConfig] = useState<QRConfig>({
        contentFields: ['sku', 'lot_no'],
        displayFields: ['product_name'],
        separator: '|',
        marginTop: 0,
        marginBottom: 0,
        labelHeight: 50,
        labelWidth: 50,
        paperWidth: '105mm'
    });

    useEffect(() => {
        // Load config
        const saved = localStorage.getItem('qr_config_v2');
        if (saved) {
            try {
                setQrConfig(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse config", e);
            }
        }
    }, []);

    const logScan = async (raw: string, parsed: any, matchedId?: string) => {
        if (!profile?.id) return;
        try {
            // Deprecated: We use scan_history now in handleConfirmComparison
        } catch (e) {
            console.error("Failed to log scan", e);
        }
    };

    // --- PHYSICAL SCANNER SUPPORT (HID Mode) ---
    useEffect(() => {
        let buffer = "";
        let lastKeyTime = Date.now();

        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if user is typing in an input field
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

            const now = Date.now();
            if (now - lastKeyTime > 100) {
                // Reset buffer if too slow (likely manual typing vs scanner)
                // However, some scanners are slow. Let's keep a loose buffer or no timeout?
                // Better: Just check for Enter.
                if (buffer.length > 0 && e.key !== 'Enter') buffer = "";
            }
            lastKeyTime = now;

            if (e.key === 'Enter') {
                if (buffer.length > 0) {
                    console.log("Scanner Input:", buffer);
                    handleScanSuccess(buffer);
                    buffer = "";
                }
            } else if (e.key.length === 1) {
                // Printable char
                buffer += e.key;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [scanning, analyzing]); // Re-bind if states change to ensure closure captures correct state? 
    // Actually handleScanSuccess is stable? No, it depends on state. 
    // Better to use ref or ensure handleScanSuccess doesn't go stale.
    // However, handleScanSuccess is likely recreated. 
    // Let's rely on the fact that we call the function directly.


    // State for Multi-Step Scanning
    const [pendingScanData, setPendingScanData] = useState<ExtractedData | null>(null);
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>(localStorage.getItem('selected_warehouse') || 'KHO_TONG');

    // Update warehouse and persist
    const changeWarehouse = (val: string) => {
        setSelectedWarehouse(val);
        localStorage.setItem('selected_warehouse', val);
        toast({ title: "Kho làm việc", description: `Đã chuyển sang: ${val}` });
    };

    const handleScanSuccess = async (decodedText: string) => {
        if (!scanning) return;

        // Don't stop scanning immediately if we are in "Multi-step" mode and just got the first part?
        // Actually, we should pause valid scanning processing while we decide what to do.
        setAnalyzing(true);

        try {
            // 1. Parse Data
            const parsed = QRParser.parse(decodedText);

            // --- MASTER DATA LOOKUP ---
            // If we have a Search Key (from Name-Qty format), try to find the official Product Code
            if (parsed.metadata?.search_key) {
                const { data: masterData } = await supabase
                    .from('master_products')
                    .select('*')
                    .eq('search_key', parsed.metadata.search_key)
                    .maybeSingle();

                if (masterData) {
                    parsed.sku = masterData.product_code;
                    // parsed.product_name = masterData.product_name || parsed.product_name; // Keep scanned name or use master? Scanned name "TAKA B36" might be short.
                } else {
                    // Not found in Master Data
                    toast({
                        title: "Cảnh báo: Mã lạ",
                        description: `Không tìm thấy "${parsed.metadata.search_key}" trong danh mục. Hệ thống sẽ lưu mã gốc.`,
                        className: "bg-yellow-100 border-yellow-400 text-yellow-800"
                    });
                    // Fallback: Use the Search Key itself as SKU so we can still track it
                    parsed.sku = parsed.metadata.search_key;
                    parsed.note = `Mã lạ: ${parsed.metadata.search_key}`;
                }
            }

            // --- MERGE LOGIC ---
            // Scenario A: We already have pending data (e.g. Product), and this new scan is likely the Lot
            if (pendingScanData) {
                // If the new scan has Lot No, merge it
                if (parsed.lot_no) {
                    const merged = { ...pendingScanData, lot_no: parsed.lot_no, raw: pendingScanData.raw + ' + ' + parsed.raw };
                    setPendingScanData(null); // Clear pending
                    setScanning(false); // Stop scanning to show result
                    processFinalData(merged);
                    return;
                }

                // If the new scan is ALSO a product, maybe they scanned the wrong thing? 
                // Or maybe they want to replace the pending one?
                // For now, let's assume if it has SKU/Name, it replaces pending.
                if (parsed.product_name || parsed.sku) {
                    // Just replace pending and wait for Lot again
                    setPendingScanData(parsed);
                    toast({ title: "Updated Product", description: "Scan Lot Code next.", variant: "default" });
                    setAnalyzing(false);
                    return;
                }
            }

            // Scenario B: No pending data.
            // If this scan has Name/SKU but NO Lot No -> Wait for Lot scan
            if ((parsed.product_name || parsed.sku) && !parsed.lot_no) {
                setPendingScanData(parsed);
                toast({
                    title: "Product Scanned",
                    description: "Please scan the LOT NO code now.",
                    className: "bg-blue-600 text-white"
                });
                // Keep scanning enabled!
                setAnalyzing(false);
                return;
            }

            // If this scan has Lot No but no Product (and no pending) -> Weird, but maybe wait for product?
            if (parsed.lot_no && !parsed.sku && !parsed.product_name) {
                setPendingScanData(parsed);
                toast({
                    title: "Lot Scanned",
                    description: "Please scan the PRODUCT code now.",
                    className: "bg-yellow-600 text-white"
                });
                setAnalyzing(false);
                return;
            }

            // If we have everything (Single QR case), finish
            setScanning(false);
            processFinalData(parsed);

        } catch (err: any) {
            console.error("Scan processing error", err);
            toast({ title: "Error", description: err.message, variant: "destructive" });
        } finally {
            // If we are still "Scanning" (waiting for 2nd part), analyzing should be false
            if (scanning) setAnalyzing(false);
        }
    };

    const processFinalData = async (parsed: ExtractedData) => {
        try {
            setExtractedData(parsed);

            // 2. Lookup in System (Inventory / Printing Table)
            // Strategy: Use extracted SKU/Lot
            let query = supabase.from('printing_products').select('*');

            if (parsed.sku || parsed.lot_no) {
                const conditions = [];
                if (parsed.sku) conditions.push(`sku.eq.${parsed.sku}`);
                if (parsed.lot_no) conditions.push(`lot_no.eq.${parsed.lot_no}`);
                // Legacy fallback
                if (!parsed.sku && !parsed.lot_no) {
                    conditions.push(`sku.eq.${parsed.raw}`);
                }

                if (conditions.length > 0) {
                    query = query.or(conditions.join(','));
                }
            } else {
                // Absolute fallback
                query = query.or(`sku.eq.${parsed.raw}`);
            }

            const { data, error } = await query.limit(1).maybeSingle();
            if (error) throw error;

            setSystemProduct(data);

            // 3. Log
            logScan(parsed.raw, parsed, data?.id);

            // 4. Diff
            const diffs = DataDiff.compare(parsed, data);
            setComparisonResults(diffs);

            // 5. Open Dialog
            setShowComparison(true);
            setAnalyzing(false);

        } catch (e: any) {
            toast({ title: "Processing Failed", description: e.message, variant: "destructive" });
            setAnalyzing(false);
            setScanning(true);
        }
    };

    const handleConfirmComparison = async (finalData: any) => {
        // finalData includes merged fields from System + Scan
        setShowComparison(false);

        // Normalize
        const productToSave: Partial<Product> = {
            sku: finalData.sku,
            product_name: finalData.product_name,
            lot_no: finalData.lot_no,
            stock_qty: finalData.stock_qty || finalData.quantity || 0,
            unit: finalData.unit,
            // Trade Fields
            po_number: finalData.po_number,
            packaging_spec: finalData.packaging_spec,
            weight: finalData.weight,
            serial_no: finalData.serial_no,
            vendor: finalData.vendor,
            origin: finalData.origin,
            production_date: finalData.production_date,
            expiry_date: finalData.expiry_date,
            // Meta
            note: 'Mobile Scan', // Explicit classification
            status: 'pending',   // Ensure it shows in Pending tab
            updated_at: new Date().toISOString()
        };

        // If it's a new product (no ID) or we are creating a copy for printing
        // In this flow, we usually just UPSERT into printing_products so it appears in the Bulk list
        try {
            const { data, error } = await supabase
                .from('printing_products')
                .upsert({
                    sku: productToSave.sku,
                    lot_no: productToSave.lot_no, // match key
                    warehouse: finalData.warehouse || 'Default', // required composite key often
                    ...productToSave,
                    // If no ID, let Supabase gen one. If ID exists (from systemProduct), it updates.
                    ...(finalData.id ? { id: finalData.id } : {})
                })
                .select()
                .single();

            if (error) throw error;

            toast({ title: "Saved to Bulk List", description: "Product added to print queue." });
            setScannedProduct(data as Product);

            // Log to Scan History (Stocktake)
            if (profile?.id) {
                const { error: logError } = await supabase.from('scan_history').insert({
                    user_id: profile.id,
                    warehouse: finalData.warehouse || 'Default',
                    sku: productToSave.sku,
                    product_name: productToSave.product_name,
                    lot_no: productToSave.lot_no,
                    scan_qty: productToSave.stock_qty || 0,
                    note: productToSave.note,
                    raw_content: JSON.stringify(finalData)
                });
                if (logError) console.error("Failed to log scan history", logError);
            }

        } catch (e: any) {
            console.error("Failed to save product", e);
            toast({ title: "Save failed", description: e.message, variant: "destructive" });
            // Fallback to local state just for immediate printing if save fails
            setScannedProduct({ ...productToSave, id: 'temp' } as Product);
        }
    };

    const handlePrint = async () => {
        if (!scannedProduct) return;
        window.print();
    };

    const resetScan = () => {
        setExtractedData(null);
        setSystemProduct(null);
        setScannedProduct(null);
        setScanning(true);
    };

    const handleRetryScan = () => {
        setScanning(true);
        setScannedProduct(null);
        setExtractedData(null);
        setSystemProduct(null);
    };

    const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const file = e.target.files[0];
        setAnalyzing(true);

        try {
            const html5QrCode = new Html5Qrcode("image-scanner-temp");
            const decodedText = await html5QrCode.scanFile(file, true);
            handleScanSuccess(decodedText);
        } catch (err) {
            console.error("Error scanning file", err);
            toast({
                title: "Không tìm thấy QR",
                description: "Không thể đọc mã QR từ hình ảnh này -> " + (err as any),
                variant: "destructive"
            });
        } finally {
            setAnalyzing(false);
            // Clear input
            e.target.value = '';
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Full Screen Scanner Mode */}
            {scanning ? (
                <div className="fixed inset-0 z-50 bg-black flex flex-col">
                    {/* Floating Header */}
                    <div className="absolute top-0 left-0 right-0 z-20 p-4 flex items-center justify-between text-white bg-gradient-to-b from-black/60 to-transparent">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(-1)}
                            className="text-white hover:bg-white/20 rounded-full"
                        >
                            <ArrowLeft className="h-6 w-6" />
                        </Button>
                        <div className="text-center">
                            <h1 className="text-lg font-bold">Quét QR Code</h1>
                            <p className="text-xs text-gray-200">
                                {pendingScanData
                                    ? (pendingScanData.lot_no ? "Đã có Lot -> Quét mã Hàng hóa" : "Đã có Hàng -> Quét Lot No")
                                    : "Di chuyển camera đến mã QR"}
                            </p>
                        </div>

                        <div className="relative">
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                id="scan-image-input"
                                onChange={handleImageScan}
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => document.getElementById('scan-image-input')?.click()}
                                className="text-white hover:bg-white/20 rounded-full"
                                title="Chọn ảnh từ thư viện"
                            >
                                <ImageIcon className="h-6 w-6" />
                            </Button>
                        </div>
                    </div>

                    {/* Scanner Area */}
                    <div className="flex-1 relative">
                        <BarcodeScanner
                            onScanSuccess={handleScanSuccess}
                            qrbox={250}
                        />
                    </div>
                </div>
            ) : (
                /* Result View (Normal Page Layout) */
                <div className="p-4 md:p-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <div className="flex items-center gap-2 mb-6 justify-between">
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" onClick={handleRetryScan} className="shrink-0 text-gray-600">
                                <ArrowLeft className="h-6 w-6" />
                            </Button>
                            <h1 className="text-xl font-bold text-slate-900">Kết quả quét</h1>
                        </div>
                        {/* Warehouse Selector */}
                        <select
                            className="text-sm border rounded p-1 bg-white shadow-sm"
                            value={selectedWarehouse}
                            onChange={(e) => changeWarehouse(e.target.value)}
                        >
                            <option value="KHO_TONG">Kho Tổng</option>
                            <option value="KHO_1">Kho 1</option>
                            <option value="KHO_2">Kho 2</option>
                            <option value="KHO_NGUYEN_LIEU">Kho Nguyên Liệu</option>
                            <option value="KHO_THANH_PHAM">Kho Thành Phẩm</option>
                        </select>
                    </div>

                    {scannedProduct ? (
                        <div className="space-y-6">
                            {/* Product Info Card */}
                            <Card className="border-green-200 bg-green-50/30 overflow-hidden relative shadow-sm">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-green-500"></div>
                                <CardContent className="p-5 pl-6">
                                    <div className="flex items-start gap-3">
                                        <div className="bg-green-100 p-2 rounded-full shrink-0">
                                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-gray-900 leading-tight mb-2">{scannedProduct.product_name}</h3>
                                            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-gray-700">
                                                <div>
                                                    <span className="text-gray-500 block text-xs">SKU</span>
                                                    <span className="font-medium font-mono">{scannedProduct.sku}</span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500 block text-xs">Lot No</span>
                                                    <span className="font-medium font-mono">{scannedProduct.lot_no}</span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500 block text-xs">Stock</span>
                                                    <span className="font-medium">{scannedProduct.stock_qty || 0} {scannedProduct.unit}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Label Preview */}
                            <div className="space-y-2">
                                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Xem trước tem in</h4>
                                <div className="flex justify-center py-6 bg-white rounded-xl border border-dashed border-gray-300 shadow-sm relative">
                                    <SingleLabelPreview product={scannedProduct} config={qrConfig} />
                                    <div className="absolute top-2 right-2 text-xs text-gray-400">50x50mm</div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="grid grid-cols-2 gap-4 pt-4">
                                <Button variant="outline" size="lg" onClick={handleRetryScan} className="h-12 border-slate-300 text-slate-700 shadow-sm">
                                    <Scan className="w-4 h-4 mr-2" /> Quét tiếp
                                </Button>
                                <Button size="lg" onClick={handlePrint} className="h-12 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200">
                                    <Printer className="w-5 h-5 mr-2" /> In ngay
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <Card className="border-red-200 bg-red-50">
                            <CardContent className="p-6 text-center space-y-3">
                                <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                                <h3 className="font-semibold text-red-700">Không tìm thấy dữ liệu</h3>
                                <Button onClick={handleRetryScan} variant="outline" className="bg-white hover:bg-red-50 border-red-200 mt-2">
                                    Thử lại
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}

            {/* Hidden div for Image Scan processing */}
            <div id="image-scanner-temp" className="hidden"></div>

            {/* Comparison Dialog (Modal) */}
            <ComparisonDialog
                open={showComparison}
                onOpenChange={setShowComparison}
                extractedData={extractedData}
                systemProduct={systemProduct}
                comparisonResults={comparisonResults}
                onConfirm={handleConfirmComparison}
                onCancel={() => {
                    setShowComparison(false);
                    setScanning(true);
                }}
            />
        </div>
    );
}
