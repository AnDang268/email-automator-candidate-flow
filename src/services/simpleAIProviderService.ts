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
import type { ServiceResult } from './core/interfaces';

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
          // Determine provider type - check database first, then fallback to ID
          let provider: 'google' | 'openai' | 'anthropic';
          let name: string;

          const providerType = data.provider_type?.toLowerCase();
          
          if (providerType === 'google' || providerId === 'gemini') {
            provider = 'google';
            name = data.name || `Gemini ${data.model || ''}`.trim();
          } else if (providerType === 'openai' || providerId === 'openai') {
            provider = 'openai';
            name = data.name || `OpenAI ${data.model || ''}`.trim();
          } else if (providerType === 'anthropic' || providerId === 'claude') {
            provider = 'anthropic';
            name = data.name || `Claude ${data.model || ''}`.trim();
          } else {
            // Custom provider - use stored provider_type or default to 'google'
            provider = (providerType as any) || 'google';
            name = data.name || `${providerId} ${data.model || ''}`.trim();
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
            description: data.description || this.getProviderDescription(providerId, data.model)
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

        const activeProvider = result.data.find((p: AIProvider) => p.enabled && p.apiKey);
        return activeProvider || null;
      },
      'getActiveProvider'
    );
  }

  /**
   * Toggle provider enabled status
   */
  async toggleProvider(providerId: string, enabled: boolean): Promise<ServiceResult<unknown>> {
    return this.execute(
      async () => {
        const key = `ai.providers.${providerId}.enabled`;
        
        const { error } = await supabase
          .from('app_config')
          .update({ value: enabled.toString() })
          .eq('key', key);

        if (error) throw error;

        // Return success indicator
        return { providerId, enabled, updated: true };
      },
      'toggleProvider',
      { providerId, enabled }
    );
  }

  /**
   * Update provider API key
   */
  async updateApiKey(providerId: string, apiKey: string): Promise<ServiceResult<unknown>> {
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

        // Return success indicator
        return { providerId, updated: true };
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
  ): Promise<ServiceResult<unknown>> {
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

        // Return success indicator
        return { providerId, updated: true };
      },
      'updateProviderSettings',
      { providerId, settings }
    );
  }

  /**
   * Create new AI provider in database
   * Inserts all required config keys for the provider
   */
  async createProvider(
    providerId: string,
    providerData: {
      name?: string;
      provider: 'google' | 'openai' | 'anthropic' | 'custom';
      apiKey: string;
      model: string;
      endpoint?: string;
      maxTokens?: number;
      temperature?: number;
      enabled?: boolean;
    }
  ): Promise<ServiceResult<unknown>> {
    return this.execute(
      async () => {
        // Validate provider ID format (lowercase, alphanumeric, hyphens/underscores)
        if (!/^[a-z0-9_-]+$/.test(providerId)) {
          throw new Error('Provider ID must be lowercase alphanumeric with hyphens/underscores only');
        }

        // Check if provider already exists
        const { data: existing } = await supabase
          .from('app_config')
          .select('key')
          .like('key', `ai.providers.${providerId}.%`)
          .limit(1);

        if (existing && existing.length > 0) {
          throw new Error(`Provider with ID '${providerId}' already exists`);
        }

        // Prepare config rows to insert
        const configRows = [
          {
            key: `ai.providers.${providerId}.api_key`,
            value: null,
            encrypted_value: providerData.apiKey,
            is_encrypted: true,
            is_active: true,
            description: `API key for ${providerId}`
          },
          {
            key: `ai.providers.${providerId}.enabled`,
            value: (providerData.enabled !== false).toString(), // Default true
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `Enable/disable ${providerId}`
          },
          {
            key: `ai.providers.${providerId}.model`,
            value: providerData.model,
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `Model name for ${providerId}`
          },
          {
            key: `ai.providers.${providerId}.provider_type`,
            value: providerData.provider,
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `Provider type for ${providerId}`
          }
        ];

        // Add optional settings
        if (providerData.endpoint) {
          configRows.push({
            key: `ai.providers.${providerId}.endpoint`,
            value: providerData.endpoint,
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `API endpoint for ${providerId}`
          });
        }

        if (providerData.maxTokens !== undefined) {
          configRows.push({
            key: `ai.providers.${providerId}.max_tokens`,
            value: providerData.maxTokens.toString(),
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `Max tokens for ${providerId}`
          });
        }

        if (providerData.temperature !== undefined) {
          configRows.push({
            key: `ai.providers.${providerId}.temperature`,
            value: providerData.temperature.toString(),
            encrypted_value: null,
            is_encrypted: false,
            is_active: true,
            description: `Temperature for ${providerId}`
          });
        }

        // Insert all rows
        const { error } = await supabase
          .from('app_config')
          .insert(configRows);

        if (error) throw error;

        // Return providerId to indicate success
        return { providerId, success: true };
      },
      'createProvider',
      { providerId, provider: providerData.provider }
    );
  }

  /**
   * Delete AI provider from database
   * Removes all config keys for the provider
   */
  async deleteProvider(providerId: string): Promise<ServiceResult<unknown>> {
    return this.execute(
      async () => {
        console.log(`🔍 deleteProvider called with: ${providerId}`);
        
        // Check if provider is currently active
        const activeResult = await this.getActiveProvider();
        console.log(`🔍 Active provider check:`, activeResult);
        
        if (activeResult.success && activeResult.data?.id === providerId) {
          throw new Error('Cannot delete active provider. Please activate another provider first.');
        }

        // Delete all config keys for this provider
        const pattern = `ai.providers.${providerId}.%`;
        console.log(`🗑️ Deleting with pattern: ${pattern}`);
        
        const { data, error } = await supabase
          .from('app_config')
          .delete()
          .like('key', pattern)
          .select(); // Add select to see what was deleted

        console.log(`📊 Delete query result:`, { data, error, deletedCount: data?.length || 0 });

        if (error) throw error;

        // Return success indicator
        return { providerId, deleted: true, deletedRows: data?.length || 0 };
      },
      'deleteProvider',
      { providerId }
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
