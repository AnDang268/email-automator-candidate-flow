/**
 * Simple AI Provider Service
 * 
 * Reads AI providers directly from app_config using pattern matching
 * Format: ai.providers.{provider_id}.{setting}
 * 
 * Example:
 * - ai.providers.gemini.api_key (encrypted_value)
 * - ai.providers.gemini.enabled = 'true'
 * - ai.providers.gemini.model = 'gemini-2.5-flash'
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/BaseService';

export interface AIProvider {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'anthropic';
  model: string;
  apiKey: string;
  enabled: boolean;
  endpoint?: string;
  maxTokens?: number;
  temperature?: number;
  description?: string;
}

export class SimpleAIProviderService extends BaseService {
  constructor() {
    super('SimpleAIProviderService');
  }

  /**
   * Get all AI providers from app_config
   * Query pattern: ai.providers.%
   */
  async getProviders(): Promise<ServiceResult<AIProvider[]>> {
    return this.execute(
      async () => {
        // Query all keys matching ai.providers.*.*
        const { data: configs, error } = await supabase
          .from('app_config')
          .select('key, value, encrypted_value, is_active')
          .like('key', 'ai.providers.%')
          .eq('is_active', true);

        if (error) throw error;
        if (!configs || configs.length === 0) {
          return [];
        }

        // Group by provider ID
        const providerMap = new Map<string, Record<string, any>>();

        for (const config of configs) {
          // Parse key: ai.providers.{provider_id}.{setting}
          const parts = config.key.split('.');
          if (parts.length !== 4) continue;

          const providerId = parts[2]; // gemini, openai, claude
          const setting = parts[3];    // api_key, enabled, model, etc.

          if (!providerMap.has(providerId)) {
            providerMap.set(providerId, { id: providerId });
          }

          const provider = providerMap.get(providerId)!;

          // Handle encrypted values (for API keys)
          if (config.encrypted_value) {
            provider[setting] = config.encrypted_value;
          } else if (config.value) {
            // Parse boolean and number types
            if (setting === 'enabled') {
              provider[setting] = config.value === 'true';
            } else if (setting === 'max_tokens' || setting === 'temperature') {
              provider[setting] = Number(config.value);
            } else {
              provider[setting] = config.value;
            }
          }
        }

        // Convert map to array and format as AIProvider
        const providers: AIProvider[] = [];

        for (const [providerId, data] of providerMap) {
          // Determine provider type and name
          let provider: 'google' | 'openai' | 'anthropic';
          let name: string;

          if (providerId === 'gemini') {
            provider = 'google';
            name = `Gemini ${data.model || ''}`.trim();
          } else if (providerId === 'openai') {
            provider = 'openai';
            name = `OpenAI ${data.model || ''}`.trim();
          } else if (providerId === 'claude') {
            provider = 'anthropic';
            name = `Claude ${data.model || ''}`.trim();
          } else {
            continue; // Unknown provider
          }

          providers.push({
            id: providerId,
            name,
            provider,
            model: data.model || '',
            apiKey: data.api_key || '',
            enabled: data.enabled || false,
            endpoint: data.endpoint,
            maxTokens: data.max_tokens,
            temperature: data.temperature,
            description: this.getProviderDescription(providerId, data.model)
          });
        }

        return providers;
      },
      'getProviders'
    );
  }

  /**
   * Get active provider (where enabled = true)
   */
  async getActiveProvider(): Promise<ServiceResult<AIProvider | null>> {
    return this.execute(
      async () => {
        const result = await this.getProviders();
        if (!result.success || !result.data) {
          return null;
        }

        const activeProvider = result.data.find(p => p.enabled && p.apiKey);
        return activeProvider || null;
      },
      'getActiveProvider'
    );
  }

  /**
   * Toggle provider enabled status
   */
  async toggleProvider(providerId: string, enabled: boolean): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const key = `ai.providers.${providerId}.enabled`;
        
        const { error } = await supabase
          .from('app_config')
          .update({ value: enabled.toString() })
          .eq('key', key);

        if (error) throw error;
      },
      'toggleProvider',
      { providerId, enabled }
    );
  }

  /**
   * Update provider API key
   */
  async updateApiKey(providerId: string, apiKey: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const key = `ai.providers.${providerId}.api_key`;
        
        const { error } = await supabase
          .from('app_config')
          .update({ 
            encrypted_value: apiKey,
            is_encrypted: true 
          })
          .eq('key', key);

        if (error) throw error;
      },
      'updateApiKey',
      { providerId }
    );
  }

  /**
   * Update provider settings
   */
  async updateProviderSettings(
    providerId: string, 
    settings: {
      model?: string;
      endpoint?: string;
      maxTokens?: number;
      temperature?: number;
    }
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const updates: Array<{ key: string; value: string }> = [];

        if (settings.model !== undefined) {
          updates.push({ 
            key: `ai.providers.${providerId}.model`, 
            value: settings.model 
          });
        }
        if (settings.endpoint !== undefined) {
          updates.push({ 
            key: `ai.providers.${providerId}.endpoint`, 
            value: settings.endpoint 
          });
        }
        if (settings.maxTokens !== undefined) {
          updates.push({ 
            key: `ai.providers.${providerId}.max_tokens`, 
            value: settings.maxTokens.toString() 
          });
        }
        if (settings.temperature !== undefined) {
          updates.push({ 
            key: `ai.providers.${providerId}.temperature`, 
            value: settings.temperature.toString() 
          });
        }

        // Batch update
        for (const update of updates) {
          const { error } = await supabase
            .from('app_config')
            .update({ value: update.value })
            .eq('key', update.key);

          if (error) throw error;
        }
      },
      'updateProviderSettings',
      { providerId, settings }
    );
  }

  /**
   * Get provider description
   */
  private getProviderDescription(providerId: string, model: string): string {
    const descriptions: Record<string, string> = {
      'gemini': `Google Gemini ${model} - Fast and cost-effective`,
      'openai': `OpenAI ${model} - Advanced language model`,
      'claude': `Anthropic Claude ${model} - Best for analysis`
    };
    return descriptions[providerId] || 'AI Provider';
  }
}

// Export singleton
export const simpleAIProviderService = new SimpleAIProviderService();
