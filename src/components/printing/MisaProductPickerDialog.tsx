import { useState, useEffect, useCallback } from "react";
import {
    Dialog,
    DialogContent,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, FilterX, Info } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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
    const pageSize = 50;

    // Selection State
    const [selectedItems, setSelectedItems] = useState<Map<string, any>>(new Map());

    // Fetch initial data (groups, warehouses)
    useEffect(() => {
        const fetchMetadata = async () => {
            const [grpRes, whRes] = await Promise.all([
                supabase.from('dim_product_groups').select('group_id, group_name').order('group_name'),
                supabase.from('inventory_warehouses').select('name').eq('is_active', true).order('name')
            ]);
            if (grpRes.data) setProductGroups(grpRes.data);
            if (whRes.data) setWarehouses(whRes.data);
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
                query = query.eq('group_id', selectedGroupId);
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
    }, [searchTerm, selectedGroupId, page, toast, pageSize]);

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
            const recordsToInsert = Array.from(selectedItems.values()).map(p => ({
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
                status: 'pending'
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
            <DialogContent className="max-w-none w-[98vw] h-[95vh] flex flex-col p-4 overflow-hidden">
                <DialogHeader className="px-2">
                    <DialogTitle className="text-2xl font-bold text-[#1A6B3C] flex items-center gap-2">
                        Chọn sản phẩm từ danh mục MISA
                    </DialogTitle>
                </DialogHeader>

                <TooltipProvider>
                    <div className="flex-1 overflow-hidden flex flex-col gap-4 mt-2">
                        {/* Section 1: Batch Setting Form - Expanded */}
                        <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                            <div className="flex items-center gap-2 mb-3 text-[#1A6B3C]">
                                <Info className="h-4 w-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Thiết lập thông tin in ấn hàng loạt</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-3">
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Số lượng in</Label>
                                    <Input 
                                        type="number" 
                                        min={1} 
                                        value={batchSettings.print_qty} 
                                        onChange={e => setBatchSettings({...batchSettings, print_qty: parseInt(e.target.value) || 0})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Kho (Ghi tem)</Label>
                                    <Input 
                                        list="wh-suggestions"
                                        placeholder="Nhập hoặc chọn..." 
                                        value={batchSettings.warehouse} 
                                        onChange={e => setBatchSettings({...batchSettings, warehouse: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                    <datalist id="wh-suggestions">
                                        {warehouses.map(w => <option key={w.name} value={w.name} />)}
                                    </datalist>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Số Lô (Lot No)</Label>
                                    <Input 
                                        placeholder="Nhập lô..." 
                                        value={batchSettings.lot_no} 
                                        onChange={e => setBatchSettings({...batchSettings, lot_no: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5 lg:col-span-1">
                                    <Label className="text-[11px] font-bold text-slate-600">Ngày SX (NSX)</Label>
                                    <Input 
                                        placeholder="dd/mm/yyyy" 
                                        value={batchSettings.production_date} 
                                        onChange={e => setBatchSettings({...batchSettings, production_date: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5 lg:col-span-1">
                                    <Label className="text-[11px] font-bold text-slate-600">Hạn dùng (HSD)</Label>
                                    <Input 
                                        placeholder="dd/mm/yyyy" 
                                        value={batchSettings.expiry_date} 
                                        onChange={e => setBatchSettings({...batchSettings, expiry_date: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Nhà CC (Vendor)</Label>
                                    <Input 
                                        placeholder="Nhà cung cấp..." 
                                        value={batchSettings.vendor} 
                                        onChange={e => setBatchSettings({...batchSettings, vendor: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Xuất xứ (Origin)</Label>
                                    <Input 
                                        placeholder="VD: Việt Nam, Trung Quốc..." 
                                        value={batchSettings.origin} 
                                        onChange={e => setBatchSettings({...batchSettings, origin: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Số PO (PO Number)</Label>
                                    <Input 
                                        placeholder="Mã PO..." 
                                        value={batchSettings.po_number} 
                                        onChange={e => setBatchSettings({...batchSettings, po_number: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Quy cách (Packaging)</Label>
                                    <Input 
                                        placeholder="VD: 50kg/bao, 12 hộp/thùng..." 
                                        value={batchSettings.packaging_spec} 
                                        onChange={e => setBatchSettings({...batchSettings, packaging_spec: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[11px] font-bold text-slate-600">Trọng lượng (Weight)</Label>
                                    <Input 
                                        placeholder="VD: 500g, 1kg..." 
                                        value={batchSettings.weight} 
                                        onChange={e => setBatchSettings({...batchSettings, weight: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                                <div className="space-y-1.5 md:col-span-2 lg:col-span-2">
                                    <Label className="text-[11px] font-bold text-slate-600">Ghi chú (Note)</Label>
                                    <Input 
                                        placeholder="Thông tin thêm..." 
                                        value={batchSettings.note} 
                                        onChange={e => setBatchSettings({...batchSettings, note: e.target.value})}
                                        className="h-9 focus:ring-[#1A6B3C]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Filters */}
                        <div className="flex gap-2 items-center bg-white p-2 rounded-lg border shadow-sm">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    placeholder="Tìm theo tên sản phẩm hoặc mã SKU..." 
                                    className="pl-9 h-10 border-none shadow-none focus-visible:ring-0" 
                                    value={searchTerm}
                                    onChange={e => {setSearchTerm(e.target.value); setPage(1);}}
                                />
                            </div>
                            <div className="h-6 w-[1px] bg-slate-200 mx-2" />
                            <Select value={selectedGroupId} onValueChange={v => {setSelectedGroupId(v); setPage(1);}}>
                                <SelectTrigger className="w-[250px] h-10 border-none shadow-none focus:ring-0">
                                    <SelectValue placeholder="Tất cả nhóm" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tất cả nhóm vật tư</SelectItem>
                                    {productGroups.map(g => (
                                        <SelectItem key={g.group_id} value={g.group_id}>{g.group_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button variant="ghost" size="icon" onClick={handleClearFilters} className="h-10 w-10 text-slate-400 hover:text-red-500">
                                <FilterX className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Section 3: Table with Selection */}
                        <div className="flex-1 border rounded-xl overflow-hidden flex flex-col bg-white shadow-sm">
                            <div className="bg-slate-50 flex items-center px-6 h-12 border-b text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                <div className="w-10">
                                    <Checkbox 
                                        checked={products.length > 0 && products.every(p => selectedItems.has(p.sku_id))} 
                                        onCheckedChange={handleToggleSelectAllPage}
                                    />
                                </div>
                                <div className="w-[150px]">Mã SKU</div>
                                <div className="flex-1">Tên sản phẩm</div>
                                <div className="w-[250px]">Nhóm hàng</div>
                                <div className="w-[100px] text-center">ĐVT</div>
                            </div>
                            <ScrollArea className="flex-1">
                                {loading ? (
                                    <div className="flex flex-col items-center justify-center p-32 gap-3">
                                        <Loader2 className="h-10 w-10 animate-spin text-[#1A6B3C]" />
                                        <span className="text-sm text-slate-400 animate-pulse">Đang tải dữ liệu MISA...</span>
                                    </div>
                                ) : products.length === 0 ? (
                                    <div className="p-20 text-center flex flex-col items-center gap-3">
                                        <div className="bg-slate-100 p-4 rounded-full">
                                            <Search className="h-8 w-8 text-slate-300" />
                                        </div>
                                        <span className="text-slate-400 italic">Không tìm thấy sản phẩm nào khớp với bộ lọc.</span>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {products.map(p => (
                                            <div 
                                                key={p.sku_id} 
                                                className={`flex items-center px-6 h-12 text-sm transition-all hover:bg-[#F2FBF6] cursor-pointer group ${selectedItems.has(p.sku_id) ? 'bg-[#EBF7F0]' : ''}`}
                                                onClick={() => handleToggleSelect(p)}
                                            >
                                                <div className="w-10" onClick={e => e.stopPropagation()}>
                                                    <Checkbox 
                                                        checked={selectedItems.has(p.sku_id)} 
                                                        onCheckedChange={() => handleToggleSelect(p)}
                                                        className="data-[state=checked]:bg-[#1A6B3C] data-[state=checked]:border-[#1A6B3C]"
                                                    />
                                                </div>
                                                <div className="w-[150px] font-mono text-xs font-semibold text-[#1A6B3C]">{p.sku_code}</div>
                                                <div className="flex-1 font-medium text-slate-700 truncate pr-4 group-hover:text-[#1A6B3C] transition-colors">{p.product_name}</div>
                                                <div className="w-[250px] text-xs text-slate-500">{(p.dim_product_groups as any)?.group_name || "-"}</div>
                                                <div className="w-[100px] text-xs text-slate-500 text-center">{p.unit || "-"}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                        </div>
                    </div>
                </TooltipProvider>

                <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-4 px-2 mt-2 gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-[#EBF7F0] px-4 py-2 rounded-lg border border-[#1A6B3C]/20">
                            <span className="text-xs font-medium text-slate-600">Đang chọn: </span>
                            <span className="text-sm font-bold text-[#1A6B3C]">{selectedItems.size}</span>
                            <span className="text-xs font-medium text-slate-600"> sản phẩm</span>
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
                    
                    <div className="flex gap-3 items-center">
                        <Button 
                            variant="ghost" 
                            onClick={() => onOpenChange(false)} 
                            disabled={submitting}
                            className="text-slate-500 hover:bg-slate-100"
                        >
                            Hủy bỏ
                        </Button>
                        <Button 
                            className="bg-[#1A6B3C] hover:bg-[#155730] min-w-[160px] h-11 text-base font-bold shadow-lg shadow-[#1A6B3C]/20 transition-all active:scale-95" 
                            disabled={selectedItems.size === 0 || submitting}
                            onClick={handleAddSelected}
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                    Đang xử lý...
                                </>
                            ) : (
                                `Xác nhận thêm (${selectedItems.size})`
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
