
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileDown } from "lucide-react";
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface ProductImportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export const ProductImportDialog: React.FC<ProductImportDialogProps> = ({ open, onOpenChange, onSuccess }) => {
    const { toast } = useToast();
    const [step, setStep] = useState<'upload' | 'review'>('upload');
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [isUpdateMode, setIsUpdateMode] = useState(false);
    const [dbWarehouses, setDbWarehouses] = useState<any[]>([]);

    useEffect(() => {
        const fetchWarehouses = async () => {
            const { data } = await supabase.from('inventory_warehouses').select('*').eq('is_active', true);
            if (data) setDbWarehouses(data);
        };
        fetchWarehouses();
    }, []);

    // Analyzed Data
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        valid: 0,
        missingSku: 0,
        duplicates: 0 // Duplicates within the file
    });

    const [importMode, setImportMode] = useState<'keep' | 'skip' | 'merge'>('keep');

    const reset = () => {
        setFile(null);
        setStep('upload');
        setPreviewData([]);
        setStats({ total: 0, valid: 0, missingSku: 0, duplicates: 0 });
        setImportMode('keep');
        setLoading(false);
    };

    const downloadSample = () => {
        const headers = [
            'SKU', 'Product Name', 'Category', 'Lot', 'Print Qty', 'Stock Qty', 'Warehouse', 'MFG Date', 'Expiry Date',
            'Vendor', 'Origin', 'Unit', 'Notes', 'PO', 'Packaging', 'Weight', 'Serial'
        ];
        const sampleData = [
            {
                'SKU': 'SAMPLE-SKU-01',
                'Product Name': 'Sample Product',
                'Category': 'Group A',
                'Lot': 'LOT202301',
                'Print Qty': 10,
                'Stock Qty': 100,
                'Warehouse': 'WH 1',
                'MFG Date': '2023-01-01',
                'Expiry Date': '2024-01-01',
                'Vendor': 'Vendor A',
                'Origin': 'Vietnam',
                'Unit': 'Box',
                'Notes': 'Sample notes',
                'PO': 'PO-123',
                'Packaging': '10kg/box',
                'Weight': '10kg',
                'Serial': 'SN-001'
            }
        ];
        // Auto-width for better UX
        const wscols = headers.map(h => ({ wch: h.length + 5 }));

        const ws = XLSX.utils.json_to_sheet(sampleData, { header: headers });
        ws['!cols'] = wscols;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, "QR_Import_Template.xlsx");
    };

    const analyzeFile = async () => {
        if (!file) return;
        setLoading(true);

        try {
            let rawDataWithContext: any[] = [];

            if (file.name.endsWith('.csv')) {
                const text = await file.text();
                const result = Papa.parse(text, { header: true, skipEmptyLines: true });
                rawDataWithContext = result.data.map((r: any) => ({ ...r, _sheetName: 'CSV' }));
            } else if (file.name.match(/\.(xlsx|xls)$/)) {
                const buffer = await file.arrayBuffer();
                const workbook = XLSX.read(buffer);
                workbook.SheetNames.forEach(sheetName => {
                    const sheetData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
                    const sheetRows = sheetData.map((r: any) => ({ ...r, _sheetName: sheetName }));
                    rawDataWithContext.push(...sheetRows);
                });
            }

            if (rawDataWithContext.length === 0) throw new Error("No data found in file");

            const importBatchId = new Date().toISOString();
            const baseIdx = Date.now() * 10000;

            const normalizedData = rawDataWithContext.map((row, index) => {
                // Aggressive normalization: lowercase -> remove accents -> remove non-alphanumeric
                const normalize = (s: string) => s ? s.toLowerCase().trim()
                    .replace(/đ/g, 'd')
                    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-z0-9]/g, "") : '';

                const getVal = (keys: string[]) => {
                    for (const k of keys) {
                        const found = Object.keys(row).find(rk => normalize(rk) === normalize(k));
                        if (found && row[found] != null) return String(row[found]);
                    }
                    return null;
                };

                const sheetName = row._sheetName || '';

                let lotVal = getVal(['lotno', 'lot', 'solo']);
                let whVal = getVal(['warehouse', 'kho', 'khohang', 'wh']);

                // Smart Normalization via DB
                if (whVal) {
                    const cleanWh = whVal.trim().toLowerCase();
                    const match = dbWarehouses.find(w =>
                        w.name.toLowerCase() === cleanWh ||
                        w.code.toLowerCase() === cleanWh
                    );
                    if (match) {
                        whVal = match.name;
                    }
                }

                // Fallback / Smart Inference if not explicit
                if (!whVal && sheetName) {
                    const sn = sheetName.toUpperCase();
                    if (sn.includes('66A')) whVal = '66A'; // Keep legacy hardcodes if needed, or remove if DB covers it
                    // Check DB for matches in sheet name?
                    const matchBySheet = dbWarehouses.find(w => sn.includes(w.name.toUpperCase()) || sn.includes(w.code.toUpperCase()));
                    if (matchBySheet) whVal = matchBySheet.name;

                    // Legacy Fallbacks (Optional - keep if you have unmigrated legacy codes)
                    else if (sn.includes('KHO B') || sn.startsWith('B ') || sn.startsWith('B_')) whVal = 'KHO B';
                }

                return {
                    sku: getVal(['sku', 'masanpham', 'productcode', 'code', 'itemcode']),
                    product_name: getVal(['productname', 'tensanpham', 'name', 'itemname']),
                    lot_no: lotVal,
                    warehouse: whVal,
                    production_date: getVal(['productiondate', 'nsx', 'ngaysanxuat'])?.toString().trim() || '',
                    expiry_date: getVal(['expirydate', 'hsd', 'hansudung', 'date'])?.toString().trim() || '',
                    vendor: getVal(['vendor', 'nhacungcap', 'ncc']),
                    origin: getVal(['origin', 'xuatxu']),
                    unit: getVal(['unit', 'donvi', 'dvt']),
                    product_group: getVal(['productgroup', 'group', 'nhom', 'nhomsanpham']),
                    po_number: getVal(['ponumber', 'po', 'purchaseorder', 'sopo']),
                    packaging_spec: getVal(['packagingspec', 'packaging', 'quycach', 'spec']),
                    weight: getVal(['weight', 'trongluong', 'cannang', 'khoiluong']),
                    serial_no: getVal(['serialno', 'serial', 'sn', 'soseri']),
                    // Sanitize: Ensure non-negative. If file has negative/invalid, default to 0.
                    print_qty: Math.max(0, parseInt(getVal(['printqty', 'soluong', 'qty', 'quantity', 'soluongin', 'slin', 'soluongintem', 'slintem', 'soluongtem', 'soluongcanin']) || '0') || 0),
                    stock_qty: Math.max(0, parseInt(getVal(['stockqty', 'stock', 'tonkho', 'slton', 'soluongton', 'kho']) || '0') || 0),
                    import_batch_id: importBatchId,
                    note: getVal(['note', 'ghichu', 'notes']) || sheetName,
                    import_idx: baseIdx + index
                };
            });

            const validItems = normalizedData.filter(item => item.sku);
            const missingSku = normalizedData.length - validItems.length;

            // Check duplicates within file
            const uniqueMap = new Map();
            let duplicateCount = 0;
            validItems.forEach(item => {
                const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                if (uniqueMap.has(key)) {
                    duplicateCount++;
                } else {
                    uniqueMap.set(key, true);
                }
            });

            setStats({
                total: normalizedData.length,
                valid: validItems.length,
                missingSku,
                duplicates: duplicateCount
            });

            setPreviewData(validItems);
            setStep('review');

        } catch (error: any) {
            console.error(error);
            toast({ title: "Analysis failed", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const processImport = async () => {
        setLoading(true);
        try {
            let finalData: any[] = [];

            if (importMode === 'keep') {
                // Keep all rows, ignore duplicates
                finalData = previewData;
            } else if (importMode === 'skip') {
                // Deduplicate (Last one wins)
                const uniqueMap = new Map();
                previewData.forEach(item => {
                    const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                    uniqueMap.set(key, item);
                });
                finalData = Array.from(uniqueMap.values());
            } else if (importMode === 'merge') {
                // Deduplicate (Sum Qty)
                const uniqueMap = new Map();
                previewData.forEach(item => {
                    const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                    if (uniqueMap.has(key)) {
                        const exist = uniqueMap.get(key);
                        exist.print_qty += item.print_qty;
                        exist.stock_qty += item.stock_qty;
                    } else {
                        // Clone to avoid mutation issues
                        uniqueMap.set(key, { ...item });
                    }
                });
                finalData = Array.from(uniqueMap.values());
            }

            if (isUpdateMode) {
                // Update Logic (using SKU + Lot matching)
                // This is complex for 'keep' mode as we can't easily map back to valid IDs if we allow duplicates in DB.
                // Assuming 'keep' mode implies we are just adding to the queue (Insert).
                // But validation requested "Update" logic. 
                // If Update Mode is ON, we generally assume we match existing records.

                // Let's simplify: If Update Mode is ON, we act like 'skip' (deduplicate) or 'merge'.
                // 'Keep' doesn't make much sense for Update if keys collide.
                // BUT, user main complaint is MISSING data. So they probably just want to INSERT everything.

                // If isUpdateMode, we follow the same logic as before: Check existing, Update or Insert.
                // We will strictly use finalData.

                const skus = Array.from(new Set(finalData.map(d => d.sku)));
                const { data: existingItems } = await supabase
                    .from('printing_products')
                    .select('id, sku, lot_no, warehouse, print_qty, stock_qty')
                    .in('sku', skus);

                const existingMap = new Map();
                if (existingItems) {
                    existingItems.forEach(item => {
                        const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`;
                        existingMap.set(key.toLowerCase(), item); // Store full item, not just ID
                    });
                }

                const toInsert: any[] = [];
                const toUpdate: any[] = [];

                finalData.forEach(item => {
                    const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                    const existingId = existingMap.get(key);

                    if (existingId) {
                        // Strict Rule: ONLY update Print Qty if imported value is explicitly fields > 0.
                        // If imported val is 0, we KEEP existing value.
                        // This prevents resetting pending prints when re-importing data.
                        const finalPrintQty = (item.print_qty > 0) ? item.print_qty : (existingId.print_qty || 0);

                        // Optional: Preserve Stock Qty if needed, but usually stock comes from import/ERP.
                        // However, if user wants valid update logic:
                        // const finalStockQty = (item.stock_qty > 0) ? item.stock_qty : (existingId.stock_qty || 0);

                        toUpdate.push({
                            ...item,
                            id: existingId.id,
                            print_qty: finalPrintQty
                        });
                    } else {
                        toInsert.push(item);
                    }
                });

                // Batch Ops
                if (toInsert.length > 0) {
                    const batchSize = 100;
                    for (let i = 0; i < toInsert.length; i += batchSize) {
                        const { error } = await supabase.from('printing_products').insert(toInsert.slice(i, i + batchSize));
                        if (error) throw error;
                    }
                }
                if (toUpdate.length > 0) {
                    const batchSize = 100;
                    for (let i = 0; i < toUpdate.length; i += batchSize) {
                        const { error } = await supabase.from('printing_products').upsert(toUpdate.slice(i, i + batchSize));
                        if (error) throw error;
                    }
                }
                toast({ title: "Import success", description: `Updated ${toUpdate.length}, Inserted ${toInsert.length} records.` });

            } else {
                // INSERT ONLY
                const batchSize = 100;
                for (let i = 0; i < finalData.length; i += batchSize) {
                    const { error } = await supabase.from('printing_products').insert(finalData.slice(i, i + batchSize));
                    if (error) throw error;
                }
                toast({ title: "Import success", description: `Imported ${finalData.length} records.` });
            }

            onSuccess();
            onOpenChange(false);
            reset();

        } catch (error: any) {
            console.error(error);
            toast({ title: "Import failed", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => {
            if (!v) reset();
            onOpenChange(v);
        }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Import Products</DialogTitle>
                </DialogHeader>

                {step === 'upload' ? (
                    <div className="space-y-4 py-4">
                        <Label>Select File (Excel/CSV)</Label>
                        <Input
                            type="file"
                            accept=".csv, .xlsx, .xls"
                            onChange={e => setFile(e.target.files?.[0] || null)}
                        />
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="update-mode"
                                checked={isUpdateMode}
                                onCheckedChange={(checked) => setIsUpdateMode(!!checked)}
                            />
                            <Label htmlFor="update-mode">Update existing items (Match SKU+Lot)</Label>
                        </div>
                        <div className="bg-slate-50 p-3 rounded text-sm text-gray-500">
                            Supports: .csv, .xlsx, .xls.<br />
                            Required: SKU.<br />
                            Optional: Name, Lot, Warehouse, Qty, Note, Production Date, Vendor, PO Number, Serial No...
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={analyzeFile} disabled={!file || loading} className="flex-1">
                                {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                                Analyze File
                            </Button>
                            <Button variant="outline" onClick={downloadSample} title="Download Excel template">
                                <FileDown className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6 py-4">
                        {/* Stats Board */}
                        <div className="grid grid-cols-2 gap-4 text-center">
                            <div className="p-3 bg-gray-50 rounded">
                                <div className="text-2xl font-bold">{stats.total}</div>
                                <div className="text-xs text-gray-500">Total Rows</div>
                            </div>
                            <div className="p-3 bg-green-50 rounded">
                                <div className="text-2xl font-bold text-green-600">{stats.valid}</div>
                                <div className="text-xs text-green-600">Valid (SKU Found)</div>
                            </div>
                            <div className="p-3 bg-red-50 rounded">
                                <div className="text-2xl font-bold text-red-600">{stats.missingSku}</div>
                                <div className="text-xs text-red-600">Skipped (No SKU)</div>
                            </div>
                            <div className="p-3 bg-orange-50 rounded">
                                <div className="text-2xl font-bold text-orange-600">{stats.duplicates}</div>
                                <div className="text-xs text-orange-600">Duplicates (SKU+Lot)</div>
                            </div>
                        </div>

                        {/* Import Options */}
                        <div className="space-y-3">
                            <Label>How to handle duplicates in file?</Label>

                            <div
                                className={`flex items-start gap-2 p-3 rounded border cursor-pointer ${importMode === 'keep' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                                onClick={() => setImportMode('keep')}
                            >
                                <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${importMode === 'keep' ? 'border-blue-500' : 'border-gray-400'}`}>
                                    {importMode === 'keep' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                                </div>
                                <div>
                                    <div className="font-medium">Keep All (Recommended)</div>
                                    <div className="text-xs text-gray-500">Import exactly {stats.valid} rows. Can create duplicates in DB.</div>
                                </div>
                            </div>

                            <div
                                className={`flex items-start gap-2 p-3 rounded border cursor-pointer ${importMode === 'merge' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                                onClick={() => setImportMode('merge')}
                            >
                                <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${importMode === 'merge' ? 'border-blue-500' : 'border-gray-400'}`}>
                                    {importMode === 'merge' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                                </div>
                                <div>
                                    <div className="font-medium">Merge Duplicates</div>
                                    <div className="text-xs text-gray-500">Combine entries with same SKU+Lot. Sum Quantities.</div>
                                </div>
                            </div>

                            <div
                                className={`flex items-start gap-2 p-3 rounded border cursor-pointer ${importMode === 'skip' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                                onClick={() => setImportMode('skip')}
                            >
                                <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${importMode === 'skip' ? 'border-blue-500' : 'border-gray-400'}`}>
                                    {importMode === 'skip' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                                </div>
                                <div>
                                    <div className="font-medium">Skip Duplicates</div>
                                    <div className="text-xs text-gray-500">Take only the last row for each SKU+Lot.</div>
                                </div>
                            </div>
                        </div>

                        <Button onClick={processImport} disabled={loading} className="w-full">
                            {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                            Confirm Import
                        </Button>
                        <Button variant="ghost" onClick={reset} disabled={loading} className="w-full">
                            Cancel
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
