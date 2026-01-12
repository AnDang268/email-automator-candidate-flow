import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Upload, Trash2, Database, Search, RefreshCw } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import ExcelJS from 'exceljs';

export default function MasterDataPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [stats, setStats] = useState({ total: 0 });
    const [data, setData] = useState<any[]>([]);

    useEffect(() => {
        fetchStats();
        fetchData();
    }, []);

    const fetchData = async () => {
        let query = supabase.from('master_products').select('*').limit(50).order('created_at', { ascending: false });
        if (searchTerm) {
            query = query.or(`search_key.ilike.%${searchTerm}%,product_name.ilike.%${searchTerm}%,product_code.ilike.%${searchTerm}%`);
        }

        const { data: res, error } = await query;
        if (error) console.error(error);
        else setData(res || []);
    };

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

            // 2. Parsed Data
            if (headerRowNumber === 0) {
                // Fallback? Maybe NO fallback is safer to avoid garbage.
                toast({ title: "Import Warning", description: "No clear header found. Please check column names.", variant: "destructive" });
                return;
            }

            const rows: any[] = [];

            // Limit check to avoid browser freezing on huge files? ExcelJS is sync here.
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber <= headerRowNumber) return; // Skip header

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
            fetchData();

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
            fetchData();
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this item?")) return;
        const { error } = await supabase.from('master_products').delete().eq('id', id);
        if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
        else {
            toast({ title: "Deleted", description: "Item deleted." });
            fetchData();
            fetchStats();
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Quản lý Master Data</h1>
                    <p className="text-gray-500">Dữ liệu tham chiếu cho QR Code</p>
                </div>
                <div className="text-right">
                    <div className="text-sm font-medium">Tổng số dòng</div>
                    <div className="text-2xl font-bold">{stats.total}</div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Database className="w-5 h-5" />
                        Công cụ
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
                                Xóa tất cả dữ liệu
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Data Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                        <span>Danh sách mã (Top 50 mới nhất)</span>
                        <div className="flex gap-2">
                            <div className="relative w-[300px]">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                                <Input
                                    placeholder="Tìm kiếm..."
                                    className="pl-8"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && fetchData()}
                                />
                            </div>
                            <Button variant="ghost" onClick={fetchData}><RefreshCw className="w-4 h-4" /></Button>
                        </div>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Search Key (QR)</TableHead>
                                <TableHead>Mã Hàng (Code)</TableHead>
                                <TableHead>Tên Sản Phẩm</TableHead>
                                <TableHead className="w-[50px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                        Không có dữ liệu. Hãy Import Excel.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                data.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-mono font-medium text-blue-600">{item.search_key}</TableCell>
                                        <TableCell className="font-bold">{item.product_code}</TableCell>
                                        <TableCell>{item.product_name}</TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 opacity-50 hover:opacity-100" onClick={() => handleDelete(item.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
