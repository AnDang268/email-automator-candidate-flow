
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowLeft, Calendar, User, Search, Store, Filter, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";

export default function MobileTicketManager() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { profile } = useAuth();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<any[]>([]);
    const [profilesMap, setProfilesMap] = useState<Record<string, string>>({});

    // Filter State
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        warehouse: "all",
        status: "all"
    });

    // Create Form State
    const [isOpen, setIsOpen] = useState(false);
    const [newTicket, setNewTicket] = useState({
        warehouse: "KHO_TONG",
        note: "",
        checker: "",
        check_date: format(new Date(), "yyyy-MM-dd") // Default to today
    });

    const fetchTickets = async () => {
        setLoading(true);
        let query = supabase
            .from('inventory_tickets')
            .select('*')
            .order('created_at', { ascending: false });

        if (filters.warehouse !== "all") {
            query = query.eq('warehouse', filters.warehouse);
        }
        if (filters.status !== "all") {
            query = query.eq('status', filters.status);
        }

        const { data, error } = await query;

        if (error) {
            toast({ title: "Lỗi tải phiếu", description: error.message, variant: "destructive" });
        } else {
            setTickets(data || []);
            // Fetch User Profiles for these tickets
            if (data && data.length > 0) {
                const userIds = Array.from(new Set(data.map(t => t.created_by).filter(Boolean)));
                if (userIds.length > 0) {
                    const { data: users } = await supabase
                        .from('profiles')
                        .select('id, full_name')
                        .in('id', userIds);

                    if (users) {
                        const map: Record<string, string> = {};
                        users.forEach(u => map[u.id] = u.full_name);
                        setProfilesMap(map);
                    }
                }
            }
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchTickets();
    }, [filters]);

    const handleCreateTicket = async () => {
        if (!profile) return;

        try {
            // Combine Checker into Note for now
            const combinedNote = newTicket.checker
                ? `${newTicket.checker} - ${newTicket.note}`
                : newTicket.note;

            const { data, error } = await supabase.from('inventory_tickets').insert({
                warehouse: newTicket.warehouse,
                note: combinedNote,
                check_date: newTicket.check_date || new Date(),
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

    if (loading && !tickets.length) return <PageLoading />;

    return (
        <div className="min-h-screen bg-zinc-50 pb-20">
            {/* Header */}
            <div className="bg-white border-b border-zinc-200 sticky top-0 z-10 shadow-sm">
                <div className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                            <ArrowLeft className="text-zinc-600" />
                        </Button>
                        <h1 className="text-lg font-bold text-zinc-800">Phiếu Kiểm Kê</h1>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className={showFilters || filters.warehouse !== 'all' || filters.status !== 'all' ? "text-blue-600 bg-blue-50" : "text-zinc-500"}
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            <Filter className="w-5 h-5" />
                        </Button>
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
                                        <Label>Người kiểm kho</Label>
                                        <Input
                                            placeholder="Tên người kiểm..."
                                            value={newTicket.checker}
                                            onChange={(e) => setNewTicket({ ...newTicket, checker: e.target.value })}
                                        />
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
                </div>

                {/* Filter Section */}
                {showFilters && (
                    <div className="px-4 py-3 bg-zinc-50 border-t border-zinc-100 grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-1">
                            <Label className="text-xs text-zinc-500">Kho</Label>
                            <Select
                                value={filters.warehouse}
                                onValueChange={(v) => setFilters(prev => ({ ...prev, warehouse: v }))}
                            >
                                <SelectTrigger className="h-9 bg-white">
                                    <SelectValue placeholder="Tất cả" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tất cả</SelectItem>
                                    <SelectItem value="KHO_TONG">KHO_TONG</SelectItem>
                                    <SelectItem value="KHO_SX">KHO_SX</SelectItem>
                                    <SelectItem value="KHO_BH">KHO_BH</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-zinc-500">Trạng thái</Label>
                            <Select
                                value={filters.status}
                                onValueChange={(v) => setFilters(prev => ({ ...prev, status: v }))}
                            >
                                <SelectTrigger className="h-9 bg-white">
                                    <SelectValue placeholder="Tất cả" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tất cả</SelectItem>
                                    <SelectItem value="open">Đang kiểm</SelectItem>
                                    <SelectItem value="completed">Đã xong</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
            </div>

            {/* List */}
            <div className="p-4 space-y-4">
                {tickets.length === 0 ? (
                    <div className="text-center py-10 text-zinc-500">
                        <p>Không tìm thấy phiếu nào.</p>
                        {filters.warehouse !== 'all' || filters.status !== 'all' ? (
                            <Button variant="link" onClick={() => setFilters({ warehouse: 'all', status: 'all' })}>Xóa bộ lọc</Button>
                        ) : (
                            <Button variant="link" onClick={() => setIsOpen(true)}>Tạo ngay</Button>
                        )}
                    </div>
                ) : (
                    tickets.map(ticket => (
                        <Card key={ticket.id} className="active:scale-[0.98] transition-transform" onClick={() => navigate(`/mobile-ticket/${ticket.id}`)}>
                            <CardContent className="p-4 flex justify-between items-center">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant="outline" className={`${ticket.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-blue-50 text-blue-700 border-blue-200'} font-normal`}>
                                            {ticket.status === 'open' ? 'Đang kiểm' : 'Hoàn thành'}
                                        </Badge>
                                        <span className="text-zinc-400 text-xs flex items-center">
                                            <Calendar className="w-3 h-3 mr-1" />
                                            {ticket.check_date ? format(new Date(ticket.check_date), 'dd/MM/yyyy') : format(new Date(ticket.created_at), 'dd/MM/yyyy')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 font-bold text-zinc-800 text-base">
                                        <Store className="w-4 h-4 text-zinc-500" />
                                        {ticket.warehouse}
                                    </div>
                                    <div className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                                        <User className="w-3 h-3" />
                                        {/* Show Creator Name */}
                                        {profilesMap[ticket.created_by] || 'Unknown'}
                                        {ticket.note && (
                                            <span className="ml-1 border-l pl-2 border-zinc-300 italic line-clamp-1 max-w-[150px]">
                                                {ticket.note}
                                            </span>
                                        )}
                                    </div>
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
