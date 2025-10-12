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
   */
  static async isEnabled(): Promise<boolean> {
    const provider = await this.getActiveProvider();
    return provider !== null && provider.enabled;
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
  // LEGACY METHODS for backward compatibility with AIConfigDialog
  // ============================================

  private static LEGACY_CONFIG_KEY = 'ai_legacy_config';

  /**
   * Get legacy config from localStorage (for AIConfigDialog)
   */
  static getConfig(): LegacyAIConfig {
    try {
      const stored = localStorage.getItem(this.LEGACY_CONFIG_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (err) {
      console.warn('Failed to load legacy AI config:', err);
    }

    // Return defaults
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
   * Save legacy config to localStorage
   */
  static saveConfig(config: LegacyAIConfig): void {
    try {
      localStorage.setItem(this.LEGACY_CONFIG_KEY, JSON.stringify(config));
    } catch (err) {
      console.error('Failed to save legacy AI config:', err);
      throw err;
    }
  }

  /**
   * Reset legacy config to defaults
   */
  static resetConfig(): LegacyAIConfig {
    const defaults: LegacyAIConfig = {
      enabled: false,
      apiKey: '',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      model: 'gemini-1.5-flash-latest',
      temperature: 0.7,
      maxTokens: 2048,
      timeout: 30000
    };

    this.saveConfig(defaults);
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
  static getMaskedConfig(): Partial<LegacyAIConfig> {
    const config = this.getConfig();
    return {
      ...config,
      apiKey: config.apiKey ? `${config.apiKey.substring(0, 8)}...` : ''
    };
  }
}
