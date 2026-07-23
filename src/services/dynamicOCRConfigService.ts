/**
 * 🎯 Dynamic OCR Configuration Service
 *
 * Manages OCR providers from new database table system
 * Supports UI-driven configuration and AI integration
 */

import { supabase } from "@/integrations/supabase/client";

export interface OCRProviderConfig {
  id: string;
  provider_id: string;
  provider_name: string;
  display_name: string;
  description?: string;

  // Handler info
  handler_class: string;
  handler_method: string;
  required_fields: string[];

  // Configuration
  config_schema: Record<string, any>;
  default_config: Record<string, any>;

  // Status
  enabled: boolean;
  is_default: boolean;
  priority: number;

  // Capabilities
  supported_formats: string[];
  max_file_size_mb: number;
  pricing_model: "free" | "paid" | "freemium";

  // AI integration
  supports_ai_analysis: boolean;
  ai_confidence_threshold: number;

  // Stats
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  avg_processing_time_ms: number;
  last_used_at?: string;

  // Metadata
  version: string;
  documentation_url?: string;
  created_at: string;
  updated_at: string;
}

export interface OCRInstanceConfig {
  id: string;
  provider_config_id: string;
  instance_name: string;
  instance_description?: string;

  // User config
  config_data: Record<string, any>;
  credentials: Record<string, any>;

  // Status
  enabled: boolean;
  is_default: boolean;
  priority: number;

  // Usage stats
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  last_success_at?: string;
  last_failure_at?: string;
  last_error_message?: string;

  // AI settings
  use_ai_analysis: boolean;
  ai_provider: string;
  ai_model: string;
  ai_confidence_threshold: number;

  // Metadata
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export class DynamicOCRConfigService {
  /**
   * Get all available OCR provider configs
   */
  static async getProviderConfigs(): Promise<OCRProviderConfig[]> {
    const { data, error } = await supabase
      .from("ocr_provider_configs")
      .select("*")
      .order("priority");

    if (error) {
      console.error("Failed to load OCR provider configs:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get enabled OCR provider configs
   */
  static async getEnabledProviderConfigs(): Promise<OCRProviderConfig[]> {
    const { data, error } = await supabase
      .from("ocr_provider_configs")
      .select("*")
      .eq("enabled", true)
      .order("priority");

    if (error) {
      console.error("Failed to load enabled OCR provider configs:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get user's OCR instance configurations
   * Returns ALL instances (enabled and disabled) for management UI
   */
  static async getUserInstanceConfigs(): Promise<
    (OCRInstanceConfig & { provider_config: OCRProviderConfig })[]
  > {
    const { data, error } = await supabase
      .from("ocr_instance_configs")
      .select(
        `
        *,
        provider_config:ocr_provider_configs(*)
      `,
      )
      .order("priority");

    if (error) {
      console.error("Failed to load OCR instance configs:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get only ENABLED instance configurations for processing
   */
  static async getEnabledInstanceConfigs(): Promise<
    (OCRInstanceConfig & { provider_config: OCRProviderConfig })[]
  > {
    const { data, error } = await supabase
      .from("ocr_instance_configs")
      .select(
        `
        *,
        provider_config:ocr_provider_configs(*)
      `,
      )
      .eq("enabled", true)
      .order("priority");

    if (error) {
      console.error("Failed to load enabled OCR instance configs:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Create new OCR instance configuration
   */
  static async createInstanceConfig(config: {
    provider_config_id: string;
    instance_name: string;
    instance_description?: string;
    config_data: Record<string, any>;
    credentials: Record<string, any>;
    enabled?: boolean;
    is_default?: boolean;
    use_ai_analysis?: boolean;
    ai_provider?: string;
    ai_model?: string;
  }) {
    const { data, error } = await supabase
      .from("ocr_instance_configs")
      .insert([
        {
          ...config,
          enabled: config.enabled ?? true,
          is_default: config.is_default ?? false,
          use_ai_analysis: config.use_ai_analysis ?? true,
          ai_provider: config.ai_provider ?? "gemini",
          ai_model: config.ai_model ?? "gemini-1.5-flash",
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Failed to create OCR instance config:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  }

  /**
   * Update OCR instance configuration
   */
  static async updateInstanceConfig(
    id: string,
    updates: Partial<OCRInstanceConfig>,
  ) {
    const { data, error } = await supabase
      .from("ocr_instance_configs")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Failed to update OCR instance config:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  }

  /**
   * Delete OCR instance configuration
   */
  static async deleteInstanceConfig(id: string) {
    const { error } = await supabase
      .from("ocr_instance_configs")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Failed to delete OCR instance config:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  }

  /**
   * Set default OCR instance
   */
  static async setDefaultInstance(id: string) {
    // First, unset all defaults
    await supabase
      .from("ocr_instance_configs")
      .update({ is_default: false })
      .neq("id", id);

    // Then set the new default
    const { data, error } = await supabase
      .from("ocr_instance_configs")
      .update({ is_default: true })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Failed to set default OCR instance:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  }

  /**
   * Update usage statistics
   */
  static async updateUsageStats(
    instanceId: string,
    success: boolean,
    processingTime?: number,
    errorMessage?: string,
  ) {
    const updates: any = {
      total_requests: supabase.rpc("increment", { x: 1 }),
    };

    if (success) {
      updates.successful_requests = supabase.rpc("increment", { x: 1 });
      updates.last_success_at = new Date().toISOString();

      if (processingTime) {
        // Update average processing time (simple moving average)
        updates.avg_processing_time_ms = processingTime;
      }
    } else {
      updates.failed_requests = supabase.rpc("increment", { x: 1 });
      updates.last_failure_at = new Date().toISOString();

      if (errorMessage) {
        updates.last_error_message = errorMessage;
      }
    }

    const { error } = await supabase
      .from("ocr_instance_configs")
      .update(updates)
      .eq("id", instanceId);

    if (error) {
      console.error("Failed to update OCR usage stats:", error);
    }
  }

  /**
   * Get OCR configuration summary for dashboard
   */
  static async getConfigSummary() {
    // Get provider configs count
    const { data: providerConfigs } = await supabase
      .from("ocr_provider_configs")
      .select("id, enabled")
      .order("priority");

    // Get instance configs count
    const { data: instanceConfigs } = await supabase
      .from("ocr_instance_configs")
      .select(
        "id, enabled, is_default, instance_name, total_requests, successful_requests",
      )
      .order("priority");

    const totalProviders = providerConfigs?.length || 0;
    const enabledProviders =
      providerConfigs?.filter((p) => p.enabled).length || 0;

    const totalInstances = instanceConfigs?.length || 0;
    const enabledInstances =
      instanceConfigs?.filter((i) => i.enabled).length || 0;
    const defaultInstance = instanceConfigs?.find((i) => i.is_default);

    const totalRequests =
      instanceConfigs?.reduce((sum, i) => sum + (i.total_requests || 0), 0) ||
      0;
    const successfulRequests =
      instanceConfigs?.reduce(
        (sum, i) => sum + (i.successful_requests || 0),
        0,
      ) || 0;
    const successRate =
      totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0;

    return {
      totalProviders,
      enabledProviders,
      totalInstances,
      enabledInstances,
      defaultInstance: defaultInstance?.instance_name || null,
      totalRequests,
      successfulRequests,
      successRate: Math.round(successRate * 100) / 100,
    };
  }

  /**
   * Validate instance configuration against provider schema
   */
  static validateInstanceConfig(
    providerConfig: OCRProviderConfig,
    instanceConfig: Record<string, any>,
  ) {
    const requiredFields = providerConfig.required_fields;

    // Check required fields
    for (const field of requiredFields) {
      if (!instanceConfig[field]) {
        return {
          valid: false,
          error: `Missing required field: ${field}`,
        };
      }
    }

    // TODO: Add JSON schema validation using providerConfig.config_schema if needed

    return { valid: true };
  }
}
