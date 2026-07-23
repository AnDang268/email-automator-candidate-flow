/**
 * 🤖 Enhanced AI Provider Service
 *
 * Manages multiple AI providers with toggle on/off functionality
 * and unified configuration management
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export type AIProviderType =
  | "gemini"
  | "openai"
  | "claude"
  | "azure_openai"
  | "huggingface"
  | "local_llm"
  | "custom";

export interface AIProviderConfig {
  id: string;
  provider_type: AIProviderType;
  name: string;
  description?: string;
  is_enabled: boolean;
  is_primary: boolean;
  api_key?: string;
  api_endpoint?: string;
  model_name?: string;
  max_tokens?: number;
  temperature?: number;
  settings: Record<string, any>;
  features_supported: string[];
  rate_limit?: {
    requests_per_minute: number;
    requests_per_day: number;
  };
  created_at?: string;
  updated_at?: string;
}

export interface AIProviderTestResult {
  success: boolean;
  response_time?: number;
  model_info?: string;
  error?: string;
}

export interface AISystemStatus {
  total_providers: number;
  enabled_providers: number;
  primary_provider?: AIProviderConfig;
  available_features: string[];
  system_health: "healthy" | "degraded" | "offline";
}

class EnhancedAIProviderService {
  private readonly COMPONENT_NAME = "EnhancedAIProviderService";

  /**
   * Get all AI provider configurations
   */
  async getAllProviders(): Promise<AIProviderConfig[]> {
    try {
      logger.debug(
        "Fetching all AI provider configurations",
        {},
        this.COMPONENT_NAME,
      );

      // For now, return default configurations
      // In production, this would come from database
      return this.getDefaultProviders();
    } catch (error) {
      logger.error(
        "Failed to get AI providers",
        { error },
        this.COMPONENT_NAME,
      );
      throw error;
    }
  }

  /**
   * Get enabled AI providers
   */
  async getEnabledProviders(): Promise<AIProviderConfig[]> {
    try {
      const allProviders = await this.getAllProviders();
      return allProviders.filter((provider) => provider.is_enabled);
    } catch (error) {
      logger.error(
        "Failed to get enabled providers",
        { error },
        this.COMPONENT_NAME,
      );
      throw error;
    }
  }

  /**
   * Get primary (active) AI provider
   */
  async getPrimaryProvider(): Promise<AIProviderConfig | null> {
    try {
      const providers = await this.getEnabledProviders();
      return providers.find((provider) => provider.is_primary) || null;
    } catch (error) {
      logger.error(
        "Failed to get primary provider",
        { error },
        this.COMPONENT_NAME,
      );
      return null;
    }
  }

  /**
   * Save provider configuration
   */
  async saveProvider(
    config: Partial<AIProviderConfig>,
  ): Promise<AIProviderConfig> {
    try {
      logger.info(
        "Saving AI provider configuration",
        {
          provider: config.provider_type,
          name: config.name,
        },
        this.COMPONENT_NAME,
      );

      // In production, save to database
      // For now, simulate saving
      const savedConfig: AIProviderConfig = {
        id: config.id || this.generateId(),
        provider_type: config.provider_type!,
        name: config.name!,
        description: config.description,
        is_enabled: config.is_enabled ?? false,
        is_primary: config.is_primary ?? false,
        api_key: config.api_key,
        api_endpoint: config.api_endpoint,
        model_name: config.model_name,
        max_tokens: config.max_tokens,
        temperature: config.temperature,
        settings: config.settings || {},
        features_supported: config.features_supported || [],
        rate_limit: config.rate_limit,
        updated_at: new Date().toISOString(),
      };

      logger.info(
        "AI provider configuration saved",
        {
          id: savedConfig.id,
          provider: savedConfig.provider_type,
        },
        this.COMPONENT_NAME,
      );

      return savedConfig;
    } catch (error) {
      logger.error("Failed to save provider", { error }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Toggle provider enabled state
   */
  async toggleProvider(providerId: string, enabled: boolean): Promise<void> {
    try {
      logger.info(
        "Toggling provider state",
        { providerId, enabled },
        this.COMPONENT_NAME,
      );

      // In production, update database
      // For now, simulate toggle

      logger.info(
        "Provider state toggled",
        { providerId, enabled },
        this.COMPONENT_NAME,
      );
    } catch (error) {
      logger.error(
        "Failed to toggle provider",
        { error, providerId },
        this.COMPONENT_NAME,
      );
      throw error;
    }
  }

  /**
   * Set primary provider
   */
  async setPrimaryProvider(providerId: string): Promise<void> {
    try {
      logger.info(
        "Setting primary provider",
        { providerId },
        this.COMPONENT_NAME,
      );

      // In production:
      // 1. Set all providers is_primary = false
      // 2. Set selected provider is_primary = true
      // 3. Ensure selected provider is enabled

      logger.info("Primary provider set", { providerId }, this.COMPONENT_NAME);
    } catch (error) {
      logger.error(
        "Failed to set primary provider",
        { error, providerId },
        this.COMPONENT_NAME,
      );
      throw error;
    }
  }

  /**
   * Test AI provider connection
   */
  async testProvider(providerId: string): Promise<AIProviderTestResult> {
    try {
      logger.debug("Testing AI provider", { providerId }, this.COMPONENT_NAME);

      const providers = await this.getAllProviders();
      const provider = providers.find((p) => p.id === providerId);

      if (!provider) {
        return {
          success: false,
          error: "Provider not found",
        };
      }

      if (!provider.is_enabled) {
        return {
          success: false,
          error: "Provider is disabled",
        };
      }

      // Test based on provider type
      return await this.performProviderTest(provider);
    } catch (error) {
      logger.error(
        "Provider test failed",
        { error, providerId },
        this.COMPONENT_NAME,
      );
      return {
        success: false,
        error: String(error),
      };
    }
  }

  /**
   * Get system status
   */
  async getSystemStatus(): Promise<AISystemStatus> {
    try {
      const allProviders = await this.getAllProviders();
      const enabledProviders = allProviders.filter((p) => p.is_enabled);
      const primaryProvider = enabledProviders.find((p) => p.is_primary);

      const availableFeatures = [
        ...new Set(enabledProviders.flatMap((p) => p.features_supported)),
      ];

      let systemHealth: AISystemStatus["system_health"] = "offline";
      if (enabledProviders.length > 0) {
        systemHealth = primaryProvider ? "healthy" : "degraded";
      }

      return {
        total_providers: allProviders.length,
        enabled_providers: enabledProviders.length,
        primary_provider: primaryProvider,
        available_features: availableFeatures,
        system_health: systemHealth,
      };
    } catch (error) {
      logger.error(
        "Failed to get system status",
        { error },
        this.COMPONENT_NAME,
      );
      throw error;
    }
  }

  /**
   * Get provider type options for UI
   */
  getProviderTypeOptions(): Array<{
    value: AIProviderType;
    label: string;
    description: string;
    features: string[];
  }> {
    return [
      {
        value: "gemini",
        label: "Google Gemini",
        description: "Google's advanced AI model with multimodal capabilities",
        features: [
          "text_generation",
          "code_generation",
          "content_analysis",
          "multimodal",
        ],
      },
      {
        value: "openai",
        label: "OpenAI GPT",
        description: "OpenAI's GPT models for text and code generation",
        features: [
          "text_generation",
          "code_generation",
          "conversation",
          "content_analysis",
        ],
      },
      {
        value: "claude",
        label: "Anthropic Claude",
        description:
          "Anthropic's Claude AI for helpful, harmless, and honest AI",
        features: [
          "text_generation",
          "code_generation",
          "analysis",
          "reasoning",
        ],
      },
      {
        value: "azure_openai",
        label: "Azure OpenAI",
        description: "OpenAI models through Microsoft Azure platform",
        features: ["text_generation", "code_generation", "enterprise_security"],
      },
      {
        value: "huggingface",
        label: "Hugging Face",
        description: "Open-source models from Hugging Face Hub",
        features: ["text_generation", "specialized_models", "open_source"],
      },
      {
        value: "local_llm",
        label: "Local LLM",
        description: "Self-hosted large language models",
        features: ["privacy", "offline", "custom_models"],
      },
      {
        value: "custom",
        label: "Custom Provider",
        description: "Custom AI provider integration",
        features: ["custom_api", "flexible_integration"],
      },
    ];
  }

  /**
   * Get default provider configurations
   */
  private getDefaultProviders(): AIProviderConfig[] {
    return [
      {
        id: "gemini-default",
        provider_type: "gemini",
        name: "Google Gemini Pro",
        description: "Google's advanced AI model for text and code generation",
        is_enabled: false,
        is_primary: false,
        api_endpoint: "https://generativelanguage.googleapis.com/v1beta/",
        model_name: "gemini-pro",
        max_tokens: 2048,
        temperature: 0.7,
        settings: {
          safety_settings: "default",
          generation_config: {
            candidate_count: 1,
            stop_sequences: [],
          },
        },
        features_supported: [
          "text_generation",
          "code_generation",
          "content_analysis",
          "multimodal",
        ],
        rate_limit: {
          requests_per_minute: 60,
          requests_per_day: 1500,
        },
      },
      {
        id: "openai-default",
        provider_type: "openai",
        name: "OpenAI GPT-4",
        description: "OpenAI's most advanced language model",
        is_enabled: false,
        is_primary: false,
        api_endpoint: "https://api.openai.com/v1/",
        model_name: "gpt-4",
        max_tokens: 4096,
        temperature: 0.7,
        settings: {
          presence_penalty: 0,
          frequency_penalty: 0,
          top_p: 1,
        },
        features_supported: [
          "text_generation",
          "code_generation",
          "conversation",
          "content_analysis",
        ],
        rate_limit: {
          requests_per_minute: 40,
          requests_per_day: 1000,
        },
      },
      {
        id: "claude-default",
        provider_type: "claude",
        name: "Claude 3 Sonnet",
        description: "Anthropic's balanced model for most tasks",
        is_enabled: false,
        is_primary: false,
        api_endpoint: "https://api.anthropic.com/v1/",
        model_name: "claude-3-sonnet-20240229",
        max_tokens: 4096,
        temperature: 0.7,
        settings: {
          system_prompt: "You are a helpful AI assistant.",
          stop_sequences: [],
        },
        features_supported: [
          "text_generation",
          "code_generation",
          "analysis",
          "reasoning",
        ],
        rate_limit: {
          requests_per_minute: 50,
          requests_per_day: 1200,
        },
      },
    ];
  }

  /**
   * Perform actual provider test
   */
  private async performProviderTest(
    provider: AIProviderConfig,
  ): Promise<AIProviderTestResult> {
    const startTime = Date.now();

    try {
      switch (provider.provider_type) {
        case "gemini":
          return await this.testGeminiProvider(provider);
        case "openai":
          return await this.testOpenAIProvider(provider);
        case "claude":
          return await this.testClaudeProvider(provider);
        default:
          return {
            success: false,
            error: `Testing not implemented for ${provider.provider_type}`,
          };
      }
    } catch (error) {
      return {
        success: false,
        response_time: Date.now() - startTime,
        error: String(error),
      };
    }
  }

  /**
   * Test Gemini provider
   */
  private async testGeminiProvider(
    provider: AIProviderConfig,
  ): Promise<AIProviderTestResult> {
    try {
      if (!provider.api_key) {
        return { success: false, error: "API key not configured" };
      }

      // Import Gemini service dynamically
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(provider.api_key);
      const model = genAI.getGenerativeModel({
        model: provider.model_name || "gemini-pro",
      });

      const startTime = Date.now();
      const result = await model.generateContent(
        'Say "Hello, I am working!" - this is just a test.',
      );
      const response = await result.response;
      const responseTime = Date.now() - startTime;

      return {
        success: true,
        response_time: responseTime,
        model_info: provider.model_name || "gemini-pro",
      };
    } catch (error) {
      return {
        success: false,
        error: `Gemini test failed: ${error}`,
      };
    }
  }

  /**
   * Test OpenAI provider
   */
  private async testOpenAIProvider(
    provider: AIProviderConfig,
  ): Promise<AIProviderTestResult> {
    try {
      if (!provider.api_key) {
        return { success: false, error: "API key not configured" };
      }

      const startTime = Date.now();
      const response = await fetch(`${provider.api_endpoint}chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${provider.api_key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: provider.model_name || "gpt-3.5-turbo",
          messages: [
            {
              role: "user",
              content: 'Say "Hello, I am working!" - this is just a test.',
            },
          ],
          max_tokens: 50,
        }),
      });

      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      return {
        success: true,
        response_time: responseTime,
        model_info: data.model || provider.model_name,
      };
    } catch (error) {
      return {
        success: false,
        error: `OpenAI test failed: ${error}`,
      };
    }
  }

  /**
   * Test Claude provider
   */
  private async testClaudeProvider(
    provider: AIProviderConfig,
  ): Promise<AIProviderTestResult> {
    try {
      if (!provider.api_key) {
        return { success: false, error: "API key not configured" };
      }

      const startTime = Date.now();
      const response = await fetch(`${provider.api_endpoint}messages`, {
        method: "POST",
        headers: {
          "x-api-key": provider.api_key,
          "Content-Type": "application/json",
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: provider.model_name || "claude-3-sonnet-20240229",
          max_tokens: 50,
          messages: [
            {
              role: "user",
              content: 'Say "Hello, I am working!" - this is just a test.',
            },
          ],
        }),
      });

      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      return {
        success: true,
        response_time: responseTime,
        model_info: data.model || provider.model_name,
      };
    } catch (error) {
      return {
        success: false,
        error: `Claude test failed: ${error}`,
      };
    }
  }

  /**
   * Generate unique ID using cryptographically secure random
   */
  private generateId(): string {
    const array = new Uint8Array(9);
    crypto.getRandomValues(array);
    const secureRandom = Array.from(array, (byte) => byte.toString(36))
      .join("")
      .slice(0, 9);
    return `ai_${Date.now()}_${secureRandom}`;
  }
}

// Export singleton instance
export const enhancedAIProviderService = new EnhancedAIProviderService();
