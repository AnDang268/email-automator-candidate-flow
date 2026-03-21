import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Trash2, Edit, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { SaleOrderForm } from './SaleOrderForm';

export interface SaleOrder {
  order_id: string;
  order_code: string;
  customer_id: string;
  order_date: string;
  status: string;
  total_amount: number;
  final_amount: number;
  notes: string;
  customer?: { customer_name: string };
}

export function SaleOrdersManager() {
  const { toast } = useToast();
  
  const [orders, setOrders] = useState<SaleOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dialog state
  const [showDialog, setShowDialog] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SaleOrder | null>(null);

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('sale_orders')
        .select(`
          *,
          customer:dim_customers(customer_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      // Depending on how supabase returns joined tables, we might need to map it
      const formatted = (data || []).map(d => ({
        ...d,
        customer: Array.isArray(d.customer) ? d.customer[0] : d.customer
      }));
      setOrders(formatted as SaleOrder[]);
    } catch (err: any) {
      toast({ title: 'Lỗi tải dữ liệu', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xóa Đơn hàng này?')) return;
    try {
      const { error } = await supabase.from('sale_orders').delete().eq('order_id', id);
      if (error) throw error;
      toast({ title: 'Thành công', description: 'Đã xóa đơn hàng' });
      loadOrders();
    } catch (err: any) {
      toast({ title: 'Lỗi', description: err.message, variant: 'destructive' });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
  };

  const filteredOrders = orders.filter(o => 
    o.order_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.customer?.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A] animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Đơn hàng bán</h1>
          <p className="text-sm text-[#888] mt-1">Quản lý danh sách đơn hàng và import từ Excel</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#888]" />
            <Input 
              placeholder="Tìm mã đơn, tên khách..." 
              className="pl-9 bg-white border-[#E8E8E3]" 
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button 
            className="bg-[#1A6B3C] hover:bg-[#155730] text-white"
            onClick={() => {
              setEditingOrder(null);
              setShowDialog(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" /> Thêm đơn hàng
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm rounded-xl border overflow-hidden">
        <Table className="text-sm">
          <TableHeader className="bg-[#FAFBF9]">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold text-[#888] uppercase text-xs w-[120px]">Mã đơn</TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs">Ngày lập</TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs">Khách hàng</TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs text-right">Tổng tiền</TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs">Trạng thái</TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-[#BBB]">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />
                  Đang tải đơn hàng...
                </TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-[#888] italic">
                  Chưa có đơn hàng nào
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map(order => (
                <TableRow key={order.order_id} className="hover:bg-[#FAFBF9] transition-colors">
                  <TableCell className="font-semibold text-[#1A6B3C]">{order.order_code}</TableCell>
                  <TableCell>{format(new Date(order.order_date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell className="font-medium text-[#333]">{order.customer?.customer_name || 'Khách lẻ'}</TableCell>
                  <TableCell className="text-right font-mono font-bold">{formatCurrency(order.final_amount)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn(
                      "font-semibold text-[10px] border-none px-2 py-0.5",
                      order.status === 'CONFIRMED' ? "bg-[#E8F5E9] text-[#1A6B3C]" :
                      order.status === 'DONE' ? "bg-[#E3F2FD] text-[#1565C0]" :
                      order.status === 'CANCELLED' ? "bg-[#FCE4EC] text-[#C0392B]" :
                      "bg-[#FFF8E1] text-[#D68910]"
                    )}>
                      {order.status === 'DRAFT' ? 'Nháp' : 
                       order.status === 'CONFIRMED' ? 'Xác nhận' : 
                       order.status === 'DONE' ? 'Hoàn thành' : 'Đã hủy'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1A6B3C]" onClick={() => {
                        setEditingOrder(order);
                        setShowDialog(true);
                      }}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(order.order_id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Placeholder for the full dialog which will be complex enough for its own component */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto w-full p-0 gap-0">
          <div className="bg-[#1A6B3C] p-4 text-white rounded-t-lg flex justify-between items-center">
            <DialogTitle className="text-lg font-bold">
              {editingOrder ? `Sửa đơn hàng ${editingOrder.order_code}` : 'Lập đơn hàng mới'}
            </DialogTitle>
          </div>
          <div className="p-0 h-[80vh] bg-[#FAFBF9]">
            <SaleOrderForm 
              orderId={editingOrder?.order_id} 
              onClose={() => setShowDialog(false)}
              onSaved={() => {
                setShowDialog(false);
                loadOrders();
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
