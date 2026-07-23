/**
 * 🤖 Enhanced AI Provider Manager
 *
 * Component for managing multiple AI providers with toggle functionality
 */

import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Plus,
  Settings,
  Play,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  AlertCircle,
  Brain,
  Zap,
  Shield,
  Activity,
} from "lucide-react";
import {
  enhancedAIProviderService,
  AIProviderConfig,
  AIProviderType,
  AISystemStatus,
} from "@/services/enhancedAIProviderService";
import { logger } from "@/utils/logger";

export function EnhancedAIProviderManager() {
  const { toast } = useToast();
  const [providers, setProviders] = useState<AIProviderConfig[]>([]);
  const [systemStatus, setSystemStatus] = useState<AISystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] =
    useState<AIProviderConfig | null>(null);
  const [testingProviders, setTestingProviders] = useState<Set<string>>(
    new Set(),
  );

  // Form state
  const [formData, setFormData] = useState<Partial<AIProviderConfig>>({
    provider_type: "gemini",
    name: "",
    description: "",
    is_enabled: false,
    is_primary: false,
    api_key: "",
    api_endpoint: "",
    model_name: "",
    max_tokens: 2048,
    temperature: 0.7,
    settings: {},
    features_supported: [],
  });

  const loadProviders = useCallback(async () => {
    try {
      setLoading(true);
      const [providerList, status] = await Promise.all([
        enhancedAIProviderService.getAllProviders(),
        enhancedAIProviderService.getSystemStatus(),
      ]);
      setProviders(providerList);
      setSystemStatus(status);
      logger.info(
        "Loaded AI providers",
        { count: providerList.length },
        "EnhancedAIProviderManager",
      );
    } catch (error) {
      logger.error(
        "Failed to load providers",
        { error },
        "EnhancedAIProviderManager",
      );
      toast({
        title: "Lỗi tải cấu hình AI",
        description: "Không thể tải danh sách nhà cung cấp AI",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const handleSaveProvider = async () => {
    try {
      if (!formData.name || !formData.provider_type) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng điền đầy đủ thông tin bắt buộc",
          variant: "destructive",
        });
        return;
      }

      const savedProvider =
        await enhancedAIProviderService.saveProvider(formData);

      if (editingProvider) {
        setProviders((prev) =>
          prev.map((p) => (p.id === savedProvider.id ? savedProvider : p)),
        );
        toast({
          title: "Cập nhật thành công",
          description: `Đã cập nhật cấu hình ${savedProvider.name}`,
        });
      } else {
        setProviders((prev) => [...prev, savedProvider]);
        toast({
          title: "Thêm thành công",
          description: `Đã thêm nhà cung cấp AI ${savedProvider.name}`,
        });
      }

      closeDialog();
      await loadProviders(); // Refresh status
    } catch (error) {
      toast({
        title: "Lỗi lưu cấu hình",
        description: "Không thể lưu cấu hình AI",
        variant: "destructive",
      });
    }
  };

  const handleToggleProvider = async (providerId: string, enabled: boolean) => {
    try {
      await enhancedAIProviderService.toggleProvider(providerId, enabled);
      setProviders((prev) =>
        prev.map((p) =>
          p.id === providerId ? { ...p, is_enabled: enabled } : p,
        ),
      );

      toast({
        title: enabled ? "Đã bật nhà cung cấp AI" : "Đã tắt nhà cung cấp AI",
        description: `${providers.find((p) => p.id === providerId)?.name} đã được ${enabled ? "kích hoạt" : "tắt"}`,
      });

      await loadProviders(); // Refresh status
    } catch (error) {
      toast({
        title: "Lỗi thay đổi trạng thái",
        description: "Không thể thay đổi trạng thái nhà cung cấp AI",
        variant: "destructive",
      });
    }
  };

  const handleSetPrimary = async (providerId: string) => {
    try {
      await enhancedAIProviderService.setPrimaryProvider(providerId);
      setProviders((prev) =>
        prev.map((p) => ({ ...p, is_primary: p.id === providerId })),
      );

      const provider = providers.find((p) => p.id === providerId);
      toast({
        title: "Đặt làm chính",
        description: `${provider?.name} đã được đặt làm nhà cung cấp AI chính`,
      });

      await loadProviders(); // Refresh status
    } catch (error) {
      toast({
        title: "Lỗi đặt nhà cung cấp chính",
        description: "Không thể đặt nhà cung cấp AI chính",
        variant: "destructive",
      });
    }
  };

  const handleTestProvider = async (providerId: string) => {
    try {
      setTestingProviders((prev) => new Set([...prev, providerId]));

      const result = await enhancedAIProviderService.testProvider(providerId);
      const provider = providers.find((p) => p.id === providerId);

      if (result.success) {
        toast({
          title: "Kiểm tra thành công",
          description: `${provider?.name} đang hoạt động bình thường (${result.response_time}ms)`,
        });
      } else {
        toast({
          title: "Kiểm tra thất bại",
          description: `${provider?.name}: ${result.error}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi kiểm tra",
        description: "Không thể kiểm tra nhà cung cấp AI",
        variant: "destructive",
      });
    } finally {
      setTestingProviders((prev) => {
        const newSet = new Set(prev);
        newSet.delete(providerId);
        return newSet;
      });
    }
  };

  const openDialog = (provider?: AIProviderConfig) => {
    if (provider) {
      setEditingProvider(provider);
      setFormData(provider);
    } else {
      setEditingProvider(null);
      setFormData({
        provider_type: "gemini",
        name: "",
        description: "",
        is_enabled: false,
        is_primary: false,
        api_key: "",
        api_endpoint: "",
        model_name: "",
        max_tokens: 2048,
        temperature: 0.7,
        settings: {},
        features_supported: [],
      });
    }
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingProvider(null);
  };

  const getProviderStatusBadge = (provider: AIProviderConfig) => {
    if (provider.is_primary) {
      return (
        <Badge variant="default" className="bg-green-500">
          Chính
        </Badge>
      );
    }
    if (provider.is_enabled) {
      return <Badge variant="default">Hoạt động</Badge>;
    }
    return <Badge variant="secondary">Tắt</Badge>;
  };

  const getSystemHealthBadge = () => {
    if (!systemStatus) return null;

    switch (systemStatus.system_health) {
      case "healthy":
        return (
          <Badge variant="default" className="bg-green-500">
            Khỏe mạnh
          </Badge>
        );
      case "degraded":
        return (
          <Badge variant="secondary" className="bg-yellow-500">
            Suy giảm
          </Badge>
        );
      case "offline":
        return <Badge variant="destructive">Offline</Badge>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2">Đang tải cấu hình AI...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <h2 className="text-2xl font-bold">Quản lý AI Provider</h2>
            {getSystemHealthBadge()}
          </div>
          <p className="text-gray-600">
            Cấu hình và quản lý nhiều nhà cung cấp AI với khả năng bật/tắt
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={loadProviders}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Làm mới
          </Button>
          <Button onClick={() => openDialog()}>
            <Plus className="w-4 h-4 mr-2" />
            Thêm AI Provider
          </Button>
        </div>
      </div>

      {/* System Overview */}
      {systemStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Tổng quan hệ thống AI</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {systemStatus.total_providers}
                </div>
                <div className="text-sm text-gray-600">Tổng số providers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {systemStatus.enabled_providers}
                </div>
                <div className="text-sm text-gray-600">Đang hoạt động</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {systemStatus.available_features.length}
                </div>
                <div className="text-sm text-gray-600">Tính năng khả dụng</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-medium">
                  {systemStatus.primary_provider
                    ? systemStatus.primary_provider.name
                    : "Không có"}
                </div>
                <div className="text-sm text-gray-600">Provider chính</div>
              </div>
            </div>

            {systemStatus.available_features.length > 0 && (
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  Tính năng khả dụng:
                </Label>
                <div className="flex flex-wrap gap-2">
                  {systemStatus.available_features.map((feature) => (
                    <Badge key={feature} variant="outline" className="text-xs">
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Provider List */}
      <div className="grid gap-4">
        {providers.map((provider) => (
          <Card key={provider.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      provider.is_primary
                        ? "bg-green-500"
                        : provider.is_enabled
                          ? "bg-blue-500"
                          : "bg-gray-400"
                    }`}
                  />
                  <div>
                    <CardTitle className="text-lg">{provider.name}</CardTitle>
                    <CardDescription>{provider.description}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {getProviderStatusBadge(provider)}
                  <Badge variant="outline">{provider.provider_type}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label className="text-sm text-gray-600">Model:</Label>
                  <div className="font-medium">
                    {provider.model_name || "Mặc định"}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Max Tokens:</Label>
                  <div className="font-medium">{provider.max_tokens}</div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Temperature:</Label>
                  <div className="font-medium">{provider.temperature}</div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">API Key:</Label>
                  <div className="font-medium">
                    {provider.api_key ? "••••••••" : "Chưa cấu hình"}
                  </div>
                </div>
              </div>

              {provider.features_supported.length > 0 && (
                <div className="mb-4">
                  <Label className="text-sm text-gray-600 mb-2 block">
                    Tính năng hỗ trợ:
                  </Label>
                  <div className="flex flex-wrap gap-1">
                    {provider.features_supported.map((feature) => (
                      <Badge
                        key={feature}
                        variant="outline"
                        className="text-xs"
                      >
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={provider.is_enabled}
                      onCheckedChange={(enabled) =>
                        handleToggleProvider(provider.id, enabled)
                      }
                    />
                    <Label className="text-sm">Kích hoạt</Label>
                  </div>

                  {provider.is_enabled && !provider.is_primary && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetPrimary(provider.id)}
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Đặt làm chính
                    </Button>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestProvider(provider.id)}
                    disabled={
                      !provider.is_enabled || testingProviders.has(provider.id)
                    }
                  >
                    {testingProviders.has(provider.id) ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                    Kiểm tra
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openDialog(provider)}
                  >
                    <Settings className="w-3 h-3" />
                    Cấu hình
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {providers.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Brain className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Chưa có AI Provider</h3>
            <p className="text-gray-600 mb-4">
              Thêm nhà cung cấp AI đầu tiên để bắt đầu sử dụng các tính năng AI
            </p>
            <Button onClick={() => openDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              Thêm AI Provider
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Configuration Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProvider
                ? "Chỉnh sửa AI Provider"
                : "Thêm AI Provider mới"}
            </DialogTitle>
            <DialogDescription>
              Cấu hình nhà cung cấp AI và các thông số kết nối
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="provider_type">Loại AI Provider *</Label>
                <Select
                  value={formData.provider_type}
                  onValueChange={(value: AIProviderType) =>
                    setFormData((prev) => ({ ...prev, provider_type: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {enhancedAIProviderService
                      .getProviderTypeOptions()
                      .map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div>
                            <div className="font-medium">{option.label}</div>
                            <div className="text-xs text-gray-500">
                              {option.description}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="name">Tên hiển thị *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Ví dụ: My Gemini API"
                />
              </div>

              <div>
                <Label htmlFor="description">Mô tả</Label>
                <Textarea
                  id="description"
                  value={formData.description || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Mô tả ngắn gọn về cấu hình này"
                />
              </div>
            </div>

            <Separator />

            {/* API Configuration */}
            <div className="space-y-4">
              <h4 className="font-medium">Cấu hình API</h4>

              <div>
                <Label htmlFor="api_key">API Key *</Label>
                <Input
                  id="api_key"
                  type="password"
                  value={formData.api_key || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      api_key: e.target.value,
                    }))
                  }
                  placeholder="Nhập API key của bạn"
                />
              </div>

              <div>
                <Label htmlFor="api_endpoint">API Endpoint</Label>
                <Input
                  id="api_endpoint"
                  value={formData.api_endpoint || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      api_endpoint: e.target.value,
                    }))
                  }
                  placeholder="URL endpoint API"
                />
              </div>

              <div>
                <Label htmlFor="model_name">Model Name</Label>
                <Input
                  id="model_name"
                  value={formData.model_name || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      model_name: e.target.value,
                    }))
                  }
                  placeholder="Tên model sử dụng"
                />
              </div>
            </div>

            <Separator />

            {/* Generation Parameters */}
            <div className="space-y-4">
              <h4 className="font-medium">Thông số sinh text</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="max_tokens">Max Tokens</Label>
                  <Input
                    id="max_tokens"
                    type="number"
                    value={formData.max_tokens || 2048}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        max_tokens: parseInt(e.target.value),
                      }))
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="temperature">Temperature</Label>
                  <Input
                    id="temperature"
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    value={formData.temperature || 0.7}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        temperature: parseFloat(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Status Settings */}
            <div className="space-y-4">
              <h4 className="font-medium">Trạng thái</h4>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_enabled"
                  checked={formData.is_enabled || false}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_enabled: checked }))
                  }
                />
                <Label htmlFor="is_enabled">Kích hoạt provider này</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_primary"
                  checked={formData.is_primary || false}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_primary: checked }))
                  }
                />
                <Label htmlFor="is_primary">Đặt làm provider chính</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Hủy
            </Button>
            <Button onClick={handleSaveProvider}>
              {editingProvider ? "Lưu thay đổi" : "Thêm Provider"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
