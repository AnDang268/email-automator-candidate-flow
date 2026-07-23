/**
 * AI Configuration Synchronization Service
 * Đảm bảo đồng bộ giữa JSON config và individual configs
 * Unified reference system cho AI provider management
 */

import { configService } from "../configService";
import { logger } from "@/utils/logger";

export interface AIProviderConfig {
  id: string;
  name: string;
  model: string;
  provider: "google" | "openai" | "anthropic";
  apiKey: string;
  enabled: boolean;
  endpoint: string;
  maxTokens: number;
  temperature: number;
  pricing?: {
    per: number;
    input: number;
    output: number;
  };
  description?: string;
}

export class AIConfigSyncService {
  private static instance: AIConfigSyncService;

  private constructor() {}

  public static getInstance(): AIConfigSyncService {
    if (!AIConfigSyncService.instance) {
      AIConfigSyncService.instance = new AIConfigSyncService();
    }
    return AIConfigSyncService.instance;
  }

  /**
   * HỆ QUY CHIẾU CHÍNH: Lấy config theo thứ tự ưu tiên
   * 1. Individual configs (UI settings) - HIGHEST PRIORITY
   * 2. JSON config fallback
   * 3. Default values
   */
  async getUnifiedAIConfig(): Promise<AIProviderConfig[]> {
    logger.info("🔄 Starting AI config synchronization...");

    try {
      // Step 1: Load JSON config as base template
      const jsonProviders = await this.loadJSONProviders();

      // Step 2: Load individual configs (UI settings)
      const individualConfigs = await this.loadIndividualConfigs();

      // Step 3: Merge with individual configs taking priority
      const unifiedConfig = await this.mergeConfigs(
        jsonProviders,
        individualConfigs,
      );

      // Step 4: Sync back to database if needed
      await this.syncToDatabase(unifiedConfig);

      logger.info(
        `✅ AI config synchronized - ${unifiedConfig.length} providers configured`,
      );
      return unifiedConfig;
    } catch (error) {
      logger.error(
        "❌ AI config synchronization failed:",
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  }

  /**
   * Load providers from JSON config (template/base)
   */
  private async loadJSONProviders(): Promise<AIProviderConfig[]> {
    try {
      const jsonConfig = await configService.getConfig("ai_providers_list");
      if (!jsonConfig) {
        logger.warn("⚠️ No JSON providers config found, using defaults");
        return this.getDefaultProviders();
      }

      const parsed = JSON.parse(jsonConfig);
      return parsed.map((p: any) => ({
        id: p.id,
        name: p.name,
        model: p.model,
        provider: p.provider,
        apiKey: p.apiKey || "",
        enabled: p.enabled || false,
        endpoint: p.endpoint,
        maxTokens: p.maxTokens || 4096,
        temperature: p.temperature || 0.7,
        pricing: p.pricing,
        description: p.description,
      }));
    } catch (error) {
      logger.error(
        "Failed to load JSON providers:",
        error instanceof Error ? error.message : String(error),
      );
      return this.getDefaultProviders();
    }
  }

  /**
   * Load individual configs from UI settings
   */
  private async loadIndividualConfigs(): Promise<Record<string, any>> {
    const configs: Record<string, any> = {};

    // Active provider setting
    configs.activeProvider =
      await configService.getConfig("ai.active_provider");

    // Gemini configs
    configs.gemini = {
      enabled: (await configService.getConfig("ai.gemini.enabled")) === "true",
      apiKey: await configService.getConfig("ai.gemini.api_key"),
      model: await configService.getConfig("ai.gemini.model"),
      endpoint: await configService.getConfig("ai.gemini.endpoint"),
      temperature: parseFloat(
        (await configService.getConfig("ai.gemini.temperature")) || "0.7",
      ),
      maxTokens: parseInt(
        (await configService.getConfig("ai.gemini.max_tokens")) || "8192",
      ),
    };

    // OpenAI configs
    configs.openai = {
      enabled: (await configService.getConfig("ai.openai.enabled")) === "true",
      apiKey: await configService.getConfig("ai.openai.api_key"),
      model: await configService.getConfig("ai.openai.model"),
      temperature: parseFloat(
        (await configService.getConfig("ai.openai.temperature")) || "0.7",
      ),
      maxTokens: parseInt(
        (await configService.getConfig("ai.openai.max_tokens")) || "4096",
      ),
    };

    // Claude configs
    configs.claude = {
      enabled: (await configService.getConfig("ai.claude.enabled")) === "true",
      apiKey: await configService.getConfig("ai.claude.api_key"),
      model: await configService.getConfig("ai.claude.model"),
      temperature: parseFloat(
        (await configService.getConfig("ai.claude.temperature")) || "0.7",
      ),
      maxTokens: parseInt(
        (await configService.getConfig("ai.claude.max_tokens")) || "4096",
      ),
    };

    logger.info(
      `📊 Individual configs loaded: activeProvider=${configs.activeProvider}, geminiEnabled=${configs.gemini.enabled}, openaiEnabled=${configs.openai.enabled}, claudeEnabled=${configs.claude.enabled}`,
    );

    return configs;
  }

  /**
   * MERGE LOGIC - Individual configs override JSON configs
   */
  private async mergeConfigs(
    jsonProviders: AIProviderConfig[],
    individualConfigs: Record<string, any>,
  ): Promise<AIProviderConfig[]> {
    const merged: AIProviderConfig[] = [];

    for (const provider of jsonProviders) {
      const mergedProvider = { ...provider };

      // Apply individual config overrides based on provider type
      if (provider.provider === "google") {
        if (individualConfigs.gemini.enabled !== undefined) {
          mergedProvider.enabled = individualConfigs.gemini.enabled;
        }
        if (individualConfigs.gemini.apiKey) {
          mergedProvider.apiKey = individualConfigs.gemini.apiKey;
        }
        if (individualConfigs.gemini.model) {
          mergedProvider.model = individualConfigs.gemini.model;
        }
        if (individualConfigs.gemini.endpoint) {
          mergedProvider.endpoint = individualConfigs.gemini.endpoint;
        }
        if (individualConfigs.gemini.temperature) {
          mergedProvider.temperature = individualConfigs.gemini.temperature;
        }
        if (individualConfigs.gemini.maxTokens) {
          mergedProvider.maxTokens = individualConfigs.gemini.maxTokens;
        }
      } else if (provider.provider === "openai") {
        if (individualConfigs.openai.enabled !== undefined) {
          mergedProvider.enabled = individualConfigs.openai.enabled;
        }
        if (individualConfigs.openai.apiKey) {
          mergedProvider.apiKey = individualConfigs.openai.apiKey;
        }
        if (individualConfigs.openai.model) {
          mergedProvider.model = individualConfigs.openai.model;
        }
        if (individualConfigs.openai.temperature) {
          mergedProvider.temperature = individualConfigs.openai.temperature;
        }
        if (individualConfigs.openai.maxTokens) {
          mergedProvider.maxTokens = individualConfigs.openai.maxTokens;
        }
      } else if (provider.provider === "anthropic") {
        if (individualConfigs.claude.enabled !== undefined) {
          mergedProvider.enabled = individualConfigs.claude.enabled;
        }
        if (individualConfigs.claude.apiKey) {
          mergedProvider.apiKey = individualConfigs.claude.apiKey;
        }
        if (individualConfigs.claude.model) {
          mergedProvider.model = individualConfigs.claude.model;
        }
        if (individualConfigs.claude.temperature) {
          mergedProvider.temperature = individualConfigs.claude.temperature;
        }
        if (individualConfigs.claude.maxTokens) {
          mergedProvider.maxTokens = individualConfigs.claude.maxTokens;
        }
      }

      // Force enable active provider
      if (provider.id === individualConfigs.activeProvider) {
        mergedProvider.enabled = true;
        logger.info(`🎯 Force-enabled active provider: ${provider.id}`);
      }

      merged.push(mergedProvider);
    }

    return merged;
  }

  /**
   * Sync unified config back to database
   */
  private async syncToDatabase(
    unifiedConfig: AIProviderConfig[],
  ): Promise<void> {
    try {
      // Update JSON config with merged data
      const jsonValue = JSON.stringify(unifiedConfig, null, 2);
      await configService.setConfig("ai_providers_list", jsonValue);

      logger.info("✅ Synchronized unified config back to database");
    } catch (error) {
      logger.error(
        "Failed to sync to database:",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  /**
   * Default providers if no config exists
   */
  private getDefaultProviders(): AIProviderConfig[] {
    return [
      {
        id: "gemini-2.5-flash",
        name: "Gemini 2.5 Flash",
        model: "gemini-2.5-flash",
        provider: "google",
        apiKey: "",
        enabled: false,
        endpoint:
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        maxTokens: 8192,
        temperature: 0.7,
        pricing: { per: 1000000, input: 0.075, output: 0.3 },
        description: "Google Gemini 2.5 Flash - Fast and cost-effective",
      },
      {
        id: "gpt-4o-mini",
        name: "GPT-4o Mini",
        model: "gpt-4o-mini",
        provider: "openai",
        apiKey: "",
        enabled: false,
        endpoint: "https://api.openai.com/v1/chat/completions",
        maxTokens: 16384,
        temperature: 0.7,
        pricing: { per: 1000000, input: 0.15, output: 0.6 },
        description: "OpenAI GPT-4o Mini - Fast and affordable",
      },
    ];
  }
}

// Export singleton instance
export const aiConfigSync = AIConfigSyncService.getInstance();
