import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowLeft, Calendar, User, Store, Filter, Edit, Trash2, Check, ChevronsUpDown, Search, Loader2 } from "lucide-react";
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
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { Badge } from "@/components/ui/badge";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function MobileTicketManager() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { profile } = useAuth();
    const { can } = usePermissions();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<any[]>([]);
    const [profilesMap, setProfilesMap] = useState<Record<string, string>>({});
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [checkers, setCheckers] = useState<any[]>([]);

    useEffect(() => {
        const fetchMasterData = async () => {
            const { data: ws } = await supabase.from('inventory_warehouses').select('*').eq('is_active', true).order('name');
            if (ws) setWarehouses(ws);

            const { data: us } = await supabase.from('employees').select('id, full_name, employee_code').eq('employment_status', 'ACTIVE').order('full_name');
            if (us) {
                setCheckers(us.map(u => ({
                    ...u,
                    full_name: u.full_name + (u.employee_code ? ` (${u.employee_code})` : '')
                })));
            }
        };

        useEffect(() => {
            fetchMasterData();
        }, []);

        // Also fetch when dialog opens to get latest data
        useEffect(() => {
            if (isOpen || isEditOpen) {
                fetchMasterData();
            }
        }, [isOpen, isEditOpen]);

        // Filter State
        const [showFilters, setShowFilters] = useState(false);
        const [filters, setFilters] = useState({
            warehouse: "all",
            status: "all"
        });

        // Create Form State
        const [isOpen, setIsOpen] = useState(false);
        const [newTicket, setNewTicket] = useState({
            warehouse: "",
            note: "",
            checker: "",
            check_date: format(new Date(), "yyyy-MM-dd") // Default to today
        });

        // Edit State
        const [isEditOpen, setIsEditOpen] = useState(false);
        const [editingTicket, setEditingTicket] = useState<any>(null);

        // Delete State
        const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
        const [ticketToDelete, setTicketToDelete] = useState<string | null>(null);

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

        const handleEditTicket = (ticket: any) => {
            setEditingTicket({
                id: ticket.id,
                warehouse: ticket.warehouse,
                note: ticket.note,
                checker: "",
                check_date: ticket.check_date ? format(new Date(ticket.check_date), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")
            });

            if (ticket.note && ticket.note.includes(" - ")) {
                const parts = ticket.note.split(" - ");
                setEditingTicket((prev: any) => ({
                    ...prev,
                    checker: parts[0],
                    note: parts.slice(1).join(" - ")
                }));
            } else {
                setEditingTicket((prev: any) => ({ ...prev, note: ticket.note, checker: "" }));
            }

            setIsEditOpen(true);
        };

        const saveEditedTicket = async () => {
            if (!editingTicket) return;

            try {
                const combinedNote = editingTicket.checker
                    ? `${editingTicket.checker} - ${editingTicket.note}`
                    : editingTicket.note;

                const { error } = await supabase
                    .from('inventory_tickets')
                    .update({
                        warehouse: editingTicket.warehouse,
                        note: combinedNote,
                        check_date: editingTicket.check_date
                    })
                    .eq('id', editingTicket.id);

                if (error) throw error;

                toast({ title: "Thành công", description: "Đã cập nhật phiếu kiểm." });
                setIsEditOpen(false);
                setEditingTicket(null);
                fetchTickets();

            } catch (e: any) {
                toast({ title: "Lỗi", description: e.message, variant: "destructive" });
            }
        };

        const confirmDelete = (id: string) => {
            setTicketToDelete(id);
            setDeleteConfirmOpen(true);
        };

        const handleDeleteTicket = async () => {
            if (!ticketToDelete) return;

            try {
                const { error } = await supabase
                    .from('inventory_tickets')
                    .delete()
                    .eq('id', ticketToDelete);

                if (error) throw error;

                toast({ title: "Đã xóa", description: "Phiếu kiểm kê đã được xóa." });
                setDeleteConfirmOpen(false);
                setTicketToDelete(null);
                fetchTickets();

            } catch (e: any) {
                toast({ title: "Lỗi xóa", description: "Không thể xóa phiếu này (có thể đã có dữ liệu quét).", variant: "destructive" });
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
                                {can.check("mobile_scanner.create") && (
                                    <DialogTrigger asChild>
                                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4">
                                            <Plus className="w-4 h-4 mr-1" /> Tạo Mới
                                        </Button>
                                    </DialogTrigger>
                                )}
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
                                                    <SelectValue placeholder="Chọn kho..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {warehouses.map(w => (
                                                        <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Người kiểm kho</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className={cn(
                                                            "w-full justify-between",
                                                            !newTicket.checker && "text-muted-foreground"
                                                        )}
                                                    >
                                                        {newTicket.checker
                                                            ? checkers.find(
                                                                (u) => u.full_name === newTicket.checker
                                                            )?.full_name
                                                            : "Chọn người kiểm..."}
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[300px] p-0" align="start">
                                                    <Command filter={(value, search) => {
                                                        const item = checkers.find(c => c.full_name === value);
                                                        if (!item) return 0;
                                                        const searchLower = search.toLowerCase();
                                                        const matchName = item.full_name.toLowerCase().includes(searchLower);
                                                        const matchEmail = item.email ? item.email.toLowerCase().includes(searchLower) : false;
                                                        const matchPhone = item.phone ? item.phone.toLowerCase().includes(searchLower) : false;
                                                        const matchCode = item.employee_code ? item.employee_code.toLowerCase().includes(searchLower) : false;

                                                        return (matchName || matchEmail || matchPhone || matchCode) ? 1 : 0;
                                                    }}>
                                                        <CommandInput placeholder="Tìm tên, email, sđt..." />
                                                        <CommandList>
                                                            <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                                                            <CommandGroup>
                                                                {checkers.map((u) => (
                                                                    <CommandItem
                                                                        value={u.full_name}
                                                                        key={u.id}
                                                                        onSelect={() => {
                                                                            setNewTicket({ ...newTicket, checker: u.full_name });
                                                                        }}
                                                                    >
                                                                        <Check
                                                                            className={cn(
                                                                                "mr-2 h-4 w-4",
                                                                                newTicket.checker === u.full_name
                                                                                    ? "opacity-100"
                                                                                    : "opacity-0"
                                                                            )}
                                                                        />
                                                                        <div className="flex flex-col">
                                                                            <span>{u.full_name}</span>
                                                                            {(u.email || u.phone) && (
                                                                                <span className="text-xs text-muted-foreground">
                                                                                    {[u.email, u.phone].filter(Boolean).join(" - ")}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </PopoverContent>
                                            </Popover>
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
                                        {warehouses.map(w => (
                                            <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                        ))}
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
                                    <div className="text-right flex flex-col gap-2 items-end">
                                        <ArrowLeft className="rotate-180 text-zinc-300 w-5 h-5 mb-2" />

                                        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                                            {can.check("mobile_scanner.edit") && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-zinc-400 hover:text-blue-600 hover:bg-blue-50"
                                                    onClick={() => handleEditTicket(ticket)}
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </Button>
                                            )}
                                            {can.check("mobile_scanner.delete") && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-zinc-400 hover:text-red-600 hover:bg-red-50"
                                                    onClick={() => confirmDelete(ticket.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
                {/* Edit Ticket Dialog */}
                <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogContent className="max-w-xs rounded-xl">
                        <DialogHeader>
                            <DialogTitle>Sửa Phiếu Kiểm</DialogTitle>
                        </DialogHeader>
                        {editingTicket && (
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Ngày kiểm kê</Label>
                                    <Input
                                        type="date"
                                        value={editingTicket.check_date}
                                        onChange={(e) => setEditingTicket({ ...editingTicket, check_date: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Kho kiểm kê</Label>
                                    <Select
                                        value={editingTicket.warehouse}
                                        onValueChange={(v) => setEditingTicket({ ...editingTicket, warehouse: v })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Chọn kho..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {warehouses.map(w => (
                                                <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Người kiểm kho</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant="outline"
                                                role="combobox"
                                                className={cn(
                                                    "w-full justify-between",
                                                    !editingTicket.checker && "text-muted-foreground"
                                                )}
                                            >
                                                {editingTicket.checker
                                                    ? checkers.find(
                                                        (u) => u.full_name === editingTicket.checker
                                                    )?.full_name
                                                    : "Chọn người kiểm..."}
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[300px] p-0" align="start">
                                            <Command filter={(value, search) => {
                                                const item = checkers.find(c => c.full_name === value);
                                                if (!item) return 0;
                                                const searchLower = search.toLowerCase();
                                                const matchName = item.full_name.toLowerCase().includes(searchLower);
                                                const matchEmail = item.email ? item.email.toLowerCase().includes(searchLower) : false;
                                                const matchPhone = item.phone ? item.phone.toLowerCase().includes(searchLower) : false;
                                                const matchCode = item.employee_code ? item.employee_code.toLowerCase().includes(searchLower) : false;

                                                return (matchName || matchEmail || matchPhone || matchCode) ? 1 : 0;
                                            }}>
                                                <CommandInput placeholder="Tìm tên, email, sđt..." />
                                                <CommandList>
                                                    <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                                                    <CommandGroup>
                                                        {checkers.map((u) => (
                                                            <CommandItem
                                                                value={u.full_name}
                                                                key={u.id}
                                                                onSelect={() => {
                                                                    setEditingTicket({ ...editingTicket, checker: u.full_name });
                                                                }}
                                                            >
                                                                <Check
                                                                    className={cn(
                                                                        "mr-2 h-4 w-4",
                                                                        editingTicket.checker === u.full_name
                                                                            ? "opacity-100"
                                                                            : "opacity-0"
                                                                    )}
                                                                />
                                                                <div className="flex flex-col">
                                                                    <span>{u.full_name}</span>
                                                                    {(u.email || u.phone) && (
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {[u.email, u.phone].filter(Boolean).join(" - ")}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>
                                </div>
                                <div className="space-y-2">
                                    <Label>Ghi chú</Label>
                                    <Input
                                        placeholder="Ghi chú..."
                                        value={editingTicket.note}
                                        onChange={(e) => setEditingTicket({ ...editingTicket, note: e.target.value })}
                                    />
                                </div>
                            </div>
                        )}
                        <DialogFooter>
                            <Button onClick={saveEditedTicket} className="w-full bg-blue-600">Lưu Thay Đổi</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Delete Confirmation Alert */}
                <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                    <AlertDialogContent className="max-w-xs rounded-xl">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                            <AlertDialogDescription>
                                Bạn có chắc muốn xóa phiếu kiểm kê này? Hành động này không thể hoàn tác.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Hủy</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteTicket} className="bg-red-600 hover:bg-red-700">
                                Xóa
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        );
    }
