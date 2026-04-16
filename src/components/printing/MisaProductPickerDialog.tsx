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
import { Loader2, Search, FilterX, Info, PackageOpen } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";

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
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <FullScreenDialogContent className="flex flex-col h-full bg-slate-50/30">
                {/* Header Section */}
                <div className="bg-white border-b px-6 py-3 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="bg-[#1A6B3C] p-2 rounded-lg shadow-sm">
                            <PackageOpen className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-bold text-slate-800">Chọn sản phẩm từ danh mục MISA</DialogTitle>
                            <p className="text-xs text-slate-500 font-medium">Danh mục vật tư hàng hóa đã được đồng bộ hệ thống</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-100 flex items-center gap-2 mr-2">
                            <span className="text-[11px] font-bold text-slate-500 uppercase">Đang chọn:</span>
                            <span className="text-sm font-bold text-[#1A6B3C]">{selectedItems.size}</span>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => onOpenChange(false)}
                            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"
                        >
                            <span className="sr-only">Đóng</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                        </Button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden flex flex-row gap-0">
                    {/* Left Side: Batch Settings Panel */}
                    <div className="w-[350px] bg-white border-r flex flex-col shadow-sm">
                        <div className="p-4 border-b bg-slate-50/50 flex items-center gap-2">
                            <Info className="h-4 w-4 text-[#1A6B3C]" />
                            <span className="text-sm font-bold text-slate-700 uppercase tracking-tight">Thiết lập chung cho tem</span>
                        </div>
                        <ScrollArea className="flex-1 p-5">
                            <div className="space-y-5 pb-10">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Số lượng in mỗi loại</Label>
                                    <Input 
                                        type="number" min={1} value={batchSettings.print_qty} 
                                        onChange={e => setBatchSettings({...batchSettings, print_qty: parseInt(e.target.value) || 1})}
                                        className="h-10 border-slate-200 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Kho hàng (Ghi tem)</Label>
                                    <Input 
                                        list="wh-suggs" placeholder="Nhập hoặc chọn..." value={batchSettings.warehouse} 
                                        onChange={e => setBatchSettings({...batchSettings, warehouse: e.target.value})}
                                        className="h-10 border-slate-200 focus:ring-[#1A6B3C]"
                                    />
                                    <datalist id="wh-suggs">
                                        {warehouses.map(w => <option key={w.name} value={w.name} />)}
                                    </datalist>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Số Lô (Lot No)</Label>
                                    <Input 
                                        placeholder="Số lô hàng..." value={batchSettings.lot_no} 
                                        onChange={e => setBatchSettings({...batchSettings, lot_no: e.target.value})}
                                        className="h-10 border-slate-200 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-500">Ngày SX (NSX)</Label>
                                        <Input 
                                            placeholder="dd/mm/yyyy" value={batchSettings.production_date} 
                                            onChange={e => setBatchSettings({...batchSettings, production_date: e.target.value})}
                                            className="h-10 border-slate-200"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-500">Hạn dùng (HSD)</Label>
                                        <Input 
                                            placeholder="dd/mm/yyyy" value={batchSettings.expiry_date} 
                                            onChange={e => setBatchSettings({...batchSettings, expiry_date: e.target.value})}
                                            className="h-10 border-slate-200"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Nhà cung cấp</Label>
                                    <Input 
                                        placeholder="Tên nhà cung cấp..." value={batchSettings.vendor} 
                                        onChange={e => setBatchSettings({...batchSettings, vendor: e.target.value})}
                                        className="h-10 border-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Xuất xứ</Label>
                                    <Input 
                                        placeholder="Quốc gia sản xuất..." value={batchSettings.origin} 
                                        onChange={e => setBatchSettings({...batchSettings, origin: e.target.value})}
                                        className="h-10 border-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Số PO / Đơn hàng</Label>
                                    <Input 
                                        placeholder="Mã số PO..." value={batchSettings.po_number} 
                                        onChange={e => setBatchSettings({...batchSettings, po_number: e.target.value})}
                                        className="h-10 border-slate-200"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-500">Quy cách</Label>
                                        <Input 
                                            placeholder="Phân loại..." value={batchSettings.packaging_spec} 
                                            onChange={e => setBatchSettings({...batchSettings, packaging_spec: e.target.value})}
                                            className="h-10 border-slate-200"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-500">Trọng lượng</Label>
                                        <Input 
                                            placeholder="Khối lượng..." value={batchSettings.weight} 
                                            onChange={e => setBatchSettings({...batchSettings, weight: e.target.value})}
                                            className="h-10 border-slate-200"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-500">Ghi chú thêm</Label>
                                    <Input 
                                        placeholder="Thông tin in thêm trên tem..." value={batchSettings.note} 
                                        onChange={e => setBatchSettings({...batchSettings, note: e.target.value})}
                                        className="h-10 border-slate-200"
                                    />
                                </div>
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Right Side: Product List with Filters */}
                    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/20">
                        {/* Filters Bar */}
                        <div className="p-4 flex gap-3 items-center bg-white border-b shadow-sm z-10">
                            <div className="relative flex-1 max-w-xl">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input 
                                    placeholder="Tìm theo Mã SKU hoặc Tên sản phẩm..." 
                                    className="pl-10 h-10 border-slate-200 focus:ring-[#1A6B3C] bg-slate-50/50" 
                                    value={searchTerm}
                                    onChange={e => {setSearchTerm(e.target.value); setPage(1);}}
                                />
                            </div>
                            <div className="w-[300px]">
                                <Popover open={isGroupPopoverOpen} onOpenChange={setIsGroupPopoverOpen}>
                                    <PopoverTrigger asChild>
                                        <Button 
                                            variant="outline" 
                                            role="combobox"
                                            className="w-full h-10 justify-between border-slate-200 bg-slate-50/50 hover:bg-slate-100 font-medium text-slate-700"
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                <FolderTree className="h-4 w-4 text-slate-400" />
                                                {selectedGroupId === 'all' 
                                                    ? "Tất cả nhóm vật tư" 
                                                    : productGroups.find(g => g.group_id === selectedGroupId)?.group_name || "Chọn nhóm..."
                                                }
                                            </div>
                                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[350px] p-0 font-['Be_Vietnam_Pro']" align="start">
                                        <Command className="bg-white">
                                            <CommandInput placeholder="Tìm nhanh tên nhóm..." className="h-9" />
                                            <CommandList className="max-h-[400px]">
                                                <CommandEmpty>Không tìm thấy nhóm.</CommandEmpty>
                                                <CommandGroup>
                                                    <CommandItem
                                                        onSelect={() => { setSelectedGroupId('all'); setPage(1); setIsGroupPopoverOpen(false); }}
                                                        className="flex items-center justify-between py-2"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-4" />
                                                            <span className="font-bold text-slate-700">Tất cả nhóm vật tư</span>
                                                        </div>
                                                        {selectedGroupId === 'all' && <Check className="h-4 w-4 text-[#1A6B3C]" />}
                                                    </CommandItem>
                                                    
                                                    {(() => {
                                                        const tree = groupTree;
                                                        const flattened = flatGroups;
                                                        
                                                        return flattened.map((node: any) => {
                                                            const id = node.group_id;
                                                            const hasChildren = node.children && node.children.length > 0;
                                                            const isExpanded = expandedGroups.has(id);
                                                            const isSelected = selectedGroupId === id;
                                                            
                                                            // Check if parent is collapsed
                                                            let parent = flattened.find((p: any) => p.group_id === node.parent_id);
                                                            while(parent) {
                                                              if (!expandedGroups.has(parent.group_id)) return null;
                                                              parent = flattened.find((p: any) => p.group_id === parent.parent_id);
                                                            }

                                                            return (
                                                                <CommandItem
                                                                    key={id}
                                                                    onSelect={() => { setSelectedGroupId(id); setPage(1); setIsGroupPopoverOpen(false); }}
                                                                    className={cn(
                                                                        "flex items-center justify-between py-2 transition-colors",
                                                                        isSelected ? "bg-emerald-50 text-[#1A6B3C]" : "hover:bg-slate-50"
                                                                    )}
                                                                >
                                                                    <div className="flex items-center w-full" style={{ paddingLeft: `${node.level * 16}px` }}>
                                                                        {hasChildren ? (
                                                                            <Button
                                                                                variant="ghost" 
                                                                                size="icon"
                                                                                className="h-6 w-6 p-0 hover:bg-slate-200 mr-1"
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
                                                                                <ChevronRight className={cn("h-4 w-4 text-slate-400 transition-transform", isExpanded && "rotate-90")} />
                                                                            </Button>
                                                                        ) : (
                                                                            <div className="w-7" />
                                                                        )}
                                                                        <span className={cn("text-xs", isSelected ? "font-bold" : "font-medium")}>
                                                                            {node.group_name}
                                                                        </span>
                                                                    </div>
                                                                    {isSelected && <Check className="h-3 w-3 text-[#1A6B3C] shrink-0" />}
                                                                </CommandItem>
                                                            );
                                                        });
                                                    })()}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <Button variant="ghost" size="icon" onClick={handleClearFilters} className="h-10 w-10 text-slate-400 hover:text-red-500 hover:bg-red-50">
                                <FilterX className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Table Section */}
                        <div className="flex-1 flex flex-col p-4 overflow-hidden">
                            <div className="flex-1 border rounded-xl overflow-hidden flex flex-col bg-white shadow-md border-slate-200">
                                <div className="bg-slate-50/80 flex items-center px-6 h-12 border-b text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                                    <div className="w-10 flex justify-center">
                                        <Checkbox 
                                            checked={products.length > 0 && products.every(p => selectedItems.has(p.sku_id))} 
                                            onCheckedChange={handleToggleSelectAllPage}
                                        />
                                    </div>
                                    <div className="w-48 px-3">Mã SKU</div>
                                    <div className="flex-1 px-3">Tên vật tư / hàng hóa</div>
                                    <div className="w-64 px-3">Nhóm vật tư</div>
                                    <div className="w-24 px-3 text-center">ĐVT</div>
                                </div>
                                <ScrollArea className="flex-1">
                                    {loading ? (
                                        <div className="flex flex-col items-center justify-center p-40 gap-4">
                                            <Loader2 className="h-12 w-12 animate-spin text-[#1A6B3C]" />
                                            <p className="text-sm font-medium text-slate-400 animate-pulse uppercase tracking-widest">Đang tải danh mục từ MISA...</p>
                                        </div>
                                    ) : products.length === 0 ? (
                                        <div className="p-32 text-center flex flex-col items-center gap-4">
                                            <div className="bg-slate-100 p-6 rounded-full border border-slate-200 shadow-inner">
                                                <Search className="h-12 w-12 text-slate-300" />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-lg font-bold text-slate-400 uppercase tracking-wider">Không tìm thấy sản phẩm</p>
                                                <p className="text-sm text-slate-400 italic">Vui lòng kiểm tra lại từ khóa hoặc đồng bộ MISA</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-100">
                                            {products.map(p => (
                                                <div 
                                                    key={p.sku_id} 
                                                    className={`flex items-center px-6 h-14 text-sm transition-all hover:bg-emerald-50/30 cursor-pointer group ${selectedItems.has(p.sku_id) ? 'bg-emerald-50/50' : ''}`}
                                                    onClick={() => handleToggleSelect(p)}
                                                >
                                                    <div className="w-10 flex justify-center" onClick={e => e.stopPropagation()}>
                                                        <Checkbox 
                                                            checked={selectedItems.has(p.sku_id)} 
                                                            onCheckedChange={() => handleToggleSelect(p)}
                                                            className="data-[state=checked]:bg-[#1A6B3C] data-[state=checked]:border-[#1A6B3C]"
                                                        />
                                                    </div>
                                                    <div className="w-48 px-3 font-mono text-xs font-bold text-[#1A6B3C] drop-shadow-sm">{p.sku_code}</div>
                                                    <div className="flex-1 px-3 font-semibold text-slate-700 leading-tight group-hover:text-[#1A6B3C] transition-colors">{p.product_name}</div>
                                                    <div className="w-64 px-3 text-xs font-medium text-slate-500">{(p.dim_product_groups as any)?.group_name || p.category || "-"}</div>
                                                    <div className="w-24 px-3 text-xs font-bold text-slate-400 text-center bg-slate-50 border rounded-md p-1 truncate">{p.unit || p.unit_id || "-"}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </ScrollArea>
                                {/* Footer / Pagination area */}
                                <div className="border-t bg-slate-50/50 p-4 flex items-center justify-between">
                                    <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                                        Tổng số bản ghi: <span className="text-[#1A6B3C] ml-1">{totalCount.toLocaleString()}</span>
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

                <div className="bg-white border-t px-6 py-3 flex items-center justify-end gap-3 shadow-lg z-20">
                    <Button 
                        variant="outline" 
                        onClick={() => onOpenChange(false)} 
                        disabled={submitting}
                        className="h-10 border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 font-bold uppercase text-[11px] tracking-widest"
                    >
                        Đóng lại
                    </Button>
                    <Button 
                        className="bg-[#1A6B3C] hover:bg-[#155730] min-w-[250px] h-10 font-bold uppercase text-[11px] tracking-[0.2em] shadow-xl shadow-emerald-900/10 transition-all active:scale-[0.98]" 
                        disabled={selectedItems.size === 0 || submitting}
                        onClick={handleAddSelected}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Đang xử lý...
                            </>
                        ) : (
                            `Xác nhận thêm ${selectedItems.size} sản phẩm`
                        )}
                    </Button>
                </div>
            </FullScreenDialogContent>
        </Dialog>
    );
}
