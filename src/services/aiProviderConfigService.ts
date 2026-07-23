/**
 * AI Provider Configuration Service
 * Quản lý cấu hình AI providers trong app_config.ai_providers_list
 */

import { configService } from "./configService";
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
  pricing?: {
    per: number;
    input: number;
    output: number;
  };
  description?: string;
}

export class AIProviderConfigService {
  /**
   * Lấy danh sách tất cả providers từ config (theo tham số ai.config_source)
   */
  async getAllProviders(): Promise<AIProvider[]> {
    try {
      // Check config source parameter
      const configSource =
        (await configService.getConfig("ai.config_source")) || "individual"; // default to individual

      if (configSource === "json") {
        return this.getProvidersFromJSON();
      } else {
        return this.getProvidersFromIndividualConfigs();
      }
    } catch (error) {
      logger.error(
        "Failed to load providers:",
        error instanceof Error ? error.message : String(error),
      );
      return [];
    }
  }

  /**
   * Load providers từ JSON config
   */
  private async getProvidersFromJSON(): Promise<AIProvider[]> {
    logger.info("📋 Loading providers from JSON config (ai_providers_list)");

    const jsonConfig = await configService.getConfig("ai_providers_list");
    if (!jsonConfig) {
      logger.warn("No ai_providers_list found");
      return [];
    }

    return JSON.parse(jsonConfig);
  }

  /**
   * Load providers từ individual configs (dynamic từ database)
   */
  private async getProvidersFromIndividualConfigs(): Promise<AIProvider[]> {
    logger.info(
      "📋 Loading providers from individual configs (DYNAMIC from database)",
    );

    const providers: AIProvider[] = [];

    // ✅ Gemini from REAL database config (không hardcode)
    const geminiEnabled =
      (await configService.getConfig("ai.gemini.enabled")) === "true";
    const geminiApiKey =
      (await configService.getConfig("ai.gemini.api_key")) || "";
    const geminiModel =
      (await configService.getConfig("ai.gemini.model")) ||
      "gemini-1.5-flash-latest";
    const geminiEndpoint =
      (await configService.getConfig("ai.gemini.endpoint")) ||
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`;

    logger.info(
      `📊 Gemini config from database: enabled=${geminiEnabled}, hasApiKey=${!!geminiApiKey}, model=${geminiModel}`,
    );

    if (geminiEnabled || geminiApiKey) {
      providers.push({
        id: geminiModel,
        name: `Google ${geminiModel}`,
        model: geminiModel,
        provider: "google",
        apiKey: geminiApiKey,
        enabled: geminiEnabled,
        endpoint: geminiEndpoint,
        maxTokens: parseInt(
          (await configService.getConfig("ai.gemini.max_tokens")) || "8192",
        ),
        temperature: parseFloat(
          (await configService.getConfig("ai.gemini.temperature")) || "0.7",
        ),
        description: `Google Gemini from database config`,
      });
    }

    // ✅ OpenAI from REAL database config
    const openaiEnabled =
      (await configService.getConfig("ai.openai.enabled")) === "true";
    const openaiApiKey =
      (await configService.getConfig("ai.openai.api_key")) || "";
    const openaiModel =
      (await configService.getConfig("ai.openai.model")) || "gpt-4o-mini";

    if (openaiEnabled || openaiApiKey) {
      providers.push({
        id: openaiModel,
        name: `OpenAI ${openaiModel}`,
        model: openaiModel,
        provider: "openai",
        apiKey: openaiApiKey,
        enabled: openaiEnabled,
        endpoint: "https://api.openai.com/v1/chat/completions",
        maxTokens: parseInt(
          (await configService.getConfig("ai.openai.max_tokens")) || "4096",
        ),
        temperature: parseFloat(
          (await configService.getConfig("ai.openai.temperature")) || "0.7",
        ),
        description: `OpenAI from database config`,
      });
    }

    // ✅ Claude from REAL database config
    const claudeEnabled =
      (await configService.getConfig("ai.claude.enabled")) === "true";
    const claudeApiKey =
      (await configService.getConfig("ai.claude.api_key")) || "";
    const claudeModel =
      (await configService.getConfig("ai.claude.model")) ||
      "claude-3-haiku-20240307";

    if (claudeEnabled || claudeApiKey) {
      providers.push({
        id: claudeModel,
        name: `Anthropic ${claudeModel}`,
        model: claudeModel,
        provider: "anthropic",
        apiKey: claudeApiKey,
        enabled: claudeEnabled,
        endpoint: "https://api.anthropic.com/v1/messages",
        maxTokens: parseInt(
          (await configService.getConfig("ai.claude.max_tokens")) || "8192",
        ),
        temperature: parseFloat(
          (await configService.getConfig("ai.claude.temperature")) || "0.7",
        ),
        description: `Claude from database config`,
      });
    }

    return providers;
  }

  /**
   * Set config source mode
   */
  async setConfigSource(source: "json" | "individual"): Promise<boolean> {
    try {
      await configService.setConfig("ai.config_source", source);
      logger.info(`Set AI config source to: ${source}`);
      return true;
    } catch (error) {
      logger.error(
        "Failed to set config source:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Get current config source - DYNAMIC
   */
  async getConfigSource(): Promise<"json" | "individual"> {
    // ✅ Read from actual database config
    const source =
      (await configService.getConfig("ai.config_source")) || "individual";
    return source as "json" | "individual";
  }

  /**
   * Lấy provider theo ID
   */
  async getProvider(id: string): Promise<AIProvider | null> {
    const providers = await this.getAllProviders();
    return providers.find((p) => p.id === id) || null;
  }

  /**
   * Lấy providers đã enabled
   */
  async getEnabledProviders(): Promise<AIProvider[]> {
    const providers = await this.getAllProviders();
    return providers.filter((p) => p.enabled);
  }

  /**
   * Update một provider (enable/disable, thay đổi API key, etc.)
   */
  async updateProvider(
    id: string,
    updates: Partial<AIProvider>,
  ): Promise<boolean> {
    try {
      const providers = await this.getAllProviders();
      const index = providers.findIndex((p) => p.id === id);

      if (index === -1) {
        logger.error(`Provider ${id} not found`);
        return false;
      }

      // Merge updates
      providers[index] = { ...providers[index], ...updates };

      // Save back to config
      await configService.setConfig(
        "ai_providers_list",
        JSON.stringify(providers, null, 2),
      );

      logger.info(`Updated provider ${id}:`, Object.keys(updates).join(", "));
      return true;
    } catch (error) {
      logger.error(
        "Failed to update provider:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Enable/disable provider
   */
  async toggleProvider(id: string, enabled: boolean): Promise<boolean> {
    return this.updateProvider(id, { enabled });
  }

  /**
   * Set API key cho provider
   */
  async setAPIKey(id: string, apiKey: string): Promise<boolean> {
    return this.updateProvider(id, { apiKey });
  }

  /**
   * Thêm provider mới
   */
  async addProvider(provider: AIProvider): Promise<boolean> {
    try {
      const providers = await this.getAllProviders();

      // Check if already exists
      if (providers.find((p) => p.id === provider.id)) {
        logger.error(`Provider ${provider.id} already exists`);
        return false;
      }

      providers.push(provider);

      await configService.setConfig(
        "ai_providers_list",
        JSON.stringify(providers, null, 2),
      );

      logger.info(`Added new provider: ${provider.id}`);
      return true;
    } catch (error) {
      logger.error(
        "Failed to add provider:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Xóa provider
   */
  async removeProvider(id: string): Promise<boolean> {
    try {
      const providers = await this.getAllProviders();
      const filtered = providers.filter((p) => p.id !== id);

      if (filtered.length === providers.length) {
        logger.error(`Provider ${id} not found`);
        return false;
      }

      await configService.setConfig(
        "ai_providers_list",
        JSON.stringify(filtered, null, 2),
      );

      logger.info(`Removed provider: ${id}`);
      return true;
    } catch (error) {
      logger.error(
        "Failed to remove provider:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Get/Set active provider
   */
  async getActiveProvider(): Promise<string | null> {
    // ✅ Read from actual database config
    return await configService.getConfig("ai.active_provider");
  }

  async setActiveProvider(id: string): Promise<boolean> {
    try {
      // Verify provider exists and is enabled
      const provider = await this.getProvider(id);
      if (!provider) {
        logger.error(`Provider ${id} not found`);
        return false;
      }

      if (!provider.enabled) {
        logger.error(`Provider ${id} is disabled`);
        return false;
      }

      await configService.setConfig("ai.active_provider", id);
      logger.info(`Set active provider: ${id}`);
      return true;
    } catch (error) {
      logger.error(
        "Failed to set active provider:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }
}

// Export singleton instance
export const aiProviderConfig = new AIProviderConfigService();
