/**
 * AI Provider Adapter Service
 *
 * Adapts new ai_providers table to old AIConfigService interface
 * This allows existing code to work without massive refactoring
 *
 * OLD: app_config table with key-value pairs
 * NEW: ai_providers dedicated table
 */

import {
  aiProvidersTableService,
  type AIProvider as NewAIProvider,
} from "./aiProvidersTableService";

// Old interface (from aiConfigService.ts)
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

/**
 * Adapter to convert new table format to old interface
 */
function adaptProvider(newProvider: NewAIProvider): AIProvider {
  return {
    id: newProvider.id,
    name: newProvider.name,
    provider:
      newProvider.provider_type === "google"
        ? "google"
        : newProvider.provider_type === "openai"
          ? "openai"
          : newProvider.provider_type === "anthropic"
            ? "anthropic"
            : "google", // fallback
    model: newProvider.model,
    apiKey: newProvider.api_key,
    enabled: newProvider.enabled,
    endpoint: newProvider.endpoint,
    description: newProvider.description,
    maxTokens: newProvider.max_tokens,
    temperature: newProvider.temperature,
    // pricing not stored in new table, return undefined
    pricing: undefined,
  };
}

/**
 * Adapter Service - Provides old AIConfigService interface using new ai_providers table
 */
export class AIProviderAdapter {
  /**
   * Get list of AI providers (OLD interface)
   */
  static async getProvidersList(): Promise<AIProvider[]> {
    const result = await aiProvidersTableService.getProviders();

    if (!result.success || !result.data) {
      console.warn("Failed to get providers from new table:", result.error);
      return [];
    }

    return result.data.map(adaptProvider);
  }

  /**
   * Get active AI provider (OLD interface)
   */
  static async getActiveProvider(): Promise<AIProvider | null> {
    const result = await aiProvidersTableService.getActiveProvider();

    if (!result.success || !result.data) {
      console.warn(
        "Failed to get active provider from new table:",
        result.error,
      );
      return null;
    }

    return adaptProvider(result.data);
  }

  /**
   * Check if AI is enabled (at least one enabled provider with API key)
   */
  static async isEnabled(): Promise<boolean> {
    const providers = await this.getProvidersList();
    const activeProvider = await this.getActiveProvider();

    // AI is enabled if we have an active provider with API key
    return !!(
      activeProvider &&
      activeProvider.enabled &&
      activeProvider.apiKey
    );
  }

  /**
   * Get AI provider instance for use (compatible with old interface)
   */
  static async getProvider() {
    const provider = await this.getActiveProvider();

    if (!provider || !provider.enabled) {
      return null;
    }

    switch (provider.provider) {
      case "google": {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        if (!provider.apiKey) {
          throw new Error("Google AI API key not configured in database");
        }
        return new GoogleGenerativeAI(provider.apiKey).getGenerativeModel({
          model: provider.model,
        });
      }

      case "openai":
        console.warn("OpenAI provider not yet implemented");
        return null;

      case "anthropic":
        console.warn("Anthropic provider not yet implemented");
        return null;

      default:
        return null;
    }
  }
}
