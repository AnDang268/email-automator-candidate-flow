/**
 * Legacy Config Consolidation Utility
 *
 * Migrates legacy AI config keys to modern provider system
 * Ensures single source of truth for AI configuration
 */

import { supabase } from "@/integrations/supabase/client";
import { AIConfigService } from "@/services/aiConfigService";
import { logger } from "@/utils/logger";

export interface ConsolidationResult {
  success: boolean;
  migratedKeys: string[];
  errors: string[];
  warnings: string[];
  skippedReason?: string;
}

export class LegacyConfigConsolidation {
  /**
   * Main consolidation function - migrate all legacy configs to modern system
   */
  static async consolidateAllLegacyConfigs(): Promise<ConsolidationResult> {
    const result: ConsolidationResult = {
      success: true,
      migratedKeys: [],
      errors: [],
      warnings: [],
    };

    try {
      logger.info("🔄 Starting legacy AI config consolidation...");

      // 1. Check if modern provider system already has active providers
      const existingProviders = await AIConfigService.getProvidersList();
      const hasActiveProvider = existingProviders.some(
        (p) => p.enabled && p.apiKey,
      );

      if (hasActiveProvider) {
        result.skippedReason =
          "Modern provider system already has active providers";
        logger.info(
          "✅ Modern providers already exist, skipping legacy migration",
        );
        return result;
      }

      // 2. Migrate individual provider configs (ai.gemini.*, ai.openai.*, etc.)
      const individualResult = await this.migrateIndividualProviderConfigs();
      this.mergeResults(result, individualResult);

      // 3. Migrate legacy config (ai.legacy.*)
      const legacyResult = await this.migrateLegacyConfig();
      this.mergeResults(result, legacyResult);

      // 4. Set active provider from migrated data
      const setActiveResult = await this.setActiveProviderFromMigrated();
      this.mergeResults(result, setActiveResult);

      // 5. Mark legacy keys as deprecated
      const deprecationResult = await this.deprecateLegacyKeys();
      this.mergeResults(result, deprecationResult);

      if (result.errors.length === 0) {
        logger.info("✅ Legacy config consolidation completed successfully");
      } else {
        logger.error(
          "❌ Legacy config consolidation completed with errors:",
          result.errors.join(", "),
        );
        result.success = false;
      }

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.success = false;
      result.errors.push(`Consolidation failed: ${errorMsg}`);
      logger.error("💥 Legacy config consolidation failed:", errorMsg);
      return result;
    }
  }

  /**
   * Migrate individual provider configs (ai.gemini.*, ai.openai.*, ai.claude.*)
   */
  private static async migrateIndividualProviderConfigs(): Promise<ConsolidationResult> {
    const result: ConsolidationResult = {
      success: true,
      migratedKeys: [],
      errors: [],
      warnings: [],
    };

    try {
      // Get all AI config keys from app_config
      const { data: aiConfigs, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .like("key", "ai.%")
        .not("key", "like", "ai.legacy.%") // Exclude legacy keys
        .not("key", "like", "ai_providers_list") // Exclude modern provider list
        .not("key", "like", "ai.active_provider"); // Exclude active provider key

      if (error) throw error;

      if (!aiConfigs || aiConfigs.length === 0) {
        result.warnings.push("No individual provider configs found to migrate");
        return result;
      }

      // Group configs by provider
      const providerConfigs: Record<string, Record<string, string>> = {};

      aiConfigs.forEach((config) => {
        const keyParts = config.key.split(".");
        if (keyParts.length >= 3) {
          // ai.provider.setting
          const provider = keyParts[1]; // gemini, openai, claude
          const setting = keyParts.slice(2).join("."); // enabled, api_key, model, etc.

          if (!providerConfigs[provider]) {
            providerConfigs[provider] = {};
          }

          const value =
            config.is_encrypted && config.encrypted_value
              ? config.encrypted_value
              : config.value;

          providerConfigs[provider][setting] = value;
        }
      });

      // Convert to modern provider format
      const modernProviders = [];
      const existingProviders = await AIConfigService.getProvidersList();

      for (const [providerKey, settings] of Object.entries(providerConfigs)) {
        // Skip if not enabled or no API key
        if (settings.enabled !== "true" || !settings.api_key) {
          result.warnings.push(
            `Skipping ${providerKey}: not enabled or missing API key`,
          );
          continue;
        }

        // Check if already exists in modern format
        const exists = existingProviders.find(
          (p) => p.provider === this.getProviderType(providerKey) && p.enabled,
        );

        if (exists) {
          result.warnings.push(
            `Provider ${providerKey} already exists in modern format`,
          );
          continue;
        }

        // Create modern provider
        const modernProvider = {
          id: `migrated-${providerKey}-${Date.now()}`,
          name: this.getProviderDisplayName(providerKey),
          provider: this.getProviderType(providerKey),
          model: settings.model || this.getDefaultModel(providerKey),
          apiKey: settings.api_key,
          enabled: true,
          endpoint: settings.endpoint || this.getDefaultEndpoint(providerKey),
          temperature: parseFloat(settings.temperature || "0.7"),
          maxTokens: parseInt(settings.max_tokens || "4096"),
          description: `Migrated from individual config on ${new Date().toISOString()}`,
        };

        modernProviders.push(modernProvider);
        result.migratedKeys.push(`ai.${providerKey}.*`);
      }

      // Save migrated providers to provider list
      if (modernProviders.length > 0) {
        const allProviders = [...existingProviders, ...modernProviders];
        await AIConfigService.saveProvidersList(allProviders);
        logger.info(
          `✅ Migrated ${modernProviders.length} individual provider configs`,
        );
      }

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.success = false;
      result.errors.push(`Individual provider migration failed: ${errorMsg}`);
      return result;
    }
  }

  /**
   * Migrate legacy config (ai.legacy.*)
   */
  private static async migrateLegacyConfig(): Promise<ConsolidationResult> {
    const result: ConsolidationResult = {
      success: true,
      migratedKeys: [],
      errors: [],
      warnings: [],
    };

    try {
      // Get legacy config keys
      const { data: legacyConfigs, error } = await supabase
        .from("app_config")
        .select("key, value")
        .like("key", "ai.legacy.%");

      if (error) throw error;

      if (!legacyConfigs || legacyConfigs.length === 0) {
        result.warnings.push("No legacy config found to migrate");
        return result;
      }

      // Build legacy config object
      const legacyConfigMap = new Map(
        legacyConfigs.map((row) => [row.key, row.value]),
      );

      const enabled = legacyConfigMap.get("ai.legacy.enabled") === "true";
      const apiKey = legacyConfigMap.get("ai.legacy.apikey");

      if (!enabled || !apiKey) {
        result.warnings.push("Legacy config not enabled or missing API key");
        return result;
      }

      // Check if Gemini provider already exists
      const existingProviders = await AIConfigService.getProvidersList();
      const hasGemini = existingProviders.some(
        (p) => p.provider === "google" && p.enabled,
      );

      if (hasGemini) {
        result.warnings.push(
          "Gemini provider already exists, skipping legacy migration",
        );
        return result;
      }

      // Create modern provider from legacy config
      const legacyProvider = {
        id: `legacy-migrated-${Date.now()}`,
        name: "Gemini (Legacy Migration)",
        provider: "google" as const,
        model:
          legacyConfigMap.get("ai.legacy.model") || "gemini-1.5-flash-latest",
        apiKey: apiKey,
        enabled: true,
        endpoint:
          legacyConfigMap.get("ai.legacy.endpoint") ||
          "https://generativelanguage.googleapis.com/v1beta/models",
        temperature: parseFloat(
          legacyConfigMap.get("ai.legacy.temperature") || "0.1",
        ),
        maxTokens: parseInt(
          legacyConfigMap.get("ai.legacy.max_tokens") || "2048",
        ),
        description: `Migrated from legacy config on ${new Date().toISOString()}`,
      };

      // Add to providers list
      const updatedProviders = [...existingProviders, legacyProvider];
      await AIConfigService.saveProvidersList(updatedProviders);

      result.migratedKeys.push("ai.legacy.*");
      logger.info("✅ Migrated legacy config to modern provider");

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.success = false;
      result.errors.push(`Legacy config migration failed: ${errorMsg}`);
      return result;
    }
  }

  /**
   * Set active provider from migrated data
   */
  private static async setActiveProviderFromMigrated(): Promise<ConsolidationResult> {
    const result: ConsolidationResult = {
      success: true,
      migratedKeys: [],
      errors: [],
      warnings: [],
    };

    try {
      const providers = await AIConfigService.getProvidersList();
      const enabledProvider = providers.find((p) => p.enabled && p.apiKey);

      if (enabledProvider) {
        // Set as active provider
        const { error } = await supabase.from("app_config").upsert({
          key: "ai.active_provider",
          value: enabledProvider.id,
          category: "ai",
          data_type: "string",
          is_public: false,
          description: "Active AI provider set during legacy migration",
        });

        if (error) throw error;

        logger.info(`✅ Set active provider: ${enabledProvider.name}`);
        result.migratedKeys.push("ai.active_provider");
      } else {
        result.warnings.push("No enabled provider found to set as active");
      }

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.success = false;
      result.errors.push(`Setting active provider failed: ${errorMsg}`);
      return result;
    }
  }

  /**
   * Mark legacy keys as deprecated (don't delete yet for safety)
   */
  private static async deprecateLegacyKeys(): Promise<ConsolidationResult> {
    const result: ConsolidationResult = {
      success: true,
      migratedKeys: [],
      errors: [],
      warnings: [],
    };

    try {
      // Get all legacy keys
      const { data: legacyKeys, error } = await supabase
        .from("app_config")
        .select("key")
        .or(
          "key.like.ai.legacy.%,key.like.ai.gemini.%,key.like.ai.openai.%,key.like.ai.claude.%",
        );

      if (error) throw error;

      if (legacyKeys && legacyKeys.length > 0) {
        // Add deprecation marker to description
        const updates = legacyKeys.map((row) => ({
          key: row.key,
          description: `[DEPRECATED] Migrated to modern provider system on ${new Date().toISOString()}`,
        }));

        // Update in batches
        for (const update of updates) {
          const { error: updateError } = await supabase
            .from("app_config")
            .update({
              description: update.description,
              updated_at: new Date().toISOString(),
            })
            .eq("key", update.key);

          if (updateError) {
            result.errors.push(
              `Failed to deprecate ${update.key}: ${updateError.message}`,
            );
          } else {
            result.migratedKeys.push(update.key);
          }
        }

        logger.info(`✅ Marked ${legacyKeys.length} legacy keys as deprecated`);
      }

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.success = false;
      result.errors.push(`Legacy key deprecation failed: ${errorMsg}`);
      return result;
    }
  }

  // Helper methods
  private static getProviderType(
    providerKey: string,
  ): "google" | "openai" | "anthropic" {
    switch (providerKey) {
      case "gemini":
        return "google";
      case "openai":
        return "openai";
      case "claude":
        return "anthropic";
      default:
        return "google";
    }
  }

  private static getProviderDisplayName(providerKey: string): string {
    switch (providerKey) {
      case "gemini":
        return "Google Gemini (Migrated)";
      case "openai":
        return "OpenAI (Migrated)";
      case "claude":
        return "Anthropic Claude (Migrated)";
      default:
        return `${providerKey} (Migrated)`;
    }
  }

  private static getDefaultModel(providerKey: string): string {
    switch (providerKey) {
      case "gemini":
        return "gemini-1.5-flash";
      case "openai":
        return "gpt-4o-mini";
      case "claude":
        return "claude-3-haiku-20240307";
      default:
        return "gemini-1.5-flash";
    }
  }

  private static getDefaultEndpoint(providerKey: string): string {
    switch (providerKey) {
      case "gemini":
        return "https://generativelanguage.googleapis.com/v1beta/models";
      case "openai":
        return "https://api.openai.com/v1/chat/completions";
      case "claude":
        return "https://api.anthropic.com/v1/messages";
      default:
        return "https://generativelanguage.googleapis.com/v1beta/models";
    }
  }

  private static mergeResults(
    target: ConsolidationResult,
    source: ConsolidationResult,
  ): void {
    target.migratedKeys.push(...source.migratedKeys);
    target.errors.push(...source.errors);
    target.warnings.push(...source.warnings);
    if (!source.success) {
      target.success = false;
    }
  }

  /**
   * Auto-run consolidation if needed (called during app initialization)
   */
  static async autoConsolidateIfNeeded(): Promise<boolean> {
    try {
      // Quick check - if we have active provider, no need to consolidate
      const activeProvider = await AIConfigService.getActiveProvider();
      if (activeProvider && activeProvider.enabled && activeProvider.apiKey) {
        return true; // Already consolidated
      }

      // Check if we have any legacy configs to migrate
      const { data: legacyCount } = await supabase
        .from("app_config")
        .select("key", { count: "exact" })
        .or(
          "key.like.ai.legacy.%,key.like.ai.gemini.%,key.like.ai.openai.%,key.like.ai.claude.%",
        )
        .eq("value", "true"); // Only enabled configs

      if (!legacyCount || legacyCount.length === 0) {
        return true; // No legacy configs to migrate
      }

      logger.info("🔄 Auto-consolidating legacy AI configs...");
      const result = await this.consolidateAllLegacyConfigs();

      if (result.success) {
        logger.info("✅ Auto-consolidation completed successfully");
        return true;
      } else {
        logger.error("❌ Auto-consolidation failed:", result.errors.join(", "));
        return false;
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      logger.error("💥 Auto-consolidation error:", errorMsg);
      return false;
    }
  }
}
