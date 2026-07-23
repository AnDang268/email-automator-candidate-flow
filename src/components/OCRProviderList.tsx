/**
 * OCR Provider List Component
 *
 * Inline list view for managing OCR providers
 * Pattern: Similar to AIProviderList with Vercel UI standards
 */

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Edit,
  X,
  AlertCircle,
  RefreshCw,
  Save,
  Star,
  Activity,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { OCRConfigCompatibilityService } from "@/services/ocrConfigCompatibilityService";
import type { OCRProvider } from "@/services/ocrAppConfigService";
import { toast } from "sonner";

type FilterType = "all" | "active" | "inactive";

interface OCRProviderListProps {
  onProviderChange?: () => void;
}

export function OCRProviderList({ onProviderChange }: OCRProviderListProps) {
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [defaultProviderId, setDefaultProviderId] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [editingProvider, setEditingProvider] = useState<OCRProvider | null>(
    null,
  );
  const [filterType, setFilterType] = useState<FilterType>("active");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form state
  const [formData, setFormData] = useState({
    apiKey: "",
  });

  // Load providers
  const loadProviders = async () => {
    try {
      setIsLoading(true);
      const data = await OCRConfigCompatibilityService.getProviders();
      setProviders(data);

      const defaultProvider = data.find((p) => p.is_default);
      setDefaultProviderId(defaultProvider?.id || null);
    } catch (error) {
      console.error("Failed to load OCR providers:", error);
      toast.error("Lỗi khi tải danh sách OCR providers");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProviders();
  }, []);

  // Handle edit
  const handleEdit = (provider: OCRProvider) => {
    setEditingProvider(provider);
    setFormData({
      apiKey: provider.config.apiKey || "",
    });
  };

  // Handle save
  const handleSave = async () => {
    if (!editingProvider) return;

    try {
      const updatedConfig = {
        ...editingProvider.config,
        apiKey: formData.apiKey.trim(),
      };

      const result = await OCRConfigCompatibilityService.updateProvider(
        editingProvider.id,
        {
          config: updatedConfig,
        },
      );

      if (result.success) {
        toast.success("Đã cập nhật cấu hình OCR provider");
        await loadProviders();
        handleCancelEdit();
        onProviderChange?.();
      } else {
        toast.error(result.error || "Lỗi khi lưu cấu hình");
      }
    } catch (error) {
      console.error("Failed to save provider:", error);
      toast.error("Lỗi khi lưu cấu hình");
    }
  };

  // Handle toggle enabled
  const handleToggle = async (id: string, enabled: boolean) => {
    try {
      const provider = providers.find((p) => p.id === id);

      // Validation: Check if provider requires API key
      if (enabled && provider) {
        const requiresApiKey = [
          "ocr_space",
          "google_vision",
          "compdf",
        ].includes(provider.provider_name);
        const hasApiKey =
          provider.config?.apiKey && provider.config.apiKey.trim() !== "";

        if (requiresApiKey && !hasApiKey) {
          toast.error(`Không thể bật ${provider.display_name}`, {
            description:
              "Provider này cần API key. Vui lòng cấu hình API key trước khi bật.",
            duration: 5000,
          });
          return;
        }
      }

      const result = await OCRConfigCompatibilityService.toggleProvider(
        id,
        enabled,
      );
      if (result.success) {
        toast.success(
          `Đã ${enabled ? "bật" : "tắt"} ${provider?.display_name}`,
        );
        await loadProviders();
        onProviderChange?.();
      } else {
        toast.error(result.error || "Lỗi khi thay đổi trạng thái");
      }
    } catch (error) {
      console.error("Failed to toggle provider:", error);
      toast.error("Lỗi khi thay đổi trạng thái");
    }
  };

  // Handle set default
  const handleSetDefault = async (id: string) => {
    try {
      const result = await OCRConfigCompatibilityService.setDefaultProvider(id);
      if (result.success) {
        toast.success("Đã đặt làm provider mặc định");
        await loadProviders();
        onProviderChange?.();
      } else {
        toast.error(result.error || "Lỗi khi đặt mặc định");
      }
    } catch (error) {
      console.error("Failed to set default:", error);
      toast.error("Lỗi khi đặt mặc định");
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    setEditingProvider(null);
    setFormData({
      apiKey: "",
    });
  };

  // Handle select/deselect
  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedIds.size === filteredProviders.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProviders.map((p) => p.id)));
    }
  };

  // Handle bulk enable
  const handleBulkEnable = async (enable: boolean) => {
    if (selectedIds.size === 0) return;

    const count = selectedIds.size;
    const action = enable ? "bật" : "tắt";
    if (!confirm(`Bạn có chắc chắn muốn ${action} ${count} provider(s)?`))
      return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const result = await OCRConfigCompatibilityService.toggleProvider(
            id,
            enable,
          );
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } catch (error) {
          errorCount++;
          console.error(`Failed to toggle provider ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast.success(`Đã ${action} ${successCount} provider(s)`);
      }
      if (errorCount > 0) {
        toast.error(`Lỗi khi ${action} ${errorCount} provider(s)`);
      }

      setSelectedIds(new Set());
      await loadProviders();
      onProviderChange?.();
    } catch (error) {
      console.error("Bulk toggle failed:", error);
      toast.error("Lỗi khi thao tác hàng loạt");
    }
  };

  // Filter providers
  const filteredProviders = providers.filter((provider) => {
    if (filterType === "active") {
      return provider.enabled;
    } else if (filterType === "inactive") {
      return !provider.enabled;
    }
    return true;
  });

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">
          Đang tải danh sách OCR providers...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter buttons and bulk actions */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2">
          <Button
            variant={filterType === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("all")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            All ({providers.length})
          </Button>
          <Button
            variant={filterType === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("active")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Active ({providers.filter((p) => p.enabled).length})
          </Button>
          <Button
            variant={filterType === "inactive" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("inactive")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Inactive ({providers.filter((p) => !p.enabled).length})
          </Button>
        </div>

        {/* Bulk action buttons */}
        {selectedIds.size > 0 && (
          <div className="flex gap-2">
            <Button
              onClick={() => handleBulkEnable(true)}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Bật {selectedIds.size} mục
            </Button>
            <Button
              onClick={() => handleBulkEnable(false)}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Tắt {selectedIds.size} mục
            </Button>
          </div>
        )}
      </div>

      {/* Bulk selection toolbar */}
      {filteredProviders.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={
              selectedIds.size === filteredProviders.length &&
              filteredProviders.length > 0
            }
            onChange={handleSelectAll}
            className="h-4 w-4 rounded border-gray-300"
            aria-label="Select all OCR providers"
          />
          <span className="text-muted-foreground">
            {selectedIds.size > 0
              ? `Đã chọn ${selectedIds.size} / ${filteredProviders.length}`
              : "Chọn tất cả"}
          </span>
        </div>
      )}

      {/* Providers List */}
      <div className="space-y-2">
        {filteredProviders.map((provider) => (
          <Card
            key={provider.id}
            className={`transition-all ${
              provider.is_default
                ? "ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/50"
                : ""
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.has(provider.id)}
                  onChange={() => handleSelectToggle(provider.id)}
                  className="h-4 w-4 rounded border-gray-300"
                  aria-label={`Select ${provider.display_name}`}
                />

                <div className="flex items-center justify-between flex-1">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{provider.display_name}</h4>
                      {provider.is_default && (
                        <Badge variant="default" className="bg-blue-600">
                          <Star className="h-3 w-3 mr-1" />
                          Mặc định
                        </Badge>
                      )}
                      <Badge
                        variant={provider.enabled ? "default" : "secondary"}
                      >
                        {provider.enabled ? "Bật" : "Tắt"}
                      </Badge>

                      {/* API Key Warning Badge */}
                      {(() => {
                        const requiresApiKey = [
                          "ocr_space",
                          "google_vision",
                          "compdf",
                        ].includes(provider.provider_name);
                        const hasApiKey =
                          provider.config?.apiKey &&
                          provider.config.apiKey.trim() !== "";

                        if (requiresApiKey && !hasApiKey) {
                          return (
                            <Badge
                              variant="destructive"
                              className="bg-orange-600"
                            >
                              <AlertCircle className="h-3 w-3 mr-1" />
                              ⚠️ Setup required
                            </Badge>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {provider.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Activity className="h-3 w-3" />
                        <span>{provider.total_requests || 0} requests</span>
                      </div>
                      {provider.success_rate !== undefined && (
                        <span>
                          Success: {provider.success_rate.toFixed(1)}%
                        </span>
                      )}
                      {provider.config.apiKey && (
                        <Badge variant="outline" className="text-xs">
                          API Key: {provider.config.apiKey.substring(0, 8)}...
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    {(() => {
                      const requiresApiKey = [
                        "ocr_space",
                        "google_vision",
                        "compdf",
                      ].includes(provider.provider_name);
                      const hasApiKey =
                        provider.config?.apiKey &&
                        provider.config.apiKey.trim() !== "";
                      const isInvalidState =
                        provider.enabled && requiresApiKey && !hasApiKey;

                      return (
                        <div className="flex flex-col items-end gap-1">
                          <Switch
                            checked={provider.enabled}
                            onCheckedChange={(checked) =>
                              handleToggle(provider.id, checked)
                            }
                            disabled={isInvalidState}
                          />
                          {isInvalidState && (
                            <span className="text-xs text-orange-600 font-medium">
                              Cần API key
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {!provider.is_default && provider.enabled && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSetDefault(provider.id)}
                        className="min-h-[40px] md:min-h-[32px]"
                      >
                        <Star className="h-4 w-4 mr-1" />
                        Đặt mặc định
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(provider)}
                      className="min-h-[40px] md:min-h-[32px]"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {filteredProviders.length === 0 && providers.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Không tìm thấy provider nào với bộ lọc hiện tại.
          </AlertDescription>
        </Alert>
      )}

      {providers.length === 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Chưa có OCR provider nào. Hãy khởi tạo cấu hình mặc định.
          </AlertDescription>
        </Alert>
      )}

      {/* Edit Form */}
      {editingProvider && (
        <Card className="border-2 border-blue-500">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Chỉnh sửa: {editingProvider.display_name}
            </h3>

            <div className="space-y-4">
              {/* Provider Info (Read-only) */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Provider
                  </Label>
                  <p className="font-medium">{editingProvider.provider_name}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Priority
                  </Label>
                  <p className="font-medium">{editingProvider.priority}</p>
                </div>
              </div>

              {/* API Key (Editable) */}
              <div>
                <Label htmlFor="provider-apikey">
                  API Key{" "}
                  {editingProvider.provider_name === "tesseract"
                    ? "(không cần)"
                    : "*"}
                </Label>
                <Input
                  id="provider-apikey"
                  type="text"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ apiKey: e.target.value })}
                  placeholder={
                    editingProvider.provider_name === "tesseract"
                      ? "Tesseract không cần API key"
                      : "Nhập API key"
                  }
                  disabled={editingProvider.provider_name === "tesseract"}
                  className="min-h-[44px] md:min-h-[40px]"
                />
                {editingProvider.provider_name !== "tesseract" &&
                  !formData.apiKey && (
                    <p className="text-xs text-red-500 mt-1">
                      Provider này cần API key để hoạt động
                    </p>
                  )}
              </div>

              {/* Statistics (Read-only) */}
              {editingProvider.total_requests > 0 && (
                <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Total Requests
                    </Label>
                    <p className="text-lg font-bold">
                      {editingProvider.total_requests}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Success Rate
                    </Label>
                    <p className="text-lg font-bold text-green-600">
                      {editingProvider.success_rate?.toFixed(1)}%
                    </p>
                  </div>
                  {editingProvider.current_month_usage !== undefined && (
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        This Month
                      </Label>
                      <p className="text-lg font-bold">
                        {editingProvider.current_month_usage}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex gap-2 mt-6">
              <Button
                onClick={handleSave}
                className="min-h-[44px] md:min-h-[40px]"
              >
                <Save className="h-4 w-4 mr-2" />
                Lưu thay đổi
              </Button>
              <Button
                onClick={handleCancelEdit}
                variant="outline"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
