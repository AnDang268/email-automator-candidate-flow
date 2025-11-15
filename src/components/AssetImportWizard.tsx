import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Upload, Download, FileSpreadsheet, Link2, CheckCircle, 
  XCircle, AlertTriangle, Loader2, Eye, Settings 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AssetImportService, ColumnMapping, ImportResult } from '@/services/assetImportService';

interface AssetImportWizardProps {
  onImportComplete?: (result: ImportResult) => void;
  onClose?: () => void;
}

export const AssetImportWizard: React.FC<AssetImportWizardProps> = ({
  onImportComplete,
  onClose
}) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState('source');
  const [importService] = useState(new AssetImportService());
  
  // Import source state
  const [importSource, setImportSource] = useState<'file' | 'google_sheets' | 'api'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState('');
  
  // Data preview state
  const [previewData, setPreviewData] = useState<Record<string, unknown>[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  
  // Import progress state
  const [isProcessing, setIsProcessing] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  // Available database fields for mapping
  const availableFields = [
    { value: 'asset_code', label: 'Mã tài sản', required: false },
    { value: 'asset_name', label: 'Tên thiết bị', required: true },
    { value: 'category', label: 'Loại thiết bị', required: false },
    { value: 'subcategory', label: 'Phân loại chi tiết', required: false },
    { value: 'department', label: 'Bộ phận', required: true },
    { value: 'location', label: 'Vị trí', required: false },
    { value: 'assigned_to', label: 'Người sử dụng', required: false },
    { value: 'purchase_date', label: 'Ngày mua', required: false },
    { value: 'purchase_price', label: 'Giá mua', required: false },
    { value: 'supplier', label: 'Nhà cung cấp', required: false },
    { value: 'manufacturer', label: 'Hãng sản xuất', required: false },
    { value: 'model', label: 'Model', required: false },
    { value: 'serial_number', label: 'Số serial', required: false },
    { value: 'warranty_start_date', label: 'Bảo hành từ', required: false },
    { value: 'warranty_end_date', label: 'Bảo hành đến', required: false },
    { value: 'warranty_provider', label: 'Nhà bảo hành', required: false },
    { value: 'status', label: 'Trạng thái', required: false },
    { value: 'condition', label: 'Tình trạng', required: false },
    { value: 'notes', label: 'Ghi chú', required: false }
  ];

  /**
   * Handle file selection
   */
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      toast({
        title: "File đã chọn",
        description: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
      });
    }
  }, [toast]);

  /**
   * Analyze data and detect columns
   */
  const analyzeData = useCallback(async () => {
    setIsProcessing(true);
    
    try {
      let data: Record<string, unknown>[] = [];
      
      if (importSource === 'file' && selectedFile) {
        // For demo, we'll use mock data
        data = [
          {
            'Mã tài sản': 'IT001',
            'Tên thiết bị': 'MacBook Pro 16"',
            'Loại': 'Laptop', 
            'Bộ phận': 'IT',
            'Người dùng': 'Nguyễn Văn A',
            'Ngày mua': '15/01/2024',
            'Giá mua': '50000000'
          }
        ];
      } else if (importSource === 'google_sheets' && googleSheetsUrl) {
        // For demo, we'll use mock data from Google Sheets structure
        data = [
          {
            'Mã tài sản': 'IT001',
            'Tên thiết bị': 'MacBook Pro 16"',
            'Loại': 'Laptop',
            'Bộ phận': 'IT',
            'Người dùng': 'Nguyễn Văn A',
            'Ngày mua': '15/01/2024',
            'Giá mua': '50000000',
            'Bảo hành đến': '15/01/2027',
            'Trạng thái': 'Đang dùng',
            'Ghi chú': 'Laptop cho developer'
          }
        ];
      }
      
      if (data.length > 0) {
        setPreviewData(data.slice(0, 5)); // Show first 5 rows for preview
        setDetectedColumns(Object.keys(data[0]));
        
        // Auto-detect column mapping
        const autoMapping = await importService.detectColumns(data);
        setColumnMapping(autoMapping);
        
        setCurrentStep('mapping');
        
        toast({
          title: "Phân tích dữ liệu thành công",
          description: `Phát hiện ${Object.keys(data[0]).length} cột, ${data.length} dòng dữ liệu`
        });
      }
      
    } catch (error) {
      toast({
        title: "Lỗi phân tích dữ liệu",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  }, [importSource, selectedFile, googleSheetsUrl, importService, toast]);

  /**
   * Execute import
   */
  const executeImport = useCallback(async () => {
    setIsProcessing(true);
    setImportProgress(0);
    
    try {
      let result: ImportResult;
      
      if (importSource === 'file' && selectedFile) {
        result = await importService.importFromFile(selectedFile, columnMapping);
      } else if (importSource === 'google_sheets' && googleSheetsUrl) {
        const config = {
          spreadsheet_id: googleSheetsUrl,
          has_header: true
        };
        result = await importService.importFromGoogleSheets(config, columnMapping);
      } else {
        throw new Error('Vui lòng chọn nguồn dữ liệu');
      }
      
      setImportResult(result);
      setCurrentStep('result');
      
      if (result.success) {
        toast({
          title: "Import thành công!",
          description: `Đã import ${result.imported_count} tài sản`
        });
        
        onImportComplete?.(result);
      } else {
        toast({
          title: "Import có lỗi",
          description: `${result.failed_count} dòng bị lỗi`,
          variant: "destructive"
        });
      }
      
    } catch (error) {
      toast({
        title: "Lỗi import",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  }, [importSource, selectedFile, googleSheetsUrl, columnMapping, importService, toast, onImportComplete]);

  /**
   * Download template files
   */
  const downloadTemplate = useCallback((type: 'excel' | 'csv') => {
    // Create sample data
    const sampleData = [
      {
        'Mã tài sản': 'IT001',
        'Tên thiết bị': 'MacBook Pro 16"',
        'Loại': 'Laptop',
        'Bộ phận': 'IT',
        'Người dùng': 'Nguyễn Văn A',
        'Ngày mua': '15/01/2024',
        'Giá mua': '50000000',
        'Nhà cung cấp': 'FPT Shop',
        'Hãng': 'Apple',
        'Model': 'MBP16-2023',
        'Số serial': 'ABC123456789',
        'Bảo hành từ': '15/01/2024',
        'Bảo hành đến': '15/01/2027',
        'Nhà bảo hành': 'Apple Vietnam',
        'Trạng thái': 'Đang dùng',
        'Tình trạng': 'Tốt',
        'Vị trí': 'Tầng 2, Phòng IT',
        'Ghi chú': 'Laptop cho developer'
      }
    ];
    
    if (type === 'csv') {
      // Generate CSV
      const headers = Object.keys(sampleData[0]);
      const csvContent = [
        headers.join(','),
        ...sampleData.map(row => headers.map(header => `"${row[header]}"`).join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'asset_import_template.csv';
      a.click();
      URL.revokeObjectURL(url);
    }
    
    toast({
      title: "Template đã tải xuống",
      description: `File mẫu ${type.toUpperCase()} đã được tải về`
    });
  }, [toast]);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Tài Sản & Thiết Bị
          </CardTitle>
          <CardDescription>
            Import dữ liệu tài sản từ Excel, CSV hoặc Google Sheets với mapping tự động
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={currentStep} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="source" className="flex items-center gap-1">
                <Upload className="h-4 w-4" />
                Nguồn dữ liệu
              </TabsTrigger>
              <TabsTrigger value="mapping" disabled={currentStep === 'source'}>
                <Settings className="h-4 w-4" />
                Mapping cột
              </TabsTrigger>
              <TabsTrigger value="preview" disabled={!['mapping', 'preview', 'result'].includes(currentStep)}>
                <Eye className="h-4 w-4" />
                Preview
              </TabsTrigger>
              <TabsTrigger value="result" disabled={currentStep !== 'result'}>
                <CheckCircle className="h-4 w-4" />
                Kết quả
              </TabsTrigger>
            </TabsList>

            {/* Step 1: Source Selection */}
            <TabsContent value="source" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* File Upload */}
                <Card className={`cursor-pointer transition-all ${importSource === 'file' ? 'ring-2 ring-primary' : ''}`}>
                  <CardHeader onClick={() => setImportSource('file')}>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <FileSpreadsheet className="h-4 w-4" />
                      Upload File
                    </CardTitle>
                    <CardDescription>Excel (.xlsx) hoặc CSV (.csv)</CardDescription>
                  </CardHeader>
                  {importSource === 'file' && (
                    <CardContent>
                      <Input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                        className="mb-2"
                      />
                      {selectedFile && (
                        <Badge variant="secondary" className="text-xs">
                          {selectedFile.name}
                        </Badge>
                      )}
                    </CardContent>
                  )}
                </Card>

                {/* Google Sheets */}
                <Card className={`cursor-pointer transition-all ${importSource === 'google_sheets' ? 'ring-2 ring-primary' : ''}`}>
                  <CardHeader onClick={() => setImportSource('google_sheets')}>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Link2 className="h-4 w-4" />
                      Google Sheets
                    </CardTitle>
                    <CardDescription>Đồng bộ trực tiếp từ Google Sheets</CardDescription>
                  </CardHeader>
                  {importSource === 'google_sheets' && (
                    <CardContent>
                      <Input
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        value={googleSheetsUrl}
                        onChange={(e) => setGoogleSheetsUrl(e.target.value)}
                        className="mb-2"
                      />
                      <p className="text-xs text-muted-foreground">
                        Paste link Google Sheets của bạn (cần public access)
                      </p>
                    </CardContent>
                  )}
                </Card>

                {/* API Integration */}
                <Card className={`cursor-pointer transition-all ${importSource === 'api' ? 'ring-2 ring-primary' : ''}`}>
                  <CardHeader onClick={() => setImportSource('api')}>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Settings className="h-4 w-4" />
                      API Integration
                    </CardTitle>
                    <CardDescription>Kết nối với hệ thống khác</CardDescription>
                  </CardHeader>
                  {importSource === 'api' && (
                    <CardContent>
                      <Badge variant="outline">Coming Soon</Badge>
                      <p className="text-xs text-muted-foreground mt-2">
                        Tính năng này sẽ có trong phiên bản tiếp theo
                      </p>
                    </CardContent>
                  )}
                </Card>
              </div>

              {/* Template Downloads */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">📋 Download Templates</CardTitle>
                  <CardDescription>Tải xuống file mẫu để chuẩn bị dữ liệu</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => downloadTemplate('csv')}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      CSV Template
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => downloadTemplate('excel')}
                      disabled
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Excel Template (Soon)
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Next Step Button */}
              <div className="flex justify-between">
                <Button variant="outline" onClick={onClose}>
                  Hủy
                </Button>
                <Button 
                  onClick={analyzeData}
                  disabled={
                    isProcessing || 
                    (importSource === 'file' && !selectedFile) ||
                    (importSource === 'google_sheets' && !googleSheetsUrl) ||
                    importSource === 'api'
                  }
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Đang phân tích...
                    </>
                  ) : (
                    'Phân tích dữ liệu'
                  )}
                </Button>
              </div>
            </TabsContent>

            {/* Step 2: Column Mapping */}
            <TabsContent value="mapping" className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Mapping các cột từ dữ liệu nguồn sang database fields. 
                  Các field có dấu ⭐ là bắt buộc.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {detectedColumns.map((column) => (
                  <div key={column} className="space-y-2">
                    <Label className="text-sm font-medium">
                      📄 {column}
                    </Label>
                    <Select
                      value={columnMapping[column] || 'skip'}
                      onValueChange={(value) => {
                        setColumnMapping(prev => ({
                          ...prev,
                          [column]: value
                        }));
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn field tương ứng..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="skip">-- Bỏ qua cột này --</SelectItem>
                        {availableFields.map((field) => (
                          <SelectItem key={field.value} value={field.value}>
                            {field.required && '⭐ '}{field.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              {/* Mapping Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">📊 Mapping Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {Object.entries(columnMapping).filter(([_, target]) => target && target !== 'skip').map(([source, target]) => (
                      <div key={source} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{source}</span>
                        <span className="font-medium">→ {availableFields.find(f => f.value === target)?.label}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setCurrentStep('source')}>
                  Quay lại
                </Button>
                <Button onClick={() => setCurrentStep('preview')}>
                  Xem trước dữ liệu
                </Button>
              </div>
            </TabsContent>

            {/* Step 3: Data Preview */}
            <TabsContent value="preview" className="space-y-4">
              <Alert>
                <Eye className="h-4 w-4" />
                <AlertDescription>
                  Xem trước {previewData.length} dòng đầu tiên. Kiểm tra dữ liệu trước khi import.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">👀 Preview Data</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.values(columnMapping).filter(field => field && field !== 'skip').map((field) => (
                            <TableHead key={field} className="text-xs">
                              {availableFields.find(f => f.value === field)?.label}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {previewData.map((row, index) => (
                          <TableRow key={index}>
                            {Object.entries(columnMapping).filter(([_, target]) => target && target !== 'skip').map(([source, target]) => (
                              <TableCell key={source} className="text-xs">
                                {row[source] || '-'}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setCurrentStep('mapping')}>
                  Chỉnh sửa mapping
                </Button>
                <Button onClick={executeImport} disabled={isProcessing}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Đang import...
                    </>
                  ) : (
                    'Bắt đầu Import'
                  )}
                </Button>
              </div>
            </TabsContent>

            {/* Step 4: Import Result */}
            <TabsContent value="result" className="space-y-4">
              {importResult && (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {importResult.imported_count}
                        </div>
                        <div className="text-sm text-muted-foreground">Thành công</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-red-600">
                          {importResult.failed_count}
                        </div>
                        <div className="text-sm text-muted-foreground">Lỗi</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-yellow-600">
                          {importResult.summary.duplicate_skipped}
                        </div>
                        <div className="text-sm text-muted-foreground">Trùng lặp</div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {importResult.summary.total_rows}
                        </div>
                        <div className="text-sm text-muted-foreground">Tổng dòng</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Errors Table */}
                  {importResult.errors.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm text-red-600">❌ Danh sách lỗi</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Dòng</TableHead>
                                <TableHead>Field</TableHead>
                                <TableHead>Giá trị</TableHead>
                                <TableHead>Lỗi</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {importResult.errors.slice(0, 10).map((error, index) => (
                                <TableRow key={index}>
                                  <TableCell>{error.row}</TableCell>
                                  <TableCell>{error.field}</TableCell>
                                  <TableCell className="max-w-32 truncate">{error.value}</TableCell>
                                  <TableCell className="text-red-600">{error.error}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                          {importResult.errors.length > 10 && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Và {importResult.errors.length - 10} lỗi khác...
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Success Message */}
                  {importResult.success && (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        ✅ Import thành công! {importResult.imported_count} tài sản đã được thêm vào hệ thống.
                      </AlertDescription>
                    </Alert>
                  )}
                </>
              )}

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => {
                  setCurrentStep('source');
                  setImportResult(null);
                  setPreviewData([]);
                  setColumnMapping({});
                }}>
                  Import lại
                </Button>
                <Button onClick={onClose}>
                  Hoàn thành
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};