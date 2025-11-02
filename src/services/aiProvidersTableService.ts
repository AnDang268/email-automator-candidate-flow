/**
 * AI Providers Table Service
 * 
 * Service for managing AI providers using dedicated ai_providers table
 * Replaces scattered app_config pattern with clean table-based approach
 * 
 * Table: ai_providers
 * - 1 provider = 1 row
 * - All fields in columns (not key-value pairs)
 * - Standard SQL CRUD operations
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/interfaces';

export interface AIProvider {
  id: string;                                 // Provider ID: 'gemini', 'openai', 'claude'
  provider_type: 'google' | 'openai' | 'anthropic' | 'custom';
  name: string;                               // Display name
  description?: string;
  api_key?: string;                           // Encrypted API key
  endpoint?: string;                          // Custom API endpoint
  model: string;                              // Model name
  temperature?: number;                       // 0.0 - 2.0
  max_tokens?: number;                        // Max tokens per request
  enabled: boolean;                           // Provider enabled/disabled
  is_active: boolean;                         // Currently active provider
  priority?: number;                          // Display order
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreateProviderInput {
  id: string;
  provider_type: 'google' | 'openai' | 'anthropic' | 'custom';
  name: string;
  description?: string;
  api_key: string;
  endpoint?: string;
  model: string;
  temperature?: number;
  max_tokens?: number;
  enabled?: boolean;
  priority?: number;
}

export interface UpdateProviderInput {
  name?: string;
  description?: string;
  api_key?: string;
  endpoint?: string;
  model?: string;
  temperature?: number;
  max_tokens?: number;
  enabled?: boolean;
  priority?: number;
}

export class AIProvidersTableService extends BaseService {
  constructor() {
    super('AIProvidersTableService');
  }

  /**
   * Get all AI providers
   */
  async getProviders(): Promise<ServiceResult<AIProvider[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .select('*')
          .order('priority', { ascending: true })
          .order('id', { ascending: true });

        if (error) throw error;

        return data || [];
      },
      'getProviders'
    );
  }

  /**
   * Get active provider
   */
  async getActiveProvider(): Promise<ServiceResult<AIProvider | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .select('*')
          .eq('is_active', true)
          .single();

        if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows

        return data || null;
      },
      'getActiveProvider'
    );
  }

  /**
   * Get provider by ID
   */
  async getProvider(providerId: string): Promise<ServiceResult<AIProvider | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .select('*')
          .eq('id', providerId)
          .single();

        if (error && error.code !== 'PGRST116') throw error;

        return data || null;
      },
      'getProvider',
      { providerId }
    );
  }

  /**
   * Create new AI provider
   */
  async createProvider(input: CreateProviderInput): Promise<ServiceResult<AIProvider>> {
    return this.execute(
      async () => {
        // Validate provider ID format
        if (!/^[a-z0-9][a-z0-9_-]*[a-z0-9]$/.test(input.id) && input.id.length < 2) {
          throw new Error('Provider ID must be at least 2 characters, start/end with alphanumeric, use only lowercase letters, numbers, hyphens, underscores');
        }

        // Check if provider already exists
        const { data: existing } = await supabase
          .from('ai_providers')
          .select('id')
          .eq('id', input.id)
          .single();

        if (existing) {
          throw new Error(`Provider with ID '${input.id}' already exists`);
        }

        // Insert provider
        const { data, error } = await supabase
          .from('ai_providers')
          .insert({
            id: input.id,
            provider_type: input.provider_type,
            name: input.name,
            description: input.description,
            api_key: input.api_key,
            endpoint: input.endpoint,
            model: input.model,
            temperature: input.temperature ?? 0.7,
            max_tokens: input.max_tokens ?? 2000,
            enabled: input.enabled ?? true,
            is_active: false, // New providers not active by default
            priority: input.priority ?? 100
          })
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'createProvider',
      { providerId: input.id }
    );
  }

  /**
   * Update provider
   */
  async updateProvider(providerId: string, updates: UpdateProviderInput): Promise<ServiceResult<AIProvider>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .update(updates)
          .eq('id', providerId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'updateProvider',
      { providerId, updates }
    );
  }

  /**
   * Toggle provider enabled status
   */
  async toggleProvider(providerId: string, enabled: boolean): Promise<ServiceResult<AIProvider>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .update({ enabled })
          .eq('id', providerId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'toggleProvider',
      { providerId, enabled }
    );
  }

  /**
   * Set active provider (deactivates all others)
   */
  async setActiveProvider(providerId: string): Promise<ServiceResult<AIProvider>> {
    return this.execute(
      async () => {
        // Verify provider exists and is enabled
        const { data: provider, error: fetchError } = await supabase
          .from('ai_providers')
          .select('*')
          .eq('id', providerId)
          .single();

        if (fetchError) throw fetchError;
        if (!provider) throw new Error(`Provider '${providerId}' not found`);
        if (!provider.enabled) throw new Error(`Provider '${providerId}' is disabled`);

        // Deactivate all providers first
        const { error: deactivateError } = await supabase
          .from('ai_providers')
          .update({ is_active: false })
          .neq('id', providerId);

        if (deactivateError) throw deactivateError;

        // Activate target provider
        const { data, error } = await supabase
          .from('ai_providers')
          .update({ is_active: true })
          .eq('id', providerId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'setActiveProvider',
      { providerId }
    );
  }

  /**
   * Delete provider
   */
  async deleteProvider(providerId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        // Check if provider is active
        const { data: provider } = await supabase
          .from('ai_providers')
          .select('is_active')
          .eq('id', providerId)
          .single();

        if (provider?.is_active) {
          throw new Error('Cannot delete active provider. Please activate another provider first.');
        }

        // Delete provider
        const { error } = await supabase
          .from('ai_providers')
          .delete()
          .eq('id', providerId);

        if (error) throw error;

        return undefined;
      },
      'deleteProvider',
      { providerId }
    );
  }

  /**
   * Update provider priority
   */
  async updatePriority(providerId: string, priority: number): Promise<ServiceResult<AIProvider>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('ai_providers')
          .update({ priority })
          .eq('id', providerId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'updatePriority',
      { providerId, priority }
    );
  }

  /**
   * Test provider connection (placeholder - implement based on provider type)
   */
  async testConnection(providerId: string): Promise<ServiceResult<{ success: boolean; message: string }>> {
    return this.execute(
      async () => {
        const { data: provider } = await supabase
          .from('ai_providers')
          .select('*')
          .eq('id', providerId)
          .single();

        if (!provider) throw new Error(`Provider '${providerId}' not found`);
        if (!provider.api_key) throw new Error('API key not configured');

        // TODO: Implement actual API test calls based on provider_type
        return {
          success: true,
          message: 'Connection test not implemented yet'
        };
      },
      'testConnection',
      { providerId }
    );
  }
}

// Export singleton instance
export const aiProvidersTableService = new AIProvidersTableService();
