import React, { useState, useEffect, Fragment } from 'react';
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
import { Loader2, Plus, Wrench, Trash2, Calendar, Edit, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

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
    budget_item_id?: string | null;
}

interface MaintenanceType {
    value: string;
    label: string;
    color: string;
}

const defaultMaintenanceTypes: MaintenanceType[] = [
    { value: 'PURCHASE', label: 'Mua mới', color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    { value: 'WARRANTY', label: 'Bảo hành', color: 'bg-purple-50 text-purple-700 border-purple-100' },
    { value: 'REPAIR', label: 'Sửa chữa', color: 'bg-red-50 text-red-700 border-red-100' },
    { value: 'MAINTENANCE', label: 'Bảo trì định kỳ', color: 'bg-blue-50 text-blue-700 border-blue-100' },
    { value: 'UPGRADE', label: 'Nâng cấp', color: 'bg-green-50 text-green-700 border-green-100' },
    { value: 'INSPECTION', label: 'Kiểm kê / Kiểm tra', color: 'bg-zinc-50 text-zinc-700 border-zinc-100' },
    { value: 'DISPOSAL', label: 'Hủy / Thanh lý', color: 'bg-zinc-900 text-white border-zinc-900' },
    { value: 'LIQUIDATION', label: 'Thanh lý (Bán)', color: 'bg-amber-50 text-amber-700 border-amber-100' },
    { value: 'LOST', label: 'Báo mất', color: 'bg-orange-50 text-orange-700 border-orange-100' },
    { value: 'OTHER', label: 'Khác', color: 'bg-zinc-50 text-zinc-700 border-zinc-100' },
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

    const [formData, setFormData] = useState({
        maintenance_date: new Date().toISOString().split('T')[0],
        maintenance_type: 'REPAIR',
        cost: '',
        performed_by: '',
        notes: '',
        status: 'COMPLETED',
        budget_item_id: ''
    });
    const [budgetItems, setBudgetItems] = useState<any[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [editingLogId, setEditingLogId] = useState<string | null>(null);

    useEffect(() => {
        if (open && assetId) {
            fetchLogs();
            loadBudgetItems();
            setView('list');
            setEditingLogId(null);
        }
    }, [open, assetId]);

    const loadBudgetItems = async () => {
        try {
            const { data, error } = await supabase
                .from('budget_items')
                .select('*')
                .eq('status', 'APPROVED')
                .order('year', { ascending: false })
                .order('name', { ascending: true });
            if (error) throw error;
            setBudgetItems(data || []);
        } catch (err) {
            console.error('Error loading budget items:', err);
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
                if (error.code === '42P01') {
                    console.warn('Maintenance logs table not found');
                    setLogs([]);
                    return;
                }
                throw error;
            }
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
            maintenance_date: log.maintenance_date.split('T')[0],
            maintenance_type: log.maintenance_type,
            cost: log.cost ? String(log.cost) : '',
            performed_by: log.performed_by || '',
            notes: log.notes || '',
            status: log.status,
            budget_item_id: log.budget_item_id || ''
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
            status: 'COMPLETED',
            budget_item_id: ''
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
                created_by: user.id,
                budget_item_id: formData.budget_item_id || null
            };

            let error;

            if (editingLogId) {
                const { error: updateError } = await supabase
                    .from('asset_maintenance_logs')
                    .update(payload)
                    .eq('id', editingLogId);
                error = updateError;
            } else {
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

            handleAddNew();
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
        return defaultMaintenanceTypes.find(t => t.value === type) || { label: type, color: 'bg-zinc-50 text-zinc-700' };
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden border-none shadow-2xl rounded-3xl">
                <style dangerouslySetInnerHTML={{ __html: `
                    .maintenance-dialog-header {
                        padding: 24px 24px 16px;
                        background: #fff;
                        border-bottom: 1px solid #f4f4f5;
                    }
                    .maintenance-content {
                        background: #fafafa;
                        flex: 1;
                        overflow: hidden;
                        display: flex;
                        flex-direction: column;
                    }
                    .maintenance-scroll-area {
                        padding: 20px 24px;
                    }
                    .maintenance-card {
                        background: #fff;
                        border: 1px solid #e4e4e7;
                        border-radius: 16px;
                        padding: 16px;
                        margin-bottom: 12px;
                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                        box-shadow: 0 1px 2px rgba(0,0,0,0.02);
                        position: relative;
                    }
                    .maintenance-card:hover {
                        border-color: #d4d4d8;
                        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
                        transform: translateY(-2px);
                    }
                    .maintenance-label {
                        font-size: 11px;
                        font-weight: 700;
                        color: #71717a;
                        margin-bottom: 4px;
                        text-transform: uppercase;
                        letter-spacing: 0.05em;
                    }
                    .action-button {
                        opacity: 0;
                        transition: opacity 0.2s ease;
                    }
                    .maintenance-card:hover .action-button {
                        opacity: 1;
                    }
                `}} />

                <div className="maintenance-dialog-header">
                    <DialogHeader>
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-zinc-100 rounded-2xl">
                                <Wrench className="h-6 w-6 text-zinc-900" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold tracking-tight text-[#18181b]">
                                    Lịch sử bảo trì
                                </DialogTitle>
                                <DialogDescription className="text-sm text-[#71717a] mt-0.5 font-medium">
                                    Thiết bị: <span className="text-[#18181b]">{assetName}</span>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                </div>

                <div className="maintenance-content">
                    {view === 'list' ? (
                        <div className="flex flex-col h-full overflow-hidden">
                            <div className="px-6 py-4 flex justify-between items-center bg-white border-b border-[#f4f4f5]">
                                <Badge variant="secondary" className="bg-zinc-100 text-zinc-500 hover:bg-zinc-100 border-none font-bold px-3">
                                    {logs.length} BẢN GHI
                                </Badge>
                                <Button 
                                    size="sm" 
                                    onClick={handleAddNew}
                                    className="bg-[#18181b] hover:bg-zinc-800 text-white rounded-full px-5 font-bold h-9 transition-all active:scale-95"
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Ghi nhận mới
                                </Button>
                            </div>

                            {loading ? (
                                <div className="flex items-center justify-center flex-1 py-20">
                                    <Loader2 className="h-8 w-8 animate-spin text-[#d4d4d8]" />
                                </div>
                            ) : logs.length === 0 ? (
                                <div className="flex flex-col items-center justify-center flex-1 py-20 text-[#a1a1aa]">
                                    <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center mb-6">
                                        <Wrench className="h-10 w-10 opacity-20" />
                                    </div>
                                    <p className="text-base font-bold text-zinc-400">Chưa có lịch sử bảo trì</p>
                                    <p className="text-sm text-zinc-400">Hãy thêm ghi nhận đầu tiên cho thiết bị này</p>
                                </div>
                            ) : (
                                <ScrollArea className="flex-1">
                                    <div className="maintenance-scroll-area">
                                        {logs.map((log) => {
                                            const typeInfo = getTypeLabel(log.maintenance_type);
                                            return (
                                                <div key={log.id} className="maintenance-card group">
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className={cn("px-2.5 py-1 rounded-full text-[10px] font-bold border", typeInfo.color)}>
                                                                {typeInfo.label}
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-xs text-[#71717a] font-bold">
                                                                <Calendar className="h-3.5 w-3.5" />
                                                                {format(new Date(log.maintenance_date), 'dd/MM/yyyy')}
                                                            </div>
                                                        </div>

                                                        <div className="flex gap-1 action-button">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 rounded-full hover:bg-zinc-100 text-zinc-500"
                                                                onClick={() => handleEdit(log)}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 rounded-full hover:bg-red-50 text-red-500"
                                                                onClick={() => handleDelete(log.id)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-8 mb-4">
                                                        <div>
                                                            <p className="maintenance-label">Chi phí</p>
                                                            <p className="text-lg font-black text-[#18181b]">
                                                                {log.cost ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(log.cost) : '0 ₫'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="maintenance-label">Thực hiện bởi</p>
                                                            <p className="text-sm font-bold text-zinc-700 truncate">
                                                                {log.performed_by || 'Khác / Không rõ'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {log.notes && (
                                                        <div className="pt-3 border-t border-dashed border-zinc-100">
                                                            <p className="text-xs text-zinc-500 leading-relaxed italic">
                                                                "{log.notes}"
                                                            </p>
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
                        <div className="flex flex-col h-full overflow-hidden bg-white">
                            <ScrollArea className="flex-1">
                                <div className="p-8">
                                    <form onSubmit={handleSubmit} className="space-y-8 max-w-lg mx-auto pb-10">
                                        <div className="flex items-center gap-3 pb-6 border-b border-zinc-100">
                                            <div className="w-10 h-10 rounded-2xl bg-zinc-900 flex items-center justify-center text-white">
                                                <Plus className="h-5 w-5" />
                                            </div>
                                            <h3 className="text-xl font-black text-[#18181b]">
                                                {editingLogId ? 'Cập nhật ghi nhận' : 'Ghi nhận bảo trì mới'}
                                            </h3>
                                        </div>

                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="maintenance-label">Ngày thực hiện</Label>
                                                <Input
                                                    type="date"
                                                    required
                                                    className="rounded-xl border-[#e4e4e7] h-11 px-4 focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-medium transition-all"
                                                    value={formData.maintenance_date}
                                                    onChange={(e) => setFormData({ ...formData, maintenance_date: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="maintenance-label">Loại hình</Label>
                                                <Select
                                                    value={formData.maintenance_type}
                                                    onValueChange={(val) => setFormData({ ...formData, maintenance_type: val })}
                                                >
                                                    <SelectTrigger className="rounded-xl border-[#e4e4e7] h-11 px-4 focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-medium transition-all">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-xl border-[#e4e4e7] shadow-2xl p-2">
                                                        {defaultMaintenanceTypes.map(t => (
                                                            <SelectItem key={t.value} value={t.value} className="rounded-lg py-2 font-medium">{t.label}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="maintenance-label">Đơn vị / Người thực hiện</Label>
                                            <Input
                                                placeholder="VD: Trung tâm bảo hành Apple, Kỹ thuật viên A..."
                                                className="rounded-xl border-[#e4e4e7] h-11 px-4 focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-medium transition-all"
                                                value={formData.performed_by}
                                                onChange={(e) => setFormData({ ...formData, performed_by: e.target.value })}
                                            />
                                        </div>

                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="maintenance-label">Chi phí (VND)</Label>
                                                <div className="relative group">
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        placeholder="0"
                                                        className="rounded-xl border-[#e4e4e7] h-11 pl-10 pr-4 focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-bold transition-all"
                                                        value={formData.cost}
                                                        onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                                                    />
                                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black text-zinc-400">₫</span>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="maintenance-label">Trạng thái</Label>
                                                <Select
                                                    value={formData.status}
                                                    onValueChange={(val) => setFormData({ ...formData, status: val })}
                                                >
                                                    <SelectTrigger className="rounded-xl border-[#e4e4e7] h-11 px-4 focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-medium transition-all">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-xl border-[#e4e4e7] shadow-2xl p-2">
                                                        <SelectItem value="SCHEDULED" className="rounded-lg py-2 font-medium">Lên lịch</SelectItem>
                                                        <SelectItem value="IN_PROGRESS" className="rounded-lg py-2 font-medium">Đang thực hiện</SelectItem>
                                                        <SelectItem value="COMPLETED" className="rounded-lg py-2 font-medium">Đã hoàn thành</SelectItem>
                                                        <SelectItem value="CANCELLED" className="rounded-lg py-2 font-medium">Hủy bỏ</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="flex flex-col gap-2 bg-zinc-50 p-4 rounded-2xl border border-dashed border-zinc-200">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <Label className="maintenance-label mb-1 block">Hạng mục ngân sách quyết toán</Label>
                                                        <p className="text-[10px] text-zinc-400 font-medium italic">Liên kết chi phí bảo trì với ngân sách đã duyệt</p>
                                                    </div>
                                                    {formData.budget_item_id && formData.maintenance_date && (() => {
                                                        const selectedBudget = budgetItems.find(bi => bi.id === formData.budget_item_id);
                                                        const logYear = new Date(formData.maintenance_date).getFullYear();
                                                        if (selectedBudget && selectedBudget.year !== logYear) {
                                                            return (
                                                                <Badge variant="destructive" className="bg-red-500 hover:bg-red-600 text-[10px] animate-pulse py-0 h-5">
                                                                    Sai năm ({selectedBudget.year} vs {logYear})
                                                                </Badge>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                </div>
                                                
                                                <Select
                                                    value={formData.budget_item_id || "none"}
                                                    onValueChange={(val) => setFormData({ ...formData, budget_item_id: val === "none" ? "" : val })}
                                                >
                                                    <SelectTrigger className="rounded-xl border-[#e4e4e7] h-11 px-4 bg-white focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 font-medium transition-all">
                                                        <SelectValue placeholder="Chọn hạng mục ngân sách chi trả..." />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-xl border-[#e4e4e7] shadow-2xl p-2 max-h-[300px]">
                                                        <SelectItem value="none" className="rounded-lg py-2 font-medium text-zinc-400 italic">Không liên kết ngân sách</SelectItem>
                                                        {Array.from(new Set(budgetItems.map(bi => bi.year))).sort((a, b) => b - a).map(year => (
                                                            <Fragment key={year}>
                                                                <div className="px-2 py-1.5 text-[10px] font-black text-zinc-400 bg-zinc-50/50 uppercase tracking-widest mt-2 first:mt-0">Năm {year}</div>
                                                                {budgetItems.filter(bi => bi.year === year).map(bi => (
                                                                    <SelectItem key={bi.id} value={bi.id} className="pl-6 font-medium">
                                                                        <div className="flex flex-col">
                                                                            <span>{bi.name}</span>
                                                                            <span className="text-[10px] opacity-50">
                                                                                Còn lại: {new Intl.NumberFormat('vi-VN').format(bi.planned_amount - (bi.actual_spent || 0))}đ
                                                                            </span>
                                                                        </div>
                                                                    </SelectItem>
                                                                ))}
                                                            </Fragment>
                                                        ))}
                                                    </SelectContent>
                                                </Select>

                                                {formData.budget_item_id && formData.maintenance_date && (() => {
                                                    const selectedBudget = budgetItems.find(bi => bi.id === formData.budget_item_id);
                                                    const logYear = new Date(formData.maintenance_date).getFullYear();
                                                    if (selectedBudget && selectedBudget.year !== logYear) {
                                                        const matchingYearBudget = budgetItems.find(bi => bi.name === selectedBudget.name && bi.year === logYear);
                                                        if (matchingYearBudget) {
                                                            return (
                                                                <Button 
                                                                    type="button"
                                                                    variant="outline" 
                                                                    className="mt-2 h-7 text-[10px] font-bold border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-full w-fit"
                                                                    onClick={() => setFormData({ ...formData, budget_item_id: matchingYearBudget.id })}
                                                                >
                                                                    <RotateCcw className="w-3 h-3 mr-1" /> Chuyển sang "{matchingYearBudget.name}" năm {logYear}
                                                                </Button>
                                                            );
                                                        }
                                                    }
                                                    return null;
                                                })()}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="maintenance-label">Ghi chú chi tiết</Label>
                                            <Textarea
                                                placeholder="Mô tả cụ thể linh kiện thay thế, tình trạng lỗi và kết quả sau khi xử lý..."
                                                className="min-h-[140px] rounded-2xl border-[#e4e4e7] focus:ring-4 focus:ring-zinc-900/5 focus:border-zinc-900 p-5 font-medium resize-none transition-all"
                                                value={formData.notes}
                                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            />
                                        </div>

                                        <div className="flex justify-end gap-3 pt-8 pb-10">
                                            <Button 
                                                type="button" 
                                                variant="ghost" 
                                                onClick={() => setView('list')}
                                                className="rounded-full px-8 h-12 font-bold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                                            >
                                                Hủy bỏ
                                            </Button>
                                            <Button 
                                                type="submit" 
                                                disabled={submitting}
                                                className="rounded-full px-10 h-12 bg-zinc-900 hover:bg-zinc-800 text-white font-bold shadow-xl shadow-zinc-900/10 transition-all active:scale-95"
                                            >
                                                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                                {editingLogId ? 'Cập nhật ngay' : 'Lưu ghi nhận'}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </ScrollArea>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};
