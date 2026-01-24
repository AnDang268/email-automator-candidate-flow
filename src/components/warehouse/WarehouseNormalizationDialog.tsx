import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface WarehouseNormalizationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function WarehouseNormalizationDialog({ open, onOpenChange, onSuccess }: WarehouseNormalizationDialogProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);

    const [validWarehouses, setValidWarehouses] = useState<any[]>([]);
    const [legacyWarehouses, setLegacyWarehouses] = useState<{ name: string, count: number }[]>([]);

    // Mapping state: { "Kho A": "KHO_HCM" }
    const [mapping, setMapping] = useState<Record<string, string>>({});

    useEffect(() => {
        if (open) {
            analyzeData();
        }
    }, [open]);

    const analyzeData = async () => {
        setAnalyzing(true);
        setLegacyWarehouses([]);
        setMapping({});

        try {
            // 1. Fetch Valid Warehouses
            const { data: validData } = await supabase
                .from('inventory_warehouses')
                .select('*')
                .order('name');

            const validList = validData || [];
            setValidWarehouses(validList);
            const validNames = new Set(validList.map(w => w.name));

            // 2. Fetch All Distinct Warehouses currently used
            // Since we don't have a direct "distinct count" RPC, we used paginated strategy or just raw SQL if possible.
            // Client side aggregation is safer for moderate datasets (e.g. < 50k rows).
            // Let's use a "Group By" approach via RPC if available, or just fetch distinct column.

            // Fallback: Fetch all distinct warehouses from the column
            // We can reuse the logic we built for filters, but we need COUNTS here to be useful.

            // Optimization: Use a simple RPC to get group counts
            const { data: groupedData, error } = await supabase.rpc('get_warehouse_counts');

            let finalLegacy: { name: string, count: number }[] = [];

            if (!error && groupedData) {
                // RPC returned data: [{ warehouse: 'A', count: 10 }]
                finalLegacy = (groupedData as any[]).map(item => ({
                    name: item.warehouse || '(Empty)',
                    count: item.count
                }));
            } else {
                // Fallback if RPC doesn't exist (likely): Fetch all and aggregate client side (Heavy but accurate)
                // Or just use the distinct values and query counts individually (Slow)
                // Let's assume we can fetch just the 'warehouse' column for analysis. If strict RLS allows.

                // Better Fallback: Just fetch distinct values and assume count is "Unknown" or query individually?
                // Let's try to query just unique warehouses first.

                const { data: distinctdata } = await supabase
                    .from('printing_products')
                    .select('warehouse')
                    .not('warehouse', 'is', null);

                if (distinctdata) {
                    const counts: Record<string, number> = {};
                    distinctdata.forEach((r: any) => {
                        const w = r.warehouse || '(Empty)';
                        counts[w] = (counts[w] || 0) + 1;
                    });

                    finalLegacy = Object.entries(counts).map(([name, count]) => ({ name, count }));
                }
            }

            // 3. Filter invalid
            const invalidList = finalLegacy.filter(item => !validNames.has(item.name));
            setLegacyWarehouses(invalidList.sort((a, b) => b.count - a.count));

        } catch (e: any) {
            console.error("Analysis failed", e);
            toast({ title: "Analysis Failed", description: e.message, variant: "destructive" });
        } finally {
            setAnalyzing(false);
        }
    };

    const handleMapChange = (legacyName: string, targetName: string) => {
        if (legacyName === targetName) {
            const newMap = { ...mapping };
            delete newMap[legacyName];
            setMapping(newMap);
            return;
        }
        setMapping(prev => ({ ...prev, [legacyName]: targetName }));
    };

    const handleExecute = async () => {
        const updates = Object.entries(mapping);
        if (updates.length === 0) return;

        if (!confirm(`Are you sure you want to Normalize ${updates.length} warehouse names? This will update records in the database.`)) return;

        setLoading(true);
        try {
            let totalUpdated = 0;

            for (const [oldName, newName] of updates) {
                const searchName = oldName === '(Empty)' ? null : oldName;

                let query = supabase
                    .from('printing_products')
                    .update({ warehouse: newName })

                if (searchName === null) {
                    query = query.is('warehouse', null);
                } else {
                    query = query.eq('warehouse', searchName);
                }

                const { data, error } = await query.select('id'); // Select to get count

                if (error) throw error;
                if (data) totalUpdated += data.length;
            }

            toast({ title: "Normalization Complete", description: `Updated ${totalUpdated} records.` });
            onSuccess();
            onOpenChange(false);
        } catch (e: any) {
            console.error("Update failed", e);
            toast({ title: "Update Failed", description: e.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Data Normalization (Chuẩn hóa dữ liệu)</DialogTitle>
                    <DialogDescription>
                        Identify warehouse names that do not match the official list and map them to correct values.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden p-1">
                    {analyzing ? (
                        <div className="flex flex-col items-center justify-center h-40 space-y-4">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <span className="text-muted-foreground">Scanning database for discrepancies...</span>
                        </div>
                    ) : legacyWarehouses.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 space-y-4 text-green-600">
                            <CheckCircle2 className="h-12 w-12" />
                            <span className="font-medium">All data is clean! No unknown warehouses found.</span>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full space-y-4">
                            <div className="flex items-center justify-between bg-amber-50 p-3 rounded-lg border border-amber-200">
                                <div className="flex items-center gap-2 text-amber-800">
                                    <AlertTriangle className="h-5 w-5" />
                                    <span className="font-medium">Found {legacyWarehouses.length} unknown warehouse names.</span>
                                </div>
                                <div className="text-sm text-amber-700">
                                    Map them below to fix.
                                </div>
                            </div>

                            <div className="grid grid-cols-12 gap-4 px-2 font-medium text-sm text-muted-foreground border-b pb-2">
                                <div className="col-span-4">Legacy Name (Found)</div>
                                <div className="col-span-2 text-center">Count</div>
                                <div className="col-span-1 text-center"></div>
                                <div className="col-span-5">Map To (New Value)</div>
                            </div>

                            <ScrollArea className="flex-1 h-[400px]">
                                <div className="space-y-2 p-2">
                                    {legacyWarehouses.map((item, idx) => (
                                        <div key={idx} className="grid grid-cols-12 gap-4 items-center bg-slate-50 p-2 rounded border hover:bg-slate-100 transition-colors">
                                            <div className="col-span-4 font-medium truncate" title={item.name}>
                                                {item.name}
                                            </div>
                                            <div className="col-span-2 text-center">
                                                <Badge variant="secondary">{item.count}</Badge>
                                            </div>
                                            <div className="col-span-1 flex justify-center text-muted-foreground">
                                                <ArrowRight className="h-4 w-4" />
                                            </div>
                                            <div className="col-span-5">
                                                <Select
                                                    value={mapping[item.name]}
                                                    onValueChange={(val) => handleMapChange(item.name, val)}
                                                >
                                                    <SelectTrigger className="h-8">
                                                        <SelectValue placeholder="Select target..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {validWarehouses.map(w => (
                                                            <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </div>
                    )}
                </div>

                <DialogFooter className="mt-4 border-t pt-4">
                    <div className="flex-1 text-sm text-muted-foreground flex items-center">
                        {Object.keys(mapping).length > 0 && (
                            <span>Ready to update <b>{Object.keys(mapping).length}</b> warehouse types.</span>
                        )}
                    </div>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        onClick={handleExecute}
                        disabled={loading || Object.keys(mapping).length === 0}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Normalize Data
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
