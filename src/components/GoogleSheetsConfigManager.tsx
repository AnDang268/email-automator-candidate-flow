/**
 * 📊 Google Sheets Configuration Manager
 * 
 * UI component for managing multiple Google Sheets connections
 * and synchronization settings for different asset types
 */

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Plus,
  Edit2,
  Trash2,
  Play,
  RefreshCw,
  ExternalLink,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Copy,
  History
} from 'lucide-react';
import { 
  GoogleSheetsConfig, 
  GoogleSheetsSyncType, 
  googleSheetsConfigService,
  SyncResult 
} from '@/services/googleSheetsConfigService';
import { logger } from '@/utils/logger';

interface ConfigDialogState {
  open: boolean;
  config?: GoogleSheetsConfig;
  mode: 'create' | 'edit' | 'view';
}

interface SyncStatus {
  [configId: string]: {
    syncing: boolean;
    result?: SyncResult;
  };
}

export function GoogleSheetsConfigManager() {
  const { toast } = useToast();
  const [configs, setConfigs] = useState<GoogleSheetsConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<ConfigDialogState>({ open: false, mode: 'create' });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({});
  const [testConnection, setTestConnection] = useState<{ testing: boolean; result?: any }>({ testing: false });

  // Form state
  const [formData, setFormData] = useState<Partial<GoogleSheetsConfig>>({
    name: '',
    description: '',
    sync_type: 'basic_assets',
    sheet_url: '',
    range_name: 'A1:Z1000',
    is_active: true,
    sync_frequency_minutes: 30,
    column_mappings: {},
    sync_options: {}
  });

  const loadConfigs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await googleSheetsConfigService.getAllConfigs();
      setConfigs(data);
      logger.info('Loaded Google Sheets configurations', { count: data.length }, 'GoogleSheetsConfigManager');
    } catch (error) {
      logger.error('Failed to load configurations', { error }, 'GoogleSheetsConfigManager');
      toast({
        title: 'Lỗi tải cấu hình',
        description: 'Không thể tải danh sách cấu hình Google Sheets',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const handleSave = async () => {
    try {
      if (!formData.name || !formData.sheet_url || !formData.sync_type) {
        toast({
          title: 'Thiếu thông tin',
          description: 'Vui lòng điền đầy đủ thông tin bắt buộc',
          variant: 'destructive'
        });
        return;
      }

      const savedConfig = await googleSheetsConfigService.saveConfig(formData);
      
      if (dialog.mode === 'create') {
        setConfigs(prev => [...prev, savedConfig]);
        toast({
          title: 'Tạo cấu hình thành công',
          description: `Đã tạo cấu hình "${savedConfig.name}"`,
        });
      } else {
        setConfigs(prev => prev.map(c => c.id === savedConfig.id ? savedConfig : c));
        toast({
          title: 'Cập nhật thành công',
          description: `Đã cập nhật cấu hình "${savedConfig.name}"`,
        });
      }

      closeDialog();
      logger.info('Saved Google Sheets configuration', { name: savedConfig.name, mode: dialog.mode }, 'GoogleSheetsConfigManager');
    } catch (error) {
      logger.error('Failed to save configuration', { error }, 'GoogleSheetsConfigManager');
      toast({
        title: 'Lỗi lưu cấu hình',
        description: 'Không thể lưu cấu hình. Vui lòng thử lại.',
        variant: 'destructive'
      });
    }
  };

  const handleDelete = async (config: GoogleSheetsConfig) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa cấu hình "${config.name}"?`)) return;

    try {
      await googleSheetsConfigService.deleteConfig(config.id);
      setConfigs(prev => prev.filter(c => c.id !== config.id));
      toast({
        title: 'Xóa thành công',
        description: `Đã xóa cấu hình "${config.name}"`,
      });
      logger.info('Deleted Google Sheets configuration', { name: config.name }, 'GoogleSheetsConfigManager');
    } catch (error) {
      logger.error('Failed to delete configuration', { error }, 'GoogleSheetsConfigManager');
      toast({
        title: 'Lỗi xóa cấu hình',
        description: 'Không thể xóa cấu hình. Vui lòng thử lại.',
        variant: 'destructive'
      });
    }
  };

  const handleSync = async (config: GoogleSheetsConfig) => {
    try {
      setSyncStatus(prev => ({ ...prev, [config.id]: { syncing: true } }));
      
      const result = await googleSheetsConfigService.triggerSync(config.id);
      
      setSyncStatus(prev => ({ 
        ...prev, 
        [config.id]: { syncing: false, result } 
      }));

      if (result.success) {
        toast({
          title: 'Đồng bộ thành công',
          description: `Đã xử lý ${result.recordsProcessed} bản ghi từ "${config.name}"`,
        });
        loadConfigs(); // Refresh to show updated sync status
      } else {
        toast({
          title: 'Đồng bộ thất bại',
          description: `Lỗi: ${result.errors.join(', ')}`,
          variant: 'destructive'
        });
      }

      logger.info('Manual sync completed', { 
        configName: config.name, 
        success: result.success,
        recordsProcessed: result.recordsProcessed 
      }, 'GoogleSheetsConfigManager');
    } catch (error) {
      setSyncStatus(prev => ({ ...prev, [config.id]: { syncing: false } }));
      logger.error('Manual sync failed', { error, configName: config.name }, 'GoogleSheetsConfigManager');
      toast({
        title: 'Lỗi đồng bộ',
        description: 'Không thể đồng bộ dữ liệu. Vui lòng thử lại.',
        variant: 'destructive'
      });
    }
  };

  const handleTestConnection = async () => {
    try {
      setTestConnection({ testing: true });
      
      const result = await googleSheetsConfigService.testConnection(formData);
      
      setTestConnection({ testing: false, result });
      
      if (result.success) {
        toast({
          title: 'Kết nối thành công',
          description: 'Có thể truy cập Google Sheet',
        });
      } else {
        toast({
          title: 'Lỗi kết nối',
          description: result.message,
          variant: 'destructive'
        });
      }
    } catch (error) {
      setTestConnection({ testing: false });
      toast({
        title: 'Lỗi kiểm tra kết nối',
        description: 'Không thể kiểm tra kết nối',
        variant: 'destructive'
      });
    }
  };

  const openDialog = (mode: 'create' | 'edit' | 'view', config?: GoogleSheetsConfig) => {
    setDialog({ open: true, mode, config });
    if (config) {
      setFormData(config);
    } else {
      setFormData({
        name: '',
        description: '',
        sync_type: 'basic_assets',
        sheet_url: '',
        range_name: 'A1:Z1000',
        is_active: true,
        sync_frequency_minutes: 30,
        column_mappings: {},
        sync_options: {}
      });
    }
    setTestConnection({ testing: false });
  };

  const closeDialog = () => {
    setDialog({ open: false, mode: 'create' });
    setFormData({});
    setTestConnection({ testing: false });
  };

  const getStatusBadge = (config: GoogleSheetsConfig) => {
    if (!config.last_sync_status || config.last_sync_status === 'never') {
      return <Badge variant="secondary">Chưa sync</Badge>;
    }
    
    switch (config.last_sync_status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Thành công</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Thất bại</Badge>;
      case 'partial':
        return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" />Một phần</Badge>;
      default:
        return <Badge variant="outline">Không rõ</Badge>;
    }
  };

  const getSyncTypeLabel = (syncType: GoogleSheetsSyncType) => {
    const options = googleSheetsConfigService.getSyncTypeOptions();
    return options.find(opt => opt.value === syncType)?.label || syncType;
  };

  const formatLastSync = (lastSync?: string) => {
    if (!lastSync) return 'Chưa bao giờ';
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(lastSync));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quản lý Google Sheets</h2>
          <p className="text-gray-600">Cấu hình đồng bộ dữ liệu từ nhiều Google Sheets</p>
        </div>
        <Button onClick={() => openDialog('create')}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm cấu hình
        </Button>
      </div>

      {/* Configurations Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách cấu hình</CardTitle>
          <CardDescription>
            Quản lý các kết nối Google Sheets cho từng loại tài sản
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên cấu hình</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Lần sync cuối</TableHead>
                  <TableHead>Tần suất</TableHead>
                  <TableHead>Hoạt động</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Đang tải...
                    </TableCell>
                  </TableRow>
                ) : configs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      Chưa có cấu hình nào. Nhấn "Thêm cấu hình" để tạo mới.
                    </TableCell>
                  </TableRow>
                ) : (
                  configs.map((config) => (
                    <TableRow key={config.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{config.name}</div>
                          {config.description && (
                            <div className="text-sm text-gray-500 truncate max-w-xs">
                              {config.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{getSyncTypeLabel(config.sync_type)}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(config)}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatLastSync(config.last_sync_at)}
                        </div>
                        {config.records_synced > 0 && (
                          <div className="text-xs text-gray-500">
                            {config.records_synced} bản ghi
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center text-sm">
                          <Clock className="w-3 h-3 mr-1" />
                          {config.sync_frequency_minutes}m
                        </div>
                      </TableCell>
                      <TableCell>
                        <Switch 
                          checked={config.is_active} 
                          disabled 
                          className="pointer-events-none"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSync(config)}
                            disabled={syncStatus[config.id]?.syncing}
                          >
                            {syncStatus[config.id]?.syncing ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Play className="w-3 h-3" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDialog('view', config)}
                          >
                            <Eye className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDialog('edit', config)}
                          >
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(config)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Dialog */}
      <Dialog open={dialog.open} onOpenChange={closeDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog.mode === 'create' && 'Thêm cấu hình Google Sheets'}
              {dialog.mode === 'edit' && 'Chỉnh sửa cấu hình'}
              {dialog.mode === 'view' && 'Chi tiết cấu hình'}
            </DialogTitle>
            <DialogDescription>
              {dialog.mode === 'view' 
                ? 'Xem thông tin chi tiết của cấu hình Google Sheets'
                : 'Cấu hình kết nối và đồng bộ dữ liệu từ Google Sheets'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Tên cấu hình *</Label>
                <Input
                  id="name"
                  value={formData.name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ví dụ: Tài sản văn phòng chính"
                  disabled={dialog.mode === 'view'}
                />
              </div>
              
              <div>
                <Label htmlFor="description">Mô tả</Label>
                <Textarea
                  id="description"
                  value={formData.description || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Mô tả ngắn gọn về dữ liệu sẽ được đồng bộ"
                  disabled={dialog.mode === 'view'}
                />
              </div>
              
              <div>
                <Label htmlFor="sync_type">Loại đồng bộ *</Label>
                <Select
                  value={formData.sync_type}
                  onValueChange={(value: GoogleSheetsSyncType) => setFormData(prev => ({ ...prev, sync_type: value }))}
                  disabled={dialog.mode === 'view'}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {googleSheetsConfigService.getSyncTypeOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div>
                          <div className="font-medium">{option.label}</div>
                          <div className="text-xs text-gray-500">{option.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Google Sheets Configuration */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium">Cấu hình Google Sheets</h4>
              
              <div>
                <Label htmlFor="sheet_url">URL Google Sheets *</Label>
                <div className="flex space-x-2">
                  <Input
                    id="sheet_url"
                    value={formData.sheet_url || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, sheet_url: e.target.value }))}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    disabled={dialog.mode === 'view'}
                  />
                  {dialog.mode !== 'view' && (
                    <Button
                      variant="outline"
                      onClick={handleTestConnection}
                      disabled={testConnection.testing || !formData.sheet_url}
                    >
                      {testConnection.testing ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        'Kiểm tra'
                      )}
                    </Button>
                  )}
                </div>
                {testConnection.result && (
                  <div className={`mt-2 p-2 rounded text-sm ${testConnection.result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {testConnection.result.message}
                  </div>
                )}
              </div>
              
              <div>
                <Label htmlFor="range_name">Vùng dữ liệu</Label>
                <Input
                  id="range_name"
                  value={formData.range_name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, range_name: e.target.value }))}
                  placeholder="A1:Z1000"
                  disabled={dialog.mode === 'view'}
                />
              </div>
            </div>

            {/* Sync Settings */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium">Cài đặt đồng bộ</h4>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active || false}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                  disabled={dialog.mode === 'view'}
                />
                <Label htmlFor="is_active">Kích hoạt đồng bộ tự động</Label>
              </div>
              
              <div>
                <Label htmlFor="sync_frequency">Tần suất đồng bộ (phút)</Label>
                <Input
                  id="sync_frequency"
                  type="number"
                  value={formData.sync_frequency_minutes || 30}
                  onChange={(e) => setFormData(prev => ({ ...prev, sync_frequency_minutes: parseInt(e.target.value) }))}
                  min="5"
                  max="1440"
                  disabled={dialog.mode === 'view'}
                />
              </div>
            </div>
          </div>

          {dialog.mode !== 'view' && (
            <DialogFooter>
              <Button variant="outline" onClick={closeDialog}>
                Hủy
              </Button>
              <Button onClick={handleSave}>
                {dialog.mode === 'create' ? 'Tạo cấu hình' : 'Lưu thay đổi'}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}