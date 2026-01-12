import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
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
    Trash2, Plus, LayoutList, History, Search,
    FileSpreadsheet, Key, Calendar, Clock,
    ArrowLeft, Upload, Settings
} from "lucide-react";

// Libs
import jsPDF from 'jspdf';
import ExcelJS from 'exceljs';
import QRCode from "qrcode";
import { QRParser } from "@/utils/QRParser"; // V2 Parser

// Components & Types
import { ProductImportDialog } from "@/components/printing/ProductImportDialog";
import { ProductFormDialog } from "@/components/printing/ProductFormDialog";
import { PrintLayoutXPrinter } from "@/components/printing/PrintLayoutXPrinter";
import { PrintingFilters, PrintingTable } from "./PrintingHelpers";
import { Product, QRConfig } from "@/types/printing";

const CUSTOM_TEMPLATE_UI = {
    id: 'custom',
    name: 'Custom Size',
    label_width: 50,
    label_height: 50,
    paper_width: '105mm',
    is_system: true,
    margin_top: 0,
    margin_bottom: 0,
    separator: '|',
    content_fields: [] as string[],
    display_fields: [] as string[]
};

export default function BulkQrPrintingPage() {
    const navigate = useNavigate();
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

    const handlePortalLogout = () => {
        setIsAuthorized(false);
        sessionStorage.removeItem('print_portal_authorized');
        setPortalCode("");
        toast({ title: "Logged Out", description: "You have exited the Print Portal." });
    };

    // --- GUN SCANNER SUPPORT (Desktop) ---
    const handleDesktopScan = async (decodedText: string) => {
        if (!userRef.current) return;
        toast({ title: "Processing Scan...", description: decodedText });

        try {
            const parsed = QRParser.parse(decodedText);
            const warehouse = localStorage.getItem('selected_warehouse') || 'KHO_TONG';

            // 1. Master Data Lookup
            if (parsed.metadata?.search_key) {
                const { data: masterData } = await supabase
                    .from('master_products')
                    .select('product_code')
                    .eq('search_key', parsed.metadata.search_key)
                    .maybeSingle();

                if (masterData) {
                    parsed.sku = masterData.product_code;
                } else {
                    toast({
                        title: "Unknown Product",
                        description: `Search Key "${parsed.metadata.search_key}" not found. Using as SKU.`,
                        variant: "destructive"
                    });
                    parsed.sku = parsed.metadata.search_key;
                    parsed.note = `Unknown: ${parsed.metadata.search_key}`;
                }
            }

            // 2. Upsert to Printing Queue
            const productToSave: Partial<Product> = {
                sku: parsed.sku,
                product_name: parsed.product_name,
                lot_no: parsed.lot_no,
                stock_qty: parsed.quantity || 1, // Default 1 if not in QR
                unit: parsed.unit,
                warehouse: warehouse,
                note: parsed.note || 'Desktop Scan',
                status: 'pending',
                updated_at: new Date().toISOString()
            };

            const { data, error } = await supabase
                .from('printing_products')
                .upsert({
                    sku: productToSave.sku,
                    lot_no: productToSave.lot_no,
                    warehouse: warehouse,
                    ...productToSave
                })
                .select()
                .single();

            if (error) throw error;

            // 3. Log to History (Stocktake)
            await supabase.from('scan_history').insert({
                user_id: userRef.current.id,
                warehouse: warehouse,
                sku: productToSave.sku,
                product_name: productToSave.product_name,
                lot_no: productToSave.lot_no,
                scan_qty: productToSave.stock_qty,
                note: productToSave.note,
                raw_content: decodedText
            });

            toast({
                title: "Scan Saved",
                description: `${productToSave.sku} / ${productToSave.lot_no} (${productToSave.stock_qty})`,
                className: "bg-green-100 border-green-400 text-green-800"
            });

            // Trigger Refresh?
            // window.location.reload(); // Too aggressive
            // For now, rely on user refreshing table manually if needed, or if live subscription exists.

        } catch (e: any) {
            console.error("Scan Error", e);
            toast({ title: "Scan Failed", description: e.message, variant: "destructive" });
        }
    };

    useEffect(() => {
        let buffer = "";
        let lastKeyTime = Date.now();

        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

            const now = Date.now();
            if (now - lastKeyTime > 100) {
                if (buffer.length > 0 && e.key !== 'Enter') buffer = "";
            }
            lastKeyTime = now;

            if (e.key === 'Enter') {
                if (buffer.length > 0) {
                    handleDesktopScan(buffer);
                    buffer = "";
                }
            } else if (e.key.length === 1) {
                buffer += e.key;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);


    // Template Functions
    const loadTemplates = async () => {
        const { data, error } = await supabase.from('printing_templates').select('*').order('created_at', { ascending: false });
        if (error) {
            console.error("Error loading templates:", error);
            toast({ title: "Failed to load templates", description: error.message, variant: "destructive" });
        }
        if (data) {
            setCustomTemplates(data);
        }
    };

    const handleSaveTemplate = async () => {
        if (!templateName.trim()) {
            toast({ title: "Enter a name", variant: "destructive" });
            return;
        }
        setIsSavingTemplate(true);
        try {
            // Flatten config for storage if needed, or store as JSON. Assuming 'config' column is JSONB.
            // Based on usage: t.labelWidth etc, it seems the row has these flat?
            // "t.labelWidth" usage implies the template object Itself has these props.
            // Let's check how they are used: "t.labelWidth".
            // So the DB columns likely match the QRConfig keys OR there is a 'config' json column and we unpack it?
            // The code uses: t.labelWidth, t.paperWidth...
            // So let's save as flat columns or verify schema?
            // Given "t.config" isn't used in the selector map, but "t.labelWidth" is.
            // I'll assume the table has columns for these.
            // WAIT, looking at line 1412 in previous view: `labelWidth: t.labelWidth`.
            // So `qr_templates` has columns: labelWidth, labelHeight, paperWidth, margin_top, margin_bottom, separator, content_fields, display_fields.

            const payload = {
                name: templateName,
                label_width: qrConfig.labelWidth,
                label_height: qrConfig.labelHeight,
                paper_width: qrConfig.paperWidth,
                margin_top: qrConfig.marginTop,
                margin_bottom: qrConfig.marginBottom,
                separator: qrConfig.separator,
                content_fields: qrConfig.contentFields,
                display_fields: qrConfig.displayFields,
                is_system: false
            };

            const { error } = await supabase.from('printing_templates').insert(payload);
            if (error) throw error;
            toast({ title: "Template saved" });
            setTemplateName("");
            loadTemplates();
        } catch (e: any) {
            toast({ title: "Error saving", description: e.message, variant: "destructive" });
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleUpdateTemplate = async () => {
        if (!selectedTemplateId || selectedTemplateId === 'custom') return;
        setIsSavingTemplate(true);
        try {
            const payload = {
                label_width: qrConfig.labelWidth,
                label_height: qrConfig.labelHeight,
                paper_width: qrConfig.paperWidth,
                margin_top: qrConfig.marginTop,
                margin_bottom: qrConfig.marginBottom,
                separator: qrConfig.separator,
                content_fields: qrConfig.contentFields,
                display_fields: qrConfig.displayFields
            };
            const { error } = await supabase.from('printing_templates').update(payload).eq('id', selectedTemplateId);
            if (error) throw error;
            toast({ title: "Template updated" });
            loadTemplates();
        } catch (e: any) {
            toast({ title: "Error updating", description: e.message, variant: "destructive" });
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm("Delete this template?")) return;
        const { error } = await supabase.from('printing_templates').delete().eq('id', id);
        if (error) {
            toast({ title: "Error deleting", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Template deleted" });
            loadTemplates();
            if (selectedTemplateId === id) setSelectedTemplateId('custom');
        }
    };

    const allTemplates = [CUSTOM_TEMPLATE_UI, ...customTemplates];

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
    const [selectedGroup, setSelectedGroup] = useState<string>("all");
    const [productGroups, setProductGroups] = useState<string[]>([]);

    const [selectedLot, setSelectedLot] = useState<string>("all");
    const [lotNos, setLotNos] = useState<string[]>([]);

    const [selectedNote, setSelectedNote] = useState<string>("all");
    const [notes, setNotes] = useState<string[]>([]);

    // Quantity Filter
    const [zeroQtyFilter, setZeroQtyFilter] = useState<string>("all"); // all, print_0, stock_0

    const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");
    const [warehouses, setWarehouses] = useState<string[]>([]);
    const [fromDate, setFromDate] = useState<string>("");
    const [toDate, setToDate] = useState<string>("");

    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [selectedRows, setSelectedRows] = useState<string[]>([]); // Array of IDs
    const [columnFilters, setColumnFilters] = useState<Record<string, FilterValue | null>>({});
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [pageSize, setPageSize] = useState(100);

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



    const handlePageSizeChange = (newPageSize: number) => {
        setPageSize(newPageSize);
        setPage(1); // Reset to page 1 when changing size to avoid empty views
    };

    const loadFiltersRpc = async () => {
        try {
            const { data, error } = await supabase.rpc('get_printing_table_filters');
            if (error) {
                console.warn("RPC loadFilters failed, trying fallback...", error);
                return false;
            }
            if (data) {
                const filters = data as any;
                // Check if we got valid arrays, otherwise use fallback
                // Also check if they are suspiciously empty (all empty) while we likely have data
                // If all main filters are empty, assume RPC is stale/broken and force fallback
                const isEmpty = (arr: any[]) => !Array.isArray(arr) || arr.length === 0;

                if (isEmpty(filters.product_groups) && isEmpty(filters.lots) && isEmpty(filters.warehouses) && isEmpty(filters.notes)) {
                    console.warn("RPC returned empty filters, using fallback");
                    return false;
                }

                if (!Array.isArray(filters.product_groups) || !Array.isArray(filters.lots)) {
                    return false;
                }

                setProductGroups(filters.product_groups.map(String));
                setLotNos(filters.lots.map(String));
                setWarehouses(filters.warehouses.map(String));
                setNotes(filters.notes.map(String));
                return true;
            }
            return false;
        } catch (e) {
            console.error("RPC Error", e);
            return false;
        }
    };

    const loadFilters = async () => {
        // Try RPC first for performance
        const success = await loadFiltersRpc();
        if (!success) {
            // Fallback (paginated) to ensure we get ALL values if RPC fails
            await loadFiltersManualFallback();
        }
    };

    // Helper to fetch all distinct values with pagination (Robust & Logged)
    const fetchDistinctValues = async (column: string) => {
        let allValues: any[] = [];
        let from = 0;
        const step = 1000;
        let hasMore = true;

        // console.log(`Fetching distinct values for ${column}...`);

        while (hasMore) {
            // Order by ID for stable pagination
            const { data, error } = await supabase
                .from('printing_products')
                .select(`${column}, id`)
                .order('id', { ascending: true })
                .range(from, from + step - 1);

            if (error) {
                console.error(`Failed to fetch ${column}`, error);
                break;
            }

            if (data && data.length > 0) {
                // Robust extraction: Handle potentially nested objects or different casing (though Postgres is lowercase)
                const values = data.map((item: any) => {
                    const val = item[column];
                    if (val === null || val === undefined || val === '') return null;
                    return String(val).trim();
                }).filter(Boolean);

                allValues = [...allValues, ...values];

                if (data.length < step) hasMore = false;
                else from += step;
            } else {
                hasMore = false;
            }
        }
        const uniqueValues = Array.from(new Set(allValues)).sort();
        console.log(`Fetched ${uniqueValues.length} distinct values for ${column}`, uniqueValues);
        return uniqueValues;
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

    const abortControllerRef = useRef<AbortController | null>(null);

    // Load products
    const loadProducts = async () => {
        // Cancel previous request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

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

            // Search - Only if valid string
            if (searchTerm && searchTerm.trim()) {
                const term = searchTerm.trim();
                query = query.or(`product_name.ilike.%${term}%,sku.ilike.%${term}%`);
            }

            if (selectedGroup && selectedGroup !== 'all') {
                query = query.eq('product_group', selectedGroup);
            }
            if (selectedLot && selectedLot !== 'all') {
                query = query.eq('lot_no', selectedLot);
            }
            if (selectedWarehouse && selectedWarehouse !== 'all') {
                query = query.eq('warehouse', selectedWarehouse);
            }
            if (selectedNote && selectedNote !== 'all') {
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

                // Allow empty value if operator is an emptiness check
                const isNullCheck = operator === 'is_empty' || operator === 'is_not_empty';
                if (!value && !isNullCheck) return;

                switch (operator) {
                    case 'eq': query = query.eq(key, value); break;
                    case 'neq': query = query.neq(key, value); break;
                    case 'gt': query = query.gt(key, value); break;
                    case 'gte': query = query.gte(key, value); break;
                    case 'lt': query = query.lt(key, value); break;
                    case 'lte': query = query.lte(key, value); break;
                    case 'ilike': query = query.ilike(key, `%${value}%`); break;
                    case 'is_empty':
                        // Empty usually implies NULL or Empty String for text
                        query = query.or(`${key}.is.null,${key}.eq.`);
                        break;
                    case 'is_not_empty':
                        // Not empty implies NOT (NULL OR Empty String) => NOT NULL AND neq ''
                        query = query.not(key, 'is', null).neq(key, '');
                        break;
                }
            });

            // Pagination
            query = query.range((page - 1) * pageSize, page * pageSize - 1);

            // Attach Signal
            const { data, error, count } = await query.abortSignal(controller.signal);

            if (error) {
                if (error.code === 'ABORTED' || controller.signal.aborted) {
                    console.log("Request aborted");
                    return;
                }
                throw error;
            }

            setProducts(data || []);
            setTotalCount(count || 0);
            setProducts(data || []);
            setTotalCount(count || 0);
        } catch (e: any) {
            if (e.name === 'AbortError' || e.code === 20 || e.message === 'The user aborted a request.') {
                // Ignore abort errors
                return;
            }
            console.error("Load Products Error:", e);
            toast({
                title: "Error loading products",
                description: `Code: ${e.code} | Msg: ${typeof e.message === 'object' ? JSON.stringify(e.message) : e.message} | Details: ${e.details || ''} | RAW: ${JSON.stringify(e)}`,
                variant: "destructive"
            });
        } finally {
            if (abortControllerRef.current === controller) {
                setLoading(false);
            }
        }
    };

    const handleApplyFilter = () => {
        // Always force load, even if page 1
        setPage(1);
        loadProducts(); // Explicitly call to ensure non-auto-trigger changes apply
    };

    // Unified useEffect handles data loading now (see below)

    useEffect(() => {
        // ALWAYS load filters to populate dropdowns, regardless of auth
        loadFilters();
    }, []);

    // ... loadTemplates ...

    // ... handleSaveTemplate ...

    // ... handleUpdateTemplate ...

    // ... handleDeleteTemplate ... 

    // ... allTemplates definition ...

    // REMOVE the old useEffect at line 572 since we merged it above
    useEffect(() => {
        if (isAuthorized) {
            loadTemplates();
        }
    }, [isAuthorized]);

    useEffect(() => {
        if (isAuthorized) {
            loadProducts();
        }
    }, [isAuthorized, searchTerm, selectedGroup, selectedLot, selectedWarehouse, selectedNote, activeTab, fromDate, toDate, zeroQtyFilter, page, pageSize, columnFilters, sortColumn, sortDirection]);

    const handleDeleteAll = async () => {
        // Construct descriptive message
        const isFilterActive = searchTerm || selectedGroup !== 'all' || selectedLot !== 'all' || selectedWarehouse !== 'all' || selectedNote !== 'all' || fromDate || toDate || zeroQtyFilter !== 'all' || Object.values(columnFilters).some(v => !!v);
        const contextMsg = isFilterActive ? "ALL products matching current FILTERS" : `ALL products in the ${activeTab === 'pending' ? 'Pending' : 'History'} list`;

        if (!confirm(`DANGER: This will delete ${contextMsg}.\n\nAre you sure you want to proceed?`)) return;

        let query = supabase.from('printing_products').delete();

        // 1. Tab Status Filter
        if (activeTab === 'pending') {
            query = query.or('status.eq.pending,status.is.null');
        } else {
            query = query.eq('status', 'printed');
        }

        // 2. Reuse all active filters
        if (searchTerm && searchTerm.trim()) {
            const term = searchTerm.trim();
            query = query.or(`product_name.ilike.%${term}%,sku.ilike.%${term}%`);
        }
        if (selectedGroup && selectedGroup !== 'all') query = query.eq('product_group', selectedGroup);
        if (selectedLot && selectedLot !== 'all') query = query.eq('lot_no', selectedLot);
        if (selectedWarehouse && selectedWarehouse !== 'all') query = query.eq('warehouse', selectedWarehouse);
        if (selectedNote && selectedNote !== 'all') query = query.eq('note', selectedNote);

        if (fromDate) {
            const dateCol = activeTab === 'printed' ? 'printed_at' : 'created_at';
            query = query.gte(dateCol, fromDate);
        }
        if (toDate) {
            const dateCol = activeTab === 'printed' ? 'printed_at' : 'created_at';
            query = query.lte(dateCol, toDate + 'T23:59:59');
        }

        if (zeroQtyFilter === 'print_0') {
            query = query.eq('print_qty', 0);
        } else if (zeroQtyFilter === 'stock_0') {
            query = query.or('stock_qty.eq.0,stock_qty.is.null');
        }

        Object.entries(columnFilters).forEach(([key, filter]) => {
            if (!filter) return;
            const { value, operator } = filter;
            const isNullCheck = operator === 'is_empty' || operator === 'is_not_empty';
            if (!value && !isNullCheck) return;

            switch (operator) {
                case 'eq': query = query.eq(key, value); break;
                case 'neq': query = query.neq(key, value); break;
                case 'gt': query = query.gt(key, value); break;
                case 'gte': query = query.gte(key, value); break;
                case 'lt': query = query.lt(key, value); break;
                case 'lte': query = query.lte(key, value); break;
                case 'ilike': query = query.ilike(key, `%${value}%`); break;
                case 'is_empty': query = query.or(`${key}.is.null,${key}.eq.`); break;
                case 'is_not_empty': query = query.not(key, 'is', null).neq(key, ''); break;
            }
        });

        const { error } = await query;
        if (error) {
            toast({ title: "Delete failed", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Products deleted" });
            loadProducts();
            setSelectedItems(new Map());
        }
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setSelectedGroup('all');
        setSelectedLot('all');
        setSelectedWarehouse('all');
        setSelectedNote('all');
        setFromDate('');
        setToDate('');
        setZeroQtyFilter('all');
        toast({ title: "Filters cleared", description: "All search criteria have been reset." });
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

    const handleDeleteOne = async (id: string) => {
        if (!confirm("Are you sure you want to delete this product?")) return;
        const { error } = await supabase.from('printing_products').delete().eq('id', id);
        if (error) {
            toast({ title: "Delete failed", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Product deleted" });
            loadProducts();
            // Remove from selection if it was selected
            if (selectedItems.has(id)) {
                const newSelected = new Map(selectedItems);
                newSelected.delete(id);
                setSelectedItems(newSelected);
            }
        }
    };



    // Helper to get items to print
    const getItemsToProcess = () => {
        let items: Product[] = [];
        if (selectedItems.size > 0) {
            items = Array.from(selectedItems.values());
        } else {
            items = products.filter(p => (p.print_qty || 0) > 0);
        }

        // STRICT REQUIREMENT: Always print in Excel order (import_idx)
        return items.map(p => ({
            ...p,
            print_qty: (p.print_qty && p.print_qty > 0) ? p.print_qty : 1
        })).sort((a, b) => {
            const idxA = a.import_idx ?? Infinity;
            const idxB = b.import_idx ?? Infinity;
            return idxA - idxB;
        });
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

            // Ask user if print was successful to avoid accidental status update on Cancel
            // Delay slightly to ensure print dialog is closed or focused
            setTimeout(async () => {
                if (confirm("Did the labels print successfully? Click OK to mark them as Printed.")) {
                    const printedIds = toPrint.map(p => p.id);
                    try {
                        const now = new Date().toISOString();

                        // 1. Create Log Entries
                        const logs = toPrint.map(p => ({
                            product_id: p.id,
                            sku: p.sku,
                            product_name: p.product_name,
                            print_qty: p.print_qty,
                            printed_by: user ? user.id : null,
                            printed_at: now
                        }));

                        // 2. Insert Logs (Fire & Forget mostly, but we await to be safe)
                        const { error: logError } = await supabase.from('printing_logs').insert(logs);
                        if (logError) console.error("Error creating print logs:", logError);

                        // 3. Update Product Status
                        await supabase.from('printing_products').update({
                            status: 'printed',
                            printed_at: now
                        }).in('id', printedIds);

                        toast({ title: "Items marked as printed", description: "History logs updated." });
                        loadProducts();
                        setSelectedProducts([]);
                        setSelectedItems(new Map());
                    } catch (e) {
                        console.error("Failed to update status", e);
                    }
                } else {
                    setSelectedProducts([]); // Clear print view but keep selection
                }
            }, 500);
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

        const flatItems = toPrint.flatMap(p => Array(p.print_qty || 1).fill(p));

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
            const text = item[field] ? String(item[field]) : '';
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

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Data Export');

        // Define Columns
        worksheet.columns = [
            { header: 'ID', key: 'id', width: 36 },
            { header: 'SKU', key: 'sku', width: 15 },
            { header: 'Product Name', key: 'product_name', width: 30 },
            { header: 'Lot No', key: 'lot_no', width: 15 },
            { header: 'Warehouse', key: 'warehouse', width: 10 },
            { header: 'Stock Qty', key: 'stock_qty', width: 10 },
            { header: 'Print Qty', key: 'print_qty', width: 10 },
            { header: 'Unit', key: 'unit', width: 10 },
            { header: 'Note', key: 'note', width: 20 },
            { header: 'Production Date', key: 'production_date', width: 15 },
            { header: 'Expiry Date', key: 'expiry_date', width: 15 },
            { header: 'Vendor', key: 'vendor', width: 15 },
            { header: 'Origin', key: 'origin', width: 15 },
            { header: 'PO Number', key: 'po_number', width: 15 },
            { header: 'Packaging Spec', key: 'packaging_spec', width: 20 },
            { header: 'Weight', key: 'weight', width: 10 },
            { header: 'Serial No', key: 'serial_no', width: 15 },
            { header: 'Status', key: 'status', width: 10 },
            { header: 'Import Index', key: 'import_idx', width: 10 },
            { header: 'Created At', key: 'created_at', width: 20 },
            { header: 'Printed At', key: 'printed_at', width: 20 },
        ];

        // Add Data
        items.forEach(item => {
            worksheet.addRow({
                id: item.id,
                sku: item.sku,
                product_name: item.product_name,
                lot_no: item.lot_no,
                warehouse: item.warehouse,
                stock_qty: item.stock_qty,
                print_qty: item.print_qty,
                unit: item.unit,
                note: item.note,
                production_date: item.production_date,
                expiry_date: item.expiry_date,
                vendor: item.vendor,
                origin: item.origin,
                po_number: item.po_number,
                packaging_spec: item.packaging_spec,
                weight: item.weight,
                serial_no: item.serial_no,
                status: item.status,
                import_idx: item.import_idx,
                created_at: item.created_at,
                printed_at: item.printed_at
            });
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bulk_print_data_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Data Exported", description: `Exported ${items.length} rows.` });
    };

    const handlePreviewExcel = async () => {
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
        const scale = 3; // Reduced scale from 12->3 for performance
        const canvasW = labelWidth * scale;
        const canvasH = labelHeight * scale;
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d', { alpha: false }); // Optimize for no alpha
        if (!ctx) {
            toast({ title: "Canvas Error", variant: "destructive" });
            return;
        }

        // Cache for generated images
        const imageCache = new Map<string, number>();

        for (let i = 0; i < flatItems.length; i++) {
            const item = flatItems[i];
            const rowIdx = Math.floor(i / cols);
            const colIdx = i % cols;
            const row = worksheet.getRow(rowIdx + 1);
            row.height = labelHeight * 2.83;

            // Generate Unique Key for Cache (Content + Config)
            const qrData = (qrConfig.contentFields || ['sku']).map(f => item[f] ? String(item[f]) : '').join(qrConfig.separator);
            let displayFields = qrConfig.displayFields || [];
            if (displayFields.length === 0) displayFields = ['product_name', 'sku'];

            // Create a signature of the visual content
            const visualKey = qrData + "||" + displayFields.map(f => item[f]).join("|") + "||" + JSON.stringify(qrConfig);

            let imageId: number;

            if (imageCache.has(visualKey)) {
                // CACHE HIT: Reuse existing image
                imageId = imageCache.get(visualKey)!;
            } else {
                // CACHE MISS: Generate new image
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvasW, canvasH);
                ctx.strokeStyle = '#cccccc';
                ctx.lineWidth = 1 * scale;
                ctx.setLineDash([5 * scale, 3 * scale]);
                ctx.strokeRect(0, 0, canvasW, canvasH);
                ctx.setLineDash([]);

                try {
                    const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 600 });
                    const qrImg = await loadImage(qrUrl);
                    const effectiveQrSize = Math.min(canvasW, canvasH) * 0.55;
                    const qrX = (canvasW - effectiveQrSize) / 2;
                    const qrY = canvasH * 0.05;
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(qrImg, qrX, qrY, effectiveQrSize, effectiveQrSize);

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
                            const lines = [];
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
                    const finalImageUrl = canvas.toDataURL('image/png', 0.8); // JPEG-like compression for smaller size
                    imageId = workbook.addImage({ base64: finalImageUrl, extension: 'png' });
                    imageCache.set(visualKey, imageId);
                } catch (error) {
                    console.error("Label Gen Error", error);
                    continue;
                }
            }

            // Always add the image to current cell (reusing ID if cached)
            worksheet.addImage(imageId, {
                tl: { col: colIdx + 0.01, row: rowIdx + 0.01 } as any,
                ext: { width: labelWidth * 3.78 * 0.98, height: labelHeight * 3.78 * 0.98 },
                editAs: 'oneCell'
            });
        }
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `product_list_preview_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast({ title: "Data Exported", description: `Exported ${flatItems.length} labels (Preview Mode).` });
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
            { header: 'Tên sản phẩm', key: 'product_name', width: 30 },
            { header: 'Nhóm', key: 'product_group', width: 20 },
            { header: 'Lot', key: 'lot_no', width: 15 },
            { header: 'Kho', key: 'warehouse', width: 15 },
            { header: 'NSX', key: 'production_date', width: 15 },
            { header: 'HSD', key: 'expiry_date', width: 15 },
            { header: 'Tồn kho', key: 'stock_qty', width: 10 },
            { header: 'Số lượng (In tem)', key: 'print_qty', width: 15 },
            { header: 'Đơn vị', key: 'unit', width: 10 },
            { header: 'Nhà cung cấp', key: 'vendor', width: 20 },
            { header: 'Xuất xứ', key: 'origin', width: 15 },
            { header: 'PO', key: 'po_number', width: 15 },
            { header: 'Quy cách', key: 'packaging_spec', width: 20 },
            { header: 'Cân nặng', key: 'weight', width: 10 },
            { header: 'Serial', key: 'serial_no', width: 15 },
            { header: 'Ghi chú', key: 'note', width: 15 },
            { header: 'Ngày in', key: 'printed_at', width: 20 },
            { header: 'Trạng thái', key: 'status', width: 10 }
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
                po_number: item.po_number,
                packaging_spec: item.packaging_spec,
                weight: item.weight,
                serial_no: item.serial_no,
                note: item.note,
                printed_at: item.printed_at,
                status: item.status
            });
        });

        // Set font for all cells to ensure no font issues with Vietnamese
        worksheet.eachRow((row) => {
            row.font = { name: 'Times New Roman', family: 4, size: 11 };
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

    const updateQty = useCallback((id: string, qty: number) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));

        // Use functional update for selectedItems to ensure we have the latest state
        setSelectedItems(prev => {
            if (!prev.has(id)) return prev;
            const next = new Map(prev);
            const item = next.get(id);
            if (item) {
                next.set(id, { ...item, print_qty: qty });
            }
            return next;
        });
    }, []);

    if (checkingAuth) {
        return <div className="p-10 flex justify-center">Checking Authorization...</div>;
    }

    return (
        <div className="container mx-auto py-6 max-w-[1400px]">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => navigate('/')} className="bg-white border-slate-200">
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Bulk QR Printing</h1>
                        <p className="text-gray-500 mt-1">Manage and print QR codes for production.</p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setShowQrSettings(true)} className="bg-white shadow-sm hover:bg-slate-50">
                        <Settings className="w-4 h-4 mr-2" /> QR Settings
                    </Button>
                    <Button variant="outline" onClick={() => setShowPasswordChange(true)} className="bg-white shadow-sm hover:bg-slate-50">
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
                    <TabsTrigger value="pending" className="rounded-t-md border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-700 data-[state=active]:bg-blue-50 px-6 py-3">
                        Pending Print
                    </TabsTrigger>
                    <TabsTrigger value="printed" className="rounded-t-md border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-700 data-[state=active]:bg-blue-50 px-6 py-3">
                        Printed History
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="mt-4">
                    <PrintingFilters
                        productGroups={productGroups}
                        selectedGroup={selectedGroup}
                        setSelectedGroup={setSelectedGroup}
                        lotNos={lotNos}
                        selectedLot={selectedLot}
                        setSelectedLot={setSelectedLot}
                        warehouses={warehouses}
                        selectedWarehouse={selectedWarehouse}
                        setSelectedWarehouse={setSelectedWarehouse}
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        handleApplyFilter={handleApplyFilter}
                        notes={notes}
                        selectedNote={selectedNote}
                        setSelectedNote={setSelectedNote}
                        stockFilter={zeroQtyFilter}
                        setStockFilter={setZeroQtyFilter}
                        onClear={handleClearFilters}
                    />
                    <PrintingTable
                        products={products}
                        loading={loading}
                        totalCount={totalCount}
                        page={page}
                        setPage={setPage}
                        pageSize={pageSize} setPageSize={handlePageSizeChange}
                        selectedItems={selectedItems}
                        setSelectedItems={setSelectedItems}
                        updateQty={updateQty}
                        handlePrint={handlePrint}
                        handleDownloadPdf={handleDownloadPdf}
                        handleExportExcel={handleExportExcel}
                        handlePreviewExcel={handlePreviewExcel}
                        handleDeleteAll={handleDeleteAll}
                        handleDeleteSelected={handleDeleteSelected}
                        handleDeleteOne={handleDeleteOne}
                        activeTab={activeTab}
                        handleEditProduct={handleEditProduct}
                        canDelete={can.check('bulk_printing.delete') || (!user && isAuthorized)}
                        columnFilters={columnFilters}
                        setColumnFilters={setColumnFilters}
                        sortColumn={sortColumn as keyof Product}
                        sortDirection={sortDirection}
                        onSort={(col) => {
                            if (sortColumn === col) {
                                setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                            } else {
                                setSortColumn(col);
                                setSortDirection('asc');
                            }
                        }}
                    />
                </TabsContent>

                <TabsContent value="printed" className="mt-4">
                    <div className="flex justify-end mb-2">
                        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-md">
                            <Button
                                variant={viewMode === 'list' ? 'default' : 'ghost'}
                                size="sm"
                                className={viewMode === 'list' ? 'bg-white text-black shadow-sm' : 'text-gray-600 hover:text-black hover:bg-slate-50'}
                                onClick={() => setViewMode('list')}
                            >
                                <LayoutList className="w-4 h-4 mr-2" /> List
                            </Button>
                            <Button
                                variant={viewMode === 'batch' ? 'default' : 'ghost'}
                                size="sm"
                                className={viewMode === 'batch' ? 'bg-white text-black shadow-sm' : 'text-gray-600 hover:text-black hover:bg-slate-50'}
                                onClick={() => setViewMode('batch')}
                            >
                                <History className="w-4 h-4 mr-2" /> History (Batch)
                            </Button>
                        </div>
                    </div>

                    {/* Filter Bar */}
                    <PrintingFilters
                        productGroups={productGroups}
                        selectedGroup={selectedGroup}
                        setSelectedGroup={setSelectedGroup}
                        lotNos={lotNos}
                        selectedLot={selectedLot}
                        setSelectedLot={setSelectedLot}
                        warehouses={warehouses}
                        selectedWarehouse={selectedWarehouse}
                        setSelectedWarehouse={setSelectedWarehouse}
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        handleApplyFilter={handleApplyFilter}
                        notes={notes}
                        selectedNote={selectedNote}
                        setSelectedNote={setSelectedNote}
                        onClear={handleClearFilters}
                    // No stock filter for printed history
                    />

                    {/* Table or Batch List */}
                    {viewMode === 'list' ? (
                        <PrintingTable
                            products={products}
                            loading={loading}
                            totalCount={totalCount}
                            page={page}
                            setPage={setPage}
                            pageSize={pageSize} setPageSize={handlePageSizeChange}
                            selectedItems={selectedItems}
                            setSelectedItems={setSelectedItems}
                            updateQty={updateQty}
                            handlePrint={handlePrint}
                            handleDownloadPdf={handleDownloadPdf}
                            handleExportExcel={handleExportExcel}
                            handlePreviewExcel={handlePreviewExcel}
                            handleDeleteAll={handleDeleteAll}
                            handleDeleteSelected={handleDeleteSelected}
                            handleDeleteOne={handleDeleteOne}
                            activeTab={activeTab}
                            handleEditProduct={handleEditProduct}
                            canDelete={can.check('bulk_printing.delete') || (!user && isAuthorized)}
                            columnFilters={columnFilters}
                            setColumnFilters={setColumnFilters}
                            sortColumn={sortColumn as keyof Product}
                            sortDirection={sortDirection}
                            onSort={(col) => {
                                if (sortColumn === col) {
                                    setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                                } else {
                                    setSortColumn(col);
                                    setSortDirection('asc');
                                }
                            }}
                        />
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
                    setSelectedItems(new Map());
                }}
            />
            <ProductFormDialog
                open={showProductForm}
                onOpenChange={setShowProductForm}
                productToEdit={editingProduct}
                onSuccess={() => {
                    loadProducts();
                    loadFilters();
                    setSelectedItems(new Map()); // Clear selection to prevent stale data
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
                                            labelWidth: t.label_width || t.labelWidth,
                                            labelHeight: t.label_height || t.labelHeight,
                                            paperWidth: t.paper_width || t.paperWidth,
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
                                {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date', 'production_date', 'vendor', 'origin', 'unit', 'po_number', 'packaging_spec', 'weight', 'serial_no', 'note'].map(field => (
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
                                {['sku', 'lot_no', 'product_name', 'stock_qty', 'expiry_date', 'production_date', 'vendor', 'origin', 'unit', 'po_number', 'packaging_spec', 'weight', 'serial_no', 'note'].map(field => (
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
    );
}
