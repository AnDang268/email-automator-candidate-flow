
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProductImportDialog } from "@/components/printing/ProductImportDialog";
import { PrintLayoutXPrinter } from "@/components/printing/PrintLayoutXPrinter";
import { supabase } from "@/integrations/supabase/client";
import { Printer, Upload, Trash2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { FileDown } from "lucide-react";
import { usePermissions } from "@/hooks/usePermissions";
import { Navigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

export default function BulkQrPrintingPage() {
    const { toast } = useToast();
    const { can } = usePermissions();

    // Permission Check
    if (!can.viewUserResources()) {
        return <Navigate to="/" replace />;
    }

    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false); // Used in loadProducts
    // const [isPrinting, setIsPrinting] = useState(false); // Unused for now
    const [showImport, setShowImport] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [selectedRows, setSelectedRows] = useState<string[]>([]); // Array of IDs
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const PAGE_SIZE = 50;

    // Load products
    const loadProducts = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('printing_products')
                .select('*', { count: 'exact' })
                .order('created_at', { ascending: false })
                .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

            if (searchTerm) {
                query = query.or(`product_name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`);
            }

            const { data, error, count } = await query;
            if (error) throw error;
            setProducts(data || []);
            setTotalCount(count || 0);
        } catch (e: any) {
            console.error(e);
            toast({ title: "Error loading products", description: e.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProducts();
    }, [page, searchTerm]);

    const handleDeleteAll = async () => {
        if (!confirm("Are you sure you want to delete ALL products?")) return;
        const { error } = await supabase.from('printing_products').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        if (error) toast({ title: "Delete failed", variant: "destructive" });
        else {
            toast({ title: "All products deleted" });
            loadProducts();
            setSelectedRows([]);
        }
    };

    const handleDeleteSelected = async () => {
        if (selectedRows.length === 0) return;
        if (!confirm(`Delete ${selectedRows.length} selected items?`)) return;

        const { error } = await supabase.from('printing_products').delete().in('id', selectedRows);
        if (error) {
            toast({ title: "Delete failed", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Deleted successfully" });
            loadProducts();
            setSelectedRows([]);
        }
    };

    // Print functionality
    const handlePrint = () => {
        const toPrint = products.filter(p => (p.print_qty || 0) > 0);
        if (toPrint.length === 0) {
            toast({ title: "Enter quantity for at least one product", variant: "destructive" });
            return;
        }
        setSelectedProducts(toPrint);
        setTimeout(() => {
            window.print();
        }, 500);
    };

    // PDF Export Logic
    const handleDownloadPdf = async () => {
        const toPrint = products.filter(p => (p.print_qty || 0) > 0);
        if (toPrint.length === 0) {
            toast({ title: "Enter quantity for at least one product", variant: "destructive" });
            return;
        }

        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [50, 105] // Height 50mm, Width 105mm (to hold 2x 50mm width)
        });

        // Loop through items
        let flatItems = toPrint.flatMap(p => Array(p.print_qty || 1).fill(p));

        // Chunk into pairs (2 per row)
        for (let i = 0; i < flatItems.length; i += 2) {
            if (i > 0) doc.addPage([105, 50], 'landscape'); // Add new page for next row

            const item1 = flatItems[i];
            const item2 = flatItems[i + 1];

            // Render Item 1 (Left)
            await renderLabelOnPdf(doc, item1, 1.5, 0); // small margin left

            // Render Item 2 (Right)
            if (item2) {
                await renderLabelOnPdf(doc, item2, 53.5, 0); // 50mm + gap
            }
        }

        doc.save("qr_labels_bulk.pdf");
        toast({ title: "PDF Downloaded" });
    };

    const renderLabelOnPdf = async (doc: jsPDF, item: any, x: number, y: number) => {
        // Draw frame (optional, for debug or visual boundary)
        // doc.rect(x, y, 50, 50); 

        // Generate QR
        const qrData = `${item.sku || ''}|${item.lot_no || ''}`;
        const qrDataUrl = await QRCode.toDataURL(qrData, { margin: 0, width: 150 });

        // QR Image (Size 35x35mm, Centered horizontally in 50mm)
        // 50mm width centered -> x + (50-35)/2 = x + 7.5
        doc.addImage(qrDataUrl, 'PNG', x + 7.5, y + 2, 35, 35);

        // Text (Product Name)
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");

        // Split text to fit 48mm width
        const splitText = doc.splitTextToSize(item.product_name || '', 48);
        doc.text(splitText, x + 25, y + 42, { align: 'center', maxWidth: 48 });
    };

    // Update local print_qty
    const updateQty = (id: string, qty: number) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));
    };

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Bulk QR Printing (XPrinter)</h1>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowImport(true)}>
                        <Upload className="w-4 h-4 mr-2" /> Import Excel/CSV
                    </Button>
                    <Button variant="destructive" onClick={handleDeleteAll}>
                        <Trash2 className="w-4 h-4 mr-2" /> Clear All
                    </Button>
                </div>
            </div>

            <Card className="mb-6">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Product List ({totalCount}) {loading && <span className="text-sm font-normal animate-pulse text-muted-foreground">Loading...</span>}</CardTitle>
                        <div className="flex flex-col md:flex-row gap-4 mb-6">
                            <div className="flex-1 relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                                <Input
                                    placeholder="Search by Name, SKU, Lot..."
                                    className="pl-8"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button onClick={handlePrint} size="lg" className="bg-blue-600 hover:bg-blue-700">
                                    <Printer className="w-5 h-5 mr-2" /> Print
                                </Button>
                                <Button onClick={handleDownloadPdf} size="lg" variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                                    <FileDown className="w-5 h-5 mr-2" /> PDF
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={handleDeleteSelected}
                                    disabled={selectedRows.length === 0}
                                >
                                    <Trash2 className="w-4 h-4 mr-2" /> Delete Selected ({selectedRows.length})
                                </Button>
                                <Button variant="outline" className="text-red-500 hover:text-red-700" onClick={handleDeleteAll}>
                                    Clear All
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[50px]">
                                        <input
                                            type="checkbox"
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedRows(products.map(p => p.id));
                                                } else {
                                                    setSelectedRows([]);
                                                }
                                            }}
                                            checked={products.length > 0 && selectedRows.length === products.length}
                                        />
                                    </TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead>Product Name</TableHead>
                                    <TableHead>Group</TableHead>
                                    <TableHead>Lot No</TableHead>
                                    <TableHead>Print Qty</TableHead>
                                    <TableHead>Info</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
                                    </TableRow>
                                ) : products.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">No products found. Import data to start.</TableCell>
                                    </TableRow>
                                ) : (
                                    products.map((product) => (
                                        <TableRow key={product.id}>
                                            <TableCell>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedRows.includes(product.id)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setSelectedRows(prev => [...prev, product.id]);
                                                        } else {
                                                            setSelectedRows(prev => prev.filter(id => id !== product.id));
                                                        }
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">{product.sku}</TableCell>
                                            <TableCell>
                                                <div className="font-medium">{product.product_name}</div>
                                            </TableCell>
                                            <TableCell>
                                                {product.product_group && (
                                                    <Badge variant="outline" className="bg-slate-50">
                                                        {product.product_group}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell>{product.lot_no}</TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    className="w-20"
                                                    value={product.print_qty || 0}
                                                    onChange={(e) => updateQty(product.id, parseInt(e.target.value) || 0)}
                                                />
                                            </TableCell>
                                            <TableCell className="text-xs text-gray-500">
                                                <div>Exp: {product.expiry_date}</div>
                                                <div>Imp: {new Date(product.created_at).toLocaleDateString()}</div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="mt-4">
                        <PaginationControls
                            currentPage={page}
                            totalPages={Math.ceil(totalCount / PAGE_SIZE)}
                            pageSize={PAGE_SIZE}
                            totalCount={totalCount}
                            onPageChange={setPage}
                            onPageSizeChange={() => { }} // Fixed page size for now
                        />
                    </div>
                </CardContent>
            </Card>

            <ProductImportDialog
                open={showImport}
                onOpenChange={setShowImport}
                onSuccess={() => {
                    setPage(1);
                    loadProducts();
                }}
            />

            {/* Hidden Print Layout */}
            {selectedProducts.length > 0 && <PrintLayoutXPrinter products={selectedProducts} />}
        </div>
    );
}
