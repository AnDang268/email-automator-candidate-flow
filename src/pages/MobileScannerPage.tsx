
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
import { Printer, Scan, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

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
            await supabase.from('scan_logs').insert({
                user_id: profile.id,
                raw_content: raw,
                parsed_data: parsed,
                matched_product_id: matchedId,
                status: matchedId ? 'matched' : 'unmatched'
            });
        } catch (e) {
            console.error("Failed to log scan", e);
        }
    };

    const handleScanSuccess = async (decodedText: string) => {
        if (!scanning) return;
        setScanning(false);
        setAnalyzing(true);

        try {
            // 1. Parse Data
            const parsed = QRParser.parse(decodedText);
            setExtractedData(parsed);

            // 2. Lookup in System
            // Strategy: Use extracted SKU/Lot if available, otherwise raw text
            let query = supabase.from('printing_products').select('*');

            if (parsed.sku || parsed.lot_no) {
                // If we extracted structured data, try to match by it
                const conditions = [];
                if (parsed.sku) conditions.push(`sku.eq.${parsed.sku}`);
                if (parsed.lot_no) conditions.push(`lot_no.eq.${parsed.lot_no}`);
                // Also check if raw matches sku or lot (legacy support)
                conditions.push(`sku.eq.${decodedText}`);
                conditions.push(`lot_no.eq.${decodedText}`);

                query = query.or(conditions.join(','));
            } else {
                // Fallback to raw match
                query = query.or(`sku.eq.${decodedText},lot_no.eq.${decodedText}`);
            }

            const { data, error } = await query.limit(1).maybeSingle();

            if (error) throw error;

            setSystemProduct(data);

            // 3. Log the scan (background)
            logScan(decodedText, parsed, data?.id);

            // 4. Calculate Diff
            const diffs = DataDiff.compare(parsed, data);
            setComparisonResults(diffs);

            // 5. Open Comparison Dialog
            setShowComparison(true);

        } catch (err: any) {
            console.error("Scan processing error", err);
            toast({ title: "Error", description: err.message, variant: "destructive" });
            setScanning(true); // Reset to allow retry
        } finally {
            setAnalyzing(false);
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

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6 pb-20">
            {/* Header */}
            <div className="flex items-center gap-2 mb-6">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Mobile Scanner V2</h1>
                    <p className="text-sm text-slate-500">Scan . Analyze . Verify . Print</p>
                </div>
            </div>

            <div className="max-w-md mx-auto space-y-4">
                {scanning || analyzing ? (
                    <Card className="border-2 border-blue-100 shadow-lg overflow-hidden">
                        <CardHeader className="bg-blue-50 py-3">
                            <CardTitle className="text-sm font-medium text-blue-700 flex items-center">
                                <Scan className="w-4 h-4 mr-2" />
                                {analyzing ? "Analyzing Data..." : "Ready to Scan"}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 relative">
                            {analyzing && (
                                <div className="absolute inset-0 bg-white/80 z-20 flex items-center justify-center">
                                    <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                                </div>
                            )}
                            <div className="aspect-square bg-black relative">
                                <BarcodeScanner
                                    onScanSuccess={handleScanSuccess}
                                    qrbox={250}
                                    fps={10}
                                />
                                {!analyzing && (
                                    <div className="absolute inset-0 border-[30px] border-black/50 pointer-events-none z-10">
                                        <div className="w-full h-full border-2 border-red-500/50 animate-pulse relative">
                                            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500 box-shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="p-4 text-center text-sm text-gray-500 bg-white">
                                Align code within the frame
                            </div>
                        </CardContent>
                    </Card>
                ) : scannedProduct ? (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Card className="border-green-200 bg-green-50/30">
                            <CardContent className="p-4">
                                <div className="flex items-start gap-3">
                                    <CheckCircle2 className="w-6 h-6 text-green-600 mt-0.5 shrink-0" />
                                    <div>
                                        <h3 className="font-bold text-gray-900 leading-tight">{scannedProduct.product_name}</h3>
                                        <div className="text-sm text-gray-600 mt-1 space-y-1">
                                            <p><span className="font-semibold">SKU:</span> {scannedProduct.sku}</p>
                                            <p><span className="font-semibold">Lot:</span> {scannedProduct.lot_no}</p>
                                            <p><span className="font-semibold">Stock:</span> {scannedProduct.stock_qty || 0}</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Preview */}
                        <div className="flex justify-center py-4 bg-white rounded-lg border shadow-sm">
                            <SingleLabelPreview product={scannedProduct} config={qrConfig} />
                        </div>

                        {/* Actions */}
                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" size="lg" onClick={resetScan} className="w-full">
                                <Scan className="w-4 h-4 mr-2" /> Scan Next
                            </Button>
                            <Button size="lg" onClick={handlePrint} className="w-full bg-blue-600 hover:bg-blue-700">
                                <Printer className="w-4 h-4 mr-2" /> Print Label
                            </Button>
                        </div>
                    </div>
                ) : (
                    <Card className="border-red-200 bg-red-50">
                        <CardContent className="p-6 text-center space-y-3">
                            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                            <h3 className="font-semibold text-red-700">Something went wrong</h3>
                            <Button onClick={resetScan} variant="outline" className="bg-white">
                                Try Again
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>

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
