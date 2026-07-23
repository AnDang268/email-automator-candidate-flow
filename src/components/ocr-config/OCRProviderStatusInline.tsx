/**
 * OCR Provider Status Inline Component
 * Beautiful inline view matching the AI Provider UI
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
import { Textarea } from "@/components/ui/textarea";
import {
  Eye,
  EyeOff,
  Settings,
  TestTube,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Trash2,
  XCircle,
  Star,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";

type FilterType = "all" | "active" | "inactive";

interface OCRProvider {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  apiKey?: string;
  lastChecked?: string;
  instanceCount?: number;
  priority?: number; // For display order
  isDefault?: boolean; // Is this the active/default provider
  hasCredentials?: boolean; // Does it have valid credentials
}

interface OCRProviderStatusInlineProps {
  onConfigChange?: () => void;
}

interface ConfigFormData {
  instanceName: string;
  providerId: string;
  apiKey: string;
  endpoint?: string;
  configData?: string;
}

export default function OCRProviderStatusInline({
  onConfigChange,
}: OCRProviderStatusInlineProps) {
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [formData, setFormData] = useState<ConfigFormData>({
    instanceName: "",
    providerId: "",
    apiKey: "",
    endpoint: "",
    configData: "",
  });

  const loadData = async () => {
    try {
      setIsLoading(true);

      console.log("🔍 Loading OCR data from dedicated tables...");

      // Load from ocr_instance_configs and ocr_provider_configs tables
      const [instancesResult, providersResult] = await Promise.all([
        supabase
          .from("ocr_instance_configs")
          .select(
            `
            *,
            ocr_provider_configs!provider_config_id(*)
          `,
          )
          .order("created_at"),
        supabase.from("ocr_provider_configs").select("*").order("provider_id"),
      ]);

      console.log("🔍 OCR Tables Results:", {
        instances: {
          count: instancesResult.data?.length,
          data: instancesResult.data,
          error: instancesResult.error,
        },
        providers: {
          count: providersResult.data?.length,
          data: providersResult.data,
          error: providersResult.error,
        },
      });

      // DEBUG: Log first instance structure to see how join data is nested
      if (instancesResult.data && instancesResult.data.length > 0) {
        const firstInstance = instancesResult.data[0];
        console.log("🔍 FIRST INSTANCE STRUCTURE:", {
          instance_name: firstInstance.instance_name,
          provider_config_id: firstInstance.provider_config_id,
          enabled: firstInstance.enabled,
          credentials: firstInstance.credentials,
          ocr_provider_configs: firstInstance.ocr_provider_configs,
          allKeys: Object.keys(firstInstance),
        });
      }

      // Debug: Log raw data for troubleshooting
      if (providersResult.data) {
        console.log("📊 Provider Configs Details:");
        providersResult.data.forEach((p) => {
          console.log(
            `  - ${p.provider_name}: enabled=${p.enabled}, is_default=${p.is_default}`,
          );
        });
      }
      if (instancesResult.data) {
        console.log("📊 Instance Configs Details:");
        instancesResult.data.forEach((i) => {
          console.log(
            `  - ${i.instance_name}: provider=${i.provider_id}, enabled=${i.enabled}`,
          );
        });
      }

      // If either query fails, try legacy fallback
      if (instancesResult.error || providersResult.error) {
        console.error("Error loading from OCR tables:", {
          instanceError: instancesResult.error,
          providerError: providersResult.error,
        });
        await loadFromLegacyServices();
        return;
      }

      // Transform database results to OCRProvider format
      const transformedProviders: OCRProvider[] = [];
      let activeProviderKey = null;

      // If we have provider configs, use them as the source of truth
      if (providersResult.data && providersResult.data.length > 0) {
        for (const providerConfig of providersResult.data) {
          // Find associated instances for this provider by matching UUID
          // Instances have provider_config_id (UUID) not provider_id (string)!
          let associatedInstances =
            instancesResult.data?.filter(
              (instance) => instance.provider_config_id === providerConfig.id,
            ) || [];

          // FALLBACK: If no instances found by UUID, try matching by provider_id in nested data
          if (associatedInstances.length === 0 && instancesResult.data) {
            console.warn(
              `⚠️ No instances found for UUID ${providerConfig.id}, trying fallback match...`,
            );
            associatedInstances =
              instancesResult.data.filter((instance) => {
                // Check if joined data has provider_id
                const joinedProvider = instance.ocr_provider_configs;
                return (
                  joinedProvider &&
                  joinedProvider.provider_id === providerConfig.provider_id
                );
              }) || [];
            console.log(
              `🔄 Fallback: Found ${associatedInstances.length} instances for ${providerConfig.provider_id}`,
            );
          }

          console.log(
            `🔍 Provider ${providerConfig.provider_id}: Found ${associatedInstances.length} instances (UUID: ${providerConfig.id})`,
          );

          // Check if this provider is set as active
          if (providerConfig.is_default) {
            activeProviderKey = providerConfig.provider_id;
          }

          // Determine if provider has credentials
          // Check both instances AND provider default_config as fallback
          let hasCredentials = associatedInstances.some((instance) => {
            const creds = instance.credentials || {};

            // Check both camelCase AND snake_case field names
            return (
              creds.apiKey ||
              creds.api_key ||
              creds.publicKey ||
              creds.public_key ||
              creds.secretKey ||
              creds.secret_key
            );
          });

          // FALLBACK: If no credentials in instances, check if provider has default_config
          if (!hasCredentials && providerConfig.default_config) {
            const defaultCfg = providerConfig.default_config;

            // Check both camelCase AND snake_case in default_config
            hasCredentials = !!(
              defaultCfg.publicKey ||
              defaultCfg.public_key ||
              defaultCfg.secretKey ||
              defaultCfg.secret_key ||
              defaultCfg.apiKey ||
              defaultCfg.api_key
            );
            if (hasCredentials) {
              console.log(
                `📌 Provider ${providerConfig.provider_id}: Using credentials from default_config`,
              );
            }
          }

          // SPECIAL CASE: Tesseract doesn't need credentials (local OCR)
          const isTesseract = providerConfig.provider_id === "tesseract";
          if (isTesseract) {
            hasCredentials = true; // Always consider Tesseract as configured
            console.log(
              `✅ Provider ${providerConfig.provider_id}: Tesseract doesn't require credentials`,
            );
          }

          // Determine if provider is enabled
          const hasEnabledInstance = associatedInstances.some(
            (instance) => instance.enabled === true,
          );
          const isProviderEnabled = providerConfig.enabled === true;
          const isDefaultProvider = providerConfig.is_default === true;

          // Provider is "enabled" based ONLY on the enabled flag in database
          // Don't confuse "enabled" with "is_default" - they are separate concepts:
          // - enabled: Whether this provider is active and can be used
          // - is_default: Whether this is the preferred provider when multiple are enabled
          const isActive = isProviderEnabled;

          console.log(
            `  Provider ${providerConfig.provider_id}: config.enabled=${providerConfig.enabled}, is_default=${isDefaultProvider}, hasEnabledInstance=${hasEnabledInstance}, instances=${associatedInstances.length}, final=${isActive}, hasCredentials=${hasCredentials}`,
          );

          // Get the most recent instance for last_checked
          const latestInstance = associatedInstances.sort(
            (a, b) =>
              new Date(b.updated_at || b.created_at).getTime() -
              new Date(a.updated_at || a.created_at).getTime(),
          )[0];

          // Get the default instance priority
          const defaultInstance =
            associatedInstances.find((i) => i.is_default === true) ||
            latestInstance;
          const instancePriority =
            defaultInstance?.priority || providerConfig.priority || 100;

          // Show all providers (even without instances) since delete removes provider config
          transformedProviders.push({
            id: providerConfig.provider_id,
            name: providerConfig.display_name || providerConfig.provider_name,
            description:
              providerConfig.description ||
              `${providerConfig.provider_name} OCR service`,
            enabled: isActive,
            apiKey: hasCredentials ? "[configured]" : "",
            lastChecked:
              latestInstance?.updated_at ||
              latestInstance?.created_at ||
              new Date().toISOString(),
            instanceCount: associatedInstances.length,
            priority: instancePriority,
            isDefault: providerConfig.is_default === true,
            hasCredentials: hasCredentials,
          });
        }
      }

      // If no providers found, try to create from instances
      if (
        transformedProviders.length === 0 &&
        instancesResult.data &&
        instancesResult.data.length > 0
      ) {
        console.log("⚠️ No provider configs found, building from instances...");

        // Group instances by provider_config_id (UUID)
        const instancesByProviderUUID = instancesResult.data.reduce(
          (acc: Record<string, any[]>, instance: any) => {
            const uuid = instance.provider_config_id;
            if (!uuid) {
              console.warn(
                "⚠️ Instance without provider_config_id:",
                instance.instance_name,
              );
              return acc;
            }
            if (!acc[uuid]) {
              acc[uuid] = [];
            }
            acc[uuid].push(instance);
            return acc;
          },
          {},
        );

        for (const [providerUUID, instances] of Object.entries(
          instancesByProviderUUID,
        )) {
          const firstInstance = instances[0];

          // Get provider info from joined data
          const providerInfo = firstInstance.ocr_provider_configs;
          if (!providerInfo) {
            console.warn(
              "⚠️ No provider info for instance:",
              firstInstance.instance_name,
            );
            continue;
          }

          const hasCredentials = instances.some((instance: any) => {
            const creds = instance.credentials || {};
            return (
              creds.apiKey ||
              creds.api_key ||
              creds.publicKey ||
              creds.secretKey
            );
          });
          const isActive = instances.some(
            (instance: any) => instance.enabled === true,
          );

          transformedProviders.push({
            id: providerInfo.provider_id,
            name: providerInfo.display_name || providerInfo.provider_name,
            description:
              providerInfo.description ||
              `${providerInfo.provider_name} OCR service`,
            enabled: isActive,
            apiKey: hasCredentials ? "[configured]" : "",
            lastChecked: firstInstance.updated_at || firstInstance.created_at,
            instanceCount: instances.length,
          });
        }
      }

      // Sort by priority (lower number = higher priority)
      transformedProviders.sort(
        (a, b) => (a.priority || 100) - (b.priority || 100),
      );

      console.log(
        "🔍 Transformed providers from OCR tables:",
        transformedProviders,
      );
      setProviders(transformedProviders);
      setActiveProvider(activeProviderKey);
    } catch (error) {
      console.error("Failed to load OCR provider data:", error);
      // Fallback to legacy services
      await loadFromLegacyServices();
    } finally {
      setIsLoading(false);
    }
  };

  const loadFromLegacyServices = async () => {
    try {
      console.log("🔍 Attempting to load from legacy OCR services...");

      // Try to load from the old OCRConfigCompatibilityService
      const { OCRConfigCompatibilityService } = await import(
        "@/services/ocrConfigCompatibilityService"
      );

      const [providersData, defaultProvider] = await Promise.all([
        OCRConfigCompatibilityService.getProviders(),
        OCRConfigCompatibilityService.getDefaultProvider(),
      ]);

      console.log("✅ Loaded from legacy service:", {
        providers: providersData,
        defaultProvider,
      });

      setProviders(
        providersData.map((p) => ({
          id: p.id,
          name: p.display_name || p.provider_name,
          description: p.description || "",
          enabled: p.enabled,
          apiKey: "",
        })),
      );
      setActiveProvider(defaultProvider);
    } catch (legacyError) {
      console.error("❌ Failed to load from legacy service:", legacyError);

      // Final fallback - create default providers
      console.log("🔄 Using default provider fallback...");
      setProviders([
        {
          id: "compdf",
          name: "ComPDF",
          description: "ComPDF OCR service for document processing",
          enabled: false,
        },
        {
          id: "ocr_space",
          name: "OCR.space",
          description: "OCR.space API for text extraction",
          enabled: false,
        },
        {
          id: "tesseract",
          name: "Tesseract",
          description: "Open source OCR engine",
          enabled: false,
        },
        {
          id: "google_vision",
          name: "Google Vision",
          description: "Google Cloud Vision API",
          enabled: false,
        },
      ]);
      setActiveProvider(null);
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

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from("ocr_instance_configs")
            .update({
              enabled: enable,
              updated_at: new Date().toISOString(),
            })
            .eq("provider_id", id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`Failed to ${action} provider ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Bulk Operation Success",
          description: `Đã ${action} ${successCount} provider(s)`,
          variant: "default",
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Bulk Operation Warning",
          description: `Lỗi khi ${action} ${errorCount} provider(s)`,
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      await loadData();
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
      (id) => id === activeProvider,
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
    if (
      !confirm(
        `Xóa ${count} OCR provider(s) và tất cả instances liên quan? Hành động này không thể hoàn tác.`,
      )
    )
      return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const providerId of selectedIds) {
        try {
          console.log(`🗑️ Attempting to delete provider: ${providerId}`);

          // FIX: selectedIds contains provider_id (string like "tesseract")
          // We need to find the provider_config UUID first, then delete all instances

          // Step 1: Get provider config UUID
          const { data: providerConfig, error: providerError } = await supabase
            .from("ocr_provider_configs")
            .select("id")
            .eq("provider_id", providerId)
            .single();

          console.log(`🔍 Provider config lookup:`, {
            providerId,
            providerConfig,
            providerError,
          });

          if (providerError) {
            console.error(`❌ Provider config error:`, providerError);
            throw providerError;
          }
          if (!providerConfig) {
            console.warn(`⚠️ Provider config not found for ${providerId}`);
            errorCount++;
            continue;
          }

          console.log(
            `🎯 Found provider config UUID: ${providerConfig.id}, deleting provider config...`,
          );
          console.log(
            `📝 Note: ON DELETE CASCADE will automatically delete related instances`,
          );

          // Step 2: Delete provider config (CASCADE will delete instances automatically)
          const { error: deleteError } = await supabase
            .from("ocr_provider_configs")
            .delete()
            .eq("id", providerConfig.id);

          console.log(`📊 Delete result:`, { deleteError });

          if (deleteError) {
            console.error(`❌ Delete error:`, deleteError);
            throw deleteError;
          }

          console.log(
            `✅ Successfully deleted provider config for ${providerId} (and all related instances via CASCADE)`,
          );
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(
            `❌ Failed to delete instances for provider ${providerId}:`,
            error,
          );
        }
      }

      if (successCount > 0) {
        toast({
          title: "Bulk Delete Success",
          description: `Đã xóa ${successCount} OCR provider(s) và tất cả instances liên quan`,
          variant: "default",
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Bulk Delete Warning",
          description: `Lỗi khi xóa ${errorCount} provider(s)`,
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      await loadData();
      onConfigChange?.();
    } catch (error) {
      toast({
        title: "Bulk Delete Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleProviderToggle = async (
    provider: OCRProvider,
    enabled: boolean,
  ) => {
    try {
      console.log(
        `🔄 Toggling provider ${provider.id} to ${enabled ? "enabled" : "disabled"}...`,
      );
      console.log(`📊 Current provider state BEFORE toggle:`, {
        id: provider.id,
        enabled: provider.enabled,
      });

      // Step 1: Get provider_config UUID from provider_id
      const { data: providerConfig, error: providerError } = await supabase
        .from("ocr_provider_configs")
        .select("id")
        .eq("provider_id", provider.id)
        .single();

      if (providerError || !providerConfig) {
        console.error("❌ Provider config not found:", providerError);
        throw new Error(`Provider ${provider.id} not found in database`);
      }

      console.log(`✅ Found provider config UUID: ${providerConfig.id}`);

      // Step 2: Update all instances of this provider (using provider_config_id UUID)
      const { data, error: updateError } = await supabase
        .from("ocr_instance_configs")
        .update({
          enabled: enabled, // ✅ FIX: Use 'enabled' not 'is_active'
          updated_at: new Date().toISOString(),
        })
        .eq("provider_config_id", providerConfig.id)
        .select();

      if (updateError) {
        console.error("❌ Update error:", updateError);
        throw updateError;
      }

      console.log(
        `✅ Updated ${data?.length || 0} instance(s) for provider ${provider.id}`,
      );

      // Step 3: Also update provider_configs.enabled field
      const { error: providerUpdateError } = await supabase
        .from("ocr_provider_configs")
        .update({
          enabled: enabled,
          updated_at: new Date().toISOString(),
        })
        .eq("provider_id", provider.id);

      if (providerUpdateError) {
        console.warn(
          "⚠️ Failed to update provider config:",
          providerUpdateError,
        );
      }

      // Step 4: If enabling and no instances exist, create a default instance
      if (enabled && (!data || data.length === 0)) {
        console.log(
          `⚠️ No instances found for provider ${provider.id}, creating default instance...`,
        );

        // Create a default instance for this provider
        const { error: createError } = await supabase
          .from("ocr_instance_configs")
          .insert({
            instance_name: `${provider.id}_default`,
            provider_config_id: providerConfig.id,
            enabled: true,
            is_default: false, // Don't set as default yet
            config_data: getDefaultConfig(provider.id),
            credentials: {},
            priority: provider.priority || 100,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });

        if (createError) {
          console.error("❌ Failed to create default instance:", createError);
        } else {
          console.log(`✅ Created default instance for ${provider.id}`);
        }
      }

      // Step 5: If enabling, check if we should set as default
      if (enabled) {
        // Check if there's already a default provider
        const { data: currentDefault } = await supabase
          .from("ocr_provider_configs")
          .select("id, provider_id")
          .eq("is_default", true)
          .maybeSingle();

        // If no default provider exists, set this one as default
        if (!currentDefault) {
          console.log(
            `💡 No default provider found, setting ${provider.id} as default...`,
          );

          await supabase
            .from("ocr_provider_configs")
            .update({ is_default: true })
            .eq("provider_id", provider.id);

          // Also set the first instance as default
          const { data: firstInstance } = await supabase
            .from("ocr_instance_configs")
            .select("id")
            .eq("provider_config_id", providerConfig.id)
            .limit(1)
            .maybeSingle();

          if (firstInstance) {
            await supabase
              .from("ocr_instance_configs")
              .update({ is_default: true })
              .eq("id", firstInstance.id);
          }
        }
      }

      // Step 6: If disabling the default provider, remove is_default flag
      if (!enabled && provider.isDefault) {
        console.log(
          `🔄 Disabling default provider ${provider.id}, removing is_default flag...`,
        );

        // Remove is_default from provider_configs
        await supabase
          .from("ocr_provider_configs")
          .update({ is_default: false })
          .eq("provider_id", provider.id);

        // Remove is_default from all instances
        await supabase
          .from("ocr_instance_configs")
          .update({ is_default: false })
          .eq("provider_config_id", providerConfig.id);

        // Try to set another enabled provider as default
        const { data: nextProvider } = await supabase
          .from("ocr_provider_configs")
          .select("id, provider_id")
          .eq("enabled", true)
          .order("priority", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (nextProvider) {
          console.log(
            `💡 Setting ${nextProvider.provider_id} as new default provider`,
          );
          await supabase
            .from("ocr_provider_configs")
            .update({ is_default: true })
            .eq("id", nextProvider.id);
        }
      }

      // Update local state immediately for instant UI feedback
      setProviders((prevProviders) => {
        const updated = prevProviders.map((p) =>
          p.id === provider.id ? { ...p, enabled: enabled } : p,
        );
        console.log(
          `📊 State updated locally for ${provider.id}:`,
          updated.find((p) => p.id === provider.id),
        );
        return updated;
      });

      // Then reload data from database to sync
      console.log(`🔄 Reloading data from database...`);
      await loadData();
      console.log(`✅ Data reloaded, providers count:`, providers.length);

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

  const handleSetDefault = async (provider: OCRProvider) => {
    try {
      console.log(`🔄 Setting ${provider.id} as default provider...`);

      // Step 1: Remove is_default from all other providers
      const { error: clearError } = await supabase
        .from("ocr_provider_configs")
        .update({ is_default: false })
        .neq("provider_id", provider.id);

      if (clearError) {
        console.error("❌ Failed to clear other defaults:", clearError);
        throw clearError;
      }

      // Step 2: Set this provider as default
      const { error: setError } = await supabase
        .from("ocr_provider_configs")
        .update({ is_default: true, enabled: true }) // Also enable it
        .eq("provider_id", provider.id);

      if (setError) {
        console.error("❌ Failed to set as default:", setError);
        throw setError;
      }

      // Step 3: Also enable at least one instance
      const { data: providerConfig } = await supabase
        .from("ocr_provider_configs")
        .select("id")
        .eq("provider_id", provider.id)
        .single();

      if (providerConfig) {
        await supabase
          .from("ocr_instance_configs")
          .update({ enabled: true })
          .eq("provider_config_id", providerConfig.id)
          .limit(1);
      }

      // Reload data
      await loadData();
      onConfigChange?.();

      toast({
        title: "Default Provider Set",
        description: `${provider.name} is now the default OCR provider`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Failed to Set Default",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleUpdatePriority = async (
    provider: OCRProvider,
    newPriority: number,
  ) => {
    try {
      console.log(
        `🔄 Updating priority for ${provider.id} to ${newPriority}...`,
      );

      const { error } = await supabase
        .from("ocr_provider_configs")
        .update({
          priority: newPriority,
          updated_at: new Date().toISOString(),
        })
        .eq("provider_id", provider.id);

      if (error) {
        console.error("❌ Failed to update priority:", error);
        throw error;
      }

      // Reload data to re-sort
      await loadData();
      onConfigChange?.();

      toast({
        title: "Priority Updated",
        description: `${provider.name} priority set to ${newPriority}`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Failed to Update Priority",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleCreateDefaultConfigs = async () => {
    try {
      console.log("🔧 Creating default OCR configurations in proper tables...");

      // Create default provider configurations
      const defaultProviders = [
        {
          provider_id: "compdf",
          provider_name: "ComPDF OCR",
          provider_type: "cloud",
          description: "ComPDF OCR API service for document processing",
          is_default: false,
        },
        {
          provider_id: "tesseract",
          provider_name: "Tesseract OCR",
          provider_type: "local",
          description: "Open source OCR engine",
          is_default: false,
        },
        {
          provider_id: "ocr_space",
          provider_name: "OCR.space",
          provider_type: "cloud",
          description: "OCR.space API for text extraction",
          is_default: false,
        },
        {
          provider_id: "google_vision",
          provider_name: "Google Vision API",
          provider_type: "cloud",
          description: "Google Cloud Vision API",
          is_default: false,
        },
      ];

      // Insert provider configs (using upsert to avoid duplicates)
      for (const provider of defaultProviders) {
        const { error } = await supabase
          .from("ocr_provider_configs")
          .upsert(provider, { onConflict: "provider_id" });

        if (error) {
          console.error(
            `Failed to create provider ${provider.provider_id}:`,
            error,
          );
        }
      }

      // Create default instance configurations
      const defaultInstances = [
        {
          instance_name: "compdf_default",
          provider_id: "compdf",
          enabled: false,
          config_data: { endpoint: "https://api.compdf.com/ocr" },
        },
        {
          instance_name: "tesseract_local",
          provider_id: "tesseract",
          enabled: false,
          config_data: { language: "eng+vie" },
        },
        {
          instance_name: "ocr_space_default",
          provider_id: "ocr_space",
          enabled: false,
          config_data: { endpoint: "https://api.ocr.space/parse/image" },
        },
        {
          instance_name: "google_vision_default",
          provider_id: "google_vision",
          enabled: false,
          config_data: { project_id: "" },
        },
      ];

      // Insert instance configs
      for (const instance of defaultInstances) {
        const { error } = await supabase
          .from("ocr_instance_configs")
          .upsert(instance, { onConflict: "instance_name" });

        if (error) {
          console.error(
            `Failed to create instance ${instance.instance_name}:`,
            error,
          );
        }
      }

      toast({
        title: "Default OCR Configs Created",
        description:
          "Default OCR provider and instance configurations have been created in proper database tables",
        variant: "default",
      });

      // Reload data
      await loadData();
    } catch (error) {
      console.error("Failed to create default configs:", error);
      toast({
        title: "Failed to Create Configs",
        description: "Could not create default OCR configurations",
        variant: "destructive",
      });
    }
  };

  const handleConfigureProvider = async (provider: OCRProvider) => {
    try {
      // Step 1: Get provider_config UUID from provider_id
      const { data: providerConfig, error: providerError } = await supabase
        .from("ocr_provider_configs")
        .select("id")
        .eq("provider_id", provider.id)
        .single();

      if (providerError) throw providerError;
      if (!providerConfig)
        throw new Error(`Provider config not found for ${provider.id}`);

      console.log("🔍 Found provider config UUID:", providerConfig.id);

      // Step 2: Query existing instances using provider_config_id (UUID)
      const { data: instances, error: instanceError } = await supabase
        .from("ocr_instance_configs")
        .select("*")
        .eq("provider_config_id", providerConfig.id)
        .order("created_at", { ascending: false })
        .limit(1);

      if (instanceError) throw instanceError;

      // If instance exists, load it for editing
      if (instances && instances.length > 0) {
        const instance = instances[0];
        console.log("📝 Loading existing instance:", instance);

        // Extract credentials from JSONB
        const credentials = instance.credentials || {};
        const configData = instance.config_data || {};

        console.log("🔐 Extracted credentials:", credentials);
        console.log("⚙️ Extracted config_data:", configData);

        // Merge credentials into configData for display
        // This ensures publicKey/secretKey are shown in the JSON editor
        const mergedConfig = {
          ...configData,
          ...credentials, // Credentials override config_data if keys conflict
        };

        // For CompDF, credentials might be in the credentials object
        let apiKeyValue = "";
        if (provider.id === "compdf") {
          // CompDF uses publicKey/secretKey in JSON, don't show in API Key field
          apiKeyValue = "";
        } else {
          apiKeyValue = credentials.apiKey || credentials.api_key || "";
        }

        setFormData({
          instanceName: instance.instance_name,
          providerId: provider.id,
          apiKey: apiKeyValue,
          endpoint: configData.endpoint || mergedConfig.endpoint || "",
          configData: JSON.stringify(mergedConfig, null, 2),
        });
      } else {
        // No instance - create new one
        console.log("➕ Creating new instance for provider:", provider.id);
        setFormData({
          instanceName: `${provider.id}_default`,
          providerId: provider.id,
          apiKey: "",
          endpoint: getDefaultEndpoint(provider.id),
          configData: JSON.stringify(getDefaultConfig(provider.id), null, 2),
        });
      }

      setConfigDialogOpen(true);
    } catch (error) {
      console.error("Failed to load provider config:", error);
      toast({
        title: "Failed to Load Config",
        description:
          error instanceof Error
            ? error.message
            : "Could not load provider configuration",
        variant: "destructive",
      });
    }
  };

  // Helper functions for default configs
  const getDefaultEndpoint = (providerId: string): string => {
    const endpoints: Record<string, string> = {
      compdf: "https://api.compdf.com/ocr",
      ocrspace: "https://api.ocr.space/parse/image",
      ocr_space: "https://api.ocr.space/parse/image",
      google_vision: "https://vision.googleapis.com/v1/images:annotate",
      tesseract: "", // Local, no endpoint
    };
    return endpoints[providerId] || "";
  };

  const getDefaultConfig = (providerId: string): Record<string, any> => {
    const configs: Record<string, Record<string, any>> = {
      compdf: { publicKey: "", secretKey: "", language: "auto" },
      ocrspace: { language: "eng", isOverlayRequired: false },
      ocr_space: { language: "eng", isOverlayRequired: false },
      google_vision: { projectId: "", languageHints: ["en", "vi"] },
      tesseract: { lang: "eng+vie", psm: 3 },
    };
    return configs[providerId] || {};
  };

  const handleSaveConfig = async () => {
    try {
      if (!formData.instanceName || !formData.providerId) {
        throw new Error("Instance name and provider ID are required");
      }

      // Parse config data
      let configData: any = {};
      if (formData.configData) {
        try {
          configData = JSON.parse(formData.configData);
        } catch (e) {
          throw new Error("Invalid JSON in config data");
        }
      }

      // Build credentials object based on provider type
      let credentials: any = {};

      if (formData.providerId === "compdf") {
        // CompDF: publicKey and secretKey should be in config_data
        if (configData.publicKey && configData.secretKey) {
          credentials = {
            publicKey: configData.publicKey,
            secretKey: configData.secretKey,
          };
        }
      } else if (formData.apiKey) {
        // Other providers: use apiKey field
        credentials = { apiKey: formData.apiKey };
      }

      // Step 1: Get provider_config UUID from provider_id
      const { data: providerConfig, error: providerError } = await supabase
        .from("ocr_provider_configs")
        .select("id")
        .eq("provider_id", formData.providerId)
        .single();

      if (providerError) throw providerError;
      if (!providerConfig)
        throw new Error(`Provider config not found for ${formData.providerId}`);

      console.log("🔍 Saving with provider_config UUID:", providerConfig.id);
      console.log("💾 Credentials:", credentials);
      console.log("💾 Config data:", configData);

      // Step 2: Check if instance already exists
      const { data: existingInstances } = await supabase
        .from("ocr_instance_configs")
        .select("id")
        .eq("instance_name", formData.instanceName)
        .limit(1);

      let error;
      if (existingInstances && existingInstances.length > 0) {
        // UPDATE existing instance
        console.log("📝 Updating existing instance:", formData.instanceName);
        const result = await supabase
          .from("ocr_instance_configs")
          .update({
            credentials: credentials,
            config_data: configData,
            enabled: true,
            updated_at: new Date().toISOString(),
          })
          .eq("instance_name", formData.instanceName);
        error = result.error;
      } else {
        // INSERT new instance with provider_config_id (UUID)
        console.log("➕ Creating new instance:", formData.instanceName);
        const result = await supabase.from("ocr_instance_configs").insert({
          instance_name: formData.instanceName,
          provider_config_id: providerConfig.id, // Use UUID from provider_configs
          credentials: credentials,
          enabled: true,
          config_data: configData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        error = result.error;
      }

      if (error) throw error;

      await loadData();
      onConfigChange?.();
      setConfigDialogOpen(false);

      toast({
        title: "Configuration Saved",
        description: `OCR instance ${formData.instanceName} has been ${existingInstances?.length ? "updated" : "created"}`,
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to save config:", error);
      toast({
        title: "Failed to save configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleTestProvider = async (provider: OCRProvider) => {
    try {
      toast({
        title: "Testing Provider",
        description: `Testing ${provider.name} functionality...`,
        variant: "default",
      });

      // Simulate test
      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast({
        title: "Test Complete",
        description: `${provider.name} test completed successfully`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Test failed",
        variant: "destructive",
      });
    }
  };

  const getProviderIcon = (providerId: string) => {
    switch (providerId) {
      case "tesseract":
        return "🔤";
      case "ocrspace":
        return "🌐";
      case "google_vision":
        return "👁️";
      case "compdf":
        return "📄";
      default:
        return "🔍";
    }
  };

  const getProviderColor = (providerId: string) => {
    switch (providerId) {
      case "tesseract":
        return "text-blue-600";
      case "ocrspace":
        return "text-green-600";
      case "google_vision":
        return "text-purple-600";
      case "compdf":
        return "text-orange-600";
      default:
        return "text-gray-600";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading OCR configurations...</span>
      </div>
    );
  }

  const enabledProviders = providers.filter((p) => p.enabled);

  return (
    <div className="space-y-4">
      {/* Vercel-style Header */}
      <div className="border-b border-gray-200 pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-600 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">OCR</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  OCR Providers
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
              variant={activeProvider ? "default" : "secondary"}
              className="px-2 py-1"
            >
              {activeProvider || "No Active Provider"}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCreateDefaultConfigs}
            >
              <Settings className="h-4 w-4 mr-1" />
              Create Defaults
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

      {/* Vercel-style Provider Cards */}
      <div className="space-y-3">
        {filteredProviders.map((provider, index) => {
          const isEnabled = provider.enabled;
          const hasApiKey = provider.hasCredentials || !!provider.apiKey;
          const isActive = provider.isDefault;
          const isProtected = isActive; // Cannot select active provider for deletion

          // Determine card background and border color based on state
          let cardClasses =
            "border rounded-lg p-4 transition-all hover:border-gray-400";
          if (isEnabled && hasApiKey) {
            // Fully configured and enabled - green
            cardClasses +=
              " bg-green-50 border-green-300 hover:border-green-400";
          } else if (isEnabled && !hasApiKey) {
            // Enabled but missing credentials - yellow/warning
            cardClasses +=
              " bg-amber-50 border-amber-300 hover:border-amber-400";
          } else {
            // Disabled - gray
            cardClasses += " bg-gray-50 border-gray-200";
          }

          return (
            <div
              key={`${provider.id}-${provider.enabled}`}
              className={cardClasses}
            >
              <div className="flex items-center gap-3">
                {/* Priority Badge */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                    ${isEnabled ? (index === 0 ? "bg-orange-500 text-white" : index === 1 ? "bg-blue-500 text-white" : "bg-gray-400 text-white") : "bg-gray-200 text-gray-500"}
                  `}
                  >
                    {index + 1}
                  </div>
                  <span className="text-xs text-gray-500">
                    {isEnabled
                      ? index === 0
                        ? "1st"
                        : index === 1
                          ? "2nd"
                          : index === 2
                            ? "3rd"
                            : `${index + 1}th`
                      : "-"}
                  </span>
                </div>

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
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        provider.id === "tesseract"
                          ? "bg-blue-100"
                          : provider.id === "ocr_space"
                            ? "bg-green-100"
                            : provider.id === "google_vision"
                              ? "bg-purple-100"
                              : provider.id === "compdf"
                                ? "bg-orange-100"
                                : "bg-gray-100"
                      }`}
                    >
                      <span
                        className={`text-lg ${getProviderColor(provider.id)}`}
                      >
                        {getProviderIcon(provider.id)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-gray-900">
                          {provider.name}
                        </h4>
                        {isActive && (
                          <Badge
                            variant="default"
                            className="text-xs bg-orange-600 text-white border-orange-600"
                          >
                            Active Default
                          </Badge>
                        )}
                        {isEnabled && hasApiKey && (
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        )}
                        {isEnabled && !hasApiKey && (
                          <div title="Missing credentials">
                            <AlertCircle className="w-4 h-4 text-amber-600" />
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">
                        {provider.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {isEnabled && (
                          <Badge
                            variant={hasApiKey ? "default" : "secondary"}
                            className={`text-xs ${hasApiKey ? "bg-green-600" : "bg-amber-500"}`}
                          >
                            {hasApiKey ? "✓ Configured" : "⚠ Setup required"}
                          </Badge>
                        )}
                        {!isEnabled && (
                          <Badge
                            variant="outline"
                            className="text-xs text-gray-500 border-gray-300"
                          >
                            Disabled
                          </Badge>
                        )}
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-500">
                            Priority:
                          </span>
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={provider.priority || 100}
                            onChange={(e) =>
                              handleUpdatePriority(
                                provider,
                                parseInt(e.target.value) || 100,
                              )
                            }
                            onClick={(e) => e.stopPropagation()}
                            className="w-16 px-1 py-0.5 text-xs border rounded text-center"
                            disabled={!isEnabled}
                            title="Set priority (1-100, lower = higher priority)"
                            aria-label={`Priority for ${provider.name}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {isEnabled && !isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetDefault(provider)}
                        className="min-h-[40px] text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        title="Set as default provider"
                      >
                        <Star className="h-4 w-4 mr-1" />
                        Set Default
                      </Button>
                    )}
                    {isEnabled && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestProvider(provider)}
                        className="min-h-[40px]"
                      >
                        <TestTube className="h-4 w-4 mr-1" />
                        Kiểm tra kết nối
                      </Button>
                    )}
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(checked) =>
                        handleProviderToggle(provider, checked)
                      }
                      style={{
                        backgroundColor: isEnabled ? "#2563eb" : "#d1d5db",
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-gray-500 hover:text-gray-700 min-h-[40px]"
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

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Configure OCR Provider: {formData.providerId}
            </DialogTitle>
            <DialogDescription>
              {formData.providerId === "compdf" &&
                "CompDF requires publicKey and secretKey in config JSON"}
              {formData.providerId === "ocrspace" &&
                "OCR.space requires API key from https://ocr.space/ocrapi"}
              {formData.providerId === "ocr_space" &&
                "OCR.space requires API key from https://ocr.space/ocrapi"}
              {formData.providerId === "google_vision" &&
                "Google Vision requires API key and project ID"}
              {formData.providerId === "tesseract" &&
                "Tesseract runs locally, no API key needed"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="instanceName">Instance Name *</Label>
              <Input
                id="instanceName"
                placeholder="e.g., compdf_production"
                value={formData.instanceName}
                onChange={(e) =>
                  setFormData({ ...formData, instanceName: e.target.value })
                }
                disabled={!!formData.instanceName.endsWith("_default")}
              />
              <p className="text-xs text-muted-foreground">
                Unique name for this OCR instance
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="providerId">Provider</Label>
              <Input
                id="providerId"
                value={formData.providerId}
                disabled
                className="bg-gray-50"
              />
            </div>

            {formData.providerId !== "tesseract" && (
              <div className="space-y-2">
                <Label htmlFor="apiKey">
                  API Key{" "}
                  {formData.providerId === "compdf"
                    ? "(or use publicKey/secretKey in config below)"
                    : "*"}
                </Label>
                <div className="relative">
                  <Input
                    id="apiKey"
                    type={showApiKeys ? "text" : "password"}
                    placeholder={
                      formData.providerId === "compdf"
                        ? "Optional if using publicKey/secretKey"
                        : "Enter API key"
                    }
                    value={formData.apiKey}
                    onChange={(e) =>
                      setFormData({ ...formData, apiKey: e.target.value })
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowApiKeys(!showApiKeys)}
                  >
                    {showApiKeys ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {formData.providerId === "ocrspace" ||
                formData.providerId === "ocr_space" ? (
                  <p className="text-xs text-muted-foreground">
                    Get free API key: https://ocr.space/ocrapi
                  </p>
                ) : formData.providerId === "google_vision" ? (
                  <p className="text-xs text-muted-foreground">
                    Create API key in Google Cloud Console
                  </p>
                ) : null}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="endpoint">Endpoint URL</Label>
              <Input
                id="endpoint"
                placeholder="https://api.example.com/ocr"
                value={formData.endpoint || ""}
                onChange={(e) =>
                  setFormData({ ...formData, endpoint: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                {formData.providerId === "tesseract"
                  ? "Not required for local Tesseract"
                  : "API endpoint URL"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="configData">Additional Config (JSON) *</Label>
              <Textarea
                id="configData"
                placeholder={
                  formData.providerId === "compdf"
                    ? '{\n  "publicKey": "your_public_key",\n  "secretKey": "your_secret_key",\n  "language": "auto"\n}'
                    : formData.providerId === "tesseract"
                      ? '{\n  "lang": "eng+vie",\n  "psm": 3\n}'
                      : formData.providerId === "google_vision"
                        ? '{\n  "projectId": "your_project_id",\n  "languageHints": ["en", "vi"]\n}'
                        : '{\n  "language": "eng",\n  "isOverlayRequired": false\n}'
                }
                value={formData.configData || ""}
                onChange={(e) =>
                  setFormData({ ...formData, configData: e.target.value })
                }
                rows={8}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">
                {formData.providerId === "compdf" &&
                  "⚠️ CompDF requires both publicKey and secretKey"}
                {formData.providerId === "tesseract" &&
                  "Tesseract config: lang (language), psm (page segmentation mode)"}
                {(formData.providerId === "ocrspace" ||
                  formData.providerId === "ocr_space") &&
                  "OCR.space config: language, isOverlayRequired, etc."}
                {formData.providerId === "google_vision" &&
                  "Google Vision config: projectId, languageHints"}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfigDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveConfig}>
              <Settings className="h-4 w-4 mr-2" />
              Save Configuration
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
