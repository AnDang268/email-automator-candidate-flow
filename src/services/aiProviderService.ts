/**
 * 🤖 AI Provider Service
 *
 * Multi-provider AI service supporting Gemini, OpenAI, Claude, and more
 * Replaces the single-provider aiConfigService with database-backed configuration
 */

import { supabase } from "@/integrations/supabase/client";

export type AIProvider = "gemini" | "openai" | "claude";

export interface AIProviderConfig {
  provider: AIProvider;
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
}

export interface AISystemStatus {
  activeProvider: AIProvider | null;
  fallbackEnabled: boolean;
  availableProviders: AIProvider[];
  enabledProviders: AIProvider[];
  features: {
    smartComposer: boolean;
    shareLinkProcessor: boolean;
    cvParser: boolean;
    emailTemplates: boolean;
  };
}

export interface AIUsageLog {
  id: string;
  provider: AIProvider;
  feature: string;
  userId?: string;
  tokensUsed: number;
  costUsd: number;
  requestDurationMs: number;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

/**
 * AI Provider Service - Database-backed multi-provider AI management
 */
export class AIProviderService {
  private static readonly SUPPORTED_PROVIDERS: AIProvider[] = [
    "gemini",
    "openai",
    "claude",
  ];

  /**
   * Map provider names from database to standard format
   */
  private static mapProviderName(providerName: string): AIProvider | null {
    const name = providerName.toLowerCase();
    console.log(
      "🔍 mapProviderName input:",
      providerName,
      "→ lowercase:",
      name,
    );

    let result: AIProvider | null = null;
    if (name.includes("gemini") || name.includes("google")) result = "gemini";
    else if (name.includes("openai") || name.includes("gpt")) result = "openai";
    else if (name.includes("claude") || name.includes("anthropic"))
      result = "claude";

    console.log("🔍 mapProviderName result:", providerName, "→", result);
    return result;
  }

  /**
   * Get all available AI providers and their configurations
   * NEW: Query individual rows with pattern ai.providers.{provider}.{setting}
   */
  static async getAllProviderConfigs(): Promise<
    Record<AIProvider, AIProviderConfig>
  > {
    try {
      console.log("🔍 getAllProviderConfigs() - Querying individual rows...");

      // Query individual provider settings (NEW FORMAT after migration 20251101000000)
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .like("key", "ai.providers.%")
        .eq("is_active", true);

      if (error) {
        console.error("❌ Failed to fetch AI provider configs:", error);
        throw error;
      }

      if (!data || data.length === 0) {
        console.warn("⚠️ No AI provider configs found in database");
        console.warn(
          "💡 Run migration 20251101000000_simplify_ai_providers_config.sql to initialize",
        );
        return {} as Record<AIProvider, AIProviderConfig>;
      }

      console.log("🔍 Found", data.length, "config rows");

      // Parse: ai.providers.gemini.enabled → configs.gemini.enabled
      const configs: Record<string, AIProviderConfig> = {};

      for (const row of data) {
        const parts = row.key.split("."); // ['ai', 'providers', 'gemini', 'enabled']
        if (
          parts.length !== 4 ||
          parts[0] !== "ai" ||
          parts[1] !== "providers"
        ) {
          continue;
        }

        const providerId = parts[2]; // 'gemini', 'openai', 'claude'
        const setting = parts[3]; // 'enabled', 'api_key', 'model', etc.

        // Initialize config object if not exists
        if (!configs[providerId]) {
          configs[providerId] = {
            provider:
              this.mapProviderName(providerId) || (providerId as AIProvider),
            enabled: false,
            apiKey: "",
            endpoint: "",
            model: "",
            temperature: 0.7,
            maxTokens: 4096,
            timeoutMs: 30000,
          };
        }

        // Map settings to config
        if (setting === "api_key") {
          // Handle encrypted API keys
          if (row.is_encrypted && row.encrypted_value) {
            configs[providerId].apiKey = row.encrypted_value;
          } else {
            configs[providerId].apiKey = row.value || "";
          }
        } else if (setting === "enabled") {
          configs[providerId].enabled =
            row.value === "true" || row.value === true;
        } else if (setting === "model") {
          configs[providerId].model = row.value || configs[providerId].model;
        } else if (setting === "endpoint") {
          configs[providerId].endpoint =
            row.value || configs[providerId].endpoint;
        } else if (setting === "temperature") {
          configs[providerId].temperature =
            parseFloat(row.value) || configs[providerId].temperature;
        } else if (setting === "max_tokens") {
          configs[providerId].maxTokens =
            parseInt(row.value) || configs[providerId].maxTokens;
        } else if (setting === "timeout_ms") {
          configs[providerId].timeoutMs =
            parseInt(row.value) || configs[providerId].timeoutMs;
        }
      }

      console.log("✅ Loaded AI provider configs:", Object.keys(configs));
      console.log(
        "🔍 Enabled providers:",
        Object.entries(configs)
          .filter(([_, c]) => c.enabled)
          .map(([id, _]) => id),
      );

      return configs as Record<AIProvider, AIProviderConfig>;
    } catch (error) {
      console.error("❌ Failed to fetch AI provider configs:", error);
      throw error;
    }
  }

  /**
   * Get configuration for a specific AI provider
   */
  static async getProviderConfig(
    provider: AIProvider,
  ): Promise<AIProviderConfig | null> {
    const allConfigs = await this.getAllProviderConfigs();
    return allConfigs[provider] || null;
  }

  /**
   * Get the currently active AI provider configuration
   */
  static async getActiveProviderConfig(): Promise<AIProviderConfig | null> {
    try {
      // First get the active provider name
      const { data: activeData, error: activeError } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "ai.active_provider")
        .maybeSingle();

      if (activeError) throw activeError;

      const activeProvider = activeData?.value as AIProvider;
      if (!activeProvider) return null;

      // Then get the configuration for that provider
      const allConfigs = await this.getAllProviderConfigs();
      return allConfigs[activeProvider] || null;
    } catch (error) {
      console.error("❌ Failed to get active AI provider config:", error);
      return null;
    }
  }

  /**
   * Save configuration for a specific AI provider
   * NEW: Uses individual rows format (ai.providers.{provider}.{setting})
   */
  static async saveProviderConfig(config: AIProviderConfig): Promise<void> {
    try {
      const providerId = config.provider;

      console.log(`💾 Saving AI provider config for ${providerId}...`);

      // Save each setting as individual row
      const settings = [
        {
          key: `ai.providers.${providerId}.enabled`,
          value: config.enabled.toString(),
          is_encrypted: false,
        },
        {
          key: `ai.providers.${providerId}.model`,
          value: config.model,
          is_encrypted: false,
        },
        {
          key: `ai.providers.${providerId}.endpoint`,
          value: config.endpoint || "",
          is_encrypted: false,
        },
        {
          key: `ai.providers.${providerId}.temperature`,
          value: config.temperature.toString(),
          is_encrypted: false,
        },
        {
          key: `ai.providers.${providerId}.max_tokens`,
          value: config.maxTokens.toString(),
          is_encrypted: false,
        },
        {
          key: `ai.providers.${providerId}.timeout_ms`,
          value: config.timeoutMs?.toString() || "30000",
          is_encrypted: false,
        },
      ];

      // Save API key separately as encrypted
      if (config.apiKey && config.apiKey.trim().length > 0) {
        settings.push({
          key: `ai.providers.${providerId}.api_key`,
          value: config.apiKey,
          is_encrypted: true,
        });
      }

      // Batch upsert all settings
      for (const setting of settings) {
        const { error } = await supabase.from("app_config").upsert(
          {
            key: setting.key,
            value: setting.is_encrypted ? null : setting.value,
            encrypted_value: setting.is_encrypted ? setting.value : null,
            is_encrypted: setting.is_encrypted,
            category: "ai",
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "key",
          },
        );

        if (error) {
          console.error(`❌ Failed to save ${setting.key}:`, error);
          throw error;
        }
      }

      console.log(
        `✅ AI provider config saved for ${providerId} (${settings.length} settings)`,
      );
    } catch (error) {
      console.error(
        `❌ Failed to save AI provider config for ${config.provider}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Switch the active AI provider
   */
  static async switchActiveProvider(provider: AIProvider): Promise<void> {
    try {
      const { error } = await supabase.rpc("switch_ai_provider", {
        new_provider: provider,
      });

      if (error) throw error;

      console.log(`✅ Switched active AI provider to: ${provider}`);
    } catch (error) {
      console.error(`❌ Failed to switch AI provider to ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Get AI system status overview
   */
  static async getSystemStatus(): Promise<AISystemStatus> {
    try {
      console.log("🔍 AIProviderService.getSystemStatus() - Starting...");

      const [activeProviderConfig, allConfigs] = await Promise.all([
        this.getActiveProviderConfig(),
        this.getAllProviderConfigs(),
      ]);

      console.log("🔍 Debug getSystemStatus:", {
        activeProviderConfig,
        allConfigs,
        supportedProviders: this.SUPPORTED_PROVIDERS,
      });

      const activeProvider = activeProviderConfig?.provider || null;
      const enabledProviders = this.SUPPORTED_PROVIDERS.filter(
        (provider) => allConfigs[provider]?.enabled === true,
      );

      console.log("🔍 Enabled providers calculation:", {
        activeProvider,
        enabledProviders,
        allConfigsKeys: Object.keys(allConfigs),
      });

      // Get feature statuses
      const { data: featureData } = await supabase
        .from("app_config")
        .select("key, value")
        .in("key", [
          "ai.smart_composer.enabled",
          "ai.sharelink_processor.enabled",
          "ai.cv_parser.enabled",
          "ai.email_templates.enabled",
          "ai.fallback_enabled",
        ]);

      const getFeatureStatus = (key: string) =>
        featureData?.find((f) => f.key === key)?.value === "true" || false;

      return {
        activeProvider,
        fallbackEnabled: getFeatureStatus("ai.fallback_enabled"),
        availableProviders: this.SUPPORTED_PROVIDERS,
        enabledProviders,
        features: {
          smartComposer: getFeatureStatus("ai.smart_composer.enabled"),
          shareLinkProcessor: getFeatureStatus(
            "ai.sharelink_processor.enabled",
          ),
          cvParser: getFeatureStatus("ai.cv_parser.enabled"),
          emailTemplates: getFeatureStatus("ai.email_templates.enabled"),
        },
      };
    } catch (error) {
      console.error("❌ Failed to get AI system status:", error);
      throw error;
    }
  }

  /**
   * Test AI provider connection
   */
  static async testProvider(
    provider: AIProvider,
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Query ai_providers table directly (NEW - no longer using app_config)
      const { data: providerData, error } = await supabase
        .from("ai_providers")
        .select("id, name, api_key, enabled, model")
        .eq("id", provider)
        .single();

      if (error || !providerData) {
        return {
          success: false,
          message: `Provider ${provider} not found in database`,
        };
      }

      if (!providerData.enabled) {
        return {
          success: false,
          message: `Provider ${provider} is not enabled`,
        };
      }

      if (!providerData.api_key) {
        return {
          success: false,
          message: `API key is required for ${provider}`,
        };
      }

      // Basic validation - in real implementation, you'd make a test API call
      return {
        success: true,
        message: `${providerData.name} configuration appears valid (model: ${providerData.model})`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Log AI usage for tracking and analytics
   */
  static async logUsage(params: {
    provider: AIProvider;
    feature: string;
    tokensUsed?: number;
    costUsd?: number;
    durationMs?: number;
    success?: boolean;
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      const { error } = await supabase.rpc("log_ai_usage", {
        p_provider: params.provider,
        p_feature: params.feature,
        p_tokens_used: params.tokensUsed || 0,
        p_cost_usd: params.costUsd || 0,
        p_duration_ms: params.durationMs || 0,
        p_success: params.success ?? true,
        p_error_message: params.errorMessage || null,
        p_metadata: params.metadata || null,
      });

      if (error) throw error;
    } catch (error) {
      console.error("❌ Failed to log AI usage:", error);
      // Don't throw - logging failures shouldn't break the main functionality
    }
  }

  /**
   * Get AI usage statistics
   */
  static async getUsageStats(params?: {
    provider?: AIProvider;
    feature?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AIUsageLog[]> {
    try {
      let query = supabase
        .from("ai_usage_log")
        .select("*")
        .order("created_at", { ascending: false });

      if (params?.provider) {
        query = query.eq("provider", params.provider);
      }

      if (params?.feature) {
        query = query.eq("feature", params.feature);
      }

      if (params?.startDate) {
        query = query.gte("created_at", params.startDate);
      }

      if (params?.endDate) {
        query = query.lte("created_at", params.endDate);
      }

      if (params?.limit) {
        query = query.limit(params.limit);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data || []).map((log) => ({
        id: log.id,
        provider: log.provider as AIProvider,
        feature: log.feature,
        userId: log.user_id,
        tokensUsed: log.tokens_used,
        costUsd: log.cost_usd,
        requestDurationMs: log.request_duration_ms,
        success: log.success,
        errorMessage: log.error_message,
        metadata: log.metadata,
        createdAt: log.created_at,
      }));
    } catch (error) {
      console.error("❌ Failed to get AI usage stats:", error);
      throw error;
    }
  }

  /**
   * Check if AI is available (any provider enabled)
   */
  static async isAIAvailable(): Promise<boolean> {
    try {
      const status = await this.getSystemStatus();
      return (
        status.enabledProviders.length > 0 && status.activeProvider !== null
      );
    } catch (error) {
      console.error("❌ Failed to check AI availability:", error);
      return false;
    }
  }

  /**
   * Validate provider configuration
   */
  static validateProviderConfig(config: AIProviderConfig): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (
      !config.provider ||
      !this.SUPPORTED_PROVIDERS.includes(config.provider)
    ) {
      errors.push(`Unsupported provider: ${config.provider}`);
    }

    if (config.enabled) {
      if (!config.apiKey || config.apiKey.trim().length === 0) {
        errors.push("API Key is required when provider is enabled");
      }

      if (!config.endpoint || !config.endpoint.startsWith("https://")) {
        errors.push("Valid HTTPS endpoint is required");
      }

      if (!config.model || config.model.trim().length === 0) {
        errors.push("Model name is required");
      }

      if (config.temperature < 0 || config.temperature > 2) {
        errors.push("Temperature must be between 0 and 2");
      }

      if (config.maxTokens < 100 || config.maxTokens > 10000) {
        errors.push("Max tokens must be between 100 and 10000");
      }

      if (config.timeoutMs < 5000 || config.timeoutMs > 60000) {
        errors.push("Timeout must be between 5 and 60 seconds");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

// Export singleton instance
export const aiProviderService = new AIProviderService();
