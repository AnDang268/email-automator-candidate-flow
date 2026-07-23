/**
 * 🚀 NEW OCR Configuration Service (using new database tables)
 *
 * Reads OCR providers from new dedicated tables:
 * - ocr_provider_configs: Provider definitions
 * - ocr_instance_configs: User instances with credentials
 *
 * Replaces old app_config based system
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService } from "./core/BaseService";
import type { ServiceResult } from "./core/BaseService";

export interface OCRProviderConfig {
  id: string;
  provider_id: string;
  provider_name: string;
  display_name: string;
  description: string;
  handler_class: string;
  handler_method: string;
  required_fields: string[];
  config_schema: Record<string, any>;
  default_config: Record<string, any>;
  enabled: boolean;
  is_default: boolean;
  priority: number;
  supported_formats: string[];
  max_file_size_mb: number;
  pricing_model: "free" | "freemium" | "paid";
  supports_ai_analysis: boolean;
  ai_confidence_threshold: number;
  version: string;
  documentation_url: string;
  created_at: string;
  updated_at: string;
}

export interface OCRInstanceConfig {
  id: string;
  provider_config_id: string;
  instance_name: string;
  instance_description: string;
  config_data: Record<string, any>;
  credentials: Record<string, any>;
  enabled: boolean;
  is_default: boolean;
  priority: number;
  use_ai_analysis: boolean;
  ai_provider: string;
  ai_model: string;
  ai_confidence_threshold: number;
  created_at: string;
  updated_at: string;

  // Joined provider data
  provider_config?: OCRProviderConfig;
}

export interface OCRProviderWithInstances extends OCRProviderConfig {
  instances: OCRInstanceConfig[];
}

export class NewOCRConfigService extends BaseService {
  constructor() {
    super("NewOCRConfigService");
  }

  /**
   * Get all enabled OCR instances with provider info, ordered by priority
   */
  async getEnabledInstances(): Promise<ServiceResult<OCRInstanceConfig[]>> {
    return this.execute(async () => {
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

      if (error) throw error;
      return data || [];
    }, "getEnabledInstances");
  }

  /**
   * Get default OCR instance
   */
  async getDefaultInstance(): Promise<ServiceResult<OCRInstanceConfig | null>> {
    return this.execute(async () => {
      const { data, error } = await supabase
        .from("ocr_instance_configs")
        .select(
          `
            *,
            provider_config:ocr_provider_configs(*)
          `,
        )
        .eq("enabled", true)
        .eq("is_default", true)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // No rows found
        throw error;
      }

      return data;
    }, "getDefaultInstance");
  }

  /**
   * Get all OCR providers with their instances
   */
  async getProvidersWithInstances(): Promise<
    ServiceResult<OCRProviderWithInstances[]>
  > {
    return this.execute(async () => {
      // Get all providers
      const { data: providers, error: providerError } = await supabase
        .from("ocr_provider_configs")
        .select("*")
        .order("priority");

      if (providerError) throw providerError;

      // Get all instances
      const { data: instances, error: instanceError } = await supabase
        .from("ocr_instance_configs")
        .select("*")
        .order("priority");

      if (instanceError) throw instanceError;

      // Combine providers with their instances
      const result: OCRProviderWithInstances[] = (providers || []).map(
        (provider) => ({
          ...provider,
          instances: (instances || []).filter(
            (instance) => instance.provider_config_id === provider.id,
          ),
        }),
      );

      return result;
    }, "getProvidersWithInstances");
  }

  /**
   * Get OCR instance by ID with provider info
   */
  async getInstanceById(
    instanceId: string,
  ): Promise<ServiceResult<OCRInstanceConfig | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("ocr_instance_configs")
          .select(
            `
            *,
            provider_config:ocr_provider_configs(*)
          `,
          )
          .eq("id", instanceId)
          .single();

        if (error) {
          if (error.code === "PGRST116") return null;
          throw error;
        }

        return data;
      },
      "getInstanceById",
      { instanceId },
    );
  }

  /**
   * Update OCR instance configuration
   */
  async updateInstance(
    instanceId: string,
    updates: Partial<
      Omit<
        OCRInstanceConfig,
        "id" | "created_at" | "updated_at" | "provider_config"
      >
    >,
  ): Promise<ServiceResult<OCRInstanceConfig>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("ocr_instance_configs")
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq("id", instanceId)
          .select(
            `
            *,
            provider_config:ocr_provider_configs(*)
          `,
          )
          .single();

        if (error) throw error;
        return data;
      },
      "updateInstance",
      { instanceId, updates },
    );
  }

  /**
   * Create new OCR instance
   */
  async createInstance(
    instance: Omit<
      OCRInstanceConfig,
      "id" | "created_at" | "updated_at" | "provider_config"
    >,
  ): Promise<ServiceResult<OCRInstanceConfig>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("ocr_instance_configs")
          .insert(instance)
          .select(
            `
            *,
            provider_config:ocr_provider_configs(*)
          `,
          )
          .single();

        if (error) throw error;
        return data;
      },
      "createInstance",
      { instance },
    );
  }

  /**
   * Delete OCR instance
   */
  async deleteInstance(instanceId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("ocr_instance_configs")
          .delete()
          .eq("id", instanceId);

        if (error) throw error;
      },
      "deleteInstance",
      { instanceId },
    );
  }

  /**
   * Set default OCR instance (unsets others)
   */
  async setDefaultInstance(instanceId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        // First, unset all defaults
        const { error: unsetError } = await supabase
          .from("ocr_instance_configs")
          .update({ is_default: false, updated_at: new Date().toISOString() })
          .eq("is_default", true);

        if (unsetError) throw unsetError;

        // Then set the new default
        const { error: setError } = await supabase
          .from("ocr_instance_configs")
          .update({ is_default: true, updated_at: new Date().toISOString() })
          .eq("id", instanceId);

        if (setError) throw setError;
      },
      "setDefaultInstance",
      { instanceId },
    );
  }

  /**
   * Get OCR statistics and usage
   */
  async getOCRStats(): Promise<
    ServiceResult<{
      totalInstances: number;
      enabledInstances: number;
      providers: { [key: string]: number };
    }>
  > {
    return this.execute(async () => {
      const { data: instances, error } = await supabase.from(
        "ocr_instance_configs",
      ).select(`
            *,
            provider_config:ocr_provider_configs(provider_id, display_name)
          `);

      if (error) throw error;

      const totalInstances = instances?.length || 0;
      const enabledInstances = instances?.filter((i) => i.enabled).length || 0;

      const providers: { [key: string]: number } = {};
      instances?.forEach((instance) => {
        const providerName =
          instance.provider_config?.display_name || "Unknown";
        providers[providerName] = (providers[providerName] || 0) + 1;
      });

      return {
        totalInstances,
        enabledInstances,
        providers,
      };
    }, "getOCRStats");
  }
}

// Export singleton instance
export const newOCRConfigService = new NewOCRConfigService();
