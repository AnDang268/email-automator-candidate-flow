/**
 * 🔄 Configuration Migration Service
 *
 * Migrates hardcoded constants to app_config table
 * and provides fallback mechanism for configuration loading
 */

import { configService } from "./configService";
import {
  AI_MODELS,
  EMAIL,
  AI_CONFIG,
  NETWORK,
  PERFORMANCE,
} from "@/config/constants";

export class ConfigMigrationService {
  private static migrationCache = new Map<string, any>();

  /**
   * Get configuration value with fallback to constants
   */
  static async getConfigWithFallback<T>(
    configKey: string,
    constantFallback: T,
    description?: string,
  ): Promise<T> {
    try {
      // Try to get from app_config first
      const configValue = await configService.getConfig(configKey);

      if (configValue !== null && configValue !== undefined) {
        return configValue as T;
      }

      // If not found, migrate constant to config
      if (description) {
        await this.migrateConstantToConfig(
          configKey,
          constantFallback,
          description,
        );
      }

      return constantFallback;
    } catch (error) {
      console.warn(
        `Failed to load config ${configKey}, using fallback:`,
        error,
      );
      return constantFallback;
    }
  }

  /**
   * Migrate a constant value to app_config table
   */
  private static async migrateConstantToConfig(
    key: string,
    value: any,
    description: string,
  ): Promise<void> {
    try {
      const stringValue =
        typeof value === "string" ? value : JSON.stringify(value);
      await configService.setConfig(key, stringValue, { description });
      console.log(`✅ Migrated constant to config: ${key} = ${stringValue}`);
    } catch (error) {
      console.warn(`Failed to migrate constant ${key}:`, error);
    }
  }

  /**
   * AI Model Configuration
   */
  static async getAIModel(
    provider: "gemini" | "openai" | "claude",
    variant?: string,
  ): Promise<string> {
    const baseKey = `ai.providers.${provider}`;

    switch (provider) {
      case "gemini":
        if (variant === "pro") {
          return this.getConfigWithFallback(
            `${baseKey}.model.pro`,
            AI_MODELS.GEMINI.PRO,
            "Gemini Pro model name",
          );
        }
        return this.getConfigWithFallback(
          `${baseKey}.model.default`,
          AI_MODELS.GEMINI.DEFAULT,
          "Default Gemini model name",
        );

      case "openai":
        if (variant === "gpt4") {
          return this.getConfigWithFallback(
            `${baseKey}.model.gpt4`,
            AI_MODELS.OPENAI.GPT4O,
            "GPT-4 model name",
          );
        }
        return this.getConfigWithFallback(
          `${baseKey}.model.default`,
          AI_MODELS.OPENAI.DEFAULT,
          "Default OpenAI model name",
        );

      case "claude":
        return this.getConfigWithFallback(
          `${baseKey}.model.default`,
          AI_MODELS.CLAUDE.DEFAULT,
          "Default Claude model name",
        );

      default:
        throw new Error(`Unknown AI provider: ${provider}`);
    }
  }

  /**
   * Email Configuration
   */
  static async getEmailConfig(
    type: "sender" | "support" | "hr" | "it",
  ): Promise<string> {
    const configMap = {
      sender: {
        key: "email.default_sender",
        fallback: EMAIL.COMPANY.DEFAULT_SENDER,
        desc: "Default email sender",
      },
      support: {
        key: "email.support_email",
        fallback: EMAIL.COMPANY.SUPPORT_EMAIL,
        desc: "Support email address",
      },
      hr: {
        key: "email.hr_email",
        fallback: EMAIL.COMPANY.HR_EMAIL,
        desc: "HR email address",
      },
      it: {
        key: "email.it_email",
        fallback: EMAIL.COMPANY.IT_EMAIL,
        desc: "IT email address",
      },
    };

    const config = configMap[type];
    return this.getConfigWithFallback(config.key, config.fallback, config.desc);
  }

  /**
   * Network Configuration
   */
  static async getNetworkConfig(
    env: "development" | "production" = "development",
  ): Promise<{
    baseUrl: string;
    apiUrl: string;
    emailApiUrl: string;
  }> {
    if (env === "production") {
      return {
        baseUrl: await this.getConfigWithFallback(
          "network.base_url",
          NETWORK.PRODUCTION.BASE_URL,
          "Production base URL",
        ),
        apiUrl: await this.getConfigWithFallback(
          "network.api_url",
          NETWORK.PRODUCTION.API_URL,
          "Production API URL",
        ),
        emailApiUrl: await this.getConfigWithFallback(
          "network.email_api_url",
          NETWORK.PRODUCTION.API_URL,
          "Production email API URL",
        ),
      };
    }

    return {
      baseUrl: await this.getConfigWithFallback(
        "network.dev_base_url",
        NETWORK.DEVELOPMENT.BASE_URL,
        "Development base URL",
      ),
      apiUrl: await this.getConfigWithFallback(
        "network.dev_api_url",
        NETWORK.DEVELOPMENT.API_URL,
        "Development API URL",
      ),
      emailApiUrl: await this.getConfigWithFallback(
        "network.dev_email_api_url",
        NETWORK.DEVELOPMENT.EMAIL_API_URL,
        "Development email API URL",
      ),
    };
  }

  /**
   * AI Processing Configuration
   */
  static async getAIProcessingConfig(
    type: "extraction" | "creative" | "analysis" | "default" = "default",
  ): Promise<{
    temperature: number;
    maxTokens: number;
  }> {
    const tempMap = {
      extraction: AI_CONFIG.TEMPERATURE.EXTRACTION,
      creative: AI_CONFIG.TEMPERATURE.CREATIVE,
      analysis: AI_CONFIG.TEMPERATURE.ANALYSIS,
      default: AI_CONFIG.TEMPERATURE.DEFAULT,
    };

    const tokenMap = {
      extraction: AI_CONFIG.MAX_TOKENS.EXTRACTION,
      creative: AI_CONFIG.MAX_TOKENS.LONG_RESPONSE,
      analysis: AI_CONFIG.MAX_TOKENS.DEFAULT,
      default: AI_CONFIG.MAX_TOKENS.DEFAULT,
    };

    return {
      temperature: await this.getConfigWithFallback(
        `ai.processing.${type}.temperature`,
        tempMap[type],
        `AI temperature for ${type} tasks`,
      ),
      maxTokens: await this.getConfigWithFallback(
        `ai.processing.${type}.max_tokens`,
        tokenMap[type],
        `AI max tokens for ${type} tasks`,
      ),
    };
  }

  /**
   * Performance Configuration
   */
  static async getPerformanceConfig(): Promise<{
    toastDelay: number;
    batchSize: number;
    retryDelay: number;
    sessionTimeout: number;
  }> {
    return {
      toastDelay: await this.getConfigWithFallback(
        "ui.toast_delay",
        PERFORMANCE.TOAST_REMOVE_DELAY,
        "Toast auto-remove delay (ms)",
      ),
      batchSize: await this.getConfigWithFallback(
        "processing.batch_size",
        PERFORMANCE.BATCH_SIZE,
        "Default batch processing size",
      ),
      retryDelay: await this.getConfigWithFallback(
        "processing.retry_delay",
        PERFORMANCE.RETRY_DELAY,
        "Default retry delay (ms)",
      ),
      sessionTimeout: await this.getConfigWithFallback(
        "auth.session_timeout",
        PERFORMANCE.SESSION_TIMEOUT,
        "User session timeout (seconds)",
      ),
    };
  }

  /**
   * Bulk migrate all constants to app_config
   */
  static async migrateAllConstants(): Promise<void> {
    console.log("🔄 Starting bulk constants migration...");

    try {
      // Migrate AI models
      await this.getAIModel("gemini");
      await this.getAIModel("gemini", "pro");
      await this.getAIModel("openai");
      await this.getAIModel("openai", "gpt4");
      await this.getAIModel("claude");

      // Migrate email config
      await this.getEmailConfig("sender");
      await this.getEmailConfig("support");
      await this.getEmailConfig("hr");
      await this.getEmailConfig("it");

      // Migrate network config
      await this.getNetworkConfig("development");
      await this.getNetworkConfig("production");

      // Migrate AI processing config
      await this.getAIProcessingConfig("extraction");
      await this.getAIProcessingConfig("creative");
      await this.getAIProcessingConfig("analysis");

      // Migrate performance config
      await this.getPerformanceConfig();

      console.log("✅ Constants migration completed successfully!");
    } catch (error) {
      console.error("❌ Constants migration failed:", error);
    }
  }
}

export const configMigrationService = new ConfigMigrationService();
