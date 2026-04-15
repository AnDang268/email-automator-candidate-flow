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
import { Loader2, Search, FilterX } from "lucide-react";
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
        expiry_date: ""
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
        const allInPageSelected = products.every(p => selectedItems.has(p.sku_id));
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
                status: 'pending',
                note: 'MISA Source'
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
            <DialogContent className="max-w-5xl flex flex-col h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-[#1A6B3C]">Chọn sản phẩm từ danh mục MISA</DialogTitle>
                </DialogHeader>

                <div className="flex-1 overflow-hidden flex flex-col gap-4">
                    {/* Section 1: Batch Setting Form */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 grid grid-cols-5 gap-3">
                        <div className="col-span-1 space-y-1.5">
                            <Label className="text-xs font-bold">Số lượng in</Label>
                            <Input 
                                type="number" 
                                min={1} 
                                value={batchSettings.print_qty} 
                                onChange={e => setBatchSettings({...batchSettings, print_qty: parseInt(e.target.value) || 0})}
                                className="h-9"
                            />
                        </div>
                        <div className="col-span-1 space-y-1.5">
                            <Label className="text-xs font-bold">Kho (Ghi tem)</Label>
                            <Input 
                                list="warehouse-suggestions"
                                placeholder="Nhập hoặc chọn..." 
                                value={batchSettings.warehouse} 
                                onChange={e => setBatchSettings({...batchSettings, warehouse: e.target.value})}
                                className="h-9"
                            />
                            <datalist id="warehouse-suggestions">
                                {warehouses.map(w => <option key={w.name} value={w.name} />)}
                            </datalist>
                        </div>
                        <div className="col-span-1 space-y-1.5">
                            <Label className="text-xs font-bold">Số Lô (Lot No)</Label>
                            <Input 
                                placeholder="Nhập lô..." 
                                value={batchSettings.lot_no} 
                                onChange={e => setBatchSettings({...batchSettings, lot_no: e.target.value})}
                                className="h-9"
                            />
                        </div>
                        <div className="col-span-1 space-y-1.5">
                            <Label className="text-xs font-bold">NSX / HSD</Label>
                            <div className="flex gap-1">
                                <Input 
                                    placeholder="NSX" 
                                    value={batchSettings.production_date} 
                                    onChange={e => setBatchSettings({...batchSettings, production_date: e.target.value})}
                                    className="h-9 text-[10px] px-2"
                                />
                                <Input 
                                    placeholder="HSD" 
                                    value={batchSettings.expiry_date} 
                                    onChange={e => setBatchSettings({...batchSettings, expiry_date: e.target.value})}
                                    className="h-9 text-[10px] px-2"
                                />
                            </div>
                        </div>
                        <div className="col-span-1 flex items-end">
                            <div className="text-[10px] text-muted-foreground bg-white p-2 border rounded italic w-full">
                                Thông tin sẽ gán cho tất cả SP được chọn.
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Filters */}
                    <div className="flex gap-2 items-center">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Tìm theo tên hoặc mã SKU..." 
                                className="pl-9 h-10" 
                                value={searchTerm}
                                onChange={e => {setSearchTerm(e.target.value); setPage(1);}}
                            />
                        </div>
                        <Select value={selectedGroupId} onValueChange={v => {setSelectedGroupId(v); setPage(1);}}>
                            <SelectTrigger className="w-[200px] h-10">
                                <SelectValue placeholder="Tất cả nhóm" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tất cả nhóm</SelectItem>
                                {productGroups.map(g => (
                                    <SelectItem key={g.group_id} value={g.group_id}>{g.group_name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="ghost" size="icon" onClick={handleClearFilters} className="h-10 w-10">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Section 3: Table with Selection */}
                    <div className="flex-1 border rounded-md overflow-hidden flex flex-col bg-white">
                        <div className="bg-slate-50 flex items-center px-4 h-10 border-b text-xs font-bold text-muted-foreground uppercase">
                            <div className="w-10">
                                <Checkbox 
                                    checked={products.length > 0 && products.every(p => selectedItems.has(p.sku_id))} 
                                    onCheckedChange={handleToggleSelectAllPage}
                                />
                            </div>
                            <div className="w-[120px]">Mã SKU</div>
                            <div className="flex-1">Tên sản phẩm</div>
                            <div className="w-[150px]">Nhóm hàng</div>
                            <div className="w-[80px]">ĐVT</div>
                        </div>
                        <ScrollArea className="flex-1">
                            {loading ? (
                                <div className="flex items-center justify-center p-20">
                                    <Loader2 className="h-8 w-8 animate-spin text-[#1A6B3C]" />
                                </div>
                            ) : products.length === 0 ? (
                                <div className="p-10 text-center text-muted-foreground italic">
                                    Không tìm thấy sản phẩm nào. Vui lòng đồng bộ MISA hoặc đổi bộ lọc.
                                </div>
                            ) : (
                                <div>
                                    {products.map(p => (
                                        <div 
                                            key={p.sku_id} 
                                            className={`flex items-center px-4 h-11 border-b text-sm transition-colors hover:bg-slate-50 cursor-pointer ${selectedItems.has(p.sku_id) ? 'bg-red-50/30' : ''}`}
                                            onClick={() => handleToggleSelect(p)}
                                        >
                                            <div className="w-10" onClick={e => e.stopPropagation()}>
                                                <Checkbox 
                                                    checked={selectedItems.has(p.sku_id)} 
                                                    onCheckedChange={() => handleToggleSelect(p)}
                                                />
                                            </div>
                                            <div className="w-[120px] font-mono text-xs text-[#1A6B3C]">{p.sku_code}</div>
                                            <div className="flex-1 font-medium truncate pr-4">{p.product_name}</div>
                                            <div className="w-[150px] text-xs truncate">{(p.dim_product_groups as any)?.group_name || "-"}</div>
                                            <div className="w-[80px] text-xs">{p.unit || "-"}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                </div>

                <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-4">
                    <div className="text-sm font-medium">
                        Đang chọn: <span className="text-red-600 font-bold">{selectedItems.size}</span> sản phẩm
                    </div>
                    <div className="flex gap-2 items-center">
                        {totalCount > pageSize && (
                            <PaginationControls 
                                currentPage={page}
                                totalPages={Math.ceil(totalCount / pageSize)}
                                totalItems={totalCount}
                                itemsPerPage={pageSize}
                                onPageChange={setPage}
                                label="sản phẩm"
                            />
                        )}
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Hủy</Button>
                        <Button 
                            className="bg-[#1A6B3C] hover:bg-[#155730] min-w-[120px]" 
                            disabled={selectedItems.size === 0 || submitting}
                            onClick={handleAddSelected}
                        >
                            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            Xác nhận thêm
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
