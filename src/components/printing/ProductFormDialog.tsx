import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface ProductFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    productToEdit?: any; // If null, create mode
    onSuccess: () => void;
}

export function ProductFormDialog({ open, onOpenChange, productToEdit, onSuccess }: ProductFormDialogProps) {
    interface FormData {
        sku: string;
        product_name: string;
        product_group: string;
        lot_no: string;
        expiry_date: string;
        production_date: string;
        vendor: string;
        origin: string;
        unit: string;
        warehouse: string;
        stock_qty: number;
        print_qty: number;
        po_number: string;
        packaging_spec: string;
        weight: string;
        serial_no: string;
        note: string;
    }

    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    useEffect(() => {
        const fetchWarehouses = async () => {
            const { data } = await supabase.from('inventory_warehouses').select('*').eq('is_active', true).order('name');
            if (data) setWarehouses(data);
        };
        fetchWarehouses();
    }, []);

    const [formData, setFormData] = useState<FormData>({
        sku: "",
        product_name: "",
        product_group: "",
        lot_no: "",
        expiry_date: "",
        production_date: "",
        vendor: "",
        origin: "",
        unit: "",
        warehouse: "", // Default to empty, force user to select
        stock_qty: 0,
        print_qty: 1, // Default
        po_number: "",
        packaging_spec: "",
        weight: "",
        serial_no: "",
        note: ""
    });


    useEffect(() => {
        if (productToEdit) {
            setFormData({
                sku: productToEdit.sku || "",
                product_name: productToEdit.product_name || "",
                product_group: productToEdit.product_group || "",
                lot_no: productToEdit.lot_no || "",
                expiry_date: productToEdit.expiry_date || "",
                production_date: productToEdit.production_date || "",
                vendor: productToEdit.vendor || "",
                origin: productToEdit.origin || "",
                unit: productToEdit.unit || "",
                warehouse: productToEdit.warehouse || "",
                stock_qty: productToEdit.stock_qty || 0,
                print_qty: productToEdit.print_qty !== undefined ? productToEdit.print_qty : 1,
                po_number: productToEdit.po_number || "",
                packaging_spec: productToEdit.packaging_spec || "",
                weight: productToEdit.weight || "",
                serial_no: productToEdit.serial_no || "",
                note: productToEdit.note || ""
            });
        } else {
            // Reset
            setFormData({
                sku: "",
                product_name: "",
                product_group: "",
                lot_no: "",
                expiry_date: "",
                production_date: "",
                vendor: "",
                origin: "",
                unit: "",
                warehouse: "",
                stock_qty: 0,
                print_qty: 1, // Default to 1
                po_number: "",
                packaging_spec: "",
                weight: "",
                serial_no: "",
                note: ""
            });
        }
    }, [productToEdit, open]);

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async () => {
        // Validation for SKU and Product Name
        if (!formData.sku || !formData.product_name) {
            toast({ title: "Validation Error", description: "SKU and Product Name are required", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            if (productToEdit) {
                // Update
                const { error } = await supabase
                    .from('printing_products')
                    .update({
                        ...formData,
                        print_qty: typeof formData.print_qty === 'number' ? formData.print_qty : 1, // Ensure number
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', productToEdit.id);
                if (error) throw error;
                toast({ title: "Product updated successfully" });
            } else {
                // Create
                const { error } = await supabase
                    .from('printing_products')
                    .insert({
                        ...formData,
                        status: 'pending', // Default status
                        print_qty: typeof formData.print_qty === 'number' ? formData.print_qty : 1, // Ensure number
                        import_idx: Date.now()
                    });
                if (error) throw error;
                toast({ title: "Product created successfully" });
            }
            onSuccess();
            onOpenChange(false);
        } catch (e: any) {
            console.error(e);
            toast({ title: "Error", description: e.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>{productToEdit ? "Edit Product" : "Create New Product"}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>SKU *</Label>
                            <Input value={formData.sku} onChange={(e) => handleChange('sku', e.target.value)} placeholder="Product Code" />
                        </div>
                        <div className="space-y-2">
                            <Label>Group/Category</Label>
                            <Input value={formData.product_group} onChange={(e) => handleChange('product_group', e.target.value)} placeholder="Category/Group" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Product Name *</Label>
                        <Input value={formData.product_name} onChange={(e) => handleChange('product_name', e.target.value)} placeholder="Full Product Name" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Lot No</Label>
                            <Input value={formData.lot_no} onChange={(e) => handleChange('lot_no', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Expiry Date (HSD)</Label>
                            <Input value={formData.expiry_date} onChange={(e) => handleChange('expiry_date', e.target.value)} placeholder="DD/MM/YYYY" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Warehouse</Label>
                        <Select
                            value={formData.warehouse}
                            onValueChange={(val) => handleChange('warehouse', val)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select Warehouse" />
                            </SelectTrigger>
                            <SelectContent>
                                {warehouses.map((w) => (
                                    <SelectItem key={w.id} value={w.name}>
                                        {w.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Production Date</Label>
                            <Input value={formData.production_date} onChange={(e) => handleChange('production_date', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Stock Qty</Label>
                            <Input
                                type="number"
                                value={formData.stock_qty}
                                onChange={(e) => setFormData(prev => ({ ...prev, stock_qty: parseInt(e.target.value) || 0 }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Print Qty</Label>
                            <Input
                                type="number"
                                value={formData.print_qty}
                                onChange={(e) => setFormData(prev => ({ ...prev, print_qty: parseInt(e.target.value) || 0 }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Unit</Label>
                            <Input value={formData.unit} onChange={(e) => handleChange('unit', e.target.value)} placeholder="Pcs, Box..." />
                        </div>
                        <div className="space-y-2">
                            <Label>Origin</Label>
                            <Input value={formData.origin} onChange={(e) => handleChange('origin', e.target.value)} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Vendor</Label>
                        <Input value={formData.vendor} onChange={(e) => handleChange('vendor', e.target.value)} />
                    </div>


                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>PO Number</Label>
                            <Input value={formData.po_number} onChange={(e) => handleChange('po_number', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Packaging Spec</Label>
                            <Input value={formData.packaging_spec} onChange={(e) => handleChange('packaging_spec', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Weight</Label>
                            <Input value={formData.weight} onChange={(e) => handleChange('weight', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Serial No</Label>
                            <Input value={formData.serial_no} onChange={(e) => handleChange('serial_no', e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Note / Sheet</Label>
                        <Input value={formData.note} onChange={(e) => handleChange('note', e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {productToEdit ? "Save Changes" : "Create Product"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog >
    );
}
