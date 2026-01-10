
import React, { useState } from 'react';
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
            'SKU', 'Product Name', 'Lot No', 'Warehouse', 'Stock Qty', 'Print Qty', 'Unit', 'Note',
            'Production Date', 'Expiry Date', 'Vendor', 'Origin', 'PO Number', 'Packaging Spec', 'Weight', 'Serial No'
        ];
        const sampleData = [
            {
                SKU: 'SAMPLE-SKU-01',
                'Product Name': 'Sample Product',
                'Lot No': 'LOT202301',
                'Warehouse': 'Kho B',
                'Stock Qty': 100,
                'Print Qty': 10,
                'Unit': 'Box',
                'Note': 'Sample Note',
                'Production Date': '2023-01-01',
                'Expiry Date': '2024-01-01',
                'Vendor': 'Vendor A',
                'Origin': 'Vietnam',
                'PO Number': 'PO-12345',
                'Packaging Spec': '10kg/box',
                'Weight': '10kg',
                'Serial No': 'SN-001'
            }
        ];
        const ws = XLSX.utils.json_to_sheet(sampleData, { header: headers });
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, "Print_Portal_Import_Template.xlsx");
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
                const normalize = (s: string) => s ? s.toLowerCase().trim().replace(/\s+/g, ' ') : '';
                const getVal = (keys: string[]) => {
                    for (const k of keys) {
                        const found = Object.keys(row).find(rk => normalize(rk) === normalize(k));
                        if (found && row[found] != null) return String(row[found]);
                    }
                    return null;
                };

                const sheetName = row._sheetName || '';

                let lotVal = getVal(['lot_no', 'lot', 'số lô', 'so lo', 'lotno']);
                let whVal = getVal(['warehouse', 'kho', 'kho hàng', 'kho hang', 'wh']);
                if (!whVal && sheetName) {
                    const sn = sheetName.toUpperCase();
                    if (sn.includes('66A')) whVal = '66A';
                    else if (sn.includes('KHO B') || sn.startsWith('B ') || sn.startsWith('B_')) whVal = 'KHO B';
                }

                return {
                    sku: getVal(['sku', 'mã sản phẩm', 'ma san pham', 'product_code', 'code', 'itemcode', 'item_code']),
                    product_name: getVal(['product_name', 'tên sản phẩm', 'ten san pham', 'name', 'itemname', 'item_name']),
                    lot_no: lotVal,
                    warehouse: whVal,
                    production_date: getVal(['production_date', 'nsx', 'ngày sản xuất']),
                    expiry_date: getVal(['expiry_date', 'hsd', 'hạn sử dụng']),
                    vendor: getVal(['vendor', 'nhà cung cấp', 'nha cung cap']),
                    origin: getVal(['origin', 'xuất xứ', 'xuat xu']),
                    unit: getVal(['unit', 'đơn vị', 'dvt']),
                    product_group: getVal(['product_group', 'group', 'nhóm', 'nhom', 'nhóm sản phẩm']),
                    po_number: getVal(['po_number', 'po', 'purchase order', 'số po']),
                    packaging_spec: getVal(['packaging_spec', 'packaging', 'quy cách', 'quy cach', 'spec']),
                    weight: getVal(['weight', 'trọng lượng', 'trong luong', 'cân nặng', 'khoi luong']),
                    serial_no: getVal(['serial_no', 'serial', 's/n', 'số seri', 'so seri']),
                    print_qty: parseInt(getVal(['print_qty', 'số lượng', 'so luong', 'qty', 'quantity', 'số lượng in', 'sl in', 'số lượng (in tem)', 'so luong (in tem)', 'sl (in tem)', 'số lượng in tem']) || '0') || 0,
                    stock_qty: parseInt(getVal(['stock_qty', 'stock', 'tồn kho', 'ton kho', 'sl tồn', 'so luong ton', 'kho']) || '0') || 0,
                    import_batch_id: importBatchId,
                    note: getVal(['note', 'ghi chú', 'ghi chu', 'notes']) || sheetName,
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
                    .select('id, sku, lot_no, warehouse')
                    .in('sku', skus);

                const existingMap = new Map();
                if (existingItems) {
                    existingItems.forEach(item => {
                        const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`;
                        existingMap.set(key.toLowerCase(), item.id);
                    });
                }

                const toInsert: any[] = [];
                const toUpdate: any[] = [];

                finalData.forEach(item => {
                    const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                    const existingId = existingMap.get(key);

                    if (existingId) {
                        toUpdate.push({ ...item, id: existingId });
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
