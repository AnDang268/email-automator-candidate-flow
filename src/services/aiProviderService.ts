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
   * Helper method to get decrypted API key from database if needed
   */
  private static async getDecryptedApiKey(apiKey: string): Promise<string> {
    // If apiKey looks like a reference to encrypted storage, fetch it
    if (apiKey.startsWith('encrypted:') || (apiKey.includes('ai.') && apiKey.includes('.api_key'))) {
      try {
        const keyRef = apiKey.replace('encrypted:', '');
        const { data, error } = await supabase
          .from('app_config')
          .select('encrypted_value, value')
          .eq('key', keyRef)
          .maybeSingle();
          
        if (error) throw error;
        
        // Return decrypted value or plain value
        return data?.encrypted_value || data?.value || '';
      } catch (error) {
        console.error('❌ Failed to decrypt API key:', error);
        return '';
      }
    }
    
    // Return as-is if not encrypted reference
    return apiKey;
  }

  /**
   * Map provider names from database to standard format
   */
  private static mapProviderName(providerName: string): AIProvider | null {
    const name = providerName.toLowerCase();
    console.log('🔍 mapProviderName input:', providerName, '→ lowercase:', name);
    
    let result: AIProvider | null = null;
    if (name.includes('gemini') || name.includes('google')) result = 'gemini';
    else if (name.includes('openai') || name.includes('gpt')) result = 'openai';
    else if (name.includes('claude') || name.includes('anthropic')) result = 'claude';
    
    console.log('🔍 mapProviderName result:', providerName, '→', result);
    return result;
  }
  
  /**
   * Get all available AI providers and their configurations
   */
  static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
    try {
      console.log('🔍 getAllProviderConfigs() - Starting...');
      
      // First try to get from ai_providers_list (new format)
      const { data: providersListData, error: providersError } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai_providers_list')
        .maybeSingle();

      console.log('🔍 ai_providers_list query result:', {
        hasData: !!providersListData,
        hasValue: !!providersListData?.value,
        valueType: typeof providersListData?.value,
        error: providersError
      });

      if (providersError) throw providersError;

      if (providersListData?.value) {
        console.log('🔍 Raw ai_providers_list value:', providersListData.value);
        
        // Parse the providers list JSON
        const providersList = Array.isArray(providersListData.value) 
          ? providersListData.value 
          : JSON.parse(providersListData.value);

        console.log('🔍 Parsed providers list:', {
          isArray: Array.isArray(providersList),
          length: providersList?.length,
          firstItem: providersList?.[0]
        });

        const configs: Record<string, AIProviderConfig> = {};
        
        for (const provider of providersList) {
          const mappedProvider = this.mapProviderName(provider.provider || provider.id);
          console.log('🔍 Processing provider in list:', {
            originalProvider: provider.provider || provider.id,
            mappedProvider,
            enabled: provider.enabled,
            hasApiKey: !!provider.apiKey,
            fullProvider: provider
          });
          
          if (mappedProvider) {
            // Preserve enabled=true if any provider under same name is enabled
            const existingConfig = configs[mappedProvider];
            const shouldEnable = provider.enabled || (existingConfig?.enabled);
            
            configs[mappedProvider] = {
              provider: mappedProvider,
              enabled: shouldEnable,
              apiKey: provider.apiKey || existingConfig?.apiKey || '',
              endpoint: provider.endpoint || existingConfig?.endpoint || '',
              model: provider.model || existingConfig?.model || 'gpt-3.5-turbo',
              temperature: parseFloat(provider.temperature?.toString() || existingConfig?.temperature?.toString() || '0.7'),
              maxTokens: parseInt(provider.maxTokens?.toString() || existingConfig?.maxTokens?.toString() || '2000'),
              timeoutMs: parseInt(provider.timeoutMs?.toString() || existingConfig?.timeoutMs?.toString() || '30000')
            };
            
            console.log('🔍 Updated config for', mappedProvider, 'enabled:', shouldEnable);
          }
        }

        // Decrypt API keys for all configs
        for (const [provider, config] of Object.entries(configs)) {
          if (config.apiKey) {
            config.apiKey = await this.getDecryptedApiKey(config.apiKey);
          }
        }

        console.log('🔍 Final configs from ai_providers_list:', configs);
        return configs as Record<AIProvider, AIProviderConfig>;
      }

      // No ai_providers_list found - return empty configs (single source of truth)
      console.log('⚠️ No ai_providers_list found in database');
      return {} as Record<AIProvider, AIProviderConfig>;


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
   * Save configuration for a specific AI provider - Uses JSON format
   */
  static async saveProviderConfig(config: AIProviderConfig): Promise<void> {
    try {
      // Get current providers list
      const currentConfigs = await this.getAllProviderConfigs();
      
      // Update the specific provider
      const updatedConfigs = {
        ...currentConfigs,
        [config.provider]: config
      };
      
      // Convert to array format for storage
      const providersArray = Object.values(updatedConfigs).map(providerConfig => ({
        id: providerConfig.provider,
        provider: providerConfig.provider,
        enabled: providerConfig.enabled,
        apiKey: providerConfig.apiKey ? `encrypted:ai.${providerConfig.provider}.api_key` : '',
        endpoint: providerConfig.endpoint,
        model: providerConfig.model,
        temperature: providerConfig.temperature,
        maxTokens: providerConfig.maxTokens,
        timeoutMs: providerConfig.timeoutMs
      }));

      // Save API key separately as encrypted value
      if (config.apiKey) {
        await supabase
          .from('app_config')
          .upsert({
            key: `ai.${config.provider}.api_key`,
            encrypted_value: config.apiKey,
            is_encrypted: true,
            category: 'ai',
            updated_at: new Date().toISOString()
          });
      }

      // Save to database as JSON
      await supabase
        .from('app_config')
        .upsert({
          key: 'ai_providers_list',
          value: JSON.stringify(providersArray),
          category: 'ai',
          updated_at: new Date().toISOString()
        });

      console.log(`✅ AI provider config saved for ${config.provider} using JSON format`);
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
      console.log('🔍 AIProviderService.getSystemStatus() - Starting...');
      
      const [activeProviderConfig, allConfigs] = await Promise.all([
        this.getActiveProviderConfig(),
        this.getAllProviderConfigs()
      ]);

      console.log('🔍 Debug getSystemStatus:', {
        activeProviderConfig,
        allConfigs,
        supportedProviders: this.SUPPORTED_PROVIDERS
      });

      const activeProvider = activeProviderConfig?.provider || null;
      const enabledProviders = this.SUPPORTED_PROVIDERS.filter(provider => 
        allConfigs[provider]?.enabled === true
      );

      console.log('🔍 Enabled providers calculation:', {
        activeProvider,
        enabledProviders,
        allConfigsKeys: Object.keys(allConfigs)
      });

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