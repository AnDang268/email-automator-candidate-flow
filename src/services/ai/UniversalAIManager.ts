/**
 * Universal AI Manager - Quản lý tất cả AI providers
 * Switch providers động mà không ảnh hưởng business logic
 */

import {
  BaseAIProvider,
  GeminiProvider,
  OpenAIProvider,
  ClaudeProvider,
  AIProvider,
  AIRequest,
  AIResponse,
} from "./providers/BaseProvider";
import { configService } from "../configService";

export interface ProviderConfig {
  id: string;
  name: string;
  type: "gemini" | "openai" | "claude" | "custom";
  enabled: boolean;
  priority: number; // Higher = more preferred
  config: AIProvider;
}

export class UniversalAIManager {
  private static instance: UniversalAIManager;
  private providers: Map<string, BaseAIProvider> = new Map();
  private fallbackChain: string[] = [];
  private initialized = false;

  private constructor() {}

  public static getInstance(): UniversalAIManager {
    if (!UniversalAIManager.instance) {
      UniversalAIManager.instance = new UniversalAIManager();
    }
    return UniversalAIManager.instance;
  }

  /**
   * Initialize với config từ database
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      console.log("🚀 Initializing Universal AI Manager...");

      // Load tất cả provider configs từ database
      const providerConfigs = await this.loadProviderConfigs();

      // Initialize providers
      for (const config of providerConfigs) {
        if (config.enabled) {
          await this.registerProvider(config);
        }
      }

      // Setup fallback chain theo priority
      this.buildFallbackChain(providerConfigs);

      this.initialized = true;
      console.log(
        `✅ AI Manager initialized with ${this.providers.size} providers`,
      );
      console.log(`🔄 Fallback chain: ${this.fallbackChain.join(" → ")}`);
    } catch (error) {
      console.error("❌ Failed to initialize AI Manager:", error);
      throw error;
    }
  }

  /**
   * Load provider configs từ ai_providers_list (JSON trong app_config)
   */
  private async loadProviderConfigs(): Promise<ProviderConfig[]> {
    try {
      console.log("� Loading AI providers from ai_providers_list...");

      // Load JSON config from app_config table
      const jsonConfig = await configService.getConfig("ai_providers_list");
      if (!jsonConfig) {
        console.warn("⚠️ No ai_providers_list found, using empty config");
        return [];
      }

      const providersArray = JSON.parse(jsonConfig);
      const configs: ProviderConfig[] = [];

      for (const provider of providersArray) {
        // Skip disabled providers
        if (!provider.enabled) {
          console.log(`⏭️ Skipping disabled provider: ${provider.id}`);
          continue;
        }

        // Skip providers without API keys
        if (!provider.apiKey || provider.apiKey.trim() === "") {
          console.log(`🔑 Skipping provider without API key: ${provider.id}`);
          continue;
        }

        // Map provider types
        let providerType: "gemini" | "openai" | "claude" | "custom";
        if (provider.provider === "google") {
          providerType = "gemini";
        } else if (provider.provider === "openai") {
          providerType = "openai";
        } else if (provider.provider === "anthropic") {
          providerType = "claude";
        } else {
          providerType = "custom";
        }

        configs.push({
          id: provider.id,
          name: provider.name,
          type: providerType,
          enabled: provider.enabled,
          priority: provider.id.includes("2.5")
            ? 95
            : provider.id.includes("gpt-4o")
              ? 90
              : provider.id.includes("claude-3-5")
                ? 85
                : provider.id.includes("gpt-4")
                  ? 80
                  : provider.id.includes("claude-3")
                    ? 75
                    : 70,
          config: {
            name: provider.name,
            type: providerType,
            endpoint: provider.endpoint,
            apiKey: provider.apiKey,
            model: provider.model,
            config: {
              temperature: provider.temperature || 0.7,
              maxTokens: provider.maxTokens || 4096,
              timeout: 30000,
            },
          },
        });
      }

      console.log(
        `✅ Loaded ${configs.length} enabled providers from ai_providers_list`,
      );
      return configs;
    } catch (error) {
      console.error("❌ Failed to load ai_providers_list:", error);
      return [];
    }
  }

  /**
   * Register một provider
   */
  private async registerProvider(config: ProviderConfig): Promise<void> {
    try {
      let provider: BaseAIProvider;

      switch (config.type) {
        case "gemini":
          provider = new GeminiProvider(config.config);
          break;
        case "openai":
          provider = new OpenAIProvider(config.config);
          break;
        case "claude":
          provider = new ClaudeProvider(config.config);
          break;
        default:
          throw new Error(`Unknown provider type: ${config.type}`);
      }

      // Validate provider config (lenient mode for debugging)
      let isValid = true;
      try {
        // Basic validation - check if API key exists
        if (!config.config.apiKey || config.config.apiKey.trim() === "") {
          console.warn(
            `⚠️ Provider ${config.id} has no API key - allowing but will fail at runtime`,
          );
          isValid = false; // Still allow registration for debugging
        } else {
          // Only do full validation if API key exists
          isValid = await provider.validateConfig();
        }
      } catch (error) {
        console.warn(`⚠️ Provider ${config.id} validation error:`, error);
        isValid = false;
      }

      // For debugging, register providers even if validation fails
      if (!isValid) {
        console.warn(
          `⚠️ Provider ${config.id} validation failed, but registering for debugging...`,
        );
      }

      this.providers.set(config.id, provider);
      console.log(
        `${isValid ? "✅" : "⚠️"} Registered provider: ${config.name} (${isValid ? "validated" : "unvalidated"})`,
      );
    } catch (error) {
      console.error(`❌ Failed to register provider ${config.id}:`, error);
    }
  }

  /**
   * Build fallback chain theo priority
   */
  private buildFallbackChain(configs: ProviderConfig[]): void {
    this.fallbackChain = configs
      .filter((c) => c.enabled && this.providers.has(c.id))
      .sort((a, b) => b.priority - a.priority)
      .map((c) => c.id);
  }

  /**
   * Generate content với auto-fallback
   */
  async generateContent(
    request: AIRequest,
    preferredProvider?: string,
  ): Promise<AIResponse> {
    if (!this.initialized) {
      await this.initialize();
    }

    const providersToTry =
      preferredProvider && this.providers.has(preferredProvider)
        ? [
            preferredProvider,
            ...this.fallbackChain.filter((p) => p !== preferredProvider),
          ]
        : [...this.fallbackChain];

    if (providersToTry.length === 0) {
      return {
        success: false,
        error: "No AI providers available",
        provider: "none",
        model: "none",
      };
    }

    let lastError = "";

    for (const providerId of providersToTry) {
      const provider = this.providers.get(providerId);
      if (!provider) continue;

      try {
        console.log(`🤖 Trying provider: ${providerId}`);
        const result = await provider.generateContent(request);

        if (result.success) {
          console.log(`✅ Success with provider: ${providerId}`);
          return result;
        } else {
          lastError = result.error || "Unknown error";
          console.warn(`⚠️ Provider ${providerId} failed: ${lastError}`);
        }
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        console.warn(`⚠️ Provider ${providerId} error: ${lastError}`);
      }
    }

    return {
      success: false,
      error: `All providers failed. Last error: ${lastError}`,
      provider: "fallback_exhausted",
      model: "none",
    };
  }

  /**
   * Get available providers info
   */
  getAvailableProviders(): Array<{ id: string; info: any }> {
    const result = [];
    for (const [id, provider] of this.providers) {
      result.push({
        id,
        info: provider.getModelInfo(),
      });
    }
    return result;
  }

  /**
   * Add custom provider runtime
   */
  async addCustomProvider(id: string, provider: BaseAIProvider): Promise<void> {
    const isValid = await provider.validateConfig();
    if (isValid) {
      this.providers.set(id, provider);
      this.fallbackChain.push(id);
      console.log(`✅ Added custom provider: ${id}`);
    } else {
      throw new Error(`Custom provider ${id} validation failed`);
    }
  }

  /**
   * Remove provider
   */
  removeProvider(id: string): void {
    this.providers.delete(id);
    this.fallbackChain = this.fallbackChain.filter((p) => p !== id);
    console.log(`🗑️ Removed provider: ${id}`);
  }

  /**
   * Refresh all providers (reload config)
   */
  async refresh(): Promise<void> {
    this.providers.clear();
    this.fallbackChain = [];
    this.initialized = false;
    await this.initialize();
  }
}

// Export singleton instance
export const universalAI = UniversalAIManager.getInstance();
