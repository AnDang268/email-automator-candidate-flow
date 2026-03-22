import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  Loader2, RefreshCw, Search, Users, Box, DatabaseZap,
  FolderTree, Ruler, LayoutGrid, Warehouse, Plus, Edit, Trash2
} from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MisaIntegrationService } from '@/services/misaIntegrationService';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { ErrorBoundaryWrapper } from '@/components/ErrorBoundaryWrapper';

// ─── Generic CRUD helpers ────────────────────────────────────────────────────

function SyncButton({ onClick, syncing, label }: { onClick: () => void; syncing: boolean; label: string }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={syncing} className="gap-1">
      {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
      {label}
    </Button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function MisaMasterData() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(tabParam || 'customers');
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const ITEMS_PER_PAGE = 10;
  const [custPage, setCustPage] = useState(1);
  const [prodPage, setProdPage] = useState(1);
  const [groupPage, setGroupPage] = useState(1);
  const [unitPage, setUnitPage] = useState(1);
  const [cusGroupPage, setCusGroupPage] = useState(1);
  const [whPage, setWhPage] = useState(1);

  useEffect(() => {
    if (tabParam && tabParam !== activeTab) setActiveTab(tabParam);
  }, [tabParam, activeTab]);

  useEffect(() => {
    setCustPage(1);
    setProdPage(1);
    setGroupPage(1);
    setUnitPage(1);
    setCusGroupPage(1);
    setWhPage(1);
  }, [searchTerm, activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
    setSearchTerm('');
  };

  const sync = async (fn: () => Promise<any>, successMsg: string, refresh: () => void) => {
    setSyncing(true);
    try {
      await fn();
      toast({ title: 'Đồng bộ thành công', description: successMsg });
      refresh();
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  // ─── Customers ──────────────────────────────────────────────────────────────
  const [customers, setCustomers] = useState<any[]>([]);
  const [custLoading, setCustLoading] = useState(false);
  const [custDialog, setCustDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [custDelete, setCustDelete] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    setCustLoading(true);
    const { data } = await supabase.from('dim_customers').select('*').order('customer_name');
    setCustomers(data || []);
    setCustLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'customers') fetchCustomers(); }, [activeTab, fetchCustomers]);

  const filteredCustomers = customers.filter(c =>
    !searchTerm || c.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) || c.misa_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const totalCustPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE) || 1;
  const paginatedCustomers = filteredCustomers.slice((custPage - 1) * ITEMS_PER_PAGE, custPage * ITEMS_PER_PAGE);

  const saveCust = async (form: any) => {
    try {
      if (form.customer_id) {
        await supabase.from('dim_customers').update({ customer_name: form.customer_name, address: form.address, tax_code: form.tax_code, inactive: form.inactive }).eq('customer_id', form.customer_id);
      } else {
        await supabase.from('dim_customers').insert({ customer_name: form.customer_name, misa_code: form.misa_code, address: form.address, tax_code: form.tax_code, inactive: false });
      }
      toast({ title: 'Thành công' });
      setCustDialog({ open: false, item: null });
      fetchCustomers();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteCust = async () => {
    if (!custDelete) return;
    await supabase.from('dim_customers').delete().eq('customer_id', custDelete);
    toast({ title: 'Đã xóa' });
    setCustDelete(null);
    fetchCustomers();
  };

  // ─── Products ───────────────────────────────────────────────────────────────
  const [products, setProducts] = useState<any[]>([]);
  const [prodLoading, setProdLoading] = useState(false);
  const [prodDialog, setProdDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [prodDelete, setProdDelete] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setProdLoading(true);
    const { data } = await supabase.from('dim_products').select('*').order('product_name');
    setProducts(data || []);
    setProdLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'products') fetchProducts(); }, [activeTab, fetchProducts]);

  const filteredProducts = products.filter(p =>
    !searchTerm || p.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalProdPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const paginatedProducts = filteredProducts.slice((prodPage - 1) * ITEMS_PER_PAGE, prodPage * ITEMS_PER_PAGE);

  const saveProd = async (form: any) => {
    try {
      if (form.sku_id) {
        await supabase.from('dim_products').update({ product_name: form.product_name, sku_code: form.sku_code, unit_price: form.unit_price, tax_rate: form.tax_rate, inactive: form.inactive }).eq('sku_id', form.sku_id);
      } else {
        await supabase.from('dim_products').insert({ product_name: form.product_name, sku_code: form.sku_code, unit_price: form.unit_price || 0, tax_rate: form.tax_rate || 0, inactive: false });
      }
      toast({ title: 'Thành công' });
      setProdDialog({ open: false, item: null });
      fetchProducts();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteProd = async () => {
    if (!prodDelete) return;
    await supabase.from('dim_products').delete().eq('sku_id', prodDelete);
    toast({ title: 'Đã xóa' });
    setProdDelete(null);
    fetchProducts();
  };

  // ─── Product Groups ──────────────────────────────────────────────────────────
  const [groups, setGroups] = useState<any[]>([]);
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupDialog, setGroupDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [groupDelete, setGroupDelete] = useState<string | null>(null);

  const fetchGroups = useCallback(async () => {
    setGroupLoading(true);
    const { data } = await supabase.from('dim_product_groups').select('*').order('group_name');
    setGroups(data || []);
    setGroupLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'groups') fetchGroups(); }, [activeTab, fetchGroups]);

  const filteredGroups = groups.filter(g =>
    !searchTerm || g.group_name?.toLowerCase().includes(searchTerm.toLowerCase()) || g.group_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalGroupPages = Math.ceil(filteredGroups.length / ITEMS_PER_PAGE) || 1;
  const paginatedGroups = filteredGroups.slice((groupPage - 1) * ITEMS_PER_PAGE, groupPage * ITEMS_PER_PAGE);

  const saveGroup = async (form: any) => {
    try {
      if (form.group_id) {
        await supabase.from('dim_product_groups').update({ group_name: form.group_name, inactive: form.inactive }).eq('group_id', form.group_id);
      } else {
        await supabase.from('dim_product_groups').insert({ group_name: form.group_name, inactive: false }); // REMUX: Removed group_code
      }
      toast({ title: 'Thành công' });
      setGroupDialog({ open: false, item: null });
      fetchGroups();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteGroup = async () => {
    if (!groupDelete) return;
    await supabase.from('dim_product_groups').delete().eq('group_id', groupDelete);
    toast({ title: 'Đã xóa' });
    setGroupDelete(null);
    fetchGroups();
  };

  // ─── Units ───────────────────────────────────────────────────────────────────
  const [units, setUnits] = useState<any[]>([]);
  const [unitLoading, setUnitLoading] = useState(false);
  const [unitDialog, setUnitDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [unitDelete, setUnitDelete] = useState<string | null>(null);

  const fetchUnits = useCallback(async () => {
    setUnitLoading(true);
    const { data } = await supabase.from('dim_units').select('*').order('unit_name');
    setUnits(data || []);
    setUnitLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'units') fetchUnits(); }, [activeTab, fetchUnits]);

  const filteredUnits = units.filter(u =>
    !searchTerm || u.unit_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalUnitPages = Math.ceil(filteredUnits.length / ITEMS_PER_PAGE) || 1;
  const paginatedUnits = filteredUnits.slice((unitPage - 1) * ITEMS_PER_PAGE, unitPage * ITEMS_PER_PAGE);

  const saveUnit = async (form: any) => {
    try {
      if (form.unit_id) {
        await supabase.from('dim_units').update({ unit_name: form.unit_name, description: form.description, inactive: form.inactive }).eq('unit_id', form.unit_id);
      } else {
        await supabase.from('dim_units').insert({ unit_name: form.unit_name, description: form.description, inactive: false });
      }
      toast({ title: 'Thành công' });
      setUnitDialog({ open: false, item: null });
      fetchUnits();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteUnit = async () => {
    if (!unitDelete) return;
    await supabase.from('dim_units').delete().eq('unit_id', unitDelete);
    toast({ title: 'Đã xóa' });
    setUnitDelete(null);
    fetchUnits();
  };

  // ─── Customer Groups ─────────────────────────────────────────────────────────
  const [cusGroups, setCusGroups] = useState<any[]>([]);
  const [cusGroupLoading, setCusGroupLoading] = useState(false);
  const [cusGroupDialog, setCusGroupDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [cusGroupDelete, setCusGroupDelete] = useState<string | null>(null);

  const fetchCusGroups = useCallback(async () => {
    setCusGroupLoading(true);
    const { data } = await supabase.from('dim_customer_groups').select('*').order('group_name');
    setCusGroups(data || []);
    setCusGroupLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'cus-groups') fetchCusGroups(); }, [activeTab, fetchCusGroups]);

  const filteredCusGroups = cusGroups.filter(g =>
    !searchTerm || g.group_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCusGroupPages = Math.ceil(filteredCusGroups.length / ITEMS_PER_PAGE) || 1;
  const paginatedCusGroups = filteredCusGroups.slice((cusGroupPage - 1) * ITEMS_PER_PAGE, cusGroupPage * ITEMS_PER_PAGE);

  const saveCusGroup = async (form: any) => {
    try {
      if (form.group_id) {
        await supabase.from('dim_customer_groups').update({ group_name: form.group_name, description: form.description, inactive: form.inactive }).eq('group_id', form.group_id);
      } else {
        await supabase.from('dim_customer_groups').insert({ group_name: form.group_name, description: form.description, inactive: false });
      }
      toast({ title: 'Thành công' });
      setCusGroupDialog({ open: false, item: null });
      fetchCusGroups();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteCusGroup = async () => {
    if (!cusGroupDelete) return;
    await supabase.from('dim_customer_groups').delete().eq('group_id', cusGroupDelete);
    toast({ title: 'Đã xóa' });
    setCusGroupDelete(null);
    fetchCusGroups();
  };

  // ─── Warehouses ──────────────────────────────────────────────────────────────
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [whLoading, setWhLoading] = useState(false);
  const [whDialog, setWhDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [whDelete, setWhDelete] = useState<string | null>(null);

  const fetchWarehouses = useCallback(async () => {
    setWhLoading(true);
    const { data } = await supabase.from('inventory_warehouses').select('*').order('name');
    setWarehouses(data || []);
    setWhLoading(false);
  }, []);

  useEffect(() => { if (activeTab === 'warehouses') fetchWarehouses(); }, [activeTab, fetchWarehouses]);

  const filteredWarehouses = warehouses.filter(w =>
    !searchTerm || w.name?.toLowerCase().includes(searchTerm.toLowerCase()) || w.code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalWhPages = Math.ceil(filteredWarehouses.length / ITEMS_PER_PAGE) || 1;
  const paginatedWarehouses = filteredWarehouses.slice((whPage - 1) * ITEMS_PER_PAGE, whPage * ITEMS_PER_PAGE);

  const saveWh = async (form: any) => {
    try {
      if (form.id) {
        await supabase.from('inventory_warehouses').update({ name: form.name, address: form.address, is_active: form.is_active }).eq('id', form.id);
      } else {
        await supabase.from('inventory_warehouses').insert({ code: form.code, name: form.name, address: form.address, is_active: true });
      }
      toast({ title: 'Thành công' });
      setWhDialog({ open: false, item: null });
      fetchWarehouses();
    } catch (e: any) { toast({ title: 'Lỗi', description: e.message, variant: 'destructive' }); }
  };

  const deleteWh = async () => {
    if (!whDelete) return;
    await supabase.from('inventory_warehouses').delete().eq('id', whDelete);
    toast({ title: 'Đã xóa' });
    setWhDelete(null);
    fetchWarehouses();
  };

  // ─── Render helpers ───────────────────────────────────────────────────────────
  const BoolBadge = ({ val, trueLabel = 'Đang dùng', falseLabel = 'Ngừng dùng' }: any) => (
    <Badge variant={val ? 'default' : 'secondary'}>{val ? trueLabel : falseLabel}</Badge>
  );

  const ActionButtons = ({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) => (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" onClick={onEdit}><Edit className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>
    </div>
  );

  const DeleteConfirm = ({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) => (
    <AlertDialog open={open} onOpenChange={o => { if (!o) onClose(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
          <AlertDialogDescription>Hành động này không thể hoàn tác. Bạn chắc chắn muốn xóa?</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Hủy</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600">Xóa</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  const TableEmpty = ({ cols }: { cols: number }) => (
    <TableRow><TableCell colSpan={cols} className="text-center py-8 text-muted-foreground">Chưa có dữ liệu. Hãy thử Đồng bộ từ MISA.</TableCell></TableRow>
  );

  // ─── Generic Edit Dialog ──────────────────────────────────────────────────────
  function EditDialog({ open, title, onClose, onSave, children }: {
    open: boolean; title: string; onClose: () => void; onSave: () => void; children: React.ReactNode;
  }) {
    return (
      <Dialog open={open} onOpenChange={o => { if (!o) onClose(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">{children}</div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button onClick={onSave}>Lưu lại</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // ─── Form states for editing ──────────────────────────────────────────────────
  const [custForm, setCustForm] = useState<any>({});
  const [prodForm, setProdForm] = useState<any>({});
  const [groupForm, setGroupForm] = useState<any>({});
  const [unitForm, setUnitForm] = useState<any>({});
  const [cusGroupForm, setCusGroupForm] = useState<any>({});
  const [whForm, setWhForm] = useState<any>({});

  // Open functions
  const openCust = (item: any | null) => { setCustForm(item ? { ...item } : { customer_name: '', misa_code: '', address: '', tax_code: '', inactive: false }); setCustDialog({ open: true, item }); };
  const openProd = (item: any | null) => { setProdForm(item ? { ...item } : { product_name: '', sku_code: '', unit_price: 0, tax_rate: 0 }); setProdDialog({ open: true, item }); };
  const openGroup = (item: any | null) => { setGroupForm(item ? { ...item } : { group_name: '', group_code: '', inactive: false }); setGroupDialog({ open: true, item }); };
  const openUnit = (item: any | null) => { setUnitForm(item ? { ...item } : { unit_name: '', description: '', inactive: false }); setUnitDialog({ open: true, item }); };
  const openCusGroup = (item: any | null) => { setCusGroupForm(item ? { ...item } : { group_name: '', description: '', inactive: false }); setCusGroupDialog({ open: true, item }); };
  const openWh = (item: any | null) => { setWhForm(item ? { ...item } : { code: '', name: '', address: '', is_active: true }); setWhDialog({ open: true, item }); };

  return (
    <ErrorBoundaryWrapper>
      <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <DatabaseZap className="h-8 w-8 text-[#1A6B3C]" />
              MISA Master Data
            </h1>
            <p className="text-muted-foreground mt-1">Quản lý và đồng bộ danh mục từ AMIS Kế toán. Hỗ trợ CRUD đầy đủ.</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm trong tab hiện tại..."
            className="pl-9 max-w-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="grid w-full md:w-[900px] grid-cols-6">
            <TabsTrigger value="customers" className="flex items-center gap-1">
              <Users className="h-4 w-4" /><span className="hidden sm:inline">Khách hàng</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-1">
              <Box className="h-4 w-4" /><span className="hidden sm:inline">Vật tư</span>
            </TabsTrigger>
            <TabsTrigger value="groups" className="flex items-center gap-1">
              <FolderTree className="h-4 w-4" /><span className="hidden sm:inline">Nhóm V/T</span>
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-1">
              <Ruler className="h-4 w-4" /><span className="hidden sm:inline">Đơn vị tính</span>
            </TabsTrigger>
            <TabsTrigger value="cus-groups" className="flex items-center gap-1">
              <LayoutGrid className="h-4 w-4" /><span className="hidden sm:inline">Nhóm KH</span>
            </TabsTrigger>
            <TabsTrigger value="warehouses" className="flex items-center gap-1">
              <Warehouse className="h-4 w-4" /><span className="hidden sm:inline">Kho</span>
            </TabsTrigger>
          </TabsList>

          {/* ─── CUSTOMERS ─────────────────────────────────────────────────────── */}
          <TabsContent value="customers">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Khách hàng ({filteredCustomers.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncCustomers.bind(MisaIntegrationService), 'Đã đồng bộ Khách hàng từ MISA', fetchCustomers)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openCust(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã MISA</TableHead>
                      <TableHead>Tên Khách hàng</TableHead>
                      <TableHead>MST</TableHead>
                      <TableHead>Địa chỉ</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {custLoading ? <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedCustomers.length === 0 ? <TableEmpty cols={6} />
                      : paginatedCustomers.map((c: any) => (
                        <TableRow key={c.customer_id}>
                          <TableCell className="font-medium text-blue-700">{c.misa_code || '-'}</TableCell>
                          <TableCell className="font-semibold">{c.customer_name}</TableCell>
                          <TableCell>{c.tax_code || '-'}</TableCell>
                          <TableCell className="max-w-[250px] truncate">{c.address || '-'}</TableCell>
                          <TableCell><BoolBadge val={!c.inactive} trueLabel="Đang dùng" falseLabel="Ngừng" /></TableCell>
                          <TableCell><ActionButtons onEdit={() => openCust(c)} onDelete={() => setCustDelete(c.customer_id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
              
              {totalCustPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={custPage}
                    totalPages={totalCustPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredCustomers.length}
                    onPageChange={setCustPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={custDialog.open} title={custDialog.item ? 'Sửa Khách hàng' : 'Thêm Khách hàng'} onClose={() => setCustDialog({ open: false, item: null })} onSave={() => saveCust(custForm)}>
              {!custDialog.item && <div className="space-y-1"><Label>Mã MISA</Label><Input value={custForm.misa_code || ''} onChange={e => setCustForm({ ...custForm, misa_code: e.target.value })} /></div>}
              <div className="space-y-1"><Label>Tên Khách hàng (*)</Label><Input value={custForm.customer_name || ''} onChange={e => setCustForm({ ...custForm, customer_name: e.target.value })} /></div>
              <div className="space-y-1"><Label>MST</Label><Input value={custForm.tax_code || ''} onChange={e => setCustForm({ ...custForm, tax_code: e.target.value })} /></div>
              <div className="space-y-1"><Label>Địa chỉ</Label><Input value={custForm.address || ''} onChange={e => setCustForm({ ...custForm, address: e.target.value })} /></div>
              {custDialog.item && <div className="flex items-center gap-2"><Switch checked={!custForm.inactive} onCheckedChange={v => setCustForm({ ...custForm, inactive: !v })} /><Label>Đang dùng</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!custDelete} onClose={() => setCustDelete(null)} onConfirm={deleteCust} />
          </TabsContent>

          {/* ─── PRODUCTS ──────────────────────────────────────────────────────── */}
          <TabsContent value="products">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Danh mục Vật tư ({filteredProducts.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncProducts.bind(MisaIntegrationService), 'Đã đồng bộ Vật tư từ MISA', fetchProducts)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openProd(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã SKU</TableHead>
                      <TableHead>Tên Vật tư</TableHead>
                      <TableHead className="text-right">Đơn giá</TableHead>
                      <TableHead className="text-right">Thuế (%)</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prodLoading ? <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedProducts.length === 0 ? <TableEmpty cols={6} />
                      : paginatedProducts.map((p: any) => (
                        <TableRow key={p.sku_id}>
                          <TableCell className="font-medium text-blue-700">{p.sku_code || '-'}</TableCell>
                          <TableCell className="font-semibold max-w-[250px] truncate">{p.product_name}</TableCell>
                          <TableCell className="text-right">{Number(p.unit_price || 0).toLocaleString('vi-VN')}</TableCell>
                          <TableCell className="text-right">{p.tax_rate || 0}%</TableCell>
                          <TableCell><BoolBadge val={!p.inactive} /></TableCell>
                          <TableCell><ActionButtons onEdit={() => openProd(p)} onDelete={() => setProdDelete(p.sku_id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
              
              {totalProdPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={prodPage}
                    totalPages={totalProdPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredProducts.length}
                    onPageChange={setProdPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={prodDialog.open} title={prodDialog.item ? 'Sửa Vật tư' : 'Thêm Vật tư'} onClose={() => setProdDialog({ open: false, item: null })} onSave={() => saveProd(prodForm)}>
              <div className="space-y-1"><Label>Mã SKU</Label><Input value={prodForm.sku_code || ''} onChange={e => setProdForm({ ...prodForm, sku_code: e.target.value })} /></div>
              <div className="space-y-1"><Label>Tên Vật tư (*)</Label><Input value={prodForm.product_name || ''} onChange={e => setProdForm({ ...prodForm, product_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Đơn giá</Label><Input type="number" value={prodForm.unit_price || ''} onChange={e => setProdForm({ ...prodForm, unit_price: parseFloat(e.target.value) || 0 })} /></div>
                <div className="space-y-1"><Label>Thuế (%)</Label><Input type="number" value={prodForm.tax_rate || ''} onChange={e => setProdForm({ ...prodForm, tax_rate: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              {prodDialog.item && <div className="flex items-center gap-2"><Switch checked={!prodForm.inactive} onCheckedChange={v => setProdForm({ ...prodForm, inactive: !v })} /><Label>Đang dùng</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!prodDelete} onClose={() => setProdDelete(null)} onConfirm={deleteProd} />
          </TabsContent>

          {/* ─── PRODUCT GROUPS ─────────────────────────────────────────────────── */}
          <TabsContent value="groups">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Nhóm Vật tư ({filteredGroups.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncGroups.bind(MisaIntegrationService), 'Đã đồng bộ Nhóm V/T từ MISA', fetchGroups)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openGroup(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã</TableHead>
                      <TableHead>Tên Nhóm</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupLoading ? <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedGroups.length === 0 ? <TableEmpty cols={4} />
                      : paginatedGroups.map((g: any) => (
                        <TableRow key={g.group_id}>
                          <TableCell className="font-medium text-blue-700">{g.group_code || '-'}</TableCell>
                          <TableCell className="font-semibold">{g.group_name}</TableCell>
                          <TableCell><BoolBadge val={!g.inactive} /></TableCell>
                          <TableCell><ActionButtons onEdit={() => openGroup(g)} onDelete={() => setGroupDelete(g.group_id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>

              {totalGroupPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={groupPage}
                    totalPages={totalGroupPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredGroups.length}
                    onPageChange={setGroupPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={groupDialog.open} title={groupDialog.item ? 'Sửa Nhóm V/T' : 'Thêm Nhóm V/T'} onClose={() => setGroupDialog({ open: false, item: null })} onSave={() => saveGroup(groupForm)}>
              <div className="space-y-1"><Label>Tên Nhóm (*)</Label><Input value={groupForm.group_name || ''} onChange={e => setGroupForm({ ...groupForm, group_name: e.target.value })} /></div>
              {groupDialog.item && <div className="flex items-center gap-2"><Switch checked={!groupForm.inactive} onCheckedChange={v => setGroupForm({ ...groupForm, inactive: !v })} /><Label>Đang dùng</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!groupDelete} onClose={() => setGroupDelete(null)} onConfirm={deleteGroup} />
          </TabsContent>

          {/* ─── UNITS ──────────────────────────────────────────────────────────── */}
          <TabsContent value="units">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Đơn vị tính ({filteredUnits.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncUnits.bind(MisaIntegrationService), 'Đã đồng bộ Đơn vị tính từ MISA', fetchUnits)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openUnit(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tên ĐVT</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unitLoading ? <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedUnits.length === 0 ? <TableEmpty cols={4} />
                      : paginatedUnits.map((u: any) => (
                        <TableRow key={u.unit_id}>
                          <TableCell className="font-semibold">{u.unit_name}</TableCell>
                          <TableCell>{u.description || '-'}</TableCell>
                          <TableCell><BoolBadge val={!u.inactive} /></TableCell>
                          <TableCell><ActionButtons onEdit={() => openUnit(u)} onDelete={() => setUnitDelete(u.unit_id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>

              {totalUnitPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={unitPage}
                    totalPages={totalUnitPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredUnits.length}
                    onPageChange={setUnitPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={unitDialog.open} title={unitDialog.item ? 'Sửa Đơn vị tính' : 'Thêm Đơn vị tính'} onClose={() => setUnitDialog({ open: false, item: null })} onSave={() => saveUnit(unitForm)}>
              <div className="space-y-1"><Label>Tên ĐVT (*)</Label><Input value={unitForm.unit_name || ''} onChange={e => setUnitForm({ ...unitForm, unit_name: e.target.value })} /></div>
              <div className="space-y-1"><Label>Mô tả</Label><Input value={unitForm.description || ''} onChange={e => setUnitForm({ ...unitForm, description: e.target.value })} /></div>
              {unitDialog.item && <div className="flex items-center gap-2"><Switch checked={!unitForm.inactive} onCheckedChange={v => setUnitForm({ ...unitForm, inactive: !v })} /><Label>Đang dùng</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!unitDelete} onClose={() => setUnitDelete(null)} onConfirm={deleteUnit} />
          </TabsContent>

          {/* ─── CUSTOMER GROUPS ─────────────────────────────────────────────────── */}
          <TabsContent value="cus-groups">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Nhóm Khách hàng ({filteredCusGroups.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncCustomerGroups.bind(MisaIntegrationService), 'Đã đồng bộ Nhóm KH từ MISA', fetchCusGroups)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openCusGroup(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tên Nhóm KH</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cusGroupLoading ? <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedCusGroups.length === 0 ? <TableEmpty cols={4} />
                      : paginatedCusGroups.map((g: any) => (
                        <TableRow key={g.group_id}>
                          <TableCell className="font-semibold">{g.group_name}</TableCell>
                          <TableCell>{g.description || '-'}</TableCell>
                          <TableCell><BoolBadge val={!g.inactive} /></TableCell>
                          <TableCell><ActionButtons onEdit={() => openCusGroup(g)} onDelete={() => setCusGroupDelete(g.group_id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>

              {totalCusGroupPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={cusGroupPage}
                    totalPages={totalCusGroupPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredCusGroups.length}
                    onPageChange={setCusGroupPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={cusGroupDialog.open} title={cusGroupDialog.item ? 'Sửa Nhóm KH' : 'Thêm Nhóm KH'} onClose={() => setCusGroupDialog({ open: false, item: null })} onSave={() => saveCusGroup(cusGroupForm)}>
              <div className="space-y-1"><Label>Tên Nhóm KH (*)</Label><Input value={cusGroupForm.group_name || ''} onChange={e => setCusGroupForm({ ...cusGroupForm, group_name: e.target.value })} /></div>
              <div className="space-y-1"><Label>Mô tả</Label><Input value={cusGroupForm.description || ''} onChange={e => setCusGroupForm({ ...cusGroupForm, description: e.target.value })} /></div>
              {cusGroupDialog.item && <div className="flex items-center gap-2"><Switch checked={!cusGroupForm.inactive} onCheckedChange={v => setCusGroupForm({ ...cusGroupForm, inactive: !v })} /><Label>Đang dùng</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!cusGroupDelete} onClose={() => setCusGroupDelete(null)} onConfirm={deleteCusGroup} />
          </TabsContent>

          {/* ─── WAREHOUSES ─────────────────────────────────────────────────────── */}
          <TabsContent value="warehouses">
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="font-semibold text-lg">Danh mục Kho ({filteredWarehouses.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <SyncButton onClick={() => sync(MisaIntegrationService.syncWarehouses.bind(MisaIntegrationService), 'Đã đồng bộ Kho từ MISA', fetchWarehouses)} syncing={syncing} label="Đồng bộ MISA" />
                  <Button size="sm" onClick={() => openWh(null)} className="gap-1"><Plus className="h-4 w-4" />Thêm mới</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-x-auto min-w-full">
                <Table className="min-w-[800px]">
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
                    {whLoading ? <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                      : paginatedWarehouses.length === 0 ? <TableEmpty cols={5} />
                      : paginatedWarehouses.map((w: any) => (
                        <TableRow key={w.id}>
                          <TableCell className="font-medium text-amber-700">{w.code || '-'}</TableCell>
                          <TableCell className="font-semibold">{w.name}</TableCell>
                          <TableCell>{w.address || '-'}</TableCell>
                          <TableCell><Badge variant={w.is_active ? 'default' : 'secondary'}>{w.is_active ? 'Đang dùng' : 'Ngừng'}</Badge></TableCell>
                          <TableCell><ActionButtons onEdit={() => openWh(w)} onDelete={() => setWhDelete(w.id)} /></TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>

              {totalWhPages > 1 && (
                <div className="flex flex-col gap-2 sm:flex-row items-center justify-between mt-4">
                  <PaginationControls
                    currentPage={whPage}
                    totalPages={totalWhPages}
                    pageSize={ITEMS_PER_PAGE}
                    totalCount={filteredWarehouses.length}
                    onPageChange={setWhPage}
                    onPageSizeChange={() => {}}
                  />
                </div>
              )}
            </Card>
            <EditDialog open={whDialog.open} title={whDialog.item ? 'Sửa Kho' : 'Thêm Kho'} onClose={() => setWhDialog({ open: false, item: null })} onSave={() => saveWh(whForm)}>
              {!whDialog.item && <div className="space-y-1"><Label>Mã Kho (*)</Label><Input value={whForm.code || ''} onChange={e => setWhForm({ ...whForm, code: e.target.value.toUpperCase() })} /></div>}
              <div className="space-y-1"><Label>Tên Kho (*)</Label><Input value={whForm.name || ''} onChange={e => setWhForm({ ...whForm, name: e.target.value })} /></div>
              <div className="space-y-1"><Label>Địa chỉ</Label><Input value={whForm.address || ''} onChange={e => setWhForm({ ...whForm, address: e.target.value })} /></div>
              {whDialog.item && <div className="flex items-center gap-2"><Switch checked={!!whForm.is_active} onCheckedChange={v => setWhForm({ ...whForm, is_active: v })} /><Label>Đang hoạt động</Label></div>}
            </EditDialog>
            <DeleteConfirm open={!!whDelete} onClose={() => setWhDelete(null)} onConfirm={deleteWh} />
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundaryWrapper>
  );
}
