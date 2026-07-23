/**
 * New AI Provider Service
 * Reads from NEW format: ai.providers.{provider}.{setting}
 * After migration from ai_providers_list JSON to individual rows
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export interface AIProvider {
  id: string;
  name: string;
  model: string;
  provider: "google" | "openai" | "anthropic";
  apiKey: string;
  enabled: boolean;
  endpoint: string;
  maxTokens: number;
  temperature: number;
  description?: string;
}

export class NewAIProviderService {
  /**
   * Get all AI providers from NEW format (ai.providers.*.*)
   */
  static async getAllProviders(): Promise<AIProvider[]> {
    try {
      logger.info("📋 Loading AI providers from NEW format (ai.providers.*.*)");

      // Query all configs matching pattern: ai.providers.%
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .like("key", "ai.providers.%")
        .eq("is_active", true);

      if (error) {
        logger.error("Failed to load AI provider configs:", error);
        return [];
      }

      if (!data || data.length === 0) {
        logger.warn("No AI provider configs found in database");
        return [];
      }

      // Group configs by provider
      const providerGroups = this.groupConfigsByProvider(data);

      // Build provider objects
      const providers: AIProvider[] = [];

      for (const [providerName, configs] of Object.entries(providerGroups)) {
        const provider = this.buildProviderFromConfigs(providerName, configs);
        if (provider) {
          providers.push(provider);
        }
      }

      logger.info(`✅ Loaded ${providers.length} AI providers from database`);
      return providers;
    } catch (error) {
      logger.error("Error loading AI providers:", error);
      return [];
    }
  }

  /**
   * Group configs by provider name
   * ai.providers.gemini.api_key -> { gemini: { api_key: ... } }
   */
  private static groupConfigsByProvider(
    data: Array<{
      key: string;
      value: any;
      encrypted_value: string | null;
      is_encrypted: boolean;
    }>,
  ): Record<string, Record<string, any>> {
    const groups: Record<string, Record<string, any>> = {};

    for (const row of data) {
      // Parse: ai.providers.{provider}.{setting}
      const match = row.key.match(/^ai\.providers\.([^.]+)\.(.+)$/);
      if (!match) continue;

      const [, providerName, setting] = match;

      if (!groups[providerName]) {
        groups[providerName] = {};
      }

      // Use encrypted_value if available, otherwise value
      const value =
        row.is_encrypted && row.encrypted_value
          ? row.encrypted_value
          : row.value;

      groups[providerName][setting] = value;
    }

    return groups;
  }

  /**
   * Build AIProvider object from grouped configs
   */
  private static buildProviderFromConfigs(
    providerName: string,
    configs: Record<string, any>,
  ): AIProvider | null {
    try {
      const model = configs.model || "";
      const apiKey = configs.api_key || "";
      const enabled = configs.enabled === "true" || configs.enabled === true;
      const endpoint = configs.endpoint || "";
      const maxTokens = parseInt(configs.max_tokens || "4096");
      const temperature = parseFloat(configs.temperature || "0.7");

      // Determine provider type
      let providerType: "google" | "openai" | "anthropic";
      let displayName: string;

      switch (providerName) {
        case "gemini":
          providerType = "google";
          displayName = `Google Gemini ${model}`;
          break;
        case "openai":
          providerType = "openai";
          displayName = `OpenAI ${model}`;
          break;
        case "claude":
          providerType = "anthropic";
          displayName = `Anthropic Claude ${model}`;
          break;
        default:
          logger.warn(`Unknown provider: ${providerName}`);
          return null;
      }

      return {
        id: `${providerName}-${model}`,
        name: displayName,
        model,
        provider: providerType,
        apiKey,
        enabled,
        endpoint,
        maxTokens,
        temperature,
        description: `${displayName} from database`,
      };
    } catch (error) {
      logger.error(`Failed to build provider ${providerName}:`, error);
      return null;
    }
  }

  /**
   * Get active provider ID
   */
  static async getActiveProviderId(): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "ai.active_provider")
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return data.value as string;
    } catch (error) {
      logger.error("Failed to get active provider:", error);
      return null;
    }
  }

  /**
   * Update provider config
   */
  static async updateProvider(
    providerName: string,
    setting: string,
    value: string,
  ): Promise<boolean> {
    try {
      const key = `ai.providers.${providerName}.${setting}`;

      // Determine if this should be encrypted
      const isEncrypted = setting === "api_key";

      const updateData: any = {
        value: isEncrypted ? null : value,
        updated_at: new Date().toISOString(),
      };

      if (isEncrypted) {
        updateData.encrypted_value = value;
        updateData.is_encrypted = true;
      }

      const { error } = await supabase
        .from("app_config")
        .update(updateData)
        .eq("key", key);

      if (error) {
        logger.error(`Failed to update ${key}:`, error);
        return false;
      }

      logger.info(`✅ Updated ${key}`);
      return true;
    } catch (error) {
      logger.error("Error updating provider:", error);
      return false;
    }
  }

  /**
   * Set active provider
   */
  static async setActiveProvider(providerName: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("app_config")
        .update({
          value: providerName,
          updated_at: new Date().toISOString(),
        })
        .eq("key", "ai.active_provider");

      if (error) {
        logger.error("Failed to set active provider:", error);
        return false;
      }

      logger.info(`✅ Set active provider to: ${providerName}`);
      return true;
    } catch (error) {
      logger.error("Error setting active provider:", error);
      return false;
    }
  }
}

// Export singleton-style for easy import
export const newAIProviderService = NewAIProviderService;
