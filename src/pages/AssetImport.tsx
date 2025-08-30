/**
 * 📦 Asset Import Page
 * 
 * Dedicated page for asset import functionality
 */

import { AssetImportWizard } from '@/components/AssetImportWizard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Upload, ArrowLeft, FileSpreadsheet, Link2, Database } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const AssetImport = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleImportComplete = (result: any) => {
    toast({
      title: "Import hoàn thành!",
      description: `Đã import ${result.imported_count} tài sản thành công`,
    });
    
    // Navigate back to asset dashboard after successful import
    setTimeout(() => {
      navigate('/assets');
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Upload className="h-8 w-8 text-green-600" />
            <h1 className="text-3xl font-bold text-gray-900">Import Tài Sản</h1>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              Bulk Import
            </Badge>
          </div>
          <p className="text-gray-600">
            Import dữ liệu tài sản từ Excel, CSV hoặc Google Sheets với mapping tự động
          </p>
        </div>
        
        <Button 
          variant="outline" 
          onClick={() => navigate('/assets')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Quay lại Dashboard
        </Button>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">File Upload</p>
                <p className="text-sm text-gray-500">Excel (.xlsx) hoặc CSV (.csv)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Link2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Google Sheets</p>
                <p className="text-sm text-gray-500">Đồng bộ trực tiếp từ Google Sheets</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">Auto Mapping</p>
                <p className="text-sm text-gray-500">Tự động nhận diện cột dữ liệu</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Import Wizard */}
      <AssetImportWizard 
        onImportComplete={handleImportComplete}
        onClose={() => navigate('/assets')}
      />
    </div>
  );
};

export default AssetImport;