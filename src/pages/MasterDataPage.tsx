import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Upload, Trash2, Database } from "lucide-react";
import ExcelJS from 'exceljs';

export default function MasterDataPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({ total: 0 });

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.length) return;
        const file = e.target.files[0];
        setLoading(true);

        try {
            const buffer = await file.arrayBuffer();
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(buffer);

            const worksheet = workbook.getWorksheet(1);
            if (!worksheet) throw new Error("No worksheet found");

            let headerRowNumber = 0;
            let searchKeyIdx = -1;
            let codeIdx = -1;
            let nameIdx = -1;

            // Scoring config
            const getScore = (val: string, keywords: [string, number][]) => {
                let max = 0;
                for (const [k, score] of keywords) {
                    if (val === k) return score + 10; // Exact match bonus
                    if (val.includes(k) && score > max) max = score;
                }
                return max;
            };

            // 1. Find Header Row (Scan first 10 rows)
            worksheet.eachRow((row, rowNumber) => {
                if (headerRowNumber > 0) return; // Already found, stop
                if (rowNumber > 10) return;

                let bestKeyScore = 0;
                let bestCodeScore = 0;
                let bestNameScore = 0;

                let rowKeyIdx = -1;
                let rowCodeIdx = -1;
                let rowNameIdx = -1;

                row.eachCell((cell, colNumber) => {
                    const val = cell.value?.toString().toLowerCase().trim() || '';

                    // Search Key Scores
                    const keyScore = getScore(val, [
                        ['tên qr', 100], ['qr name', 100], ['search key', 100],
                        ['ký hiệu', 80], ['model', 80], ['tên viết tắt', 80],
                        ['tên hiển thị', 60], ['diễn giải', 40],
                        ['tên', 10] // Low priority generic 'name'
                    ]);
                    if (keyScore > bestKeyScore) {
                        bestKeyScore = keyScore;
                        rowKeyIdx = colNumber;
                    }

                    // Code Scores
                    const codeScore = getScore(val, [
                        ['mã hàng', 100], ['product code', 100], ['sku', 100], ['item code', 100],
                        ['mã vt', 90], ['part no', 90],
                        ['mã', 50], ['code', 50] // 'Mã' is generic, lower priority than 'Mã hàng'
                    ]);
                    if (codeScore > bestCodeScore) {
                        bestCodeScore = codeScore;
                        rowCodeIdx = colNumber;
                    }

                    // Name Scores
                    const nameScore = getScore(val, [
                        ['tên hàng', 100], ['product name', 100], ['tên sản phẩm', 100],
                        ['description', 80], ['mô tả', 80]
                    ]);
                    if (nameScore > bestNameScore) {
                        bestNameScore = nameScore;
                        rowNameIdx = colNumber;
                    }
                });

                // Thresholds: Need significant matches to confirm header
                if (bestKeyScore >= 40 && bestCodeScore >= 40) {
                    headerRowNumber = rowNumber;
                    searchKeyIdx = rowKeyIdx;
                    codeIdx = rowCodeIdx;
                    nameIdx = rowNameIdx !== -1 ? rowNameIdx : (rowKeyIdx !== rowCodeIdx ? rowKeyIdx : -1);

                    toast({
                        title: "Header Detected",
                        description: `Row ${rowNumber}: Key="${row.getCell(searchKeyIdx).text}" (Col ${searchKeyIdx}), Code="${row.getCell(codeIdx).text}" (Col ${codeIdx})`,
                        className: "bg-green-100 border-green-500 text-green-900"
                    });
                }
            });

            // 2. Fallback if no headers detection worked
            if (searchKeyIdx === -1) searchKeyIdx = 1; // Default A
            if (codeIdx === -1) codeIdx = 2; // Default B
            if (nameIdx === -1) nameIdx = 3; // Default C

            const rows: any[] = [];
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber <= headerRowNumber) return; // Skip header and above

                const searchKey = row.getCell(searchKeyIdx).text?.trim();
                const code = row.getCell(codeIdx).text?.trim();
                // Optional: If name column exists use it, otherwise fallback to searchKey or empty
                const name = nameIdx !== -1 ? row.getCell(nameIdx).text?.trim() : (searchKey || code);

                if (searchKey && code) {
                    rows.push({
                        search_key: searchKey,
                        product_code: code,
                        product_name: name
                    });
                }
            });

            if (rows.length === 0) {
                toast({ title: "No data found", description: "Could not parse any valid rows.", variant: "destructive" });
                return;
            }

            // Batch Insert
            const { error } = await supabase.from('master_products').upsert(rows, { onConflict: 'search_key' });

            if (error) throw error;

            toast({ title: "Import Successful", description: `Upserted ${rows.length} records.` });
            fetchStats();

        } catch (err: any) {
            console.error(err);
            toast({ title: "Import Failed", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
            e.target.value = ''; // Reset input
        }
    };

    const fetchStats = async () => {
        const { count } = await supabase.from('master_products').select('*', { count: 'exact', head: true });
        setStats({ total: count || 0 });
    };

    const handleClearData = async () => {
        if (!confirm("Are you sure you want to delete ALL master data?")) return;
        setLoading(true);
        const { error } = await supabase.from('master_products').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        setLoading(false);
        if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
        else {
            toast({ title: "Cleared", description: "Master data cleared." });
            fetchStats();
        }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Master Data Management</h1>
                    <p className="text-gray-500">Mapping database for QR Product Codes</p>
                </div>
                <div className="text-right">
                    <div className="text-sm font-medium">Total Records</div>
                    <div className="text-2xl font-bold">{stats.total}</div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Database className="w-5 h-5" />
                        Actions
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Import Excel ("Danh sách hàng hóa")</label>
                            <div className="flex gap-2">
                                <Button variant="outline" className="relative w-full border-dashed" disabled={loading}>
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                                    Upload Excel
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={handleFileUpload}
                                    />
                                </Button>
                            </div>
                            <p className="text-xs text-gray-500">
                                Required Columns: "Tên/QR Name" (Search Key), "Mã Hàng" (Product Code)
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-red-600">Danger Zone</label>
                            <Button variant="destructive" className="w-full" onClick={handleClearData} disabled={loading}>
                                <Trash2 className="w-4 h-4 mr-2" />
                                Clear All Data
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Simple Search/List Preview could go here */}
        </div>
    );
}
