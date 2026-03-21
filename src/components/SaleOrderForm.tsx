import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Save, Printer, Trash2, Plus, Upload, ArrowUpDown, Search } from 'lucide-react';
import * as XLSX from 'xlsx';

export interface SaleOrderFormProps {
  orderId?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function SaleOrderForm({ orderId, onClose, onSaved }: SaleOrderFormProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Master data state
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  
  // Form state - Header
  const [header, setHeader] = useState({
    order_code: `SO-${new Date().getTime()}`,
    customer_id: '',
    order_date: new Date().toISOString().split('T')[0],
    delivery_date: '',
    status: 'DRAFT',
    notes: '',
  });

  // Form state - Details
  const [details, setDetails] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  
  // Details table sort & filter
  const [detailSearch, setDetailSearch] = useState('');
  const [detailSort, setDetailSort] = useState<{key: string, direction: 'asc'|'desc'} | null>(null);

  useEffect(() => {
    loadMasterData();
    if (orderId) {
      loadOrderDetails();
    } else {
      // Add one empty row for new order
      handleAddRow();
    }
  }, [orderId]);

  const loadMasterData = async () => {
    try {
      const [cusRes, prodRes] = await Promise.all([
        supabase.from('dim_customers').select('customer_id, customer_name, misa_code').eq('inactive', false),
        supabase.from('dim_products').select('sku_id, sku_code, product_name, unit_price, tax_rate').eq('inactive', false)
      ]);
      setCustomers(cusRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err: any) {
      toast({ title: 'Lỗi tải danh mục', description: err.message, variant: 'destructive' });
    }
  };

  const loadOrderDetails = async () => {
    if (!orderId) return;
    try {
      const headerRes = await supabase.from('sale_orders').select('*').eq('order_id', orderId).single();
      if (headerRes.data) {
        setHeader({
          order_code: headerRes.data.order_code,
          customer_id: headerRes.data.customer_id || '',
          order_date: headerRes.data.order_date,
          delivery_date: headerRes.data.delivery_date || '',
          status: headerRes.data.status,
          notes: headerRes.data.notes || '',
        });
      }

      const detailRes = await supabase.from('sale_order_details').select('*').eq('order_id', orderId);
      if (detailRes.data && detailRes.data.length > 0) {
        setDetails(detailRes.data.map(d => ({...d, temp_id: Math.random().toString(36)})));
      } else {
        handleAddRow();
      }
    } catch (err: any) {
      toast({ title: 'Lỗi tải chi tiết đơn hàng', description: err.message, variant: 'destructive' });
    }
  };

  const handleAddRow = () => {
    setDetails(prev => [...prev, { temp_id: Math.random().toString(36), sku_id: '', quantity: 1, unit_price: 0, discount_amount: 0, tax_amount: 0, total_amount: 0 }]);
  };

  const handleRemoveRow = (tempId: string) => {
    setDetails(prev => prev.filter(d => d.temp_id !== tempId));
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        
        const importedDetails: any[] = [];
        // Assuming template has headers at row 1, data starts at row 2 (index 1)
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0) continue;
          
          const productName = String(row[1] || '').trim();
          const quantity = parseFloat(row[5] || '1');
          const unitPrice = parseFloat(row[6] || '0');
          const discountRateStr = String(row[7] || '0').replace('%','').trim();
          const discountRate = parseFloat(discountRateStr) || 0;
          
          if (!productName) continue;

          // Attempt to map to existing product by name or code
          const matchedProduct = products.find(p => 
            p.product_name.toLowerCase() === productName.toLowerCase() || 
            (p.sku_code && p.sku_code.toLowerCase() === productName.toLowerCase())
          );

          const finalPrice = unitPrice || (matchedProduct?.unit_price || 0);
          const discountAmount = finalPrice * quantity * (discountRate / 100);
          const priceAfterDiscount = finalPrice - (discountAmount / quantity);
          const amountAfterDiscount = quantity * priceAfterDiscount;
          const totalInfo = amountAfterDiscount; // Assuming no tax extra row for now

          importedDetails.push({
            temp_id: Math.random().toString(36),
            sku_id: matchedProduct ? matchedProduct.sku_id : '',
            description: !matchedProduct ? productName : '', // Store name as description if no match
            quantity,
            unit_price: finalPrice,
            discount_amount: discountAmount,
            tax_amount: 0,
            total_amount: totalInfo
          });
        }

        if (importedDetails.length > 0) {
          // Merge with current valid details or replace
          const existingValid = details.filter(d => d.sku_id || d.description);
          setDetails([...existingValid, ...importedDetails]);
          toast({ title: 'Nhập file thành công', description: `Đã tải lên ${importedDetails.length} dòng dữ liệu.` });
        } else {
          toast({ title: 'File trống', description: 'Không tìm thấy dữ liệu hợp lệ trong file Excel.' });
        }
      } catch (err: any) {
        toast({ title: 'Lỗi đọc file', description: 'File Excel không đúng định dạng. ' + err.message, variant: 'destructive' });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDetailChange = (tempId: string, field: string, value: any) => {
    const index = details.findIndex(d => d.temp_id === tempId);
    if (index === -1) return;
    const newDetails = [...details];
    const row = { ...newDetails[index], [field]: value };
    
    // Auto populate price based on product selection
    if (field === 'sku_id') {
      const prod = products.find(p => p.sku_id === value);
      if (prod) {
        row.unit_price = prod.unit_price || 0;
      }
    }

    // Auto calculate amounts
    const qty = parseFloat(row.quantity) || 0;
    const price = parseFloat(row.unit_price) || 0;
    const discount = parseFloat(row.discount_amount) || 0;
    const tax = parseFloat(row.tax_amount) || 0;
    
    row.price_after_discount = price - (discount / (qty || 1));
    row.amount_after_discount = qty * price - discount;
    row.total_amount = row.amount_after_discount + tax;

    newDetails[index] = row;
    setDetails(newDetails);
  };

  const calculateTotals = () => {
    return details.reduce((acc, row) => {
      acc.total_amount += (parseFloat(row.quantity) || 0) * (parseFloat(row.unit_price) || 0);
      acc.total_discount += parseFloat(row.discount_amount) || 0;
      acc.total_tax += parseFloat(row.tax_amount) || 0;
      acc.final_amount += parseFloat(row.total_amount) || 0;
      return acc;
    }, { total_amount: 0, total_discount: 0, total_tax: 0, final_amount: 0 });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      if (!header.customer_id) throw new Error("Vui lòng chọn khách hàng");
      if (!header.order_date) throw new Error("Vui lòng chọn ngày lập");

      const totals = calculateTotals();
      let currentOrderId = orderId;

      const orderPayload = {
        order_code: header.order_code,
        customer_id: header.customer_id,
        order_date: header.order_date,
        delivery_date: header.delivery_date || null,
        status: header.status,
        notes: header.notes,
        total_amount: totals.total_amount,
        total_discount: totals.total_discount,
        total_tax: totals.total_tax,
        final_amount: totals.final_amount,
        updated_at: new Date().toISOString()
      };

      if (!currentOrderId) {
        const { data, error } = await supabase.from('sale_orders').insert([orderPayload]).select('order_id').single();
        if (error) throw error;
        currentOrderId = data.order_id;
      } else {
        const { error } = await supabase.from('sale_orders').update(orderPayload).eq('order_id', currentOrderId);
        if (error) throw error;
      }

      // Handle Details
      if (orderId) {
        await supabase.from('sale_order_details').delete().eq('order_id', currentOrderId);
      }

      const validDetails = details.filter(d => d.sku_id || d.description).map(d => ({
        order_id: currentOrderId,
        sku_id: d.sku_id || null, // null if custom description
        quantity: d.quantity,
        unit_price: d.unit_price,
        discount_amount: d.discount_amount || 0,
        tax_amount: d.tax_amount || 0,
        total_amount: d.total_amount || 0,
        description: d.description || ''
      }));

      if (validDetails.length > 0) {
        const { error: detErr } = await supabase.from('sale_order_details').insert(validDetails);
        if (detErr) throw detErr;
      }

      toast({ title: 'Thành công', description: 'Đã lưu đơn hàng' });
      onSaved();
    } catch (err: any) {
      toast({ title: 'Lỗi lưu đơn', description: err.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const getCustomerOptions = () => customers.map(c => <option key={c.customer_id} value={c.customer_id}>{c.customer_name} ({c.misa_code || 'Khách lẻ'})</option>);
  const getProductOptions = () => products.map(p => <option key={p.sku_id} value={p.sku_id}>{p.sku_code} - {p.product_name}</option>);

  const totals = calculateTotals();

  function formatMoney(num: number) {
    return new Intl.NumberFormat('vi-VN').format(num || 0);
  }

  // Calculate visible details after sort and filter
  const visibleDetails = [...details].filter(row => {
    if (!detailSearch) return true;
    const searchLower = detailSearch.toLowerCase();
    const productName = products.find(p => p.sku_id === row.sku_id)?.product_name || row.description || '';
    return productName.toLowerCase().includes(searchLower);
  });

  if (detailSort) {
    visibleDetails.sort((a, b) => {
      let valA: any = a[detailSort.key];
      let valB: any = b[detailSort.key];
      
      if (detailSort.key === 'product_name') {
        valA = products.find(p => p.sku_id === a.sku_id)?.product_name || a.description || '';
        valB = products.find(p => p.sku_id === b.sku_id)?.product_name || b.description || '';
      }
      
      if (valA < valB) return detailSort.direction === 'asc' ? -1 : 1;
      if (valA > valB) return detailSort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  const handleDetailSort = (key: string) => {
    setDetailSort(prev => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#FAFBF9]">
      <input 
        type="file" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleImportExcel} 
        accept=".xlsx,.xls,.csv" 
      />
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Master Data Section */}
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h3 className="text-sm font-bold text-[#1A6B3C] border-b pb-2 mb-4">Thông tin chung</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs font-bold text-[#888]">Mã đơn hàng</Label>
              <Input value={header.order_code} onChange={e => setHeader({...header, order_code: e.target.value})} className="h-8 text-sm font-bold" />
            </div>
            <div>
              <Label className="text-xs font-bold text-[#888]">Khách hàng</Label>
              <select 
                className="w-full h-8 text-sm outline-none border rounded border-input px-3 bg-white"
                value={header.customer_id}
                onChange={e => setHeader({...header, customer_id: e.target.value})}
              >
                <option value="">-- Chọn khách hàng --</option>
                {getCustomerOptions()}
              </select>
            </div>
            <div>
              <Label className="text-xs font-bold text-[#888]">Ngày lập</Label>
              <Input type="date" value={header.order_date} onChange={e => setHeader({...header, order_date: e.target.value})} className="h-8 text-sm" />
            </div>
            <div>
              <Label className="text-xs font-bold text-[#888]">Ghi chú</Label>
              <Input value={header.notes} onChange={e => setHeader({...header, notes: e.target.value})} className="h-8 text-sm" placeholder="Nhập ghi chú đơn hàng..." />
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <div className="bg-[#FAFBF9] p-3 border-b flex justify-between items-center">
            <h3 className="text-sm font-bold text-[#1A6B3C]">Chi tiết hàng hóa</h3>
            <div className="flex items-center gap-3">
              <div className="relative w-48">
                <Search className="absolute left-2.5 top-1.5 h-3.5 w-3.5 text-[#888]" />
                <Input 
                  placeholder="Tìm hàng..." 
                  className="pl-8 h-7 text-xs bg-white border-[#E8E8E3]" 
                  value={detailSearch}
                  onChange={(e) => setDetailSearch(e.target.value)}
                />
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs bg-white text-[#1A6B3C] border-[#1A6B3C] hover:bg-[#F0F7F3]" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-3 h-3 justify-center mr-1" /> Import Excel
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs bg-[#1A6B3C] text-white border-[#1A6B3C] hover:bg-[#155730] hover:text-white" onClick={handleAddRow}>
                <Plus className="w-3 h-3 justify-center mr-1" /> Thêm dòng
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table className="text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead className="w-[30%] cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('product_name')}>
                    Sản phẩm {detailSort?.key === 'product_name' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('quantity')}>
                    Số lượng {detailSort?.key === 'quantity' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('unit_price')}>
                    Đơn giá {detailSort?.key === 'unit_price' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('discount_amount')}>
                    Giảm giá {detailSort?.key === 'discount_amount' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('tax_amount')}>
                    Thuế {detailSort?.key === 'tax_amount' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:text-[#1A6B3C]" onClick={() => handleDetailSort('total_amount')}>
                    Thành tiền {detailSort?.key === 'total_amount' && <ArrowUpDown className="inline w-3 h-3 ml-1" />}
                  </TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleDetails.map((row, idx) => (
                  <TableRow key={row.temp_id}>
                    <TableCell className="text-[#888]">{idx + 1}</TableCell>
                    <TableCell>
                      {row.description && !row.sku_id ? (
                        <div className="text-xs font-medium text-orange-600 truncate" title="MAPPING FAILED: Not in DB">
                          ⚠ {row.description}
                        </div>
                      ) : (
                        <select 
                          className="w-full text-xs outline-none border-b focus:border-[#1A6B3C] bg-transparent pb-1"
                          value={row.sku_id}
                          onChange={e => handleDetailChange(row.temp_id, 'sku_id', e.target.value)}
                        >
                          <option value="">[Chọn hàng hóa]</option>
                          {getProductOptions()}
                        </select>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input type="number" min="0" step="1" className="h-7 text-xs text-right border-none shadow-none font-mono focus-visible:ring-1 focus-visible:ring-[#1A6B3C]" value={row.quantity} onChange={e => handleDetailChange(row.temp_id, 'quantity', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min="0" step="1000" className="h-7 text-xs text-right border-none shadow-none font-mono focus-visible:ring-1 focus-visible:ring-[#1A6B3C]" value={row.unit_price} onChange={e => handleDetailChange(row.temp_id, 'unit_price', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min="0" step="1000" className="h-7 text-xs text-right border-none shadow-none font-mono text-orange-500 focus-visible:ring-1 focus-visible:ring-[#1A6B3C]" value={row.discount_amount} onChange={e => handleDetailChange(row.temp_id, 'discount_amount', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min="0" step="1000" className="h-7 text-xs text-right border-none shadow-none font-mono text-red-500 focus-visible:ring-1 focus-visible:ring-[#1A6B3C]" value={row.tax_amount} onChange={e => handleDetailChange(row.temp_id, 'tax_amount', e.target.value)} />
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-[#1A6B3C]">
                      {formatMoney(row.total_amount)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveRow(row.temp_id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Footer / Summary Panel */}
      <div className="bg-white border-t p-4 flex justify-between items-center z-10 shadow-[0_-4px_6px_-4px_rgba(0,0,0,0.1)]">
        <div className="flex gap-4">
          <Button variant="outline" className="h-9 w-24" onClick={onClose}>Huỷ</Button>
        </div>
        
        <div className="flex gap-8 items-center bg-[#F0F7F3] px-6 py-2 rounded-lg border border-[#E8F5E9]">
          <div className="text-right">
            <div className="text-[10px] text-[#888] font-bold uppercase tracking-wider">Cộng tiền hàng</div>
            <div className="font-mono text-sm leading-tight">{formatMoney(totals.total_amount)}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-orange-500 font-bold uppercase tracking-wider">Trừ Giảm giá</div>
            <div className="font-mono text-sm leading-tight text-orange-500">{formatMoney(totals.total_discount)}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Cộng Tiền thuế</div>
            <div className="font-mono text-sm leading-tight text-red-500">{formatMoney(totals.total_tax)}</div>
          </div>
          <div className="text-right ml-4 border-l pl-4 border-[#1A6B3C]/30">
            <div className="text-[10px] text-[#1A6B3C] font-bold uppercase tracking-wider">Tổng cộng thanh toán</div>
            <div className="font-mono text-xl font-bold text-[#1A6B3C] leading-none">{formatMoney(totals.final_amount)} VNĐ</div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="h-9 border-[#1A6B3C] text-[#1A6B3C] hover:bg-[#F0F7F3]" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-2" /> Lưu & In
          </Button>
          <Button className="h-9 bg-[#1A6B3C] hover:bg-[#155730] text-white" onClick={handleSave} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Đang lưu...' : 'Lưu Nháp'}
          </Button>
        </div>
      </div>
    </div>
  );
}
