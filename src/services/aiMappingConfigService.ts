/**
 * 🤖 AI Mapping Configuration Service
 *
 * CRUD operations for AI mapping configurations
 * Controls when and how AI mapping is triggered after OCR
 */

import { supabase } from "@/integrations/supabase/client";
import type {
  AIMappingConfig,
  AIMappingConfigFormData,
  // AIMappingResult, // Reserved for future use
  AIMappingStats,
} from "@/types/aiMappingConfig";

class AIMappingConfigService {
  /**
   * Get all AI mapping configurations
   */
  async getAllConfigs(): Promise<{
    success: boolean;
    data?: AIMappingConfig[];
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from("ai_mapping_config")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;

      return {
        success: true,
        data: data as AIMappingConfig[],
      };
    } catch (error: any) {
      console.error("❌ Failed to load AI mapping configs:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get active AI mapping configuration
   */
  async getActiveConfig(): Promise<{
    success: boolean;
    data?: AIMappingConfig;
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from("ai_mapping_config")
        .select("*")
        .eq("enabled", true)
        .limit(1)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No active config found
          return {
            success: true,
            data: undefined,
          };
        }
        throw error;
      }

      console.log("✅ Active AI mapping config loaded:", data.name);

      return {
        success: true,
        data: data as AIMappingConfig,
      };
    } catch (error: any) {
      console.error("❌ Failed to load active AI mapping config:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get specific config by name
   */
  async getConfigByName(
    name: string,
  ): Promise<{ success: boolean; data?: AIMappingConfig; error?: string }> {
    try {
      const { data, error } = await supabase
        .from("ai_mapping_config")
        .select("*")
        .eq("name", name)
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data as AIMappingConfig,
      };
    } catch (error: any) {
      console.error(`❌ Failed to load AI mapping config '${name}':`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Create new AI mapping configuration
   */
  async createConfig(
    formData: AIMappingConfigFormData,
  ): Promise<{ success: boolean; data?: AIMappingConfig; error?: string }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("ai_mapping_config")
        .insert({
          ...formData,
          created_by: user?.id,
          updated_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      console.log("✅ AI mapping config created:", data.name);

      return {
        success: true,
        data: data as AIMappingConfig,
      };
    } catch (error: any) {
      console.error("❌ Failed to create AI mapping config:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Update existing AI mapping configuration
   */
  async updateConfig(
    id: string | number,
    formData: Partial<AIMappingConfigFormData>,
  ): Promise<{ success: boolean; data?: AIMappingConfig; error?: string }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("ai_mapping_config")
        .update({
          ...formData,
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      console.log("✅ AI mapping config updated:", data.name);

      return {
        success: true,
        data: data as AIMappingConfig,
      };
    } catch (error: any) {
      console.error("❌ Failed to update AI mapping config:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Delete AI mapping configuration
   */
  async deleteConfig(
    id: string | number,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from("ai_mapping_config")
        .delete()
        .eq("id", id);

      if (error) throw error;

      console.log("✅ AI mapping config deleted");

      return { success: true };
    } catch (error: any) {
      console.error("❌ Failed to delete AI mapping config:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Toggle enabled status
   */
  async toggleEnabled(
    id: string | number,
    enabled: boolean,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // If enabling, disable all others first (only one can be active)
      if (enabled) {
        await supabase.from("ai_mapping_config").update({ enabled: false });
      }

      const { error } = await supabase
        .from("ai_mapping_config")
        .update({ enabled })
        .eq("id", id);

      if (error) throw error;

      console.log(`✅ AI mapping config ${enabled ? "enabled" : "disabled"}`);

      return { success: true };
    } catch (error: any) {
      console.error("❌ Failed to toggle AI mapping config:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if AI mapping should be triggered
   */
  async shouldTriggerMapping(
    ocrConfidence: number,
    textLength: number,
  ): Promise<{
    should_trigger: boolean;
    config?: AIMappingConfig;
    reason?: string;
  }> {
    try {
      const result = await this.getActiveConfig();

      if (!result.success || !result.data) {
        return {
          should_trigger: false,
          reason: "No active AI mapping configuration",
        };
      }

      const config = result.data;

      // Check if auto-trigger is enabled
      if (!config.auto_trigger) {
        return {
          should_trigger: false,
          config,
          reason: "Auto-trigger is disabled",
        };
      }

      // Check OCR confidence threshold
      if (ocrConfidence < config.min_ocr_confidence) {
        return {
          should_trigger: false,
          config,
          reason: `OCR confidence (${ocrConfidence}%) below threshold (${config.min_ocr_confidence}%)`,
        };
      }

      // Check text length
      if (textLength > config.max_text_length) {
        return {
          should_trigger: false,
          config,
          reason: `Text too long (${textLength} > ${config.max_text_length} chars)`,
        };
      }

      return {
        should_trigger: true,
        config,
        reason: "All conditions met for AI mapping",
      };
    } catch (error: any) {
      console.error("❌ Error checking AI mapping trigger:", error);
      return {
        should_trigger: false,
        reason: `Error: ${error.message}`,
      };
    }
  }

  /**
   * Update mapping statistics
   */
  async updateStats(
    configId: string,
    success: boolean,
    confidence: number,
    processingTime: number,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Temporarily disabled to avoid 404 errors - TODO: Fix database function
      // const { error } = await supabase.rpc('update_ai_mapping_stats', {
      //   p_config_id: configId,
      //   p_success: success,
      //   p_confidence: confidence,
      //   p_processing_time: processingTime
      // });

      // if (error) throw error;
      console.log("AI mapping stats update skipped (function disabled)", {
        configId,
        success,
        confidence,
        processingTime,
      });

      return { success: true };
    } catch (error: any) {
      console.error("❌ Failed to update AI mapping stats:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get statistics for all configs
   */
  async getStats(): Promise<{
    success: boolean;
    data?: AIMappingStats[];
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from("ai_mapping_config")
        .select("*");

      if (error) throw error;

      const stats: AIMappingStats[] = (data as AIMappingConfig[]).map(
        (config) => {
          const successRate =
            config.total_mappings > 0
              ? (config.successful_mappings / config.total_mappings) * 100
              : 0;

          return {
            config_name: config.name,
            total_mappings: config.total_mappings,
            successful_mappings: config.successful_mappings,
            failed_mappings: config.failed_mappings,
            success_rate: Math.round(successRate * 100) / 100,
            avg_confidence: config.avg_confidence,
            avg_processing_time: config.avg_processing_time,
          };
        },
      );

      return {
        success: true,
        data: stats,
      };
    } catch (error: any) {
      console.error("❌ Failed to get AI mapping stats:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const aiMappingConfigService = new AIMappingConfigService();
export default aiMappingConfigService;
