
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

    const processFile = async () => {
        if (!file) return;
        setLoading(true);

        try {
            let data: any[] = [];
            const importBatchId = new Date().toISOString();

            if (file.name.endsWith('.csv')) {
                // Parse CSV
                const text = await file.text();
                const result = Papa.parse(text, { header: true, skipEmptyLines: true });
                data = result.data;
            } else if (file.name.match(/\.(xlsx|xls)$/)) {
                // Parse Excel
                const buffer = await file.arrayBuffer();
                const workbook = XLSX.read(buffer);
                const sheetName = workbook.SheetNames[0];
                data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
            }

            if (data.length === 0) {
                throw new Error("No data found in file");
            }

            // Map data to table structure
            // Expected headers: SKU, Tên sản phẩm, Lot, NSX, HSD, ...
            // We'll try to map common names or use what is available
            const normalizedData = data.map(row => {
                // Helper to find value case-insensitive
                const getVal = (keys: string[]) => {
                    for (const k of keys) {
                        const found = Object.keys(row).find(rk => rk.toLowerCase() === k.toLowerCase());
                        if (found && row[found]) return String(row[found]);
                    }
                    return null;
                };

                return {
                    sku: getVal(['sku', 'mã sản phẩm', 'ma san pham', 'product_code', 'code', 'itemcode', 'item_code']),
                    product_name: getVal(['product_name', 'tên sản phẩm', 'ten san pham', 'name', 'itemname', 'item_name']),
                    lot_no: getVal(['lot_no', 'lot', 'số lô', 'so lo', 'lotno']),
                    production_date: getVal(['production_date', 'nsx', 'ngày sản xuất']),
                    expiry_date: getVal(['expiry_date', 'hsd', 'hạn sử dụng']),
                    vendor: getVal(['vendor', 'nhà cung cấp', 'nha cung cap']),
                    origin: getVal(['origin', 'xuất xứ', 'xuat xu']),
                    unit: getVal(['unit', 'đơn vị', 'dvt']),
                    product_group: getVal(['product_group', 'group', 'nhóm', 'nhom', 'nhóm sản phẩm']),
                    import_batch_id: importBatchId
                };
            }).filter(item => item.sku); // Filter out rows without SKU

            if (normalizedData.length === 0) {
                throw new Error("No valid products found. check your column headers.");
            }

            // Insert in batches of 100
            const batchSize = 100;
            for (let i = 0; i < normalizedData.length; i += batchSize) {
                const batch = normalizedData.slice(i, i + batchSize);
                const { error } = await supabase.from('printing_products').insert(batch);
                if (error) throw error;
            }

            toast({ title: "Import success", description: `Imported ${normalizedData.length} records.` });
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
                    <div className="flex justify-between items-center text-sm text-gray-500">
                        <div>
                            Supports: .csv, .xlsx, .xls.
                            <br />Columns detected: SKU/Mã SP/ITEMCODE, Name/Tên SP/ITEMNAME, Lot/LOTNO, NSX, HSD, Group/Nhóm.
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
                                        "NSX": "2024-01-01",
                                        "HSD": "2025-01-01",
                                        "Nhà cung cấp": "NCC Test",
                                        "Xuất xứ": "Vietnam",
                                        "Đơn vị": "Hộp"
                                    }
                                ]);
                                // Set column widths
                                ws['!cols'] = [
                                    { wch: 15 }, // SKU
                                    { wch: 30 }, // Name
                                    { wch: 20 }, // Group
                                    { wch: 15 }, // Lot
                                    { wch: 15 }, // NSX
                                    { wch: 15 }, // HSD
                                    { wch: 20 }, // Vendor
                                    { wch: 15 }, // Origin
                                    { wch: 10 }  // Unit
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
                        Import
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
