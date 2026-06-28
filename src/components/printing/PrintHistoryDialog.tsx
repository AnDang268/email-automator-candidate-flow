
import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Loader2, Printer, Calendar, Search, Check, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PrintLog {
    id: string;
    product_id: string;
    sku: string;
    product_name: string;
    print_qty: number;
    printed_at: string;
    template_name?: string;
    label_width?: number;
    label_height?: number;
}

interface PrintHistoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onApplyTemplate?: (templateName: string, width: number, height: number) => void;
}

export function PrintHistoryDialog({ open, onOpenChange, onApplyTemplate }: PrintHistoryDialogProps) {
    const [logs, setLogs] = useState<PrintLog[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (open) {
            fetchLogs();
            setSearchTerm("");
        }
    }, [open]);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('printing_logs')
                .select('*')
                .order('printed_at', { ascending: false })
                .limit(100);

            if (error) throw error;
            setLogs(data || []);
        } catch (error) {
            console.error("Error fetching print logs:", error);
        } finally {
            setLoading(false);
        }
    };

    // Local filtering
    const filteredLogs = logs.filter(log => 
        log.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.template_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${log.label_width}x${log.label_height}`.includes(searchTerm)
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent data-size="xlarge" className="max-w-4xl w-[90vw] max-h-[90vh] flex flex-col p-6 gap-0 rounded-2xl">
                <DialogHeader className="flex flex-row items-center justify-between pr-8 border-b pb-4">
                    <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                        <Printer className="w-5 h-5 text-[#1A6B3C]" />
                        Print History Logs
                    </DialogTitle>
                    <div className="flex items-center gap-3">
                        <Badge variant="outline" className="font-bold text-slate-500 border-slate-200">
                            Last 100 entries
                        </Badge>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={fetchLogs} 
                            disabled={loading}
                            className="h-8 w-8 text-slate-400 hover:text-slate-600 rounded-lg"
                            title="Refresh logs"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>
                </DialogHeader>

                {/* Local Search input */}
                <div className="px-1 py-3 border-b flex items-center gap-3 bg-slate-50/50 rounded-xl mt-3 mx-1">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Quick filter by SKU, product name, or template size..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-10 h-10 border-slate-200 bg-white shadow-inner rounded-lg text-sm"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-hidden mt-4 border rounded-xl shadow-inner">
                    <ScrollArea className="h-[55vh]">
                        <Table>
                            <TableHeader className="bg-slate-50 sticky top-0 z-10 border-b">
                                <TableRow>
                                    <TableHead className="w-[160px]">Time</TableHead>
                                    <TableHead className="w-[150px]">SKU</TableHead>
                                    <TableHead>Product</TableHead>
                                    <TableHead className="w-[200px]">Template</TableHead>
                                    <TableHead className="text-right w-[80px]">Qty</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-40 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <Loader2 className="w-8 h-8 animate-spin text-[#1A6B3C]" />
                                                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider animate-pulse">Loading history...</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : filteredLogs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-40 text-center text-slate-400 text-sm italic">
                                            No matching logs found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <TableRow key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="text-slate-500 font-mono text-xs">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3 text-slate-400" />
                                                    {format(new Date(log.printed_at), "dd/MM/yyyy HH:mm:ss")}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-semibold text-xs font-mono text-emerald-800">{log.sku}</TableCell>
                                            <TableCell className="max-w-[200px] truncate font-medium text-slate-700" title={log.product_name}>
                                                {log.product_name}
                                            </TableCell>
                                            <TableCell className="text-slate-500 text-xs">
                                                {(() => {
                                                    const templateName = log.template_name || "Mẫu mặc định";
                                                    const labelWidth = log.label_width || 50;
                                                    const labelHeight = log.label_height || 50;
                                                    
                                                    return (
                                                        <div className="flex items-center justify-between gap-2 group/btn">
                                                            <div className="flex flex-col gap-0.5">
                                                                <span className="font-semibold text-slate-700">{templateName}</span>
                                                                <span className="text-[10px] text-slate-400 font-mono">Size: {labelWidth}x{labelHeight}mm</span>
                                                            </div>
                                                            {onApplyTemplate && (
                                                                <Button 
                                                                    variant="outline" 
                                                                    size="sm" 
                                                                    className="h-7 px-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 hover:text-white hover:bg-emerald-600 border-emerald-100 hover:border-emerald-600 rounded-lg flex items-center gap-1 shadow-sm opacity-100 lg:opacity-0 lg:group-hover/btn:opacity-100 transition-all shrink-0"
                                                                    onClick={() => {
                                                                        onApplyTemplate(templateName, labelWidth, labelHeight);
                                                                        onOpenChange(false);
                                                                    }}
                                                                >
                                                                    <Check className="w-3.5 h-3.5" /> Apply
                                                                </Button>
                                                            )}
                                                        </div>
                                                    );
                                                })()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant="outline" className="bg-[#1A6B3C]/5 text-[#1A6B3C] border-[#1A6B3C]/10 font-bold">
                                                    {log.print_qty}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    );
}

