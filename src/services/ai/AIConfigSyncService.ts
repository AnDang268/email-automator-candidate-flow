/**
 * @deprecated AIConfigSyncService is deprecated.
 * Use AIConfigService as the Single Source of Truth for all AI configurations.
 * This adapter ensures backward compatibility by proxying to AIConfigService.
 */

import { AIConfigService } from "../aiConfigService";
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
   * Lấy danh sách AI provider đồng bộ qua AIConfigService
   */
  async getUnifiedAIConfig(): Promise<AIProviderConfig[]> {
    logger.info("🔄 Fetching unified AI config via canonical AIConfigService...");
    try {
      const providers = await AIConfigService.getProvidersList();
      return providers.map((p) => ({
        id: p.id,
        name: p.name,
        model: p.model,
        provider: p.provider,
        apiKey: p.apiKey || "",
        enabled: p.enabled,
        endpoint: p.endpoint || "",
        maxTokens: p.maxTokens ?? 8192,
        temperature: p.temperature ?? 0.7,
        pricing: p.pricing,
        description: p.description,
      }));
    } catch (error) {
      logger.error("Failed in getUnifiedAIConfig:", error);
      return [];
    }
  }

  async getActiveProvider(): Promise<AIProviderConfig | null> {
    try {
      const active = await AIConfigService.getActiveProvider();
      if (!active) return null;
      return {
        id: active.id,
        name: active.name,
        model: active.model,
        provider: active.provider,
        apiKey: active.apiKey || "",
        enabled: active.enabled,
        endpoint: active.endpoint || "",
        maxTokens: active.maxTokens ?? 8192,
        temperature: active.temperature ?? 0.7,
        pricing: active.pricing,
        description: active.description,
      };
    } catch {
      return null;
    }
  }
}

export const aiConfigSync = AIConfigSyncService.getInstance();
