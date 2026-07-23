/**
 * 🤖 AI Configuration Panel
 *
 * Database-driven AI provider management with full CRUD
 * Vercel Design Standards compliant
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Brain,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Settings,
  Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

interface AIProviderRow {
  id: string;
  name: string;
  provider: string; // 'google', 'openai', 'anthropic'
  model: string;
  api_key: string;
  enabled: boolean;
  is_default: boolean;
  temperature: number;
  max_tokens: number;
  endpoint?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export const AIConfigPanel = () => {
  const [providers, setProviders] = useState<AIProviderRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AIProviderRow | null>(
    null,
  );
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    provider: "google",
    model: "gemini-1.5-flash",
    api_key: "",
    enabled: true,
    temperature: 0.7,
    max_tokens: 4096,
    endpoint: "",
    description: "",
  });

  // Load providers from database
  const loadProviders = async () => {
    setIsLoading(true);
    try {
      // Get from app_config.ai_providers_list
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "ai_providers_list")
        .maybeSingle();

      if (error) throw error;

      if (data?.value) {
        const providersList =
          typeof data.value === "string" ? JSON.parse(data.value) : data.value;

        setProviders(Array.isArray(providersList) ? providersList : []);
      } else {
        setProviders([]);
      }
    } catch (error) {
      console.error("Failed to load AI providers:", error);
      toast({
        title: "Lỗi tải cấu hình",
        description:
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách AI providers",
        variant: "destructive",
      });
      setProviders([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Save providers back to database
  const saveProviders = async (updatedProviders: AIProviderRow[]) => {
    try {
      const { error } = await supabase.from("app_config").upsert({
        key: "ai_providers_list",
        value: JSON.stringify(updatedProviders),
        category: "ai",
        description: "List of configured AI providers",
      });

      if (error) throw error;

      setProviders(updatedProviders);
      toast({
        title: "Đã lưu",
        description: "Cấu hình AI provider đã được lưu thành công",
      });
    } catch (error) {
      console.error("Failed to save providers:", error);
      toast({
        title: "Lỗi lưu cấu hình",
        description:
          error instanceof Error ? error.message : "Không thể lưu cấu hình",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Create new provider
  const handleCreate = async () => {
    try {
      const newProvider: AIProviderRow = {
        id: `${formData.provider}-${Date.now()}`,
        name: formData.name,
        provider: formData.provider,
        model: formData.model,
        api_key: formData.api_key,
        enabled: formData.enabled,
        is_default: providers.length === 0, // First provider is default
        temperature: formData.temperature,
        max_tokens: formData.max_tokens,
        endpoint: formData.endpoint || undefined,
        description: formData.description || undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await saveProviders([...providers, newProvider]);
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      // Error already handled in saveProviders
    }
  };

  // Update existing provider
  const handleUpdate = async () => {
    if (!editingProvider) return;

    try {
      const updatedProviders = providers.map((p) =>
        p.id === editingProvider.id
          ? {
              ...p,
              ...formData,
              id: p.id,
              created_at: p.created_at,
              updated_at: new Date().toISOString(),
            }
          : p,
      );

      await saveProviders(updatedProviders);
      setIsDialogOpen(false);
      setEditingProvider(null);
      resetForm();
    } catch (error) {
      // Error already handled in saveProviders
    }
  };

  // Delete provider
  const handleDelete = async (providerId: string) => {
    if (!confirm("Bạn có chắc muốn xóa provider này?")) return;

    try {
      const updatedProviders = providers.filter((p) => p.id !== providerId);

      // If deleted provider was default, make first remaining provider default
      if (updatedProviders.length > 0) {
        const wasDefault = providers.find(
          (p) => p.id === providerId,
        )?.is_default;
        if (wasDefault) {
          updatedProviders[0].is_default = true;
        }
      }

      await saveProviders(updatedProviders);
    } catch (error) {
      // Error already handled in saveProviders
    }
  };

  // Toggle enabled
  const handleToggleEnabled = async (providerId: string) => {
    try {
      const updatedProviders = providers.map((p) =>
        p.id === providerId
          ? { ...p, enabled: !p.enabled, updated_at: new Date().toISOString() }
          : p,
      );

      await saveProviders(updatedProviders);
    } catch (error) {
      // Error already handled in saveProviders
    }
  };

  // Set as default
  const handleSetDefault = async (providerId: string) => {
    try {
      const updatedProviders = providers.map((p) => ({
        ...p,
        is_default: p.id === providerId,
        updated_at: new Date().toISOString(),
      }));

      await saveProviders(updatedProviders);
    } catch (error) {
      // Error already handled in saveProviders
    }
  };

  // Form helpers
  const resetForm = () => {
    setFormData({
      name: "",
      provider: "google",
      model: "gemini-1.5-flash",
      api_key: "",
      enabled: true,
      temperature: 0.7,
      max_tokens: 4096,
      endpoint: "",
      description: "",
    });
  };

  const openEditDialog = (provider: AIProviderRow) => {
    setEditingProvider(provider);
    setFormData({
      name: provider.name,
      provider: provider.provider,
      model: provider.model,
      api_key: provider.api_key,
      enabled: provider.enabled,
      temperature: provider.temperature,
      max_tokens: provider.max_tokens,
      endpoint: provider.endpoint || "",
      description: provider.description || "",
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingProvider(null);
    resetForm();
    setIsDialogOpen(true);
  };

  // Load on mount
  useEffect(() => {
    loadProviders();
  }, []);

  // Get provider icon/color
  const getProviderBadge = (provider: string) => {
    const configs = {
      google: { label: "Google Gemini", color: "bg-blue-500" },
      openai: { label: "OpenAI", color: "bg-green-500" },
      anthropic: { label: "Anthropic Claude", color: "bg-purple-500" },
    };
    const config = configs[provider as keyof typeof configs] || {
      label: provider,
      color: "bg-gray-500",
    };
    return (
      <Badge className={`${config.color} text-white`}>{config.label}</Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-sm text-muted-foreground">
            Đang tải cấu hình AI...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">AI Providers</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Quản lý các AI providers cho CV parsing và email generation
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadProviders}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Thêm Provider
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProvider
                    ? "Chỉnh sửa Provider"
                    : "Thêm AI Provider mới"}
                </DialogTitle>
                <DialogDescription>
                  Cấu hình API key và các tham số cho AI provider
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Tên Provider</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., Gemini Production"
                  />
                </div>

                {/* Provider Type */}
                <div className="space-y-2">
                  <Label htmlFor="provider">Loại Provider</Label>
                  <Select
                    value={formData.provider}
                    onValueChange={(value) =>
                      setFormData({ ...formData, provider: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="google">Google Gemini</SelectItem>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="anthropic">
                        Anthropic Claude
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Model */}
                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <Input
                    id="model"
                    value={formData.model}
                    onChange={(e) =>
                      setFormData({ ...formData, model: e.target.value })
                    }
                    placeholder="e.g., gemini-1.5-flash"
                  />
                </div>

                {/* API Key */}
                <div className="space-y-2">
                  <Label htmlFor="api_key">API Key</Label>
                  <Input
                    id="api_key"
                    type="password"
                    value={formData.api_key}
                    onChange={(e) =>
                      setFormData({ ...formData, api_key: e.target.value })
                    }
                    placeholder="Enter API key"
                  />
                </div>

                {/* Advanced Settings */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="temperature">Temperature</Label>
                    <Input
                      id="temperature"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={formData.temperature}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          temperature: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="max_tokens">Max Tokens</Label>
                    <Input
                      id="max_tokens"
                      type="number"
                      value={formData.max_tokens}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          max_tokens: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                {/* Endpoint (optional) */}
                <div className="space-y-2">
                  <Label htmlFor="endpoint">Custom Endpoint (optional)</Label>
                  <Input
                    id="endpoint"
                    value={formData.endpoint}
                    onChange={(e) =>
                      setFormData({ ...formData, endpoint: e.target.value })
                    }
                    placeholder="Leave empty for default"
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Mô tả (optional)</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="e.g., Production environment"
                  />
                </div>

                {/* Enabled Switch */}
                <div className="flex items-center justify-between">
                  <Label htmlFor="enabled">Kích hoạt provider</Label>
                  <Switch
                    id="enabled"
                    checked={formData.enabled}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, enabled: checked })
                    }
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    setEditingProvider(null);
                    resetForm();
                  }}
                >
                  Hủy
                </Button>
                <Button
                  onClick={editingProvider ? handleUpdate : handleCreate}
                  disabled={!formData.name || !formData.api_key}
                >
                  {editingProvider ? "Cập nhật" : "Tạo mới"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Providers List */}
      {providers.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Chưa có AI provider nào được cấu hình. Nhấn "Thêm Provider" để bắt
            đầu.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid gap-4">
          {providers.map((provider) => (
            <Card
              key={provider.id}
              className={!provider.enabled ? "opacity-60" : ""}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">
                        {provider.name}
                      </CardTitle>
                      {getProviderBadge(provider.provider)}
                      {provider.is_default && (
                        <Badge
                          variant="outline"
                          className="border-green-500 text-green-700"
                        >
                          <Zap className="h-3 w-3 mr-1" />
                          Default
                        </Badge>
                      )}
                      {provider.enabled ? (
                        <Badge
                          variant="outline"
                          className="border-green-500 text-green-700"
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-gray-400 text-gray-600"
                        >
                          Disabled
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">
                      {provider.model} • Created{" "}
                      {new Date(provider.created_at).toLocaleDateString()}
                    </CardDescription>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleEnabled(provider.id)}
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(provider)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(provider.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground text-xs">
                      Temperature
                    </div>
                    <div className="font-medium">{provider.temperature}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground text-xs">
                      Max Tokens
                    </div>
                    <div className="font-medium">
                      {provider.max_tokens.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground text-xs">API Key</div>
                    <div className="font-mono text-xs">
                      {provider.api_key.substring(0, 10)}...
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!provider.is_default && provider.enabled && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetDefault(provider.id)}
                      >
                        Đặt làm mặc định
                      </Button>
                    )}
                  </div>
                </div>
                {provider.description && (
                  <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                    {provider.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
