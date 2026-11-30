/**
 * @deprecated AIConfigManager is deprecated.
 * Use AIConfigService as the Single Source of Truth for all AI configurations.
 * This adapter ensures zero breaking changes by transparently mapping to AIConfigService.
 */

import { AIConfigService, type AIProvider } from "./aiConfigService";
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
   * Đọc tất cả AI configs từ AIConfigService
   */
  async getAllAIConfigs(): Promise<AIProviderSettings[]> {
    try {
      const providers = await AIConfigService.getProvidersList();
      return providers.map((p) => ({
        id: p.id,
        name: p.name,
        provider: p.provider,
        enabled: p.enabled,
        apiKey: p.apiKey || "",
        model: p.model,
        endpoint: p.endpoint || "",
        temperature: p.temperature ?? 0.7,
        maxTokens: p.maxTokens ?? 8192,
        description: p.description,
      }));
    } catch (error) {
      logger.error(
        "Failed to load AI configs via AIConfigManager:",
        error instanceof Error ? error.message : String(error),
      );
      return [];
    }
  }

  /**
   * Lưu config của một provider qua AIConfigService
   */
  async saveProviderConfig(
    configPrefix: string,
    settings: Partial<AIProviderSettings>,
  ): Promise<boolean> {
    try {
      const providers = await AIConfigService.getProvidersList();
      const existingIndex = providers.findIndex(
        (p) => p.provider === settings.provider || p.id.includes(configPrefix),
      );

      if (existingIndex >= 0) {
        await AIConfigService.updateProvider(providers[existingIndex].id, settings as Partial<AIProvider>);
      } else if (settings.id && settings.name && settings.provider && settings.model) {
        await AIConfigService.addProvider(settings as AIProvider);
      }
      return true;
    } catch (error) {
      logger.error(
        `Failed to save ${configPrefix} config via AIConfigManager:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Lấy ID active provider từ AIConfigService
   */
  async getActiveProvider(): Promise<string | null> {
    try {
      const active = await AIConfigService.getActiveProvider();
      return active?.id || null;
    } catch {
      return null;
    }
  }

  /**
   * Đặt active provider qua AIConfigService
   */
  async setActiveProvider(providerId: string): Promise<boolean> {
    try {
      await AIConfigService.setActiveProvider(providerId);
      return true;
    } catch {
      return false;
    }
  }
}

export const aiConfigManager = new AIConfigManager();
