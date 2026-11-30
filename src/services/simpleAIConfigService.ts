/**
 * @deprecated SimpleAIConfigService is deprecated.
 * Use AIConfigService as the Single Source of Truth for all AI configurations.
 * This adapter proxies directly to AIConfigService to ensure zero diverging configs.
 */

import { AIConfigService } from "./aiConfigService";

export class SimpleAIConfigService {
  /**
   * Check AI availability via canonical AIConfigService
   */
  static async isAIAvailable(): Promise<boolean> {
    try {
      return await AIConfigService.isEnabled();
    } catch {
      return false;
    }
  }

  /**
   * Get active API key via canonical AIConfigService
   */
  static async getGeminiApiKey(): Promise<string | null> {
    try {
      const active = await AIConfigService.getActiveProvider();
      return active?.apiKey || null;
    } catch {
      return null;
    }
  }

  /**
   * Clear cache (delegates to AIConfigService)
   */
  static clearCache() {
    // AIConfigService fetches fresh configs from database
  }
}

// Export for emergency console access
declare global {
  interface Window {
    SimpleAIConfigService: typeof SimpleAIConfigService;
  }
}

if (typeof window !== "undefined") {
  window.SimpleAIConfigService = SimpleAIConfigService;
}
