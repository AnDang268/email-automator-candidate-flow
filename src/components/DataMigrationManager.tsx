/**
 * 🔄 Data Migration Manager
 * 
 * Component để quản lý migration từ localStorage sang database
 * và sync từ Google Sheets
 */

import React, { useState } from 'react';

interface MigrationResult {
  success: boolean;
  message: string;
  migrated?: number;
  errors?: string[];
}

interface SyncResult {
  success: boolean;
  message: string;
  synced?: number;
  errors?: string[];
}
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  Database, 
  Upload, 
  Download,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Info,
  Trash2,
  FileSpreadsheet
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import LocalStorageMigrationService from '@/services/localStorageMigrationService';
import GoogleSheetsSyncService from '@/services/googleSheetsSyncService';

export function DataMigrationManager() {
  const { toast } = useToast();
  const [migrating, setMigrating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [migrationResults, setMigrationResults] = useState<MigrationResult | null>(null);
  const [syncResults, setSyncResults] = useState<SyncResult | null>(null);

  // Check what localStorage data exists
  const localStorageKeys = LocalStorageMigrationService.getAppDataKeys();
  
  const handleMigrateLocalStorage = async () => {
    setMigrating(true);
    try {
      toast({
        title: "Bắt đầu migration",
        description: "Đang chuyển dữ liệu từ localStorage sang database...",
      });

      const results = await LocalStorageMigrationService.migrateAll();
      setMigrationResults(results);

      if (results.success) {
        toast({
          title: "Migration thành công!",
          description: `Đã chuyển ${results.summary.total_migrated} records, bỏ qua ${results.summary.total_skipped} records trùng lặp`,
        });

        // Auto-cleanup after successful migration
        await LocalStorageMigrationService.cleanupLocalStorage(results.results);
        
      } else {
        toast({
          title: "Migration một phần thành công",
          description: `${results.summary.total_migrated} thành công, có một số lỗi xảy ra`,
          variant: "destructive",
        });
      }

    } catch (error) {
      toast({
        title: "Lỗi migration",
        description: `Không thể migration dữ liệu: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setMigrating(false);
    }
  };

  const handleSyncGoogleSheets = async () => {
    setSyncing(true);
    try {
      toast({
        title: "Bắt đầu sync",
        description: "Đang đồng bộ dữ liệu từ Google Sheets...",
      });

      const results = await GoogleSheetsSyncService.syncAssets();
      setSyncResults(results);

      if (results.success) {
        toast({
          title: "Sync thành công!",
          description: `Đã sync ${results.records_inserted} records mới, cập nhật ${results.records_updated} records`,
        });
      } else {
        toast({
          title: "Sync một phần thành công",
          description: `Có một số lỗi xảy ra: ${results.error_message}`,
          variant: "destructive",
        });
      }

    } catch (error) {
      toast({
        title: "Lỗi sync",
        description: `Không thể sync từ Google Sheets: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleClearResults = () => {
    setMigrationResults(null);
    setSyncResults(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-600" />
            Data Migration & Sync Manager
          </CardTitle>
          <p className="text-muted-foreground">
            Quản lý migration từ localStorage sang database và đồng bộ với Google Sheets
          </p>
        </CardHeader>
      </Card>

      {/* LocalStorage Migration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-orange-600" />
            localStorage → Database Migration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {localStorageKeys.length > 0 ? (
            <>
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Tìm thấy {localStorageKeys.length} loại dữ liệu trong localStorage: {localStorageKeys.join(', ')}
                </AlertDescription>
              </Alert>
              
              <div className="flex gap-2">
                <Button 
                  onClick={handleMigrateLocalStorage}
                  disabled={migrating}
                  className="flex items-center gap-2"
                >
                  {migrating ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {migrating ? 'Đang migrate...' : 'Migrate localStorage'}
                </Button>
              </div>
            </>
          ) : (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Không tìm thấy dữ liệu nào trong localStorage cần migration
              </AlertDescription>
            </Alert>
          )}

          {/* Migration Results */}
          {migrationResults && (
            <div className="mt-4 space-y-3">
              <Separator />
              <h4 className="font-semibold flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Kết quả Migration
              </h4>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {migrationResults.summary.total_migrated}
                  </div>
                  <div className="text-sm text-muted-foreground">Migrated</div>
                </div>
                <div className="text-center p-3 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {migrationResults.summary.total_skipped}
                  </div>
                  <div className="text-sm text-muted-foreground">Skipped</div>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {Object.keys(migrationResults.results).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Types</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <Badge variant={migrationResults.success ? "default" : "destructive"}>
                    {migrationResults.success ? "Success" : "Partial"}
                  </Badge>
                </div>
              </div>

              {migrationResults.summary.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Lỗi:</strong> {migrationResults.summary.errors.join('; ')}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Google Sheets Sync */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-green-600" />
            Google Sheets Sync
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Đồng bộ dữ liệu từ Google Sheets đã được cấu hình trong hệ thống vào database
            </AlertDescription>
          </Alert>

          <div className="flex gap-2">
            <Button 
              onClick={handleSyncGoogleSheets}
              disabled={syncing}
              className="flex items-center gap-2"
              variant="outline"
            >
              {syncing ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {syncing ? 'Đang sync...' : 'Sync từ Google Sheets'}
            </Button>
          </div>

          {/* Sync Results */}
          {syncResults && (
            <div className="mt-4 space-y-3">
              <Separator />
              <h4 className="font-semibold flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Kết quả Sync
              </h4>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {syncResults.records_inserted}
                  </div>
                  <div className="text-sm text-muted-foreground">Inserted</div>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {syncResults.records_updated}
                  </div>
                  <div className="text-sm text-muted-foreground">Updated</div>
                </div>
                <div className="text-center p-3 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {syncResults.records_skipped}
                  </div>
                  <div className="text-sm text-muted-foreground">Skipped</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <Badge variant={syncResults.success ? "default" : "destructive"}>
                    {syncResults.success ? "Success" : "Partial"}
                  </Badge>
                </div>
              </div>

              {syncResults.error_message && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Lỗi:</strong> {syncResults.error_message}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      {(migrationResults || syncResults) && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">
                Thao tác hoàn tất. Bạn có thể xóa kết quả để làm mới giao diện.
              </p>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleClearResults}
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Xóa kết quả
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default DataMigrationManager;