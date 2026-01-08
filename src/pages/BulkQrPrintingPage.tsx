
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductImportDialog } from "@/components/printing/ProductImportDialog";
import { PrintLayoutXPrinter } from "@/components/printing/PrintLayoutXPrinter";
import { supabase } from "@/integrations/supabase/client";
import { Printer, Upload, Trash2, Search, Settings, FileDown, RefreshCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { usePermissions } from "@/hooks/usePermissions";
import { Navigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

interface QRConfig {
    contentFields: string[];
    displayFields: string[];
    separator: string;
    marginTop: number;
    marginBottom: number;
    labelHeight: number;
    paperWidth: string;
}

export default function BulkQrPrintingPage() {
    const { toast } = useToast();
    const { can } = usePermissions();

    // Permission Check
    if (!can.viewUserResources()) {
        return <Navigate to="/" replace />;
    }

    const [activeTab, setActiveTab] = useState("pending"); // pending | printed
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedGroup, setSelectedGroup] = useState<string>("ALL");
    const [productGroups, setProductGroups] = useState<string[]>([]);

    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [selectedRows, setSelectedRows] = useState<string[]>([]); // Array of IDs
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const PAGE_SIZE = 50;

    // QR Settings
    const [showQrSettings, setShowQrSettings] = useState(false);
    const [qrConfig, setQrConfig] = useState<QRConfig>({
        contentFields: ['sku', 'lot_no'],
        displayFields: ['product_name'],
        separator: '|',
        marginTop: 0,
        marginBottom: 0,
        labelHeight: 50,
        paperWidth: '105mm'
    });

    // Load unique groups
    const loadGroups = async () => {
        const { data } = await supabase.from('printing_products').select('product_group');
        if (data) {
            const groups = Array.from(new Set(data.map(p => p.product_group).filter(Boolean)));
            setProductGroups(groups as string[]);
        }
    };

    // Load products
    const loadProducts = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('printing_products')
                .select('*', { count: 'exact' })
                .order('created_at', { ascending: false });

            // Status Filter
            if (activeTab === 'pending') {
                // If column doesn't exist, this might fail or return all. 
                // We assume migration ran or we handle it gracefully.
                // Should we query where status is null OR 'pending'?
                query = query.or('status.eq.pending,status.is.null');
            } else {
                query = query.eq('status', 'printed');
            }

            // Search
            if (searchTerm) {
                query = query.or(`product_name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`);
            }

            // Group Filter
            if (selectedGroup && selectedGroup !== 'ALL') {
                query = query.eq('product_group', selectedGroup);
            }

            // Pagination
            query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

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
        loadGroups();
    }, []);

    useEffect(() => {
        loadProducts();
    }, [page, searchTerm, selectedGroup, activeTab]);

    const handleDeleteAll = async () => {
        if (!confirm("Are you sure you want to delete ALL products in this view?")) return;
        // Delete based on current filter context is dangerous, let's keep it simple: Delete Selected or Clear All (really all?)
        // The original logic was Delete All (everything). 
        // User might expect "Clear All" to clear only displayed. 
        // Let's stick to "Delete Selected" and maybe "Delete All Pending"

        let query = supabase.from('printing_products').delete();

        // Safety: only delete what matches current tab to be safe?
        if (activeTab === 'pending') {
            query = query.or('status.eq.pending,status.is.null');
        } else {
            query = query.eq('status', 'printed');
        }

        const { error } = await query;

        if (error) toast({ title: "Delete failed", variant: "destructive" });
        else {
            toast({ title: "Products deleted" });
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
    const handlePrint = async () => {
        const toPrint = products.filter(p => (p.print_qty || 0) > 0);
        if (toPrint.length === 0) {
            toast({ title: "Enter quantity for at least one product", variant: "destructive" });
            return;
        }

        setSelectedProducts(toPrint);

        // Wait for render
        setTimeout(async () => {
            window.print();

            // Post-print: Mark as printed
            // We assume print was successful if user didn't cancel. 
            // In web, we can't easily know strictly. We can ask or just do it.
            // User requirement: "in xong dòng nào rồi thì ẩn dòng đó qua tab đã in"

            if (activeTab === 'pending') {
                const printedIds = toPrint.map(p => p.id);
                try {
                    await supabase
                        .from('printing_products')
                        .update({ status: 'printed' })
                        .in('id', printedIds);

                    toast({ title: "Items marked as printed" });
                    // Refresh
                    loadProducts();
                    setSelectedProducts([]);
                } catch (e) {
                    console.error("Failed to update status", e);
                }
            }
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
            format: [qrConfig.labelHeight, 105]
        });

        // Loop through items
        let flatItems = toPrint.flatMap(p => Array(p.print_qty || 1).fill(p));

        // Chunk into pairs (2 per row)
        for (let i = 0; i < flatItems.length; i += 2) {
            if (i > 0) doc.addPage([105, qrConfig.labelHeight], 'landscape'); // Add new page

            const item1 = flatItems[i];
            const item2 = flatItems[i + 1];

            // Render Item 1 (Left)
            await renderLabelOnPdf(doc, item1, 1.5, 0);

            // Render Item 2 (Right)
            if (item2) {
                await renderLabelOnPdf(doc, item2, 53.5, 0);
            }
        }

        doc.save("qr_labels_bulk.pdf");
        toast({ title: "PDF Downloaded" });

        // Mark as printed?
        if (activeTab === 'pending') {
            const printedIds = toPrint.map(p => p.id);
            await supabase.from('printing_products').update({ status: 'printed' }).in('id', printedIds);
            loadProducts();
        }
    };

    const renderLabelOnPdf = async (doc: jsPDF, item: any, x: number, y: number) => {
        // QR Data
        const qrData = qrConfig.contentFields.map(f => item[f] || '').join(qrConfig.separator);
        const qrDataUrl = await QRCode.toDataURL(qrData, { margin: 0, width: 150 });

        // Apply margins
        const contentY = y + qrConfig.marginTop;

        // QR Image
        doc.addImage(qrDataUrl, 'PNG', x + 7.5, contentY + 2, 35, 35);

        // Text
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        const distplayText = (qrConfig.displayFields || ['product_name']).map(f => item[f] || '').filter(Boolean).join(' - ');
        const splitText = doc.splitTextToSize(distplayText || '', 48);
        doc.text(splitText, x + 25, contentY + 42, { align: 'center', maxWidth: 48 });
    };

    const updateQty = (id: string, qty: number) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));
    };

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Bulk QR Printing</h1>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowQrSettings(true)}>
                        <Settings className="w-4 h-4 mr-2" /> QR Settings
                    </Button>
                    <Button variant="outline" onClick={() => setShowImport(true)}>
                        <Upload className="w-4 h-4 mr-2" /> Import Excel
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
                <TabsList className="grid w-[400px] grid-cols-2">
                    <TabsTrigger value="pending">Chưa in (Pending)</TabsTrigger>
                    <TabsTrigger value="printed">Đã in (Printed)</TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="mt-4">
                    {/* Filter Bar */}
                    {renderFilters(productGroups, selectedGroup, setSelectedGroup, searchTerm, setSearchTerm, loadProducts)}
                    {/* Table */}
                    {renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedRows, setSelectedRows, updateQty, handlePrint, handleDownloadPdf, handleDeleteAll, handleDeleteSelected, activeTab)}
                </TabsContent>

                <TabsContent value="printed" className="mt-4">
                    {/* Filter Bar */}
                    {renderFilters(productGroups, selectedGroup, setSelectedGroup, searchTerm, setSearchTerm, loadProducts)}
                    {/* Table */}
                    {renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedRows, setSelectedRows, updateQty, handlePrint, handleDownloadPdf, handleDeleteAll, handleDeleteSelected, activeTab)}
                </TabsContent>
            </Tabs>

            <ProductImportDialog
                open={showImport}
                onOpenChange={setShowImport}
                onSuccess={() => {
                    setPage(1);
                    loadProducts();
                    loadGroups();
                }}
            />

            {/* Hidden Print Layout */}
            {selectedProducts.length > 0 && (
                <PrintLayoutXPrinter
                    products={selectedProducts}
                    qrConfig={qrConfig}
                />
            )}

            {/* QR Settings Dialog */}
            <Dialog open={showQrSettings} onOpenChange={setShowQrSettings}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>QR Code & Layout Settings</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>QR Content Fields</Label>
                            <div className="flex gap-4">
                                {['sku', 'lot_no', 'product_name', 'expiry_date'].map(field => (
                                    <div key={field} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`field-${field}`}
                                            checked={qrConfig.contentFields.includes(field)}
                                            onCheckedChange={(checked) => {
                                                setQrConfig(prev => ({
                                                    ...prev,
                                                    contentFields: checked
                                                        ? [...prev.contentFields, field]
                                                        : prev.contentFields.filter(f => f !== field)
                                                }));
                                            }}
                                        />
                                        <Label htmlFor={`field-${field}`}>{field.toUpperCase()}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Display Content Section */}
                        <div className="space-y-2">
                            <Label>Label Display Fields (Shown below QR)</Label>
                            <div className="flex gap-4">
                                {['sku', 'lot_no', 'product_name', 'expiry_date'].map(field => (
                                    <div key={`disp-${field}`} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`disp-${field}`}
                                            checked={qrConfig.displayFields?.includes(field)}
                                            onCheckedChange={(checked) => {
                                                setQrConfig(prev => ({
                                                    ...prev,
                                                    displayFields: checked
                                                        ? [...(prev.displayFields || []), field]
                                                        : (prev.displayFields || []).filter(f => f !== field)
                                                }));
                                            }}
                                        />
                                        <Label htmlFor={`disp-${field}`}>{field.toUpperCase()}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Separator</Label>
                                <Input
                                    value={qrConfig.separator}
                                    onChange={e => setQrConfig({ ...qrConfig, separator: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Label Height (mm)</Label>
                                <Input
                                    type="number"
                                    value={qrConfig.labelHeight}
                                    onChange={e => setQrConfig({ ...qrConfig, labelHeight: Number(e.target.value) })}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Paper Width (e.g. 105mm, A4)</Label>
                                <Input
                                    value={qrConfig.paperWidth}
                                    onChange={e => setQrConfig({ ...qrConfig, paperWidth: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Margin Top (mm)</Label>
                                <Input
                                    type="number"
                                    value={qrConfig.marginTop}
                                    onChange={e => setQrConfig({ ...qrConfig, marginTop: Number(e.target.value) })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Margin Bottom (mm)</Label>
                                <Input
                                    type="number"
                                    value={qrConfig.marginBottom}
                                    onChange={e => setQrConfig({ ...qrConfig, marginBottom: Number(e.target.value) })}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setShowQrSettings(false)}>Done</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function renderFilters(
    groups: string[],
    selectedGroup: string,
    setSelectedGroup: (v: string) => void,
    searchTerm: string,
    setSearchTerm: (v: string) => void,
    onRefresh: () => void
) {
    return (
        <Card className="mb-4">
            <CardContent className="pt-6 flex flex-wrap gap-4 items-center">
                <div className="w-[200px]">
                    <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select Group" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">All Groups</SelectItem>
                            {groups.map(g => (
                                <SelectItem key={g} value={g}>{g}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex-1 relative max-w-md">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                        placeholder="Search by Name, SKU, Lot..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <Button variant="ghost" size="icon" onClick={onRefresh}>
                    <RefreshCcw className="w-4 h-4" />
                </Button>
            </CardContent>
        </Card>
    );
}

function renderTable(
    products: any[],
    loading: boolean,
    totalCount: number,
    page: number,
    setPage: (p: number) => void,
    PAGE_SIZE: number,
    selectedRows: string[],
    setSelectedRows: React.Dispatch<React.SetStateAction<string[]>>,
    updateQty: (id: string, qty: number) => void,
    handlePrint: () => void,
    handleDownloadPdf: () => void,
    handleDeleteAll: () => void,
    handleDeleteSelected: () => void,
    activeTab: string
) {
    return (
        <Card>
            <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle>{activeTab === 'pending' ? 'Pending Items' : 'Printed History'} ({totalCount})</CardTitle>
                <div className="flex gap-2">
                    <Button onClick={handlePrint} size="sm" className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" /> Print Selected
                    </Button>
                    <Button onClick={handleDownloadPdf} size="sm" variant="outline">
                        <FileDown className="w-4 h-4 mr-2" /> PDF
                    </Button>
                    <Button variant="destructive" size="sm" onClick={handleDeleteSelected} disabled={selectedRows.length === 0}>
                        <Trash2 className="w-4 h-4 mr-2" /> Del Selected
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-500" onClick={handleDeleteAll}>
                        Clear Query
                    </Button>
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
                                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">No products found.</TableCell>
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
                                            {/* <div>Imp: {new Date(product.created_at).toLocaleDateString()}</div> */}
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
                        onPageSizeChange={() => { }}
                    />
                </div>
            </CardContent>
        </Card>
    );
}
