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

// Legacy AIConfig interface for backward compatibility with AIConfigDialog
export interface LegacyAIConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
}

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
   * PRIORITY: Check Gemini config first, then legacy, then provider system
   */
  static async isEnabled(): Promise<boolean> {
    try {
      // PRIORITY 1: Check direct Gemini config (ai.gemini.enabled)
      const { data: geminiEnabledRow, error: geminiError } = await supabase
        .from('app_config')
        .select('value, encrypted_value, is_encrypted')
        .eq('key', 'ai.gemini.enabled')
        .single();

      if (!geminiError && geminiEnabledRow) {
        const geminiEnabled = geminiEnabledRow.value === 'true';
        
        // Also check if API key exists
        const { data: apiKeyRow } = await supabase
          .from('app_config')
          .select('value, encrypted_value, is_encrypted')
          .eq('key', 'ai.gemini.api_key')
          .single();

        const apiKey = apiKeyRow?.is_encrypted && apiKeyRow.encrypted_value
          ? apiKeyRow.encrypted_value
          : apiKeyRow?.value;

        if (geminiEnabled && apiKey) {
          console.log('✅ AI enabled via Gemini config (ai.gemini.enabled = true)');
          return true;
        }
      }

      // PRIORITY 2: Check legacy config (from AIConfigDialog)
      const legacyConfig = await this.getConfig();
      if (legacyConfig.enabled && legacyConfig.apiKey) {
        console.log('✅ AI enabled via legacy config');
        return true;
      }

      // PRIORITY 3: Check new provider system
      const provider = await this.getActiveProvider();
      const isProviderEnabled = provider !== null && provider.enabled;

      if (isProviderEnabled) {
        console.log('✅ AI enabled via new provider system');
      } else {
        console.log('❌ AI not enabled in any system');
      }

      return isProviderEnabled;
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
  // LEGACY METHODS - Now using app_config database (not localStorage!)
  // ============================================

  private static LEGACY_CONFIG_KEYS = {
    enabled: 'ai.legacy.enabled',
    apiKey: 'ai.legacy.apikey',
    endpoint: 'ai.legacy.endpoint',
    model: 'ai.legacy.model',
    temperature: 'ai.legacy.temperature',
    maxTokens: 'ai.legacy.max_tokens',
    timeout: 'ai.legacy.timeout'
  };

  /**
   * Get legacy config from app_config database
   * PRIORITY: Load from ai.gemini.* keys first, fallback to ai.legacy.* keys
   */
  static async getConfig(): Promise<LegacyAIConfig> {
    try {
      // PRIORITY 1: Try loading from Gemini config (ai.gemini.*)
      const geminiKeys = [
        'ai.gemini.enabled',
        'ai.gemini.api_key',
        'ai.gemini.endpoint',
        'ai.gemini.model',
        'ai.gemini.temperature',
        'ai.gemini.max_tokens',
        'ai.gemini.timeout_ms'
      ];

      const { data: geminiData, error: geminiError } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value, is_encrypted')
        .in('key', geminiKeys);

      if (!geminiError && geminiData && geminiData.length > 0) {
        console.log('✅ Loading AI config from Gemini keys (ai.gemini.*)');
        
        // Build config map handling encrypted values
        const geminiConfigMap = new Map(
          geminiData.map(row => {
            const actualValue = row.is_encrypted && row.encrypted_value 
              ? row.encrypted_value 
              : row.value;
            return [row.key, actualValue];
          })
        );

        // If we have Gemini config, use it
        if (geminiConfigMap.size > 0) {
          return {
            enabled: geminiConfigMap.get('ai.gemini.enabled') === 'true',
            apiKey: geminiConfigMap.get('ai.gemini.api_key') || import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
            endpoint: geminiConfigMap.get('ai.gemini.endpoint') || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
            model: geminiConfigMap.get('ai.gemini.model') || 'gemini-2.5-flash',
            temperature: parseFloat(geminiConfigMap.get('ai.gemini.temperature') || '0.1'),
            maxTokens: parseInt(geminiConfigMap.get('ai.gemini.max_tokens') || '8192'),
            timeout: parseInt(geminiConfigMap.get('ai.gemini.timeout_ms') || '30000')
          };
        }
      }

      // PRIORITY 2: Fallback to legacy config (ai.legacy.*)
      console.log('⚠️ Gemini config not found, falling back to legacy keys (ai.legacy.*)');
      
      const { data, error } = await supabase
        .from('app_config')
        .select('key, value')
        .in('key', Object.values(this.LEGACY_CONFIG_KEYS));

      if (error) {
        console.warn('Failed to load legacy AI config from database:', error);
        return this.getDefaultLegacyConfig();
      }

      // Build config object from database values
      const configMap = new Map(data?.map(row => [row.key, row.value]) || []);

      return {
        enabled: configMap.get(this.LEGACY_CONFIG_KEYS.enabled) === 'true',
        apiKey: configMap.get(this.LEGACY_CONFIG_KEYS.apiKey) || import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
        endpoint: configMap.get(this.LEGACY_CONFIG_KEYS.endpoint) || 'https://generativelanguage.googleapis.com/v1beta/models',
        model: configMap.get(this.LEGACY_CONFIG_KEYS.model) || 'gemini-1.5-flash-latest',
        temperature: parseFloat(configMap.get(this.LEGACY_CONFIG_KEYS.temperature) || '0.7'),
        maxTokens: parseInt(configMap.get(this.LEGACY_CONFIG_KEYS.maxTokens) || '2048'),
        timeout: parseInt(configMap.get(this.LEGACY_CONFIG_KEYS.timeout) || '30000')
      };
    } catch (err) {
      console.warn('Failed to load AI config:', err);
      return this.getDefaultLegacyConfig();
    }
  }

  /**
   * Save legacy config to app_config database
   * PRIORITY: Save to ai.gemini.* keys (current standard), NOT ai.legacy.* keys
   */
  static async saveConfig(config: LegacyAIConfig): Promise<void> {
    try {
      console.log('💾 Saving AI config to Gemini keys (ai.gemini.*)');
      
      // Prepare upsert data for Gemini keys
      const configRows = [
        { 
          key: 'ai.gemini.enabled', 
          value: String(config.enabled), 
          category: 'ai', 
          data_type: 'boolean' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: 'ai.gemini.api_key', 
          value: null,  // API key goes to encrypted_value column
          encrypted_value: config.apiKey,
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false, 
          is_encrypted: true
        },
        { 
          key: 'ai.gemini.endpoint', 
          value: config.endpoint, 
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: 'ai.gemini.model', 
          value: config.model, 
          category: 'ai', 
          data_type: 'string' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: 'ai.gemini.temperature', 
          value: String(config.temperature), 
          category: 'ai', 
          data_type: 'number' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: 'ai.gemini.max_tokens', 
          value: String(config.maxTokens), 
          category: 'ai', 
          data_type: 'number' as const, 
          is_public: false,
          is_encrypted: false
        },
        { 
          key: 'ai.gemini.timeout_ms', 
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

      console.log('✅ AI config saved to Gemini keys in database');
    } catch (err) {
      console.error('Failed to save AI config:', err);
      throw err;
    }
  }

  /**
   * Get default legacy config
   */
  private static getDefaultLegacyConfig(): LegacyAIConfig {
    return {
      enabled: false,
      apiKey: import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      model: 'gemini-1.5-flash-latest',
      temperature: 0.7,
      maxTokens: 2048,
      timeout: 30000
    };
  }

  /**
   * Reset legacy config to defaults
   */
  static async resetConfig(): Promise<LegacyAIConfig> {
    const defaults = this.getDefaultLegacyConfig();
    await this.saveConfig(defaults);
    return defaults;
  }

  /**
   * Validate legacy config
   */
  static validateConfig(config: LegacyAIConfig): AIConfigValidation {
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
  static async getMaskedConfig(): Promise<Partial<LegacyAIConfig>> {
    const config = await this.getConfig();
    return {
      ...config,
      apiKey: config.apiKey ? `${config.apiKey.substring(0, 8)}...` : ''
    };
  }
}
