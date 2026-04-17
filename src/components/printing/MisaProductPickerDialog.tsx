import { useState, useEffect, useCallback, useMemo } from "react";
import {
    Dialog,
    FullScreenDialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronRight, ChevronDown, FolderTree } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, FilterX, Info, PackageOpen, Settings as SettingsIcon } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Badge } from "@/components/ui/badge";

interface MisaProductPickerDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function MisaProductPickerDialog({ open, onOpenChange, onSuccess }: MisaProductPickerDialogProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Batch Settings State
    const [batchSettings, setBatchSettings] = useState({
        print_qty: 1,
        warehouse: "",
        lot_no: "",
        production_date: "",
        expiry_date: "",
        vendor: "",
        origin: "",
        po_number: "",
        packaging_spec: "",
        weight: "",
        note: ""
    });

    // Data State
    const [products, setProducts] = useState<any[]>([]);
    const [productGroups, setProductGroups] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);

    // Filter & Pagination State
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedGroupId, setSelectedGroupId] = useState("all");
    const [page, setPage] = useState(1);
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [isGroupPopoverOpen, setIsGroupPopoverOpen] = useState(false);
    const pageSize = 50;

    // Selection State
    const [selectedItems, setSelectedItems] = useState<Map<string, any>>(new Map());

    // Tree Helpers
    const groupTree = useMemo(() => {
        const buildTree = (list: any[], parentId: string | null = null, level = 0): any[] => {
            return list
                .filter(item => item.parent_id === parentId)
                .map(item => ({
                    ...item,
                    level,
                    children: buildTree(list, item.group_id, level + 1)
                }));
        };
        return buildTree(productGroups);
    }, [productGroups]);

    const flatGroups = useMemo(() => {
        const flatten = (tree: any[]): any[] => {
            return tree.reduce((acc, node) => {
                return [...acc, node, ...flatten(node.children)];
            }, []);
        };
        return flatten(groupTree);
    }, [groupTree]);

    const getDescendantIds = useCallback((groupId: string) => {
        const ids: string[] = [groupId];
        const find = (id: string) => {
            productGroups
                .filter(g => g.parent_id === id)
                .forEach(g => {
                    ids.push(g.group_id);
                    find(g.group_id);
                });
        };
        find(groupId);
        return ids;
    }, [productGroups]);

    // Fetch initial data (groups, warehouses)
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [grpRes, whRes] = await Promise.all([
                    supabase.from('dim_product_groups').select('group_id, group_name, parent_id').order('group_name'),
                    supabase.from('inventory_warehouses').select('name').eq('is_active', true).order('name')
                ]);
                
                if (grpRes.error) console.error("Error fetching groups:", grpRes.error);
                if (whRes.error) console.error("Error fetching warehouses:", whRes.error);
                
                if (grpRes.data) setProductGroups(grpRes.data);
                if (whRes.data) setWarehouses(whRes.data);
            } catch (err) {
                console.error("Critical error fetching metadata:", err);
            }
        };
        if (open) fetchMetadata();
    }, [open]);

    // Fetch Products (Server-side Pagination & Search)
    const loadProducts = useCallback(async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('dim_products')
                .select(`*, dim_product_groups(group_name)`, { count: 'exact' })
                .eq('inactive', false);

            if (searchTerm.trim()) {
                const term = searchTerm.trim();
                query = query.or(`product_name.ilike.%${term}%,sku_code.ilike.%${term}%`);
            }

            if (selectedGroupId !== 'all') {
                const descendantIds = getDescendantIds(selectedGroupId);
                query = query.in('group_id', descendantIds);
            }

            const { data, count, error } = await query
                .range((page - 1) * pageSize, page * pageSize - 1)
                .order('product_name');

            if (error) throw error;
            setProducts(data || []);
            setTotalCount(count || 0);
        } catch (error: any) {
            console.error(error);
            toast({ title: "Lỗi tải dữ liệu", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [searchTerm, selectedGroupId, page, getDescendantIds, toast, pageSize]);

    useEffect(() => {
        if (open) {
            const timer = setTimeout(() => {
                loadProducts();
            }, 300); // Debounce
            return () => clearTimeout(timer);
        }
    }, [loadProducts, open]);

    const handleToggleSelect = (item: any) => {
        setSelectedItems(prev => {
            const next = new Map(prev);
            if (next.has(item.sku_id)) {
                next.delete(item.sku_id);
            } else {
                next.set(item.sku_id, item);
            }
            return next;
        });
    };

    const handleToggleSelectAllPage = () => {
        const allInPageSelected = products.length > 0 && products.every(p => selectedItems.has(p.sku_id));
        setSelectedItems(prev => {
            const next = new Map(prev);
            products.forEach(p => {
                if (allInPageSelected) {
                    next.delete(p.sku_id);
                } else {
                    next.set(p.sku_id, p);
                }
            });
            return next;
        });
    };

    const handleClearFilters = () => {
        setSearchTerm("");
        setSelectedGroupId("all");
        setPage(1);
    };

    const handleAddSelected = async () => {
        if (selectedItems.size === 0) {
            toast({ title: "Chưa chọn sản phẩm", variant: "destructive" });
            return;
        }

        setSubmitting(true);
        
        // Use setTimeout to allow the UI thread to update the 'submitting' state (show loader)
        // before starting the heavy mapping and database insertion.
        setTimeout(async () => {
            try {
                const baseIdx = Date.now() * 1000;
                const recordsToInsert = Array.from(selectedItems.values()).map((p, index) => ({
                    sku: p.sku_code,
                    product_name: p.product_name,
                    product_group: (p.dim_product_groups as any)?.group_name || '',
                    unit: p.unit || '',
                    lot_no: batchSettings.lot_no,
                    warehouse: batchSettings.warehouse,
                    stock_qty: 0,
                    print_qty: batchSettings.print_qty || 1,
                    expiry_date: batchSettings.expiry_date,
                    production_date: batchSettings.production_date,
                    vendor: batchSettings.vendor,
                    origin: batchSettings.origin,
                    po_number: batchSettings.po_number,
                    packaging_spec: batchSettings.packaging_spec,
                    weight: batchSettings.weight,
                    note: batchSettings.note || 'MISA Source',
                    status: 'pending',
                    import_idx: baseIdx + index
                }));

                const { error } = await supabase.from('printing_products').insert(recordsToInsert);
                if (error) throw error;

                toast({ title: "Đã thêm thành công", description: `Đã thêm ${recordsToInsert.length} sản phẩm vào hàng chờ in.` });
                onSuccess();
                onOpenChange(false);
                setSelectedItems(new Map());
            } catch (error: any) {
                console.error(error);
                toast({ title: "Lỗi khi lưu dữ liệu", description: error.message, variant: "destructive" });
            } finally {
                setSubmitting(false);
            }
        }, 0);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <FullScreenDialogContent className="flex flex-col h-full bg-slate-50/50 p-0 border-none">
                {/* Header Section */}
                <div className="bg-white border-b px-8 py-5 flex items-center justify-between shadow-sm z-30">
                    <div className="flex items-center gap-4">
                        <div className="bg-gradient-to-br from-[#1A6B3C] to-[#2D995B] p-2.5 rounded-xl shadow-lg">
                            <PackageOpen className="h-7 w-7 text-white" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">Chọn sản phẩm MISA</DialogTitle>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest opacity-70">Cơ sở dữ liệu vật tư hàng hóa tập trung</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="bg-emerald-50 px-5 py-2 rounded-xl border border-emerald-100 flex items-center gap-3 shadow-inner">
                            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-tighter">Đang chọn:</span>
                            <span className="text-lg font-black text-[#1A6B3C] leading-none">{selectedItems.size}</span>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => onOpenChange(false)}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl h-11 w-11 transition-all"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                        </Button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden flex flex-row bg-white/40 backdrop-blur-sm">
                    {/* Left Side: Batch Settings Panel */}
                    <div className="w-[380px] bg-white border-r flex flex-col shadow-2xl z-20">
                        <div className="p-6 border-b bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <SettingsIcon className="h-4 w-4 text-[#1A6B3C]" />
                                <span className="text-xs font-black text-slate-700 uppercase tracking-widest">Thiết lập tem</span>
                            </div>
                            <Badge variant="outline" className="text-[10px] font-bold border-slate-200">Global</Badge>
                        </div>
                        <ScrollArea className="flex-1">
                            <div className="p-6 space-y-8 pb-32">
                                {/* Section 1: Core */}
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Thông tin cơ bản</Label>
                                        <div className="grid grid-cols-1 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs font-bold text-slate-600 ml-1">Số lượng in</Label>
                                                <Input 
                                                    type="number" min={1} value={batchSettings.print_qty} 
                                                    onChange={e => setBatchSettings({...batchSettings, print_qty: parseInt(e.target.value) || 1})}
                                                    className="h-11 border-slate-200 bg-slate-50/30 focus:bg-white focus:ring-2 focus:ring-[#1A6B3C]/10 transition-all font-bold text-slate-700"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs font-bold text-slate-600 ml-1">Kho hàng</Label>
                                                <Input 
                                                    list="wh-suggs" placeholder="Chọn kho..." value={batchSettings.warehouse} 
                                                    onChange={e => setBatchSettings({...batchSettings, warehouse: e.target.value})}
                                                    className="h-11 border-slate-200 bg-slate-50/30 focus:bg-white focus:ring-2 focus:ring-[#1A6B3C]/10"
                                                />
                                                <datalist id="wh-suggs">
                                                    {warehouses.map(w => <option key={w.name} value={w.name} />)}
                                                </datalist>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-2">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Quản lý lô & Date</Label>
                                        <div className="grid grid-cols-1 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs font-bold text-slate-600 ml-1">Số Lô (Lot No)</Label>
                                                <Input 
                                                    placeholder="Nhập số lô..." value={batchSettings.lot_no} 
                                                    onChange={e => setBatchSettings({...batchSettings, lot_no: e.target.value})}
                                                    className="h-11 border-slate-200"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-2">
                                                    <Label className="text-xs font-bold text-slate-600 ml-1">Ngày SX</Label>
                                                    <Input 
                                                        placeholder="dd/mm/yyyy" value={batchSettings.production_date} 
                                                        onChange={e => setBatchSettings({...batchSettings, production_date: e.target.value})}
                                                        className="h-11 border-slate-200 text-center"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-xs font-bold text-slate-600 ml-1">Hạn dùng</Label>
                                                    <Input 
                                                        placeholder="dd/mm/yyyy" value={batchSettings.expiry_date} 
                                                        onChange={e => setBatchSettings({...batchSettings, expiry_date: e.target.value})}
                                                        className="h-11 border-slate-200 text-center"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-2">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Nguồn gốc & PO</Label>
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs font-bold text-slate-600 ml-1">Nhà cung cấp</Label>
                                                <Input 
                                                    placeholder="Tên NCC..." value={batchSettings.vendor} 
                                                    onChange={e => setBatchSettings({...batchSettings, vendor: e.target.value})}
                                                    className="h-11 border-slate-200"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-2">
                                                    <Label className="text-xs font-bold text-slate-600 ml-1">Xuất xứ</Label>
                                                    <Input 
                                                        placeholder="VN, JP..." value={batchSettings.origin} 
                                                        onChange={e => setBatchSettings({...batchSettings, origin: e.target.value})}
                                                        className="h-11 border-slate-200"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-xs font-bold text-slate-600 ml-1">Số PO</Label>
                                                    <Input 
                                                        placeholder="PO-2024..." value={batchSettings.po_number} 
                                                        onChange={e => setBatchSettings({...batchSettings, po_number: e.target.value})}
                                                        className="h-11 border-slate-200"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Right Side: Product List with Filters */}
                    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/30">
                        {/* Filters Bar */}
                        <div className="px-8 py-5 flex gap-4 items-center bg-white/80 backdrop-blur-md border-b z-10">
                            <div className="relative flex-1">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                <Input 
                                    placeholder="Tìm theo Mã SKU hoặc Tên sản phẩm..." 
                                    className="pl-12 h-12 border-slate-200 focus:ring-[#1A6B3C] bg-white shadow-sm text-base rounded-xl" 
                                    value={searchTerm}
                                    onChange={e => {setSearchTerm(e.target.value); setPage(1);}}
                                />
                            </div>
                            <div className="w-[350px]">
                                <Popover open={isGroupPopoverOpen} onOpenChange={setIsGroupPopoverOpen}>
                                    <PopoverTrigger asChild>
                                        <Button 
                                            variant="outline" 
                                            role="combobox"
                                            className="w-full h-12 justify-between border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700 rounded-xl px-4 shadow-sm"
                                        >
                                            <div className="flex items-center gap-3 truncate">
                                                <FolderTree className="h-5 w-5 text-emerald-600" />
                                                <span className="truncate">
                                                    {selectedGroupId === 'all' 
                                                        ? "Tất cả nhóm vật tư" 
                                                        : productGroups.find(g => g.group_id === selectedGroupId)?.group_name || "Chọn nhóm..."
                                                    }
                                                </span>
                                            </div>
                                            <ChevronDown className="ml-2 h-5 w-5 shrink-0 opacity-40" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[400px] p-0 shadow-2xl rounded-2xl border-slate-100 font-['Be_Vietnam_Pro']" align="end">
                                        <Command className="bg-white">
                                            <CommandInput placeholder="Tìm nhanh tên nhóm..." className="h-12 text-sm" />
                                            <CommandList className="max-h-[450px] p-2">
                                                <CommandEmpty className="p-10 text-center">
                                                    <div className="flex flex-col items-center gap-2">
                                                        <Search className="h-8 w-8 text-slate-200" />
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Không tìm thấy nhóm</p>
                                                    </div>
                                                </CommandEmpty>
                                                <CommandGroup>
                                                    <CommandItem
                                                        onSelect={() => { setSelectedGroupId('all'); setPage(1); setIsGroupPopoverOpen(false); }}
                                                        className="flex items-center justify-between py-3 px-4 rounded-xl cursor-pointer"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-1.5 bg-slate-100 rounded-lg"><FolderTree className="h-4 w-4 text-slate-500" /></div>
                                                            <span className="font-black text-sm text-slate-700">Tất cả danh mục</span>
                                                        </div>
                                                        {selectedGroupId === 'all' && <Check className="h-4 w-4 text-[#1A6B3C]" />}
                                                    </CommandItem>
                                                    
                                                    <div className="mt-2 space-y-1">
                                                        {flatGroups.map((node: any) => {
                                                            const id = node.group_id;
                                                            const hasChildren = node.children && node.children.length > 0;
                                                            const isExpanded = expandedGroups.has(id);
                                                            const isSelected = selectedGroupId === id;
                                                            
                                                            // Check if parent is collapsed
                                                            let parentId = node.parent_id;
                                                            while(parentId) {
                                                              if (!expandedGroups.has(parentId)) return null;
                                                              const p = productGroups.find(x => x.group_id === parentId);
                                                              parentId = p?.parent_id;
                                                            }

                                                            return (
                                                                <CommandItem
                                                                    key={id}
                                                                    onSelect={() => { setSelectedGroupId(id); setPage(1); setIsGroupPopoverOpen(false); }}
                                                                    className={cn(
                                                                        "flex items-center justify-between py-2.5 px-3 rounded-xl transition-all cursor-pointer",
                                                                        isSelected ? "bg-emerald-50 text-[#1A6B3C] shadow-sm ring-1 ring-emerald-100" : "hover:bg-slate-50"
                                                                    )}
                                                                >
                                                                    <div className="flex items-center w-full" style={{ paddingLeft: `${node.level * 20}px` }}>
                                                                        {hasChildren ? (
                                                                            <Button
                                                                                variant="ghost" 
                                                                                size="icon"
                                                                                className="h-7 w-7 p-0 hover:bg-slate-200/50 mr-2 rounded-lg"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    setExpandedGroups(prev => {
                                                                                        const next = new Set(prev);
                                                                                        if (next.has(id)) next.delete(id);
                                                                                        else next.add(id);
                                                                                        return next;
                                                                                    });
                                                                                 }}
                                                                            >
                                                                                <ChevronRight className={cn("h-4 w-4 text-slate-400 transition-transform duration-300", isExpanded && "rotate-90 text-emerald-500")} />
                                                                            </Button>
                                                                        ) : (
                                                                            <div className="w-9 h-1 border-l-2 border-slate-100 mr-2 ml-3" />
                                                                        )}
                                                                        <span className={cn("text-xs tracking-tight", isSelected ? "font-black" : "font-semibold text-slate-600")}>
                                                                            {node.group_name}
                                                                        </span>
                                                                    </div>
                                                                    {isSelected && <Check className="h-3.5 w-3.5 text-[#1A6B3C] shrink-0" />}
                                                                </CommandItem>
                                                            );
                                                        })}
                                                    </div>
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={handleClearFilters} 
                                className="h-12 w-12 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-dashed border-slate-200 hover:border-red-200"
                            >
                                <FilterX className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Table Section */}
                        <div className="flex-1 flex flex-col p-8 overflow-hidden">
                            <div className="flex-1 border rounded-[2rem] overflow-hidden flex flex-col bg-white shadow-[0_20px_50px_rgba(0,0,0,0.05)] border-slate-100">
                                <div className="bg-slate-50/50 flex items-center px-10 h-16 border-b text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] z-20">
                                    <div className="w-12 flex justify-start">
                                        <Checkbox 
                                            checked={products.length > 0 && products.every(p => selectedItems.has(p.sku_id))} 
                                            onCheckedChange={handleToggleSelectAllPage}
                                            className="h-5 w-5 rounded-md border-slate-300 data-[state=checked]:bg-[#1A6B3C] data-[state=checked]:border-[#1A6B3C]"
                                        />
                                    </div>
                                    <div className="w-52 px-4">Mã SKU</div>
                                    <div className="flex-1 px-4">Tên hàng hóa</div>
                                    <div className="w-52 px-4">Nhóm</div>
                                    <div className="w-24 px-4 text-center">ĐVT</div>
                                </div>
                                <ScrollArea className="flex-1">
                                    {loading ? (
                                        <div className="flex flex-col items-center justify-center p-48 gap-5">
                                            <div className="relative">
                                                <div className="h-20 w-20 rounded-full border-4 border-slate-100 border-t-emerald-500 animate-spin" />
                                                <PackageOpen className="h-8 w-8 text-emerald-500 absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2" />
                                            </div>
                                            <p className="text-xs font-black text-slate-400 animate-pulse uppercase tracking-[0.3em]">MISA synchronization...</p>
                                        </div>
                                    ) : products.length === 0 ? (
                                        <div className="p-40 text-center flex flex-col items-center gap-6">
                                            <div className="bg-slate-50 p-10 rounded-[2.5rem] border border-slate-100 shadow-inner">
                                                <Search className="h-16 w-16 text-slate-200" />
                                            </div>
                                            <div className="space-y-2">
                                                <p className="text-xl font-black text-slate-300 uppercase tracking-[0.2em]">Danh sách trống</p>
                                                <p className="text-sm text-slate-400 font-medium italic">Không tìm thấy sản phẩm nào khớp với bộ lọc</p>
                                            </div>
                                            <Button variant="outline" onClick={handleClearFilters} className="rounded-full px-8 border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-widest hover:bg-slate-50">Xóa bộ lọc</Button>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-50">
                                            {products.map(p => (
                                                <div 
                                                    key={p.sku_id} 
                                                    className={cn(
                                                        "flex items-center px-10 h-16 text-sm transition-all hover:bg-emerald-50/20 cursor-pointer group relative", 
                                                        selectedItems.has(p.sku_id) ? 'bg-emerald-50/40' : ''
                                                    )}
                                                    onClick={() => handleToggleSelect(p)}
                                                >
                                                    {selectedItems.has(p.sku_id) && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-emerald-600 rounded-r-lg" />}
                                                    <div className="w-12 flex justify-start" onClick={e => e.stopPropagation()}>
                                                        <Checkbox 
                                                            checked={selectedItems.has(p.sku_id)} 
                                                            onCheckedChange={() => handleToggleSelect(p)}
                                                            className="h-5 w-5 rounded-md border-slate-300 data-[state=checked]:bg-[#1A6B3C] data-[state=checked]:border-[#1A6B3C] shadow-sm"
                                                        />
                                                    </div>
                                                    <div className="w-52 px-4 font-black text-xs text-emerald-700 tracking-tight">{p.sku_code}</div>
                                                    <div className="flex-1 px-4 font-black text-slate-700 leading-tight group-hover:text-[#1A6B3C] transition-colors">{p.product_name}</div>
                                                    <div className="w-52 px-4 text-[11px] font-bold text-slate-400 truncate opacity-80">{(p.dim_product_groups as any)?.group_name || p.category || "-"}</div>
                                                    <div className="w-24 px-4 flex justify-center">
                                                        <span className="px-3 py-1 bg-slate-100 text-[10px] font-black text-slate-500 rounded-lg border border-slate-200/50 uppercase tracking-tighter shadow-sm">{p.unit || p.unit_id || "-"}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </ScrollArea>
                                {/* Footer / Pagination area */}
                                <div className="border-t bg-slate-50/30 p-6 flex items-center justify-between px-10">
                                    <div className="flex items-center gap-3">
                                        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">
                                            Database: <span className="text-emerald-700 ml-1">{totalCount.toLocaleString()} items</span>
                                        </span>
                                    </div>
                                    {totalCount > pageSize && (
                                        <PaginationControls 
                                            currentPage={page}
                                            totalPages={Math.ceil(totalCount / pageSize)}
                                            totalItems={totalCount}
                                            itemsPerPage={pageSize}
                                            onPageChange={setPage}
                                            label="sản phẩm MISA"
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white border-t px-10 py-5 flex items-center justify-end gap-5 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] z-40">
                    <Button 
                        variant="ghost" 
                        onClick={() => onOpenChange(false)} 
                        disabled={submitting}
                        className="h-12 px-8 text-slate-400 hover:bg-slate-50 hover:text-slate-600 font-black uppercase text-[10px] tracking-[0.3em] transition-all rounded-2xl"
                    >
                        Hủy bỏ
                    </Button>
                    <Button 
                        className="bg-gradient-to-r from-[#1A6B3C] to-[#248d4f] hover:from-[#155730] hover:to-[#1A6B3C] min-w-[320px] h-14 font-black uppercase text-[11px] tracking-[0.25em] shadow-[0_15px_30px_rgba(26,107,60,0.2)] hover:shadow-[0_20px_40px_rgba(26,107,60,0.3)] text-white rounded-[1.2rem] transition-all active:scale-[0.98] border-none group" 
                        disabled={selectedItems.size === 0 || submitting}
                        onClick={handleAddSelected}
                    >
                        {submitting ? (
                            <div className="flex items-center gap-3">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                <span>Đang xử lý dữ liệu...</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-4">
                                <span>Xác nhận thêm <span className="text-lg mx-1">{selectedItems.size}</span> sản phẩm</span>
                                <ChevronRight className="h-5 w-5 opacity-50 group-hover:translate-x-1 transition-transform" />
                            </div>
                        )}
                    </Button>
                </div>
            </FullScreenDialogContent>
        </Dialog>
    );
}
