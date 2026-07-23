/**
 * AI Configuration Service
 * Reads AI provider list from app_config table (managed via UI)
 */

import { supabase } from "@/integrations/supabase/client";

export interface AIProvider {
  id: string;
  name: string;
  provider: "google" | "openai" | "anthropic";
  model: string;
  apiKey?: string;
  enabled: boolean;
  endpoint?: string;
  description?: string;
  maxTokens?: number;
  temperature?: number;
  pricing?: {
    input: number;
    output: number;
    per: number;
  };
}

export interface AIConfig {
  activeProviderId: string;
  providers: AIProvider[];
}

// Legacy AIConfig interface for backward compatibility with AIConfigDialog
export interface LegacyAIConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
}

export interface AIConfigValidation {
  isValid: boolean;
  errors: string[];
}

export class AIConfigService {
  private static CONFIG_KEY = "ai_providers_list";
  private static ACTIVE_PROVIDER_KEY = "ai.active_provider"; // Fixed: use dot notation to match database key

  // Try multiple possible key formats since database might use different naming
  private static POSSIBLE_CONFIG_KEYS = [
    "ai_providers_list",
    "ai.providers_list",
    "ai.provider.list",
    "aiProvidersList",
  ];

  private static POSSIBLE_ACTIVE_KEYS = [
    "ai.active_provider",
    "ai_active_provider",
    "ai.provider.active",
    "activeProvider",
  ];

  /**
   * Get list of AI providers from ai_providers table (NEW)
   * Delegates to AIProviderAdapter for backward compatibility
   */
  static async getProvidersList(): Promise<AIProvider[]> {
    try {
      console.log("📋 Fetching AI providers from ai_providers table...");

      // Use new adapter service
      const { AIProviderAdapter } = await import("./aiProviderAdapter");
      const providers = await AIProviderAdapter.getProvidersList();

      console.log(
        "✅ Loaded",
        providers.length,
        "providers from ai_providers table",
      );
      if (providers.length > 0) {
        console.log(
          "📋 Providers:",
          providers.map((p: AIProvider) => `${p.name} (${p.id})`).join(", "),
        );
      }

      return providers;
    } catch (err) {
      console.error("❌ Critical error loading AI providers:", err);
      return [];
    }
  }

  /**
   * Get active AI provider from ai_providers table (NEW)
   * Delegates to AIProviderAdapter for backward compatibility
   */
  static async getActiveProvider(): Promise<AIProvider | null> {
    try {
      console.log("🎯 Getting active AI provider from ai_providers table...");

      // Use new adapter service
      const { AIProviderAdapter } = await import("./aiProviderAdapter");
      const activeProvider = await AIProviderAdapter.getActiveProvider();

      if (activeProvider) {
        console.log("✅ Active provider selected:", {
          name: activeProvider.name,
          model: activeProvider.model,
          enabled: activeProvider.enabled,
          hasApiKey: !!activeProvider.apiKey,
        });
      } else {
        console.warn("❌ No active AI provider found");
      }

      return activeProvider;
    } catch (err) {
      console.error("❌ Failed to get active AI provider:", err);
      return null;
    }
  }

  /**
   * Default providers - REMOVED hardcoded fallback, must read from database only
   * Database should contain ai_providers_list with all provider configurations
   */
  private static async getDefaultProviders(): Promise<AIProvider[]> {
    console.warn(
      "⚠️ getDefaultProviders called - this should not happen if database is properly configured",
    );
    console.warn(
      "⚠️ All AI providers should be in app_config.ai_providers_list",
    );

    // Return empty array to force database-only access
    // This will make it clear when database is not configured properly
    return [];
  }

  /**
   * Initialize providers list with all available providers
   */
  static async initializeProvidersList(): Promise<void> {
    try {
      console.log("🔄 Initializing AI providers list with 9 providers...");
      const fullProvidersList = [
        {
          id: "gemini-2.5-flash",
          name: "Gemini 2.5 Flash",
          provider: "google" as const,
          model: "gemini-2.5-flash",
          apiKey: "",
          enabled: false,
          description: "Google Gemini 2.5 Flash - Fast and cost-effective",
          endpoint:
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.075, output: 0.3, per: 1000000 },
        },
        {
          id: "gemini-1.5-pro",
          name: "Gemini 1.5 Pro",
          provider: "google" as const,
          model: "gemini-1.5-pro",
          apiKey: "",
          enabled: false,
          description:
            "Google Gemini 1.5 Pro - Advanced reasoning and analysis",
          endpoint:
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 1.25, output: 5.0, per: 1000000 },
        },
        {
          id: "gemini-1.5-flash",
          name: "Gemini 1.5 Flash",
          provider: "google" as const,
          model: "gemini-1.5-flash",
          apiKey: "",
          enabled: false,
          description:
            "Google Gemini 1.5 Flash - Balanced speed and capability",
          endpoint:
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.075, output: 0.3, per: 1000000 },
        },
        {
          id: "gpt-4o",
          name: "GPT-4o",
          provider: "openai" as const,
          model: "gpt-4o",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-4 Omni - Most capable GPT-4 model",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 2.5, output: 10.0, per: 1000000 },
        },
        {
          id: "gpt-4o-mini",
          name: "GPT-4o Mini",
          provider: "openai" as const,
          model: "gpt-4o-mini",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-4o Mini - Fast and affordable",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 16384,
          temperature: 0.7,
          pricing: { input: 0.15, output: 0.6, per: 1000000 },
        },
        {
          id: "gpt-3.5-turbo",
          name: "GPT-3.5 Turbo",
          provider: "openai" as const,
          model: "gpt-3.5-turbo",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-3.5 Turbo - Cost-effective for simple tasks",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 0.5, output: 1.5, per: 1000000 },
        },
        {
          id: "claude-3-5-sonnet",
          name: "Claude 3.5 Sonnet",
          provider: "anthropic" as const,
          model: "claude-3-5-sonnet-20241022",
          apiKey: "",
          enabled: false,
          description:
            "Anthropic Claude 3.5 Sonnet - Best for analysis and coding",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 3.0, output: 15.0, per: 1000000 },
        },
        {
          id: "claude-3-5-haiku",
          name: "Claude 3.5 Haiku",
          provider: "anthropic" as const,
          model: "claude-3-5-haiku-20241022",
          apiKey: "",
          enabled: false,
          description: "Anthropic Claude 3.5 Haiku - Fast and affordable",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.8, output: 4.0, per: 1000000 },
        },
        {
          id: "claude-3-opus",
          name: "Claude 3 Opus",
          provider: "anthropic" as const,
          model: "claude-3-opus-20240229",
          apiKey: "",
          enabled: false,
          description: "Anthropic Claude 3 Opus - Most powerful Claude model",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 15.0, output: 75.0, per: 1000000 },
        },
      ];

      console.log("📝 Upserting providers list to database...");
      console.log("📊 Provider count:", fullProvidersList.length);
      console.log("🔑 Key:", this.CONFIG_KEY);

      const { data, error } = await supabase
        .from("app_config")
        .upsert(
          {
            key: this.CONFIG_KEY,
            value: fullProvidersList as any,
            category: "ai",
            data_type: "json",
            description:
              "AI Providers List - Multiple providers ready to use. Just add API key and enable.",
            is_public: false,
            is_encrypted: false,
            is_active: true,
          },
          { onConflict: "key" },
        )
        .select();

      if (error) {
        console.error("❌ Failed to initialize providers list:", error);
        console.error("❌ Error details:", JSON.stringify(error, null, 2));
        throw error;
      }

      console.log("✅ AI providers list initialized with 9 providers");
      console.log("📋 Upsert result:", data);
    } catch (err) {
      console.error("Failed to initialize providers list:", err);
      throw err;
    }
  }

  /**
   * Check if AI is enabled (using ai_providers table)
   */
  static async isEnabled(): Promise<boolean> {
    try {
      // Use new adapter service
      const { AIProviderAdapter } = await import("./aiProviderAdapter");
      const isEnabled = await AIProviderAdapter.isEnabled();

      if (isEnabled) {
        console.log("✅ AI enabled (active provider with API key found)");
      } else {
        console.log(
          "❌ AI not enabled (no active provider or missing API key)",
        );
      }

      return isEnabled;
    } catch (error) {
      console.warn("Failed to check AI enabled status:", error);
      return false;
    }
  }

  /**
   * Get AI provider instance for use (using ai_providers table)
   */
  static async getProvider() {
    // Use new adapter service
    const { AIProviderAdapter } = await import("./aiProviderAdapter");
    return await AIProviderAdapter.getProvider();
  }

  /**
   * @deprecated Use provider management instead
   */
  static async resetConfig(): Promise<LegacyAIConfig> {
    throw new Error("❌ resetConfig removed. Use provider management instead.");
  }

  /**
   * Validate legacy config
   */
  static validateConfig(config: LegacyAIConfig): AIConfigValidation {
    const errors: string[] = [];

    if (config.enabled) {
      if (!config.apiKey || config.apiKey.trim() === "") {
        errors.push("API Key is required when AI is enabled");
      }

      if (!config.endpoint || config.endpoint.trim() === "") {
        errors.push("API Endpoint is required");
      }

      if (!config.model || config.model.trim() === "") {
        errors.push("Model name is required");
      }

      if (config.temperature < 0 || config.temperature > 2) {
        errors.push("Temperature must be between 0 and 2");
      }

      if (config.maxTokens < 100 || config.maxTokens > 10000) {
        errors.push("Max tokens must be between 100 and 10000");
      }

      if (config.timeout < 5000 || config.timeout > 60000) {
        errors.push("Timeout must be between 5 and 60 seconds");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * @deprecated Use provider.apiKey masking instead
   */
  static async getMaskedConfig(): Promise<Partial<LegacyAIConfig>> {
    throw new Error("❌ getMaskedConfig removed. Use provider system instead.");
  }

  /**
   * Save providers list to app_config
   */
  static async saveProvidersList(providers: AIProvider[]): Promise<void> {
    try {
      const { error } = await supabase.from("app_config").upsert(
        {
          key: this.CONFIG_KEY,
          value: providers as any, // Save as JSONB object, not string
          category: "ai",
          data_type: "json",
          is_public: false,
          is_encrypted: false,
          is_active: true, // CRITICAL: Add is_active field
        },
        { onConflict: "key" },
      );

      if (error) {
        console.error("Failed to save providers list:", error);
        throw error;
      }

      console.log("✅ Providers list saved successfully");
    } catch (err) {
      console.error("Failed to save providers list:", err);
      throw err;
    }
  }

  /**
   * Set active provider
   */
  static async setActiveProvider(providerId: string): Promise<void> {
    try {
      const { error } = await supabase.from("app_config").upsert(
        {
          key: this.ACTIVE_PROVIDER_KEY,
          value: providerId,
          category: "ai",
          data_type: "string",
          is_public: false,
          is_encrypted: false,
          is_active: true, // CRITICAL: Add is_active field
        },
        { onConflict: "key" },
      );

      if (error) {
        console.error("Failed to set active provider:", error);
        throw error;
      }

      console.log("✅ Active provider set to:", providerId);
    } catch (err) {
      console.error("Failed to set active provider:", err);
      throw err;
    }
  }

  /**
   * Add a new AI provider
   */
  static async addProvider(provider: AIProvider): Promise<void> {
    try {
      const providers = await this.getProvidersList();

      // Check if provider ID already exists
      if (providers.some((p) => p.id === provider.id)) {
        throw new Error(`Provider with ID ${provider.id} already exists`);
      }

      providers.push(provider);
      await this.saveProvidersList(providers);

      console.log("✅ Provider added successfully:", provider.id);
    } catch (err) {
      console.error("Failed to add provider:", err);
      throw err;
    }
  }

  /**
   * Update an existing AI provider
   */
  static async updateProvider(
    providerId: string,
    updates: Partial<AIProvider>,
  ): Promise<void> {
    try {
      const providers = await this.getProvidersList();
      const index = providers.findIndex((p) => p.id === providerId);

      if (index === -1) {
        throw new Error(`Provider with ID ${providerId} not found`);
      }

      providers[index] = { ...providers[index], ...updates, id: providerId };
      await this.saveProvidersList(providers);

      console.log("✅ Provider updated successfully:", providerId);
    } catch (err) {
      console.error("Failed to update provider:", err);
      throw err;
    }
  }

  /**
   * Delete an AI provider
   */
  static async deleteProvider(providerId: string): Promise<void> {
    try {
      const providers = await this.getProvidersList();
      const filteredProviders = providers.filter((p) => p.id !== providerId);

      if (filteredProviders.length === providers.length) {
        throw new Error(`Provider with ID ${providerId} not found`);
      }

      await this.saveProvidersList(filteredProviders);

      // If deleted provider was active, clear active provider
      const activeProvider = await this.getActiveProvider();
      if (activeProvider?.id === providerId) {
        const { error } = await supabase
          .from("app_config")
          .delete()
          .eq("key", this.ACTIVE_PROVIDER_KEY);

        if (error) {
          console.warn("Failed to clear active provider:", error);
        }
      }

      console.log("✅ Provider deleted successfully:", providerId);
    } catch (err) {
      console.error("Failed to delete provider:", err);
      throw err;
    }
  }

  /**
   * @deprecated Environment fallback removed per Rule #4
   * All configuration must come from database only
   * Use System Admin → AI/ML tab to configure providers
   */
  static async getEnvironmentFallbackProviders(): Promise<AIProvider[]> {
    console.error(
      "❌ getEnvironmentFallbackProviders() is deprecated. Please configure AI providers via System Admin → AI/ML tab.",
    );
    return [];
  }
}
