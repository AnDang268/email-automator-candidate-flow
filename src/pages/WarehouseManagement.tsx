
import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ui/responsive-layout";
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
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { WarehouseNormalizationDialog } from "@/components/warehouse/WarehouseNormalizationDialog";

export default function WarehouseManagement({ isEmbedded = false }: { isEmbedded?: boolean }) {
    const { toast } = useToast();
    const { can } = usePermissions();
    const [loading, setLoading] = useState(true);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    
    // Pagination & Filters
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 15;

    // Dialog States
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isNormalizationOpen, setIsNormalizationOpen] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

    // Form States
    const [editingItem, setEditingItem] = useState<any>(null);
    const [newItem, setNewItem] = useState({
        code: "",
        name: "",
        address: "",
        is_active: true
    });
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);

    useEffect(() => {
        fetchWarehouses();
    }, []);

    // Reset pagination on filter change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const filteredWarehouses = warehouses.filter((w) => {
        const matchesSearch = searchTerm === '' || 
            (w.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (w.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (w.address || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' ||
            (statusFilter === 'active' && w.is_active) ||
            (statusFilter === 'inactive' && !w.is_active);
        return matchesSearch && matchesStatus;
    });

    const totalPages = Math.ceil(filteredWarehouses.length / itemsPerPage);
    const paginatedWarehouses = filteredWarehouses.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const fetchWarehouses = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('inventory_warehouses')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) {
            toast({ title: "Lỗi tải dữ liệu", description: error.message, variant: "destructive" });
        } else {
            setWarehouses(data || []);
        }
        setLoading(false);
    };

    const handleCreate = async () => {
        if (!newItem.code || !newItem.name) {
            toast({ title: "Lỗi", description: "Vui lòng nhập Mã và Tên kho.", variant: "destructive" });
            return;
        }

        try {
            const { error } = await supabase.from('inventory_warehouses').insert({
                code: newItem.code.toUpperCase(),
                name: newItem.name,
                address: newItem.address,
                is_active: newItem.is_active
            });

            if (error) throw error;

            toast({ title: "Thành công", description: "Đã thêm kho mới." });
            setIsCreateOpen(false);
            setNewItem({ code: "", name: "", address: "", is_active: true });
            fetchWarehouses();
        } catch (e: any) {
            toast({ title: "Lỗi", description: e.message, variant: "destructive" });
        }
    };

    const handleUpdate = async () => {
        if (!editingItem) return;

        try {
            const { error, data } = await supabase
                .from('inventory_warehouses')
                .update({
                    name: editingItem.name,
                    address: editingItem.address,
                    is_active: editingItem.is_active
                })
                .eq('id', editingItem.id)
                .select();

            if (error) throw error;
            if (!data || data.length === 0) throw new Error("Không thể cập nhật.");

            toast({ title: "Thành công", description: "Đã cập nhật thông tin kho." });
            setIsEditOpen(false);
            setEditingItem(null);
            fetchWarehouses();
        } catch (e: any) {
            toast({ title: "Lỗi cập nhật", description: e.message, variant: "destructive" });
        }
    };

    const confirmDelete = (id: string) => {
        setItemToDelete(id);
        setDeleteConfirmOpen(true);
    };

    const handleDelete = async () => {
        if (!itemToDelete) return;

        try {
            const { error } = await supabase
                .from('inventory_warehouses')
                .delete()
                .eq('id', itemToDelete);

            if (error) throw error;

            toast({ title: "Thành công", description: "Đã xóa kho." });
            setDeleteConfirmOpen(false);
            setItemToDelete(null);
            fetchWarehouses();
        } catch (e: any) {
            toast({ title: "Lỗi xóa", description: "Không thể xóa kho.", variant: "destructive" });
        }
    };

    const openEdit = (item: any) => {
        setEditingItem({ ...item });
        setIsEditOpen(true);
    };

    if (loading) return <PageLoading />;

    return (
        <div className={isEmbedded ? "flex flex-col h-full" : "page-container flex flex-col h-screen overflow-hidden"}>
            {!isEmbedded && (
                <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
                    <PageHeader
                        title="Quản lý Kho hàng"
                        description="Danh sách các kho hàng trong hệ thống."
                        breadcrumbs={[
                            { label: "Trang chủ", href: "/" },
                            { label: "Kho hàng", href: "/warehouse" }
                        ]}
                        actions={
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setIsNormalizationOpen(true)}
                                    disabled={!can.check('master_data.edit')}
                                >
                                    Chuẩn hóa dữ liệu
                                </Button>
                                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                                    <DialogTrigger asChild>
                                        <Button size="sm" disabled={!can.check('master_data.add')}>
                                            <Plus className="mr-2 h-4 w-4" /> Thêm Kho
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Thêm Kho Mới</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4">
                                            <div className="space-y-2">
                                                <Label>Mã Kho (*)</Label>
                                                <Input
                                                    placeholder="VD: KHO_HCM"
                                                    value={newItem.code}
                                                    onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Tên Kho (*)</Label>
                                                <Input
                                                    placeholder="VD: Kho Hồ Chí Minh"
                                                    value={newItem.name}
                                                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Địa chỉ</Label>
                                                <Input
                                                    placeholder="Địa chỉ kho..."
                                                    value={newItem.address}
                                                    onChange={(e) => setNewItem({ ...newItem, address: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Switch
                                                    id="active-mode"
                                                    checked={newItem.is_active}
                                                    onCheckedChange={(checked) => setNewItem({ ...newItem, is_active: checked })}
                                                />
                                                <Label htmlFor="active-mode">Đang hoạt động</Label>
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button onClick={handleCreate}>Lưu lại</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        }
                    />
                </div>
            )}

            <div className={isEmbedded ? "flex-1 overflow-y-auto" : "page-body flex-1 overflow-y-auto p-6"}>
                <div className={isEmbedded ? "w-full space-y-6" : "max-w-7xl mx-auto space-y-6"}>
                    {isEmbedded && (
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-lg font-semibold">Quản lý kho hàng</h3>
                                <p className="text-sm text-muted-foreground">Danh sách các kho hàng trong hệ thống</p>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setIsNormalizationOpen(true)}
                                    disabled={!can.check('master_data.edit')}
                                >
                                    Chuẩn hóa
                                </Button>
                                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                                    <DialogTrigger asChild>
                                        <Button size="sm" disabled={!can.check('master_data.add')}>
                                            <Plus className="mr-2 h-4 w-4" /> Thêm Kho
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Thêm Kho Mới</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4">
                                            <div className="space-y-2">
                                                <Label>Mã Kho (*)</Label>
                                                <Input
                                                    placeholder="VD: KHO_HCM"
                                                    value={newItem.code}
                                                    onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Tên Kho (*)</Label>
                                                <Input
                                                    placeholder="VD: Kho Hồ Chí Minh"
                                                    value={newItem.name}
                                                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Địa chỉ</Label>
                                                <Input
                                                    placeholder="Địa chỉ kho..."
                                                    value={newItem.address}
                                                    onChange={(e) => setNewItem({ ...newItem, address: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Switch
                                                    id="active-mode"
                                                    checked={newItem.is_active}
                                                    onCheckedChange={(checked) => setNewItem({ ...newItem, is_active: checked })}
                                                />
                                                <Label htmlFor="active-mode">Đang hoạt động</Label>
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button onClick={handleCreate}>Lưu lại</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>
                    )}

            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Tìm kiếm kho hàng..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 min-h-[44px] md:min-h-[40px]"
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full md:w-48 min-h-[44px] md:min-h-[40px]">
                        <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Tất cả ({filteredWarehouses.length})</SelectItem>
                        <SelectItem value="active">Hoạt động ({filteredWarehouses.filter(w => w.is_active).length})</SelectItem>
                        <SelectItem value="inactive">Không hoạt động ({filteredWarehouses.filter(w => !w.is_active).length})</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Mã Kho</TableHead>
                            <TableHead>Tên Kho</TableHead>
                            <TableHead>Địa chỉ</TableHead>
                            <TableHead>Trạng thái</TableHead>
                            <TableHead className="text-right">Thao tác</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredWarehouses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                    Không tìm thấy dữ liệu kho.
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginatedWarehouses.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.code}</TableCell>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell>{item.address || '-'}</TableCell>
                                    <TableCell>
                                        {item.is_active ? (
                                            <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                                                Hoạt động
                                            </Badge>
                                        ) : (
                                            <Badge variant="secondary">Ngưng hoạt động</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => openEdit(item)}
                                                disabled={!can.check('master_data.edit')}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-red-500 hover:text-red-600 hover:bg-red-50"
                                                onClick={() => confirmDelete(item.id)}
                                                disabled={!can.check('master_data.delete')}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={filteredWarehouses.length}
                itemsPerPage={itemsPerPage}
                label="kho hàng"
            />

            {/* Edit Dialog */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Sửa Thông Tin Kho</DialogTitle>
                    </DialogHeader>
                    {editingItem && (
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Mã Kho</Label>
                                <Input value={editingItem.code} disabled className="bg-muted" />
                            </div>
                            <div className="space-y-2">
                                <Label>Tên Kho (*)</Label>
                                <Input
                                    value={editingItem.name}
                                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Địa chỉ</Label>
                                <Input
                                    value={editingItem.address || ''}
                                    onChange={(e) => setEditingItem({ ...editingItem, address: e.target.value })}
                                />
                            </div>
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="edit-active-mode"
                                    checked={editingItem.is_active}
                                    onCheckedChange={(checked) => setEditingItem({ ...editingItem, is_active: checked })}
                                />
                                <Label htmlFor="edit-active-mode">Đang hoạt động</Label>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button onClick={handleUpdate}>Cập nhật</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Alert */}
            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                        <AlertDialogDescription>
                            Bạn có chắc chắn muốn xóa kho này? Hành động này không thể hoàn tác.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Hủy</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600">Xóa</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <WarehouseNormalizationDialog
                open={isNormalizationOpen}
                onOpenChange={setIsNormalizationOpen}
                onSuccess={() => {
                    toast({ title: "Done", description: "Normalization complete." });
                }}
            />
                </div>
            </div>
        </div>
    );
}
