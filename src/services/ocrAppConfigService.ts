/**
 * 🔧 OCR Configuration Service (using app_config table)
 *
 * Manages OCR provider configurations in app_config
 * Similar pattern to AIConfigService
 */

import { supabase } from "@/integrations/supabase/client";

export interface OCRProvider {
  id: string;
  provider_name:
    | "tesseract"
    | "ocr_space"
    | "google_vision"
    | "azure_ocr"
    | "compdf";
  display_name: string;
  description?: string;
  enabled: boolean;
  is_default: boolean;
  priority: number;
  config: Record<string, any>;

  // Statistics
  total_requests?: number;
  successful_requests?: number;
  failed_requests?: number;
  success_rate?: number;
  avg_processing_time?: number;
  current_month_usage?: number;
  usage_month?: string;
}

export interface OCRConfig {
  providers: OCRProvider[];
  active_provider_id?: string;
}

export class OCRConfigAppService {
  private static CONFIG_KEY = "ocr_providers_list";

  /**
   * Get OCR providers list from app_config
   */
  static async getProviders(): Promise<OCRProvider[]> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", this.CONFIG_KEY)
        .maybeSingle();

      if (error || !data || !data.value) {
        console.warn(
          "⚠️ OCR providers not found in app_config, using defaults",
        );
        return this.getDefaultProviders();
      }

      const value =
        typeof data.value === "string" ? JSON.parse(data.value) : data.value;

      return value.providers || this.getDefaultProviders();
    } catch (error) {
      console.error("❌ Error loading OCR providers:", error);
      return this.getDefaultProviders();
    }
  }

  /**
   * Get default OCR providers
   */
  static getDefaultProviders(): OCRProvider[] {
    return [
      {
        id: "tesseract",
        provider_name: "tesseract",
        display_name: "Tesseract.js",
        description: "Client-side OCR, FREE & unlimited",
        enabled: true,
        is_default: true,
        priority: 10,
        config: {
          language: "vie",
          scale: 4.0,
          detectOrientation: true,
          confidenceThreshold: 70,
        },
        total_requests: 0,
        successful_requests: 0,
        failed_requests: 0,
        success_rate: 0,
        avg_processing_time: 0,
        current_month_usage: 0,
      },
      {
        id: "ocr_space",
        provider_name: "ocr_space",
        display_name: "OCR.space API",
        description: "Cloud OCR, FREE 25k/month, excellent for Vietnamese",
        enabled: false,
        is_default: false,
        priority: 20,
        config: {
          apiKey: "", // Admin needs to add via UI
          endpoint: "https://api.ocr.space/parse/image",
          engine: "2",
          language: "vie",
          scale: true,
          detectOrientation: true,
          monthlyLimit: 25000,
        },
        total_requests: 0,
        successful_requests: 0,
        failed_requests: 0,
        success_rate: 0,
        avg_processing_time: 0,
        current_month_usage: 0,
      },
      {
        id: "google_vision",
        provider_name: "google_vision",
        display_name: "Google Cloud Vision",
        description: "Premium OCR, paid service, highest accuracy",
        enabled: false,
        is_default: false,
        priority: 30,
        config: {
          apiKey: "",
          endpoint: "https://vision.googleapis.com/v1/images:annotate",
          features: ["TEXT_DETECTION"],
          languageHints: ["vi"],
        },
        total_requests: 0,
        successful_requests: 0,
        failed_requests: 0,
        success_rate: 0,
        avg_processing_time: 0,
        current_month_usage: 0,
      },
      {
        id: "compdf",
        provider_name: "compdf",
        display_name: "CompDF AI OCR",
        description: "CompDF AI-powered PDF reading and extraction service",
        enabled: false,
        is_default: false,
        priority: 15, // Between Tesseract (10) and OCR.space (20)
        config: {
          publicKey: "",
          secretKey: "",
          endpoint: "https://api.compdf.com/v1/pdf/ocr",
          projectName: "HR",
        },
        total_requests: 0,
        successful_requests: 0,
        failed_requests: 0,
        success_rate: 0,
        avg_processing_time: 0,
        current_month_usage: 0,
      },
    ];
  }

  /**
   * Get active providers (enabled, sorted by priority)
   */
  static async getActiveProviders(): Promise<OCRProvider[]> {
    const providers = await this.getProviders();
    return providers
      .filter((p) => p.enabled)
      .sort((a, b) => a.priority - b.priority);
  }

  /**
   * Get specific provider by name
   */
  static async getProvider(providerName: string): Promise<OCRProvider | null> {
    const providers = await this.getProviders();
    return providers.find((p) => p.provider_name === providerName) || null;
  }

  /**
   * Save providers list to app_config
   */
  static async saveProviders(
    providers: OCRProvider[],
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const configValue = { providers };

      // Check if exists
      const { data: existing } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", this.CONFIG_KEY)
        .maybeSingle();

      if (existing) {
        // Update
        const { error } = await supabase
          .from("app_config")
          .update({ value: configValue })
          .eq("key", this.CONFIG_KEY);

        if (error) throw error;
      } else {
        // Insert
        const { error } = await supabase.from("app_config").insert({
          key: this.CONFIG_KEY,
          value: configValue,
          description: "OCR providers configuration",
        });

        if (error) throw error;
      }

      console.log("✅ OCR providers saved to app_config");
      return { success: true };
    } catch (error: any) {
      console.error("❌ Error saving OCR providers:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update specific provider
   */
  static async updateProvider(
    providerId: string,
    updates: Partial<OCRProvider>,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const providers = await this.getProviders();
      const index = providers.findIndex((p) => p.id === providerId);

      if (index === -1) {
        return { success: false, error: "Provider not found" };
      }

      providers[index] = { ...providers[index], ...updates };
      return await this.saveProviders(providers);
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Toggle provider enabled status
   */
  static async toggleProvider(
    providerId: string,
    enabled: boolean,
  ): Promise<{ success: boolean; error?: string }> {
    return await this.updateProvider(providerId, { enabled });
  }

  /**
   * Set as default provider
   */
  static async setDefaultProvider(
    providerId: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const providers = await this.getProviders();

      // Unset all defaults
      providers.forEach((p) => (p.is_default = false));

      // Set new default
      const provider = providers.find((p) => p.id === providerId);
      if (!provider) {
        return { success: false, error: "Provider not found" };
      }

      provider.is_default = true;
      return await this.saveProviders(providers);
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update usage statistics
   */
  static async updateUsageStats(
    providerId: string,
    success: boolean,
    processingTime: number,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const providers = await this.getProviders();
      const provider = providers.find((p) => p.id === providerId);

      if (!provider) {
        return { success: false, error: "Provider not found" };
      }

      // Update stats
      provider.total_requests = (provider.total_requests || 0) + 1;

      if (success) {
        provider.successful_requests = (provider.successful_requests || 0) + 1;
      } else {
        provider.failed_requests = (provider.failed_requests || 0) + 1;
      }

      // Calculate success rate
      provider.success_rate =
        provider.total_requests > 0
          ? (provider.successful_requests! / provider.total_requests) * 100
          : 0;

      // Calculate avg processing time
      const prevTotal = provider.total_requests - 1;
      const prevAvg = provider.avg_processing_time || 0;
      provider.avg_processing_time = Math.round(
        (prevAvg * prevTotal + processingTime) / provider.total_requests,
      );

      // Update monthly usage
      const currentMonth = new Date().toISOString().slice(0, 7); // "2025-10"
      if (provider.usage_month !== currentMonth) {
        provider.current_month_usage = 0;
        provider.usage_month = currentMonth;
      }
      provider.current_month_usage = (provider.current_month_usage || 0) + 1;

      return await this.saveProviders(providers);
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Initialize default config if not exists
   */
  static async initializeIfNeeded(): Promise<void> {
    try {
      const { data } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", this.CONFIG_KEY)
        .maybeSingle();

      if (!data) {
        console.log("🔧 Initializing default OCR config in app_config...");
        const defaultProviders = this.getDefaultProviders();
        await this.saveProviders(defaultProviders);
        console.log("✅ Default OCR config initialized");
      }
    } catch (error) {
      console.error("❌ Error initializing OCR config:", error);
    }
  }
}

// Export static service class
export const ocrAppConfigService = OCRConfigAppService;
export default OCRConfigAppService;
