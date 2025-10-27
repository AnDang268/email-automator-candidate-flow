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
  
  // Try multiple possible key formats since database might use different naming
  private static POSSIBLE_CONFIG_KEYS = [
    'ai_providers_list',
    'ai.providers_list', 
    'ai.provider.list',
    'aiProvidersList'
  ];
  
  private static POSSIBLE_ACTIVE_KEYS = [
    'ai.active_provider',
    'ai_active_provider',
    'ai.provider.active',
    'activeProvider'
  ];

  /**
   * Get list of AI providers from app_config
   * Uses authentication-based access with fallback to environment variables
   */
  static async getProvidersList(): Promise<AIProvider[]> {
    try {
      console.log('📋 Fetching AI providers list from database...');
      
      // Check if user is authenticated
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.warn('⚠️ User not authenticated, trying service_role access first');
        try {
          const { AIAdminService } = await import('./aiAdminService');
          return await AIAdminService.getProvidersListAdmin();
        } catch (adminError) {
          console.warn('⚠️ Service_role access failed, using environment fallback');
          return await this.getEnvironmentFallbackProviders();
        }
      }
      
      const { data, error } = await supabase
        .from('app_config')
        .select('config_key, config_value, is_public, category')
        .eq('config_key', this.CONFIG_KEY)
        .maybeSingle();

      console.log('📊 AI Config Query Debug:', { 
        queryKey: this.CONFIG_KEY,
        hasError: !!error, 
        hasData: !!data, 
        error: error?.message,
        data: data,
        valueType: typeof data?.config_value,
        isPublic: data?.is_public,
        category: data?.category
      });

      // If no data or error, try service_role access
      if (error || !data || !data.config_value) {
        console.warn('⚠️ Anonymous/authenticated access failed, trying service_role access');
        console.warn('Database error:', error?.message || 'No data found');
        
        try {
          const { AIAdminService } = await import('./aiAdminService');
          return await AIAdminService.getProvidersListAdmin();
        } catch (adminError) {
          console.warn('⚠️ Service_role access also failed, using environment fallback');
          console.warn('Admin error:', adminError instanceof Error ? adminError.message : adminError);
          return await this.getEnvironmentFallbackProviders();
        }
      }

      // Parse value - handle different formats
      let value: any;

      console.log('🔍 data.config_value type:', typeof data.config_value);
      console.log('🔍 Is array?', Array.isArray(data.config_value));

      if (Array.isArray(data.config_value)) {
        // Already an array
        value = data.config_value;
        console.log('✅ Value is already an array');
      } else if (typeof data.config_value === 'string') {
        // String - need to parse
        console.log('🔄 Parsing string value...');
        value = JSON.parse(data.config_value);
      } else if (typeof data.config_value === 'object') {
        // Object - might be JSONB parsed as object
        console.log('🔄 Value is object, checking structure...');
        // Check if it's an array-like object or actual array
        if (data.config_value.length !== undefined && typeof data.config_value.length === 'number') {
          value = Array.from(data.config_value);
        } else {
          // Might be wrapped object
          value = data.config_value;
        }
      } else {
        console.error('❌ Unknown value type:', typeof data.config_value);
        return await this.getDefaultProviders();
      }

      console.log('🔍 Parsed value type:', typeof value);
      console.log('🔍 Parsed value is array?', Array.isArray(value));

      // If empty or invalid, use environment fallback
      if (!Array.isArray(value) || value.length === 0) {
        console.warn('⚠️ Invalid ai_providers_list in database, using environment fallback');
        return await this.getEnvironmentFallbackProviders();
      }

      console.log('✅ Loaded', value.length, 'providers successfully');
      console.log('📋 Providers:', value.map((p: AIProvider) => `${p.name} (${p.id})`).join(', '));
      return value as AIProvider[];
    } catch (err) {
      console.error('❌ Critical error loading AI providers from database:', err);
      
      try {
        console.log('🔄 Trying service_role access as fallback...');
        const { AIAdminService } = await import('./aiAdminService');
        return await AIAdminService.getProvidersListAdmin();
      } catch (adminError) {
        console.warn('⚠️ Service_role access failed, using environment variables');
        console.warn('Admin error:', adminError instanceof Error ? adminError.message : adminError);
        return await this.getEnvironmentFallbackProviders();
      }
    }
  }

  /**
   * Get active AI provider
   * Requires authentication for database access, falls back to defaults
   */
  static async getActiveProvider(): Promise<AIProvider | null> {
    try {
      // Check authentication first
      const { data: { user } } = await supabase.auth.getUser();
      
      let activeId = 'gemini-2.5-flash'; // Default as per CSV data
      
      if (user) {
        // User is authenticated, try to read from database
        const { data, error } = await supabase
          .from('app_config')
          .select('*')
          .eq('config_key', this.ACTIVE_PROVIDER_KEY)
          .maybeSingle();

        if (!error && data && data.config_value) {
          activeId = typeof data.config_value === 'string' ? data.config_value : data.config_value;
        } else {
          console.warn('Active AI provider not found in app_config (authenticated), using default:', activeId);
        }
      } else {
        console.warn('User not authenticated, using default AI provider:', activeId);
      }

      const providers = await this.getProvidersList();
      const activeProvider = providers.find(p => p.id === activeId);
      
      // Return active provider if found and enabled, otherwise return first enabled provider
      return (activeProvider && activeProvider.enabled) ? activeProvider : 
             providers.find(p => p.enabled) || 
             providers[0] || null; // Fallback to first provider even if not enabled
    } catch (err) {
      console.error('❌ Failed to get active AI provider from database:', err);
      
      try {
        console.log('🔄 Trying service_role access for active provider...');
        const { AIAdminService } = await import('./aiAdminService');
        return await AIAdminService.getActiveProviderAdmin();
      } catch (adminError) {
        console.warn('⚠️ Service_role access failed, trying environment fallback');
        try {
          const envProviders = await this.getEnvironmentFallbackProviders();
          return envProviders.find(p => p.enabled) || envProviders[0] || null;
        } catch (envErr) {
          console.error('❌ All fallback methods failed:', envErr);
          return null;
        }
      }
    }
  }

  /**
   * Default providers - REMOVED hardcoded fallback, must read from database only
   * Database should contain ai_providers_list with all provider configurations
   */
  private static async getDefaultProviders(): Promise<AIProvider[]> {
    console.warn('⚠️ getDefaultProviders called - this should not happen if database is properly configured');
    console.warn('⚠️ All AI providers should be in app_config.ai_providers_list');
    
    // Return empty array to force database-only access
    // This will make it clear when database is not configured properly
    return [];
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

      // Legacy config check removed - using modern provider system only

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





  /**
   * @deprecated Use provider management instead
   */
  static async resetConfig(): Promise<LegacyAIConfig> {
    throw new Error('❌ resetConfig removed. Use provider management instead.');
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
   * @deprecated Use provider.apiKey masking instead
   */
  static async getMaskedConfig(): Promise<Partial<LegacyAIConfig>> {
    throw new Error('❌ getMaskedConfig removed. Use provider system instead.');
  }

  /**
   * Save providers list to app_config
   */
  static async saveProvidersList(providers: AIProvider[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          config_key: this.CONFIG_KEY,
          config_value: providers as any, // Save as JSONB object, not string
          category: 'ai',
          data_type: 'json',
          is_public: false,
          is_encrypted: false,
          is_active: true // CRITICAL: Add is_active field
        }, { onConflict: 'config_key' });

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
          config_key: this.ACTIVE_PROVIDER_KEY,
          config_value: providerId,
          category: 'ai',
          data_type: 'string',
          is_public: false,
          is_encrypted: false,
          is_active: true // CRITICAL: Add is_active field
        }, { onConflict: 'config_key' });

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
          .eq('config_key', this.ACTIVE_PROVIDER_KEY);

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
   * Get environment fallback providers when database is not configured
   */
  static async getEnvironmentFallbackProviders(): Promise<AIProvider[]> {
    console.log('🔄 Creating environment fallback providers...');
    
    const providers: AIProvider[] = [];
    
    // Check environment variables for available providers
    const geminiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GOOGLE_AI_API_KEY;
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
    const claudeKey = import.meta.env.VITE_CLAUDE_API_KEY;
    
    if (geminiKey && geminiKey !== 'sk-example-gemini-key-replace-this') {
      providers.push({
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash (Env)',
        provider: 'google',
        model: 'gemini-1.5-flash',
        apiKey: geminiKey,
        enabled: true,
        description: 'Google Gemini from environment variables',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
        maxTokens: 8192,
        temperature: 0.7
      });
    }
    
    if (openaiKey && openaiKey !== 'sk-example-openai-key-replace-this') {
      providers.push({
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini (Env)',
        provider: 'openai',
        model: 'gpt-4o-mini',
        apiKey: openaiKey,
        enabled: true,
        description: 'OpenAI from environment variables',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        maxTokens: 16384,
        temperature: 0.7
      });
    }
    
    if (claudeKey && claudeKey !== 'sk-ant-example-claude-key-replace-this') {
      providers.push({
        id: 'claude-3-5-sonnet',
        name: 'Claude 3.5 Sonnet (Env)',
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        apiKey: claudeKey,
        enabled: true,
        description: 'Anthropic Claude from environment variables',
        endpoint: 'https://api.anthropic.com/v1/messages',
        maxTokens: 8192,
        temperature: 0.7
      });
    }
    
    console.log(`✅ Created ${providers.length} environment fallback providers:`, 
      providers.map(p => p.name).join(', '));
    
    return providers;
  }

}
