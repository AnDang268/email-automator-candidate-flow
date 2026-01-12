import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Upload, Trash2, Database, Search } from "lucide-react";
import ExcelJS from 'exceljs';

export default function MasterDataPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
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

            const rows: any[] = [];

            // Assuming Row 1 is header.
            // Heuristic: Find columns for "Tên" (Search Key), "Mã" (Code), "Tên Hàng" (Name)
            let searchKeyIdx = -1;
            let codeIdx = -1;
            let nameIdx = -1;

            const headerRow = worksheet.getRow(1);
            headerRow.eachCell((cell, colNumber) => {
                const val = cell.value?.toString().toLowerCase() || '';
                if (val.includes('mã') && (val.includes('hàng') || val.includes('sp'))) codeIdx = colNumber;
                else if (val.includes('tên') && val.includes('viết tắt')) searchKeyIdx = colNumber; // "Tên viết tắt" implies the Search Key from QR
                else if (val.includes('tên') && val.includes('hàng')) nameIdx = colNumber;

                // Fallback / Alternate naming matching
                if (searchKeyIdx === -1 && val.includes('mã qr')) searchKeyIdx = colNumber;
            });

            // If we can't auto-detect, assume explicit columns A=SearchKey (QR Name), B=Code, C=Name as a fallback for the specific "Danh sách hàng hóa" file
            if (searchKeyIdx === -1) searchKeyIdx = 1; // Col A
            if (codeIdx === -1) codeIdx = 2; // Col B
            if (nameIdx === -1) nameIdx = 3; // Col C

            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return; // Skip header

                const searchKey = row.getCell(searchKeyIdx).text?.trim();
                const code = row.getCell(codeIdx).text?.trim();
                const name = row.getCell(nameIdx).text?.trim();

                if (searchKey && code) {
                    rows.push({
                        search_key: searchKey,
                        product_code: code,
                        product_name: name || searchKey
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
