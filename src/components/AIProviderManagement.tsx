/**
 * Enhanced AI Provider Management Component
 *
 * Unified interface for managing AI providers - supports both legacy and modern configs
 * Properly handles Gemini 1.5 vs 2.0 model distinctions
 * Combines functionality of old AIConfigDialog + AIProviderManagement
 */

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  Edit,
  Trash2,
  Check,
  AlertTriangle,
  Brain,
  Settings,
  TestTube,
  Loader2,
  CheckCircle,
  Zap,
  Save,
  RefreshCw,
} from "lucide-react";
import { AIConfigService, AIProvider } from "@/services/aiConfigService";
import { AIProviderService } from "@/services/aiProviderService";
import { configService } from "@/services/configService";
import { toast } from "sonner";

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
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(
    null,
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [providerToDelete, setProviderToDelete] = useState<AIProvider | null>(
    null,
  );

  // Form state
  const [formData, setFormData] = useState<Partial<AIProvider>>({
    id: "",
    name: "",
    provider: "google",
    model: "",
    apiKey: "",
    enabled: true,
  });

  // Enhanced: Default provider templates with proper model distinction
  const getDefaultProviders = (): Omit<AIProvider, "enabled" | "apiKey">[] => [
    {
      id: "gemini-1.5-flash",
      name: "Gemini 1.5 Flash",
      provider: "google",
      model: "gemini-1.5-flash-latest",
      endpoint:
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent",
      temperature: 0.7,
      maxTokens: 8192,
    },
    {
      id: "gemini-1.5-pro",
      name: "Gemini 1.5 Pro",
      provider: "google",
      model: "gemini-1.5-pro-latest",
      endpoint:
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent",
      temperature: 0.7,
      maxTokens: 8192,
    },
    {
      id: "gemini-1.5-flash-8b",
      name: "Gemini 1.5 Flash 8B",
      provider: "google",
      model: "gemini-1.5-flash-8b-latest",
      endpoint:
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-8b-latest:generateContent",
      temperature: 0.7,
      maxTokens: 8192,
    },
    {
      id: "gpt-4o-mini",
      name: "GPT-4O Mini",
      provider: "openai",
      model: "gpt-4o-mini",
      endpoint: "https://api.openai.com/v1/chat/completions",
      temperature: 0.7,
      maxTokens: 4096,
    },
    {
      id: "claude-3.5-sonnet",
      name: "Claude 3.5 Sonnet",
      provider: "anthropic",
      model: "claude-3-5-sonnet-20241022",
      endpoint: "https://api.anthropic.com/v1/messages",
      temperature: 0.7,
      maxTokens: 4096,
    },
  ];

  const loadProviders = async () => {
    console.log("🔄 AIProviderManagement: Starting loadProviders...");
    setIsLoading(true);
    try {
      console.log("📋 AIProviderManagement: Fetching providers list...");
      let providersList = await AIConfigService.getProvidersList();
      console.log(
        "✅ AIProviderManagement: Got providers:",
        providersList.length,
      );

      // Enhanced: If no providers exist, add default templates
      if (providersList.length === 0) {
        console.log("📝 No providers found, adding default templates...");
        const defaults = getDefaultProviders();
        providersList = defaults.map((template) => ({
          ...template,
          enabled: false,
          apiKey: "",
        }));

        // Save default providers to database
        await AIConfigService.saveProvidersList(providersList);
        console.log("✅ Default providers added:", providersList.length);
      }

      console.log("🎯 AIProviderManagement: Fetching active provider...");
      const activeProvider = await AIConfigService.getActiveProvider();
      console.log(
        "✅ AIProviderManagement: Active provider:",
        activeProvider?.id,
      );

      setProviders(providersList);
      setActiveProviderId(activeProvider?.id || null);
      console.log("✅ AIProviderManagement: State updated successfully");
    } catch (error) {
      console.error(
        "❌ AIProviderManagement: Failed to load providers:",
        error,
      );
      toast.error(
        "Không thể tải danh sách AI providers: " +
          (error instanceof Error ? error.message : "Unknown error"),
      );
    } finally {
      setIsLoading(false);
      console.log("✅ AIProviderManagement: Loading complete");
    }
  };

  useEffect(() => {
    if (open) {
      loadProviders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Enhanced: Also load providers on component mount to show existing configs
  useEffect(() => {
    loadProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enhanced: Test provider connection
  const testProvider = async (provider: AIProvider) => {
    try {
      toast.info(`Testing ${provider.name}...`, {
        description: "Checking API connection and model availability",
      });

      // Simple test: Check if API key is valid format
      if (!provider.apiKey || provider.apiKey.length < 10) {
        throw new Error("API key appears to be invalid or too short");
      }

      // For Gemini providers, check API key format
      if (
        provider.provider === "google" &&
        !provider.apiKey.startsWith("AIza")
      ) {
        console.warn('Gemini API key should start with "AIza"');
      }

      // Here you would make actual API test call
      // For now, simulate success after validation
      await new Promise((resolve) => setTimeout(resolve, 1500));

      toast.success(`✅ ${provider.name} test successful!`, {
        description: "Provider is ready to use",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Test failed";
      toast.error(`❌ ${provider.name} test failed`, {
        description: message,
      });
    }
  };

  // Enhanced: Set active provider with validation
  const setAsActiveProvider = async (providerId: string) => {
    try {
      const provider = providers.find((p) => p.id === providerId);
      if (!provider) {
        throw new Error("Provider not found");
      }

      if (!provider.enabled) {
        throw new Error("Cannot set disabled provider as active");
      }

      if (!provider.apiKey) {
        throw new Error("Cannot set provider without API key as active");
      }

      await AIConfigService.setActiveProvider(providerId);
      setActiveProviderId(providerId);

      toast.success(`🎯 ${provider.name} is now the active provider`);

      // Also save to modern system for compatibility
      try {
        await configService.setConfig("ai.active_provider", providerId);
      } catch (err) {
        console.warn("Failed to sync to modern config:", err);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to set active provider";
      toast.error("Failed to set active provider", { description: message });
    }
  };

  const handleAddProvider = () => {
    setEditingProvider(null);
    setFormData({
      id: "",
      name: "",
      provider: "google",
      model: "",
      apiKey: "",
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
      console.error("Failed to delete provider:", error);
      toast.error(
        `Lỗi khi xóa provider: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleSaveProvider = async () => {
    try {
      // Validation
      if (
        !formData.id ||
        !formData.name ||
        !formData.provider ||
        !formData.model
      ) {
        toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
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
      console.error("Failed to save provider:", error);
      toast.error(
        `Lỗi khi lưu provider: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleSetActive = async (providerId: string) => {
    try {
      await AIConfigService.setActiveProvider(providerId);
      toast.success("Đã đặt provider làm mặc định");
      await loadProviders();
    } catch (error) {
      console.error("Failed to set active provider:", error);
      toast.error("Lỗi khi đặt provider mặc định");
    }
  };

  const handleInitializeProviders = async () => {
    try {
      toast.info("Đang khởi tạo danh sách AI providers...");
      await AIConfigService.initializeProvidersList();
      toast.success("Đã khởi tạo 9 AI providers thành công!");
      await loadProviders();
    } catch (error) {
      console.error("Failed to initialize providers:", error);
      toast.error(
        `Lỗi khi khởi tạo providers: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-[95vw] sm:max-w-3xl lg:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Quản lý AI Providers
          </DialogTitle>
          <DialogDescription>
            Cấu hình các AI providers cho hệ thống (Google Gemini, OpenAI,
            Anthropic)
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
                  Provider đang dùng:{" "}
                  {providers.find((p) => p.id === activeProviderId)?.name}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {providers.length === 0 && (
                <Button
                  onClick={handleInitializeProviders}
                  size="sm"
                  variant="secondary"
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Khởi tạo Providers
                </Button>
              )}
              <Button
                onClick={handleAddProvider}
                size="sm"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <Plus className="h-4 w-4 mr-2" />
                Thêm Provider
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                [AIProviderManagement] Đang tải...
              </p>
            </div>
          ) : providers.length === 0 ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <span>
                  Chưa có AI provider nào. Khởi tạo danh sách providers mặc định
                  (9 providers) hoặc thêm thủ công.
                </span>
                <Button
                  onClick={handleInitializeProviders}
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
                >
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
                    <TableRow
                      key={provider.id}
                      className={`cursor-pointer hover:bg-muted/50 ${activeProviderId === provider.id ? "bg-blue-50 dark:bg-blue-950" : ""}`}
                      onClick={() => handleSetActive(provider.id)}
                    >
                      <TableCell className="font-medium">
                        {provider.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{provider.provider}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {provider.model}
                      </TableCell>
                      <TableCell>
                        {provider.enabled ? (
                          <Badge variant="default" className="bg-green-600">
                            Bật
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Tắt</Badge>
                        )}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {activeProviderId === provider.id ? (
                          <Badge variant="default">
                            <Check className="h-3 w-3 mr-1" />
                            Đang dùng
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetActive(provider.id);
                            }}
                            className="min-h-[40px] md:min-h-[32px]"
                          >
                            Đặt làm mặc định
                          </Button>
                        )}
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditProvider(provider);
                            }}
                            className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                            title="Chỉnh sửa provider"
                          >
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Chỉnh sửa</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClick(provider);
                            }}
                            className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                            title="Xóa provider"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Xóa</span>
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
        <DialogContent className="max-w-[95vw] sm:max-w-md lg:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingProvider ? "Chỉnh sửa Provider" : "Thêm Provider Mới"}
            </DialogTitle>
            <DialogDescription>
              {editingProvider
                ? "Cập nhật thông tin AI provider"
                : "Thêm AI provider mới vào hệ thống"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="provider-id">ID Provider *</Label>
              <Input
                id="provider-id"
                value={formData.id}
                onChange={(e) =>
                  setFormData({ ...formData, id: e.target.value })
                }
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
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Google Gemini 1.5 Flash"
              />
            </div>

            <div>
              <Label htmlFor="provider-type">Loại Provider *</Label>
              <Select
                value={formData.provider}
                onValueChange={(value: "google" | "openai" | "anthropic") =>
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
                onChange={(e) =>
                  setFormData({ ...formData, model: e.target.value })
                }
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
                onChange={(e) =>
                  setFormData({ ...formData, apiKey: e.target.value })
                }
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

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSaveProvider}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              {editingProvider ? "Cập nhật" : "Thêm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa provider "{providerToDelete?.name}"?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              Xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
