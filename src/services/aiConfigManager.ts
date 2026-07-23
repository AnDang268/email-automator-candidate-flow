/**
 * AI Configuration Manager
 * Quản lý đồng nhất tất cả AI configs trong app_config table
 */

import { configService } from "./configService";
import { logger } from "@/utils/logger";

export interface AIProviderSettings {
  id: string;
  name: string;
  provider: "google" | "openai" | "anthropic";
  enabled: boolean;
  apiKey: string;
  model: string;
  endpoint: string;
  temperature: number;
  maxTokens: number;
  description?: string;
}

export class AIConfigManager {
  /**
   * Đọc tất cả AI configs từ app_config table
   */
  async getAllAIConfigs(): Promise<AIProviderSettings[]> {
    try {
      const providers: AIProviderSettings[] = [];

      // 1. Đọc Gemini configs
      const gemini = await this.readProviderConfig("gemini", "google");
      if (gemini) providers.push(gemini);

      // 2. Đọc OpenAI configs
      const openai = await this.readProviderConfig("openai", "openai");
      if (openai) providers.push(openai);

      // 3. Đọc Claude configs
      const claude = await this.readProviderConfig("claude", "anthropic");
      if (claude) providers.push(claude);

      logger.info(`📊 Loaded ${providers.length} AI providers from database`);
      return providers;
    } catch (error) {
      logger.error(
        "Failed to load AI configs:",
        error instanceof Error ? error.message : String(error),
      );
      return [];
    }
  }

  /**
   * Đọc config của một provider từ app_config
   */
  private async readProviderConfig(
    configPrefix: string,
    providerType: "google" | "openai" | "anthropic",
  ): Promise<AIProviderSettings | null> {
    try {
      // Đọc các configs từ app_config table
      const enabled = await configService.getConfig(
        `ai.${configPrefix}.enabled`,
      );
      const apiKey = await configService.getConfig(
        `ai.${configPrefix}.api_key`,
      );
      const model = await configService.getConfig(`ai.${configPrefix}.model`);
      const endpoint = await configService.getConfig(
        `ai.${configPrefix}.endpoint`,
      );
      const temperature = await configService.getConfig(
        `ai.${configPrefix}.temperature`,
      );
      const maxTokens = await configService.getConfig(
        `ai.${configPrefix}.max_tokens`,
      );

      // Chỉ trả về nếu có ít nhất enabled hoặc apiKey
      if (!enabled && !apiKey) {
        return null;
      }

      // Tạo default values dựa trên provider type
      const defaults = this.getProviderDefaults(providerType, model || "");

      return {
        id: model || defaults.model,
        name: `${defaults.name} ${model || defaults.model}`,
        provider: providerType,
        enabled: enabled === "true",
        apiKey: apiKey || "",
        model: model || defaults.model,
        endpoint: endpoint || defaults.endpoint,
        temperature: temperature ? parseFloat(temperature) : 0.7,
        maxTokens: maxTokens ? parseInt(maxTokens) : defaults.maxTokens,
        description: `${defaults.name} from individual config`,
      };
    } catch (error) {
      logger.error(
        `Failed to read ${configPrefix} config:`,
        error instanceof Error ? error.message : String(error),
      );
      return null;
    }
  }

  /**
   * Lưu config của một provider xuống app_config
   */
  async saveProviderConfig(
    configPrefix: string,
    settings: Partial<AIProviderSettings>,
  ): Promise<boolean> {
    try {
      const updates: Array<{ key: string; value: string }> = [];

      if (settings.enabled !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.enabled`,
          value: settings.enabled.toString(),
        });
      }

      if (settings.apiKey !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.api_key`,
          value: settings.apiKey,
        });
      }

      if (settings.model !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.model`,
          value: settings.model,
        });
      }

      if (settings.endpoint !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.endpoint`,
          value: settings.endpoint,
        });
      }

      if (settings.temperature !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.temperature`,
          value: settings.temperature.toString(),
        });
      }

      if (settings.maxTokens !== undefined) {
        updates.push({
          key: `ai.${configPrefix}.max_tokens`,
          value: settings.maxTokens.toString(),
        });
      }

      // Batch update tất cả configs
      for (const update of updates) {
        await configService.setConfig(update.key, update.value);
      }

      logger.info(
        `✅ Saved ${configPrefix} config:`,
        updates.map((u) => u.key).join(", "),
      );
      return true;
    } catch (error) {
      logger.error(
        `Failed to save ${configPrefix} config:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Get/Set active provider
   */
  async getActiveProvider(): Promise<string | null> {
    return configService.getConfig("ai.active_provider");
  }

  async setActiveProvider(providerId: string): Promise<boolean> {
    try {
      await configService.setConfig("ai.active_provider", providerId);
      logger.info(`Set active provider: ${providerId}`);
      return true;
    } catch (error) {
      logger.error(
        "Failed to set active provider:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Toggle provider enabled/disabled
   */
  async toggleProvider(
    configPrefix: string,
    enabled: boolean,
  ): Promise<boolean> {
    return this.saveProviderConfig(configPrefix, { enabled });
  }

  /**
   * Set API key for provider
   */
  async setAPIKey(configPrefix: string, apiKey: string): Promise<boolean> {
    return this.saveProviderConfig(configPrefix, { apiKey });
  }

  /**
   * Get provider defaults
   */
  private getProviderDefaults(
    providerType: "google" | "openai" | "anthropic",
    model: string,
  ) {
    switch (providerType) {
      case "google":
        return {
          name: "Google Gemini",
          model: model || "gemini-2.5-flash",
          endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${model || "gemini-2.5-flash"}:generateContent`,
          maxTokens: 8192,
        };

      case "openai":
        return {
          name: "OpenAI",
          model: model || "gpt-4o-mini",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 16384,
        };

      case "anthropic":
        return {
          name: "Anthropic Claude",
          model: model || "claude-3-5-haiku",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 8192,
        };

      default:
        return {
          name: "Unknown",
          model: "unknown",
          endpoint: "",
          maxTokens: 4096,
        };
    }
  }

  /**
   * Tạo cấu hình mới cho provider
   */
  async createProviderConfig(
    configPrefix: string,
    providerType: "google" | "openai" | "anthropic",
    settings: {
      enabled: boolean;
      apiKey: string;
      model?: string;
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<boolean> {
    try {
      const defaults = this.getProviderDefaults(
        providerType,
        settings.model || "",
      );

      const fullSettings: Partial<AIProviderSettings> = {
        enabled: settings.enabled,
        apiKey: settings.apiKey,
        model: settings.model || defaults.model,
        endpoint: defaults.endpoint,
        temperature: settings.temperature || 0.7,
        maxTokens: settings.maxTokens || defaults.maxTokens,
      };

      const success = await this.saveProviderConfig(configPrefix, fullSettings);

      if (success) {
        logger.info(`✅ Created new ${configPrefix} provider config`);
      }

      return success;
    } catch (error) {
      logger.error(
        `Failed to create ${configPrefix} config:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }
}

// Export singleton instance
export const aiConfigManager = new AIConfigManager();
