import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowLeft, Calendar, User, Store, Filter, Edit, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { PageLoading } from "@/components/ui/loading-states";
import {
    Dialog,
    DialogContent,
    ScrollableDialogContent,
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
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

export default function MobileTicketManager() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { profile } = useAuth();
    const { can } = usePermissions();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<any[]>([]);
    const [profilesMap, setProfilesMap] = useState<Record<string, string>>({});
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [checkers, setCheckers] = useState<any[]>([]);

    // Pagination State
    const PAGE_SIZE = 10;
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // Filter State
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        warehouse: "all",
        status: "all",
        creator: "all"
    });
    const [creators, setCreators] = useState<any[]>([]);

    // Create Form State
    const [isOpen, setIsOpen] = useState(false);
    const [newTicket, setNewTicket] = useState({
        warehouse: "",
        note: "",
        checker_id: "",
        check_date: format(new Date(), "yyyy-MM-dd") // Default to today
    });

    // Edit State
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editingTicket, setEditingTicket] = useState<any>(null);

    // Delete State
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [ticketToDelete, setTicketToDelete] = useState<string | null>(null);

    const [userIdToEmployeeId, setUserIdToEmployeeId] = useState<Record<string, string>>({});
    const [isInitialized, setIsInitialized] = useState(false);

    // Bulk Delete State
    const [selectedTickets, setSelectedTickets] = useState<Set<string>>(new Set());
    const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

    // Toggle Selection
    const toggleSelectTicket = (id: string, checked: boolean) => {
        const newSet = new Set(selectedTickets);
        if (checked) {
            newSet.add(id);
        } else {
            newSet.delete(id);
        }
        setSelectedTickets(newSet);
    };

    // Toggle Select All
    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            const allIds = new Set(tickets.map(t => t.id));
            setSelectedTickets(allIds);
        } else {
            setSelectedTickets(new Set());
        }
    };

    // Handle Bulk Delete
    const handleBulkDelete = async () => {
        if (selectedTickets.size === 0) return;
        setLoading(true);
        try {
            if (!can.check("mobile_scanner.delete")) {
                throw new Error(t('mobileTicket.permissionDeleteError'));
            }

            const { error } = await supabase
                .from('inventory_tickets')
                .delete()
                .in('id', Array.from(selectedTickets));

            if (error) throw error;

            toast({ title: t('mobileTicket.deleteSuccessTitle'), description: t('mobileTicket.deleteSuccessDesc', { count: selectedTickets.size }) });
            setSelectedTickets(new Set());
            setIsBulkDeleteOpen(false);

            // Reload data
            setPage(0);
            setTickets([]);
            fetchTickets(0);

        } catch (error: any) {
            console.error("Delete error", error);
            toast({ title: t('mobileTicket.errorTitle'), description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const fetchMasterData = async () => {
        const { data: ws } = await supabase.from('inventory_warehouses').select('*').eq('is_active', true).order('name');
        if (ws) setWarehouses(ws);

        // Fetch employees for Checker assignment AND mapping
        // We need user_id to map profile -> employee
        const { data: us } = await supabase.from('employees').select('id, full_name, employee_code, email, phone, user_id').eq('employment_status', 'ACTIVE').order('full_name');
        if (us) {
            setCheckers(us);
            // Create map
            const map: Record<string, string> = {};
            us.forEach(u => {
                if (u.user_id) map[u.user_id] = u.id;
            });
            setUserIdToEmployeeId(map);
        }

        // Fetch profiles for Creator filter
        const { data: pros } = await supabase.from('profiles').select('id, full_name').order('full_name');
        if (pros) {
            setCreators(pros);
        }
    };



    const fetchTickets = useCallback(async (isLoadMore = false) => {
        if (isLoadMore) {
            setIsLoadingMore(true);
        } else {
            setLoading(true);
        }

        const currentPage = typeof isLoadMore === 'number' ? isLoadMore : (isLoadMore ? page + 1 : 0);
        const from = currentPage * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const tryFetch = async (useJoin: boolean) => {
            console.log("MobTicket: Fetching filters:", filters, "Creator:", filters.creator);

            let query = supabase
                .from('inventory_tickets')
                .select(useJoin ? '*, employees(full_name)' : '*', { count: 'exact' })
                .order('created_at', { ascending: false })
                .range(from, to);

            if (filters.warehouse !== "all") {
                query = query.eq('warehouse', filters.warehouse);
            }
            if (filters.status !== "all") {
                query = query.eq('status', filters.status);
            }

            // "Safest" Creator OR Checker Filter
            if (filters.creator !== "all") {
                const targetUserId = filters.creator;
                const targetEmployeeId = userIdToEmployeeId[targetUserId];
                console.log("Filtering by target user:", targetUserId, "Employee ID:", targetEmployeeId);

                if (targetEmployeeId) {
                    // Match either Created By User OR Assigned as Checker (Employee)
                    query = query.or(`created_by.eq.${targetUserId},checker_id.eq.${targetEmployeeId}`);
                } else {
                    // Fallback to just creator if no employee link found
                    query = query.eq('created_by', targetUserId);
                }
            }
            return await query;
        };

        let result = await tryFetch(true);

        if (result.error && result.error.message.includes('relationship')) {
            console.warn("Falling back to non-join query for inventory_tickets");
            result = await tryFetch(false);
        }

        if (result.error) {
            toast({ title: t('mobileTicket.loadError'), description: result.error.message, variant: "destructive" });
        } else {
            const data = (result.data || []) as any[];
            const count = result.count;

            if (currentPage > 0) {
                setTickets(prev => [...prev, ...data]);
            } else {
                setTickets(data);
            }
            setPage(currentPage);

            // Check if there are more items
            if (count !== null) {
                setHasMore(from + data.length < count);
            } else {
                // Fallback if count is not available
                setHasMore(data.length === PAGE_SIZE);
            }

            // Fetch User Profiles for these NEW tickets
            if (data && data.length > 0) {
                const userIds = Array.from(new Set(data.map(t => t.created_by).filter(Boolean))) as string[];
                const missingUserIds = userIds.filter(id => !profilesMap[id]); // Only fetch missing

                if (missingUserIds.length > 0) {
                    const { data: users } = await supabase
                        .from('profiles')
                        .select('id, full_name')
                        .in('id', missingUserIds);

                    if (users) {
                        setProfilesMap(prev => {
                            const newMap = { ...prev };
                            users.forEach(u => newMap[u.id] = u.full_name);
                            return newMap;
                        });
                    }
                }
            }
        }
        setLoading(false);
        setIsLoadingMore(false);
    }, [filters, page, userIdToEmployeeId]);

    // Load Master Data
    useEffect(() => {
        fetchMasterData();
    }, []);

    // Set Default Filter to Current User
    useEffect(() => {
        if (!isInitialized && profile?.id && Object.keys(userIdToEmployeeId).length > 0) {
            setFilters(prev => ({ ...prev, creator: profile.id }));
            setIsInitialized(true);
        } else if (!isInitialized && profile?.id) {
            setFilters(prev => ({ ...prev, creator: profile.id }));
            setIsInitialized(true);
        }
    }, [profile, isInitialized, userIdToEmployeeId]);

    // NEW: Auto-select Current User as Checker when Open Create Dialog
    useEffect(() => {
        if (isOpen && !newTicket.checker_id && profile?.id) {
            const myEmployeeId = userIdToEmployeeId[profile.id];
            if (myEmployeeId) {
                setNewTicket(prev => ({ ...prev, checker_id: myEmployeeId }));
            } else {
                const foundChecker = checkers.find(c => c.user_id === profile.id);
                if (foundChecker) {
                    setNewTicket(prev => ({ ...prev, checker_id: foundChecker.id }));
                }
            }
        }
    }, [isOpen, profile, userIdToEmployeeId, checkers]);

    // Fetch Tickets when filters change
    useEffect(() => {
        fetchTickets();
    }, [filters]); 

    const handleCreateTicket = async () => {
        if (!profile) return;

        try {
            const { data, error } = await supabase.from('inventory_tickets').insert({
                warehouse: newTicket.warehouse,
                note: newTicket.note,
                checker_id: newTicket.checker_id || null,
                check_date: newTicket.check_date || new Date(),
                created_by: profile.id,
                status: 'open'
            }).select().single();

            if (error) throw error;

            toast({ title: t('mobileTicket.createSuccessTitle'), description: t('mobileTicket.createSuccessDesc') });
            setIsOpen(false);
            setPage(0);
            setTickets([]);
            fetchTickets(0);

        } catch (e: any) {
            toast({ title: t('mobileTicket.createErrorTitle'), description: e.message, variant: "destructive" });
        }
    };

    const handleEditTicket = (ticket: any) => {
        setEditingTicket({
            id: ticket.id,
            warehouse: ticket.warehouse,
            note: ticket.note,
            checker_id: ticket.checker_id || "",
            check_date: ticket.check_date ? format(new Date(ticket.check_date), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")
        });

        setIsEditOpen(true);
    };

    const saveEditedTicket = async () => {
        if (!editingTicket) return;

        try {
            const { error } = await supabase
                .from('inventory_tickets')
                .update({
                    warehouse: editingTicket.warehouse,
                    note: editingTicket.note,
                    checker_id: editingTicket.checker_id || null,
                    check_date: editingTicket.check_date
                })
                .eq('id', editingTicket.id);

            if (error) throw error;

            toast({ title: t('common.success') || t('mobileTicket.deleteSuccessTitle'), description: t('mobileTicket.updateSuccessDesc') });
            setIsEditOpen(false);
            setEditingTicket(null);
            setPage(0);
            setTickets([]);
            fetchTickets(0);

        } catch (e: any) {
            toast({ title: t('mobileTicket.errorTitle'), description: e.message, variant: "destructive" });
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

            toast({ title: t('mobileTicket.deleteSuccessTitle'), description: t('mobileTicket.deleteSuccessDescSingle') });
            setDeleteConfirmOpen(false);
            setTicketToDelete(null);
            setPage(0);
            setTickets([]);
            fetchTickets(0);

        } catch (error) {
            toast({ title: t('mobileTicket.errorTitle'), description: t('mobileTicket.deleteErrorDescSingle'), variant: "destructive" });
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
                        <h1 className="text-lg font-bold text-zinc-800">{t('mobileTicket.title')}</h1>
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

                        {(true || can.check("mobile_scanner.add")) && (
                            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                                <DialogTrigger asChild>
                                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4">
                                        <Plus className="w-4 h-4 mr-1" /> {t('mobileTicket.createBtn')}
                                    </Button>
                                </DialogTrigger>
                                <ScrollableDialogContent className="max-w-xs rounded-xl">
                                    <DialogHeader>
                                        <DialogTitle>{t('mobileTicket.createNew')}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                            <Label>{t('mobileTicket.auditDate')}</Label>
                                            <Input
                                                type="date"
                                                value={newTicket.check_date}
                                                onChange={(e) => setNewTicket({ ...newTicket, check_date: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>{t('mobileTicket.filters.warehouse')}</Label>
                                            <Select
                                                value={newTicket.warehouse}
                                                onValueChange={(v) => setNewTicket({ ...newTicket, warehouse: v })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('mobileTicket.selectWarehouse')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {warehouses.map(w => (
                                                        <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>{t('mobileTicket.checker')}</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className={cn(
                                                            "w-full justify-between",
                                                            !newTicket.checker_id && "text-muted-foreground"
                                                        )}
                                                    >
                                                        {newTicket.checker_id
                                                            ? checkers.find((u) => u.id === newTicket.checker_id)?.full_name
                                                            : t('mobileTicket.selectChecker')}
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[300px] p-0" align="start">
                                                    <Command filter={(value, search) => {
                                                        const item = checkers.find(c => c.id === value);
                                                        if (!item) return 0;
                                                        const searchLower = search.toLowerCase();
                                                        return (
                                                            item.full_name.toLowerCase().includes(searchLower) ||
                                                            item.employee_code?.toLowerCase().includes(searchLower) ||
                                                            item.email?.toLowerCase().includes(searchLower)
                                                        ) ? 1 : 0;
                                                    }}>
                                                        <CommandInput placeholder={t('mobileTicket.findEmployee')} />
                                                        <CommandList>
                                                            <CommandEmpty>{t('mobileTicket.employeeNotFound')}</CommandEmpty>
                                                            <CommandGroup>
                                                                {checkers.map((u) => (
                                                                    <CommandItem
                                                                        value={u.id}
                                                                        key={u.id}
                                                                        onSelect={() => {
                                                                            setNewTicket({ ...newTicket, checker_id: u.id });
                                                                        }}
                                                                    >
                                                                        <Check
                                                                            className={cn(
                                                                                "mr-2 h-4 w-4",
                                                                                newTicket.checker_id === u.id ? "opacity-100" : "opacity-0"
                                                                            )}
                                                                        />
                                                                        <div className="flex flex-col">
                                                                            <span>{u.full_name}</span>
                                                                            <span className="text-[10px] text-muted-foreground">{u.employee_code}</span>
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
                                            <Label>{i18n.language === 'vi' ? 'Ghi chú' : 'Notes'}</Label>
                                            <Input
                                                placeholder={i18n.language === 'vi' ? 'Ghi chú...' : 'Notes...'}
                                                value={newTicket.note}
                                                onChange={(e) => setNewTicket({ ...newTicket, note: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button onClick={handleCreateTicket} className="w-full bg-blue-600">{i18n.language === 'vi' ? 'Tạo & Bắt đầu' : 'Create & Start'}</Button>
                                    </DialogFooter>
                                </ScrollableDialogContent>
                            </Dialog>
                        )}
                    </div>
                </div>

                {/* Filter Section */}
                {showFilters && (
                    <div className="px-4 py-3 bg-zinc-50 border-t border-zinc-100 grid grid-cols-1 md:grid-cols-3 gap-3 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-1">
                            <Label className="text-xs text-zinc-500">{t('mobileTicket.filters.warehouse')}</Label>
                            <Select
                                value={filters.warehouse}
                                onValueChange={(v) => setFilters(prev => ({ ...prev, warehouse: v }))}
                            >
                                <SelectTrigger className="h-9 bg-white">
                                    <SelectValue placeholder={i18n.language === 'vi' ? 'Tất cả' : 'All'} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{i18n.language === 'vi' ? 'Tất cả' : 'All'}</SelectItem>
                                    {warehouses.map(w => (
                                        <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-zinc-500">{t('mobileTicket.filters.creator')}</Label>
                            <Select
                                value={filters.creator}
                                onValueChange={(v) => setFilters(prev => ({ ...prev, creator: v }))}
                            >
                                <SelectTrigger className="h-9 bg-white">
                                    <SelectValue placeholder={i18n.language === 'vi' ? 'Tất cả' : 'All'} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{i18n.language === 'vi' ? 'Tất cả' : 'All'}</SelectItem>
                                    {creators.map(c => (
                                        <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-zinc-500">{t('mobileTicket.filters.status')}</Label>
                            <Select
                                value={filters.status}
                                onValueChange={(v) => setFilters(prev => ({ ...prev, status: v }))}
                            >
                                <SelectTrigger className="h-9 bg-white">
                                    <SelectValue placeholder={i18n.language === 'vi' ? 'Tất cả' : 'All'} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{i18n.language === 'vi' ? 'Tất cả' : 'All'}</SelectItem>
                                    <SelectItem value="open">{t('mobileTicket.statusOpen')}</SelectItem>
                                    <SelectItem value="completed">{t('mobileTicket.statusCompleted')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
            </div>

            {/* Action Bar */}
            <div className="px-4 py-2 flex items-center justify-between bg-white/50 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                    <Checkbox
                        checked={tickets.length > 0 && selectedTickets.size === tickets.length}
                        onCheckedChange={(c) => toggleSelectAll(!!c)}
                    />
                    <span className="text-sm text-zinc-600">{t('hr.selectAll')}</span>
                </div>
                {selectedTickets.size > 0 && can.check("mobile_scanner.delete") && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setIsBulkDeleteOpen(true)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        {t('mobileTicket.delete')} ({selectedTickets.size})
                    </Button>
                )}
            </div>

            {/* Ticket List */}
            <div className="p-4 space-y-4">
                {tickets.length === 0 ? (
                    <div className="text-center py-10 text-zinc-500">
                        <p>{t('mobileTicket.emptyTickets')}</p>
                        <Button variant="link" onClick={() => setFilters({ warehouse: 'all', status: 'all', creator: 'all' })}>{t('mobileTicket.clearFilters')}</Button>
                    </div>
                ) : (
                    tickets.map(ticket => (
                        <Card key={ticket.id} className="active:scale-[0.98] transition-transform" onClick={() => navigate(`/mobile-ticket/${ticket.id}`)}>
                            <CardContent className="p-4 flex items-center gap-3">
                                <Checkbox
                                    checked={selectedTickets.has(ticket.id)}
                                    onCheckedChange={(c) => toggleSelectTicket(ticket.id, !!c)}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant="outline" className={cn(
                                            "font-normal",
                                            ticket.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-blue-50 text-blue-700 border-blue-200'
                                        )}>
                                            {ticket.status === 'open' ? t('mobileTicket.statusOpen') : t('mobileTicket.statusCompleted')}
                                        </Badge>
                                        <span className="text-zinc-400 text-[10px] flex items-center">
                                            <Calendar className="w-3 h-3 mr-1" />
                                            {ticket.check_date ? format(new Date(ticket.check_date), 'dd/MM/yyyy') : format(new Date(ticket.created_at), 'dd/MM/yyyy')}
                                        </span>
                                    </div>
                                    <div className="flex flex-col mb-1">
                                        <span className="text-blue-600 font-mono text-[10px] font-semibold">
                                            {ticket.code || '#' + ticket.id.slice(0, 6)}
                                        </span>
                                        <div className="flex items-center gap-1.5 font-bold text-zinc-800 text-sm truncate">
                                            <Store className="w-4 h-4 text-zinc-400 shrink-0" />
                                            {warehouses.find(w => w.code === ticket.warehouse)?.name || ticket.warehouse}
                                        </div>
                                    </div>
                                    <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <User className="w-3 h-3" />
                                            {profilesMap[ticket.created_by] || '...'}
                                        </div>
                                        {ticket.employees?.full_name && (
                                            <div className="flex items-center gap-1 text-blue-600 font-medium">
                                                <div className="w-1 h-3 bg-zinc-200"></div>
                                                Kiểm: {ticket.employees.full_name}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="shrink-0 flex flex-col items-end gap-2 ml-4">
                                    <ArrowLeft className="rotate-180 text-zinc-300 w-5 h-5" />
                                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                                        {can.check("mobile_scanner.edit") && (
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-blue-600" onClick={() => handleEditTicket(ticket)}>
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                        )}
                                        {can.check("mobile_scanner.delete") && (
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-red-600" onClick={() => confirmDelete(ticket.id)}>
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

            {/* Edit Dialog */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <ScrollableDialogContent className="max-w-xs rounded-xl">
                    <DialogHeader>
                        <DialogTitle>{t('mobileTicket.editTicketTitle')}</DialogTitle>
                    </DialogHeader>
                    {editingTicket && (
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>{t('mobileTicket.auditDate')}</Label>
                                <Input
                                    type="date"
                                    value={editingTicket.check_date}
                                    onChange={(e) => setEditingTicket({ ...editingTicket, check_date: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('mobileTicket.auditWarehouse')}</Label>
                                <Select
                                    value={editingTicket.warehouse}
                                    onValueChange={(v) => setEditingTicket({ ...editingTicket, warehouse: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('mobileTicket.selectWarehouse')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {warehouses.map(w => (
                                            <SelectItem key={w.code} value={w.code}>{w.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>{t('mobileTicket.checker')}</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            className={cn(
                                                "w-full justify-between",
                                                !editingTicket.checker_id && "text-muted-foreground"
                                            )}
                                        >
                                            {editingTicket.checker_id
                                                ? checkers.find((u) => u.id === editingTicket.checker_id)?.full_name
                                                : t('mobileTicket.selectChecker')}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command filter={(value, search) => {
                                            const item = checkers.find(c => c.id === value);
                                            if (!item) return 0;
                                            const searchLower = search.toLowerCase();
                                            return (
                                                item.full_name.toLowerCase().includes(searchLower) ||
                                                item.employee_code?.toLowerCase().includes(searchLower)
                                            ) ? 1 : 0;
                                        }}>
                                            <CommandInput placeholder={t('mobileTicket.findEmployee')} />
                                            <CommandList>
                                                <CommandEmpty>{t('mobileTicket.employeeNotFound')}</CommandEmpty>
                                                <CommandGroup>
                                                    {checkers.map((u) => (
                                                        <CommandItem
                                                            value={u.id}
                                                            key={u.id}
                                                            onSelect={() => {
                                                                setEditingTicket({ ...editingTicket, checker_id: u.id });
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    editingTicket.checker_id === u.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            <div className="flex flex-col">
                                                                <span>{u.full_name}</span>
                                                                <span className="text-[10px] text-muted-foreground">{u.employee_code}</span>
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
                                <Label>{t('interviewer.notes')}</Label>
                                <Input
                                    placeholder={t('interviewer.notes') + '...'}
                                    value={editingTicket.note}
                                    onChange={(e) => setEditingTicket({ ...editingTicket, note: e.target.value })}
                                />
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button onClick={saveEditedTicket} className="w-full bg-blue-600">{t('mobileTicket.saveChanges')}</Button>
                    </DialogFooter>
                </ScrollableDialogContent>
            </Dialog>

            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <AlertDialogContent className="max-w-xs rounded-xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('mobileTicket.confirmDeleteTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('mobileTicket.confirmDeleteDesc')}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('mobileTicket.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteTicket} className="bg-red-600">{t('mobileTicket.delete')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <AlertDialogContent className="max-w-xs rounded-xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('mobileTicket.confirmBulkDeleteTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('mobileTicket.confirmBulkDeleteDesc', { count: selectedTickets.size })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('mobileTicket.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleBulkDelete} className="bg-red-600 hover:bg-red-700">{t('mobileTicket.delete')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
