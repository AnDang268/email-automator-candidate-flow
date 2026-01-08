import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Plus, Wrench, Trash2, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface AssetMaintenanceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    assetId: string;
    assetName: string;
}

interface MaintenanceLog {
    id: string;
    maintenance_date: string;
    maintenance_type: string;
    cost: number;
    performed_by: string;
    notes: string;
    status: string;
    created_at: string;
}

interface MaintenanceType {
    value: string;
    label: string;
    color: string;
}

// Default fallback in case DB fetch fails
const defaultMaintenanceTypes: MaintenanceType[] = [
    { value: 'WARRANTY', label: 'Bảo hành', color: 'bg-purple-100 text-purple-800' },
    { value: 'REPAIR', label: 'Sửa chữa', color: 'bg-red-100 text-red-800' },
    { value: 'MAINTENANCE', label: 'Bảo trì định kỳ', color: 'bg-blue-100 text-blue-800' },
    { value: 'UPGRADE', label: 'Nâng cấp', color: 'bg-green-100 text-green-800' },
    { value: 'INSPECTION', label: 'Kiểm kê / Kiểm tra', color: 'bg-gray-100 text-gray-800' },
    { value: 'DISPOSAL', label: 'Hủy / Thanh lý', color: 'bg-gray-800 text-white' },
    { value: 'LIQUIDATION', label: 'Thanh lý (Bán)', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'LOST', label: 'Báo mất', color: 'bg-orange-100 text-orange-800' },
    { value: 'OTHER', label: 'Khác', color: 'bg-gray-100 text-gray-800' },
];

export const AssetMaintenanceDialog: React.FC<AssetMaintenanceDialogProps> = ({
    open,
    onOpenChange,
    assetId,
    assetName,
}) => {
    const { toast } = useToast();
    const { user } = useAuth();
    const [logs, setLogs] = useState<MaintenanceLog[]>([]);
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState<'list' | 'add'>('list');

    // Form state
    const [formData, setFormData] = useState({
        maintenance_date: new Date().toISOString().split('T')[0],
        maintenance_type: 'REPAIR',
        cost: '',
        performed_by: '',
        notes: '',
        status: 'COMPLETED'
    });
    const [submitting, setSubmitting] = useState(false);
    const [editingLogId, setEditingLogId] = useState<string | null>(null);

    useEffect(() => {
        if (open && assetId) {
            fetchLogs();
            setView('list');
            setEditingLogId(null);
        }
    }, [open, assetId]);

    const resetForm = () => {
        setFormData({
            maintenance_date: new Date().toISOString().split('T')[0],
            maintenance_type: 'REPAIR',
            cost: '',
            performed_by: '',
            notes: '',
            status: 'COMPLETED'
        });
        setEditingId(null);
    };

    const fetchMaintenanceTypes = async () => {
        try {
            const { data, error } = await supabase
                .from('app_config')
                .select('value')
                .eq('key', 'maintenance_types_list')
                .maybeSingle();

            if (error) {
                console.warn('Error fetching maintenance types:', error);
                return;
            }

            if (data?.value && typeof data.value === 'object' && 'types' in data.value) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const types = (data.value as any).types as MaintenanceType[];
                if (Array.isArray(types)) {
                    setMaintenanceTypes(types);
                }
            }
        } catch (error) {
            console.error('Error parsing maintenance types:', error);
        }
    };

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('asset_maintenance_logs')
                .select('*')
                .eq('asset_id', assetId)
                .order('maintenance_date', { ascending: false });

            if (error) {
                // If table doesn't exist yet, handle gracefully
                if (error.code === '42P01') {
                    console.warn('Maintenance logs table not found');
                    setLogs([]);
                    return;
                }
                throw error;
            };
            setLogs(data || []);
        } catch (error) {
            console.error('Error fetching maintenance logs:', error);
            toast({
                title: "Lỗi",
                description: "Không thể tải lịch sử bảo trì",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (log: MaintenanceLog) => {
        setEditingLogId(log.id);
        setFormData({
            maintenance_date: log.maintenance_date,
            maintenance_type: log.maintenance_type,
            cost: log.cost ? String(log.cost) : '',
            performed_by: log.performed_by || '',
            notes: log.notes || '',
            status: log.status
        });
        setView('add');
    };

    const handleAddNew = () => {
        setEditingLogId(null);
        setFormData({
            maintenance_date: new Date().toISOString().split('T')[0],
            maintenance_type: 'REPAIR',
            cost: '',
            performed_by: '',
            notes: '',
            status: 'COMPLETED'
        });
        setView('add');
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        try {
            setSubmitting(true);

            const payload = {
                asset_id: assetId,
                maintenance_date: formData.maintenance_date,
                maintenance_type: formData.maintenance_type,
                cost: formData.cost ? Number(formData.cost) : 0,
                performed_by: formData.performed_by,
                notes: formData.notes,
                status: formData.status,
                created_by: user.id
            };

            let error;

            if (editingLogId) {
                // Update existing query
                const { error: updateError } = await supabase
                    .from('asset_maintenance_logs')
                    .update(payload)
                    .eq('id', editingLogId);
                error = updateError;
            } else {
                // Insert new query
                const { error: insertError } = await supabase
                    .from('asset_maintenance_logs')
                    .insert([payload]);
                error = insertError;
            }

            if (error) throw error;

            toast({
                title: "Thành công",
                description: editingLogId ? "Đã cập nhật ghi nhận bảo trì" : "Đã thêm ghi nhận bảo trì mới",
            });

            // Reset form and reload
            handleAddNew(); // Reset to default state
            setView('list');
            fetchLogs();

        } catch (error) {
            console.error('Error saving maintenance log:', error);
            toast({
                title: "Lỗi",
                description: "Không thể lưu ghi nhận bảo trì",
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            const { error } = await supabase
                .from('asset_maintenance_logs')
                .delete()
                .eq('id', id);

            if (error) throw error;

            toast({
                title: "Đã xóa",
                description: "Đã xóa lịch sử bảo trì"
            });

            fetchLogs();
        } catch (error) {
            console.error("Error deleting log:", error);
            toast({
                title: "Lỗi",
                description: "Không thể xóa bản ghi",
                variant: "destructive"
            });
        }
    }

    const getTypeLabel = (type: string) => {
        return maintenanceTypes.find(t => t.value === type) || { label: type, color: 'bg-gray-100' };
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Wrench className="h-5 w-5" />
                        Lịch sử bảo trì & sửa chữa
                    </DialogTitle>
                    <DialogDescription>
                        Tài sản: <span className="font-semibold text-foreground">{assetName}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden flex flex-col min-h-[300px]">
                    {view === 'list' ? (
                        <div className="flex flex-col h-full gap-4">
                            <div className="flex justify-between items-center">
                                <h3 className="text-sm font-medium text-muted-foreground">Danh sách ghi nhận</h3>
                                <Button size="sm" onClick={handleAddNew}>
                                    <Plus className="h-4 w-4 mr-1" />
                                    Thêm mới
                                </Button>
                            </div>

                            {loading ? (
                                <div className="flex items-center justify-center flex-1">
                                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : logs.length === 0 ? (
                                <div className="flex flex-col items-center justify-center flex-1 text-muted-foreground border-2 border-dashed rounded-lg p-8">
                                    <Wrench className="h-8 w-8 mb-2 opacity-50" />
                                    <p>Chưa có ghi nhận bảo trì nào</p>
                                </div>
                            ) : (
                                <ScrollArea className="flex-1 -mx-6 px-6">
                                    <div className="space-y-4 pb-4">
                                        {logs.map((log) => {
                                            const typeInfo = getTypeLabel(log.maintenance_type);
                                            return (
                                                <div key={log.id} className="flex flex-col space-y-2 p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors">
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="secondary" className={typeInfo.color}>
                                                                {typeInfo.label}
                                                            </Badge>
                                                            <span className="text-sm text-muted-foreground flex items-center gap-1">
                                                                <Calendar className="h-3 w-3" />
                                                                {format(new Date(log.maintenance_date), 'dd/MM/yyyy')}
                                                            </span>
                                                        </div>

                                                        <div className="flex gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-muted-foreground hover:text-primary"
                                                                onClick={() => handleEdit(log)}
                                                            >
                                                                <Wrench className="h-3 w-3" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                                                onClick={() => handleDelete(log.id)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                                                        <div>
                                                            <span className="text-muted-foreground text-xs block">Chi phí</span>
                                                            <span className="font-medium">
                                                                {log.cost ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(log.cost) : '-'}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="text-muted-foreground text-xs block">Thực hiện bởi</span>
                                                            <span className="font-medium">{log.performed_by || '-'}</span>
                                                        </div>
                                                    </div>

                                                    {log.notes && (
                                                        <div className="text-sm bg-muted/50 p-2 rounded mt-2">
                                                            <p className="text-muted-foreground text-xs mb-1">Ghi chú:</p>
                                                            {log.notes}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </ScrollArea>
                            )}
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex flex-col h-full gap-4">
                            <div className="flex items-center justify-between pb-2 border-b">
                                <h3 className="text-sm font-medium">
                                    {editingLogId ? 'Cập nhật ghi nhận' : 'Thêm ghi nhận mới'}
                                </h3>
                            </div>

                            <ScrollArea className="flex-1 -mx-1 px-1">
                                <div className="grid gap-4 py-4">
                                    {/* Form fields remain same */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Ngày thực hiện</Label>
                                            <Input
                                                type="date"
                                                required
                                                value={formData.maintenance_date}
                                                onChange={(e) => setFormData({ ...formData, maintenance_date: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Loại hình</Label>
                                            <Select
                                                value={formData.maintenance_type}
                                                onValueChange={(val) => setFormData({ ...formData, maintenance_type: val })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {maintenanceTypes.map(t => (
                                                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Đơn vị thực hiện / Người thực hiện</Label>
                                        <Input
                                            placeholder="VD: Cửa hàng A, Nhân viên B..."
                                            value={formData.performed_by}
                                            onChange={(e) => setFormData({ ...formData, performed_by: e.target.value })}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Chi phí (VND)</Label>
                                            <Input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={formData.cost}
                                                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Trạng thái</Label>
                                            <Select
                                                value={formData.status}
                                                onValueChange={(val) => setFormData({ ...formData, status: val })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="SCHEDULED">Lên lịch</SelectItem>
                                                    <SelectItem value="IN_PROGRESS">Đang thực hiện</SelectItem>
                                                    <SelectItem value="COMPLETED">Đã hoàn thành</SelectItem>
                                                    <SelectItem value="CANCELLED">Hủy bỏ</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Ghi chú / Kết quả</Label>
                                        <Textarea
                                            placeholder="Mô tả chi tiết lỗi, linh kiện thay thế, v.v..."
                                            className="h-24"
                                            value={formData.notes}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </ScrollArea>

                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <Button type="button" variant="outline" onClick={() => setView('list')}>
                                    Hủy
                                </Button>
                                <Button type="submit" disabled={submitting}>
                                    {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    {editingLogId ? 'Cập nhật' : 'Lưu ghi nhận'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

