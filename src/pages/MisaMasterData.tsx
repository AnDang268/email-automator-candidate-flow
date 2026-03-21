import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, RefreshCw, Search, Users, Box, DatabaseZap, FolderTree, Ruler, LayoutGrid, Warehouse } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { MisaIntegrationService } from '@/services/misaIntegrationService';

export default function MisaMasterData() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  
  const [activeTab, setActiveTab] = useState(tabParam || 'customers');

  // Watch for external URL changes (e.g., from sidebar)
  useEffect(() => {
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [tabParam, activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };
  
  // Data states
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [cusGroups, setCusGroups] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  
  // UI states
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (activeTab === 'customers') {
      fetchCustomers();
    } else if (activeTab === 'products') {
      fetchProducts();
    } else if (activeTab === 'groups') {
      fetchGroups();
    } else if (activeTab === 'units') {
      fetchUnits();
    } else if (activeTab === 'cus-groups') {
      fetchCusGroups();
    } else if (activeTab === 'warehouses') {
      fetchWarehouses();
    }
  }, [activeTab]);

  const fetchCustomers = async () => {
    setLoading(true);
    let query = supabase.from('dim_customers').select('*').order('customer_name');
    
    if (searchTerm) {
      query = query.or(`customer_name.ilike.%${searchTerm}%,misa_code.ilike.%${searchTerm}%`);
    }

    const { data, error } = await query;
    if (error) {
      toast({ title: 'Lỗi tải Khách hàng', description: error.message, variant: 'destructive' });
    } else {
      setCustomers(data || []);
    }
    setLoading(false);
  };

  const fetchProducts = async () => {
    setLoading(true);
    let query = supabase.from('dim_products').select('*').order('product_name');
    
    if (searchTerm) {
      query = query.or(`product_name.ilike.%${searchTerm}%,sku_code.ilike.%${searchTerm}%`);
    }

    const { data, error } = await query;
    if (error) {
      // Don't toast error if table doesn't exist yet, we know it might not
      console.warn('Lỗi tải Vật tư:', error);
      setProducts([]);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const fetchGroups = async () => {
    setLoading(true);
    // Suppressing errors visually if table doesn't exist
    const { data, error } = await supabase.from('dim_product_groups').select('*').order('group_name');
    if (!error) {
      setGroups(data || []);
    } else {
      console.warn('Lỗi tải Nhóm vật tư:', error);
      setGroups([]);
    }
    setLoading(false);
  };

  const fetchUnits = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('dim_units').select('*').order('unit_name');
    if (!error) {
      setUnits(data || []);
    } else {
      console.warn('Lỗi tải Đơn vị tính:', error);
      setUnits([]);
    }
    setLoading(false);
  };

  const fetchCusGroups = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('dim_customer_groups').select('*').order('group_name');
    if (!error) {
      setCusGroups(data || []);
    } else {
      console.warn('Lỗi tải Nhóm KH:', error);
      setCusGroups([]);
    }
    setLoading(false);
  };

  const fetchWarehouses = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('dim_warehouses').select('*').order('warehouse_name');
    if (!error) {
      setWarehouses(data || []);
    } else {
      console.warn('Lỗi tải Kho:', error);
      setWarehouses([]);
    }
    setLoading(false);
  };

  const handleSyncCustomers = async () => {
    setSyncing(true);
    try {
      const data = await MisaIntegrationService.syncCustomers();
      console.log('MISA Customers Response:', data);
      toast({ title: 'Fetch Khách hàng thành công', description: 'Đã gọi API MISA thành công, dữ liệu đang log trong Console' });
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncProducts = async () => {
    setSyncing(true);
    try {
      const data = await MisaIntegrationService.syncProducts();
      console.log('MISA Products Response:', data);
      toast({ title: 'Fetch Vật tư thành công', description: 'Đã gọi API MISA thành công, dữ liệu đang log trong Console' });
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncGroups = async () => {
    setSyncing(true);
    try {
      const data = await MisaIntegrationService.syncGroups();
      console.log('MISA Groups Response:', data);
      toast({ title: 'Fetch Nhóm vật tư thành công', description: 'Đã gọi API MISA thành công, dữ liệu đang log trong Console' });
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncUnits = async () => {
    setSyncing(true);
    try {
      const data = await MisaIntegrationService.syncUnits();
      console.log('MISA Units Response:', data);
      toast({ title: 'Fetch Đơn vị tính thành công', description: 'Đã gọi API MISA thành công, dữ liệu đang log trong Console' });
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncCusGroups = async () => {
    setSyncing(true);
    try {
      await MisaIntegrationService.syncCustomerGroups();
      toast({ title: 'Đồng bộ thành công', description: 'Đã cập nhật Nhóm KH từ MISA' });
      fetchCusGroups();
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncWarehouses = async () => {
    setSyncing(true);
    try {
      await MisaIntegrationService.syncWarehouses();
      toast({ title: 'Đồng bộ thành công', description: 'Đã cập nhật Danh mục Kho từ MISA' });
      fetchWarehouses();
    } catch (err: any) {
      toast({ title: 'Lỗi đồng bộ', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <DatabaseZap className="h-8 w-8 text-[#1A6B3C]" />
            MISA Master Data
          </h1>
          <p className="text-muted-foreground mt-1">
            Quản lý và đồng bộ danh mục Khách hàng, Vật tư từ hệ thống AMIS Kế toán
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full md:w-[900px] grid-cols-6">
          <TabsTrigger value="customers" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Khách hàng</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="flex items-center gap-2">
            <Box className="h-4 w-4" />
            <span className="hidden sm:inline">Vật tư</span>
          </TabsTrigger>
          <TabsTrigger value="groups" className="flex items-center gap-2">
            <FolderTree className="h-4 w-4" />
            <span className="hidden sm:inline">Nhóm V/T</span>
          </TabsTrigger>
          <TabsTrigger value="units" className="flex items-center gap-2">
            <Ruler className="h-4 w-4" />
            <span className="hidden sm:inline">Đơn vị</span>
          </TabsTrigger>
          <TabsTrigger value="cus-groups" className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">Nhóm KH</span>
          </TabsTrigger>
          <TabsTrigger value="warehouses" className="flex items-center gap-2">
            <Warehouse className="h-4 w-4" />
            <span className="hidden sm:inline">Kho</span>
          </TabsTrigger>
        </TabsList>

        {/* Khách hàng Tab */}
        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh sách Khách hàng</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_customers`</CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="relative w-64">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm tên hoặc mã..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
                  />
                </div>
                <Button variant="outline" onClick={fetchCustomers} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncCustomers} disabled={syncing} className="bg-blue-600 hover:bg-blue-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã KH (MISA)</TableHead>
                    <TableHead>Tên Khách Hàng</TableHead>
                    <TableHead>Mã số thuế</TableHead>
                    <TableHead>Địa chỉ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu khách hàng. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    customers.map((c) => (
                      <TableRow key={c.customer_id}>
                        <TableCell className="font-medium text-blue-600">{c.misa_code || '-'}</TableCell>
                        <TableCell className="font-semibold">{c.customer_name}</TableCell>
                        <TableCell>{c.tax_code || '-'}</TableCell>
                        <TableCell className="truncate max-w-[200px]" title={c.address}>{c.address || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={c.inactive ? "secondary" : "default"}>
                            {c.inactive ? 'Ngừng theo dõi' : 'Đang theo dõi'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cột hàng hóa / Vật tư Tab */}
        <TabsContent value="products" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh sách Hàng hóa / Vật tư</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_products`</CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="relative w-64">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm tên hoặc mã..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
                  />
                </div>
                <Button variant="outline" onClick={fetchProducts} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncProducts} disabled={syncing} className="bg-orange-600 hover:bg-orange-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã Vật tư</TableHead>
                    <TableHead>Tên Vật tư</TableHead>
                    <TableHead>Đơn giá</TableHead>
                    <TableHead>Thuế suất (%)</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu vật tư. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    products.map((p) => (
                      <TableRow key={p.sku_id}>
                        <TableCell className="font-medium text-orange-600">{p.sku_code || '-'}</TableCell>
                        <TableCell className="font-semibold">{p.product_name}</TableCell>
                        <TableCell>{p.unit_price?.toLocaleString() || '0'}</TableCell>
                        <TableCell>{p.tax_rate}</TableCell>
                        <TableCell>
                          <Badge variant={p.inactive ? "secondary" : "default"}>
                            {p.inactive ? 'Ngừng theo dõi' : 'Đang theo dõi'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Nhóm vật tư Tab */}
        <TabsContent value="groups" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh sách Nhóm vật tư</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_product_groups`</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={fetchGroups} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncGroups} disabled={syncing} className="bg-purple-600 hover:bg-purple-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã Nhóm</TableHead>
                    <TableHead>Tên Nhóm</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu nhóm vật tư. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    groups.map((g: any, index: number) => (
                      <TableRow key={g.group_id || index}>
                        <TableCell className="font-medium text-purple-600">{g.group_code || '-'}</TableCell>
                        <TableCell className="font-semibold">{g.group_name}</TableCell>
                        <TableCell>
                          <Badge variant={g.inactive ? "secondary" : "default"}>
                            {g.inactive ? 'Ngừng theo dõi' : 'Đang theo dõi'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Đơn vị tính Tab */}
        <TabsContent value="units" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh sách Đơn vị tính</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_units`</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={fetchUnits} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncUnits} disabled={syncing} className="bg-green-600 hover:bg-green-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên Đơn vị</TableHead>
                    <TableHead>Mô tả</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {units.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu đơn vị tính. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    units.map((u: any, index: number) => (
                      <TableRow key={u.unit_id || index}>
                        <TableCell className="font-semibold text-green-700">{u.unit_name}</TableCell>
                        <TableCell>{u.description || '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        {/* Nhóm khách hàng Tab */}
        <TabsContent value="cus-groups" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh sách Nhóm khách hàng</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_customer_groups`</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={fetchCusGroups} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncCusGroups} disabled={syncing} className="bg-cyan-600 hover:bg-cyan-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên Nhóm KH</TableHead>
                    <TableHead>Mô tả</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cusGroups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu nhóm khách hàng. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    cusGroups.map((g: any, index: number) => (
                      <TableRow key={g.group_id || index}>
                        <TableCell className="font-semibold text-cyan-700">{g.group_name}</TableCell>
                        <TableCell>{g.description || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={g.inactive ? "secondary" : "default"}>
                            {g.inactive ? 'Ngừng theo dõi' : 'Đang theo dõi'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Kho Tab */}
        <TabsContent value="warehouses" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Danh mục Kho</CardTitle>
                <CardDescription>Dữ liệu map vào bảng `dim_warehouses`</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={fetchWarehouses} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading && !syncing ? 'animate-spin' : ''}`} />
                </Button>
                <Button onClick={handleSyncWarehouses} disabled={syncing} className="bg-amber-600 hover:bg-amber-700">
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
                  Đồng bộ từ MISA
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã Kho</TableHead>
                    <TableHead>Tên Kho</TableHead>
                    <TableHead>Mô tả</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {warehouses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        Chưa có dữ liệu kho. Hãy thử Đồng bộ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    warehouses.map((w: any, index: number) => (
                      <TableRow key={w.warehouse_id || index}>
                        <TableCell className="font-medium text-amber-700">{w.warehouse_code || '-'}</TableCell>
                        <TableCell className="font-semibold">{w.warehouse_name}</TableCell>
                        <TableCell>{w.description || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={w.inactive ? "secondary" : "default"}>
                            {w.inactive ? 'Ngừng theo dõi' : 'Đang theo dõi'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
