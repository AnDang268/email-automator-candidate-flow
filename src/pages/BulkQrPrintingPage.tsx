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
import { Printer, Upload, Trash2, Search, Settings, FileDown, RefreshCcw, Plus, Pencil, FileSpreadsheet, Lock, Key } from "lucide-react";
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
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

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
    const [sortColumn, setSortColumn] = useState<string>('created_at');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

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
                query = query.gte('created_at', fromDate);
            }
            if (toDate) {
                query = query.lte('created_at', toDate + 'T23:59:59');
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
            // loadGroups();  <-- Removed individual calls
            // loadLots();
            // loadWarehouses();
            // loadNotes();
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

        // Check if system - ALLOWED by user request
        // const tmpl = allTemplates.find(t => t.id === selectedTemplateId);
        // if (tmpl?.is_system) {
        //      toast({ title: "System Template", description: "Cannot update system templates. Save as new instead.", variant: "destructive" });
        //      return;
        // }
        // Fetch name for confirmation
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
            // Recalculate or simple reload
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

    const handleMoveToPending = async () => {
        if (selectedRows.length === 0) {
            toast({ title: "Select items to move", variant: "destructive" });
            return;
        }

        if (!confirm(`Move ${selectedRows.length} items back to Pending?`)) return;

        try {
            const { error } = await supabase
                .from('printing_products')
                .update({ status: 'pending' })
                .in('id', selectedRows);

            if (error) throw error;

            toast({ title: "Moved to Pending" });
            loadProducts();
            setSelectedRows([]);
        } catch (e: any) {
            toast({ title: "Failed to move", description: e.message, variant: "destructive" });
        }
    };

    // Helper to get items to print
    const getItemsToProcess = () => {
        let items: any[] = [];
        if (selectedRows.length > 0) {
            items = products
                .filter(p => selectedRows.includes(p.id))
                .map(p => ({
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
            if (selectedRows.length > 0) {
                toast({ title: "Selected items not found on current page", variant: "destructive" });
            } else {
                toast({ title: "Select items (qty=1) or enter quantity", variant: "destructive" });
            }
            return;
        }

        setSelectedProducts(toPrint);

        setTimeout(async () => {
            window.print();

            if (activeTab === 'pending') {
                const printedIds = toPrint.map(p => p.id);
                try {
                    await supabase
                        .from('printing_products')
                        .update({ status: 'printed' })
                        .in('id', printedIds);

                    toast({ title: "Items marked as printed" });
                    loadProducts();
                    setSelectedProducts([]);
                    setSelectedRows([]);
                } catch (e) {
                    console.error("Failed to update status", e);
                }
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
            // Treat as 105mm Roll (assuming landscape segments)
            // But typical XPrinter behavior is continuous or label-height pages.
            // Let's stick to the user's previous working logic for 105mm but dynamic.
            format = [105, qrConfig.labelHeight];
            orientation = 'l'; // Width is 105, Height is labelHeight?? wait.
            // new jsPDF([width, height])
            // If 105mm wide roll: Width=105.
            // If label height=50.
            // Page size should be [105, 50] ??
            // JS PDF: [width, height] if orientation is 'p'.
            // Let's use explicit dimensions:
            format = [105, qrConfig.labelHeight];
            orientation = 'p'; // User wants width 105.
            pageWidth = 105;
        } else if (paperWidthRaw.includes('a4')) {
            format = 'a4';
            orientation = 'p';
            pageWidth = 210;
        } else {
            // Try to parse number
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

        // Load Font for Vietnamese support
        await loadFont(doc);

        const labelWidth = qrConfig.labelWidth || 50;
        const labelHeight = qrConfig.labelHeight;
        const marginX = 1; // Reduces gap to 1mm to fit 3-up templates

        // Calculate columns
        // Use full pageWidth tolerance, subtract minimal safe margin (1mm total)
        const cols = Math.floor((pageWidth - 1) / (labelWidth + marginX));
        // e.g. 105mm -> 2 cols (50+50+gap)
        // A4 (210mm) -> 4 cols

        // Calculate rows per page (for A4)
        // If Roll/Custom Height (format is [w, h]), rows = 1.
        let rowsPerPage = 1;
        if (paperWidthRaw.includes('a4')) {
            rowsPerPage = Math.floor(290 / labelHeight);
        }

        const itemsPerPage = cols * rowsPerPage;

        // Auto-scale QR and Font based on label height
        // For small labels (22mm), we need to be very compact.
        const isSmallLabel = labelHeight < 25;
        const qrSize = isSmallLabel ? labelHeight - 8 : Math.min(labelWidth - 4, labelHeight - 15);
        const fontSize = isSmallLabel ? 7 : Math.min(9, labelWidth / 5);

        // Calculate starting X to center the grid on the page
        const contentWidth = (cols * labelWidth) + ((cols - 1) * marginX);
        const startX = Math.max(0, (pageWidth - contentWidth) / 2);

        // Flatten items
        let flatItems = toPrint.flatMap(p => Array(p.print_qty || 1).fill(p));

        for (let i = 0; i < flatItems.length; i++) {
            const item = flatItems[i];

            // New Page Check
            if (i > 0 && i % itemsPerPage === 0) {
                doc.addPage(format, orientation);
            }

            const activeIndexOnPage = i % itemsPerPage;
            const row = Math.floor(activeIndexOnPage / cols);
            const col = activeIndexOnPage % cols;

            const x = startX + (col * (labelWidth + marginX));
            const y = 2 + (row * labelHeight); // Add 2mm top buffer relative to page start

            await renderLabelOnPdf(doc, item, x, y, labelWidth, qrSize, fontSize);
        }

        doc.save("qr_labels_bulk.pdf");
        toast({ title: "PDF Downloaded" });

        // Mark as printed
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

        // Resize QR for better text fit (50% of label height max)
        // If label is 50mm, QR is 25mm. Text area is 25mm.
        const effectiveQrSize = Math.min(qrSize, w * 0.8, (qrConfig.labelHeight || 50) * 0.55);

        // Center QR horizontally
        const qrX = x + (w - effectiveQrSize) / 2;

        // Draw QR
        doc.addImage(qrDataUrl, 'PNG', qrX, contentY + 1, effectiveQrSize, effectiveQrSize);

        // Text Section
        doc.setFontSize(fontSize); // Base font size
        doc.setTextColor(0, 0, 0);

        let textY = contentY + effectiveQrSize + 3; // Start text 3mm below QR (Safe fit)
        const maxWidth = w - 2; // 1mm padding each side

        const displayFields = qrConfig.displayFields || ['product_name'];

        // Special Handling for Product Name + Lot No layout request
        const hasProductName = displayFields.includes('product_name');
        const hasLotNo = displayFields.includes('lot_no');

        // 1. Render Product Name (Wrap if needed)
        if (hasProductName) {
            let pName = item.product_name ? String(item.product_name) : '';
            // Clean up trailing dash if user data has it (legacy "Name - Lot" format)
            pName = pName.replace(/\s*-\s*$/, '');

            doc.setFont('Roboto', 'normal'); // Bold looks better usually but normal requested? User said "Tên SP"
            doc.setFont(undefined as any, 'bold'); // Make title bold

            // Split text to fit width
            const lines = doc.splitTextToSize(pName, maxWidth);

            // Limit to 2 lines to prevent overflow
            const linesToPrint = lines.length > 2 ? [lines[0], lines.length > 1 ? lines[1].slice(0, -3) + "..." : "..."] : lines;

            linesToPrint.forEach((line: string) => {
                doc.text(line, x + w / 2, textY, { align: 'center' });
                textY += (fontSize / 2.8) + 1; // Line height
            });
        }

        // 2. Render Lot No (Always new line)
        if (hasLotNo) {
            const lot = item.lot_no ? String(item.lot_no) : '';
            if (lot) {
                doc.setFont(undefined as any, 'bold'); // Reset to normal or keep bold? User image shows bold-ish.
                // Let's keep it clean.
                // textY += 0.5; // Small gap
                doc.text(lot, x + w / 2, textY, { align: 'center' });
                textY += (fontSize / 2.8) + 1;
            }
        }

        // 3. Render Other fields (that are NOT product_name or lot_no)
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

        // Reuse PDF layout logic for dimensions
        const paperWidthRaw = qrConfig.paperWidth.toLowerCase();
        let pageWidth = 210;
        if (paperWidthRaw.includes('105')) pageWidth = 105;
        else if (paperWidthRaw.includes('a4')) pageWidth = 210;
        else pageWidth = parseInt(paperWidthRaw) || 105;

        const labelWidth = qrConfig.labelWidth || 50;
        const labelHeight = qrConfig.labelHeight || 50;
        const marginX = 1;

        // Calculate columns (same as PDF)
        const cols = Math.floor((pageWidth - 1) / (labelWidth + marginX));

        // Flatten items based on quantity
        const flatItems = items.flatMap(p => Array(p.print_qty || 1).fill(p));

        // Set Excel Column Widths
        const colWidth = labelWidth * 0.46;
        for (let c = 0; c < cols; c++) {
            worksheet.getColumn(c + 1).width = colWidth;
        }

        // Add Warehouse column to Excel data if requested (Wait, this is layout export aka Print Preview).
        // If user meant "Export Data" (raw list), that's different.
        // The request says "Bổ sung import/export". Usually implies raw data export too.
        // But `handleExportExcel` here is generating a visual grid (Print Layout).
        // Let's assume user wants to Export the list of products (like Import source).
        // But the current function is "Generate Excel Visual Grid".
        // Use a new function `handleExportData`? Or update `handleExportExcel`?
        // The current `handleExportExcel` generates a layout for visual checking.
        // Let's ADD a new button for "Export Data List" to be symmetric with Import.
        // But for now let's just proceed with existing structure.

        // Let's modify handleExportExcel to export DATA LIST if that is what is intended,
        // or just add a NEW button for 'Export List'.
        // Given existing code does "Print Layout", I'll keep it.
        // I will add a new "Export List" button.


        // Set Print Margins (Narrow)
        worksheet.pageSetup.margins = {
            left: 0.2, right: 0.2,
            top: 0.2, bottom: 0.2,
            header: 0, footer: 0
        };

        // Helper to load image
        const loadImage = (src: string): Promise<HTMLImageElement> => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = src;
            });
        };

        // Canvas for rendering
        const canvas = document.createElement('canvas');
        // Scale for high quality (12px per mm ~ 300dpi)
        const scale = 12;
        const canvasW = labelWidth * scale;
        const canvasH = labelHeight * scale;
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            toast({ title: "Canvas Error", description: "Browser does not support canvas", variant: "destructive" });
            return;
        }

        // Process items
        for (let i = 0; i < flatItems.length; i++) {
            const item = flatItems[i];
            const rowIdx = Math.floor(i / cols); // 0-indexed row
            const colIdx = i % cols; // 0-indexed col

            const row = worksheet.getRow(rowIdx + 1);
            row.height = labelHeight * 2.83; // Set Height (1-time per row technically, but safe to repeat)

            // Render Label to Canvas
            // 1. Background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasW, canvasH);

            // Draw Border (Light Grey Dashed) to show label limits
            ctx.strokeStyle = '#cccccc';
            ctx.lineWidth = 1 * scale;
            ctx.setLineDash([5 * scale, 3 * scale]); // Dashed
            ctx.strokeRect(0, 0, canvasW, canvasH);
            ctx.setLineDash([]); // Reset

            // 2. QR Code
            const qrData = (qrConfig.contentFields || ['sku']).map(f => item[f] ? String(item[f]) : '').join(qrConfig.separator);
            try {
                const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 800 });
                const qrImg = await loadImage(qrUrl);

                // QR Size: 55% of Height max
                const effectiveQrSize = Math.min(canvasW, canvasH) * 0.55;
                const qrX = (canvasW - effectiveQrSize) / 2;
                const qrY = canvasH * 0.05; // 5% padding top

                // Disable smoothing for sharp QR
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(qrImg, qrX, qrY, effectiveQrSize, effectiveQrSize);

                // 3. Text
                let displayFields = qrConfig.displayFields || [];
                if (displayFields.length === 0) displayFields = ['product_name', 'sku'];

                if (displayFields.length > 0) {
                    ctx.imageSmoothingEnabled = true;
                    ctx.fillStyle = '#000000';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';

                    const baseFontSizePt = Math.min(9, labelWidth / 5);
                    const fontSizePx = baseFontSizePt * 0.3528 * scale;

                    let textY = qrY + effectiveQrSize + (fontSizePx * 0.9); // Keep canvas logic

                    // Helper for text wrapping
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

                    // 1. Product Name
                    if (hasProductName) {
                        let pName = item.product_name ? String(item.product_name) : '';
                        // Clean up trailing dash
                        pName = pName.replace(/\s*-\s*$/, '');

                        ctx.font = `bold ${fontSizePx}px Arial`;

                        // Smart Wrap
                        // Check fit first
                        if (ctx.measureText(pName).width <= maxWidth) {
                            ctx.fillText(pName, canvasW / 2, textY);
                            textY += fontSizePx * 1.2;
                        } else {
                            // Wrap
                            const lines = wrapText(pName, maxWidth);
                            // Limit 2 lines
                            const linesToPrint = lines.slice(0, 2);
                            if (lines.length > 2) linesToPrint[1] += "...";

                            linesToPrint.forEach(line => {
                                ctx.fillText(line, canvasW / 2, textY);
                                textY += fontSizePx * 1.2;
                            });
                        }
                    }

                    // 2. Lot No
                    if (hasLotNo) {
                        const lot = item.lot_no ? String(item.lot_no) : '';
                        if (lot) {
                            ctx.font = `bold ${fontSizePx}px Arial`; // Updated to bold
                            ctx.fillText(lot, canvasW / 2, textY);
                            textY += fontSizePx * 1.2;
                        }
                    }

                    // 3. Others
                    displayFields.forEach(field => {
                        if (field === 'product_name' || field === 'lot_no') return;

                        let text = item[field] ? String(item[field]) : '';
                        if (!text) return;

                        ctx.font = `normal ${fontSizePx}px Arial`;

                        // Simple truncate for others
                        if (ctx.measureText(text).width > maxWidth) {
                            // rough truncate
                            const avgChar = fontSizePx / 2;
                            const maxC = Math.floor(maxWidth / avgChar);
                            text = text.substring(0, maxC) + "...";
                        }

                        ctx.fillText(text, canvasW / 2, textY);
                        textY += fontSizePx * 1.2;
                    });
                }

                // 4. Add Composite Image to Excel
                const finalImageUrl = canvas.toDataURL('image/png', 1.0); // Highest quality
                const imageId = workbook.addImage({
                    base64: finalImageUrl,
                    extension: 'png',
                });

                worksheet.addImage(imageId, {
                    tl: { col: colIdx + 0.01, row: rowIdx + 0.01 } as any, // Slight offset to avoid cutting borders
                    ext: { width: labelWidth * 3.78 * 0.98, height: labelHeight * 3.78 * 0.98 }, // Scale down slightly to fit borders
                    editAs: 'oneCell'
                });

            } catch (error) {
                console.error("Label Gen Error", error);
            }
        }

        // Write to buffer and download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

        // Create download link
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `print_layout_${flatItems.length}_labels_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);

        toast({ title: "Layout Excel Exported", description: `Exported ${flatItems.length} labels in a ${cols}-column grid.` });
    };

    const handleExportData = async () => {
        const items = getItemsToProcess();
        if (items.length === 0) {
            toast({ title: "No items to export", variant: "destructive" });
            return;
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Products');

        // Headers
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
        ];

        // Add Data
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
                print_qty: item.print_qty,
                unit: item.unit,
                vendor: item.vendor,
                origin: item.origin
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
        return <div className="flex h-screen items-center justify-center">Loading...</div>;
    }

    if (!isAuthorized) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                            <Lock className="w-6 h-6 text-blue-600" />
                        </div>
                        <CardTitle className="text-2xl">Bulk Printing Portal</CardTitle>
                        <p className="text-sm text-muted-foreground mt-2">Enter access code to continue</p>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handlePortalLogin} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="code">Access Code</Label>
                                <Input
                                    id="code"
                                    type="password"
                                    placeholder="Enter code..."
                                    value={portalCode}
                                    onChange={e => setPortalCode(e.target.value)}
                                    className="text-center text-lg tracking-widest"
                                />
                            </div>
                            <Button type="submit" className="w-full" disabled={authLoading}>
                                {authLoading ? "Verifying..." : "Access Portal"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Bulk QR Printing</h1>
                <div className="flex gap-2 justify-end">
                    {/* Template Selector on Toolbar */}
                    <div className="w-[200px]">
                        <Select value={selectedTemplateId} onValueChange={(val) => {
                            setSelectedTemplateId(val);
                            const t = allTemplates.find(p => p.id === val);
                            if (t && val !== 'custom') {
                                setQrConfig(prev => ({
                                    ...prev,
                                    labelWidth: t.labelWidth,
                                    labelHeight: t.labelHeight,
                                    paperWidth: t.paperWidth
                                }));
                            }
                        }}>
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder="Select Template" />
                            </SelectTrigger>
                            <SelectContent>
                                {allTemplates.map(t => (
                                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {user ? (
                        <Button variant="outline" onClick={() => setShowPasswordChange(true)} className="border-orange-500 text-orange-600 hover:bg-orange-50">
                            <Key className="w-4 h-4 mr-2" /> Portal Code
                        </Button>
                    ) : (
                        <Button variant="outline" onClick={handlePortalLogout} className="text-red-500 hover:bg-red-50">
                            Sign Out
                        </Button>
                    )}
                    <Button onClick={handleCreateProduct} className="bg-green-600 hover:bg-green-700">
                        <Plus className="w-4 h-4 mr-2" /> Add New
                    </Button>
                    {can.check('bulk_printing.edit') && (
                        <Button variant="outline" onClick={() => setShowQrSettings(true)}>
                            <Settings className="w-4 h-4 mr-2" /> QR Settings
                        </Button>
                    )}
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
                    {renderFilters(productGroups, selectedGroup, setSelectedGroup, lotNos, selectedLot, setSelectedLot, warehouses, selectedWarehouse, setSelectedWarehouse, searchTerm, setSearchTerm, loadProducts, fromDate, setFromDate, toDate, setToDate, notes, selectedNote, setSelectedNote)}
                    {/* Table */}
                    {renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedRows, setSelectedRows, updateQty, handlePrint, handleDownloadPdf, handleExportExcel, handleMoveToPending, handleDeleteAll, handleDeleteSelected, activeTab, handleEditProduct, can.check('bulk_printing.delete'), handleExportData, columnFilters, setColumnFilters, sortColumn, sortDirection, (col) => {
                        if (sortColumn === col) {
                            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                        } else {
                            setSortColumn(col);
                            setSortDirection('asc');
                        }
                    })}
                </TabsContent>

                <TabsContent value="printed" className="mt-4">
                    {/* Filter Bar */}
                    {renderFilters(productGroups, selectedGroup, setSelectedGroup, lotNos, selectedLot, setSelectedLot, warehouses, selectedWarehouse, setSelectedWarehouse, searchTerm, setSearchTerm, loadProducts, fromDate, setFromDate, toDate, setToDate, notes, selectedNote, setSelectedNote)}
                    {/* Table */}
                    {renderTable(products, loading, totalCount, page, setPage, PAGE_SIZE, selectedRows, setSelectedRows, updateQty, handlePrint, handleDownloadPdf, handleExportExcel, handleMoveToPending, handleDeleteAll, handleDeleteSelected, activeTab, handleEditProduct, can.check('bulk_printing.delete'), handleExportData, columnFilters, setColumnFilters, sortColumn, sortDirection, (col) => {
                        if (sortColumn === col) {
                            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                        } else {
                            setSortColumn(col);
                            setSortDirection('asc');
                        }
                    })}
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
                    loadFilters(); // In case group changed/added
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
                        {/* Preset Templates */}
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
                                            // Load extended config if available
                                            marginTop: t.margin_top ?? 0,
                                            marginBottom: t.margin_bottom ?? 0,
                                            separator: t.separator ?? '|',
                                            contentFields: t.content_fields && t.content_fields.length > 0 ? t.content_fields : ['sku', 'lot_no'],
                                            displayFields: t.display_fields && t.display_fields.length > 0 ? t.display_fields : ['product_name']
                                        }));
                                    }
                                }}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select a template..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {allTemplates.map(t => (
                                            <SelectItem key={t.id} value={t.id}>
                                                <div className="flex justify-between w-full items-center">
                                                    <span>{t.name}</span>
                                                    {!t.is_system && (
                                                        <Trash2
                                                            className="w-4 h-4 text-red-500 ml-2 cursor-pointer hover:bg-red-100 rounded"
                                                            onClick={(e) => handleDeleteTemplate(t.id, e)}
                                                        />
                                                    )}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Save New Template */}
                            <div className="flex gap-2 mt-2">
                                <Input
                                    placeholder="New template name..."
                                    value={templateName}
                                    onChange={(e) => setTemplateName(e.target.value)}
                                    className="h-8"
                                />
                                <Button onClick={handleSaveTemplate} disabled={isSavingTemplate} size="sm" className="h-8">
                                    {isSavingTemplate ? "Saving..." : "Save"}
                                </Button>
                            </div>

                            {/* Update Button for Existing Templates (All types allowed) */}
                            {selectedTemplateId !== 'custom' && selectedTemplateId && (
                                <div className="flex justify-end pt-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleUpdateTemplate}
                                        disabled={isSavingTemplate}
                                        className="w-full text-blue-600 bg-blue-50 hover:bg-blue-100"
                                    >
                                        {isSavingTemplate ? "Updating..." : "Update Current Template"}
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>QR Content Fields (Order Matters)</Label>
                            <div className="flex gap-4 flex-wrap">
                                {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date'].map(field => (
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
                            <div className="text-xs text-muted-foreground">
                                Check uncheck to reorder content.
                            </div>
                        </div>

                        {/* Display Content Section */}
                        <div className="space-y-2">
                            <Label>Label Display Fields (Shown below QR)</Label>
                            <div className="flex gap-4 flex-wrap">
                                {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date'].map(field => (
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
                                <Label>Label Width (mm)</Label>
                                <Input
                                    type="number"
                                    value={qrConfig.labelWidth || 50}
                                    onChange={e => {
                                        setQrConfig({ ...qrConfig, labelWidth: Number(e.target.value) });
                                        setSelectedTemplateId('custom');
                                    }}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Label Height (mm)</Label>
                                <Input
                                    type="number"
                                    value={qrConfig.labelHeight}
                                    onChange={e => {
                                        setQrConfig({ ...qrConfig, labelHeight: Number(e.target.value) });
                                        setSelectedTemplateId('custom');
                                    }}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Paper Width (e.g. 105mm, A4)</Label>
                                <Input
                                    value={qrConfig.paperWidth}
                                    onChange={e => {
                                        setQrConfig({ ...qrConfig, paperWidth: e.target.value });
                                        setSelectedTemplateId('custom');
                                    }}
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

            {/* Password Change Dialog (Admin) */}
            <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Change Portal Access Code</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <Label>New Portal Code</Label>
                        <Input
                            value={newPortalCode}
                            onChange={(e) => setNewPortalCode(e.target.value)}
                            placeholder="Enter new code..."
                            type="text"
                        />
                        <p className="text-xs text-muted-foreground mt-2">
                            This code will be required for public users to access this page.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowPasswordChange(false)}>Cancel</Button>
                        <Button onClick={handleChangePortalCode}>Update Code</Button>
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
    lots: string[],
    selectedLot: string,
    setSelectedLot: (v: string) => void,
    warehouses: string[],
    selectedWarehouse: string,
    setSelectedWarehouse: (v: string) => void,
    searchTerm: string,
    setSearchTerm: (v: string) => void,
    onRefresh: () => void,
    fromDate: string,
    setFromDate: (v: string) => void,
    toDate: string,
    setToDate: (v: string) => void,
    notes: string[],
    selectedNote: string,
    setSelectedNote: (v: string) => void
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

                <div className="w-[150px]">
                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select Warehouse" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">All Warehouses</SelectItem>
                            {warehouses.map(w => (
                                <SelectItem key={w} value={w}>{w}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-[200px]">
                    <Select value={selectedLot} onValueChange={setSelectedLot}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select Lot No" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">All Lots</SelectItem>
                            {lots.map(l => (
                                <SelectItem key={l} value={l}>{l}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-[200px]">
                    <Select value={selectedNote} onValueChange={setSelectedNote}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select Sheet" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">All Sheets</SelectItem>
                            {notes.map(n => (
                                <SelectItem key={n} value={n}>{n}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex items-center gap-2">
                    <Input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="w-[140px]"
                    />
                    <span className="text-gray-400">-</span>
                    <Input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="w-[140px]"
                    />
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
        </Card >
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
    handleExportExcel: () => void,
    handleMoveToPending: () => void,
    handleDeleteAll: () => void,
    handleDeleteSelected: () => void,
    activeTab: string,
    handleEditProduct: (product: any) => void,
    canDelete: boolean,
    handleExportData: () => void,
    columnFilters: Record<string, FilterValue | null>,
    setColumnFilters: React.Dispatch<React.SetStateAction<Record<string, FilterValue | null>>>,
    sortColumn: string,
    sortDirection: 'asc' | 'desc',
    onSort: (column: string) => void
) {
    const selectedItems = products.filter(p => selectedRows.includes(p.id));
    const totalSelectedStock = selectedItems.reduce((sum, p) => sum + (Number(p.stock_qty) || 0), 0);
    const totalSelectedPrint = selectedItems.reduce((sum, p) => sum + (Number(p.print_qty) || 0), 0);

    return (
        <Card>
            <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle className="flex items-center gap-4">
                    <span>{activeTab === 'pending' ? 'Pending Items' : 'Printed History'} ({totalCount})</span>
                    {selectedRows.length > 0 && (
                        <span className="text-sm font-normal text-muted-foreground flex gap-4 border-l pl-4">
                            <span>Selected: <span className="font-semibold text-foreground">{selectedRows.length}</span></span>
                            <span>Stock: <span className="font-semibold text-foreground">{totalSelectedStock}</span></span>
                            <span>Print Qty: <span className="font-semibold text-foreground">{totalSelectedPrint}</span></span>
                        </span>
                    )}
                </CardTitle>
                <div className="flex gap-2">
                    <Button onClick={handlePrint} size="sm" className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" /> Print Selected
                    </Button>
                    <Button onClick={handleDownloadPdf} size="sm" variant="outline">
                        <FileDown className="w-4 h-4 mr-2" /> PDF
                    </Button>
                    <Button onClick={handleExportExcel} size="sm" variant="outline" className="text-green-600 border-green-600 hover:bg-green-50">
                        <FileSpreadsheet className="w-4 h-4 mr-2" /> Layout
                    </Button>
                    <Button onClick={handleExportData} size="sm" variant="outline" className="text-teal-600 border-teal-600 hover:bg-teal-50">
                        <FileDown className="w-4 h-4 mr-2" /> Data
                    </Button>
                    {activeTab === 'printed' && (
                        <Button onClick={handleMoveToPending} size="sm" variant="outline" className="text-orange-600 border-orange-600 hover:bg-orange-50">
                            <RefreshCcw className="w-4 h-4 mr-2" /> Revert
                        </Button>
                    )}
                    {canDelete && (
                        <>
                            <Button variant="destructive" size="sm" onClick={handleDeleteSelected} disabled={selectedRows.length === 0}>
                                <Trash2 className="w-4 h-4 mr-2" /> Del Selected
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-500" onClick={handleDeleteAll}>
                                Clear Query
                            </Button>
                        </>
                    )}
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
                                <TableHead className="w-[40px]"></TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="SKU"
                                        activeFilter={columnFilters['sku']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, sku: filter }));
                                            setPage(1);
                                        }}
                                    />
                                    <div
                                        className="flex items-center gap-1 cursor-pointer hover:text-blue-600 mt-1 justify-center"
                                        onClick={() => onSort('sku')}
                                    >
                                        <span className="text-xs font-semibold">Sort</span>
                                        {sortColumn === 'sku' ? (
                                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                        ) : <ArrowUpDown className="w-3 h-3 text-gray-400" />}
                                    </div>
                                </TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="Product Name"
                                        activeFilter={columnFilters['product_name']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, product_name: filter }));
                                            setPage(1);
                                        }}
                                    />
                                    <div
                                        className="flex items-center gap-1 cursor-pointer hover:text-blue-600 mt-1 justify-center"
                                        onClick={() => onSort('product_name')}
                                    >
                                        <span className="text-xs font-semibold">Sort</span>
                                        {sortColumn === 'product_name' ? (
                                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                        ) : <ArrowUpDown className="w-3 h-3 text-gray-400" />}
                                    </div>
                                </TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="Group"
                                        activeFilter={columnFilters['product_group']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, product_group: filter }));
                                            setPage(1);
                                        }}
                                    />
                                    <div
                                        className="flex items-center gap-1 cursor-pointer hover:text-blue-600 mt-1 justify-center"
                                        onClick={() => onSort('product_group')}
                                    >
                                        <span className="text-xs font-semibold">Sort</span>
                                        {sortColumn === 'product_group' ? (
                                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                        ) : <ArrowUpDown className="w-3 h-3 text-gray-400" />}
                                    </div>
                                </TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="Lot No"
                                        activeFilter={columnFilters['lot_no']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, lot_no: filter }));
                                            setPage(1);
                                        }}
                                    />
                                </TableHead>
                                <TableHead>Warehouse</TableHead>
                                <TableHead>Note / Sheet</TableHead>
                                <TableHead>Import Date</TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="Stock"
                                        type="number"
                                        activeFilter={columnFilters['stock_qty']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, stock_qty: filter }));
                                            setPage(1);
                                        }}
                                    />
                                </TableHead>
                                <TableHead>
                                    <ColumnFilter
                                        title="Print Qty"
                                        type="number"
                                        activeFilter={columnFilters['print_qty']}
                                        onApply={(filter) => {
                                            setColumnFilters(prev => ({ ...prev, print_qty: filter }));
                                            setPage(1);
                                        }}
                                    />
                                </TableHead>
                                <TableHead>Info</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8">Loading...</TableCell>
                                </TableRow>
                            ) : products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">No products found.</TableCell>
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
                                        <TableCell>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditProduct(product)}>
                                                <Pencil className="w-3 h-3 text-gray-500" />
                                            </Button>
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
                                            {product.warehouse && <Badge variant="secondary" className="text-xs">{product.warehouse}</Badge>}
                                        </TableCell>
                                        <TableCell className="text-xs text-gray-500 max-w-[150px] truncate" title={product.note}>
                                            {product.note}
                                        </TableCell>
                                        <TableCell className="text-xs text-gray-500">
                                            {product.created_at ? new Date(product.created_at).toLocaleString('vi-VN') : '-'}
                                        </TableCell>
                                        <TableCell>{product.stock_qty || 0}</TableCell>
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
