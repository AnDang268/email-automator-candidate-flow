/**
 * AI Provider List Component
 *
 * Inline list view for managing AI providers - similar to Email Config pattern
 * Features:
 * - Card list with selection
 * - Inline editing form
 * - Active provider highlighting
 * - Quick actions (Activate, Edit, Delete)
 */

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  AlertCircle,
  CheckCircle,
  Save,
  RefreshCw,
} from "lucide-react";
import { AIProviderService } from "@/services/aiProviderService";
import type {
  AIProvider,
  AIProviderConfig,
} from "@/services/aiProviderService";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AIProviderListProps {
  onProviderChange?: () => void;
}

type FilterType = "all" | "active" | "inactive";

export function AIProviderList({ onProviderChange }: AIProviderListProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(
    null,
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>("active"); // Default to 'active'
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form state
  const [formData, setFormData] = useState<Partial<AIProvider>>({
    id: "",
    name: "",
    provider: "google",
    model: "",
    apiKey: "",
    enabled: true,
  });

  // Load providers
  const loadProviders = async () => {
    try {
      setIsLoading(true);
      console.log("🔄 AIProviderList: Loading providers...");

      // Get providers list from database using new service
      const configs = await AIProviderService.getAllProviderConfigs();
      const providerArray = Object.values(configs);
      console.log("📋 AIProviderList: Loaded providers:", providerArray.length);
      setProviders(providerArray);

      // Get active provider ID from app_config
      const { data: activeConfig } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "ai.active_provider")
        .maybeSingle();

      const activeId = activeConfig?.value || null;
      console.log("✅ AIProviderList: Active provider ID:", activeId);
      setActiveProviderId(activeId);
    } catch (error) {
      console.error("❌ AIProviderList: Failed to load providers:", error);
      toast.error("Lỗi khi tải danh sách providers");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProviders();
  }, []);

  // Handle activate provider
  const handleActivate = async (providerId: string) => {
    console.log("🎯 handleActivate called:", providerId);
    try {
      await AIConfigService.setActiveProvider(providerId);
      setActiveProviderId(providerId);
      toast.success("Đã kích hoạt AI provider");
      onProviderChange?.();
    } catch (error) {
      console.error("Failed to activate provider:", error);
      toast.error("Lỗi khi kích hoạt provider");
    }
  };

  // Handle edit provider
  const handleEdit = async (provider: AIProvider) => {
    console.log("🔧 Editing provider:", provider.id);
    console.log("📋 Provider apiKey from list:", provider.apiKey);

    setEditingProvider(provider);
    setShowAddForm(false);

    // Load API key from separate config if empty
    let apiKey = provider.apiKey || "";

    if (!apiKey && provider.provider === "google") {
      // Try to load from ai.gemini.api_key
      try {
        console.log("🔑 Loading Gemini API key from app_config...");
        const { data, error } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "ai.gemini.api_key")
          .maybeSingle();

        console.log("📊 API key config data:", data);
        console.log("📊 API key config error:", error);

        if (data?.value) {
          apiKey = data.value;
          console.log("✅ Loaded API key:", apiKey.substring(0, 20) + "...");
          console.log("✅ API key length:", apiKey.length);
        } else {
          console.warn("⚠️ No API key found in config");
        }
      } catch (err) {
        console.error("❌ Could not load Gemini API key:", err);
      }
    }

    const newFormData = { ...provider, apiKey: apiKey || "" };
    console.log(
      "📝 Setting formData with apiKey:",
      apiKey ? apiKey.substring(0, 20) + "..." : "(empty)",
    );
    console.log("📝 Full formData:", {
      ...newFormData,
      apiKey: newFormData.apiKey
        ? `${newFormData.apiKey.substring(0, 20)}...`
        : "(empty)",
    });
    setFormData(newFormData);
  };

  // Handle save provider
  const handleSave = async () => {
    console.log("💾 handleSave called");
    try {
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
        console.log("📝 Updating provider:", editingProvider.id);
        await AIConfigService.updateProvider(editingProvider.id, formData);
        toast.success("Đã cập nhật provider");
      } else {
        console.log("✨ Adding new provider:", formData.id);
        await AIConfigService.addProvider(formData as AIProvider);
        toast.success("Đã thêm provider mới");
      }

      await loadProviders();
      handleCancelEdit();
      onProviderChange?.();
    } catch (error) {
      console.error("Failed to save provider:", error);
      toast.error("Lỗi khi lưu provider");
    }
  };

  // Handle delete provider
  const handleDelete = async (providerId: string) => {
    console.log("🗑️ handleDelete called:", providerId);
    if (!confirm("Bạn có chắc chắn muốn xóa provider này?")) return;

    try {
      await AIConfigService.deleteProvider(providerId);
      toast.success("Đã xóa provider");
      await loadProviders();
      onProviderChange?.();
    } catch (error) {
      console.error("Failed to delete provider:", error);
      toast.error("Lỗi khi xóa provider");
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    console.log("❌ handleCancelEdit called");
    setEditingProvider(null);
    setShowAddForm(false);
    setFormData({
      id: "",
      name: "",
      provider: "google",
      model: "",
      apiKey: "",
      enabled: true,
    });
  };

  // Handle add new
  const handleAddNew = () => {
    console.log("➕ handleAddNew called");
    setShowAddForm(true);
    setEditingProvider(null);
    setFormData({
      id: "",
      name: "",
      provider: "google",
      model: "",
      apiKey: "",
      enabled: true,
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

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    // Check if trying to delete active provider
    if (selectedIds.has(activeProviderId || "")) {
      toast.error("Không thể xóa provider đang active");
      return;
    }

    const count = selectedIds.size;
    if (!confirm(`Bạn có chắc chắn muốn xóa ${count} provider(s)?`)) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          await AIConfigService.deleteProvider(id);
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`Failed to delete provider ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast.success(`Đã xóa ${successCount} provider(s)`);
      }
      if (errorCount > 0) {
        toast.error(`Lỗi khi xóa ${errorCount} provider(s)`);
      }

      setSelectedIds(new Set());
      await loadProviders();
      onProviderChange?.();
    } catch (error) {
      console.error("Bulk delete failed:", error);
      toast.error("Lỗi khi xóa hàng loạt");
    }
  };

  // Filter providers
  const filteredProviders = providers.filter((provider) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        provider.name.toLowerCase().includes(query) ||
        provider.provider.toLowerCase().includes(query) ||
        provider.model.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (filterType === "active") {
      return provider.id === activeProviderId;
    } else if (filterType === "inactive") {
      return provider.id !== activeProviderId;
    }
    // 'all' - no filter
    return true;
  });

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">
          Đang tải danh sách AI providers...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Filter */}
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
            Active ({providers.filter((p) => p.id === activeProviderId).length})
          </Button>
          <Button
            variant={filterType === "inactive" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("inactive")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Inactive (
            {providers.filter((p) => p.id !== activeProviderId).length})
          </Button>
        </div>

        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button
              onClick={handleBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa {selectedIds.size} mục
            </Button>
          )}
          <Button
            onClick={handleAddNew}
            size="sm"
            className="min-h-[44px] md:min-h-[40px]"
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm Provider
          </Button>
        </div>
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
              activeProviderId === provider.id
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
                  disabled={activeProviderId === provider.id}
                  className="h-4 w-4 rounded border-gray-300"
                />

                <div className="flex items-center justify-between flex-1">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{provider.name}</h4>
                      {activeProviderId === provider.id && (
                        <Badge variant="default" className="bg-blue-600">
                          <Check className="h-3 w-3 mr-1" />
                          Đang dùng
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {provider.provider} • {provider.model}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    {activeProviderId !== provider.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleActivate(provider.id)}
                        className="min-h-[40px] md:min-h-[32px]"
                      >
                        Kích hoạt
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

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(provider.id)}
                      disabled={activeProviderId === provider.id}
                      className="min-h-[40px] md:min-h-[32px]"
                    >
                      <Trash2 className="h-4 w-4" />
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
            Chưa có AI provider nào. Thêm provider đầu tiên để bắt đầu sử dụng
            AI.
          </AlertDescription>
        </Alert>
      )}

      {/* Edit Form */}
      {(editingProvider || showAddForm) && (
        <Card className="border-2 border-blue-500">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {editingProvider ? "Chỉnh sửa Provider" : "Thêm Provider Mới"}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancelEdit}
                className="min-h-[40px] md:min-h-[32px]"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  className="min-h-[44px] md:min-h-[40px]"
                />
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
                  className="min-h-[44px] md:min-h-[40px]"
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
                  <SelectTrigger
                    id="provider-type"
                    className="min-h-[44px] md:min-h-[40px]"
                  >
                    <SelectValue placeholder="Chọn provider" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="google">Google (Gemini)</SelectItem>
                    <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                    <SelectItem value="anthropic">
                      Anthropic (Claude)
                    </SelectItem>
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
                  placeholder="gemini-1.5-flash-latest"
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="provider-apikey">API Key</Label>
                <Input
                  key={`apikey-${editingProvider?.id || "new"}`}
                  id="provider-apikey"
                  type="text"
                  value={formData.apiKey || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  placeholder="Nhập API key (để trống nếu dùng env variable)"
                  className="min-h-[44px] md:min-h-[40px]"
                />
                {formData.apiKey && (
                  <p className="text-xs text-muted-foreground mt-1">
                    ✅ Key đã tải: {formData.apiKey.substring(0, 20)}... (độ
                    dài: {formData.apiKey.length})
                  </p>
                )}
                {!formData.apiKey && (
                  <p className="text-xs text-red-500 mt-1">
                    ⚠️ Chưa có API key
                  </p>
                )}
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

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                className="min-h-[44px] md:min-h-[40px]"
              >
                Hủy
              </Button>
              <Button
                onClick={handleSave}
                className="min-h-[44px] md:min-h-[40px]"
              >
                <Save className="h-4 w-4 mr-2" />
                {editingProvider ? "Cập nhật" : "Thêm"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
