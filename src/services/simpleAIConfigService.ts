/**
 * EMERGENCY FIX: Simplified AI Config Service
 * Use this to bypass complex config logic and test AI directly
 */

import { supabase } from "@/integrations/supabase/client";

export class SimpleAIConfigService {
  private static cache: { enabled: boolean; apiKey: string } | null = null;
  private static lastCheck = 0;
  private static CACHE_DURATION = 30000; // 30 seconds

  /**
   * Simple, cached AI availability check
   */
  static async isAIAvailable(): Promise<boolean> {
    const now = Date.now();

    // Return cached result if fresh
    if (this.cache && now - this.lastCheck < this.CACHE_DURATION) {
      return this.cache.enabled && !!this.cache.apiKey;
    }

    try {
      console.log("🔍 Simple AI check...");

      // Get only essential configs
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .in("key", ["ai.gemini.enabled", "ai.gemini.api_key"])
        .eq("is_active", true);

      if (error) {
        console.warn("⚠️ AI config check failed:", error);
        return false;
      }

      // Build config object from results
      const configs: Record<string, string> = {};
      data?.forEach((row) => {
        configs[row.key] =
          row.is_encrypted && row.encrypted_value
            ? row.encrypted_value
            : row.value;
      });

      const enabled = configs["ai.gemini.enabled"] === "true";
      const apiKey = configs["ai.gemini.api_key"];

      // Cache result
      this.cache = { enabled, apiKey };
      this.lastCheck = now;

      console.log(
        `🤖 AI Status: ${enabled && !!apiKey ? "Available" : "Disabled"}`,
      );
      return enabled && !!apiKey;
    } catch (error) {
      console.error("💥 AI check error:", error);
      return false;
    }
  }

  /**
   * Get Gemini API key directly
   */
  static async getGeminiApiKey(): Promise<string | null> {
    if (this.cache?.apiKey) {
      return this.cache.apiKey;
    }

    try {
      const { data } = await supabase
        .from("app_config")
        .select("value, encrypted_value, is_encrypted")
        .eq("key", "ai.gemini.api_key")
        .single();

      return data?.is_encrypted && data.encrypted_value
        ? data.encrypted_value
        : data?.value || null;
    } catch (error) {
      console.error("Failed to get Gemini API key:", error);
      return null;
    }
  }

  /**
   * Force clear cache
   */
  static clearCache() {
    this.cache = null;
    this.lastCheck = 0;
  }
}

// Export for emergency use
declare global {
  interface Window {
    SimpleAIConfigService: typeof SimpleAIConfigService;
  }
}

if (typeof window !== "undefined") {
  window.SimpleAIConfigService = SimpleAIConfigService;
}
