import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { Upload, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportResult {
  success: boolean;
  table: string;
  count: number;
  error?: string;
}

export default function ExcelImport() {
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      setSelectedFile(file);
    } else {
      alert('Please select an Excel file (.xlsx or .xls)');
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      alert('Please select an Excel file first');
      return;
    }

    try {
      setImporting(true);
      setResults([]);

      const arrayBuffer = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer);

      console.log('Excel sheets:', workbook.SheetNames);

      let totalImported = 0;

      // ===== CONTRACTS TABLE =====
      // Schema: contract_number, contract_title, counterparty_name, contract_type, status, department, etc
      const sheet1 = workbook.Sheets[workbook.SheetNames[0]];
      const data1 = XLSX.utils.sheet_to_json(sheet1, { header: 1, defval: '' }) as any[][];

      const contracts = [];
      for (let i = 1; i < data1.length; i++) {
        const row = data1[i];
        const provider = row[6]; // Nhà mạng
        if (!provider || provider === 'Nhà mạng') continue;

        contracts.push({
          contract_number: row[1] || `NET-${Date.now()}-${i}`,
          contract_title: `${row[0] || 'Internet'} - ${provider}`,
          counterparty_name: provider,
          contract_type: 'SERVICE',
          status: 'ACTIVE',
          department: 'IT',
          location: row[0] || null,
          start_date: new Date().toISOString().split('T')[0],
          payment_terms: row[7] || null,
          notes: row[8] || null,
          admin_username: row[2] || null,
          admin_password: row[3] || null,
          ip_addresses: row[1] ? [row[1]] : null
        });
      }

      if (contracts.length > 0) {
        const { data, error } = await supabase
          .from('contracts')
          .insert(contracts)
          .select();

        if (error) {
          setResults(prev => [...prev, {
            success: false,
            table: 'contracts',
            count: 0,
            error: error.message
          }]);
        } else {
          totalImported += data.length;
          setResults(prev => [...prev, {
            success: true,
            table: 'contracts',
            count: data.length
          }]);
        }
      }

      // ===== USER_RESOURCES TABLE =====
      // Schema: employee_id, employee_name, department, resource_type, resource_name, username, email_assigned, password
      const sheet7 = workbook.Sheets[workbook.SheetNames[6]];
      const data7 = XLSX.utils.sheet_to_json(sheet7, { header: 1, defval: '' }) as any[][];

      const resources = [];
      for (let i = 3; i < data7.length; i++) {
        const row = data7[i];
        const email = row[3];
        if (!email || email.includes('GOOGLE WORKSPACE') || email === 'Email address') continue;

        const userName = row[2] || 'Unknown';

        resources.push({
          employee_id: `EMP-${Date.now()}-${i}`,
          employee_name: userName,
          department: row[1] || 'Unknown',
          resource_type: 'EMAIL_ACCOUNT',
          resource_name: email,
          resource_description: row[6] || null,
          username: email,
          email_assigned: email,
          password: row[4] || null,
          allocated_date: new Date().toISOString().split('T')[0]
        });
      }

      if (resources.length > 0) {
        const { data, error } = await supabase
          .from('user_resources')
          .insert(resources)
          .select();

        if (error) {
          setResults(prev => [...prev, {
            success: false,
            table: 'user_resources',
            count: 0,
            error: error.message
          }]);
        } else {
          totalImported += data.length;
          setResults(prev => [...prev, {
            success: true,
            table: 'user_resources',
            count: data.length
          }]);
        }
      }

      // ===== BASIC_ASSETS TABLE =====
      // Schema: asset_code, asset_name, category, subcategory, department, assigned_to, status, etc
      const sheet9 = workbook.Sheets[workbook.SheetNames[8]];
      const data9 = XLSX.utils.sheet_to_json(sheet9, { header: 1, defval: '' }) as any[][];

      const assets = [];
      for (let i = 3; i < data9.length; i++) {
        const row = data9[i];
        const itemName = row[3];
        if (!itemName || itemName === 'Item name' || itemName.includes('COMPUTERS')) continue;

        const subcategory = itemName.toLowerCase().includes('máy bộ') ? 'desktop' : 'laptop';

        assets.push({
          asset_code: row[0] || `ASSET-${Date.now()}-${i}`,
          asset_name: itemName,
          category: 'COMPUTER',
          subcategory: subcategory,
          department: row[1] || 'Unknown',
          assigned_to: row[2] || null,
          status: row[5]?.toLowerCase().includes('tốt') ? 'ACTIVE' : 'MAINTENANCE',
          location: 'Office',
          purchase_date: null,
          cpu: row[4]?.includes('CPU:') ? row[4].split('CPU:')[1]?.split(',')[0]?.trim() : null,
          ram: row[4]?.includes('RAM:') ? row[4].split('RAM:')[1]?.split(',')[0]?.trim() : null,
          notes: row[6] || null
        });
      }

      if (assets.length > 0) {
        const { data, error } = await supabase
          .from('basic_assets')
          .insert(assets)
          .select();

        if (error) {
          setResults(prev => [...prev, {
            success: false,
            table: 'basic_assets',
            count: 0,
            error: error.message
          }]);
        } else {
          totalImported += data.length;
          setResults(prev => [...prev, {
            success: true,
            table: 'basic_assets',
            count: data.length
          }]);
        }
      }

      if (totalImported > 0) {
        alert(`✅ Import completed! Total: ${totalImported} records`);
      } else {
        alert('⚠️ No data imported. Check console for details.');
      }

    } catch (error: any) {
      console.error('Import error:', error);
      setResults(prev => [...prev, {
        success: false,
        table: 'all',
        count: 0,
        error: error.message
      }]);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">📊 Excel Import Tool</h1>
        <p className="text-muted-foreground">Import data từ file Excel "KTT-IT-Works Management.xlsx"</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload Excel File</CardTitle>
          <CardDescription>Chọn file Excel để import data vào database</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid w-full items-center gap-1.5">
            <Label htmlFor="excel-file">Excel File (.xlsx, .xls)</Label>
            <div className="flex gap-2">
              <Input
                id="excel-file"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
              />
              {selectedFile && (
                <span className="text-sm text-green-600 flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" />
                  {selectedFile.name}
                </span>
              )}
            </div>
          </div>

          <Button
            onClick={handleImport}
            disabled={importing || !selectedFile}
            className="w-full"
            size="lg"
          >
            {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            Import All Data from Excel
          </Button>

          <Alert>
            <AlertDescription>
              <strong>Sẽ import:</strong>
              <ul className="list-disc list-inside mt-2 text-sm">
                <li>Sheet 1: Internet & Telecom → contracts table</li>
                <li>Sheet 7: Google Workspace → user_resources table</li>
                <li>Sheet 9: Laptops & PCs → basic_assets table</li>
              </ul>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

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
                    <>✅ Successfully imported {result.count} records into {result.table}</>
                  ) : (
                    <>❌ Failed to import {result.table}: {result.error}</>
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