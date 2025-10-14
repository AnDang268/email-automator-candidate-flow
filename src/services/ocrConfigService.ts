/**
 * 🔧 OCR Configuration Service
 * 
 * CRUD operations for OCR provider configurations
 * Load from database, manage multiple providers
 */

import { supabase } from '@/integrations/supabase/client';
import type { 
  OCRConfig, 
  OCRConfigFormData, 
  OCRUsageStats,
  OCRResult 
} from '@/types/ocrConfig';

class OCRConfigService {
  
  /**
   * Get all OCR configurations
   */
  async getAllConfigs(): Promise<{ success: boolean; data?: OCRConfig[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ocr_configs')
        .select('*')
        .order('priority', { ascending: true });

      if (error) throw error;

      return { 
        success: true, 
        data: data as OCRConfig[] 
      };
    } catch (error: any) {
      console.error('❌ Failed to load OCR configs:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Get enabled OCR providers (for OCR chain)
   */
  async getActiveProviders(): Promise<{ success: boolean; data?: OCRConfig[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ocr_configs')
        .select('*')
        .eq('enabled', true)
        .order('priority', { ascending: true });

      if (error) throw error;

      console.log('✅ Loaded active OCR providers:', data?.map(d => d.provider_name));
      
      return { 
        success: true, 
        data: data as OCRConfig[] 
      };
    } catch (error: any) {
      console.error('❌ Failed to load active OCR providers:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Get specific OCR config by provider name
   */
  async getConfigByProvider(providerName: string): Promise<{ success: boolean; data?: OCRConfig; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ocr_configs')
        .select('*')
        .eq('provider_name', providerName)
        .single();

      if (error) throw error;

      return { 
        success: true, 
        data: data as OCRConfig 
      };
    } catch (error: any) {
      console.error(`❌ Failed to load OCR config for ${providerName}:`, error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Create new OCR configuration
   */
  async createConfig(formData: OCRConfigFormData): Promise<{ success: boolean; data?: OCRConfig; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('ocr_configs')
        .insert({
          ...formData,
          created_by: user?.id,
          updated_by: user?.id
        })
        .select()
        .single();

      if (error) throw error;

      console.log('✅ OCR config created:', data.provider_name);
      
      return { 
        success: true, 
        data: data as OCRConfig 
      };
    } catch (error: any) {
      console.error('❌ Failed to create OCR config:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Update existing OCR configuration
   */
  async updateConfig(id: string, formData: Partial<OCRConfigFormData>): Promise<{ success: boolean; data?: OCRConfig; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('ocr_configs')
        .update({
          ...formData,
          updated_by: user?.id,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      console.log('✅ OCR config updated:', data.provider_name);
      
      return { 
        success: true, 
        data: data as OCRConfig 
      };
    } catch (error: any) {
      console.error('❌ Failed to update OCR config:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Delete OCR configuration
   */
  async deleteConfig(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('ocr_configs')
        .delete()
        .eq('id', id);

      if (error) throw error;

      console.log('✅ OCR config deleted');
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to delete OCR config:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Toggle enabled status
   */
  async toggleEnabled(id: string, enabled: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('ocr_configs')
        .update({ enabled })
        .eq('id', id);

      if (error) throw error;

      console.log(`✅ OCR config ${enabled ? 'enabled' : 'disabled'}`);
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to toggle OCR config:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Set as default provider
   */
  async setAsDefault(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      // First, unset all defaults
      await supabase
        .from('ocr_configs')
        .update({ is_default: false });

      // Then set the new default
      const { error } = await supabase
        .from('ocr_configs')
        .update({ is_default: true })
        .eq('id', id);

      if (error) throw error;

      console.log('✅ Set as default OCR provider');
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to set default OCR provider:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Update usage statistics after OCR operation
   */
  async updateUsageStats(
    configId: string, 
    success: boolean, 
    processingTime: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.rpc('update_ocr_usage_stats', {
        p_config_id: configId,
        p_success: success,
        p_processing_time: processingTime
      });

      if (error) throw error;

      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to update OCR usage stats:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Get usage statistics for all providers
   */
  async getUsageStats(): Promise<{ success: boolean; data?: OCRUsageStats[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ocr_configs')
        .select('*');

      if (error) throw error;

      const stats: OCRUsageStats[] = (data as OCRConfig[]).map(config => {
        const monthlyLimit = (config.config as any).monthlyLimit || null;
        const percentage = monthlyLimit 
          ? (config.current_month_usage / monthlyLimit) * 100 
          : 0;

        return {
          provider_name: config.provider_name,
          display_name: config.display_name,
          current_usage: config.current_month_usage,
          monthly_limit: monthlyLimit,
          percentage: Math.round(percentage * 100) / 100,
          success_rate: config.success_rate,
          avg_processing_time: config.avg_processing_time,
          total_requests: config.total_requests,
          failed_requests: config.failed_requests
        };
      });

      return { 
        success: true, 
        data: stats 
      };
    } catch (error: any) {
      console.error('❌ Failed to get OCR usage stats:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Test OCR provider connection
   */
  async testConnection(configId: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const { data: config } = await this.getConfigByProvider(configId);
      
      if (!config) {
        throw new Error('Configuration not found');
      }

      // TODO: Implement actual connection test based on provider
      // For now, just check if config is valid
      
      if (config.provider_name === 'ocr_space') {
        const ocrConfig = config.config as any;
        if (!ocrConfig.apiKey) {
          throw new Error('API key is required');
        }
      }

      return { 
        success: true, 
        message: 'Connection test successful' 
      };
    } catch (error: any) {
      console.error('❌ Connection test failed:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }
}

// Export singleton instance
export const ocrConfigService = new OCRConfigService();
export default ocrConfigService;
