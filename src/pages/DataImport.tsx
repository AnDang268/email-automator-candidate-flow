import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { Upload, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

interface ImportResult {
  success: boolean;
  table: string;
  count: number;
  error?: string;
}

export default function DataImport() {
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<ImportResult[]>([]);

  const handleImportInternetContracts = async () => {
    try {
      setImporting(true);

      // Sample data based on CSV
      const contracts = [
        {
          contract_type: 'internet_telecom',
          provider_name: 'FPT',
          service_name: 'Văn phòng - SGAAW2021',
          contract_number: '192.168.11.1',
          start_date: '2024-01-01',
          status: 'active',
          payment_terms: 'SGAAW2021',
          notes: 'VNPT đang cài đặt chạy song song với FPT',
          admin_username: 'admin',
          admin_password: 'Admin@123',
          wifi_name: 'Kien Thanh Tin Co., Ltd.',
          wifi_password: 'ktt@2024',
          metadata: {
            location: 'Văn phòng',
            ip: '192.168.11.1'
          }
        },
        {
          contract_type: 'internet_telecom',
          provider_name: 'VNPT',
          service_name: 'Kho - Camera',
          contract_number: '192.168.10.1',
          start_date: '2024-01-01',
          status: 'active',
          payment_terms: 'kienthanhtin',
          notes: 'Kho Kien Thanh Tin',
          wifi_name: 'Kho Kien Thanh Tin',
          wifi_password: 'ktt@12345',
          metadata: {
            location: 'Kho',
            ip: '192.168.10.1'
          }
        }
      ];

      const { data, error } = await supabase
        .from('contracts')
        .insert(contracts)
        .select();

      if (error) throw error;

      setResults(prev => [...prev, {
        success: true,
        table: 'contracts',
        count: data.length
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        success: false,
        table: 'contracts',
        count: 0,
        error: error.message
      }]);
    } finally {
      setImporting(false);
    }
  };

  const handleImportWorkspace = async () => {
    try {
      setImporting(true);

      const resources = [
        {
          resource_type: 'google_workspace',
          resource_name: 'info@kienthanhtin.com',
          assigned_to: 'BOD',
          department: 'Company',
          status: 'active',
          access_url: 'https://workspace.google.com',
          username: 'info@kienthanhtin.com',
          password: 'ktt@654321',
          notes: 'Xác thực bảo mật 2 lớp (dt chị Như)',
          metadata: {
            drive_storage: '30GB/Người, Total không vượt quá 360GB'
          }
        },
        {
          resource_type: 'google_workspace',
          resource_name: 'thanhnguy@kienthanhtin.com',
          assigned_to: 'Ngụy Kim Thanh',
          department: 'BOD',
          status: 'active',
          access_url: 'https://workspace.google.com',
          username: 'thanhnguy@kienthanhtin.com',
          metadata: {}
        },
        {
          resource_type: 'google_workspace',
          resource_name: 'it@kienthanhtin.com',
          assigned_to: 'Nguyễn Quang Phương',
          department: 'IT',
          status: 'active',
          access_url: 'https://workspace.google.com',
          username: 'it@kienthanhtin.com',
          password: 'Emailserverktt@2024',
          notes: 'it01.ktt@gmail.com/qp@ktt2023, PassMail: dywf pumi yofk tpbv',
          metadata: {}
        }
      ];

      const { data, error } = await supabase
        .from('user_resources')
        .insert(resources)
        .select();

      if (error) throw error;

      setResults(prev => [...prev, {
        success: true,
        table: 'user_resources',
        count: data.length
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        success: false,
        table: 'user_resources',
        count: 0,
        error: error.message
      }]);
    } finally {
      setImporting(false);
    }
  };

  const handleImportLaptops = async () => {
    try {
      setImporting(true);

      const assets = [
        {
          asset_type: 'laptop',
          asset_name: 'Lenovo Thinkpad T450',
          assigned_to: 'Nguyễn Thị Bích Vi',
          department: 'Sales',
          status: 'active',
          notes: 'thay pin mới: 22/3/2024',
          metadata: {
            specifications: 'CPU: Core i5 5300U @ 2.30Ghz (4 CPUs), RAM: 8GB',
            no: '2'
          }
        },
        {
          asset_type: 'laptop',
          asset_name: 'Dell Latitude E5470',
          assigned_to: 'Mai Thị Bích Vân',
          department: 'Sales',
          status: 'active',
          metadata: {
            specifications: 'CPU: Core i5 6440HQ @ 2.60Ghz (4 CPUs), RAM: 8GB',
            no: '3'
          }
        },
        {
          asset_type: 'desktop',
          asset_name: 'Máy bộ lắp ráp',
          assigned_to: 'Lê Thị Hoài Thu',
          department: 'Accounting',
          status: 'active',
          metadata: {
            specifications: 'CPU: Core i3 10100 @ 3.6Ghz (8 CPUs), RAM: 16GB',
            no: '10'
          }
        }
      ];

      const { data, error } = await supabase
        .from('basic_assets')
        .insert(assets)
        .select();

      if (error) throw error;

      setResults(prev => [...prev, {
        success: true,
        table: 'basic_assets',
        count: data.length
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        success: false,
        table: 'basic_assets',
        count: 0,
        error: error.message
      }]);
    } finally {
      setImporting(false);
    }
  };

  const handleImportAll = async () => {
    setResults([]);
    await handleImportInternetContracts();
    await handleImportWorkspace();
    await handleImportLaptops();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Data Import</h1>
        <p className="text-muted-foreground">Import sample data from CSV files into the database</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Internet & Telecom</CardTitle>
            <CardDescription>Import contract data</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleImportInternetContracts}
              disabled={importing}
              className="w-full"
            >
              {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Import Contracts
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Google Workspace</CardTitle>
            <CardDescription>Import user resources</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleImportWorkspace}
              disabled={importing}
              className="w-full"
            >
              {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Import Resources
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Laptops & PCs</CardTitle>
            <CardDescription>Import asset data</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleImportLaptops}
              disabled={importing}
              className="w-full"
            >
              {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Import Assets
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Import All</CardTitle>
            <CardDescription>Import all data at once</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleImportAll}
              disabled={importing}
              className="w-full"
              variant="default"
            >
              {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Import All Data
            </Button>
          </CardContent>
        </Card>
      </div>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Import Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {results.map((result, index) => (
              <Alert key={index} variant={result.success ? 'default' : 'destructive'}>
                {result.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {result.success ? (
                    <>Successfully imported {result.count} records into {result.table}</>
                  ) : (
                    <>Failed to import {result.table}: {result.error}</>
                  )}
                </AlertDescription>
              </Alert>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}