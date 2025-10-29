/**
 * 🤖 AI Provider Service
 * 
 * Multi-provider AI service supporting Gemini, OpenAI, Claude, and more
 * Replaces the single-provider aiConfigService with database-backed configuration
 */

import { supabase } from '@/integrations/supabase/client';

export type AIProvider = 'gemini' | 'openai' | 'claude';

export interface AIProviderConfig {
  provider: AIProvider;
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
}

export interface AISystemStatus {
  activeProvider: AIProvider | null;
  fallbackEnabled: boolean;
  availableProviders: AIProvider[];
  enabledProviders: AIProvider[];
  features: {
    smartComposer: boolean;
    shareLinkProcessor: boolean;
    cvParser: boolean;
    emailTemplates: boolean;
  };
}

export interface AIUsageLog {
  id: string;
  provider: AIProvider;
  feature: string;
  userId?: string;
  tokensUsed: number;
  costUsd: number;
  requestDurationMs: number;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

/**
 * AI Provider Service - Database-backed multi-provider AI management
 */
export class AIProviderService {
  private static readonly SUPPORTED_PROVIDERS: AIProvider[] = ['gemini', 'openai', 'claude'];
  
  /**
   * Map provider names from database to standard format
   */
  private static mapProviderName(providerName: string): AIProvider | null {
    const name = providerName.toLowerCase();
    if (name.includes('gemini') || name.includes('google')) return 'gemini';
    if (name.includes('openai') || name.includes('gpt')) return 'openai';
    if (name.includes('claude') || name.includes('anthropic')) return 'claude';
    return null;
  }
  
  /**
   * Get all available AI providers and their configurations
   */
  static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
    try {
      // First try to get from ai_providers_list (new format)
      const { data: providersListData, error: providersError } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai_providers_list')
        .maybeSingle();

      if (providersError) throw providersError;

      if (providersListData?.value) {
        // Parse the providers list JSON
        const providersList = Array.isArray(providersListData.value) 
          ? providersListData.value 
          : JSON.parse(providersListData.value);

        const configs: Record<string, AIProviderConfig> = {};
        
        providersList.forEach((provider: any) => {
          const mappedProvider = this.mapProviderName(provider.provider || provider.id);
          if (mappedProvider) {
            configs[mappedProvider] = {
              provider: mappedProvider,
              enabled: provider.enabled || false,
              apiKey: provider.apiKey || '',
              endpoint: provider.endpoint || '',
              model: provider.model || '',
              temperature: provider.temperature || 0.7,
              maxTokens: provider.maxTokens || 4096,
              timeoutMs: provider.timeoutMs || 30000,
            };
          }
        });

        return configs as Record<AIProvider, AIProviderConfig>;
      }

      // Fallback to legacy format ai.%.%
      const { data, error } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value')
        .like('key', 'ai.%.%')
        .eq('category', 'ai');

      if (error) throw error;

      const configs: Record<string, Partial<AIProviderConfig>> = {};
      
      // Parse configuration data
      data?.forEach(config => {
        const keyParts = config.key.split('.');
        if (keyParts.length >= 3) {
          const provider = keyParts[1] as AIProvider;
          const setting = keyParts[2];
          
          if (!configs[provider]) {
            configs[provider] = { provider };
          }
          
          // Handle different setting types
          const value = config.encrypted_value || config.value;
          switch (setting) {
            case 'enabled':
              configs[provider].enabled = value === 'true';
              break;
            case 'api_key':
              configs[provider].apiKey = value || '';
              break;
            case 'endpoint':
              configs[provider].endpoint = value;
              break;
            case 'model':
              configs[provider].model = value;
              break;
            case 'temperature':
              configs[provider].temperature = parseFloat(value);
              break;
            case 'max_tokens':
              configs[provider].maxTokens = parseInt(value);
              break;
            case 'timeout_ms':
              configs[provider].timeoutMs = parseInt(value);
              break;
          }
        }
      });

      return configs as Record<AIProvider, AIProviderConfig>;
    } catch (error) {
      console.error('❌ Failed to fetch AI provider configs:', error);
      throw error;
    }
  }

  /**
   * Get configuration for a specific AI provider
   */
  static async getProviderConfig(provider: AIProvider): Promise<AIProviderConfig | null> {
    const allConfigs = await this.getAllProviderConfigs();
    return allConfigs[provider] || null;
  }

  /**
   * Get the currently active AI provider configuration
   */
  static async getActiveProviderConfig(): Promise<AIProviderConfig | null> {
    try {
      // First get the active provider name
      const { data: activeData, error: activeError } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai.active_provider')
        .maybeSingle();

      if (activeError) throw activeError;
      
      const activeProvider = activeData?.value as AIProvider;
      if (!activeProvider) return null;

      // Then get the configuration for that provider
      const allConfigs = await this.getAllProviderConfigs();
      return allConfigs[activeProvider] || null;
    } catch (error) {
      console.error('❌ Failed to get active AI provider config:', error);
      return null;
    }
  }

  /**
   * Save configuration for a specific AI provider
   */
  static async saveProviderConfig(config: AIProviderConfig): Promise<void> {
    try {
      const updates = [
        { key: `ai.${config.provider}.enabled`, value: config.enabled.toString() },
        { key: `ai.${config.provider}.api_key`, encrypted_value: config.apiKey },
        { key: `ai.${config.provider}.endpoint`, value: config.endpoint },
        { key: `ai.${config.provider}.model`, value: config.model },
        { key: `ai.${config.provider}.temperature`, value: config.temperature.toString() },
        { key: `ai.${config.provider}.max_tokens`, value: config.maxTokens.toString() },
        { key: `ai.${config.provider}.timeout_ms`, value: config.timeoutMs.toString() },
      ];

      for (const update of updates) {
        if (update.encrypted_value !== undefined) {
          await supabase
            .from('app_config')
            .upsert({
              key: update.key,
              encrypted_value: update.encrypted_value,
              is_encrypted: true,
              category: 'ai',
              updated_at: new Date().toISOString()
            });
        } else {
          await supabase
            .from('app_config')
            .upsert({
              key: update.key,
              value: update.value,
              category: 'ai',
              updated_at: new Date().toISOString()
            });
        }
      }

      console.log(`✅ AI provider config saved for ${config.provider}`);
    } catch (error) {
      console.error(`❌ Failed to save AI provider config for ${config.provider}:`, error);
      throw error;
    }
  }

  /**
   * Switch the active AI provider
   */
  static async switchActiveProvider(provider: AIProvider): Promise<void> {
    try {
      const { error } = await supabase
        .rpc('switch_ai_provider', { new_provider: provider });

      if (error) throw error;
      
      console.log(`✅ Switched active AI provider to: ${provider}`);
    } catch (error) {
      console.error(`❌ Failed to switch AI provider to ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Get AI system status overview
   */
  static async getSystemStatus(): Promise<AISystemStatus> {
    try {
      const [activeProviderConfig, allConfigs] = await Promise.all([
        this.getActiveProviderConfig(),
        this.getAllProviderConfigs()
      ]);

      const activeProvider = activeProviderConfig?.provider || null;
      const enabledProviders = this.SUPPORTED_PROVIDERS.filter(provider => 
        allConfigs[provider]?.enabled === true
      );

      // Get feature statuses
      const { data: featureData } = await supabase
        .from('app_config')
        .select('key, value')
        .in('key', [
          'ai.smart_composer.enabled',
          'ai.sharelink_processor.enabled', 
          'ai.cv_parser.enabled',
          'ai.email_templates.enabled',
          'ai.fallback_enabled'
        ]);

      const getFeatureStatus = (key: string) => 
        featureData?.find(f => f.key === key)?.value === 'true' || false;

      return {
        activeProvider,
        fallbackEnabled: getFeatureStatus('ai.fallback_enabled'),
        availableProviders: this.SUPPORTED_PROVIDERS,
        enabledProviders,
        features: {
          smartComposer: getFeatureStatus('ai.smart_composer.enabled'),
          shareLinkProcessor: getFeatureStatus('ai.sharelink_processor.enabled'),
          cvParser: getFeatureStatus('ai.cv_parser.enabled'),
          emailTemplates: getFeatureStatus('ai.email_templates.enabled'),
        }
      };
    } catch (error) {
      console.error('❌ Failed to get AI system status:', error);
      throw error;
    }
  }

  /**
   * Test AI provider connection
   */
  static async testProvider(provider: AIProvider): Promise<{ success: boolean; message: string }> {
    try {
      const config = await this.getProviderConfig(provider);
      
      if (!config || !config.enabled) {
        return { success: false, message: `Provider ${provider} is not enabled` };
      }

      if (!config.apiKey) {
        return { success: false, message: `API key is required for ${provider}` };
      }

      // Basic validation - in real implementation, you'd make a test API call
      return { success: true, message: `${provider} configuration appears valid` };
    } catch (error) {
      return { 
        success: false, 
        message: `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  /**
   * Log AI usage for tracking and analytics
   */
  static async logUsage(params: {
    provider: AIProvider;
    feature: string;
    tokensUsed?: number;
    costUsd?: number;
    durationMs?: number;
    success?: boolean;
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      const { error } = await supabase
        .rpc('log_ai_usage', {
          p_provider: params.provider,
          p_feature: params.feature,
          p_tokens_used: params.tokensUsed || 0,
          p_cost_usd: params.costUsd || 0,
          p_duration_ms: params.durationMs || 0,
          p_success: params.success ?? true,
          p_error_message: params.errorMessage || null,
          p_metadata: params.metadata || null
        });

      if (error) throw error;
    } catch (error) {
      console.error('❌ Failed to log AI usage:', error);
      // Don't throw - logging failures shouldn't break the main functionality
    }
  }

  /**
   * Get AI usage statistics
   */
  static async getUsageStats(params?: {
    provider?: AIProvider;
    feature?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AIUsageLog[]> {
    try {
      let query = supabase
        .from('ai_usage_log')
        .select('*')
        .order('created_at', { ascending: false });

      if (params?.provider) {
        query = query.eq('provider', params.provider);
      }
      
      if (params?.feature) {
        query = query.eq('feature', params.feature);
      }

      if (params?.startDate) {
        query = query.gte('created_at', params.startDate);
      }

      if (params?.endDate) {
        query = query.lte('created_at', params.endDate);
      }

      if (params?.limit) {
        query = query.limit(params.limit);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data || []).map(log => ({
        id: log.id,
        provider: log.provider as AIProvider,
        feature: log.feature,
        userId: log.user_id,
        tokensUsed: log.tokens_used,
        costUsd: log.cost_usd,
        requestDurationMs: log.request_duration_ms,
        success: log.success,
        errorMessage: log.error_message,
        metadata: log.metadata,
        createdAt: log.created_at
      }));
    } catch (error) {
      console.error('❌ Failed to get AI usage stats:', error);
      throw error;
    }
  }

  /**
   * Check if AI is available (any provider enabled)
   */
  static async isAIAvailable(): Promise<boolean> {
    try {
      const status = await this.getSystemStatus();
      return status.enabledProviders.length > 0 && status.activeProvider !== null;
    } catch (error) {
      console.error('❌ Failed to check AI availability:', error);
      return false;
    }
  }

  /**
   * Validate provider configuration
   */
  static validateProviderConfig(config: AIProviderConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.provider || !this.SUPPORTED_PROVIDERS.includes(config.provider)) {
      errors.push(`Unsupported provider: ${config.provider}`);
    }

    if (config.enabled) {
      if (!config.apiKey || config.apiKey.trim().length === 0) {
        errors.push('API Key is required when provider is enabled');
      }

      if (!config.endpoint || !config.endpoint.startsWith('https://')) {
        errors.push('Valid HTTPS endpoint is required');
      }

      if (!config.model || config.model.trim().length === 0) {
        errors.push('Model name is required');
      }

      if (config.temperature < 0 || config.temperature > 2) {
        errors.push('Temperature must be between 0 and 2');
      }

      if (config.maxTokens < 100 || config.maxTokens > 10000) {
        errors.push('Max tokens must be between 100 and 10000');
      }

      if (config.timeoutMs < 5000 || config.timeoutMs > 60000) {
        errors.push('Timeout must be between 5 and 60 seconds');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// Export singleton instance
export const aiProviderService = new AIProviderService();