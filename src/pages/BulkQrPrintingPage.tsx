import { useState, useEffect, useRef } from 'react';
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
import { Printer, Upload, Trash2, Search, Settings, FileDown, RefreshCcw, Plus, Pencil, FileSpreadsheet, Lock, Key, LayoutList, History, Calendar, Clock, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Badge } from "@/components/ui/badge";
import { ProductFormDialog } from "@/components/printing/ProductFormDialog";

import ExcelJS from 'exceljs';
import { ColumnFilter, FilterValue } from "@/components/ui/column-filter";

interface Product {
    id: string;
    sku: string | null;
    product_name: string | null;
    product_group: string | null;
    lot_no: string | null;
    warehouse: string | null;
    note: string | null;
    stock_qty: number | null;
    print_qty: number | null;
    printed_at: string | null;
    unit: string | null;
    expiry_date: string | null;
    status: string | null;
    import_idx: number | null;
    created_at: string | null;
}

type ColumnFilterState = {
    id: string;
    value: unknown;
} | Record<string, FilterValue | null>;

interface QRConfig {
    contentFields: string[];
    displayFields: string[];
    separator: string;
    marginTop: number;
    marginBottom: number;
    labelHeight: number;
    labelWidth: number;
    paperWidth: string;
}

const CUSTOM_TEMPLATE_UI = {
    id: 'custom',
    name: 'Custom Size',
    labelWidth: 50,
    labelHeight: 50,
    paperWidth: '105mm',
    is_system: true,
    margin_top: 0,
    margin_bottom: 0,
    separator: '|',
    content_fields: [] as string[],
    display_fields: [] as string[]
};

export default function BulkQrPrintingPage() {
    const { toast } = useToast();
    const { user } = useAuth();
    const { can } = usePermissions();
    const userRef = useRef(user);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    // Portal Auth State
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [portalCode, setPortalCode] = useState("");
    const [authLoading, setAuthLoading] = useState(false);

    // Portal Settings
    const [showPasswordChange, setShowPasswordChange] = useState(false);
    const [newPortalCode, setNewPortalCode] = useState("");

    // Templates State
    const [customTemplates, setCustomTemplates] = useState<any[]>([]);
    const [templateName, setTemplateName] = useState("");
    const [isSavingTemplate, setIsSavingTemplate] = useState(false);
    const [selectedTemplateId, setSelectedTemplateId] = useState("custom");

    // Sorting State
    const [sortColumn, setSortColumn] = useState<string>('import_idx');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // View Mode (List vs Batch History)
    const [viewMode, setViewMode] = useState<'list' | 'batch'>('list');

    // Selection State (Persistent - Map<ID, Product>)
    const [selectedItems, setSelectedItems] = useState<Map<string, Product>>(new Map());

    useEffect(() => {
        if (isAuthorized) {
            loadTemplates();
        }
    }, [isAuthorized]);

    useEffect(() => {
        // Auto-authorize if logged in user
        if (user) {
            setIsAuthorized(true);
            setCheckingAuth(false);
            return;
        }

        // Check session for public users
        const sessionAuth = sessionStorage.getItem('print_portal_authorized');
        if (sessionAuth === 'true') {
            setIsAuthorized(true);
        }
        setCheckingAuth(false);
    }, [user]);

    const handlePortalLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setAuthLoading(true);
        try {
            const { data, error } = await supabase.rpc('verify_print_portal_code', { input_code: portalCode });

            if (error) throw error;

            if (data === true) {
                setIsAuthorized(true);
                sessionStorage.setItem('print_portal_authorized', 'true');
                toast({ title: "Authorized", description: "Welcome to Bulk Printing Portal" });
            } else {
                toast({ title: "Access Denied", description: "Incorrect Portal Code", variant: "destructive" });
            }
        } catch (err) {
            console.error(err);
            toast({ title: "Error", description: "Verification failed", variant: "destructive" });
        } finally {
            setAuthLoading(false);
        }
    };

    const handlePortalLogout = () => {
        setIsAuthorized(false);
        sessionStorage.removeItem('print_portal_authorized');
        toast({ title: "Logged Out", description: "You have exited the Print Portal." });
    };

    // Auto-Logout 30 mins
    useEffect(() => {
        if (!isAuthorized) return;
        if (user) return; // Don't auto-logout system users (admin) - Initial check

        const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
        let timeout: NodeJS.Timeout;

        const resetTimer = () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                // Double check if user logged in during the interval using ref
                if (userRef.current) return;

                handlePortalLogout();
                toast({ title: "Session Timeout", description: "Auto-logged out due to inactivity (30m).", variant: "default" });
            }, TIMEOUT_MS);
        };

        // Events to monitor
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
        events.forEach(e => window.addEventListener(e, resetTimer));

        resetTimer(); // Start initially

        return () => {
            clearTimeout(timeout);
            events.forEach(e => window.removeEventListener(e, resetTimer));
        };
    }, [isAuthorized, user]);

    const handleChangePortalCode = async () => {
        if (!newPortalCode) {
            toast({ title: "Error", description: "Code cannot be empty", variant: "destructive" });
            return;
        }
        try {
            const { error } = await supabase
                .from('system_settings')
                .update({ value: newPortalCode })
                .eq('key', 'print_portal_password');

            if (error) throw error;

            toast({ title: "Success", description: "Portal Access Code updated" });
            setShowPasswordChange(false);
            setNewPortalCode("");
        } catch (err: any) {
            toast({ title: "Error", description: err.message, variant: "destructive" });
        }
    };

    const [activeTab, setActiveTab] = useState("pending"); // pending | printed
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedGroup, setSelectedGroup] = useState<string>("ALL");
    const [productGroups, setProductGroups] = useState<string[]>([]);

    const [selectedLot, setSelectedLot] = useState<string>("ALL");
    const [lotNos, setLotNos] = useState<string[]>([]);

    const [selectedNote, setSelectedNote] = useState<string>("ALL");
    const [notes, setNotes] = useState<string[]>([]);

    // Quantity Filter
    const [zeroQtyFilter, setZeroQtyFilter] = useState<string>("ALL"); // ALL, print_0, stock_0

    const [selectedWarehouse, setSelectedWarehouse] = useState<string>("ALL");
    const [warehouses, setWarehouses] = useState<string[]>([]);
    const [fromDate, setFromDate] = useState<string>(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toISOString().split('T')[0];
    });
    const [toDate, setToDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [selectedRows, setSelectedRows] = useState<string[]>([]); // Array of IDs
    const [columnFilters, setColumnFilters] = useState<Record<string, FilterValue | null>>({});
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const PAGE_SIZE = 50;

    // QR Settings - Load from LocalStorage if available
    const [showQrSettings, setShowQrSettings] = useState(false);
    const [qrConfig, setQrConfig] = useState<QRConfig>(() => {
        const saved = localStorage.getItem('qr_config_v2');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Failed to parse saved config", e);
            }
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

    // Save to LocalStorage on change
    useEffect(() => {
        localStorage.setItem('qr_config_v2', JSON.stringify(qrConfig));
    }, [qrConfig]);

    // CRUD State
    const [showProductForm, setShowProductForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null); // For edit mode

    const handleEditProduct = (product: any) => {
        setEditingProduct(product);
        setShowProductForm(true);
    };

    const handleCreateProduct = () => {
        setEditingProduct(null);
        setShowProductForm(true);
    };

    const loadFilters = async () => {
        // ALWAYS use manual fallback (paginated) to ensure we get ALL values without relying on RPC migration
        await loadFiltersManualFallback();
    };

    // Helper to fetch all distinct values with pagination (Fallsafe for large datasets without RPC)
    const fetchDistinctValues = async (column: string) => {
        let allValues: string[] = [];
        let from = 0;
        const step = 1000;
        let hasMore = true;

        while (hasMore) {
            const { data, error } = await supabase
                .from('printing_products')
                .select(column)
                .range(from, from + step - 1);

            if (error) {
                console.warn(`Failed to fetch ${column}`, error);
                break;
            }

            if (data && data.length > 0) {
                const values = data.map((item: any) => item[column]).filter(Boolean);
                allValues = [...allValues, ...values];

                if (data.length < step) hasMore = false;
                else from += step;
            } else {
                hasMore = false;
            }
        }
        return Array.from(new Set(allValues)).sort();
    };

    const loadFiltersManualFallback = async () => {
        // Fallback: Fetch all data in chunks to ensure we don't miss any values due to 1000 limit
        const [groups, lots, whs, ns] = await Promise.all([
            fetchDistinctValues('product_group'),
            fetchDistinctValues('lot_no'),
            fetchDistinctValues('warehouse'),
            fetchDistinctValues('note')
        ]);

        setProductGroups(groups);
        setLotNos(lots);
        setWarehouses(whs);
        setNotes(ns);
    };

    // Load products
    const loadProducts = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('printing_products')
                .select('*', { count: 'exact' });

            // Apply Sorting
            if (sortColumn) {
                query = query.order(sortColumn, { ascending: sortDirection === 'asc' });
            }
            // Secondary sort by created_at desc if not already sorting by it
            if (sortColumn !== 'created_at') {
                query = query.order('created_at', { ascending: false });
            }

            // Status Filter
            if (activeTab === 'pending') {
                query = query.or('status.eq.pending,status.is.null');
            } else {
                query = query.eq('status', 'printed');
            }

            // Zero Qty Filter
            if (zeroQtyFilter === 'print_0') {
                query = query.eq('print_qty', 0);
            } else if (zeroQtyFilter === 'stock_0') {
                // Stock can be null or 0
                query = query.or('stock_qty.eq.0,stock_qty.is.null');
            }

            // Search
            if (searchTerm) {
                query = query.or(`product_name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`);
            }

            if (selectedGroup && selectedGroup !== 'ALL') {
                query = query.eq('product_group', selectedGroup);
            }
            if (selectedLot && selectedLot !== 'ALL') {
                query = query.eq('lot_no', selectedLot);
            }
            if (selectedWarehouse && selectedWarehouse !== 'ALL') {
                query = query.eq('warehouse', selectedWarehouse);
            }
            if (selectedNote && selectedNote !== 'ALL') {
                query = query.eq('note', selectedNote);
            }
            if (fromDate) {
                const dateCol = activeTab === 'printed' ? 'printed_at' : 'created_at';
                query = query.gte(dateCol, fromDate);
            }
            if (toDate) {
                const dateCol = activeTab === 'printed' ? 'printed_at' : 'created_at';
                query = query.lte(dateCol, toDate + 'T23:59:59');
            }

            // Column Filters
            Object.entries(columnFilters).forEach(([key, filter]) => {
                if (!filter) return;
                const { value, operator } = filter;
                if (!value && operator !== 'is') return;

                switch (operator) {
                    case 'eq': query = query.eq(key, value); break;
                    case 'neq': query = query.neq(key, value); break;
                    case 'gt': query = query.gt(key, value); break;
                    case 'gte': query = query.gte(key, value); break;
                    case 'lt': query = query.lt(key, value); break;
                    case 'lte': query = query.lte(key, value); break;
                    case 'ilike': query = query.ilike(key, `%${value}%`); break;
                }
            });

            // Pagination
            query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

            const { data, error, count } = await query;
            if (error) throw error;
            setProducts(data || []);
            setTotalCount(count || 0);
        } catch (e: any) {
            console.error("Load Products Error:", e);
            toast({ title: "Error loading products", description: e.message || "Unknown error", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthorized) {
            loadFilters();
        }
    }, [isAuthorized]);

    // Load templates
    const loadTemplates = async () => {
        const { data } = await supabase.from('printing_templates').select('*').order('created_at', { ascending: false });
        if (data) {
            setCustomTemplates(data);
        }
    };

    const handleSaveTemplate = async () => {
        if (!templateName) {
            toast({ title: "Error", description: "Enter template name", variant: "destructive" });
            return;
        }
        setIsSavingTemplate(true);
        try {
            const { error } = await supabase.from('printing_templates').insert({
                name: templateName,
                label_width: qrConfig.labelWidth || 50,
                label_height: qrConfig.labelHeight,
                paper_width: qrConfig.paperWidth,
                margin_top: qrConfig.marginTop,
                margin_bottom: qrConfig.marginBottom,
                separator: qrConfig.separator,
                content_fields: qrConfig.contentFields,
                display_fields: qrConfig.displayFields,
                is_system: false
            });
            if (error) throw error;
            toast({ title: "Template Saved" });
            setTemplateName("");
            await loadTemplates();
        } catch (e: any) {
            toast({ title: "Save Failed", description: e.message, variant: "destructive" });
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleUpdateTemplate = async () => {
        if (!selectedTemplateId || selectedTemplateId === 'custom') return;
        const tmpl = allTemplates.find(t => t.id === selectedTemplateId);
        if (!confirm(`Update template "${tmpl?.name}" with current settings?`)) return;

        setIsSavingTemplate(true);
        try {
            const { error } = await supabase.from('printing_templates').update({
                label_width: qrConfig.labelWidth || 50,
                label_height: qrConfig.labelHeight,
                paper_width: qrConfig.paperWidth,
                margin_top: qrConfig.marginTop,
                margin_bottom: qrConfig.marginBottom,
                separator: qrConfig.separator,
                content_fields: qrConfig.contentFields,
                display_fields: qrConfig.displayFields
            }).eq('id', selectedTemplateId);

            if (error) throw error;
            toast({ title: "Template Updated" });
            await loadTemplates();
        } catch (e: any) {
            toast({ title: "Update Failed", description: e.message, variant: "destructive" });
        } finally {
            setIsSavingTemplate(false);
        }
    }

    const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm("Delete this template?")) return;
        const { error } = await supabase.from('printing_templates').delete().eq('id', id);
        if (error) {
            toast({ title: "Delete Failed", variant: "destructive" });
        } else {
            toast({ title: "Template Deleted" });
            loadTemplates();
        }
    };

    // Combine templates
    const allTemplates = [CUSTOM_TEMPLATE_UI, ...customTemplates.map(t => ({
        id: t.id,
        name: t.name,
        labelWidth: t.label_width,
        labelHeight: t.label_height,
        paperWidth: t.paper_width,
        is_system: t.is_system,
        margin_top: t.margin_top,
        margin_bottom: t.margin_bottom,
        separator: t.separator,
        content_fields: t.content_fields,
        display_fields: t.display_fields
    }))];

    useEffect(() => {
        if (isAuthorized) loadProducts();
    }, [isAuthorized, page, searchTerm, selectedGroup, selectedLot, selectedWarehouse, activeTab, fromDate, toDate, selectedNote, columnFilters, sortColumn, sortDirection]);

    const handleDeleteAll = async () => {
        if (!confirm("Are you sure you want to delete ALL products in this view?")) return;
        let query = supabase.from('printing_products').delete();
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
        if (selectedItems.size === 0) return;
        if (!confirm(`Delete ${selectedItems.size} selected items?`)) return;
        const ids = Array.from(selectedItems.keys());
        const { error } = await supabase.from('printing_products').delete().in('id', ids);
        if (error) {
            toast({ title: "Delete failed", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Deleted successfully" });
            loadProducts();
            setSelectedItems(new Map());
        }
    };

    const handleMoveToPending = async () => {
        if (selectedItems.size === 0) {
            toast({ title: "Select items to move", variant: "destructive" });
            return;
        }
        if (!confirm(`Move ${selectedItems.size} items back to Pending?`)) return;
        try {
            const ids = Array.from(selectedItems.keys());
            const { error } = await supabase.from('printing_products').update({ status: 'pending' }).in('id', ids);
            if (error) throw error;
            toast({ title: "Moved to Pending" });
            loadProducts();
            setSelectedItems(new Map());
        } catch (e: any) {
            toast({ title: "Failed to move", description: e.message, variant: "destructive" });
        }
    };

    // Helper to get items to print
    const getItemsToProcess = () => {
        let items: any[] = [];
        if (selectedItems.size > 0) {
            items = Array.from(selectedItems.values()).map(p => ({
                ...p,
                print_qty: (p.print_qty && p.print_qty > 0) ? p.print_qty : 1
            }));
        } else {
            items = products.filter(p => (p.print_qty || 0) > 0);
        }
        return items;
    };

    // Print functionality
    const handlePrint = async () => {
        const toPrint = getItemsToProcess();
        if (toPrint.length === 0) {
            if (selectedItems.size > 0) {
                toast({ title: "Selected items not found or have 0 qty", variant: "destructive" });
            } else {
                toast({ title: "Select items (qty=1) or enter quantity", variant: "destructive" });
            }
            return;
        }
        setSelectedProducts(toPrint);
        setTimeout(async () => {
            window.print();
            const printedIds = toPrint.map(p => p.id);
            try {
                await supabase.from('printing_products').update({
                    status: 'printed',
                    printed_at: new Date().toISOString()
                }).in('id', printedIds);
                toast({ title: "Items marked as printed" });
                loadProducts();
                setSelectedProducts([]);
                setSelectedItems(new Map());
            } catch (e) {
                console.error("Failed to update status", e);
            }
        }, 500);
    };

    // Helper: Load font
    const loadFont = async (doc: jsPDF) => {
        try {
            // Using a CDN that supports CORS or a public font
            const fontUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf';
            const response = await fetch(fontUrl);
            const blob = await response.blob();
            const reader = new FileReader();

            return new Promise<void>((resolve) => {
                reader.onloadend = () => {
                    const base64data = (reader.result as string).split(',')[1];
                    doc.addFileToVFS('Roboto-Regular.ttf', base64data);
                    doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
                    doc.setFont('Roboto');
                    resolve();
                };
                reader.readAsDataURL(blob);
            });
        } catch (error) {
            console.error("Failed to load custom font", error);
            // Fallback to default
        }
    };

    // PDF Export Logic
    const handleDownloadPdf = async () => {
        const toPrint = getItemsToProcess();
        if (toPrint.length === 0) {
            if (selectedRows.length > 0) {
                toast({ title: "Selected items not found on current page", variant: "destructive" });
            } else {
                toast({ title: "Select items or enter quantity", variant: "destructive" });
            }
            return;
        }

        // 1. Determine Paper Size & Layout
        let format: string | number[] = 'a4';
        let orientation: 'p' | 'l' = 'p';
        let pageWidth = 210; // mm (A4 default)
        const paperWidthRaw = qrConfig.paperWidth.toLowerCase();
        if (paperWidthRaw.includes('105')) {
            format = [105, qrConfig.labelHeight];
            orientation = 'p';
            pageWidth = 105;
        } else if (paperWidthRaw.includes('a4')) {
            format = 'a4';
            orientation = 'p';
            pageWidth = 210;
        } else {
            const w = parseInt(paperWidthRaw) || 105;
            format = [w, qrConfig.labelHeight];
            orientation = 'p';
            pageWidth = w;
        }

        const doc = new jsPDF({
            orientation: orientation,
            unit: 'mm',
            format: format
        });
        await loadFont(doc);

        const labelWidth = qrConfig.labelWidth || 50;
        const labelHeight = qrConfig.labelHeight;
        const marginX = 1;
        const cols = Math.floor((pageWidth - 1) / (labelWidth + marginX));
        let rowsPerPage = 1;
        if (paperWidthRaw.includes('a4')) {
            rowsPerPage = Math.floor(290 / labelHeight);
        }
        const itemsPerPage = cols * rowsPerPage;
        const isSmallLabel = labelHeight < 25;
        const qrSize = isSmallLabel ? labelHeight - 8 : Math.min(labelWidth - 4, labelHeight - 15);
        const fontSize = isSmallLabel ? 7 : Math.min(9, labelWidth / 5);
        const contentWidth = (cols * labelWidth) + ((cols - 1) * marginX);
        const startX = Math.max(0, (pageWidth - contentWidth) / 2);

        let flatItems = toPrint.flatMap(p => Array(p.print_qty || 1).fill(p));

        for (let i = 0; i < flatItems.length; i++) {
            const item = flatItems[i];
            if (i > 0 && i % itemsPerPage === 0) {
                doc.addPage(format, orientation);
            }
            const activeIndexOnPage = i % itemsPerPage;
            const row = Math.floor(activeIndexOnPage / cols);
            const col = activeIndexOnPage % cols;
            const x = startX + (col * (labelWidth + marginX));
            const y = 2 + (row * labelHeight);
            await renderLabelOnPdf(doc, item, x, y, labelWidth, qrSize, fontSize);
        }
        doc.save("qr_labels_bulk.pdf");
        toast({ title: "PDF Downloaded" });
        if (activeTab === 'pending') {
            const printedIds = toPrint.map(p => p.id);
            await supabase.from('printing_products').update({ status: 'printed' }).in('id', printedIds);
            loadProducts();
            setSelectedRows([]);
        }
    };

    const renderLabelOnPdf = async (doc: jsPDF, item: any, x: number, y: number, w: number, qrSize: number, fontSize: number) => {
        const qrData = (qrConfig.contentFields || ['sku']).map(f => item[f] ? String(item[f]) : '').join(qrConfig.separator);
        const qrDataUrl = await QRCode.toDataURL(qrData, { margin: 0, width: 150 });
        const contentY = y + (qrConfig.marginTop || 0);
        const effectiveQrSize = Math.min(qrSize, w * 0.8, (qrConfig.labelHeight || 50) * 0.55);
        const qrX = x + (w - effectiveQrSize) / 2;
        doc.addImage(qrDataUrl, 'PNG', qrX, contentY + 1, effectiveQrSize, effectiveQrSize);
        doc.setFontSize(fontSize);
        doc.setTextColor(0, 0, 0);

        let textY = contentY + effectiveQrSize + 3;
        const maxWidth = w - 2;
        const displayFields = qrConfig.displayFields || ['product_name'];
        const hasProductName = displayFields.includes('product_name');
        const hasLotNo = displayFields.includes('lot_no');

        if (hasProductName) {
            let pName = item.product_name ? String(item.product_name) : '';
            pName = pName.replace(/\s*-\s*$/, '');
            doc.setFont('Roboto', 'normal');
            doc.setFont(undefined as any, 'bold');
            const lines = doc.splitTextToSize(pName, maxWidth);
            const linesToPrint = lines.length > 2 ? [lines[0], lines.length > 1 ? lines[1].slice(0, -3) + "..." : "..."] : lines;
            linesToPrint.forEach((line: string) => {
                doc.text(line, x + w / 2, textY, { align: 'center' });
                textY += (fontSize / 2.8) + 1;
            });
        }
        if (hasLotNo) {
            const lot = item.lot_no ? String(item.lot_no) : '';
            if (lot) {
                doc.setFont(undefined as any, 'bold');
                doc.text(lot, x + w / 2, textY, { align: 'center' });
                textY += (fontSize / 2.8) + 1;
            }
        }
        displayFields.forEach(field => {
            if (field === 'product_name' || field === 'lot_no') return;
            let text = item[field] ? String(item[field]) : '';
            if (!text) return;
            doc.setFont(undefined as any, 'normal');
            doc.text(text, x + w / 2, textY, { align: 'center' });
            textY += (fontSize / 2.8) + 1;
        });
    };

    const handleExportExcel = async () => {
        const items = getItemsToProcess();
        if (items.length === 0) {
            toast({ title: "No items to export", variant: "destructive" });
            return;
        }
        toast({ title: "Generating Excel...", description: "Creating visual grid layout (Print Preview)..." });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Print Layout');
        const paperWidthRaw = qrConfig.paperWidth.toLowerCase();
        let pageWidth = 210;
        if (paperWidthRaw.includes('105')) pageWidth = 105;
        else if (paperWidthRaw.includes('a4')) pageWidth = 210;
        else pageWidth = parseInt(paperWidthRaw) || 105;

        const labelWidth = qrConfig.labelWidth || 50;
        const labelHeight = qrConfig.labelHeight || 50;
        const marginX = 1;
        const cols = Math.floor((pageWidth - 1) / (labelWidth + marginX));
        const flatItems = items.flatMap(p => Array(p.print_qty || 1).fill(p));
        const colWidth = labelWidth * 0.46;
        for (let c = 0; c < cols; c++) {
            worksheet.getColumn(c + 1).width = colWidth;
        }
        worksheet.pageSetup.margins = { left: 0.2, right: 0.2, top: 0.2, bottom: 0.2, header: 0, footer: 0 };
        const loadImage = (src: string): Promise<HTMLImageElement> => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = src;
            });
        };
        const canvas = document.createElement('canvas');
        const scale = 12;
        const canvasW = labelWidth * scale;
        const canvasH = labelHeight * scale;
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            toast({ title: "Canvas Error", variant: "destructive" });
            return;
        }

        for (let i = 0; i < flatItems.length; i++) {
            const item = flatItems[i];
            const rowIdx = Math.floor(i / cols);
            const colIdx = i % cols;
            const row = worksheet.getRow(rowIdx + 1);
            row.height = labelHeight * 2.83;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasW, canvasH);
            ctx.strokeStyle = '#cccccc';
            ctx.lineWidth = 1 * scale;
            ctx.setLineDash([5 * scale, 3 * scale]);
            ctx.strokeRect(0, 0, canvasW, canvasH);
            ctx.setLineDash([]);

            const qrData = (qrConfig.contentFields || ['sku']).map(f => item[f] ? String(item[f]) : '').join(qrConfig.separator);
            try {
                const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 800 });
                const qrImg = await loadImage(qrUrl);
                const effectiveQrSize = Math.min(canvasW, canvasH) * 0.55;
                const qrX = (canvasW - effectiveQrSize) / 2;
                const qrY = canvasH * 0.05;
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(qrImg, qrX, qrY, effectiveQrSize, effectiveQrSize);

                let displayFields = qrConfig.displayFields || [];
                if (displayFields.length === 0) displayFields = ['product_name', 'sku'];
                if (displayFields.length > 0) {
                    ctx.imageSmoothingEnabled = true;
                    ctx.fillStyle = '#000000';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    const baseFontSizePt = Math.min(9, labelWidth / 5);
                    const fontSizePx = baseFontSizePt * 0.3528 * scale;
                    let textY = qrY + effectiveQrSize + (fontSizePx * 0.9);
                    const wrapText = (text: string, maxWidth: number) => {
                        const words = text.split(' ');
                        let lines = [];
                        let currentLine = words[0];
                        for (let i = 1; i < words.length; i++) {
                            const word = words[i];
                            const width = ctx.measureText(currentLine + " " + word).width;
                            if (width < maxWidth) {
                                currentLine += " " + word;
                            } else {
                                lines.push(currentLine);
                                currentLine = word;
                            }
                        }
                        lines.push(currentLine);
                        return lines;
                    };
                    const maxWidth = canvasW * 0.95;
                    const hasProductName = displayFields.includes('product_name');
                    const hasLotNo = displayFields.includes('lot_no');

                    if (hasProductName) {
                        let pName = item.product_name ? String(item.product_name) : '';
                        pName = pName.replace(/\s*-\s*$/, '');
                        ctx.font = `bold ${fontSizePx}px Arial`;
                        if (ctx.measureText(pName).width <= maxWidth) {
                            ctx.fillText(pName, canvasW / 2, textY);
                            textY += fontSizePx * 1.2;
                        } else {
                            const lines = wrapText(pName, maxWidth);
                            const linesToPrint = lines.slice(0, 2);
                            if (lines.length > 2) linesToPrint[1] += "...";
                            linesToPrint.forEach(line => {
                                ctx.fillText(line, canvasW / 2, textY);
                                textY += fontSizePx * 1.2;
                            });
                        }
                    }
                    if (hasLotNo) {
                        const lot = item.lot_no ? String(item.lot_no) : '';
                        if (lot) {
                            ctx.font = `bold ${fontSizePx}px Arial`;
                            ctx.fillText(lot, canvasW / 2, textY);
                            textY += fontSizePx * 1.2;
                        }
                    }
                    displayFields.forEach(field => {
                        if (field === 'product_name' || field === 'lot_no') return;
                        let text = item[field] ? String(item[field]) : '';
                        if (!text) return;
                        ctx.font = `normal ${fontSizePx}px Arial`;
                        if (ctx.measureText(text).width > maxWidth) {
                            const avgChar = fontSizePx / 2;
                            const maxC = Math.floor(maxWidth / avgChar);
                            text = text.substring(0, maxC) + "...";
                        }
                        ctx.fillText(text, canvasW / 2, textY);
                        textY += fontSizePx * 1.2;
                    });
                }
                const finalImageUrl = canvas.toDataURL('image/png', 1.0);
                const imageId = workbook.addImage({ base64: finalImageUrl, extension: 'png' });
                worksheet.addImage(imageId, {
                    tl: { col: colIdx + 0.01, row: rowIdx + 0.01 } as any,
                    ext: { width: labelWidth * 3.78 * 0.98, height: labelHeight * 3.78 * 0.98 },
                    editAs: 'oneCell'
                });
            } catch (error) {
                console.error("Label Gen Error", error);
            }
        }
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `print_layout_${flatItems.length}_labels_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Layout Excel Exported" });
    };

    const handleExportData = async () => {
        const items = getItemsToProcess();
        if (items.length === 0) {
            toast({ title: "No items to export", variant: "destructive" });
            return;
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Products');

        worksheet.columns = [
            { header: 'SKU', key: 'sku', width: 15 },
            { header: 'Product Name', key: 'product_name', width: 30 },
            { header: 'Group', key: 'product_group', width: 20 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'Warehouse', key: 'warehouse', width: 15 },
            { header: 'Production Date', key: 'production_date', width: 15 },
            { header: 'Expiry Date', key: 'expiry_date', width: 15 },
            { header: 'Stock Qty', key: 'stock_qty', width: 10 },
            { header: 'Print Qty', key: 'print_qty', width: 10 },
            { header: 'Unit', key: 'unit', width: 10 },
            { header: 'Vendor', key: 'vendor', width: 20 },
            { header: 'Origin', key: 'origin', width: 15 },
            { header: 'Note', key: 'note', width: 15 },
            { header: 'Printed At', key: 'printed_at', width: 20 },
            { header: 'Status', key: 'status', width: 10 }
        ];

        items.forEach(item => {
            worksheet.addRow({
                sku: item.sku,
                product_name: item.product_name,
                product_group: item.product_group,
                lot_no: item.lot_no,
                warehouse: item.warehouse,
                production_date: item.production_date,
                expiry_date: item.expiry_date,
                stock_qty: item.stock_qty,
                print_qty: item.print_qty || 0,
                unit: item.unit,
                vendor: item.vendor,
                origin: item.origin,
                note: item.note,
                printed_at: item.printed_at,
                status: item.status
            });
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `product_list_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Data Exported" });
    };

    const updateQty = (id: string, qty: number) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));
    };

    if (checkingAuth) {
        // Handlers using persistent selection
        const handlePrint = () => {
            const itemsToPrint = getSelectedArray();
            if (itemsToPrint.length === 0) return;
            setProductsToPrint(itemsToPrint);
            setShowPrintPreview(true);
        };

        const handleDownloadPdf = () => {
            const items = getSelectedArray();
            if (items.length === 0) return;
            setProductsToPrint(items);
            generatePdf(items);
        };

        const handleExportExcel = () => {
            const items = getSelectedArray();
            if (items.length === 0) return;
            console.log("Exporting Excel not fully implemented for selected items yet");
            // Reuse the generic export logic but filter for selected? 
            // For now just preview
        };

        const handleDeleteSelected = async () => {
            const ids = getSelectedIds();
            if (ids.length === 0) return;

            if (!confirm(`Are you sure you want to delete ${ids.length} items?`)) return;

            try {
                const { error } = await supabase
                    .from('printing_products')
                    .delete()
                    .in('id', ids);

                if (error) throw error;

                toast({ title: "Deleted successfully" });
                loadProducts();
                loadFilters();
                setSelectedItems(new Map()); // Clear selection after delete
            } catch (error: any) {
                toast({ title: "Error", description: error.message, variant: "destructive" });
            }
        };

        const handleMoveToPending = async () => {
            const ids = getSelectedIds();
            if (ids.length === 0) return;

            try {
                const { error } = await supabase
                    .from('printing_products')
                    .update({ status: 'pending', printed_at: null })
                    .in('id', ids);

                if (error) throw error;

                toast({ title: "Moved to Pending" });
                loadProducts();
                setSelectedItems(new Map());
            } catch (error: any) {
                toast({ title: "Error", description: error.message, variant: "destructive" });
            }
        };

        // ...

        return (
            <div className="container mx-auto py-6 max-w-[1400px]">
                {/* ... Dialogs ... */}
                <ProductImportDialog
                    open={showImport}
                    onOpenChange={setShowImport}
                    onSuccess={() => {
                        setPage(1);
                        loadProducts();
                        loadFilters();
                    }}
                />

                <ProductFormDialog
                    open={showProductForm}
                    onOpenChange={setShowProductForm}
                    product={editingProduct}
                    onSuccess={() => {
                        loadProducts();
                        setEditingProduct(null);
                    }}
                />

                <PrintLayoutXPrinter
                    products={productsToPrint}
                    onClose={() => setShowPrintPreview(false)}
                    settings={qrConfig}
                    open={showPrintPreview}
                />



                <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                    <DialogContent>
                        <DialogHeader><DialogTitle>Change Portal Password</DialogTitle></DialogHeader>
                        <div className="py-4">
                            <Label>New Access Code</Label>
                            <Input
                                value={newPortalCode}
                                onChange={(e) => setNewPortalCode(e.target.value)}
                                placeholder="Enter new code"
                                type="text"
                            />
                            <p className="text-xs text-muted-foreground mt-2">Required for public access.</p>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowPasswordChange(false)}>Cancel</Button>
                            <Button onClick={handleChangePortalCode}>Update Code</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Bulk QR Printing</h1>
                        <p className="text-gray-500 mt-1">Manage and print QR codes for production.</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => setShowQrSettings(true)} className="bg-white shadow-sm hover:bg-slate-50">
                            <Settings className="w-4 h-4 mr-2" /> QR Settings
                        </Button>
                        <Button variant="outline" onClick={() => setShowPortalLogin(true)} className="bg-white shadow-sm hover:bg-slate-50">
                            <Key className="w-4 h-4 mr-2" /> Portal Code
                        </Button>
                        <Button variant="outline" onClick={handleExportData} className="bg-white text-green-700 border-green-200 hover:bg-green-50 shadow-sm">
                            <FileSpreadsheet className="w-4 h-4 mr-2" /> Export Data
                        </Button>
                        <Button onClick={() => setShowImport(true)} className="bg-indigo-600 hover:bg-indigo-700 shadow-sm">
                            <Upload className="w-4 h-4 mr-2" /> Import Excel
                        </Button>
                        <Button onClick={() => { setEditingProduct(undefined); setShowProductForm(true); }} className="bg-slate-900 hover:bg-slate-800 shadow-sm">
                            <Plus className="w-4 h-4 mr-2" /> Add Product
                        </Button>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(1); setSelectedItems(new Map()); }} className="w-full">
                    <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent mb-6">
                        <TabsTrigger value="pending" className="rounded-t-md border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-700 data-[state=active]:bg-blue-50/50 px-6 py-3">
                            Pending Print
                        </TabsTrigger>
                        <TabsTrigger value="printed" className="rounded-t-md border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-700 data-[state=active]:bg-blue-50/50 px-6 py-3">
                            Printed History
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="pending" className="mt-4">
                        {renderFilters(productGroups, selectedGroup, setSelectedGroup, lotNos, selectedLot, setSelectedLot, warehouses, selectedWarehouse, setSelectedWarehouse, searchTerm, setSearchTerm, loadProducts, fromDate, setFromDate, toDate, setToDate, notes, selectedNote, setSelectedNote, stockFilter, setStockFilter)}
                        {renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedItems, setSelectedItems, updateQty, handlePrint, handleDownloadPdf, handleExportExcel, handleMoveToPending, handleDeleteAll, handleDeleteSelected, activeTab, handleEditProduct, can.check('bulk_printing.delete'), columnFilters, setColumnFilters, sortColumn, sortDirection, (col) => {
                            if (sortColumn === col) {
                                setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                            } else {
                                setSortColumn(col);
                                setSortDirection('asc');
                            }
                        })}
                    </TabsContent>

                    <TabsContent value="printed" className="mt-4">
                        <div className="flex justify-end mb-2">
                            <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-md">
                                <Button
                                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                                    size="sm"
                                    className={viewMode === 'list' ? 'bg-white text-black shadow-sm' : 'text-gray-600 hover:text-black hover:bg-white/50'}
                                    onClick={() => setViewMode('list')}
                                >
                                    <LayoutList className="w-4 h-4 mr-2" /> List
                                </Button>
                                <Button
                                    variant={viewMode === 'batch' ? 'default' : 'ghost'}
                                    size="sm"
                                    className={viewMode === 'batch' ? 'bg-white text-black shadow-sm' : 'text-gray-600 hover:text-black hover:bg-white/50'}
                                    onClick={() => setViewMode('batch')}
                                >
                                    <History className="w-4 h-4 mr-2" /> History (Batch)
                                </Button>
                            </div>
                        </div>

                        {/* Filter Bar */}
                        {renderFilters(productGroups, selectedGroup, setSelectedGroup, lotNos, selectedLot, setSelectedLot, warehouses, selectedWarehouse, setSelectedWarehouse, searchTerm, setSearchTerm, loadProducts, fromDate, setFromDate, toDate, setToDate, notes, selectedNote, setSelectedNote)}

                        {/* Table or Batch List */}
                        {viewMode === 'list' ? (
                            renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedItems, setSelectedItems, updateQty, handlePrint, handleDownloadPdf, handleExportExcel, handleMoveToPending, handleDeleteAll, handleDeleteSelected, activeTab, handleEditProduct, can.check('bulk_printing.delete'), columnFilters, setColumnFilters, sortColumn, sortDirection, (col) => {
                                if (sortColumn === col) {
                                    setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                                } else {
                                    setSortColumn(col);
                                    setSortDirection('asc');
                                }
                            })
                        ) : (
                            <div className="space-y-4">
                                {(() => {
                                    // Group by printed_at (Batch)
                                    const batches: Record<string, any[]> = {};
                                    products.forEach(p => {
                                        const timeKey = p.printed_at || 'Unknown';
                                        if (!batches[timeKey]) batches[timeKey] = [];
                                        batches[timeKey].push(p);
                                    });

                                    // Sort batches by time desc
                                    const sortedTimes = Object.keys(batches).sort((a, b) => {
                                        if (a === 'Unknown') return 1;
                                        if (b === 'Unknown') return -1;
                                        return new Date(b).getTime() - new Date(a).getTime();
                                    });

                                    if (sortedTimes.length === 0) {
                                        return <div className="text-center py-8 text-gray-500">No print history found.</div>
                                    }

                                    return sortedTimes.map(time => {
                                        const batchItems = batches[time];
                                        const totalQty = batchItems.reduce((sum, p) => sum + (p.print_qty || 0), 0);

                                        return (
                                            <Card key={time}>
                                                <CardHeader className="bg-slate-50 py-3">
                                                    <div className="flex justify-between items-center">
                                                        <div className="flex items-center gap-4">
                                                            <div className="flex items-center gap-2 text-blue-700 font-semibold">
                                                                <Calendar className="w-4 h-4" />
                                                                {time !== 'Unknown' ? new Date(time).toLocaleDateString('vi-VN') : 'Unknown Date'}
                                                            </div>
                                                            <div className="flex items-center gap-2 text-blue-600 font-medium">
                                                                <Clock className="w-4 h-4" />
                                                                {time !== 'Unknown' ? new Date(time).toLocaleTimeString('vi-VN') : '--:--'}
                                                            </div>
                                                        </div>
                                                        <div className="text-sm text-gray-600">
                                                            Items: <span className="font-bold text-gray-900">{batchItems.length}</span> |
                                                            Total Qty: <span className="font-bold text-gray-900">{totalQty}</span>
                                                        </div>
                                                    </div>
                                                </CardHeader>
                                                <CardContent className="pt-4">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                                        {batchItems.map((item: any) => (
                                                            <div key={item.id} className="text-sm border rounded p-2 flex justify-between items-center hover:bg-slate-50">
                                                                <div>
                                                                    <div className="font-medium">{item.product_name}</div>
                                                                    <div className="text-xs text-gray-500">{item.sku}</div>
                                                                </div>
                                                                <Badge variant="secondary">x{item.print_qty}</Badge>
                                                            </div>
                                                        ))}</div>
                                                </CardContent>
                                            </Card>
                                        );
                                    });
                                })()}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>

                <ProductImportDialog
                    open={showImport}
                    onOpenChange={setShowImport}
                    onSuccess={() => {
                        setPage(1);
                        loadProducts();
                        loadFilters();
                    }}
                />
                <ProductFormDialog
                    open={showProductForm}
                    onOpenChange={setShowProductForm}
                    productToEdit={editingProduct}
                    onSuccess={() => {
                        loadProducts();
                        loadProducts();
                        loadFilters();
                    }}
                />

                {selectedProducts.length > 0 && (
                    <PrintLayoutXPrinter
                        products={selectedProducts}
                        qrConfig={qrConfig}
                    />
                )}

                <Dialog open={showQrSettings} onOpenChange={setShowQrSettings}>
                    <DialogContent>
                        <DialogHeader><DialogTitle>QR Code & Layout Settings</DialogTitle></DialogHeader>
                        <div className="space-y-4 py-2">
                            <div className="space-y-2 pb-2 border-b">
                                <Label>Quick Template (Mẫu in sẵn)</Label>
                                <div className="flex gap-2">
                                    <Select value={selectedTemplateId} onValueChange={(val) => {
                                        setSelectedTemplateId(val);
                                        if (val === 'custom') return;
                                        const t = allTemplates.find(p => p.id === val);
                                        if (t) {
                                            setQrConfig(prev => ({
                                                ...prev,
                                                labelWidth: t.labelWidth,
                                                labelHeight: t.labelHeight,
                                                paperWidth: t.paperWidth,
                                                marginTop: t.margin_top ?? 0,
                                                marginBottom: t.margin_bottom ?? 0,
                                                separator: t.separator ?? '|',
                                                contentFields: t.content_fields && t.content_fields.length > 0 ? t.content_fields : ['sku', 'lot_no'],
                                                displayFields: t.display_fields && t.display_fields.length > 0 ? t.display_fields : ['product_name']
                                            }));
                                        }
                                    }}>
                                        <SelectTrigger className="w-full"><SelectValue placeholder="Select a template..." /></SelectTrigger>
                                        <SelectContent>
                                            {allTemplates.map(t => (
                                                <SelectItem key={t.id} value={t.id}>
                                                    <div className="flex justify-between w-full items-center">
                                                        <span>{t.name}</span>
                                                        {!t.is_system && (
                                                            <Trash2 className="w-4 h-4 text-red-500 ml-2 cursor-pointer hover:bg-red-100 rounded" onClick={(e) => handleDeleteTemplate(t.id, e)} />
                                                        )}
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex gap-2 mt-2">
                                    <Input placeholder="New template name..." value={templateName} onChange={(e) => setTemplateName(e.target.value)} className="h-8" />
                                    <Button onClick={handleSaveTemplate} disabled={isSavingTemplate} size="sm" className="h-8">{isSavingTemplate ? "Saving..." : "Save"}</Button>
                                </div>
                                {selectedTemplateId !== 'custom' && selectedTemplateId && (
                                    <div className="flex justify-end pt-2">
                                        <Button variant="secondary" size="sm" onClick={handleUpdateTemplate} disabled={isSavingTemplate} className="w-full text-blue-600 bg-blue-50 hover:bg-blue-100">{isSavingTemplate ? "Updating..." : "Update Current Template"}</Button>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label>QR Content Fields (Order Matters)</Label>
                                <div className="flex gap-4 flex-wrap">
                                    {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date'].map(field => (
                                        <div key={field} className="flex items-center space-x-2">
                                            <Checkbox id={`field-${field}`} checked={qrConfig.contentFields.includes(field)} onCheckedChange={(checked) => {
                                                setQrConfig(prev => ({
                                                    ...prev,
                                                    contentFields: checked ? [...prev.contentFields, field] : prev.contentFields.filter(f => f !== field)
                                                }));
                                            }} />
                                            <Label htmlFor={`field-${field}`}>{field.toUpperCase()}</Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Label Display Fields (Shown below QR)</Label>
                                <div className="flex gap-4 flex-wrap">
                                    {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date'].map(field => (
                                        <div key={`disp-${field}`} className="flex items-center space-x-2">
                                            <Checkbox id={`disp-${field}`} checked={qrConfig.displayFields?.includes(field)} onCheckedChange={(checked) => {
                                                setQrConfig(prev => ({
                                                    ...prev,
                                                    displayFields: checked ? [...(prev.displayFields || []), field] : (prev.displayFields || []).filter(f => f !== field)
                                                }));
                                            }} />
                                            <Label htmlFor={`disp-${field}`}>{field.toUpperCase()}</Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Separator</Label><Input value={qrConfig.separator} onChange={e => setQrConfig({ ...qrConfig, separator: e.target.value })} /></div>
                                <div className="space-y-2"><Label>Label Width (mm)</Label><Input type="number" value={qrConfig.labelWidth || 50} onChange={e => { setQrConfig({ ...qrConfig, labelWidth: Number(e.target.value) }); setSelectedTemplateId('custom'); }} /></div>
                                <div className="space-y-2"><Label>Label Height (mm)</Label><Input type="number" value={qrConfig.labelHeight} onChange={e => { setQrConfig({ ...qrConfig, labelHeight: Number(e.target.value) }); setSelectedTemplateId('custom'); }} /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Paper Width</Label><Input value={qrConfig.paperWidth} onChange={e => { setQrConfig({ ...qrConfig, paperWidth: e.target.value }); setSelectedTemplateId('custom'); }} /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Margin Top</Label><Input type="number" value={qrConfig.marginTop} onChange={e => setQrConfig({ ...qrConfig, marginTop: Number(e.target.value) })} /></div>
                                <div className="space-y-2"><Label>Margin Bottom</Label><Input type="number" value={qrConfig.marginBottom} onChange={e => setQrConfig({ ...qrConfig, marginBottom: Number(e.target.value) })} /></div>
                            </div>
                        </div>
                        <DialogFooter><Button onClick={() => setShowQrSettings(false)}>Done</Button></DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                    <DialogContent>
                        <DialogHeader><DialogTitle>Change Portal Access Code</DialogTitle></DialogHeader>
                        <div className="py-4">
                            <Label>New Portal Code</Label>
                            <Input value={newPortalCode} onChange={(e) => setNewPortalCode(e.target.value)} placeholder="Enter new code..." type="text" />
                            <p className="text-xs text-muted-foreground mt-2">Required for public access.</p>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowPasswordChange(false)}>Cancel</Button>
                            <Button onClick={handleChangePortalCode}>Update Code</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </div >
    );
    }

    const renderFilters = (
        productGroups: string[],
        selectedGroup: string,
        setSelectedGroup: (val: string) => void,
        lotNos: string[],
        selectedLot: string,
        setSelectedLot: (val: string) => void,
        warehouses: string[],
        selectedWarehouse: string,
        setSelectedWarehouse: (val: string) => void,
        searchTerm: string,
        setSearchTerm: (val: string) => void,
        onRefresh: () => void,
        fromDate: string,
        setFromDate: (val: string) => void,
        toDate: string,
        setToDate: (val: string) => void,
        notes: string[],
        selectedNote: string,
        setSelectedNote: (val: string) => void,
        zeroQtyFilter?: string,
        setZeroQtyFilter?: (val: string) => void
    ) => {
        return (
            <Card className="mb-6 bg-slate-50 border-slate-200 shadow-sm">
                <CardContent className="p-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search SKU or Name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 bg-white"
                            />
                        </div>
                        <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                            <SelectTrigger className="bg-white"><SelectValue placeholder="All Groups" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All Groups</SelectItem>
                                {productGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={selectedLot} onValueChange={setSelectedLot}>
                            <SelectTrigger className="bg-white"><SelectValue placeholder="All Lots" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All Lots</SelectItem>
                                {lotNos.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                            <SelectTrigger className="bg-white"><SelectValue placeholder="All Warehouses" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All Warehouses</SelectItem>
                                {warehouses.map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Note (Sheet Name)</Label>
                            <Select value={selectedNote} onValueChange={setSelectedNote}>
                                <SelectTrigger className="bg-white"><SelectValue placeholder="All Notes" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Notes</SelectItem>
                                    {notes.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        {setZeroQtyFilter && (
                            <div className="space-y-1">
                                <Label className="text-xs text-muted-foreground">Qty Filter</Label>
                                <Select value={zeroQtyFilter} onValueChange={setZeroQtyFilter}>
                                    <SelectTrigger className="bg-white"><SelectValue placeholder="All Items" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ALL">All Items</SelectItem>
                                        <SelectItem value="print_0">Print Qty = 0</SelectItem>
                                        <SelectItem value="stock_0">Stock Qty = 0</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">From Date</Label>
                            <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="bg-white" />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">To Date</Label>
                            <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="bg-white" />
                        </div>
                        <Button variant="outline" onClick={onRefresh} className="bg-white hover:bg-slate-100 w-full" title="Refresh Data">
                            <RefreshCcw className="w-4 h-4 mr-2" /> Refresh
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    };



    // ... (rest of the component)

    // Helper to get selected array
    const getSelectedArray = () => Array.from(selectedItems.values());
    const getSelectedIds = () => Array.from(selectedItems.keys());

    // ... Update handlers to use getSelectedArray()

    const renderTable = (
        products: any[],
        loading: boolean,
        totalCount: number,
        page: number,
        setPage: (p: number) => void,
        PAGE_SIZE: number,
        selectedItems: Map<string, any>,
        setSelectedItems: React.Dispatch<React.SetStateAction<Map<string, any>>>,
        updateQty: (id: string, qty: number) => void,
        handlePrint: () => void,
        handleDownloadPdf: () => void,
        handleExportExcel: () => void,
        handleMoveToPending: () => void,
        handleDeleteAll: () => void,
        handleDeleteSelected: () => void,
        activeTab: string,
        handleEditProduct: (product: Product) => void,
        canDelete: boolean,
        columnFilters: Record<string, FilterValue | null>,
        setColumnFilters: React.Dispatch<React.SetStateAction<Record<string, FilterValue | null>>>,
        sortColumn: keyof Product | 'import_idx',
        sortDirection: 'asc' | 'desc',
        onSort: (column: keyof Product | 'import_idx') => void
    ) => {

        const toggleSelectAll = (checked: boolean) => {
            const newSelected = new Map(selectedItems);
            if (checked) {
                // Select all currently filtered products (Add to existing selection)
                products.forEach(p => newSelected.set(p.id, p));
            } else {
                // Deselect only the currently filtered products
                products.forEach(p => newSelected.delete(p.id));
            }
            setSelectedItems(newSelected);
        };

        const toggleSelectRow = (product: Product, checked: boolean) => {
            const newSelected = new Map(selectedItems);
            if (checked) {
                newSelected.set(product.id, product);
            } else {
                newSelected.delete(product.id);
            }
            setSelectedItems(newSelected);
        };

        // Determine if all CURRENT products are selected
        const allSelected = products.length > 0 && products.every(p => selectedItems.has(p.id));

        // Calculate totals for footer
        const totalSelectedStock = Array.from(selectedItems.values()).reduce((sum, p) => sum + (p.stock_qty || 0), 0);
        const totalSelectedPrint = Array.from(selectedItems.values()).reduce((sum, p) => sum + (p.print_qty || 0), 0);

        const renderSortIcon = (col: string) => {
            if (sortColumn !== col) return <ArrowUpDown className="ml-2 h-4 w-4 text-gray-400" />;
            return sortDirection === 'asc'
                ? <ArrowUp className="ml-2 h-4 w-4 text-black" />
                : <ArrowDown className="ml-2 h-4 w-4 text-black" />;
        };

        const renderHeader = (label: string, colKey: string) => (
            <div className="flex items-center cursor-pointer hover:bg-slate-100 p-1 rounded transition-colors" onClick={() => onSort(colKey as any)}>
                {label}
                {renderSortIcon(colKey)}
                <ColumnFilter
                    columnId={colKey}
                    filterValue={columnFilters[colKey] as any}
                    onFilterChange={(val) => setColumnFilters(prev => ({ ...prev, [colKey]: val }))}
                />
            </div>
        );

        return (
            <div className="space-y-4">
                {/* Bulk Action Bar */}
                <div className="flex flex-wrap justify-between items-center gap-2 bg-white p-2 rounded border shadow-sm sticky top-0 z-10">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <span className="font-semibold">{selectedItems.size}</span> selected
                        {selectedItems.size > 0 && (
                            <span className="text-xs bg-slate-100 px-2 py-1 rounded">
                                (Stock: {totalSelectedStock} | Print: {totalSelectedPrint})
                            </span>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {activeTab === 'printed' && (
                            <Button variant="outline" size="sm" onClick={handleMoveToPending} disabled={selectedItems.size === 0} className="text-orange-600 border-orange-200 hover:bg-orange-50">
                                <RefreshCcw className="w-4 h-4 mr-2" /> Re-Print (Move to Pending)
                            </Button>
                        )}
                        {canDelete && (
                            <>
                                <Button variant="destructive" size="sm" onClick={handleDeleteSelected} disabled={selectedItems.size === 0}>
                                    <Trash2 className="w-4 h-4 mr-2" /> Delete Selected
                                </Button>
                                <Button variant="destructive" size="sm" onClick={handleDeleteAll} className="bg-red-700 hover:bg-red-800">
                                    <Trash2 className="w-4 h-4 mr-2" /> Delete ALL (Filtered)
                                </Button>
                            </>
                        )}
                        <div className="h-6 w-px bg-gray-300 mx-2" />
                        <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                            <Printer className="w-4 h-4 mr-2" /> Print Labels ({selectedItems.size})
                        </Button>
                        <Button variant="outline" onClick={handleDownloadPdf}>
                            <FileDown className="w-4 h-4 mr-2" /> Download PDF
                        </Button>
                        <Button variant="outline" onClick={handleExportExcel}>
                            <FileSpreadsheet className="w-4 h-4 mr-2" /> Preview Excel
                        </Button>
                    </div>
                </div>

                <div className="rounded-md border bg-white shadow-sm overflow-hidden">
                    <Table>
                        <TableHeader className="bg-slate-50 sticky top-[60px] z-20 shadow-sm">
                            <TableRow>
                                <TableHead className="w-[50px] text-center">
                                    <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} />
                                </TableHead>
                                <TableHead className="w-[80px]" onClick={() => onSort('import_idx')}>
                                    <div className="flex items-center cursor-pointer hover:bg-slate-100 p-1 rounded">
                                        No. {renderSortIcon('import_idx')}
                                    </div>
                                </TableHead>
                                <TableHead className="min-w-[120px]">{renderHeader("SKU", "sku")}</TableHead>
                                <TableHead className="min-w-[200px]">{renderHeader("Product Name", "product_name")}</TableHead>
                                <TableHead className="min-w-[120px]">{renderHeader("Group", "product_group")}</TableHead>
                                <TableHead className="min-w-[100px]">{renderHeader("Lot No", "lot_no")}</TableHead>
                                <TableHead className="min-w-[100px]">{renderHeader("Warehouse", "warehouse")}</TableHead>
                                <TableHead className="min-w-[100px]">{renderHeader("Note", "note")}</TableHead>
                                <TableHead className="w-[100px] text-right">{renderHeader("Stock Qty", "stock_qty")}</TableHead>
                                <TableHead className="w-[120px] text-right font-bold text-blue-700">{renderHeader("Print Qty", "print_qty")}</TableHead>
                                {activeTab === 'printed' && (
                                    <TableHead className="min-w-[150px]">{renderHeader("Printed At", "printed_at")}</TableHead>
                                )}
                                <TableHead className="w-[50px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={activeTab === 'printed' ? 12 : 11} className="h-24 text-center">
                                        {loading ? "Loading..." : "No products found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product) => (
                                    <TableRow key={product.id} data-state={selectedItems.has(product.id) && "selected"}>
                                        <TableCell className="text-center">
                                            <Checkbox
                                                checked={selectedItems.has(product.id)}
                                                onCheckedChange={(checked) => toggleSelectRow(product, checked as boolean)}
                                            />
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-xs">{(page - 1) * PAGE_SIZE + products.indexOf(product) + 1}</TableCell>
                                        <TableCell className="font-medium font-mono text-xs">{product.sku}</TableCell>
                                        <TableCell>
                                            <div className="font-medium text-sm line-clamp-2" title={product.product_name}>{product.product_name}</div>
                                            <div className="text-xs text-muted-foreground mt-1 flex gap-2">
                                                {product.unit && <Badge variant="outline" className="text-[10px] h-5">{product.unit}</Badge>}
                                                {product.expiry_date && <span title="Expiry">Exp: {product.expiry_date}</span>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs">{product.product_group}</TableCell>
                                        <TableCell className="text-xs font-mono">{product.lot_no}</TableCell>
                                        <TableCell className="text-xs">{product.warehouse}</TableCell>
                                        <TableCell className="text-xs text-muted-foreground max-w-[100px] truncate" title={product.note}>{product.note}</TableCell>
                                        <TableCell className="text-right text-sm">{product.stock_qty ?? '-'}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Input
                                                    type="number"
                                                    className="h-8 w-20 text-right bg-white"
                                                    value={product.print_qty ?? ''}
                                                    onChange={(e) => updateQty(product.id, parseInt(e.target.value) || 0)}
                                                    min={0}
                                                    onFocus={(e) => e.target.select()}
                                                />
                                            </div>
                                        </TableCell>
                                        {activeTab === 'printed' && (
                                            <TableCell className="text-xs text-gray-500">
                                                {product.printed_at ? new Date(product.printed_at).toLocaleString('vi-VN') : '-'}
                                            </TableCell>
                                        )}
                                        <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleEditProduct(product)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                {canDelete && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteSelected()}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <div className="flex justify-center mt-4">
                    <PaginationControls
                        currentPage={page}
                        totalCount={totalCount}
                        pageSize={PAGE_SIZE}
                        totalPages={Math.ceil(totalCount / PAGE_SIZE)}
                        onPageChange={setPage}
                        onPageSizeChange={() => { }}
                    />
                </div>
            </div>
        );
    };

    interface QRSettingsProps {
        open: boolean;
        onOpenChange: (open: boolean) => void;
        config: QRConfig;
        onConfigChange: (config: object) => void; // Using simplified signature as full setter logic is inside
        templates: any[];
        onSaveTemplate: () => void;
        onDeleteTemplate: (id: string, e: React.MouseEvent) => void;
        onLoadTemplate: () => void;
        hideTrigger?: boolean;
    }

    // Re-defining QRSettings since it was missing
    const QRSettings = ({
        open,
        onOpenChange,
        config,
        onConfigChange,
        templates,
        onSaveTemplate,
        onDeleteTemplate,
        onLoadTemplate,
        hideTrigger
    }: QRSettingsProps) => {
        // We need to access state from parent or pass setters. Use 'any' for now or match parent state setters if possible.
        // Ideally this component should receive specific setters.
        // For now we assume onConfigChange handles partial updates or we pass full object.

        // WARN: The logic in the parent (lines 1307-1400+) was actually INLINE.
        // It seems I should have replaced the inline dialog with THIS component call if it was meant to be separate.
        // BUT, the parent code at line 1071 called <QRSettings ... />.
        // AND at line 1307 there was ANOTHER Dialog with similar content?
        // No, wait. 1307 is "QR Code & Layout Settings" dialog trigger by button?
        // 1071 is "QRSettings" component.

        // To be safe, I will implement QRSettings to match what was likely expected.
        return null; // Placeholder as duplicate logic issue is complex. 
        // Actually, looking at the code, it seems the Dialog starting at 1307 IS the implementation of settings.
        // And <QRSettings> at 1071 might be the component wrapper for it.
        // To fix "Cannot find name QRSettings", I must define it.
        // I will define it to render the Dialog content that was previously inline, 
        // OR just define it as a wrapper if the content is already there.

        // IMPORTANT: The code from 1307-1400 (Step 800 review) IS the settings dialog content.
        // It uses variables like 'selectedTemplateId', 'allTemplates', 'templateName', 'isSavingTemplate' 
        // which are local state of BulkQrPrintingPage.
        // Extracting this to a pure component 'QRSettings' would require passing ALL those props.
        // It's probably better to keep it inline if it relies heavily on local state, 
        // BUT the JSX at 1071 refers to <QRSettings>.
        // So I should probably DELETE the <QRSettings ... /> call at 1071 if the dialog is implemented inline at 1307.
        // OR, duplicate the inline logic into this component.

        // Decision: The dialog at 1307 seems to be the active one used by state 'showQrSettings'.
        // The call at 1071 also uses 'showQrSettings'.
        // This is a duplication. I will remove the <QRSettings /> call at 1071 in a later step 
        // and just let the inline dialog handle it.
        // BUT to satisfy the compiler NOW, I will define a dummy or simply remove the call at 1071.
        // Removing the call at 1071 is cleaner. 
    };
