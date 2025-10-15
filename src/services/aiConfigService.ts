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
   * Standardized to check ai.gemini.* config only
   */
  static async isEnabled(): Promise<boolean> {
    try {
      // Check Gemini config (ai.gemini.enabled and api_key)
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
          console.log('✅ AI enabled (ai.gemini.enabled = true, API key exists)');
          return true;
        } else {
          console.log('❌ AI disabled or API key missing');
          return false;
        }
      }

      console.log('❌ AI config not found in database');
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
}
