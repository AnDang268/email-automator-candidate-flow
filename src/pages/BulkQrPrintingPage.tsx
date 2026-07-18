import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

// Icons
import {
    Plus, History,
    Key,
    Upload, Settings as SettingsIcon, Loader2, Box, Trash2, AlertTriangle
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
import { LiveLabelPreview } from "@/components/printing/LiveLabelPreview";
import { FilterValue } from "@/components/ui/column-filter";
import { PageHeader } from "@/components/ui/responsive-layout";
import { PrintHistoryDialog } from "@/components/printing/PrintHistoryDialog";
import { MisaProductPickerDialog } from "@/components/printing/MisaProductPickerDialog";


export default function BulkQrPrintingPage() {
    const { t, i18n } = useTranslation();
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
    const [portalCodeInput, setPortalCodeInput] = useState("");
    const [verifyingCode, setVerifyingCode] = useState(false);

    // Portal Settings
    const [showPasswordChange, setShowPasswordChange] = useState(false);
    const [newPortalCode, setNewPortalCode] = useState("");

    // Sorting State
    const [sortColumn, setSortColumn] = useState<string>('import_idx');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // Selection State (Persistent Set of IDs)
    const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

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
        toast({ title: t('printing.logoutWarehouse') });
    };

    const handleVerifyPortal = async () => {
        if (!portalCodeInput) return;
        setVerifyingCode(true);
        try {
            const { data, error } = await supabase.rpc('verify_print_portal_code', {
                input_code: portalCodeInput
            });

            if (error) throw error;
            
            if (data === true) {
                setIsAuthorized(true);
                sessionStorage.setItem('print_portal_authorized', 'true');
                toast({ title: t('printing.authSuccess') });
            } else {
                toast({ title: t('printing.authFailed'), variant: "destructive" });
            }
        } catch (err: any) {
            toast({ title: t('printing.authError'), description: err.message, variant: "destructive" });
        } finally {
            setVerifyingCode(false);
        }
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

    const [themeConfig, setThemeConfig] = useState<any>(() => {
        try {
            const stored = localStorage.getItem("bod-report-theme-config");
            return stored ? JSON.parse(stored) : { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
        } catch {
            return { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
        }
    });

    useEffect(() => {
        const handleThemeChange = (e: Event) => {
            const customEvent = e as CustomEvent;
            if (customEvent.detail) {
                setThemeConfig(customEvent.detail);
            }
        };
        window.addEventListener("bod-theme-changed", handleThemeChange);
        return () => window.removeEventListener("bod-theme-changed", handleThemeChange);
    }, []);

    const radii: Record<string, string> = {
        "Sắc cạnh": "0px",
        "Hơi bo": "6px",
        "Mặc định": "12px",
        "Bo nhiều": "24px"
    };

    const colors: Record<string, { primary: string; gradient: string }> = {
        "Đỏ Kiên Thành Tín": { primary: "0 100% 31%", gradient: "linear-gradient(135deg, #990000 0%, #660000 100%)" },
        "Xám tối giản": { primary: "215 25% 27%", gradient: "linear-gradient(135deg, #334155 0%, #1e293b 100%)" },
        "Xanh lam": { primary: "220 79% 15%", gradient: "linear-gradient(135deg, #0f1b3d 0%, #0a1026 100%)" },
        "Xanh lục bảo": { primary: "161 94% 20%", gradient: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)" },
        "Xanh chàm": { primary: "243 75% 30%", gradient: "linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)" }
    };

    const themeRadius = radii[themeConfig.borderRadius] || radii["Mặc định"];
    const colorScheme = colors[themeConfig.primaryColor] || colors["Xanh lam"];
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
    const [pageSize] = useState(100);
    const [showHistory, setShowHistory] = useState(false);
    const [showMisaPicker, setShowMisaPicker] = useState(false);
    const [templates, setTemplates] = useState<any[]>([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("custom");
    const [isSavingTemplate, setIsSavingTemplate] = useState(false);
    const [templateNameInput, setTemplateNameInput] = useState("");
    const [showSaveAsDialog, setShowSaveAsDialog] = useState(false);

    const [showQrSettings, setShowQrSettings] = useState(false);
    const [qrConfig, setQrConfig] = useState<QRConfig>(() => {
        const saved = localStorage.getItem('qr_config_v3');
        if (saved) {
            try { 
                const parsed = JSON.parse(saved); 
                return {
                    ...parsed,
                    displayTextFontSize: parsed.displayTextFontSize || 9
                };
            } catch (e) { console.error(e); }
        }
        return {
            contentFields: ['sku', 'lot_no'],
            displayFields: ['product_name'],
            separator: '|',
            marginTop: 0,
            marginBottom: 0,
            labelHeight: 50,
            labelWidth: 50,
            paperWidth: '105mm',
            horizontalGap: 0,
            verticalGap: 2,
            qrSize: 28,
            verticalAlign: 'center',
            textAlign: 'center',
            fontSizeScale: 1.0,
            maxLines: 2,
            displayTextFontSize: 9
        };
    });

    useEffect(() => { localStorage.setItem('qr_config_v3', JSON.stringify(qrConfig)); }, [qrConfig]);

    const [showProductForm, setShowProductForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null);

    const handleEditProduct = useCallback((product: any) => {
        setEditingProduct(product);
        setShowProductForm(true);
    }, []);

    const PRODUCT_FIELDS = [
        { label: 'SKU', value: 'sku' },
        { label: 'Name', value: 'product_name' },
        { label: 'Group', value: 'product_group' },
        { label: 'Lot No', value: 'lot_no' },
        { label: 'Warehouse', value: 'warehouse' },
        { label: 'Stock Qty', value: 'stock_qty' },
        { label: 'Weight', value: 'weight' },
        { label: 'Unit', value: 'unit' },
        { label: 'Note/Sheet', value: 'note' },
        { label: 'Expiry', value: 'expiry_date' },
        { label: 'Production', value: 'production_date' },
        { label: 'Vendor', value: 'vendor' },
        { label: 'Origin', value: 'origin' },
        { label: 'PO Number', value: 'po_number' },
        { label: 'Pkg Spec', value: 'packaging_spec' },
        { label: 'Serial No', value: 'serial_no' }
    ];

    const toggleField = (type: 'content' | 'display', field: string) => {
        setQrConfig(prev => {
            const list = type === 'content' ? prev.contentFields : prev.displayFields;
            const newList = list.includes(field) ? list.filter(f => f !== field) : [...list, field];
            return type === 'content' ? { ...prev, contentFields: newList } : { ...prev, displayFields: newList };
        });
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

    const fetchTemplates = useCallback(async () => {
        const { data, error } = await supabase.from('printing_templates').select('*').order('is_system', { ascending: false }).order('name');
        if (error) console.error("Error fetching templates:", error);
        else setTemplates(data || []);
    }, []);

    const handleApplyTemplate = (templateId: string) => {
        setSelectedTemplateId(templateId);
        if (templateId === "custom") return;
        
        const template = templates.find(t => t.id === templateId);
        if (template) {
            setQrConfig({
                contentFields: template.content_fields || ['sku', 'lot_no'],
                displayFields: template.display_fields || ['product_name'],
                separator: template.separator || '|',
                marginTop: template.margin_top || 0,
                marginBottom: template.margin_bottom || 0,
                labelHeight: template.label_height || 50,
                labelWidth: template.label_width || 50,
                paperWidth: template.paper_width || '105mm',
                horizontalGap: template.horizontal_gap || 0,
                verticalGap: template.vertical_gap || 2,
                qrSize: template.qr_size || 28,
                verticalAlign: template.vertical_align || 'center',
                textAlign: template.text_align || 'center',
                fontSizeScale: Number(template.font_size_scale) || 1.0,
                maxLines: template.max_lines || 2,
                displayTextFontSize: template.display_text_font_size || 9
            });
        }
    };

    const handleApplyTemplateFromHistory = (templateName: string, labelWidth: number, labelHeight: number) => {
        const found = templates.find(t => t.name === templateName) || 
                      templates.find(t => t.label_width === labelWidth && t.label_height === labelHeight);
        
        if (found) {
            handleApplyTemplate(found.id);
            toast({
                title: "Áp dụng mẫu in thành công",
                description: `Đã tự động cấu hình sang mẫu: ${found.name} (${labelWidth}x${labelHeight}mm)`,
            });
        } else {
            setSelectedTemplateId("custom");
            setQrConfig(prev => ({
                ...prev,
                labelWidth,
                labelHeight,
            }));
            toast({
                title: "Thiết lập kích thước in",
                description: `Mẫu "${templateName}" không còn tồn tại, đã chuyển sang kích thước tự cấu hình: ${labelWidth}x${labelHeight}mm`,
            });
        }
    };

    const handleSaveTemplate = async (isUpdate = false) => {
        const name = isUpdate ? templates.find(t => t.id === selectedTemplateId)?.name : templateNameInput;
        if (!name) return;

        setIsSavingTemplate(true);
        try {
            const templateData = {
                name,
                label_width: qrConfig.labelWidth,
                label_height: qrConfig.labelHeight,
                paper_width: qrConfig.paperWidth,
                content_fields: qrConfig.contentFields,
                display_fields: qrConfig.displayFields,
                margin_top: qrConfig.marginTop,
                margin_bottom: qrConfig.marginBottom,
                separator: qrConfig.separator,
                horizontal_gap: qrConfig.horizontalGap,
                vertical_gap: qrConfig.verticalGap,
                qr_size: qrConfig.qrSize,
                vertical_align: qrConfig.verticalAlign,
                text_align: qrConfig.textAlign,
                font_size_scale: qrConfig.fontSizeScale,
                max_lines: qrConfig.maxLines,
                display_text_font_size: qrConfig.displayTextFontSize || 9,
                is_system: false
            };

            let res;
            if (isUpdate && selectedTemplateId !== "custom") {
                res = await supabase.from('printing_templates').update(templateData).eq('id', selectedTemplateId);
            } else {
                res = await supabase.from('printing_templates').insert([templateData]).select();
            }

            if (res.error) throw res.error;

            toast({ title: isUpdate ? t('printing.templateUpdated') : t('printing.templateSavedNew') });
            fetchTemplates();
            setShowSaveAsDialog(false);
            setTemplateNameInput("");
            if (res.data && res.data[0]) setSelectedTemplateId(res.data[0].id);
        } catch (err: any) {
            toast({ title: t('printing.templateSaveError'), description: err.message, variant: "destructive" });
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleDeleteTemplate = async () => {
        if (selectedTemplateId === "custom") return;
        const template = templates.find(t => t.id === selectedTemplateId);
        if (template?.is_system) return toast({ title: t('printing.cannotDeleteSystemTemplate'), variant: "destructive" });

        if (!confirm(t('printing.confirmDeleteTemplate', { name: template?.name }))) return;

        try {
            const { error } = await supabase.from('printing_templates').delete().eq('id', selectedTemplateId);
            if (error) throw error;
            toast({ title: t('printing.templateDeleted') });
            setSelectedTemplateId("custom");
            fetchTemplates();
        } catch (err: any) {
            toast({ title: t('printing.templateDeleteError'), description: err.message, variant: "destructive" });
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

    useEffect(() => { 
        loadFilters(); 
        fetchTemplates();
    }, [fetchTemplates]);

    useEffect(() => {
        if (isAuthorized) loadProducts();
    }, [isAuthorized, searchTerm, selectedGroup, selectedLot, selectedWarehouse, selectedNote, activeTab, fromDate, toDate, zeroQtyFilter, page, pageSize, columnFilters, sortColumn, sortDirection]);

    const handleDeleteAll = async () => {
        if (!confirm("Delete all filtered items?")) return;
        let query = supabase.from('printing_products').delete();
        if (activeTab === 'pending') query = query.or('status.eq.pending,status.is.null');
        else query = query.eq('status', 'printed');
        const { error } = await query;
        if (!error) { toast({ title: "Deleted All" }); loadProducts(); setSelectedItems(new Set()); }
    };

    const handleClearFilters = () => {
        setSearchTerm(''); setSelectedGroup('all'); setSelectedLot('all'); setSelectedWarehouse('all'); setSelectedNote('all'); setFromDate(''); setToDate(''); setZeroQtyFilter('all'); setPage(1);
    };

    const handleDeleteSelected = async () => {
        if (selectedItems.size === 0) return;
        const { error } = await supabase.from('printing_products').delete().in('id', Array.from(selectedItems));
        if (!error) { loadProducts(); setSelectedItems(new Set()); }
    };

    const handleDeleteOne = useCallback(async (id: string) => {
        const { error } = await supabase.from('printing_products').delete().eq('id', id);
        if (!error) {
            loadProducts();
            setSelectedItems(prev => {
                if (!prev.has(id)) return prev;
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    }, [loadProducts]);

    const handlePrint = async () => {
        setLoading(true);
        try {
            let toPrint: any[] = [];
            if (selectedItems.size > 0) {
                // Fetch fresh data for selected IDs to avoid stale info
                const { data, error } = await supabase
                    .from('printing_products')
                    .select('*')
                    .in('id', Array.from(selectedItems));
                if (error) throw error;
                toPrint = (data || []).map(p => ({ ...p, print_qty: p.print_qty || 1 }));
            } else {
                // If nothing selected, use printed products on current page with qty > 0
                toPrint = products.filter(p => (p.print_qty || 0) > 0).map(p => ({ ...p, print_qty: p.print_qty || 1 }));
            }

            if (toPrint.length === 0) {
                toast({ title: "Nothing selected to print", variant: "destructive" });
                return;
            }

            setSelectedProducts(toPrint);
            
            // Short delay to allow portal to render
            setTimeout(() => {
                window.print();
                setTimeout(async () => {
                    if (confirm("Confirm print success? Items will be moved to 'Printed' tab.")) {
                        const now = new Date().toISOString();
                        const templateName = templates.find(t => t.id === selectedTemplateId)?.name || 'Custom';
                        await supabase.from('printing_products').update({ status: 'printed', printed_at: now }).in('id', toPrint.map(p => p.id));
                        await supabase.from('printing_logs').insert(toPrint.map(p => ({ 
                            product_id: p.id, 
                            sku: p.sku, 
                            product_name: p.product_name, 
                            print_qty: p.print_qty, 
                            printed_at: now,
                            template_name: templateName,
                            label_width: qrConfig.labelWidth,
                            label_height: qrConfig.labelHeight
                        })));
                        loadProducts(); 
                        setSelectedProducts([]); 
                        setSelectedItems(new Set());
                    } else {
                        setSelectedProducts([]);
                    }
                }, 500);
            }, 500);
        } catch (e: any) {
            console.error(e);
            toast({ title: "Print Error", description: e.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const getItemsToProcess = async () => {
        let idsToFetch: string[] = [];
        if (selectedItems.size > 0) {
            idsToFetch = Array.from(selectedItems);
        } else {
            // Even if nothing is selected via checkbox, we use the items on current page with qty > 0
            // but we fetch their LATEST data from DB to avoid staleness.
            idsToFetch = products.filter(p => (p.print_qty || 0) > 0).map(p => p.id);
        }

        if (idsToFetch.length === 0) return [];

        const { data, error } = await supabase
            .from('printing_products')
            .select('*')
            .in('id', idsToFetch);
        
        if (error) throw error;
        return (data || []).map(p => ({ ...p, print_qty: p.print_qty || 1 }));
    };

    const handleDownloadPdf = async () => {
        const rawItems = await getItemsToProcess();
        const items = rawItems.flatMap(p => Array(p.print_qty).fill(p));
        if (items.length === 0) return;
        
        // PDF format: [width, height] in mm
        const labelWidth = qrConfig.labelWidth || 50;
        const labelHeight = qrConfig.labelHeight || 50;
        
        const doc = new jsPDF({ 
            orientation: 'p',
            unit: 'mm',
            format: [labelWidth, labelHeight]
        });

        toast({
            title: "Đang tạo file PDF",
            description: "Đang tải font chữ Unicode tiếng Việt và tạo nhãn...",
        });

        try {
            // Load custom Roboto Regular Unicode font from stable jsDelivr Google Fonts CDN
            const fontResponse = await fetch("https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/roboto/static/Roboto-Regular.ttf");
            if (fontResponse.ok) {
                const blob = await fontResponse.blob();
                await new Promise<void>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        try {
                            const base64data = (reader.result as string).split(',')[1];
                            doc.addFileToVFS("Roboto-Regular.ttf", base64data);
                            doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
                            doc.setFont("Roboto");
                            resolve();
                        } catch (err) {
                            reject(err);
                        }
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            }
        } catch (fontErr) {
            console.warn("Không thể tải font Unicode, chuyển sang font mặc định", fontErr);
        }

        const qrSize = Math.max(12, Math.min(qrConfig.qrSize || 28, labelHeight - (qrConfig.marginTop || 0) - (qrConfig.marginBottom || 0) - 7));
        const qrX = (labelWidth - qrSize) / 2;
        const mt = qrConfig.marginTop || 0;
        const mb = qrConfig.marginBottom || 0;

        for (let i = 0; i < items.length; i++) {
            if (i > 0) doc.addPage([labelWidth, labelHeight], 'p');
            
            // Set font if Roboto is successfully loaded, else fallback to Helvetica
            if (doc.getFontList().Roboto) {
                doc.setFont("Roboto", "normal");
            } else {
                doc.setFont("helvetica", "normal");
            }

            // Build QR Value as separated string based on selected fields
            const qrData = (qrConfig.contentFields || ['sku', 'lot_no'])
                .map(f => items[i][f as keyof Product] ? String(items[i][f as keyof Product]) : '')
                .join(qrConfig.separator || '|');
            
            const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 200 });
            const qrY = 2 + mt;
            
            doc.addImage(qrUrl, 'PNG', qrX, qrY, qrSize, qrSize);
            
            // Text Area below QR
            const fs = qrConfig.displayTextFontSize || 9;
            doc.setFontSize(fs);
            let currentY = qrY + qrSize + 2.5;
            
            const align = qrConfig.textAlign || 'center';
            let textX = labelWidth / 2;
            if (align === 'left') {
                textX = 2;
            } else if (align === 'right') {
                textX = labelWidth - 2;
            }
            
            (qrConfig.displayFields || ['product_name']).forEach(field => {
                const val = items[i][field as keyof Product];
                if (val && currentY < labelHeight - mb) {
                    // Standardize Vietnamese Unicode to NFC form to display accents perfectly
                    const text = String(val).normalize('NFC');
                    const splitText = doc.splitTextToSize(text, labelWidth - 4);
                    doc.text(splitText, textX, currentY, { align: align });
                    currentY += (splitText.length * (fs * 0.35 + 0.3)); // Spacing dynamically scaled
                }
            });
        }
        
        // Clean template name to be safe for filenames
        const activeTemplateName = templates.find(t => t.id === selectedTemplateId)?.name || 'Custom';
        const safeTemplateName = activeTemplateName.replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, '_');
        doc.save(`QR_PDF_${safeTemplateName}_${labelWidth}x${labelHeight}mm.pdf`);
    };

    const handleExportExcel = async () => {
        const items = await getItemsToProcess();
        if (items.length === 0) return;
        
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('QR Labels');

        const formatExcelDate = (val: any) => {
            if (!val) return "";
            if (val instanceof Date) {
                return `${String(val.getDate()).padStart(2, '0')}/${String(val.getMonth() + 1).padStart(2, '0')}/${val.getFullYear()}`;
            }
            const s = String(val).trim();
            if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;
            const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (isoMatch) return `${isoMatch[3].padStart(2, '0')}/${isoMatch[2].padStart(2, '0')}/${isoMatch[1]}`;
            return s;
        };

        // Dynamically build columns based on the displayFields of the active template
        const dynamicColumns = [
            { header: 'QR Code', key: 'qr', width: Math.max(15, qrConfig.labelWidth * 0.48) }
        ];

        qrConfig.displayFields.forEach(fieldValue => {
            const field = PRODUCT_FIELDS.find(f => f.value === fieldValue);
            if (field) {
                dynamicColumns.push({
                    header: field.label,
                    key: fieldValue,
                    width: fieldValue === 'product_name' ? 35 : (fieldValue === 'sku' ? 20 : 15)
                });
            }
        });

        // Always append Print Qty
        dynamicColumns.push({ header: 'Print Qty', key: 'print_qty', width: 12 });

        ws.columns = dynamicColumns;

        // Format header row
        const headerRow = ws.getRow(1);
        headerRow.height = 25;
        headerRow.font = { bold: true, size: 11, color: { argb: 'FFFFFF' } };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '1A6B3C' } // Dark Green
        };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

        // Convert labelHeight (mm) to points (1mm = 2.835 points)
        const rowHeight = Math.max(40, qrConfig.labelHeight * 2.835);
        const qrSize = Math.max(12, Math.min(qrConfig.qrSize, qrConfig.labelHeight - qrConfig.marginTop - qrConfig.marginBottom - 7));

        const colWidthChars = Math.max(15, qrConfig.labelWidth * 0.48);
        const colWidthPx = colWidthChars * 8 + 5; // Excel character width to pixels approximation
        const rowHeightPx = rowHeight * 1.3333;   // 1 point = 1.3333 pixels
        const qrSizePx = qrSize * 3.78;           // 1mm = 3.78 pixels

        const leftOffsetPx = Math.max(0, (colWidthPx - qrSizePx) / 2);
        const topOffsetPx = Math.max(0, (rowHeightPx - qrSizePx) / 2);

        // Loop and add rows
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const rowIndex = i + 2; // header is row 1
            
            // Build the dynamic row data
            const rowData: any = {
                print_qty: item.print_qty || 1
            };
            
            qrConfig.displayFields.forEach(fieldValue => {
                let val = item[fieldValue];
                if (fieldValue === 'expiry_date' || fieldValue === 'production_date') {
                    val = formatExcelDate(val);
                }
                rowData[fieldValue] = val;
            });

            const row = ws.addRow(rowData);
            row.height = rowHeight;
            row.alignment = { vertical: 'middle', horizontal: 'left' };
            
            // Apply alignment (center for all except product_name)
            dynamicColumns.forEach((col, colIdx) => {
                const cellRef = `${String.fromCharCode(65 + colIdx)}${rowIndex}`;
                const cell = ws.getCell(cellRef);
                if (col.key === 'product_name') {
                    cell.alignment = { vertical: 'middle', horizontal: 'left' };
                } else {
                    cell.alignment = { vertical: 'middle', horizontal: 'center' };
                }
            });

            // Generate QR code value matching the content fields configured
            const qrValue = (qrConfig.contentFields || ['sku', 'lot_no'])
                .map(f => {
                    const rawVal = item[f as keyof typeof item];
                    if (!rawVal) return '';
                    if (f === 'expiry_date' || f === 'production_date') {
                        return formatExcelDate(rawVal);
                    }
                    return String(rawVal);
                })
                .join(qrConfig.separator || '|');

            try {
                // Generate QR Code PNG Base64
                const qrDataUrl = await QRCode.toDataURL(qrValue, {
                    margin: 1,
                    width: 200, // High quality
                    errorCorrectionLevel: 'M'
                });
                
                const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, "");
                
                const imgId = wb.addImage({
                    base64: base64Data,
                    extension: 'png'
                });

                // Embed the image in cell A perfectly centered and square using pixel offsets
                ws.addImage(imgId, {
                    tl: { 
                        col: 0, 
                        row: i + 1, 
                        colOff: Math.round(leftOffsetPx), 
                        rowOff: Math.round(topOffsetPx) 
                    },
                    ext: { 
                        width: Math.round(qrSizePx), 
                        height: Math.round(qrSizePx) 
                    },
                    editAs: 'oneCell'
                });
            } catch (err) {
                console.error("Failed to generate QR for Excel row:", err);
            }
        }

        // Apply grid line borders
        ws.eachRow((row, rowNum) => {
            if (rowNum === 1) return;
            row.eachCell(cell => {
                cell.border = {
                    top: { style: 'thin', color: { argb: 'E2E8F0' } },
                    left: { style: 'thin', color: { argb: 'E2E8F0' } },
                    bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
                    right: { style: 'thin', color: { argb: 'E2E8F0' } }
                };
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        const a = document.createElement('a'); 
        a.href = URL.createObjectURL(new Blob([buf])); 
        
        // Clean template name to be safe for filenames
        const activeTemplateName = templates.find(t => t.id === selectedTemplateId)?.name || 'Custom';
        const safeTemplateName = activeTemplateName.replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, '_');
        a.download = `QR_Export_${safeTemplateName}_${qrConfig.labelWidth}x${qrConfig.labelHeight}mm.xlsx`;
        
        a.click();
    };

    const updateQty = useCallback(async (id: string, qty: number) => {
        // Update local state immediately for responsiveness
        setProducts(prev => prev.map(p => p.id === id ? { ...p, print_qty: qty } : p));
        
        // Persist to database
        const { error } = await supabase
            .from('printing_products')
            .update({ print_qty: qty, updated_at: new Date().toISOString() })
            .eq('id', id);
        
        if (error) {
            console.error("Failed to update quantity in DB:", error);
            toast({ title: "Failed to update quantity", variant: "destructive" });
        }
    }, [toast]);

    if (checkingAuth) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

    if (!isAuthorized && !user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
                <div className="max-w-md w-full bg-white rounded-xl shadow-2xl p-8 border border-slate-200">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
                            <Key className="w-8 h-8 text-red-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900">{i18n.language === 'vi' ? 'Xác thực Cổng thông tin' : 'Portal Authentication'}</h2>
                        <p className="text-slate-500 mt-2">{i18n.language === 'vi' ? 'Vui lòng nhập mã bảo mật để tiếp tục' : 'Please enter security code to continue'}</p>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="portal-code">{t('printing.securityCode')}</Label>
                            <Input 
                                id="portal-code"
                                type="password" 
                                value={portalCodeInput} 
                                onChange={e => setPortalCodeInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleVerifyPortal()}
                                placeholder="••••••"
                                className="text-center text-2xl tracking-widest h-14"
                                autoFocus
                            />
                        </div>
                        <Button 
                            className="w-full h-12 text-lg font-semibold bg-red-600 hover:bg-red-700 transition-all"
                            onClick={handleVerifyPortal}
                            disabled={verifyingCode || !portalCodeInput}
                        >
                            {verifyingCode ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : t('printing.verifyCodeBtn')}
                        </Button>
                    </div>
                    
                    <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                        <p className="text-xs text-slate-400">{i18n.language === 'vi' ? 'Hệ thống Quản lý In Tem QR Nội bộ' : 'Internal QR Printing Management System'}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div 
            className="page-container bod-report-theme-root h-screen overflow-hidden flex flex-col bg-slate-50/50"
            style={{
                "--theme-border-radius": themeRadius,
                "--radius": themeRadius,
                "--primary": colorScheme.primary,
                "--ring": colorScheme.primary,
            } as React.CSSProperties}
        >
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(1); }} className="flex-1 flex flex-col h-full">
                <div className="flex-shrink-0 z-[50] shadow-sm bg-white">
                    <PageHeader
                        title={t('printing.title')}
                        description={t('printing.description')}
                        showBack={true}
                        onBackClick={() => navigate('/')}
                        actions={
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => setShowQrSettings(true)} className="header-action-button transition-all active:scale-95"><SettingsIcon className="w-4 h-4 mr-1" /> {t('printing.settings')}</Button>
                                <Button variant="outline" size="sm" onClick={() => setShowPasswordChange(true)} className="header-action-button transition-all active:scale-95"><Key className="w-4 h-4 mr-1" /> {t('printing.auth')}</Button>
                                <Button variant="outline" size="sm" onClick={() => setShowMisaPicker(true)} className="bg-[#1A6B3C] text-white hover:bg-[#155730] border-none shadow-md font-bold transition-all active:scale-95"><Box className="w-4 h-4 mr-1" /> {t('printing.misa')}</Button>
                                <Button variant="outline" size="sm" onClick={() => setShowImport(true)} className="header-action-button transition-all active:scale-95"><Upload className="w-4 h-4 mr-1" /> {t('printing.import')}</Button>
                                <Button variant="outline" size="sm" onClick={() => { setEditingProduct(null); setShowProductForm(true); }} className="header-action-button transition-all active:scale-95"><Plus className="w-4 h-4 mr-1" /> {t('printing.add')}</Button>
                            </div>
                        }
                    />
                    <div className="px-6 py-3 border-b bg-white flex-shrink-0">
                        <TabsList className="flex gap-1 p-1 bg-slate-100/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/40 dark:border-slate-800/50 w-fit h-auto shadow-sm">
                            <TabsTrigger 
                                value="pending" 
                                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
                            >
                                {t('printing.tabs.pending')}
                            </TabsTrigger>
                            <TabsTrigger 
                                value="printed" 
                                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
                            >
                                {t('printing.tabs.printed')}
                            </TabsTrigger>
                        </TabsList>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 pt-4">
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
                            pageSize={pageSize} selectedItems={selectedItems} setSelectedItems={setSelectedItems}
                            updateQty={updateQty} handlePrint={handlePrint} handleDownloadPdf={handleDownloadPdf}
                            handleExportExcel={handleExportExcel} handleDeleteAll={handleDeleteAll}
                            handleDeleteSelected={handleDeleteSelected} handleDeleteOne={handleDeleteOne} activeTab={activeTab}
                            handleEditProduct={handleEditProduct} canDelete={true} columnFilters={columnFilters} setColumnFilters={setColumnFilters}
                            sortColumn={sortColumn as any} sortDirection={sortDirection} onSort={(c) => { if (sortColumn === c) setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc'); else { setSortColumn(c); setSortDirection('asc'); } }}
                        />
                    </TabsContent>
                    <TabsContent value="printed" className="mt-0">
                        <div className="flex justify-end mb-2">
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => setShowHistory(true)}
                                className="h-8 border-dashed hover:border-red-400 hover:text-red-600 transition-all"
                            >
                                <History className="w-3.5 h-3.5 mr-1" /> View Detailed History
                            </Button>
                        </div>
                        <PrintingFilters
                            productGroups={productGroups} selectedGroup={selectedGroup} setSelectedGroup={setSelectedGroup}
                            lotNos={lotNos} selectedLot={selectedLot} setSelectedLot={setSelectedLot}
                            warehouses={warehouses} selectedWarehouse={selectedWarehouse} setSelectedWarehouse={setSelectedWarehouse}
                            searchTerm={searchTerm} setSearchTerm={setSearchTerm} handleApplyFilter={() => { setPage(1); loadProducts(); }}
                            notes={notes} selectedNote={selectedNote} setSelectedNote={setSelectedNote} onClear={handleClearFilters}
                        />
                         <PrintingTable
                            products={products} loading={loading} totalCount={totalCount} page={page} setPage={setPage}
                            pageSize={pageSize} selectedItems={selectedItems} setSelectedItems={setSelectedItems}
                            updateQty={updateQty} handlePrint={handlePrint} handleDownloadPdf={handleDownloadPdf}
                            handleExportExcel={handleExportExcel} handleDeleteAll={handleDeleteAll}
                            handleDeleteSelected={handleDeleteSelected} handleDeleteOne={handleDeleteOne} activeTab={activeTab}
                            handleEditProduct={handleEditProduct} canDelete={true} columnFilters={columnFilters} setColumnFilters={setColumnFilters}
                            sortColumn={sortColumn as any} sortDirection={sortDirection} onSort={(c) => { if (sortColumn === c) setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc'); else { setSortColumn(c); setSortDirection('asc'); } }}
                        />
                    </TabsContent>
                </div>
            </Tabs>

            <Dialog open={showQrSettings} onOpenChange={setShowQrSettings}>
                <DialogContent data-size="xlarge" className="dialog-wide w-[95vw] max-h-[95vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>QR Generation Settings</DialogTitle></DialogHeader>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-4">
                        <div className="flex items-end gap-3">
                            <div className="flex-1 space-y-2">
                                <Label className="text-xs font-bold uppercase text-slate-500">{t('printing.printPreset')}</Label>
                                <Select value={selectedTemplateId} onValueChange={handleApplyTemplate}>
                                    <SelectTrigger className="bg-white">
                                        <SelectValue placeholder={t('printing.selectTemplate')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="custom">{t('printing.customTemplate')}</SelectItem>
                                        {templates.map(tmpl => (
                                            <SelectItem key={tmpl.id} value={tmpl.id}>
                                                {tmpl.is_system ? `[${i18n.language === 'vi' ? 'Hệ thống' : 'System'}] ${tmpl.name}` : tmpl.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex gap-2">
                                {selectedTemplateId !== "custom" && !templates.find(t => t.id === selectedTemplateId)?.is_system && (
                                    <>
                                        <Button variant="outline" size="icon" onClick={() => handleSaveTemplate(true)} disabled={isSavingTemplate} title={t('printing.updateTemplate')}>
                                            <Upload className="w-4 h-4" />
                                        </Button>
                                        <Button variant="outline" size="icon" onClick={handleDeleteTemplate} className="text-red-500 hover:text-red-600" title={t('printing.deleteTemplate')}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </>
                                )}
                                <Button variant="secondary" onClick={() => setShowSaveAsDialog(true)} className="whitespace-nowrap">
                                    <Plus className="w-4 h-4 mr-1" /> {t('printing.saveNewTemplate')}
                                </Button>
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-2">
                        {/* Settings Form Column */}
                        <div className="md:col-span-7">
                            <div className="max-h-[60vh] overflow-y-auto pr-4 space-y-6 py-2">
                                {/* Section 1: Dimensions & Layout */}
                                <div className="space-y-4 pb-4 border-b">
                                    <h4 className="font-semibold text-sm text-slate-800 uppercase tracking-wider">Layout & Dimensions</h4>
                                    
                                    {/* Size overflow validation warning */}
                                    {(() => {
                                        const labelHeightVal = qrConfig.labelHeight || 50;
                                        const qrSizeVal = qrConfig.qrSize || 28;
                                        const mtVal = qrConfig.marginTop || 0;
                                        const mbVal = qrConfig.marginBottom || 0;
                                        const textHeightEst = (qrConfig.maxLines || 2) * ((qrConfig.displayTextFontSize || 9) / 3.78) * 1.1;
                                        const totalHeightUsedVal = qrSizeVal + mtVal + mbVal + textHeightEst + 3;
                                        
                                        if (totalHeightUsedVal > labelHeightVal) {
                                            return (
                                                <div className="bg-amber-50 text-amber-800 border border-amber-200 text-xs px-3 py-2.5 rounded-lg flex items-start gap-2 shadow-sm animate-pulse">
                                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                                    <div>
                                                        <span className="font-bold">Cảnh báo bố cục:</span> Tổng chiều cao nhãn in ({totalHeightUsedVal.toFixed(1)}mm) vượt quá chiều cao nhãn vật lý ({labelHeightVal}mm). Nội dung nhãn có thể bị tràn hoặc mất chữ! Hãy giảm kích cỡ QR, giảm lề hoặc giảm số dòng hiển thị.
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}

                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Label Width (mm)</Label>
                                            <Input type="number" value={qrConfig.labelWidth} onChange={e => setQrConfig({...qrConfig, labelWidth: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Label Height (mm)</Label>
                                            <Input type="number" value={qrConfig.labelHeight} onChange={e => setQrConfig({...qrConfig, labelHeight: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Paper Width</Label>
                                            <Select value={qrConfig.paperWidth} onValueChange={v => setQrConfig({...qrConfig, paperWidth: v})}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="105mm">105mm (Thermal)</SelectItem>
                                                    <SelectItem value="A4">A4 (Laser)</SelectItem>
                                                    <SelectItem value="auto">Auto</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Horizontal Gap (mm)</Label>
                                            <Input type="number" value={qrConfig.horizontalGap} onChange={e => setQrConfig({...qrConfig, horizontalGap: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Vertical Gap (mm)</Label>
                                            <Input type="number" value={qrConfig.verticalGap} onChange={e => setQrConfig({...qrConfig, verticalGap: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">QR Separator</Label>
                                            <Input value={qrConfig.separator} onChange={e => setQrConfig({...qrConfig, separator: e.target.value})}/>
                                        </div>
                                    </div>
                                </div>

                                {/* Section 2: Margins & Alignment */}
                                <div className="space-y-4 pb-4 border-b">
                                    <h4 className="font-semibold text-sm text-slate-800 uppercase tracking-wider">Margins & Alignment</h4>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Top Margin (mm)</Label>
                                            <Input type="number" value={qrConfig.marginTop} onChange={e => setQrConfig({...qrConfig, marginTop: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Bottom Margin (mm)</Label>
                                            <Input type="number" value={qrConfig.marginBottom} onChange={e => setQrConfig({...qrConfig, marginBottom: Number(e.target.value)})}/>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Text Alignment</Label>
                                            <Select value={qrConfig.textAlign} onValueChange={v => setQrConfig({...qrConfig, textAlign: v as any})}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="left">Left</SelectItem>
                                                    <SelectItem value="center">Center</SelectItem>
                                                    <SelectItem value="right">Right</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Vertical Alignment</Label>
                                            <Select value={qrConfig.verticalAlign} onValueChange={v => setQrConfig({...qrConfig, verticalAlign: v as any})}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="start">Top</SelectItem>
                                                    <SelectItem value="center">Center</SelectItem>
                                                    <SelectItem value="end">Bottom</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Product Name Lines</Label>
                                            <Select value={String(qrConfig.maxLines)} onValueChange={v => setQrConfig({...qrConfig, maxLines: Number(v)})}>
                                                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="1">1 line</SelectItem>
                                                    <SelectItem value="2">2 lines</SelectItem>
                                                    <SelectItem value="3">3 lines</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1.5">
                                            {/* Empty column to keep grid balance */}
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Styling & Sizing Sliders */}
                                <div className="space-y-4 pb-4 border-b">
                                    <h4 className="font-semibold text-sm text-slate-800 uppercase tracking-wider">Styling & Sizing</h4>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <Label className="text-xs">QR Code Size (mm)</Label>
                                                <span className="text-xs font-mono text-slate-500">{qrConfig.qrSize}mm</span>
                                            </div>
                                            <Input 
                                                type="range" min="15" max="45" step="1" 
                                                value={qrConfig.qrSize} 
                                                onChange={e => setQrConfig({...qrConfig, qrSize: Number(e.target.value)})}
                                                className="h-8"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <Label className="text-xs">Overall Font Size</Label>
                                                <span className="text-xs font-mono text-slate-500">{qrConfig.fontSizeScale}x</span>
                                            </div>
                                            <Input 
                                                type="range" min="0.7" max="1.5" step="0.1" 
                                                value={qrConfig.fontSizeScale} 
                                                onChange={e => setQrConfig({...qrConfig, fontSizeScale: Number(e.target.value)})}
                                                className="h-8"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <Label className="text-xs font-semibold">Display Font Size</Label>
                                                <span className="text-xs font-mono text-slate-500">{qrConfig.displayTextFontSize || 9}px</span>
                                            </div>
                                            <Input 
                                                type="range" min="6" max="16" step="1" 
                                                value={qrConfig.displayTextFontSize || 9} 
                                                onChange={e => setQrConfig({...qrConfig, displayTextFontSize: Number(e.target.value)})}
                                                className="h-8"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            {/* Balanced spacing */}
                                        </div>
                                    </div>
                                </div>

                                {/* Section 4: Fields & Data Selection */}
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-3">
                                        <h4 className="font-semibold text-sm text-slate-800 uppercase tracking-wider">QR Code Content</h4>
                                        <p className="text-xs text-muted-foreground">Select fields to encode inside QR code.</p>
                                        <div className="grid grid-cols-1 gap-2 border rounded-md p-3 bg-slate-50/50">
                                            {PRODUCT_FIELDS.map(f => (
                                                <div key={`content-${f.value}`} className="flex items-center space-x-2">
                                                    <Checkbox 
                                                        id={`content-${f.value}`} 
                                                        checked={qrConfig.contentFields.includes(f.value)} 
                                                        onCheckedChange={() => toggleField('content', f.value)}
                                                    />
                                                    <Label htmlFor={`content-${f.value}`} className="text-sm font-normal cursor-pointer">{f.label}</Label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <h4 className="font-semibold text-sm text-slate-800 uppercase tracking-wider">Display Text</h4>
                                        <p className="text-xs text-muted-foreground">Select fields to render below QR code.</p>
                                        <div className="grid grid-cols-1 gap-2 border rounded-md p-3 bg-slate-50/50">
                                            {PRODUCT_FIELDS.map(f => (
                                                <div key={`display-${f.value}`} className="flex items-center space-x-2">
                                                    <Checkbox 
                                                        id={`display-${f.value}`} 
                                                        checked={qrConfig.displayFields.includes(f.value)} 
                                                        onCheckedChange={() => toggleField('display', f.value)}
                                                    />
                                                    <Label htmlFor={`display-${f.value}`} className="text-sm font-normal cursor-pointer">{f.label}</Label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {/* Live Preview Column */}
                        <div className="md:col-span-5 flex flex-col items-center justify-between p-4 border border-dashed rounded-lg bg-slate-50 relative min-h-[350px]">
                            <div className="w-full">
                                <h4 className="font-semibold text-sm mb-4 text-slate-500 uppercase tracking-wider">{i18n.language === 'vi' ? 'Xem trước trực tiếp' : 'Live Preview'}</h4>
                                <div className="flex justify-center items-center py-6 bg-slate-100/50 rounded border border-slate-200/60 overflow-auto max-h-[45vh] relative min-h-[220px]">
                                    <LiveLabelPreview config={qrConfig} />
                                </div>
                            </div>
                            <div className="w-full text-center mt-4 p-2 bg-white rounded border border-slate-200">
                                <p className="text-xs text-slate-500">
                                    {i18n.language === 'vi' 
                                        ? `Bản xem trước của tem với kích thước thực tế: ${qrConfig.labelWidth}mm x ${qrConfig.labelHeight}mm`
                                        : `Simulated label preview at actual size: ${qrConfig.labelWidth}mm x ${qrConfig.labelHeight}mm`}
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    <DialogFooter className="border-t pt-4 mt-2">
                        <Button onClick={() => setShowQrSettings(false)} className="w-full sm:w-auto">Save & Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showSaveAsDialog} onOpenChange={setShowSaveAsDialog}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Save New Template</DialogTitle></DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <Label>Template Name</Label>
                            <Input 
                                value={templateNameInput} 
                                onChange={e => setTemplateNameInput(e.target.value)} 
                                placeholder="Example: 50x50 Double Label..."
                                autoFocus
                            />
                        </div>
                        <p className="text-xs text-slate-500">This template will save all current dimensions, gaps, and display fields.</p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowSaveAsDialog(false)}>Cancel</Button>
                        <Button onClick={() => handleSaveTemplate(false)} disabled={!templateNameInput || isSavingTemplate}>
                            {isSavingTemplate ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            Confirm Save
                        </Button>
                    </DialogFooter>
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
            <MisaProductPickerDialog open={showMisaPicker} onOpenChange={setShowMisaPicker} onSuccess={loadProducts} />
            <ProductFormDialog open={showProductForm} onOpenChange={setShowProductForm} productToEdit={editingProduct} onSuccess={loadProducts} />

            <PrintHistoryDialog 
                open={showHistory} 
                onOpenChange={setShowHistory} 
                onApplyTemplate={handleApplyTemplateFromHistory}
            />
            {selectedProducts.length > 0 && <PrintLayoutXPrinter products={selectedProducts} qrConfig={qrConfig} />}
        </div>
    );
}
