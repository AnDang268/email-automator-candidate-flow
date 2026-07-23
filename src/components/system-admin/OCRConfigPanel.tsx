/**
 * 🔍 OCR Configuration Panel
 *
 * Database-driven OCR provider & instance management with full CRUD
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ScanText,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Zap,
  TrendingUp,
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

interface OCRProviderConfig {
  id: string;
  provider_id: string;
  provider_name: string;
  display_name: string;
  enabled: boolean;
  is_default: boolean;
  priority: number;
}

interface OCRInstanceConfig {
  id: string;
  provider_config_id: string;
  instance_name: string;
  instance_description?: string;
  config_data: Record<string, any>;
  credentials: Record<string, any>;
  enabled: boolean;
  is_default: boolean;
  priority: number;
  use_ai_analysis: boolean;
  ai_provider: string;
  ai_model: string;
  total_requests: number;
  successful_requests: number;
  provider_config?: OCRProviderConfig;
}

export const OCRConfigPanel = () => {
  const [providers, setProviders] = useState<OCRProviderConfig[]>([]);
  const [instances, setInstances] = useState<OCRInstanceConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingInstance, setEditingInstance] =
    useState<OCRInstanceConfig | null>(null);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    provider_config_id: "",
    instance_name: "",
    instance_description: "",
    api_key: "",
    enabled: true,
    priority: 1,
    use_ai_analysis: true,
    ai_provider: "gemini",
    ai_model: "gemini-1.5-flash",
  });

  // Load providers and instances
  const loadConfigurations = async () => {
    setIsLoading(true);
    try {
      const [providersResult, instancesResult] = await Promise.all([
        supabase.from("ocr_provider_configs").select("*").order("priority"),
        supabase
          .from("ocr_instance_configs")
          .select(
            `
            *,
            provider_config:ocr_provider_configs(*)
          `,
          )
          .order("priority"),
      ]);

      if (providersResult.error) throw providersResult.error;
      if (instancesResult.error) throw instancesResult.error;

      setProviders(providersResult.data || []);
      setInstances(instancesResult.data || []);
    } catch (error) {
      console.error("Failed to load OCR configurations:", error);
      toast({
        title: "Lỗi tải cấu hình",
        description:
          error instanceof Error ? error.message : "Không thể tải OCR config",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Create instance
  const handleCreate = async () => {
    try {
      const newInstance = {
        provider_config_id: formData.provider_config_id,
        instance_name: formData.instance_name,
        instance_description: formData.instance_description || null,
        config_data: {},
        credentials: { api_key: formData.api_key },
        enabled: formData.enabled,
        is_default: instances.length === 0,
        priority: formData.priority,
        use_ai_analysis: formData.use_ai_analysis,
        ai_provider: formData.ai_provider,
        ai_model: formData.ai_model,
        ai_confidence_threshold: 0.8,
      };

      const { error } = await supabase
        .from("ocr_instance_configs")
        .insert([newInstance]);

      if (error) throw error;

      await loadConfigurations();
      setIsDialogOpen(false);
      resetForm();

      toast({
        title: "Đã tạo instance",
        description: "OCR instance đã được tạo thành công",
      });
    } catch (error) {
      console.error("Failed to create instance:", error);
      toast({
        title: "Lỗi tạo instance",
        description:
          error instanceof Error ? error.message : "Không thể tạo instance",
        variant: "destructive",
      });
    }
  };

  // Update instance
  const handleUpdate = async () => {
    if (!editingInstance) return;

    try {
      const updates = {
        instance_name: formData.instance_name,
        instance_description: formData.instance_description || null,
        credentials: { api_key: formData.api_key },
        enabled: formData.enabled,
        priority: formData.priority,
        use_ai_analysis: formData.use_ai_analysis,
        ai_provider: formData.ai_provider,
        ai_model: formData.ai_model,
      };

      const { error } = await supabase
        .from("ocr_instance_configs")
        .update(updates)
        .eq("id", editingInstance.id);

      if (error) throw error;

      await loadConfigurations();
      setIsDialogOpen(false);
      setEditingInstance(null);
      resetForm();

      toast({
        title: "Đã cập nhật",
        description: "OCR instance đã được cập nhật thành công",
      });
    } catch (error) {
      console.error("Failed to update instance:", error);
      toast({
        title: "Lỗi cập nhật",
        description:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật instance",
        variant: "destructive",
      });
    }
  };

  // Delete instance
  const handleDelete = async (instanceId: string) => {
    if (!confirm("Bạn có chắc muốn xóa OCR instance này?")) return;

    try {
      const { error } = await supabase
        .from("ocr_instance_configs")
        .delete()
        .eq("id", instanceId);

      if (error) throw error;

      await loadConfigurations();

      toast({
        title: "Đã xóa",
        description: "OCR instance đã được xóa thành công",
      });
    } catch (error) {
      console.error("Failed to delete instance:", error);
      toast({
        title: "Lỗi xóa instance",
        description:
          error instanceof Error ? error.message : "Không thể xóa instance",
        variant: "destructive",
      });
    }
  };

  // Toggle enabled
  const handleToggleEnabled = async (
    instanceId: string,
    currentEnabled: boolean,
  ) => {
    try {
      const { error } = await supabase
        .from("ocr_instance_configs")
        .update({ enabled: !currentEnabled })
        .eq("id", instanceId);

      if (error) throw error;

      await loadConfigurations();
    } catch (error) {
      console.error("Failed to toggle enabled:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thay đổi trạng thái",
        variant: "destructive",
      });
    }
  };

  // Set as default
  const handleSetDefault = async (instanceId: string) => {
    try {
      // Unset all defaults
      await supabase
        .from("ocr_instance_configs")
        .update({ is_default: false })
        .neq("id", instanceId);

      // Set new default
      const { error } = await supabase
        .from("ocr_instance_configs")
        .update({ is_default: true })
        .eq("id", instanceId);

      if (error) throw error;

      await loadConfigurations();

      toast({
        title: "Đã đặt mặc định",
        description: "OCR instance mặc định đã được cập nhật",
      });
    } catch (error) {
      console.error("Failed to set default:", error);
      toast({
        title: "Lỗi",
        description: "Không thể đặt làm mặc định",
        variant: "destructive",
      });
    }
  };

  // Form helpers
  const resetForm = () => {
    setFormData({
      provider_config_id: providers.length > 0 ? providers[0].id : "",
      instance_name: "",
      instance_description: "",
      api_key: "",
      enabled: true,
      priority: instances.length + 1,
      use_ai_analysis: true,
      ai_provider: "gemini",
      ai_model: "gemini-1.5-flash",
    });
  };

  const openEditDialog = (instance: OCRInstanceConfig) => {
    setEditingInstance(instance);
    setFormData({
      provider_config_id: instance.provider_config_id,
      instance_name: instance.instance_name,
      instance_description: instance.instance_description || "",
      api_key: instance.credentials?.api_key || "",
      enabled: instance.enabled,
      priority: instance.priority,
      use_ai_analysis: instance.use_ai_analysis,
      ai_provider: instance.ai_provider,
      ai_model: instance.ai_model,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingInstance(null);
    resetForm();
    setIsDialogOpen(true);
  };

  // Load on mount
  useEffect(() => {
    loadConfigurations();
  }, []);

  // Get provider badge
  const getProviderBadge = (providerId: string) => {
    const configs: Record<string, { label: string; color: string }> = {
      tesseract: { label: "Tesseract", color: "bg-green-600" },
      compdf: { label: "ComPDF", color: "bg-blue-600" },
      ocr_space: { label: "OCR.space", color: "bg-purple-600" },
      google_vision: { label: "Google Vision", color: "bg-red-600" },
    };
    const config = configs[providerId] || {
      label: providerId,
      color: "bg-gray-600",
    };
    return (
      <Badge className={`${config.color} text-white text-xs`}>
        {config.label}
      </Badge>
    );
  };

  // Calculate success rate
  const getSuccessRate = (instance: OCRInstanceConfig) => {
    if (instance.total_requests === 0) return 0;
    return Math.round(
      (instance.successful_requests / instance.total_requests) * 100,
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-sm text-muted-foreground">
            Đang tải cấu hình OCR...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="instances" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="instances">OCR Instances</TabsTrigger>
          <TabsTrigger value="providers">Available Providers</TabsTrigger>
        </TabsList>

        {/* Instances Tab */}
        <TabsContent value="instances" className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ScanText className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-semibold">OCR Instances</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Quản lý các OCR instances với cấu hình riêng biệt
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadConfigurations}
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
                    Thêm Instance
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      {editingInstance
                        ? "Chỉnh sửa OCR Instance"
                        : "Thêm OCR Instance mới"}
                    </DialogTitle>
                    <DialogDescription>
                      Cấu hình API credentials và parameters cho OCR instance
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-4">
                    {/* Provider Selection */}
                    <div className="space-y-2">
                      <Label htmlFor="provider">OCR Provider</Label>
                      <Select
                        value={formData.provider_config_id}
                        onValueChange={(value) =>
                          setFormData({
                            ...formData,
                            provider_config_id: value,
                          })
                        }
                        disabled={!!editingInstance}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn provider" />
                        </SelectTrigger>
                        <SelectContent>
                          {providers
                            .filter((p) => p.enabled)
                            .map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.display_name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Instance Name */}
                    <div className="space-y-2">
                      <Label htmlFor="instance_name">Tên Instance</Label>
                      <Input
                        id="instance_name"
                        value={formData.instance_name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instance_name: e.target.value,
                          })
                        }
                        placeholder="e.g., ComPDF Production"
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

                    {/* Priority */}
                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority (1 = highest)</Label>
                      <Input
                        id="priority"
                        type="number"
                        min="1"
                        value={formData.priority}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            priority: parseInt(e.target.value),
                          })
                        }
                      />
                    </div>

                    {/* AI Analysis */}
                    <div className="space-y-3 p-4 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="use_ai_analysis">
                          Sử dụng AI Analysis
                        </Label>
                        <Switch
                          id="use_ai_analysis"
                          checked={formData.use_ai_analysis}
                          onCheckedChange={(checked) =>
                            setFormData({
                              ...formData,
                              use_ai_analysis: checked,
                            })
                          }
                        />
                      </div>

                      {formData.use_ai_analysis && (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="ai_provider" className="text-xs">
                              AI Provider
                            </Label>
                            <Select
                              value={formData.ai_provider}
                              onValueChange={(value) =>
                                setFormData({ ...formData, ai_provider: value })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="gemini">
                                  Google Gemini
                                </SelectItem>
                                <SelectItem value="openai">OpenAI</SelectItem>
                                <SelectItem value="claude">Claude</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="ai_model" className="text-xs">
                              AI Model
                            </Label>
                            <Input
                              id="ai_model"
                              value={formData.ai_model}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  ai_model: e.target.value,
                                })
                              }
                              placeholder="e.g., gemini-1.5-flash"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                      <Label htmlFor="description">Mô tả (optional)</Label>
                      <Input
                        id="description"
                        value={formData.instance_description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instance_description: e.target.value,
                          })
                        }
                        placeholder="e.g., For production use"
                      />
                    </div>

                    {/* Enabled */}
                    <div className="flex items-center justify-between">
                      <Label htmlFor="enabled">Kích hoạt instance</Label>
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
                        setEditingInstance(null);
                        resetForm();
                      }}
                    >
                      Hủy
                    </Button>
                    <Button
                      onClick={editingInstance ? handleUpdate : handleCreate}
                      disabled={
                        !formData.instance_name ||
                        !formData.api_key ||
                        !formData.provider_config_id
                      }
                    >
                      {editingInstance ? "Cập nhật" : "Tạo mới"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Instances List */}
          {instances.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Chưa có OCR instance nào được cấu hình. Nhấn "Thêm Instance" để
                bắt đầu.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-4">
              {instances.map((instance) => (
                <Card
                  key={instance.id}
                  className={!instance.enabled ? "opacity-60" : ""}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">
                            {instance.instance_name}
                          </CardTitle>
                          {getProviderBadge(
                            instance.provider_config?.provider_id || "",
                          )}
                          {instance.is_default && (
                            <Badge
                              variant="outline"
                              className="border-green-500 text-green-700"
                            >
                              <Zap className="h-3 w-3 mr-1" />
                              Default
                            </Badge>
                          )}
                          {instance.enabled ? (
                            <Badge
                              variant="outline"
                              className="border-green-500 text-green-700"
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline">Disabled</Badge>
                          )}
                        </div>
                        <CardDescription className="text-xs">
                          Priority: {instance.priority} • AI:{" "}
                          {instance.use_ai_analysis
                            ? `${instance.ai_provider}/${instance.ai_model}`
                            : "Off"}
                        </CardDescription>
                      </div>

                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleToggleEnabled(instance.id, instance.enabled)
                          }
                          className={
                            instance.enabled
                              ? "text-green-600 hover:text-green-700 hover:bg-green-50"
                              : "text-gray-400 hover:text-gray-500 hover:bg-gray-50"
                          }
                          title={
                            instance.enabled
                              ? "Click to disable"
                              : "Click to enable"
                          }
                        >
                          {instance.enabled ? (
                            <CheckCircle className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(instance)}
                          title="Edit instance"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(instance.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Delete instance"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground text-xs flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          Success Rate
                        </div>
                        <div className="font-medium">
                          {getSuccessRate(instance)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-xs">
                          Total Requests
                        </div>
                        <div className="font-medium">
                          {instance.total_requests}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-xs">
                          Successful
                        </div>
                        <div className="font-medium text-green-600">
                          {instance.successful_requests}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!instance.is_default && instance.enabled && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSetDefault(instance.id)}
                          >
                            Đặt làm mặc định
                          </Button>
                        )}
                      </div>
                    </div>
                    {instance.instance_description && (
                      <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                        {instance.instance_description}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Providers Tab */}
        <TabsContent value="providers" className="space-y-4">
          <div className="space-y-1 mb-4">
            <h3 className="text-lg font-semibold">Available OCR Providers</h3>
            <p className="text-sm text-muted-foreground">
              Danh sách các OCR providers được hỗ trợ
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {providers.map((provider) => (
              <Card key={provider.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {provider.display_name}
                    </CardTitle>
                    {getProviderBadge(provider.provider_id)}
                  </div>
                  <CardDescription className="text-xs">
                    Provider ID: {provider.provider_id}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <div className="space-y-1">
                      <div className="text-muted-foreground text-xs">
                        Status
                      </div>
                      <Badge
                        variant={provider.enabled ? "default" : "secondary"}
                      >
                        {provider.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-muted-foreground text-xs">
                        Priority
                      </div>
                      <div className="font-medium">{provider.priority}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
