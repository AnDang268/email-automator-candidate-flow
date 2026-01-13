
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowLeft, Calendar, User, Search, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PageLoading } from "@/components/ui/loading-states";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";

export default function MobileTicketManager() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { profile } = useAuth();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<any[]>([]);

    // Create Form State
    const [isOpen, setIsOpen] = useState(false);
    const [newTicket, setNewTicket] = useState({
        warehouse: "KHO_TONG",
        note: "",
        check_date: format(new Date(), "yyyy-MM-dd") // Default to today
    });

    useEffect(() => {
        fetchTickets();
    }, []);

    const fetchTickets = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('inventory_tickets')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            toast({ title: "Lỗi tải phiếu", description: error.message, variant: "destructive" });
        } else {
            setTickets(data || []);
        }
        setLoading(false);
    };

    const handleCreateTicket = async () => {
        if (!profile) return;

        try {
            const { data, error } = await supabase.from('inventory_tickets').insert({
                warehouse: newTicket.warehouse,
                note: newTicket.note,
                check_date: newTicket.check_date || new Date(), // Fallback if empty (though input type date usually enforces format)
                created_by: profile.id,
                status: 'open'
            }).select().single();

            if (error) throw error;

            toast({ title: "Đã tạo phiếu", description: "Bắt đầu quét ngay!" });
            setIsOpen(false);
            // Navigate to detail immediately
            navigate(`/mobile-ticket/${data.id}`);

        } catch (e: any) {
            toast({ title: "Lỗi tạo phiếu", description: e.message, variant: "destructive" });
        }
    };

    if (loading) return <PageLoading />;

    return (
        <div className="min-h-screen bg-zinc-50 pb-20">
            {/* Header */}
            <div className="bg-white border-b border-zinc-200 sticky top-0 z-10 px-4 py-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                        <ArrowLeft className="text-zinc-600" />
                    </Button>
                    <h1 className="text-lg font-bold text-zinc-800">Phiếu Kiểm Kê</h1>
                </div>
                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4">
                            <Plus className="w-4 h-4 mr-1" /> Tạo Mới
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-xs rounded-xl">
                        <DialogHeader>
                            <DialogTitle>Tạo Phiếu Kiểm Mới</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Ngày kiểm kê</Label>
                                <Input
                                    type="date"
                                    value={newTicket.check_date}
                                    onChange={(e) => setNewTicket({ ...newTicket, check_date: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Kho kiểm kê</Label>
                                <Select
                                    value={newTicket.warehouse}
                                    onValueChange={(v) => setNewTicket({ ...newTicket, warehouse: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="KHO_TONG">KHO_TONG</SelectItem>
                                        <SelectItem value="KHO_SX">KHO_SX</SelectItem>
                                        <SelectItem value="KHO_BH">KHO_BH</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Ghi chú</Label>
                                <Input
                                    placeholder="VD: Kiểm cuối tháng..."
                                    value={newTicket.note}
                                    onChange={(e) => setNewTicket({ ...newTicket, note: e.target.value })}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreateTicket} className="w-full bg-blue-600">Tạo & Bắt đầu</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* List */}
            <div className="p-4 space-y-4">
                {tickets.length === 0 ? (
                    <div className="text-center py-10 text-zinc-500">
                        <p>Chưa có phiếu kiểm kê nào.</p>
                        <Button variant="link" onClick={() => setIsOpen(true)}>Tạo ngay</Button>
                    </div>
                ) : (
                    tickets.map(ticket => (
                        <Card key={ticket.id} className="active:scale-[0.98] transition-transform" onClick={() => navigate(`/mobile-ticket/${ticket.id}`)}>
                            <CardContent className="p-4 flex justify-between items-center">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${ticket.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {ticket.status === 'open' ? 'Đang kiểm' : 'Hoàn thành'}
                                        </span>
                                        <span className="text-zinc-400 text-xs flex items-center">
                                            <Calendar className="w-3 h-3 mr-1" />
                                            {format(new Date(ticket.created_at), 'dd/MM/yyyy')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 font-bold text-zinc-800">
                                        <Store className="w-4 h-4 text-zinc-500" />
                                        {ticket.warehouse}
                                    </div>
                                    {ticket.note && (
                                        <p className="text-sm text-zinc-500 mt-1 line-clamp-1">{ticket.note}</p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <ArrowLeft className="rotate-180 text-zinc-300 w-5 h-5" />
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
