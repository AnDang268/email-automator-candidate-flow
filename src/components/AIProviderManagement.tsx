/**
 * AI Provider Management Component
 * Full CRUD interface for managing AI providers in app_config
 */

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Plus,
  Edit,
  Trash2,
  Check,
  AlertTriangle,
  Brain,
  Settings,
} from 'lucide-react';
import { AIConfigService, AIProvider } from '@/services/aiConfigService';
import { toast } from 'sonner';

interface AIProviderManagementProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function AIProviderManagement({
  open,
  onOpenChange,
  trigger,
}: AIProviderManagementProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [providerToDelete, setProviderToDelete] = useState<AIProvider | null>(null);

  // Form state
  const [formData, setFormData] = useState<Partial<AIProvider>>({
    id: '',
    name: '',
    provider: 'google',
    model: '',
    apiKey: '',
    enabled: true,
  });

  const loadProviders = async () => {
    console.log('🔄 AIProviderManagement: Starting loadProviders...');
    setIsLoading(true);
    try {
      console.log('📋 AIProviderManagement: Fetching providers list...');
      const providersList = await AIConfigService.getProvidersList();
      console.log('✅ AIProviderManagement: Got providers:', providersList.length);

      console.log('🎯 AIProviderManagement: Fetching active provider...');
      const activeProvider = await AIConfigService.getActiveProvider();
      console.log('✅ AIProviderManagement: Active provider:', activeProvider?.id);

      setProviders(providersList);
      setActiveProviderId(activeProvider?.id || null);
      console.log('✅ AIProviderManagement: State updated successfully');
    } catch (error) {
      console.error('❌ AIProviderManagement: Failed to load providers:', error);
      toast.error('Không thể tải danh sách AI providers: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsLoading(false);
      console.log('✅ AIProviderManagement: Loading complete');
    }
  };

  useEffect(() => {
    if (open) {
      loadProviders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleAddProvider = () => {
    setEditingProvider(null);
    setFormData({
      id: '',
      name: '',
      provider: 'google',
      model: '',
      apiKey: '',
      enabled: true,
    });
    setIsDialogOpen(true);
  };

  const handleEditProvider = (provider: AIProvider) => {
    setEditingProvider(provider);
    setFormData(provider);
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (provider: AIProvider) => {
    setProviderToDelete(provider);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!providerToDelete) return;

    try {
      await AIConfigService.deleteProvider(providerToDelete.id);
      toast.success(`Đã xóa provider: ${providerToDelete.name}`);
      await loadProviders();
      setIsDeleteDialogOpen(false);
      setProviderToDelete(null);
    } catch (error) {
      console.error('Failed to delete provider:', error);
      toast.error(`Lỗi khi xóa provider: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSaveProvider = async () => {
    try {
      // Validation
      if (!formData.id || !formData.name || !formData.provider || !formData.model) {
        toast.error('Vui lòng điền đầy đủ thông tin bắt buộc');
        return;
      }

      if (editingProvider) {
        // Update existing provider
        await AIConfigService.updateProvider(editingProvider.id, formData);
        toast.success(`Đã cập nhật provider: ${formData.name}`);
      } else {
        // Add new provider
        await AIConfigService.addProvider(formData as AIProvider);
        toast.success(`Đã thêm provider: ${formData.name}`);
      }

      await loadProviders();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Failed to save provider:', error);
      toast.error(`Lỗi khi lưu provider: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSetActive = async (providerId: string) => {
    try {
      await AIConfigService.setActiveProvider(providerId);
      toast.success('Đã đặt provider làm mặc định');
      await loadProviders();
    } catch (error) {
      console.error('Failed to set active provider:', error);
      toast.error('Lỗi khi đặt provider mặc định');
    }
  };

  const handleInitializeProviders = async () => {
    try {
      toast.info('Đang khởi tạo danh sách AI providers...');
      await AIConfigService.initializeProvidersList();
      toast.success('Đã khởi tạo 9 AI providers thành công!');
      await loadProviders();
    } catch (error) {
      console.error('Failed to initialize providers:', error);
      toast.error(`Lỗi khi khởi tạo providers: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Quản lý AI Providers
          </DialogTitle>
          <DialogDescription>
            Cấu hình các AI providers cho hệ thống (Google Gemini, OpenAI, Anthropic)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-muted-foreground">
                Tổng số providers: {providers.length}
              </p>
              {activeProviderId && (
                <p className="text-sm text-muted-foreground">
                  Provider đang dùng: {providers.find(p => p.id === activeProviderId)?.name}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {providers.length === 0 && (
                <Button onClick={handleInitializeProviders} size="sm" variant="secondary">
                  <Settings className="h-4 w-4 mr-2" />
                  Khởi tạo Providers
                </Button>
              )}
              <Button onClick={handleAddProvider} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Thêm Provider
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">[AIProviderManagement] Đang tải...</p>
            </div>
          ) : providers.length === 0 ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>Chưa có AI provider nào. Khởi tạo danh sách providers mặc định (9 providers) hoặc thêm thủ công.</span>
                <Button onClick={handleInitializeProviders} variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Khởi tạo Providers
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Mặc định</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {providers.map((provider) => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{provider.provider}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{provider.model}</TableCell>
                    <TableCell>
                      {provider.enabled ? (
                        <Badge variant="default" className="bg-green-600">Bật</Badge>
                      ) : (
                        <Badge variant="secondary">Tắt</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {activeProviderId === provider.id ? (
                        <Badge variant="default">
                          <Check className="h-3 w-3 mr-1" />
                          Đang dùng
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSetActive(provider.id)}
                        >
                          Đặt làm mặc định
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditProvider(provider)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteClick(provider)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </div>
      </DialogContent>

      {/* Add/Edit Provider Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingProvider ? 'Chỉnh sửa Provider' : 'Thêm Provider Mới'}
            </DialogTitle>
            <DialogDescription>
              {editingProvider
                ? 'Cập nhật thông tin AI provider'
                : 'Thêm AI provider mới vào hệ thống'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="provider-id">ID Provider *</Label>
              <Input
                id="provider-id"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                placeholder="google-gemini-flash"
                disabled={!!editingProvider}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Định danh duy nhất (không được trùng)
              </p>
            </div>

            <div>
              <Label htmlFor="provider-name">Tên Provider *</Label>
              <Input
                id="provider-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Google Gemini 1.5 Flash"
              />
            </div>

            <div>
              <Label htmlFor="provider-type">Loại Provider *</Label>
              <Select
                value={formData.provider}
                onValueChange={(value: 'google' | 'openai' | 'anthropic') =>
                  setFormData({ ...formData, provider: value })
                }
              >
                <SelectTrigger id="provider-type">
                  <SelectValue placeholder="Chọn provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="google">Google (Gemini)</SelectItem>
                  <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                  <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="provider-model">Model *</Label>
              <Input
                id="provider-model"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="gemini-1.5-flash"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Ví dụ: gemini-1.5-flash, gpt-4, claude-3-sonnet
              </p>
            </div>

            <div>
              <Label htmlFor="provider-apikey">API Key</Label>
              <Input
                id="provider-apikey"
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="Nhập API key (để trống nếu dùng env variable)"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="provider-enabled"
                checked={formData.enabled}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, enabled: checked })
                }
              />
              <Label htmlFor="provider-enabled">Bật provider</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveProvider}>
              {editingProvider ? 'Cập nhật' : 'Thêm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa provider "{providerToDelete?.name}"?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
