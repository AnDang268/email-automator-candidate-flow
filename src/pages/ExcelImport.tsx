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
  sheet: string;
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

      console.log('📊 Importing from 15 sheets:', workbook.SheetNames);

      // Import all sheets
      await importContracts(workbook);
      await importUserResources(workbook);
      await importBasicAssets(workbook);

      alert(`✅ Import completed! Check results below.`);

    } catch (error: any) {
      console.error('Import error:', error);
      setResults(prev => [...prev, {
        success: false,
        table: 'all',
        sheet: 'all',
        count: 0,
        error: error.message
      }]);
    } finally {
      setImporting(false);
    }
  };

  // ========== CONTRACTS: 4 sheets ==========
  const importContracts = async (workbook: XLSX.WorkBook) => {
    const contractSheets = [
      { index: 0, name: 'Internet, vien thong', type: 'SERVICE' },
      { index: 1, name: 'Email Tflexvn', type: 'SERVICE' },
      { index: 5, name: 'Misa Amis', type: 'SERVICE' }, // Changed from SOFTWARE
      { index: 4, name: 'Website  Domain', type: 'DOMAIN' } // Changed from HOSTING
    ];

    for (const sheetInfo of contractSheets) {
      try {
        const sheet = workbook.Sheets[workbook.SheetNames[sheetInfo.index]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as any[][];

        const contracts = [];
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.every(cell => !cell)) continue;

          const contractData: any = {
            contract_type: sheetInfo.type,
            department: 'IT',
            status: 'ACTIVE',
            start_date: new Date().toISOString().split('T')[0]
          };

          // Sheet-specific mapping
          if (sheetInfo.index === 0) { // Internet
            const provider = row[6];
            if (!provider || provider === 'Nhà mạng') continue;
            // Use timestamp + index for unique contract_number
            contractData.contract_number = `NET-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            contractData.contract_title = `${row[0] || 'Internet'} - ${provider}`;
            contractData.counterparty_name = provider;
            contractData.location = row[0] || null;
            contractData.payment_terms = row[7] || null;
            contractData.notes = row[8] || null;
            contractData.admin_username = row[2] || null;
            contractData.admin_password = row[3] || null;
          } else if (sheetInfo.index === 1) { // Email Tflexvn
            if (i < 3) continue;
            contractData.contract_number = `EMAIL-${Date.now()}-${i}`;
            contractData.contract_title = row[0] || `Email Account ${i}`;
            contractData.counterparty_name = 'Email Provider';
            contractData.notes = row.join(' | ');
          } else if (sheetInfo.index === 5) { // Misa Amis
            if (i < 3) continue;
            const username = row[3];
            if (!username || username === 'Email') continue;
            contractData.contract_number = `MISA-${Date.now()}-${i}`;
            contractData.contract_title = `Misa Amis - ${row[2] || 'User'}`;
            contractData.counterparty_name = 'MISA';
            contractData.notes = `Dept: ${row[1]}, User: ${row[2]}, Email: ${username}`;
          } else if (sheetInfo.index === 4) { // Website Domain
            const content = row[1];
            if (!content || content === 'Nội dung') continue;
            contractData.contract_number = `WEB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            contractData.contract_title = content.substring(0, 100);
            contractData.counterparty_name = row[2] || 'Unknown';
            // Don't set end_date if invalid format
            contractData.end_date = null;
            contractData.notes = row[5] || null;
          }

          contracts.push(contractData);
        }

        if (contracts.length > 0) {
          const { data: inserted, error } = await supabase
            .from('contracts')
            .insert(contracts)
            .select();

          setResults(prev => [...prev, {
            success: !error,
            table: 'contracts',
            sheet: sheetInfo.name,
            count: inserted?.length || 0,
            error: error?.message
          }]);
        }
      } catch (error: any) {
        setResults(prev => [...prev, {
          success: false,
          table: 'contracts',
          sheet: sheetInfo.name,
          count: 0,
          error: error.message
        }]);
      }
    }
  };

  // ========== USER_RESOURCES: 3 sheets ==========
  const importUserResources = async (workbook: XLSX.WorkBook) => {
    const resourceSheets = [
      { index: 6, name: 'Workspace', type: 'EMAIL_ACCOUNT' },
      { index: 7, name: 'Email KTT', type: 'EMAIL_ACCOUNT' },
      { index: 10, name: 'SIMs', type: 'SIM_CARD' }
    ];

    for (const sheetInfo of resourceSheets) {
      try {
        const sheet = workbook.Sheets[workbook.SheetNames[sheetInfo.index]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as any[][];

        const resources = [];
        for (let i = 3; i < data.length; i++) {
          const row = data[i];
          if (!row || row.every(cell => !cell)) continue;

          const resourceData: any = {
            resource_type: sheetInfo.type,
            allocated_date: new Date().toISOString().split('T')[0]
          };

          if (sheetInfo.index === 6) { // Workspace
            const email = row[3];
            if (!email || email === 'Email address') continue;
            resourceData.employee_id = `EMP-${Date.now()}-${i}`;
            resourceData.employee_name = row[2] || 'Unknown';
            resourceData.department = row[1] || 'Unknown';
            resourceData.resource_name = email;
            resourceData.username = email;
            resourceData.email_assigned = email;
            resourceData.password = row[4] || null;
          } else if (sheetInfo.index === 7) { // Email KTT
            const email = row[3];
            if (!email || !email.includes('@')) continue;
            resourceData.employee_id = `EMP-${Date.now()}-${i}`;
            resourceData.employee_name = row[2] || 'Unknown';
            resourceData.department = row[1] || 'Unknown';
            resourceData.resource_name = email;
            resourceData.username = email;
            resourceData.email_assigned = email;
            resourceData.password = row[4] || null;
          } else if (sheetInfo.index === 10) { // SIMs
            const phone = row[3];
            if (!phone) continue;
            resourceData.employee_id = `EMP-${Date.now()}-${i}`;
            resourceData.employee_name = row[2] || 'Unknown';
            resourceData.department = row[1] || 'Unknown';
            resourceData.resource_name = `SIM ${phone}`;
            resourceData.phone_number = phone;
            resourceData.carrier = row[4] || null;
            resourceData.data_plan = row[5] || null;
          }

          resources.push(resourceData);
        }

        if (resources.length > 0) {
          const { data: inserted, error } = await supabase
            .from('user_resources')
            .insert(resources)
            .select();

          setResults(prev => [...prev, {
            success: !error,
            table: 'user_resources',
            sheet: sheetInfo.name,
            count: inserted?.length || 0,
            error: error?.message
          }]);
        }
      } catch (error: any) {
        setResults(prev => [...prev, {
          success: false,
          table: 'user_resources',
          sheet: sheetInfo.name,
          count: 0,
          error: error.message
        }]);
      }
    }
  };

  // ========== BASIC_ASSETS: 8 sheets ==========
  const importBasicAssets = async (workbook: XLSX.WorkBook) => {
    const assetSheets = [
      { index: 2, name: 'Server', category: 'SERVER' },
      { index: 3, name: 'Tai san so', category: 'DIGITAL_ASSET' },
      { index: 8, name: 'Laptops, PC', category: 'COMPUTER' },
      { index: 9, name: 'Mobiles', category: 'MOBILE' },
      { index: 11, name: 'Thiết bị phòng họp', category: 'MEETING_EQUIPMENT' },
      { index: 12, name: 'Printers', category: 'PRINTER' },
      { index: 13, name: 'Camera', category: 'CAMERA' },
      { index: 14, name: 'Ân Mua thiết bị', category: 'OTHER' }
    ];

    for (const sheetInfo of assetSheets) {
      try {
        const sheet = workbook.Sheets[workbook.SheetNames[sheetInfo.index]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as any[][];

        const assets = [];
        for (let i = 3; i < data.length; i++) {
          const row = data[i];
          if (!row || row.every(cell => !cell)) continue;

          const assetData: any = {
            category: sheetInfo.category,
            status: 'ACTIVE',
            location: 'Office'
          };

          // Unified mapping - ensure unique asset_code
          assetData.asset_code = `${sheetInfo.category}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          assetData.department = row[1] || 'Unknown';
          assetData.assigned_to = row[2] || null;
          assetData.asset_name = row[3] || `Asset ${i}`;
          assetData.notes = row[6] || row[5] || null;

          // Category-specific fields
          if (sheetInfo.category === 'COMPUTER') {
            const specs = row[4];
            assetData.subcategory = assetData.asset_name.toLowerCase().includes('máy bộ') ? 'desktop' : 'laptop';
            assetData.cpu = specs?.includes('CPU:') ? specs.split('CPU:')[1]?.split(',')[0]?.trim() : null;
            assetData.ram = specs?.includes('RAM:') ? specs.split('RAM:')[1]?.trim() : null;
            assetData.status = row[5]?.toLowerCase().includes('tốt') ? 'ACTIVE' : 'MAINTENANCE';
          } else if (sheetInfo.category === 'MOBILE') {
            assetData.model = row[3];
          }

          assets.push(assetData);
        }

        if (assets.length > 0) {
          const { data: inserted, error } = await supabase
            .from('basic_assets')
            .insert(assets)
            .select();

          setResults(prev => [...prev, {
            success: !error,
            table: 'basic_assets',
            sheet: sheetInfo.name,
            count: inserted?.length || 0,
            error: error?.message
          }]);
        }
      } catch (error: any) {
        setResults(prev => [...prev, {
          success: false,
          table: 'basic_assets',
          sheet: sheetInfo.name,
          count: 0,
          error: error.message
        }]);
      }
    }
  };

  const totalImported = results.filter(r => r.success).reduce((sum, r) => sum + r.count, 0);
  const totalFailed = results.filter(r => !r.success).length;

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">📊 Excel Import Tool - Complete</h1>
        <p className="text-muted-foreground">Import TẤT CẢ 15 sheets từ "KTT-IT-Works Management.xlsx"</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload Excel File</CardTitle>
          <CardDescription>Import ~159 records từ 15 sheets vào 3 tables</CardDescription>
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
            Import All 15 Sheets
          </Button>

          <Alert>
            <AlertDescription>
              <strong>Sẽ import từ 15 sheets:</strong>
              <div className="mt-2 text-sm grid grid-cols-3 gap-2">
                <div>
                  <strong>Contracts (4):</strong>
                  <ul className="list-disc list-inside text-xs">
                    <li>Internet</li>
                    <li>Email Tflexvn</li>
                    <li>Misa Amis</li>
                    <li>Website Domain</li>
                  </ul>
                </div>
                <div>
                  <strong>User Resources (3):</strong>
                  <ul className="list-disc list-inside text-xs">
                    <li>Workspace</li>
                    <li>Email KTT</li>
                    <li>SIMs</li>
                  </ul>
                </div>
                <div>
                  <strong>Assets (8):</strong>
                  <ul className="list-disc list-inside text-xs">
                    <li>Server</li>
                    <li>Digital Assets</li>
                    <li>Laptops/PC</li>
                    <li>Mobiles</li>
                    <li>Meeting Equipment</li>
                    <li>Printers</li>
                    <li>Camera</li>
                    <li>Other</li>
                  </ul>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Import Results</CardTitle>
            <CardDescription>
              ✅ Imported: {totalImported} records | ❌ Failed: {totalFailed} sheets
            </CardDescription>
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
                    <>✅ {result.sheet}: {result.count} records → {result.table}</>
                  ) : (
                    <>❌ {result.sheet}: {result.error}</>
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