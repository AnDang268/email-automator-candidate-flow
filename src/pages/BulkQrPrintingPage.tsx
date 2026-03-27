import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Icons
import {
    Plus, History,
    Key,
    Upload, Settings, Loader2
} from "lucide-react";

// Libs
import jsPDF from 'jspdf';
import ExcelJS from 'exceljs';
import QRCode from "qrcode";

// Components & Types
import { ProductImportDialog } from "@/components/printing/ProductImportDialog";
import { ProductFormDialog } from "@/components/printing/ProductFormDialog";
import { PrintLayoutXPrinter } from "@/components/printing/PrintLayoutXPrinter";
import { PrintingFilters, PrintingTable } from "./PrintingHelpers";
import { Product, QRConfig } from "@/types/printing";
import { FilterValue } from "@/components/ui/column-filter";
import { PageHeader } from "@/components/ui/responsive-layout";

export default function BulkQrPrintingPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user } = useAuth();
    const userRef = useRef(user);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    // Portal Auth State
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Portal Settings
    const [showPasswordChange, setShowPasswordChange] = useState(false);
    const [newPortalCode, setNewPortalCode] = useState("");

    // Sorting State
    const [sortColumn, setSortColumn] = useState<string>('import_idx');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // Selection State (Persistent - Map<ID, Product>)
    const [selectedItems, setSelectedItems] = useState<Map<string, Product>>(new Map());

    useEffect(() => {
        if (user) {
            setIsAuthorized(true);
            setCheckingAuth(false);
            return;
        }
        const sessionAuth = sessionStorage.getItem('print_portal_authorized');
        if (sessionAuth === 'true') {
            setIsAuthorized(true);
        }
        setCheckingAuth(false);
    }, [user]);

    const handlePortalLogout = () => {
        setIsAuthorized(false);
        sessionStorage.removeItem('print_portal_authorized');
        toast({ title: "Logged Out" });
    };

    // Auto-Logout 30 mins
    useEffect(() => {
        if (!isAuthorized || user) return;
        const TIMEOUT_MS = 30 * 60 * 1000;
        let timeout: NodeJS.Timeout;
        const resetTimer = () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                if (!userRef.current) handlePortalLogout();
            }, TIMEOUT_MS);
        };
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
        events.forEach(e => window.addEventListener(e, resetTimer));
        resetTimer();
        return () => {
            clearTimeout(timeout);
            events.forEach(e => window.removeEventListener(e, resetTimer));
        };
    }, [isAuthorized, user]);

    const handleChangePortalCode = async () => {
        if (!newPortalCode) return;
        try {
            const { error } = await supabase.from('system_settings').update({ value: newPortalCode }).eq('key', 'print_portal_password');
            if (error) throw error;
            toast({ title: "Success", description: "Portal Code Updated" });
            setShowPasswordChange(false);
            setNewPortalCode("");
        } catch (err: any) {
            toast({ title: "Error", description: err.message, variant: "destructive" });
        }
    };

    const [activeTab, setActiveTab] = useState("pending");
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedGroup, setSelectedGroup] = useState<string>("all");
    const [productGroups, setProductGroups] = useState<string[]>([]);
    const [selectedLot, setSelectedLot] = useState<string>("all");
    const [lotNos, setLotNos] = useState<string[]>([]);
    const [selectedNote, setSelectedNote] = useState<string>("all");
    const [notes, setNotes] = useState<string[]>([]);
    const [zeroQtyFilter, setZeroQtyFilter] = useState<string>("all");
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");
    const [warehouses, setWarehouses] = useState<string[]>([]);
    const [fromDate, setFromDate] = useState<string>("");
    const [toDate, setToDate] = useState<string>("");
    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [columnFilters, setColumnFilters] = useState<Record<string, FilterValue | null>>({});
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [pageSize, setPageSize] = useState(100);

    const [showQrSettings, setShowQrSettings] = useState(false);
    const [qrConfig, setQrConfig] = useState<QRConfig>(() => {
        const saved = localStorage.getItem('qr_config_v3');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { console.error(e); }
        }
        return {
            contentFields: ['sku', 'lot_no'],
            displayFields: ['product_name'],
            separator: '|',
            marginTop: 0,
            marginBottom: 0,
            labelHeight: 50,
            labelWidth: 50,
            paperWidth: '105mm'
        };
    });

    useEffect(() => { localStorage.setItem('qr_config_v3', JSON.stringify(qrConfig)); }, [qrConfig]);

    const [showProductForm, setShowProductForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null);

    const handleEditProduct = (product: any) => {
        setEditingProduct(product);
        setShowProductForm(true);
    };

    const handlePageSizeChange = (newPageSize: number) => {
        setPageSize(newPageSize);
        setPage(1);
    };

    const loadFilters = async () => {
        const { data: whRes } = await supabase.from('inventory_warehouses').select('name').eq('is_active', true).order('name');
        const dbWarehouses = whRes?.map(w => w.name) || [];
        const { data: rpcRes } = await supabase.rpc('get_printing_table_filters');
        if (rpcRes) {
            setProductGroups((rpcRes as any).product_groups?.map(String) || []);
            setLotNos((rpcRes as any).lots?.map(String) || []);
            setWarehouses(Array.from(new Set([...dbWarehouses, ...((rpcRes as any).warehouses?.map(String) || [])])).sort());
            setNotes((rpcRes as any).notes?.map(String) || []);
        }
    };

    const abortControllerRef = useRef<AbortController | null>(null);

    const loadProducts = async () => {
        if (abortControllerRef.current) abortControllerRef.current.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;
        setLoading(true);
        try {
            let query = supabase.from('printing_products').select('*', { count: 'exact' });
            if (sortColumn) query = query.order(sortColumn, { ascending: sortDirection === 'asc' });
            if (activeTab === 'pending') query = query.or('status.eq.pending,status.is.null');
            else query = query.eq('status', 'printed');
            if (zeroQtyFilter === 'print_0') query = query.eq('print_qty', 0);
            else if (zeroQtyFilter === 'stock_0') query = query.or('stock_qty.eq.0,stock_qty.is.null');
            if (searchTerm.trim()) {
                const term = searchTerm.trim();
                query = query.or(`product_name.ilike.%${term}%,sku.ilike.%${term}%`);
            }
            if (selectedGroup !== 'all') query = query.eq('product_group', selectedGroup);
            if (selectedLot !== 'all') query = query.eq('lot_no', selectedLot);
            if (selectedWarehouse !== 'all') query = query.eq('warehouse', selectedWarehouse);
            if (selectedNote !== 'all') query = query.eq('note', selectedNote);
            if (fromDate) query = query.gte(activeTab === 'printed' ? 'printed_at' : 'created_at', fromDate);
            if (toDate) query = query.lte(activeTab === 'printed' ? 'printed_at' : 'created_at', toDate + 'T23:59:59');
            
            Object.entries(columnFilters).forEach(([key, filter]) => {
                if (!filter || (!filter.value && filter.operator !== 'is_empty')) return;
                query = (query as any)[filter.operator](key, filter.value);
            });

            query = query.range((page - 1) * pageSize, page * pageSize - 1);
            const { data, error, count } = await query.abortSignal(controller.signal);
            if (error) throw error;
            setProducts(data || []);
            setTotalCount(count || 0);
        } catch (e: any) { if (e.name !== 'AbortError') console.error(e); }
        finally { if (abortControllerRef.current === controller) setLoading(false); }
    };

    useEffect(() => { loadFilters(); }, []);

    useEffect(() => {
        if (isAuthorized) loadProducts();
    }, [isAuthorized, searchTerm, selectedGroup, selectedLot, selectedWarehouse, selectedNote, activeTab, fromDate, toDate, zeroQtyFilter, page, pageSize, columnFilters, sortColumn, sortDirection]);

    const handleDeleteAll = async () => {
        if (!confirm("Delete all filtered items?")) return;
        let query = supabase.from('printing_products').delete();
        if (activeTab === 'pending') query = query.or('status.eq.pending,status.is.null');
        else query = query.eq('status', 'printed');
        const { error } = await query;
        if (!error) { toast({ title: "Deleted All" }); loadProducts(); setSelectedItems(new Map()); }
    };

    const handleClearFilters = () => {
        setSearchTerm(''); setSelectedGroup('all'); setSelectedLot('all'); setSelectedWarehouse('all'); setSelectedNote('all'); setFromDate(''); setToDate(''); setZeroQtyFilter('all'); setPage(1);
    };

    const handleDeleteSelected = async () => {
        if (selectedItems.size === 0) return;
        const { error } = await supabase.from('printing_products').delete().in('id', Array.from(selectedItems.keys()));
        if (!error) { loadProducts(); setSelectedItems(new Map()); }
    };

    const handleDeleteOne = async (id: string) => {
        const { error } = await supabase.from('printing_products').delete().eq('id', id);
        if (!error) {
            loadProducts();
            if (selectedItems.has(id)) {
                const next = new Map(selectedItems);
                next.delete(id);
                setSelectedItems(next);
            }
        }
    };

    const getItemsToProcess = () => {
        const items = selectedItems.size > 0 ? Array.from(selectedItems.values()) : products.filter(p => (p.print_qty || 0) > 0);
        return items.map(p => ({ ...p, print_qty: p.print_qty || 1 }));
    };

    const handlePrint = async () => {
        const toPrint = getItemsToProcess();
        if (toPrint.length === 0) return toast({ title: "Nothing selected", variant: "destructive" });
        setSelectedProducts(toPrint);
        setTimeout(() => {
            window.print();
            setTimeout(async () => {
                if (confirm("Confirm success?")) {
                    const now = new Date().toISOString();
                    await supabase.from('printing_products').update({ status: 'printed', printed_at: now }).in('id', toPrint.map(p => p.id));
                    await supabase.from('printing_logs').insert(toPrint.map(p => ({ product_id: p.id, sku: p.sku, product_name: p.product_name, print_qty: p.print_qty, printed_at: now })));
                    loadProducts(); setSelectedProducts([]); setSelectedItems(new Map());
                } else setSelectedProducts([]);
            }, 500);
        }, 500);
    };

    const handleDownloadPdf = async () => {
        const items = getItemsToProcess().flatMap(p => Array(p.print_qty).fill(p));
        if (items.length === 0) return;
        const doc = new jsPDF({ format: [105, qrConfig.labelHeight], unit: 'mm' });
        for (let i = 0; i < items.length; i++) {
            if (i > 0) doc.addPage();
            const qrData = (qrConfig.contentFields || ['sku']).map(f => items[i][f] ? String(items[i][f]) : '').join(qrConfig.separator);
            const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 200 });
            doc.addImage(qrUrl, 'PNG', 32, 2, 40, 40);
            doc.setFontSize(8);
            doc.text(String(items[i].product_name), 52.5, 45, { align: 'center' });
        }
        doc.save("qr_codes.pdf");
    };

    const handleExportExcel = async () => {
        const items = getItemsToProcess();
        if (items.length === 0) return;
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Export');
        ws.columns = [{ header: 'SKU', key: 'sku' }, { header: 'Name', key: 'product_name' }, { header: 'Lot', key: 'lot_no' }];
        items.forEach(p => ws.addRow(p));
        const buf = await wb.xlsx.writeBuffer();
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf])); a.download = "export.xlsx"; a.click();
    };

    const updateQty = useCallback((id: string, qty: number) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));
        setSelectedItems(prev => {
            if (!prev.has(id)) return prev;
            const next = new Map(prev);
            const item = next.get(id);
            if (item) next.set(id, { ...item, print_qty: qty });
            return next;
        });
    }, []);

    if (checkingAuth) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="page-container min-h-screen bg-background flex flex-col relative">
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(1); }} className="w-full flex-1 flex flex-col">
                <div className="sticky top-0 z-[50] w-full shadow-sm">
                    <div className="shrink-0">
                        <PageHeader
                            title="In Mã QR Hàng Loạt"
                            description="Quản lý tem nhãn hiệu quả"
                            showBack={true}
                            onBackClick={() => navigate('/')}
                            actions={
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setShowQrSettings(true)} className="bg-white/10 text-white"><Settings className="w-4 h-4 mr-1" /> Settings</Button>
                                    <Button variant="outline" size="sm" onClick={() => setShowPasswordChange(true)} className="bg-white/10 text-white"><Key className="w-4 h-4 mr-1" /> Auth</Button>
                                    <Button size="sm" onClick={() => setShowImport(true)} className="bg-white text-red-600 font-bold"><Upload className="w-4 h-4 mr-1" /> Import</Button>
                                    <Button size="sm" onClick={() => { setEditingProduct(null); setShowProductForm(true); }} className="bg-red-800"><Plus className="w-4 h-4 mr-1" /> Add</Button>
                                </div>
                            }
                        />
                    </div>
                    
                    <div className="px-6 border-b bg-white shrink-0">
                        <TabsList className="h-14 bg-transparent border-none gap-8 p-0">
                            <TabsTrigger value="pending" className="h-14 rounded-none border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:text-red-600 px-2 font-semibold transition-all">Đang chờ</TabsTrigger>
                            <TabsTrigger value="printed" className="h-14 rounded-none border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:text-red-600 px-2 font-semibold transition-all">Đã in</TabsTrigger>
                        </TabsList>
                    </div>
                </div>

                <div className="page-body flex-1 p-6 pt-4">
                    <TabsContent value="pending" className="mt-0">
                        <PrintingFilters
                            productGroups={productGroups} selectedGroup={selectedGroup} setSelectedGroup={setSelectedGroup}
                            lotNos={lotNos} selectedLot={selectedLot} setSelectedLot={setSelectedLot}
                            warehouses={warehouses} selectedWarehouse={selectedWarehouse} setSelectedWarehouse={setSelectedWarehouse}
                            searchTerm={searchTerm} setSearchTerm={setSearchTerm} handleApplyFilter={() => { setPage(1); loadProducts(); }}
                            notes={notes} selectedNote={selectedNote} setSelectedNote={setSelectedNote}
                            stockFilter={zeroQtyFilter} setStockFilter={setZeroQtyFilter} onClear={handleClearFilters}
                        />
                        <PrintingTable
                            products={products} loading={loading} totalCount={totalCount} page={page} setPage={setPage}
                            pageSize={pageSize} setPageSize={handlePageSizeChange} selectedItems={selectedItems} setSelectedItems={setSelectedItems}
                            updateQty={updateQty} handlePrint={handlePrint} handleDownloadPdf={handleDownloadPdf}
                            handleExportExcel={handleExportExcel} handlePreviewExcel={() => {}} handleDeleteAll={handleDeleteAll}
                            handleDeleteSelected={handleDeleteSelected} handleDeleteOne={handleDeleteOne} activeTab={activeTab}
                            handleEditProduct={handleEditProduct} canDelete={true} columnFilters={columnFilters} setColumnFilters={setColumnFilters}
                            sortColumn={sortColumn as any} sortDirection={sortDirection} onSort={(c) => { if (sortColumn === c) setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc'); else { setSortColumn(c); setSortDirection('asc'); } }}
                        />
                    </TabsContent>
                    <TabsContent value="printed" className="mt-0">
                        <div className="flex justify-end mb-2"><Badge variant="outline"><History className="w-3 h-3 mr-1" /> Lịch sử</Badge></div>
                        <PrintingFilters
                            productGroups={productGroups} selectedGroup={selectedGroup} setSelectedGroup={setSelectedGroup}
                            lotNos={lotNos} selectedLot={selectedLot} setSelectedLot={setSelectedLot}
                            warehouses={warehouses} selectedWarehouse={selectedWarehouse} setSelectedWarehouse={setSelectedWarehouse}
                            searchTerm={searchTerm} setSearchTerm={setSearchTerm} handleApplyFilter={() => { setPage(1); loadProducts(); }}
                            notes={notes} selectedNote={selectedNote} setSelectedNote={setSelectedNote} onClear={handleClearFilters}
                        />
                         <PrintingTable
                            products={products} loading={loading} totalCount={totalCount} page={page} setPage={setPage}
                            pageSize={pageSize} setPageSize={handlePageSizeChange} selectedItems={selectedItems} setSelectedItems={setSelectedItems}
                            updateQty={updateQty} handlePrint={handlePrint} handleDownloadPdf={handleDownloadPdf}
                            handleExportExcel={handleExportExcel} handlePreviewExcel={() => {}} handleDeleteAll={handleDeleteAll}
                            handleDeleteSelected={handleDeleteSelected} handleDeleteOne={handleDeleteOne} activeTab={activeTab}
                            handleEditProduct={handleEditProduct} canDelete={true} columnFilters={columnFilters} setColumnFilters={setColumnFilters}
                            sortColumn={sortColumn as any} sortDirection={sortDirection} onSort={(c) => { if (sortColumn === c) setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc'); else { setSortColumn(c); setSortDirection('asc'); } }}
                        />
                    </TabsContent>
                </div>
            </Tabs>

            <Dialog open={showQrSettings} onOpenChange={setShowQrSettings}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Settings</DialogTitle></DialogHeader>
                    <div className="grid grid-cols-2 gap-4 py-4">
                        <div className="space-y-1"><Label>Separator</Label><Input value={qrConfig.separator} onChange={e => setQrConfig({...qrConfig, separator: e.target.value})}/></div>
                        <div className="space-y-1"><Label>Height (mm)</Label><Input type="number" value={qrConfig.labelHeight} onChange={e => setQrConfig({...qrConfig, labelHeight: Number(e.target.value)})}/></div>
                    </div>
                    <DialogFooter><Button onClick={() => setShowQrSettings(false)}>Close</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Portal Code</DialogTitle></DialogHeader>
                    <div className="py-2"><Input value={newPortalCode} onChange={e => setNewPortalCode(e.target.value)} placeholder="Code..."/></div>
                    <DialogFooter><Button onClick={handleChangePortalCode}>Update</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            <ProductImportDialog open={showImport} onOpenChange={setShowImport} onSuccess={loadProducts} />
            <ProductFormDialog open={showProductForm} onOpenChange={setShowProductForm} productToEdit={editingProduct} onSuccess={loadProducts} />
            {selectedProducts.length > 0 && <PrintLayoutXPrinter products={selectedProducts} qrConfig={qrConfig} />}
        </div>
    );
}
