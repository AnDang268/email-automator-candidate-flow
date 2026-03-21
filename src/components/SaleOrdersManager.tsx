import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Trash2, Edit, RefreshCw, Download, ArrowUpDown, ChevronLeft, ChevronRight, FilterX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { SaleOrderForm } from './SaleOrderForm';
import * as XLSX from 'xlsx';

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
  
  // Advanced filters state
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Sorting state
  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc'|'desc'} | null>({key: 'order_date', direction: 'desc'});
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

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

  const processedOrders = useMemo(() => {
    let result = [...orders];

    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(o => 
        o.order_code?.toLowerCase().includes(lowerSearch) ||
        o.customer?.customer_name?.toLowerCase().includes(lowerSearch)
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter(o => o.status === statusFilter);
    }

    if (dateFrom) {
      result = result.filter(o => new Date(o.order_date) >= new Date(dateFrom));
    }
    if (dateTo) {
      result = result.filter(o => new Date(o.order_date) <= new Date(dateTo));
    }

    if (sortConfig) {
      result.sort((a, b) => {
        let aValue: any = sortConfig.key === 'customer_name' ? (a.customer?.customer_name || '') : a[sortConfig.key as keyof SaleOrder];
        let bValue: any = sortConfig.key === 'customer_name' ? (b.customer?.customer_name || '') : b[sortConfig.key as keyof SaleOrder];
        
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [orders, searchTerm, statusFilter, dateFrom, dateTo, sortConfig]);

  const totalPages = Math.ceil(processedOrders.length / pageSize);
  const paginatedOrders = processedOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleExport = () => {
    if (processedOrders.length === 0) {
      toast({ title: 'Xuất file thất bại', description: 'Không có dữ liệu để xuất', variant: 'destructive' });
      return;
    }
    const exportData = processedOrders.map(o => ({
      'Mã đơn': o.order_code,
      'Ngày lập': format(new Date(o.order_date), 'dd/MM/yyyy'),
      'Khách hàng': o.customer?.customer_name || 'Khách lẻ',
      'Tổng tiền': o.total_amount,
      'Sau CK & Thuế': o.final_amount,
      'Trạng thái': o.status === 'DRAFT' ? 'Nháp' : o.status === 'CONFIRMED' ? 'Xác nhận' : o.status === 'DONE' ? 'Hoàn thành' : 'Đã hủy',
      'Ghi chú': o.notes
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SaleOrders');
    XLSX.writeFile(workbook, `DonHangBan_${format(new Date(), 'ddMMyyyy_HHmm')}.xlsx`);
  };

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, dateFrom, dateTo]);

  return (
    <div className="space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A] animate-in fade-in duration-500">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Đơn hàng bán</h1>
            <p className="text-sm text-[#888] mt-1">Quản lý danh sách đơn hàng và import từ Excel</p>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline"
              className="border-[#1A6B3C] text-[#1A6B3C] hover:bg-[#F0F7F3]"
              onClick={handleExport}
            >
              <Download className="w-4 h-4 mr-2" /> Xuất Excel
            </Button>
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
        
        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-lg border shadow-sm">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#888]" />
            <Input 
              placeholder="Tìm mã đơn, tên khách..." 
              className="pl-9 bg-white border-[#E8E8E3] h-9 text-sm" 
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 border-l pl-3 ml-1 border-[#E8E8E3]">
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">Trạng thái:</span>
            <select 
              className="h-9 px-3 text-sm rounded-md border border-[#E8E8E3] bg-white outline-none focus:border-[#1A6B3C]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tất cả</option>
              <option value="DRAFT">Nháp</option>
              <option value="CONFIRMED">Xác nhận</option>
              <option value="DONE">Hoàn thành</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2 border-l pl-3 ml-1 border-[#E8E8E3]">
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">Từ ngày:</span>
            <Input 
              type="date" 
              className="h-9 w-36 text-sm" 
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span className="text-xs font-semibold text-[#888] whitespace-nowrap">Đến:</span>
            <Input 
              type="date" 
              className="h-9 w-36 text-sm" 
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-[#888] hover:text-[#1A1A1A] ml-auto h-9"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('ALL');
              setDateFrom('');
              setDateTo('');
            }}
          >
            <FilterX className="w-4 h-4 mr-2" /> Xóa lọc
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm rounded-xl border overflow-hidden">
        <Table className="text-sm">
          <TableHeader className="bg-[#FAFBF9]">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold text-[#888] uppercase text-xs w-[120px] cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleSort('order_code')}>
                Mã đơn {sortConfig?.key === 'order_code' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
              </TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleSort('order_date')}>
                Ngày lập {sortConfig?.key === 'order_date' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
              </TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleSort('customer_name')}>
                Khách hàng {sortConfig?.key === 'customer_name' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
              </TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleSort('final_amount')}>
                Tổng tiền {sortConfig?.key === 'final_amount' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
              </TableHead>
              <TableHead className="font-bold text-[#888] uppercase text-xs cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleSort('status')}>
                Trạng thái {sortConfig?.key === 'status' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
              </TableHead>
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
            ) : paginatedOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-[#888] italic">
                  Không có đơn hàng nào khớp với điều kiện lọc
                </TableCell>
              </TableRow>
            ) : (
              paginatedOrders.map(order => (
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
        
        {/* Pagination */ }
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t">
            <div className="text-xs text-[#888]">
              Hiển thị <span className="font-semibold text-[#1A1A1A]">{((currentPage - 1) * pageSize) + 1}</span> đến <span className="font-semibold text-[#1A1A1A]">{Math.min(currentPage * pageSize, processedOrders.length)}</span> trong số <span className="font-semibold text-[#1A1A1A]">{processedOrders.length}</span> đơn hàng
            </div>
            <div className="flex gap-1">
              <Button 
                variant="outline" 
                size="icon" 
                className="w-8 h-8" 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center px-3 text-sm font-medium">
                {currentPage} / {totalPages}
              </div>
              <Button 
                variant="outline" 
                size="icon" 
                className="w-8 h-8" 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Placeholder for the full dialog which will be complex enough for its own component */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="!max-w-[100vw] sm:max-w-[100vw] !w-screen !h-screen sm:h-screen !max-h-[100vh] !m-0 !p-0 !rounded-none sm:!rounded-none border-0 overflow-hidden flex flex-col gap-0">
          <div className="bg-[#1A6B3C] p-3 sm:p-4 text-white flex justify-between items-center shrink-0">
            <DialogTitle className="text-lg font-bold">
              {editingOrder ? `Sửa đơn hàng ${editingOrder.order_code}` : 'Lập đơn hàng mới'}
            </DialogTitle>
          </div>
          <div className="p-0 flex-1 overflow-hidden bg-[#FAFBF9]">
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
