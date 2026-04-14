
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
import { Loader2, Printer, Calendar } from "lucide-react";

interface PrintLog {
    id: string;
    product_id: string;
    sku: string;
    product_name: string;
    print_qty: number;
    printed_at: string;
}

interface PrintHistoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function PrintHistoryDialog({ open, onOpenChange }: PrintHistoryDialogProps) {
    const [logs, setLogs] = useState<PrintLog[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (open) {
            fetchLogs();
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader className="flex flex-row items-center justify-between pr-8">
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Printer className="w-5 h-5 text-red-600" />
                        Lịch sử in tem
                    </DialogTitle>
                    <Badge variant="secondary" className="font-normal">
                        100 bản ghi gần nhất
                    </Badge>
                </DialogHeader>

                <div className="flex-1 overflow-hidden mt-4 border rounded-md">
                    <ScrollArea className="h-[60vh]">
                        <Table>
                            <TableHeader className="bg-slate-50 sticky top-0 z-10">
                                <TableRow>
                                    <TableHead className="w-[180px]">Thời gian</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead>Sản phẩm</TableHead>
                                    <TableHead className="text-right">SL In</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-40 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                                                <p className="text-slate-500">Đang tải lịch sử...</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : logs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-40 text-center text-slate-500">
                                            Chưa có lịch sử in nào.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logs.map((log) => (
                                        <TableRow key={log.id} className="hover:bg-slate-50/50">
                                            <TableCell className="text-slate-500 font-mono text-xs">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {format(new Date(log.printed_at), "dd/MM/yyyy HH:mm:ss")}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-semibold text-slate-700">{log.sku}</TableCell>
                                            <TableCell className="max-w-[250px] truncate" title={log.product_name}>
                                                {log.product_name}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-100">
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
