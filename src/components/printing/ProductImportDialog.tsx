
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface ProductImportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export const ProductImportDialog: React.FC<ProductImportDialogProps> = ({ open, onOpenChange, onSuccess }) => {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [isUpdateMode, setIsUpdateMode] = useState(false);

    const processFile = async () => {
        if (!file) return;
        setLoading(true);

        try {
            let rawDataWithContext: any[] = [];
            const importBatchId = new Date().toISOString();

            if (file.name.endsWith('.csv')) {
                const text = await file.text();
                const result = Papa.parse(text, { header: true, skipEmptyLines: true });
                rawDataWithContext = result.data.map((r: any) => ({ ...r, _sheetName: 'CSV' }));
            } else if (file.name.match(/\.(xlsx|xls)$/)) {
                const buffer = await file.arrayBuffer();
                const workbook = XLSX.read(buffer);
                workbook.SheetNames.forEach(sheetName => {
                    const sheetData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
                    // Add sheetName to each row for context
                    const sheetRows = sheetData.map((r: any) => ({ ...r, _sheetName: sheetName }));
                    rawDataWithContext.push(...sheetRows);
                });
            }

            if (rawDataWithContext.length === 0) throw new Error("No data found in file");

            const normalizedData = rawDataWithContext.map(row => {
                const normalize = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ');
                const getVal = (keys: string[]) => {
                    for (const k of keys) {
                        const found = Object.keys(row).find(rk => normalize(rk) === normalize(k));
                        if (found && row[found] != null) return String(row[found]);
                    }
                    return null;
                };

                const sheetName = row._sheetName || '';

                // Smart Inference from Sheet Name (Vietnamese analysis)
                // "66A trước 01.10" -> Lot: "66A trước 01.10", Warehouse: "66A"
                // "B trước 01.10" -> Lot: "B trước 01.10", Warehouse: "KHO B"
                let lotVal = getVal(['lot_no', 'lot', 'số lô', 'so lo', 'lotno']);
                // if (!lotVal && sheetName) lotVal = sheetName; // Fallback REMOVED per user request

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
                    print_qty: parseInt(getVal(['print_qty', 'số lượng', 'so luong', 'qty', 'quantity', 'số lượng in', 'sl in', 'số lượng (in tem)', 'so luong (in tem)', 'sl (in tem)', 'số lượng in tem']) || '0') || 0,
                    stock_qty: parseInt(getVal(['stock_qty', 'stock', 'tồn kho', 'ton kho', 'sl tồn', 'so luong ton', 'kho']) || '0') || 0,
                    import_batch_id: importBatchId,
                    note: getVal(['note', 'ghi chú', 'ghi chu', 'notes']) || sheetName // Use column value, fallback to sheet name
                };
            }).filter(item => item.sku);

            if (normalizedData.length === 0) throw new Error("No valid products found. Check column headers.");

            // Deduplicate input data (Last one wins or Sum Qty?)
            // We'll use Last One Wins to avoid "ON CONFLICT" errors with duplicates in batch.
            const uniqueMap = new Map();
            normalizedData.forEach(item => {
                const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                uniqueMap.set(key, item);
            });
            const uniqueData = Array.from(uniqueMap.values());

            // Use uniqueData instead of normalizedData from here on
            if (isUpdateMode) {
                const skus = Array.from(new Set(uniqueData.map(d => d.sku)));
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

                uniqueData.forEach(item => {
                    const key = `${item.sku?.trim()}|${item.lot_no?.trim() || ''}|${item.warehouse?.trim() || ''}`.toLowerCase();
                    const existingId = existingMap.get(key);

                    if (existingId) {
                        toUpdate.push({ ...item, id: existingId });
                    } else {
                        toInsert.push(item);
                    }
                });

                // Batch Insert
                if (toInsert.length > 0) {
                    const batchSize = 100;
                    for (let i = 0; i < toInsert.length; i += batchSize) {
                        const { error } = await supabase.from('printing_products').insert(toInsert.slice(i, i + batchSize));
                        if (error) throw error;
                    }
                }

                // Batch Update (Upsert doesn't work well without constraint, so we loop updates or upsert by ID)
                // UPSERT by ID works!
                if (toUpdate.length > 0) {
                    const batchSize = 100;
                    for (let i = 0; i < toUpdate.length; i += batchSize) {
                        const { error } = await supabase.from('printing_products').upsert(toUpdate.slice(i, i + batchSize));
                        if (error) throw error;
                    }
                }
                toast({ title: "Import success", description: `Updated ${toUpdate.length}, Inserted ${toInsert.length} records.` });

            } else {
                // Normal Insert Mode
                const batchSize = 100;
                for (let i = 0; i < uniqueData.length; i += batchSize) {
                    const { error } = await supabase.from('printing_products').insert(uniqueData.slice(i, i + batchSize));
                    if (error) throw error;
                }
                toast({ title: "Import success", description: `Imported ${uniqueData.length} records.` });
            }

            onSuccess();
            onOpenChange(false);
        } catch (error: any) {
            console.error(error);
            toast({ title: "Import failed", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
            setFile(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Import Products (Excel/CSV)</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <Label>Select File</Label>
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
                        <Label htmlFor="update-mode" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Update existing items (Match by SKU + Lot No)
                        </Label>
                    </div>

                    <div className="flex justify-between items-center text-sm text-gray-500">
                        <div>
                            Supports: .csv, .xlsx, .xls.
                            <br />Mapping: SKU, Name, Lot, <b>Kho (Warehouse)</b>, Group, <b>Qty (Print)</b>, <b>Stock (Tồn)</b>, <b>Ghi chú</b>.
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const ws = XLSX.utils.json_to_sheet([
                                    {
                                        "SKU": "SP001",
                                        "Tên sản phẩm": "Sản phẩm mẫu",
                                        "Nhóm": "Nhóm A",
                                        "Lot": "L001",
                                        "Số lượng (In tem)": 10,
                                        "Tồn kho": 100,
                                        "Kho": "KHO 1",
                                        "NSX": "2024-01-01",
                                        "HSD": "2025-01-01",
                                        "Nhà cung cấp": "NCC Test",
                                        "Xuất xứ": "Vietnam",
                                        "Đơn vị": "Hộp",
                                        "Ghi chú": "Ghi chú mẫu"
                                    }
                                ]);
                                ws['!cols'] = [
                                    { wch: 15 }, { wch: 30 }, { wch: 20 }, { wch: 15 },
                                    { wch: 15 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 10 }, { wch: 20 }
                                ];
                                const wb = XLSX.utils.book_new();
                                XLSX.utils.book_append_sheet(wb, ws, "Template");
                                XLSX.writeFile(wb, "import_template.xlsx");
                            }}
                        >
                            Download Template
                        </Button>
                    </div>
                    <Button onClick={processFile} disabled={!file || loading} className="w-full">
                        {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                        {isUpdateMode ? 'Import & Update' : 'Import New'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
