/**
 * Initialize AI Providers in Database
 * 
 * This script ensures that AI provider configurations exist in app_config
 * with the new format: ai.providers.{provider}.{setting}
 */

import { supabase } from '@/integrations/supabase/client';

export async function initializeAIProviders(): Promise<{ success: boolean; message: string }> {
  try {
    console.log('🔄 Initializing AI provider configurations...');

    // Check if configs already exist
    const { data: existingConfigs } = await supabase
      .from('app_config')
      .select('key')
      .like('key', 'ai.providers.%')
      .limit(1);

    if (existingConfigs && existingConfigs.length > 0) {
      console.log('✅ AI provider configs already exist');
      return { success: true, message: 'AI providers already initialized' };
    }

    console.log('📝 Creating default AI provider configurations...');

    // Default providers configuration
    const defaultProviders = [
      {
        id: 'gemini',
        enabled: true,
        apiKey: '', // User must set via UI
        model: 'gemini-2.0-flash-exp',
        endpoint: '',
        temperature: 0.7,
        maxTokens: 4096,
        timeoutMs: 30000
      },
      {
        id: 'openai',
        enabled: false,
        apiKey: '',
        model: 'gpt-4o-mini',
        endpoint: '',
        temperature: 0.7,
        maxTokens: 4096,
        timeoutMs: 30000
      },
      {
        id: 'claude',
        enabled: false,
        apiKey: '',
        model: 'claude-3-5-sonnet-20241022',
        endpoint: '',
        temperature: 0.7,
        maxTokens: 4096,
        timeoutMs: 30000
      }
    ];

    // Insert configurations for each provider
    const configRows = [];
    
    for (const provider of defaultProviders) {
      configRows.push(
        // enabled
        {
          key: `ai.providers.${provider.id}.enabled`,
          value: provider.enabled.toString(),
          category: 'ai',
          data_type: 'boolean',
          is_public: false,
          is_active: true,
          is_encrypted: false,
          description: `Enable/disable ${provider.id} AI provider`
        },
        // api_key (empty by default)
        {
          key: `ai.providers.${provider.id}.api_key`,
          value: null,
          encrypted_value: null,
          category: 'ai',
          data_type: 'string',
          is_public: false,
          is_active: true,
          is_encrypted: true,
          description: `API key for ${provider.id} provider - SET VIA SYSTEM ADMIN`
        },
        // model
        {
          key: `ai.providers.${provider.id}.model`,
          value: provider.model,
          category: 'ai',
          data_type: 'string',
          is_public: false,
          is_active: true,
          is_encrypted: false,
          description: `Default model for ${provider.id} provider`
        },
        // temperature
        {
          key: `ai.providers.${provider.id}.temperature`,
          value: provider.temperature.toString(),
          category: 'ai',
          data_type: 'number',
          is_public: false,
          is_active: true,
          is_encrypted: false,
          description: `Temperature setting for ${provider.id} provider`
        },
        // max_tokens
        {
          key: `ai.providers.${provider.id}.max_tokens`,
          value: provider.maxTokens.toString(),
          category: 'ai',
          data_type: 'number',
          is_public: false,
          is_active: true,
          is_encrypted: false,
          description: `Max tokens for ${provider.id} provider`
        },
        // timeout_ms
        {
          key: `ai.providers.${provider.id}.timeout_ms`,
          value: provider.timeoutMs.toString(),
          category: 'ai',
          data_type: 'number',
          is_public: false,
          is_active: true,
          is_encrypted: false,
          description: `Timeout in milliseconds for ${provider.id} provider`
        }
      );
    }

    // Batch upsert (update if exists, insert if not)
    const { data: upserted, error: upsertError } = await supabase
      .from('app_config')
      .upsert(configRows, { onConflict: 'key', ignoreDuplicates: false });

    if (upsertError) {
      console.error('❌ Failed to upsert AI provider configs:', upsertError);
      throw upsertError;
    }
    if (upserted) {
      console.log('📝 Upserted/updated config keys:', upserted.map(row => row.key));
    }

    // Set default active provider
    const { error: activeProviderError } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai.active_provider',
        value: 'gemini',
        category: 'ai',
        data_type: 'string',
        is_public: false,
        is_active: true,
        description: 'Currently active AI provider'
      }, {
        onConflict: 'key'
      });

    if (activeProviderError) {
      console.error('❌ Failed to set active provider:', activeProviderError);
      throw activeProviderError;
    }

    console.log('✅ AI provider configurations initialized successfully');
    console.log('📋 Created configs for: gemini (enabled), openai (disabled), claude (disabled)');
    console.log('⚠️ Please set API keys via System Admin → AI/ML Configuration');

    return { 
      success: true, 
      message: 'AI providers initialized. Please configure API keys via System Admin.' 
    };

  } catch (error) {
    console.error('❌ Failed to initialize AI providers:', error);
    return { 
      success: false, 
      message: `Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
    };
  }
}

/**
 * Check if AI providers are initialized
 */
export async function checkAIProvidersInitialized(): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('key')
      .like('key', 'ai.providers.%')
      .limit(1);

    if (error) {
      console.error('❌ Failed to check AI providers:', error);
      return false;
    }

    return data && data.length > 0;
  } catch (error) {
    console.error('❌ Failed to check AI providers:', error);
    return false;
  }
}
