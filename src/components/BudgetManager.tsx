import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  BarChart3, Plus, Search, Filter, 
  TrendingUp, TrendingDown, DollarSign, Calendar, 
  Edit, Trash2, Loader2, RefreshCw, Layers
} from 'lucide-react';

export interface BudgetItem {
  id: string;
  year: number;
  category: string;
  name: string;
  planned_amount: number;
  actual_spent: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string;
}

export function BudgetManager() {
  const { toast } = useToast();
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showDialog, setShowDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Đầu tư');
  const [plannedAmount, setPlannedAmount] = useState('0');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

  useEffect(() => {
    loadBudgetData();
  }, [selectedYear]);

  const loadBudgetData = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('budget_items')
        .select('*')
        .eq('year', parseInt(selectedYear))
        .order('category', { ascending: true });

      if (error) throw error;
      setItems(data || []);
    } catch (err: any) {
      toast({ title: 'Lỗi tải dữ liệu', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const openNewDialog = () => {
    setEditingItem(null);
    setName('');
    setCategory('Đầu tư');
    setPlannedAmount('0');
    setNote('');
    setStatus('PENDING');
    setShowDialog(true);
  };

  const openEditDialog = (item: BudgetItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setPlannedAmount(item.planned_amount.toString());
    setNote(item.note || '');
    setStatus(item.status);
    setShowDialog(true);
  };

  const handleSave = async () => {
    try {
      if (!name) {
        toast({ title: 'Thiếu thông tin', description: 'Vui lòng nhập tên hạng mục', variant: 'destructive' });
        return;
      }

      setSubmitting(true);
      const payload = {
        name,
        category,
        year: parseInt(selectedYear),
        planned_amount: parseInt(plannedAmount),
        note,
        status,
        updated_at: new Date().toISOString()
      };

      if (editingItem) {
        const { error } = await supabase.from('budget_items').update(payload).eq('id', editingItem.id);
        if (error) throw error;
        toast({ title: 'Thành công', description: 'Đã cập nhật mục ngân sách' });
      } else {
        const { error } = await supabase.from('budget_items').insert([payload]);
        if (error) throw error;
        toast({ title: 'Thành công', description: 'Đã thêm mục ngân sách mới' });
      }

      setShowDialog(false);
      loadBudgetData();
    } catch (err: any) {
      toast({ title: 'Lỗi', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xóa mục này?')) return;
    try {
      const { error } = await supabase.from('budget_items').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Thành công', description: 'Đã xóa mục ngân sách' });
      loadBudgetData();
    } catch (err: any) {
      toast({ title: 'Lỗi', description: err.message, variant: 'destructive' });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPlanned = items.reduce((sum, item) => sum + item.planned_amount, 0);
  const totalSpent = items.reduce((sum, item) => sum + item.actual_spent, 0);
  const remaining = totalPlanned - totalSpent;
  const spentPercent = totalPlanned > 0 ? (totalSpent / totalPlanned) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-primary" />
            Ngân sách IT {selectedYear}
          </h1>
          <p className="text-muted-foreground">Lập kế hoạch và theo dõi chi tiêu ngân sách công nghệ thông tin</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-32 bg-white">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Chọn năm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">Năm 2024</SelectItem>
              <SelectItem value="2025">Năm 2025</SelectItem>
              <SelectItem value="2026">Năm 2026</SelectItem>
              <SelectItem value="2027">Năm 2027</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={openNewDialog}>
            <Plus className="w-4 h-4 mr-2" /> Thêm hạng mục
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center justify-between opacity-90 text-blue-50">
              Tổng ngân sách kế hoạch
              <DollarSign className="w-4 h-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalPlanned)}</div>
            <div className="mt-2 flex items-center text-xs opacity-80">
              <TrendingUp className="w-3 h-3 mr-1" />
              Tăng 5% so với năm ngoái
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center justify-between opacity-90 text-orange-50">
              Thực tế đã chi
              <TrendingUp className="w-4 h-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalSpent)}</div>
            <div className="mt-2 w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
               <div className="bg-white h-full" style={{ width: `${Math.min(spentPercent, 100)}%` }} />
            </div>
            <div className="mt-1 text-xs opacity-80">{spentPercent.toFixed(1)}% đã sử dụng</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-none shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center justify-between opacity-90 text-emerald-50">
              Còn lại
              <Filter className="w-4 h-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(remaining)}</div>
            <div className="mt-2 flex items-center text-xs opacity-80">
              <TrendingDown className="w-3 h-3 mr-1" />
              Cần tối ưu chi phí biến phí
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
          <div className="flex items-center gap-3 w-full max-w-sm">
            <div className="relative w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Tìm hạng mục..." 
                className="pl-9" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <Button variant="outline" onClick={loadBudgetData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[120px]">Phân loại</TableHead>
                <TableHead>Hạng mục</TableHead>
                <TableHead className="text-right">Ngân sách</TableHead>
                <TableHead className="text-right">Thực chi</TableHead>
                <TableHead className="text-center">Tình trạng</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></TableCell></TableRow>
              ) : filteredItems.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Chưa có dữ liệu cho năm {selectedYear}</TableCell></TableRow>
              ) : (
                filteredItems.map(item => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant="outline" className="bg-slate-50 font-normal">
                        <Layers className="w-3 h-3 mr-1" /> {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-xs text-muted-foreground">{item.note}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(item.planned_amount)}</TableCell>
                    <TableCell className="text-right font-mono text-primary font-medium">{formatCurrency(item.actual_spent)}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={
                        item.status === 'APPROVED' ? 'bg-green-100 text-green-700 hover:bg-green-200 border-none' :
                        item.status === 'REJECTED' ? 'bg-red-100 text-red-700 hover:bg-red-200 border-none' :
                        'bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-none'
                      }>
                        {item.status === 'APPROVED' ? 'Đã duyệt' : item.status === 'REJECTED' ? 'Từ chối' : 'Chờ duyệt'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)}><Edit className="w-4 h-4 text-blue-600" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Editor Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Sửa hạng mục ngân sách' : 'Thêm hạng mục mới'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Tên hạng mục</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Vd: Bản quyền phần mềm MS365..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="category">Loại chi phí</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Định phí">Định phí</SelectItem>
                    <SelectItem value="Biến phí">Biến phí</SelectItem>
                    <SelectItem value="Đầu tư">Đầu tư</SelectItem>
                    <SelectItem value="Đào tạo">Đào tạo</SelectItem>
                    <SelectItem value="Vendor">Vendor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="status">Trạng thái</Label>
                <Select value={status} onValueChange={(val: any) => setStatus(val)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Chờ duyệt</SelectItem>
                    <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                    <SelectItem value="REJECTED">Từ chối</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="planned">Ngân sách dự kiến (VNĐ)</Label>
              <Input id="planned" type="number" value={plannedAmount} onChange={e => setPlannedAmount(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="note">Ghi chú</Label>
              <Input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Chi tiết về mục này..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)} disabled={submitting}>Hủy</Button>
            <Button onClick={handleSave} disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
