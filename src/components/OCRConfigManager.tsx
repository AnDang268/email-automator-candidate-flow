/**
 * 🔧 OCR Configuration Management UI
 * 
 * Full CRUD interface for OCR providers
 * - List all providers with stats
 * - Add/Edit/Delete providers
 * - Enable/Disable toggle
 * - Test connection
 * - View usage statistics
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ocrAppConfigService } from '@/services/ocrAppConfigService';
import type { OCRProvider } from '@/services/ocrAppConfigService';
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Star,
  TrendingUp,
  Clock,
  Activity
} from 'lucide-react';

export function OCRConfigManager() {
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<OCRProvider | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const { toast } = useToast();

  // Load providers
  const loadProviders = async () => {
    setLoading(true);
    const data = await ocrAppConfigService.getProviders();
    setProviders(data);
    setLoading(false);
  };

  useEffect(() => {
    loadProviders();
  }, []);

  // Toggle enabled
  const handleToggleEnabled = async (id: string, enabled: boolean) => {
    const result = await ocrAppConfigService.toggleProvider(id, enabled);
    if (result.success) {
      toast({
        title: 'Thành công',
        description: `Đã ${enabled ? 'bật' : 'tắt'} provider`
      });
      loadProviders();
    } else {
      toast({
        title: 'Lỗi',
        description: result.error,
        variant: 'destructive'
      });
    }
  };

  // Set as default
  const handleSetDefault = async (id: string) => {
    const result = await ocrAppConfigService.setDefaultProvider(id);
    if (result.success) {
      toast({
        title: 'Thành công',
        description: 'Đã đặt làm provider mặc định'
      });
      loadProviders();
    } else {
      toast({
        title: 'Lỗi',
        description: result.error,
        variant: 'destructive'
      });
    }
  };

  // Test connection (simplified - just check if config is valid)
  const handleTest = async (id: string) => {
    setTestingId(id);
    const provider = providers.find(p => p.id === id);
    setTestingId(null);
    
    if (provider) {
      const hasApiKey = provider.config.apiKey && provider.config.apiKey.trim() !== '';
      
      if (provider.provider_name === 'tesseract' || hasApiKey) {
        toast({
          title: 'Cấu hình hợp lệ',
          description: `${provider.display_name} đã sẵn sàng sử dụng`
        });
      } else {
        toast({
          title: 'Thiếu API key',
          description: 'Vui lòng cập nhật API key để sử dụng',
          variant: 'destructive'
        });
      }
    }
  };

  // Delete provider (remove from list)
  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa provider này?')) return;
    
    const updatedProviders = providers.filter(p => p.id !== id);
    const result = await ocrAppConfigService.saveProviders(updatedProviders);
    
    if (result.success) {
      toast({
        title: 'Thành công',
        description: 'Đã xóa provider'
      });
      loadProviders();
```
    } else {
      toast({
        title: 'Lỗi',
        description: result.error,
        variant: 'destructive'
      });
    }
  };

  // Get color for usage percentage
  const getUsageColor = (percentage: number) => {
    if (percentage < 50) return 'text-green-600';
    if (percentage < 80) return 'text-yellow-600';
    if (percentage < 95) return 'text-orange-600';
    return 'text-red-600';
  };

  // Get color for success rate
  const getSuccessRateColor = (rate: number) => {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Quản lý OCR Providers
          </h2>
          <p className="text-muted-foreground mt-1">
            Cấu hình và quản lý các nhà cung cấp OCR
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadConfigs} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Làm mới
          </Button>
          <Button onClick={() => { setEditingConfig(null); setDialogOpen(true); }} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Thêm Provider
          </Button>
        </div>
      </div>

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Hệ thống sẽ tự động thử các provider theo thứ tự ưu tiên (Priority thấp = ưu tiên cao).
          Provider mặc định sẽ được thử đầu tiên.
        </AlertDescription>
      </Alert>

      {/* Configs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách Providers</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Đang tải...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Thống kê</TableHead>
                  <TableHead>Sử dụng tháng này</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {configs.map((config) => {
                  const monthlyLimit = (config.config as any).monthlyLimit;
                  const usagePercentage = monthlyLimit 
                    ? (config.current_month_usage / monthlyLimit) * 100 
                    : 0;

                  return (
                    <TableRow key={config.id}>
                      {/* Provider Name */}
                      <TableCell>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{config.display_name}</span>
                            {config.is_default && (
                              <Badge variant="default" className="text-xs">
                                <Star className="h-3 w-3 mr-1" />
                                Default
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {config.provider_name}
                          </span>
                          {config.description && (
                            <span className="text-xs text-muted-foreground mt-1">
                              {config.description}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={config.enabled}
                            onCheckedChange={(checked) => handleToggleEnabled(config.id, checked)}
                          />
                          <Badge variant={config.enabled ? 'default' : 'secondary'}>
                            {config.enabled ? (
                              <>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3 mr-1" />
                                Disabled
                              </>
                            )}
                          </Badge>
                        </div>
                      </TableCell>

                      {/* Priority */}
                      <TableCell>
                        <Badge variant="outline">
                          Priority {config.priority}
                        </Badge>
                      </TableCell>

                      {/* Statistics */}
                      <TableCell>
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            <span className={getSuccessRateColor(config.success_rate)}>
                              {config.success_rate.toFixed(1)}% thành công
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{config.avg_processing_time}ms trung bình</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Activity className="h-3 w-3" />
                            <span>{config.total_requests} requests</span>
                          </div>
                        </div>
                      </TableCell>

                      {/* Usage */}
                      <TableCell>
                        {monthlyLimit ? (
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span>{config.current_month_usage} / {monthlyLimit}</span>
                              <span className={getUsageColor(usagePercentage)}>
                                {usagePercentage.toFixed(1)}%
                              </span>
                            </div>
                            <Progress value={usagePercentage} className="h-2" />
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Unlimited</span>
                        )}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          {!config.is_default && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSetDefault(config.id)}
                              title="Đặt làm default"
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTest(config.id)}
                            disabled={testingId === config.id}
                            title="Test kết nối"
                          >
                            <Activity className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setEditingConfig(config); setDialogOpen(true); }}
                            title="Sửa"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(config.id)}
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <OCRConfigDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        config={editingConfig}
        onSaved={() => {
          setDialogOpen(false);
          loadConfigs();
        }}
      />
    </div>
  );
}

// Separate dialog component for add/edit
interface OCRConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: OCRConfig | null;
  onSaved: () => void;
}

function OCRConfigDialog({ open, onOpenChange, config, onSaved }: OCRConfigDialogProps) {
  const [formData, setFormData] = useState<Partial<OCRConfigFormData>>({
    provider_name: '',
    display_name: '',
    description: '',
    config: {},
    enabled: true,
    is_default: false,
    priority: 100
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (config) {
      setFormData({
        provider_name: config.provider_name,
        display_name: config.display_name,
        description: config.description,
        config: config.config,
        enabled: config.enabled,
        is_default: config.is_default,
        priority: config.priority
      });
    } else {
      setFormData({
        provider_name: '',
        display_name: '',
        description: '',
        config: {},
        enabled: true,
        is_default: false,
        priority: 100
      });
    }
  }, [config, open]);

  const handleSave = async () => {
    setSaving(true);
    
    const result = config
      ? await ocrConfigService.updateConfig(config.id, formData)
      : await ocrConfigService.createConfig(formData as OCRConfigFormData);

    setSaving(false);

    if (result.success) {
      toast({
        title: 'Thành công',
        description: config ? 'Đã cập nhật cấu hình' : 'Đã tạo cấu hình mới'
      });
      onSaved();
    } else {
      toast({
        title: 'Lỗi',
        description: result.error,
        variant: 'destructive'
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {config ? 'Sửa cấu hình OCR' : 'Thêm OCR Provider mới'}
          </DialogTitle>
          <DialogDescription>
            Cấu hình thông tin cho nhà cung cấp OCR
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Provider Name</Label>
              <Input
                value={formData.provider_name}
                onChange={(e) => setFormData({ ...formData, provider_name: e.target.value })}
                placeholder="ocr_space"
                disabled={!!config}
              />
            </div>
            <div>
              <Label>Display Name</Label>
              <Input
                value={formData.display_name}
                onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                placeholder="OCR.space API"
              />
            </div>
          </div>

          <div>
            <Label>Mô tả</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Cloud OCR API, FREE 25k/month..."
              rows={2}
            />
          </div>

          <div>
            <Label>Cấu hình (JSON)</Label>
            <Textarea
              value={JSON.stringify(formData.config, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  setFormData({ ...formData, config: parsed });
                } catch (err) {
                  // Invalid JSON, ignore
                }
              }}
              placeholder='{"apiKey": "xxx", "endpoint": "https://..."}'
              rows={8}
              className="font-mono text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Priority</Label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Thấp = ưu tiên cao
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
              />
              <Label>Enabled</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.is_default}
                onCheckedChange={(checked) => setFormData({ ...formData, is_default: checked })}
              />
              <Label>Default</Label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
