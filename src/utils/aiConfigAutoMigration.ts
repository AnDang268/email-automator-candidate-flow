/**
 * AI Config Detection and Auto-Migration
 *
 * Automatically detects existing AI configs and migrates them to unified format
 */

import { AIConfigService, type AIProvider } from "@/services/aiConfigService";
import { configService } from "@/services/configService";

export class AIConfigAutoMigration {
  /**
   * Check and migrate existing AI configs on app startup
   */
  static async checkAndMigrate(): Promise<{
    hasExistingConfig: boolean;
    migrated: boolean;
    activeProvider?: string;
    providers: number;
  }> {
    try {
      console.log("🔍 Checking existing AI configurations...");

      // 1. Check current providers list
      const existingProviders = await AIConfigService.getProvidersList();
      console.log("📋 Existing providers:", existingProviders.length);

      // 2. Check legacy configs in app_config
      const legacyConfigs = await this.checkLegacyConfigs();
      console.log("🔍 Legacy configs found:", legacyConfigs);

      // 3. If we have providers, just return current state
      if (existingProviders.length > 0) {
        const activeProvider = await AIConfigService.getActiveProvider();
        return {
          hasExistingConfig: true,
          migrated: false,
          activeProvider: activeProvider?.id,
          providers: existingProviders.length,
        };
      }

      // 4. If no providers but have legacy config, migrate
      if (legacyConfigs.hasLegacyConfig) {
        console.log("🔄 Migrating legacy configuration...");
        const migrated = await this.migrateLegacyConfig(legacyConfigs);

        if (migrated.success) {
          return {
            hasExistingConfig: true,
            migrated: true,
            activeProvider: migrated.activeProvider,
            providers: migrated.providersCount,
          };
        }
      }

      // 5. No existing config found
      return {
        hasExistingConfig: false,
        migrated: false,
        providers: 0,
      };
    } catch (error) {
      console.error("❌ Error checking AI configurations:", error);
      return {
        hasExistingConfig: false,
        migrated: false,
        providers: 0,
      };
    }
  }

  /**
   * Check for legacy AI configurations
   */
  private static async checkLegacyConfigs(): Promise<{
    hasLegacyConfig: boolean;
    geminiEnabled?: boolean;
    geminiApiKey?: string;
    geminiModel?: string;
  }> {
    try {
      // Check individual config keys
      const [
        geminiEnabled,
        geminiApiKey,
        geminiModel,
        legacyEnabled,
        legacyApiKey,
      ] = await Promise.all([
        configService.getConfig("ai.gemini.enabled"),
        configService.getConfig("ai.gemini.api_key"),
        configService.getConfig("ai.gemini.model"),
        configService.getConfig("ai.enabled"),
        configService.getConfig("ai.api_key"),
      ]);

      const hasGeminiConfig = geminiEnabled === "true" && !!geminiApiKey;
      const hasLegacyConfig = legacyEnabled === "true" && !!legacyApiKey;

      return {
        hasLegacyConfig: hasGeminiConfig || hasLegacyConfig,
        geminiEnabled: geminiEnabled === "true",
        geminiApiKey: geminiApiKey || undefined,
        geminiModel: geminiModel || "gemini-1.5-flash-latest",
      };
    } catch (error) {
      console.error("Error checking legacy configs:", error);
      return { hasLegacyConfig: false };
    }
  }

  /**
   * Migrate legacy configuration to unified format
   */
  private static async migrateLegacyConfig(legacyConfigs: any): Promise<{
    success: boolean;
    activeProvider?: string;
    providersCount: number;
  }> {
    try {
      const providers: any[] = [];

      // Create provider from legacy Gemini config
      if (legacyConfigs.geminiApiKey) {
        const model = legacyConfigs.geminiModel || "gemini-1.5-flash-latest";
        const isGemini2 = model.includes("2.0");
        const isGemini15 = model.includes("1.5");

        const providerId = isGemini2
          ? "gemini-2.0-flash"
          : isGemini15
            ? "gemini-1.5-flash"
            : "gemini-legacy";

        const providerName = isGemini2
          ? "Gemini 2.0 Flash"
          : isGemini15
            ? "Gemini 1.5 Flash"
            : "Gemini Legacy";

        providers.push({
          id: providerId,
          name: providerName,
          provider: "google" as const,
          model: model,
          enabled: legacyConfigs.geminiEnabled || false,
          apiKey: legacyConfigs.geminiApiKey || "",
          endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          temperature: 0.7,
          maxTokens: isGemini2 ? 8192 : 4096,
        });
      }

      // Add other common providers (disabled by default)
      const defaultProviders = [
        {
          id: "gemini-1.5-pro",
          name: "Gemini 1.5 Pro",
          provider: "google" as const,
          model: "gemini-1.5-pro-latest",
          enabled: false,
          apiKey: "",
          endpoint:
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent",
          temperature: 0.7,
          maxTokens: 8192,
        },
        {
          id: "gpt-4o-mini",
          name: "GPT-4O Mini",
          provider: "openai" as const,
          model: "gpt-4o-mini",
          enabled: false,
          apiKey: "",
          endpoint: "https://api.openai.com/v1/chat/completions",
          temperature: 0.7,
          maxTokens: 4096,
        },
      ];

      // Add default providers if not already exists
      defaultProviders.forEach((defaultProvider) => {
        if (!providers.find((p) => p.id === defaultProvider.id)) {
          providers.push(defaultProvider);
        }
      });

      // Save migrated providers
      await AIConfigService.saveProvidersList(providers);

      // Set active provider (first enabled one)
      const enabledProvider = providers.find((p) => p.enabled);
      let activeProvider = undefined;
      if (enabledProvider) {
        await AIConfigService.setActiveProvider(enabledProvider.id);
        activeProvider = enabledProvider.id;
      }

      console.log("✅ Legacy configuration migrated successfully");
      console.log(
        `📊 Migrated ${providers.length} providers, active: ${activeProvider || "none"}`,
      );

      return {
        success: true,
        activeProvider,
        providersCount: providers.length,
      };
    } catch (error) {
      console.error("❌ Failed to migrate legacy configuration:", error);
      return {
        success: false,
        providersCount: 0,
      };
    }
  }
}

export default AIConfigAutoMigration;
