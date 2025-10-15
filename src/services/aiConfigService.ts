/**
 * AI Configuration Service
 * Reads AI provider list from app_config table (managed via UI)
 */

import { supabase } from '@/integrations/supabase/client';

export interface AIProvider {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'anthropic';
  model: string;
  apiKey?: string;
  enabled: boolean;
}

export interface AIConfig {
  activeProviderId: string;
  providers: AIProvider[];
}

// Gemini AI Configuration (standardized interface)
export interface GeminiAIConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
}

// @deprecated Use GeminiAIConfig instead - kept for backward compatibility only
export type LegacyAIConfig = GeminiAIConfig;

export interface AIConfigValidation {
  isValid: boolean;
  errors: string[];
}

export class AIConfigService {
  private static CONFIG_KEY = 'ai_providers_list';
  private static ACTIVE_PROVIDER_KEY = 'ai.active_provider'; // Fixed: use dot notation to match database key

  /**
   * Get list of AI providers from app_config
   * Admin manages this list via UI
   */
  static async getProvidersList(): Promise<AIProvider[]> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('*')
        .eq('key', this.CONFIG_KEY)
        .maybeSingle(); // Use maybeSingle() to allow 0 rows without PGRST116 error

      if (error || !data || !data.value) {
        console.warn('AI providers list not found in app_config, using defaults');
        return this.getDefaultProviders();
      }

      const value = typeof data.value === 'string'
        ? JSON.parse(data.value)
        : data.value;

      return value as AIProvider[];
    } catch (err) {
      console.warn('Failed to get AI providers list:', err);
      return this.getDefaultProviders();
    }
  }

  /**
   * Get active AI provider
   */
  static async getActiveProvider(): Promise<AIProvider | null> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('*')
        .eq('key', this.ACTIVE_PROVIDER_KEY)
        .maybeSingle(); // Use maybeSingle() to allow 0 rows without PGRST116 error

      if (error || !data || !data.value) {
        console.warn('Active AI provider not found in app_config');
        return null;
      }

      const activeId = typeof data.value === 'string'
        ? data.value
        : data.value;

      const providers = await this.getProvidersList();
      return providers.find(p => p.id === activeId && p.enabled) || null;
    } catch (err) {
      console.warn('Failed to get active AI provider:', err);
      return null;
    }
  }

  /**
   * Save providers list to app_config
   */
  static async saveProvidersList(providers: AIProvider[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          key: this.CONFIG_KEY,
          value: JSON.stringify(providers),
          category: 'ai',
          data_type: 'json',
          is_public: false,
          is_encrypted: false
        }, { onConflict: 'key' });

      if (error) {
        console.error('Failed to save providers list:', error);
        throw error;
      }

      console.log('✅ Providers list saved successfully');
    } catch (err) {
      console.error('Failed to save providers list:', err);
      throw err;
    }
  }

  /**
   * Set active provider
   */
  static async setActiveProvider(providerId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          key: this.ACTIVE_PROVIDER_KEY,
          value: providerId,
          category: 'ai',
          data_type: 'string',
          is_public: false,
          is_encrypted: false
        }, { onConflict: 'key' });

      if (error) {
        console.error('Failed to set active provider:', error);
        throw error;
      }

      console.log('✅ Active provider set to:', providerId);
    } catch (err) {
      console.error('Failed to set active provider:', err);
      throw err;
    }
  }

  /**
   * Default providers if not configured
   */
  private static getDefaultProviders(): AIProvider[] {
    return [
      {
        id: 'google-gemini-flash',
        name: 'Google Gemini 1.5 Flash',
        provider: 'google',
        model: 'gemini-1.5-flash',
        enabled: true
      }
    ];
  }

  /**
   * Check if AI is enabled
   * PRIORITY 1: Check AIProvider system (ai_providers_list + active_provider)
   * PRIORITY 2: Fallback to legacy Gemini config (ai.gemini.*)
   */
  static async isEnabled(): Promise<boolean> {
    try {
      // PRIORITY 1: Check new provider system
      const activeProvider = await this.getActiveProvider();
      if (activeProvider && activeProvider.enabled && activeProvider.apiKey) {
        console.log('✅ AI enabled via Provider System:', activeProvider.name);
        return true;
      }

      // PRIORITY 2: Fallback to legacy Gemini config for backward compatibility
      const { data: geminiEnabledRow } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai.gemini.enabled')
        .maybeSingle();

      if (geminiEnabledRow?.value === 'true') {
        const { data: apiKeyRow } = await supabase
          .from('app_config')
          .select('value, encrypted_value, is_encrypted')
          .eq('key', 'ai.gemini.api_key')
          .maybeSingle();

        const apiKey = apiKeyRow?.is_encrypted && apiKeyRow.encrypted_value
          ? apiKeyRow.encrypted_value
          : apiKeyRow?.value;

        if (apiKey) {
          console.log('✅ AI enabled via legacy Gemini config (fallback)');
          return true;
        }
      }

      console.log('❌ AI not enabled in any system');
      return false;
    } catch (error) {
      console.warn('Failed to check AI enabled status:', error);
      return false;
    }
  }

  /**
   * Get AI provider instance for use
   */
  static async getProvider() {
    const provider = await this.getActiveProvider();

    if (!provider || !provider.enabled) {
      return null;
    }

    switch (provider.provider) {
      case 'google': {
        const { GoogleGenerativeAI } = await import('@google/generative-ai');
        const apiKey = provider.apiKey || import.meta.env.VITE_GOOGLE_AI_API_KEY;
        return new GoogleGenerativeAI(apiKey).getGenerativeModel({
          model: provider.model
        });
      }

      case 'openai':
        // TODO: Implement OpenAI when needed
        console.warn('OpenAI provider not yet implemented');
        return null;

      case 'anthropic':
        // TODO: Implement Claude API when needed
        console.warn('Anthropic provider not yet implemented');
        return null;

      default:
        return null;
    }
  }

  // ============================================
  // GEMINI CONFIG METHODS (Standardized - ai.gemini.* keys)
  // ============================================

  // Standard Gemini config keys in database
  private static GEMINI_CONFIG_KEYS = {
    enabled: 'ai.gemini.enabled',
    apiKey: 'ai.gemini.api_key',
    endpoint: 'ai.gemini.endpoint',
    model: 'ai.gemini.model',
    temperature: 'ai.gemini.temperature',
    maxTokens: 'ai.gemini.max_tokens',
    timeout: 'ai.gemini.timeout_ms'
  };

  /**
   * Get Gemini AI config from app_config database
   * Standardized to use ai.gemini.* keys only
   */
  static async getConfig(): Promise<GeminiAIConfig> {
    try {
      console.log('📖 Loading AI config from database (ai.gemini.*)');
      
      // Load from standardized Gemini keys
      const { data, error } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value, is_encrypted')
        .in('key', Object.values(this.GEMINI_CONFIG_KEYS));

      if (error) {
        console.warn('Failed to load AI config from database:', error);
        return this.getDefaultConfig();
      }

      // Build config map handling encrypted values
      const configMap = new Map(
        data?.map(row => {
          const actualValue = row.is_encrypted && row.encrypted_value 
            ? row.encrypted_value 
            : row.value;
          return [row.key, actualValue];
        }) || []
      );

      // If no config found, return defaults
      if (configMap.size === 0) {
        console.warn('⚠️ No AI config found in database, using defaults');
        return this.getDefaultConfig();
      }

      const config: GeminiAIConfig = {
        enabled: configMap.get(this.GEMINI_CONFIG_KEYS.enabled) === 'true',
        apiKey: configMap.get(this.GEMINI_CONFIG_KEYS.apiKey) || import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
        endpoint: configMap.get(this.GEMINI_CONFIG_KEYS.endpoint) || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        model: configMap.get(this.GEMINI_CONFIG_KEYS.model) || 'gemini-2.5-flash',
        temperature: parseFloat(configMap.get(this.GEMINI_CONFIG_KEYS.temperature) || '0.1'),
        maxTokens: parseInt(configMap.get(this.GEMINI_CONFIG_KEYS.maxTokens) || '8192'),
        timeout: parseInt(configMap.get(this.GEMINI_CONFIG_KEYS.timeout) || '30000')
      };

      console.log('✅ AI config loaded successfully:', {
        enabled: config.enabled,
        model: config.model,
        hasApiKey: !!config.apiKey
      });

      return config;
    } catch (err) {
      console.warn('Failed to load AI config:', err);
      return this.getDefaultConfig();
    }
  }

  /**
   * Save Gemini AI config to app_config database
   * Standardized to use ai.gemini.* keys only
   */
  static async saveConfig(config: GeminiAIConfig): Promise<void> {
    try {
      console.log('💾 Saving AI config to database (ai.gemini.*)');
      
      // Prepare upsert data for standardized Gemini keys
      const configRows = [
        { 
          key: this.GEMINI_CONFIG_KEYS.enabled,
          value: String(config.enabled), 
          category: 'ai', 
          data_type: 'boolean' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.apiKey,
          value: null,  // API key goes to encrypted_value column
          encrypted_value: config.apiKey,
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false, 
          is_encrypted: true
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.endpoint,
          value: config.endpoint, 
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.model,
          value: config.model, 
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.temperature,
          value: String(config.temperature), 
          category: 'ai', 
          data_type: 'number' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.maxTokens,
          value: String(config.maxTokens), 
          category: 'ai', 
          data_type: 'number' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: this.GEMINI_CONFIG_KEYS.timeout,
          value: String(config.timeout), 
          category: 'ai', 
          data_type: 'number' as const, 
          is_public: false,
          is_encrypted: false
        }
      ];

      const { error } = await supabase
        .from('app_config')
        .upsert(configRows, { onConflict: 'key' });

      if (error) {
        console.error('Failed to save AI config to database:', error);
        throw error;
      }

      console.log('✅ AI config saved successfully to database');
    } catch (err) {
      console.error('Failed to save AI config:', err);
      throw err;
    }
  }

  /**
   * Get default Gemini AI config
   */
  private static getDefaultConfig(): GeminiAIConfig {
    return {
      enabled: false,
      apiKey: import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      model: 'gemini-2.5-flash',
      temperature: 0.1,
      maxTokens: 8192,
      timeout: 30000
    };
  }

  /**
   * Reset config to defaults
   */
  static async resetConfig(): Promise<GeminiAIConfig> {
    const defaults = this.getDefaultConfig();
    await this.saveConfig(defaults);
    return defaults;
  }

  /**
   * Validate Gemini AI config
   */
  static validateConfig(config: GeminiAIConfig): AIConfigValidation {
    const errors: string[] = [];

    if (config.enabled) {
      if (!config.apiKey || config.apiKey.trim() === '') {
        errors.push('API Key is required when AI is enabled');
      }

      if (!config.endpoint || config.endpoint.trim() === '') {
        errors.push('API Endpoint is required');
      }

      if (!config.model || config.model.trim() === '') {
        errors.push('Model name is required');
      }

      if (config.temperature < 0 || config.temperature > 2) {
        errors.push('Temperature must be between 0 and 2');
      }

      if (config.maxTokens < 100 || config.maxTokens > 10000) {
        errors.push('Max tokens must be between 100 and 10000');
      }

      if (config.timeout < 5000 || config.timeout > 60000) {
        errors.push('Timeout must be between 5 and 60 seconds');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get masked config (for logging - hide API key)
   */
  static async getMaskedConfig(): Promise<Partial<GeminiAIConfig>> {
    const config = await this.getConfig();
    return {
      ...config,
      apiKey: config.apiKey ? `${config.apiKey.substring(0, 8)}...` : ''
    };
  }

  // ============================================
  // MIGRATION HELPERS - Sync between systems
  // ============================================

  /**
   * Auto-migrate from ai.gemini.* to ai_providers_list
   * Call this on app startup or when needed
   */
  static async autoMigrateToProviderSystem(): Promise<boolean> {
    try {
      console.log('🔄 Checking if migration to Provider system is needed...');

      // Check if provider list already exists
      const { data: providerListRow } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', this.CONFIG_KEY)
        .maybeSingle();

      if (providerListRow && providerListRow.value) {
        const providers = JSON.parse(providerListRow.value);
        if (Array.isArray(providers) && providers.length > 0) {
          console.log('✅ Provider system already configured, no migration needed');
          return false; // Already migrated
        }
      }

      // Check if we have Gemini config to migrate
      const geminiConfig = await this.getConfig();
      if (!geminiConfig.apiKey) {
        console.log('⚠️ No Gemini config found, skipping migration');
        return false;
      }

      console.log('🚀 Migrating Gemini config to Provider system...');

      // Create provider from Gemini config
      const geminiProvider: AIProvider = {
        id: 'gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        provider: 'google',
        model: geminiConfig.model || 'gemini-2.5-flash',
        apiKey: geminiConfig.apiKey,
        enabled: geminiConfig.enabled
      };

      // Save to provider system
      await this.saveProvidersList([geminiProvider]);

      // Set as active if enabled
      if (geminiConfig.enabled) {
        await this.setActiveProvider(geminiProvider.id);
      }

      console.log('✅ Migration to Provider system completed successfully!');
      return true; // Migration successful
    } catch (error) {
      console.error('❌ Migration failed:', error);
      return false;
    }
  }

  /**
   * Sync GeminiAIConfig to AIProvider system
   * Call this when saving via AIConfigDialog to keep both systems in sync
   */
  static async syncGeminiConfigToProvider(config: GeminiAIConfig): Promise<void> {
    try {
      console.log('🔄 Syncing Gemini config to Provider system...');

      // Get current providers list
      const providers = await this.getProvidersList();
      
      // Find or create Gemini provider
      let geminiProvider = providers.find(p => p.provider === 'google');
      
      if (!geminiProvider) {
        // Create new Gemini provider
        geminiProvider = {
          id: 'gemini-2.5-flash',
          name: 'Gemini 2.5 Flash',
          provider: 'google',
          model: config.model,
          apiKey: config.apiKey,
          enabled: config.enabled
        };
        providers.push(geminiProvider);
      } else {
        // Update existing Gemini provider
        geminiProvider.model = config.model;
        geminiProvider.apiKey = config.apiKey;
        geminiProvider.enabled = config.enabled;
      }

      // Save updated providers list
      await this.saveProvidersList(providers);

      // Set as active provider if enabled
      if (config.enabled) {
        await this.setActiveProvider(geminiProvider.id);
      }

      console.log('✅ Synced to Provider system successfully');
    } catch (error) {
      console.error('❌ Failed to sync to Provider system:', error);
      // Don't throw - let legacy system continue working
    }
  }

  /**
   * Sync AIProvider to GeminiAIConfig
   * Call this when changing active provider to keep legacy config updated
   */
  static async syncProviderToGeminiConfig(provider: AIProvider): Promise<void> {
    try {
      if (provider.provider !== 'google') {
        console.log('⚠️ Provider is not Google/Gemini, skipping legacy sync');
        return;
      }

      console.log('🔄 Syncing Provider to legacy Gemini config...');

      const geminiConfig: GeminiAIConfig = {
        enabled: provider.enabled,
        apiKey: provider.apiKey || '',
        model: provider.model,
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/' + provider.model + ':generateContent',
        temperature: 0.1,
        maxTokens: 8192,
        timeout: 30000
      };

      await this.saveConfig(geminiConfig);
      console.log('✅ Synced to legacy Gemini config successfully');
    } catch (error) {
      console.error('❌ Failed to sync to legacy config:', error);
      // Don't throw - let provider system continue working
    }
  }
}
