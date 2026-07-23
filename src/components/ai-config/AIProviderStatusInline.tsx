/**
 * AI Provider Status Inline Component
 * Loads from NEW format: ai.providers.{provider}.{setting}
 * After migration from ai_providers_list to individual rows
 */

import { useState, useEffect } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Settings,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Trash2,
  XCircle,
  Plus,
  Brain,
  TestTube,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import {
  aiProvidersTableService,
  type AIProvider,
} from "@/services/aiProvidersTableService";
import {
  initializeAIProviders,
  checkAIProvidersInitialized,
} from "@/utils/initAIProviders";

type FilterType = "all" | "active" | "inactive";

interface AIProviderStatusInlineProps {
  onConfigChange?: () => void;
}

interface ConfigFormData {
  providerId: string;
  name: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  providerType: "google" | "openai" | "anthropic" | "custom";
  endpoint?: string;
}

export default function AIProviderStatusInline({
  onConfigChange,
}: AIProviderStatusInlineProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showApiKey, setShowApiKey] = useState(false);
  const [formData, setFormData] = useState<ConfigFormData>({
    providerId: "",
    name: "",
    apiKey: "",
    model: "",
    temperature: 0.7,
    maxTokens: 2000,
    providerType: "google",
    endpoint: "",
  });

  const loadData = async () => {
    try {
      setIsLoading(true);

      // Check if providers are initialized
      const isInitialized = await checkAIProvidersInitialized();

      if (!isInitialized) {
        console.log("⚙️ AI providers not initialized, initializing now...");
        const initResult = await initializeAIProviders();

        if (initResult.success) {
          toast({
            title: "AI Providers Initialized",
            description:
              "Default AI provider configurations have been created. Please configure API keys.",
            duration: 5000,
          });
        } else {
          toast({
            title: "Initialization Warning",
            description: initResult.message,
            variant: "destructive",
            duration: 5000,
          });
        }
      }

      // Load providers from dedicated table
      const result = await aiProvidersTableService.getProviders();
      if (result.success && result.data) {
        setProviders(result.data);

        // Get active provider from is_active flag
        const active = result.data.find((p: AIProvider) => p.is_active);
        setActiveProviderId(active?.id || null);
      } else {
        throw new Error(result.error || "Failed to load providers");
      }
    } catch (error) {
      console.error("Failed to load AI provider data:", error);
      toast({
        title: "Failed to load AI data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter providers
  const filteredProviders = providers.filter((provider) => {
    if (filterType === "active") return provider.enabled;
    if (filterType === "inactive") return !provider.enabled;
    return true;
  });

  // Bulk selection handlers
  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (
      selectedIds.size === filteredProviders.length &&
      filteredProviders.length > 0
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProviders.map((p) => p.id)));
    }
  };

  // Bulk operations
  const handleBulkEnable = async (enable: boolean) => {
    if (selectedIds.size === 0) return;

    const count = selectedIds.size;
    const action = enable ? "bật" : "tắt";
    if (!confirm(`Bạn có chắc chắn muốn ${action} ${count} provider(s)?`))
      return;

    try {
      let successCount = 0;
      let errorCount = 0;

      // Update each provider individually
      for (const providerId of selectedIds) {
        try {
          const result = await aiProvidersTableService.toggleProvider(
            providerId,
            enable,
          );
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } catch (err) {
          errorCount++;
          console.error(`Failed to update ${providerId}:`, err);
        }
      }

      // Reload data to reflect changes
      await loadData();

      if (successCount > 0) {
        toast({
          title: "Bulk Operation Success",
          description: `Đã ${action} ${successCount} provider(s)`,
          variant: "default",
        });
      }

      if (errorCount > 0) {
        toast({
          title: "Some Operations Failed",
          description: `Lỗi khi ${action} ${errorCount} provider(s)`,
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      onConfigChange?.();
    } catch (error) {
      toast({
        title: "Bulk Operation Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    // Check if trying to delete active provider
    const hasActive = Array.from(selectedIds).some(
      (id) => id === activeProviderId,
    );
    if (hasActive) {
      toast({
        title: "Cannot Delete Active Provider",
        description: "Please deactivate the provider first",
        variant: "destructive",
      });
      return;
    }

    const count = selectedIds.size;
    if (!confirm(`Xóa ${count} provider(s)? Hành động này không thể hoàn tác.`))
      return;

    try {
      let successCount = 0;
      let errorCount = 0;

      // Delete each provider individually
      for (const providerId of selectedIds) {
        try {
          console.log(`🗑️ Attempting to delete provider: ${providerId}`);
          const result =
            await aiProvidersTableService.deleteProvider(providerId);
          console.log(`📊 Delete result for ${providerId}:`, result);

          if (result.success) {
            successCount++;
          } else {
            errorCount++;
            console.error(`❌ Delete failed for ${providerId}:`, result.error);
          }
        } catch (err) {
          errorCount++;
          console.error(`💥 Exception deleting ${providerId}:`, err);
        }
      }

      // Reload data
      await loadData();

      if (successCount > 0) {
        toast({
          title: "Bulk Delete Success",
          description: `Đã xóa ${successCount} provider(s)`,
          variant: "default",
        });
      }

      if (errorCount > 0) {
        toast({
          title: "Some Deletions Failed",
          description: `Lỗi khi xóa ${errorCount} provider(s)`,
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      onConfigChange?.();
    } catch (error) {
      toast({
        title: "Bulk Delete Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleProviderToggle = async (providerId: string, enabled: boolean) => {
    try {
      const provider = providers.find((p) => p.id === providerId);
      if (!provider) return;

      // Update provider using new table service
      const result = await aiProvidersTableService.toggleProvider(
        providerId,
        enabled,
      );

      if (!result.success) {
        throw new Error(result.error || "Failed to update provider");
      }

      // Reload data
      await loadData();
      onConfigChange?.();

      toast({
        title: enabled ? "Provider Enabled" : "Provider Disabled",
        description: `${provider.name} has been ${enabled ? "enabled" : "disabled"}`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Failed to update provider",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = () => {
    loadData();
  };

  const handleInitializeProviders = async () => {
    if (
      !confirm(
        "Initialize default AI providers (Gemini, OpenAI, Claude)? This will create default configurations.",
      )
    ) {
      return;
    }

    try {
      setIsLoading(true);

      // Use the createProvider method to create default providers
      const defaultProviders = [
        {
          id: "gemini",
          name: "Gemini 2.0 Flash",
          provider: "google" as const,
          model: "gemini-2.0-flash-exp",
        },
        {
          id: "openai",
          name: "GPT-4o Mini",
          provider: "openai" as const,
          model: "gpt-4o-mini",
        },
        {
          id: "claude",
          name: "Claude 3.5 Sonnet",
          provider: "anthropic" as const,
          model: "claude-3-5-sonnet-20241022",
        },
      ];

      let successCount = 0;
      let errorCount = 0;

      for (const provider of defaultProviders) {
        try {
          const result = await aiProvidersTableService.createProvider({
            id: provider.id,
            provider_type: provider.provider,
            name: provider.name,
            api_key: "", // Empty - user must configure
            model: provider.model,
            temperature: 0.7,
            max_tokens: 4096,
            enabled: provider.id === "gemini", // Enable Gemini by default
          });

          if (result.success) {
            successCount++;
          } else {
            // If already exists, that's ok
            if (result.error?.includes("already exists")) {
              successCount++;
            } else {
              errorCount++;
            }
          }
        } catch (err) {
          errorCount++;
          console.error(`Failed to create ${provider.id}:`, err);
        }
      }

      await loadData();

      if (successCount > 0) {
        toast({
          title: "Initialization Complete",
          description: `Initialized ${successCount} provider(s). Please configure API keys.`,
          variant: "default",
        });
      }

      if (errorCount > 0) {
        toast({
          title: "Some Providers Failed",
          description: `${errorCount} provider(s) could not be initialized`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Initialization Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfigureProvider = (provider: AIProvider) => {
    setFormData({
      providerId: provider.id,
      name: provider.name,
      apiKey: provider.api_key || "",
      model: provider.model || "",
      temperature: provider.temperature || 0.7,
      maxTokens: provider.max_tokens || 2000,
      providerType: provider.provider_type,
      endpoint: provider.endpoint || "",
    });
    setShowApiKey(false); // Reset to hidden for security
    setConfigDialogOpen(true);
  };

  const handleAddProvider = () => {
    setFormData({
      providerId: "",
      name: "",
      apiKey: "",
      model: "",
      temperature: 0.7,
      maxTokens: 2000,
      providerType: "google",
      endpoint: "",
    });
    setShowApiKey(false); // Reset to hidden for security
    setAddDialogOpen(true);
  };

  const handleCreateProvider = async () => {
    try {
      // Sanitize provider ID: lowercase, alphanumeric, hyphens/underscores only
      const sanitizedId = formData.providerId
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-") // Replace invalid chars with dash
        .replace(/^[-_]+|[-_]+$/g, "") // Remove leading/trailing dashes
        .replace(/[-_]{2,}/g, "-"); // Replace multiple dashes with single

      if (!sanitizedId || !formData.apiKey || !formData.model) {
        toast({
          title: "Validation Error",
          description: "Provider ID, API Key, and Model are required",
          variant: "destructive",
        });
        return;
      }

      // Validate sanitized ID format
      if (
        !/^[a-z0-9][a-z0-9_-]*[a-z0-9]$/.test(sanitizedId) &&
        sanitizedId.length < 2
      ) {
        toast({
          title: "Invalid Provider ID",
          description:
            "Provider ID must be at least 2 characters, start/end with alphanumeric, use only lowercase letters, numbers, hyphens, underscores",
          variant: "destructive",
        });
        return;
      }

      const result = await aiProvidersTableService.createProvider({
        id: sanitizedId,
        provider_type: formData.providerType,
        name: formData.name || sanitizedId,
        api_key: formData.apiKey,
        model: formData.model,
        endpoint: formData.endpoint,
        temperature: formData.temperature,
        max_tokens: formData.maxTokens,
        enabled: true,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to create provider");
      }

      await loadData();
      onConfigChange?.();
      setAddDialogOpen(false);

      toast({
        title: "Provider Created",
        description: `${formData.name || formData.providerId} has been added`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Failed to create provider",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleSaveConfig = async () => {
    try {
      const provider = providers.find((p) => p.id === formData.providerId);
      if (!provider) return;

      // Update provider using single update call
      const result = await aiProvidersTableService.updateProvider(
        formData.providerId,
        {
          api_key: formData.apiKey,
          model: formData.model,
          temperature: formData.temperature,
          max_tokens: formData.maxTokens,
          endpoint: formData.endpoint,
        },
      );

      if (!result.success) {
        throw new Error(result.error || "Failed to update provider");
      }

      // Reload data
      await loadData();
      onConfigChange?.();
      setConfigDialogOpen(false);

      toast({
        title: "Configuration Saved",
        description: `${formData.name} has been configured`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Failed to save configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const getProviderIcon = (providerType: string) => {
    const type = providerType.toLowerCase();
    if (type.includes("gemini") || type.includes("google")) return "🤖";
    if (type.includes("openai") || type.includes("gpt")) return "🧠";
    if (type.includes("claude") || type.includes("anthropic")) return "💭";
    return "🔬";
  };

  const getProviderColor = (providerType: string) => {
    const type = providerType.toLowerCase();
    if (type.includes("gemini") || type.includes("google"))
      return "bg-blue-100 text-blue-600";
    if (type.includes("openai") || type.includes("gpt"))
      return "bg-green-100 text-green-600";
    if (type.includes("claude") || type.includes("anthropic"))
      return "bg-purple-100 text-purple-600";
    return "bg-gray-100 text-gray-600";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading AI configurations...</span>
      </div>
    );
  }

  const enabledProviders = providers.filter((p) => p.enabled);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">AI</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  AI Providers
                </h3>
                <p className="text-sm text-gray-500">
                  {enabledProviders.length} of {providers.length} providers
                  enabled
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={activeProviderId ? "default" : "secondary"}
              className="px-2 py-1"
            >
              {activeProviderId || "No Active Provider"}
            </Badge>
            {providers.length === 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const result = await initializeAIProviders();
                  if (result.success) {
                    await loadData();
                    toast({
                      title: "Success",
                      description: result.message,
                      duration: 3000,
                    });
                  } else {
                    toast({
                      title: "Error",
                      description: result.message,
                      variant: "destructive",
                      duration: 5000,
                    });
                  }
                }}
              >
                <Settings className="h-4 w-4 mr-2" />
                Initialize Providers
              </Button>
            )}
            <Button variant="default" size="sm" onClick={handleAddProvider}>
              <Plus className="h-4 w-4 mr-2" />
              Add Provider
            </Button>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filter & Bulk Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        {/* Filter Buttons */}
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

        {/* Bulk Actions */}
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
            <Button
              onClick={handleBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa {selectedIds.size} mục
            </Button>
          </div>
        )}
      </div>

      {/* Select All Toolbar */}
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
            aria-label="Chọn tất cả providers"
          />
          <span className="text-muted-foreground">
            {selectedIds.size > 0
              ? `Đã chọn ${selectedIds.size} / ${filteredProviders.length}`
              : "Chọn tất cả"}
          </span>
        </div>
      )}

      {/* Provider Cards */}
      <div className="space-y-3">
        {filteredProviders.map((provider) => {
          const isEnabled = provider.enabled;
          const hasApiKey = !!provider.api_key;
          const isActive = provider.id === activeProviderId;
          const isProtected = isActive; // Cannot select active provider for deletion

          return (
            <div
              key={provider.id}
              className={`
              border border-gray-200 rounded-lg p-4 transition-all hover:border-gray-300
              ${isEnabled ? "bg-gray-50 border-gray-300" : "bg-white"}
            `}
            >
              <div className="flex items-center gap-3">
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.has(provider.id)}
                  onChange={() => handleSelectToggle(provider.id)}
                  disabled={isProtected}
                  className={`h-4 w-4 rounded border-gray-300 ${
                    isProtected ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  aria-label={`Select ${provider.name}`}
                />

                {/* Content */}
                <div className="flex items-center justify-between flex-1">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${getProviderColor(provider.provider_type)}`}
                    >
                      <span className="text-lg">
                        {getProviderIcon(provider.provider_type)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-gray-900">
                          {provider.name}
                        </h4>
                        {isActive && (
                          <Badge
                            variant="outline"
                            className="text-xs text-orange-600 border-orange-200"
                          >
                            Active
                          </Badge>
                        )}
                        {isEnabled && hasApiKey && (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        )}
                        {isEnabled && !hasApiKey && (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <p className="text-sm text-gray-500">{provider.model}</p>
                      {provider.description && (
                        <p className="text-xs text-gray-400 mt-1">
                          {provider.description}
                        </p>
                      )}
                      {isEnabled && (
                        <div className="flex items-center gap-2 mt-2">
                          <Badge
                            variant={hasApiKey ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {hasApiKey ? "Configured" : "Setup required"}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {isEnabled && provider.api_key && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            toast({
                              title: "Testing provider...",
                              description: `Testing ${provider.name} connection`,
                            });

                            // Use provider.id directly (supports custom providers like 'gemini-2.0')
                            const result =
                              await aiProvidersTableService.testConnection(
                                provider.id,
                              );

                            if (!result.success) {
                              throw new Error(result.error || "Test failed");
                            }

                            toast({
                              title: result.data?.success
                                ? "Test Successful"
                                : "Test Failed",
                              description:
                                result.data?.message ||
                                "Connection test completed",
                              variant: result.data?.success
                                ? "default"
                                : "destructive",
                            });
                          } catch (error) {
                            toast({
                              title: "Test Error",
                              description:
                                error instanceof Error
                                  ? error.message
                                  : "Unknown error",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        <TestTube className="h-4 w-4 mr-1" />
                        Kiểm tra kết nối
                      </Button>
                    )}
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(checked) =>
                        handleProviderToggle(provider.id, checked)
                      }
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-gray-500 hover:text-gray-700"
                      onClick={() => handleConfigureProvider(provider)}
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProviders.length === 0 && providers.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>Không tìm thấy provider nào phù hợp với bộ lọc</p>
        </div>
      )}

      {providers.length === 0 && (
        <div className="text-center py-12">
          <div className="space-y-4">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
              <Brain className="w-8 h-8 text-gray-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No AI Providers Configured
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Initialize default AI providers (Gemini, OpenAI, Claude) to get
                started.
              </p>
              <Button onClick={handleInitializeProviders} size="lg">
                <Plus className="h-4 w-4 mr-2" />
                Initialize Providers
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configure {formData.name}</DialogTitle>
            <DialogDescription>
              Enter your API credentials and configuration
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key *</Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showApiKey ? "text" : "password"}
                  placeholder="Enter API key"
                  value={formData.apiKey}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label={showApiKey ? "Hide API key" : "Show API key"}
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                placeholder="e.g., gemini-1.5-pro, gpt-4"
                value={formData.model}
                onChange={(e) =>
                  setFormData({ ...formData, model: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature</Label>
                <Input
                  id="temperature"
                  type="number"
                  min="0"
                  max="2"
                  step="0.1"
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
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  min="100"
                  max="10000"
                  step="100"
                  value={formData.maxTokens}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxTokens: parseInt(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfigDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveConfig}>Save Configuration</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Provider Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New AI Provider</DialogTitle>
            <DialogDescription>
              Create a new AI provider configuration. Provider ID should be
              lowercase alphanumeric.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newProviderId">
                Provider ID <span className="text-red-500">*</span>
              </Label>
              <Input
                id="newProviderId"
                placeholder="e.g., gemini-custom, my-openai"
                value={formData.providerId}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    providerId: e.target.value.toLowerCase(),
                  })
                }
              />
              <p className="text-xs text-muted-foreground">
                Lowercase letters, numbers, hyphens, and underscores only
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newProviderType">
                Provider Type <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.providerType}
                onValueChange={(value) =>
                  setFormData({ ...formData, providerType: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select provider type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="google">Google (Gemini)</SelectItem>
                  <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                  <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                  <SelectItem value="custom">Custom Provider</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newName">Display Name (Optional)</Label>
              <Input
                id="newName"
                placeholder="e.g., My Custom Gemini"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newApiKey">
                API Key <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="newApiKey"
                  type={showApiKey ? "text" : "password"}
                  placeholder="Your API key (will be encrypted)"
                  value={formData.apiKey}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label={showApiKey ? "Hide API key" : "Show API key"}
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newModel">
                Model <span className="text-red-500">*</span>
              </Label>
              <Input
                id="newModel"
                placeholder="e.g., gemini-2.0-flash-exp, gpt-4o"
                value={formData.model}
                onChange={(e) =>
                  setFormData({ ...formData, model: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newEndpoint">API Endpoint (Optional)</Label>
              <Input
                id="newEndpoint"
                placeholder="e.g., https://api.example.com/v1"
                value={formData.endpoint}
                onChange={(e) =>
                  setFormData({ ...formData, endpoint: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newTemperature">Temperature</Label>
                <Input
                  id="newTemperature"
                  type="number"
                  min="0"
                  max="2"
                  step="0.1"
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
                <Label htmlFor="newMaxTokens">Max Tokens</Label>
                <Input
                  id="newMaxTokens"
                  type="number"
                  min="100"
                  max="100000"
                  step="100"
                  value={formData.maxTokens}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxTokens: parseInt(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateProvider}>Create Provider</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
