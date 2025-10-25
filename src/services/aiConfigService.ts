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
  endpoint?: string;
  description?: string;
  maxTokens?: number;
  temperature?: number;
  pricing?: {
    input: number;
    output: number;
    per: number;
  };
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
   * SIMPLIFIED: Just return default providers if database fails
   */
  static async getProvidersList(): Promise<AIProvider[]> {
    try {
      console.log('📋 Fetching AI providers list from database...');
      const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', this.CONFIG_KEY)
        .maybeSingle();

      console.log('📊 Query result:', { hasError: !!error, hasData: !!data, valueType: typeof data?.value });

      // If no data or error, return defaults
      if (error) {
        console.error('❌ Query error:', error);
        return await this.getDefaultProviders();
      }

      if (!data || !data.value) {
        console.log('⚠️ No providers in DB, returning defaults');
        return await this.getDefaultProviders();
      }

      // Parse value - handle different formats
      let value: any;

      console.log('🔍 data.value type:', typeof data.value);
      console.log('🔍 Is array?', Array.isArray(data.value));

      if (Array.isArray(data.value)) {
        // Already an array
        value = data.value;
        console.log('✅ Value is already an array');
      } else if (typeof data.value === 'string') {
        // String - need to parse
        console.log('🔄 Parsing string value...');
        value = JSON.parse(data.value);
      } else if (typeof data.value === 'object') {
        // Object - might be JSONB parsed as object
        console.log('🔄 Value is object, checking structure...');
        // Check if it's an array-like object or actual array
        if (data.value.length !== undefined && typeof data.value.length === 'number') {
          value = Array.from(data.value);
        } else {
          // Might be wrapped object
          value = data.value;
        }
      } else {
        console.error('❌ Unknown value type:', typeof data.value);
        return await this.getDefaultProviders();
      }

      console.log('🔍 Parsed value type:', typeof value);
      console.log('🔍 Parsed value is array?', Array.isArray(value));

      // If empty or invalid, return defaults
      if (!Array.isArray(value) || value.length === 0) {
        console.log('⚠️ Empty or invalid providers array, returning defaults');
        console.log('⚠️ Value:', value);
        return await this.getDefaultProviders();
      }

      console.log('✅ Loaded', value.length, 'providers successfully');
      console.log('📋 Providers:', value.map((p: AIProvider) => `${p.name} (${p.id})`).join(', '));
      return value as AIProvider[];
    } catch (err) {
      console.error('❌ Error loading providers:', err);
      console.error('❌ Error stack:', err instanceof Error ? err.stack : 'No stack');
      return await this.getDefaultProviders();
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
  private static async getDefaultProviders(): Promise<AIProvider[]> {
    // Try to get API key from legacy config
    try {
      const { data } = await supabase
        .from('app_config')
        .select('value, encrypted_value, is_encrypted')
        .eq('key', 'ai.gemini.api_key')
        .maybeSingle();

      const apiKey = data?.is_encrypted && data?.encrypted_value
        ? data.encrypted_value
        : data?.value || '';

      return [
        {
          id: 'google-gemini-flash',
          name: 'Google Gemini 1.5 Flash',
          provider: 'google',
          model: 'gemini-1.5-flash',
          apiKey: apiKey,
          enabled: true
        }
      ];
    } catch {
      return [
        {
          id: 'google-gemini-flash',
          name: 'Google Gemini 1.5 Flash',
          provider: 'google',
          model: 'gemini-1.5-flash',
          apiKey: '',
          enabled: false
        }
      ];
    }
  }

  /**
   * Initialize providers list with all available providers
   */
  static async initializeProvidersList(): Promise<void> {
    try {
      console.log('🔄 Initializing AI providers list with 9 providers...');
      const fullProvidersList = [
        {
          id: "gemini-2.5-flash",
          name: "Gemini 2.5 Flash",
          provider: "google" as const,
          model: "gemini-2.5-flash",
          apiKey: "",
          enabled: false,
          description: "Google Gemini 2.5 Flash - Fast and cost-effective",
          endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.075, output: 0.3, per: 1000000 }
        },
        {
          id: "gemini-1.5-pro",
          name: "Gemini 1.5 Pro",
          provider: "google" as const,
          model: "gemini-1.5-pro",
          apiKey: "",
          enabled: false,
          description: "Google Gemini 1.5 Pro - Advanced reasoning and analysis",
          endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 1.25, output: 5.0, per: 1000000 }
        },
        {
          id: "gemini-1.5-flash",
          name: "Gemini 1.5 Flash",
          provider: "google" as const,
          model: "gemini-1.5-flash",
          apiKey: "",
          enabled: false,
          description: "Google Gemini 1.5 Flash - Balanced speed and capability",
          endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.075, output: 0.3, per: 1000000 }
        },
        {
          id: "gpt-4o",
          name: "GPT-4o",
          provider: "openai" as const,
          model: "gpt-4o",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-4 Omni - Most capable GPT-4 model",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 2.5, output: 10.0, per: 1000000 }
        },
        {
          id: "gpt-4o-mini",
          name: "GPT-4o Mini",
          provider: "openai" as const,
          model: "gpt-4o-mini",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-4o Mini - Fast and affordable",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 16384,
          temperature: 0.7,
          pricing: { input: 0.15, output: 0.6, per: 1000000 }
        },
        {
          id: "gpt-3.5-turbo",
          name: "GPT-3.5 Turbo",
          provider: "openai" as const,
          model: "gpt-3.5-turbo",
          apiKey: "",
          enabled: false,
          description: "OpenAI GPT-3.5 Turbo - Cost-effective for simple tasks",
          endpoint: "https://api.openai.com/v1/chat/completions",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 0.5, output: 1.5, per: 1000000 }
        },
        {
          id: "claude-3-5-sonnet",
          name: "Claude 3.5 Sonnet",
          provider: "anthropic" as const,
          model: "claude-3-5-sonnet-20241022",
          apiKey: "",
          enabled: false,
          description: "Anthropic Claude 3.5 Sonnet - Best for analysis and coding",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 3.0, output: 15.0, per: 1000000 }
        },
        {
          id: "claude-3-5-haiku",
          name: "Claude 3.5 Haiku",
          provider: "anthropic" as const,
          model: "claude-3-5-haiku-20241022",
          apiKey: "",
          enabled: false,
          description: "Anthropic Claude 3.5 Haiku - Fast and affordable",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 8192,
          temperature: 0.7,
          pricing: { input: 0.8, output: 4.0, per: 1000000 }
        },
        {
          id: "claude-3-opus",
          name: "Claude 3 Opus",
          provider: "anthropic" as const,
          model: "claude-3-opus-20240229",
          apiKey: "",
          enabled: false,
          description: "Anthropic Claude 3 Opus - Most powerful Claude model",
          endpoint: "https://api.anthropic.com/v1/messages",
          maxTokens: 4096,
          temperature: 0.7,
          pricing: { input: 15.0, output: 75.0, per: 1000000 }
        }
      ];

      console.log('📝 Upserting providers list to database...');
      console.log('📊 Provider count:', fullProvidersList.length);
      console.log('🔑 Key:', this.CONFIG_KEY);

      const { data, error } = await supabase
        .from('app_config')
        .upsert({
          key: this.CONFIG_KEY,
          value: fullProvidersList as any,
          category: 'ai',
          data_type: 'json',
          description: 'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
          is_public: false,
          is_encrypted: false,
          is_active: true
        }, { onConflict: 'key' })
        .select();

      if (error) {
        console.error('❌ Failed to initialize providers list:', error);
        console.error('❌ Error details:', JSON.stringify(error, null, 2));
        throw error;
      }

      console.log('✅ AI providers list initialized with 9 providers');
      console.log('📋 Upsert result:', data);
    } catch (err) {
      console.error('Failed to initialize providers list:', err);
      throw err;
    }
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
   */
  static async getConfig(): Promise<LegacyAIConfig> {
    try {
      // Fetch all legacy config keys in one query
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
        temperature: parseFloat(configMap.get(this.LEGACY_CONFIG_KEYS.temperature) || '0.1'), // ✅ Lowered from 0.7 to 0.1 for consistent extraction
        maxTokens: parseInt(configMap.get(this.LEGACY_CONFIG_KEYS.maxTokens) || '2048'),
        timeout: parseInt(configMap.get(this.LEGACY_CONFIG_KEYS.timeout) || '30000')
      };
    } catch (err) {
      console.warn('Failed to load legacy AI config:', err);
      return this.getDefaultLegacyConfig();
    }
  }

  /**
   * Save legacy config to app_config database
   */
  static async saveConfig(config: LegacyAIConfig): Promise<void> {
    try {
      // Prepare upsert data
      const configRows = [
        { key: this.LEGACY_CONFIG_KEYS.enabled, value: String(config.enabled), category: 'ai', data_type: 'boolean' as const, is_public: false },
        { key: this.LEGACY_CONFIG_KEYS.apiKey, value: config.apiKey, category: 'ai', data_type: 'string' as const, is_public: false, is_encrypted: true },
        { key: this.LEGACY_CONFIG_KEYS.endpoint, value: config.endpoint, category: 'ai', data_type: 'string' as const, is_public: false },
        { key: this.LEGACY_CONFIG_KEYS.model, value: config.model, category: 'ai', data_type: 'string' as const, is_public: false },
        { key: this.LEGACY_CONFIG_KEYS.temperature, value: String(config.temperature), category: 'ai', data_type: 'number' as const, is_public: false },
        { key: this.LEGACY_CONFIG_KEYS.maxTokens, value: String(config.maxTokens), category: 'ai', data_type: 'number' as const, is_public: false },
        { key: this.LEGACY_CONFIG_KEYS.timeout, value: String(config.timeout), category: 'ai', data_type: 'number' as const, is_public: false }
      ];

      const { error } = await supabase
        .from('app_config')
        .upsert(configRows, { onConflict: 'key' });

      if (error) {
        console.error('Failed to save legacy AI config to database:', error);
        throw error;
      }

      console.log('✅ Legacy AI config saved to database');
    } catch (err) {
      console.error('Failed to save legacy AI config:', err);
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
      temperature: 0.1, // ✅ Lowered from 0.7 to 0.1 for consistent CV extraction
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

  /**
   * Save providers list to app_config
   */
  static async saveProvidersList(providers: AIProvider[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          key: this.CONFIG_KEY,
          value: providers as any, // Save as JSONB object, not string
          category: 'ai',
          data_type: 'json',
          is_public: false,
          is_encrypted: false,
          is_active: true // CRITICAL: Add is_active field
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
          is_encrypted: false,
          is_active: true // CRITICAL: Add is_active field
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
   * Add a new AI provider
   */
  static async addProvider(provider: AIProvider): Promise<void> {
    try {
      const providers = await this.getProvidersList();
      
      // Check if provider ID already exists
      if (providers.some(p => p.id === provider.id)) {
        throw new Error(`Provider with ID ${provider.id} already exists`);
      }

      providers.push(provider);
      await this.saveProvidersList(providers);
      
      console.log('✅ Provider added successfully:', provider.id);
    } catch (err) {
      console.error('Failed to add provider:', err);
      throw err;
    }
  }

  /**
   * Update an existing AI provider
   */
  static async updateProvider(providerId: string, updates: Partial<AIProvider>): Promise<void> {
    try {
      const providers = await this.getProvidersList();
      const index = providers.findIndex(p => p.id === providerId);
      
      if (index === -1) {
        throw new Error(`Provider with ID ${providerId} not found`);
      }

      providers[index] = { ...providers[index], ...updates, id: providerId };
      await this.saveProvidersList(providers);
      
      console.log('✅ Provider updated successfully:', providerId);
    } catch (err) {
      console.error('Failed to update provider:', err);
      throw err;
    }
  }

  /**
   * Delete an AI provider
   */
  static async deleteProvider(providerId: string): Promise<void> {
    try {
      const providers = await this.getProvidersList();
      const filteredProviders = providers.filter(p => p.id !== providerId);
      
      if (filteredProviders.length === providers.length) {
        throw new Error(`Provider with ID ${providerId} not found`);
      }

      await this.saveProvidersList(filteredProviders);
      
      // If deleted provider was active, clear active provider
      const activeProvider = await this.getActiveProvider();
      if (activeProvider?.id === providerId) {
        const { error } = await supabase
          .from('app_config')
          .delete()
          .eq('key', this.ACTIVE_PROVIDER_KEY);

        if (error) {
          console.warn('Failed to clear active provider:', error);
        }
      }
      
      console.log('✅ Provider deleted successfully:', providerId);
    } catch (err) {
      console.error('Failed to delete provider:', err);
      throw err;
    }
  }

  /**
   * Auto-sync API key from legacy config to new provider system
   * This helps migrate users from old Gemini-only config to multi-provider system
   */
  private static async syncLegacyApiKeyToProviders(providers: AIProvider[]): Promise<AIProvider[]> {
    try {
      // Check if any Gemini provider has empty API key
      const geminiProviders = providers.filter(p => p.provider === 'google');
      const hasEmptyKey = geminiProviders.some(p => !p.apiKey || p.apiKey === '');

      if (!hasEmptyKey) {
        console.log('✅ All Gemini providers already have API keys');
        return providers;
      }

      // Fetch legacy Gemini API key
      const { data: legacyKeyData } = await supabase
        .from('app_config')
        .select('value, encrypted_value, is_encrypted')
        .eq('key', 'ai.gemini.api_key')
        .maybeSingle();

      if (!legacyKeyData) {
        console.log('⚠️ No legacy Gemini API key found');
        return providers;
      }

      const legacyApiKey = legacyKeyData.is_encrypted && legacyKeyData.encrypted_value
        ? legacyKeyData.encrypted_value
        : legacyKeyData.value;

      if (!legacyApiKey) {
        console.log('⚠️ Legacy API key is empty');
        return providers;
      }

      // Check which provider is active in legacy config
      const { data: activeModelData } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai.gemini.model')
        .maybeSingle();

      const activeModel = activeModelData?.value || 'gemini-2.5-flash';

      console.log(`🔄 Syncing legacy API key to provider: ${activeModel}`);

      // Update providers with legacy API key and enable the active one
      const updatedProviders = providers.map(p => {
        if (p.provider === 'google' && (!p.apiKey || p.apiKey === '')) {
          // Set API key for all Gemini providers
          const updated = { ...p, apiKey: legacyApiKey };

          // Enable the provider that matches active model
          if (p.model === activeModel || p.id === activeModel) {
            updated.enabled = true;
            console.log(`✅ Enabled provider: ${p.name} (${p.id})`);
          }

          return updated;
        }
        return p;
      });

      // Don't save here - will cause circular dependency
      // Just return updated providers, caller will save if needed
      console.log('✅ Successfully synced legacy API key to new provider system (in memory)');

      return updatedProviders;
    } catch (error) {
      console.error('⚠️ Failed to sync legacy API key:', error);
      // Return original providers if sync fails
      return providers;
    }
  }
}
