/**
 * Unified Configuration Service
 * Provides unified access to app_config table with backward compatibility
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { configAuditService } from './configAuditService';

export interface ConfigValue {
  key: string;
  value?: string;
  encrypted_value?: string;
  description?: string;
  category: string;
  data_type: 'string' | 'number' | 'boolean' | 'json';
  is_encrypted: boolean;
  is_public: boolean;
  is_active: boolean;
}

export interface EmailConfig {
  config_name: string;
  email_method: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  smtp_from_email?: string;
  smtp_from_name?: string;
  smtp_use_tls?: boolean;
  smtp_use_ssl?: boolean;
  max_emails_per_hour?: number;
  max_emails_per_day?: number;
  support_html?: boolean;
  support_plaintext?: boolean;
  description?: string;
}

export interface WebhookConfig {
  name: string;
  url: string;
  secret_key?: string;
  is_active: boolean;
}

class ConfigService {
  /**
   * Get a single configuration value
   */
  async getConfig(key: string, defaultValue?: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('value, encrypted_value')
        .eq('key', key)
        .eq('is_active', true)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // Not found
          return defaultValue || null;
        }
        throw error;
      }

      return data.value || data.encrypted_value || defaultValue || null;
    } catch (error) {
      logger.error('Error getting config:', { key, error });
      return defaultValue || null;
    }
  }

  /**
   * Get multiple configuration values by category
   */
  async getConfigsByCategory(category: string): Promise<ConfigValue[]> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('*')
        .eq('category', category)
        .eq('is_active', true)
        .order('key');

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Error getting configs by category:', { category, error });
      return [];
    }
  }

  /**
   * Get all public configurations (for client-side use)
   */
  async getPublicConfigs(): Promise<Record<string, string>> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('key, value')
        .eq('is_public', true)
        .eq('is_active', true);

      if (error) throw error;

      const configs: Record<string, string> = {};
      data?.forEach(config => {
        if (config.value) {
          configs[config.key] = config.value;
        }
      });

      return configs;
    } catch (error) {
      logger.error('Error getting public configs:', error);
      return {};
    }
  }

  /**
   * Set a configuration value with audit tracking
   */
  async setConfig(
    key: string, 
    value: string, 
    options: {
      description?: string;
      category?: string;
      data_type?: 'string' | 'number' | 'boolean' | 'json';
      is_encrypted?: boolean;
      is_public?: boolean;
      changed_by?: string;
      change_reason?: string;
    } = {}
  ): Promise<boolean> {
    try {
      // Get old value for audit trail
      const oldValue = await this.getConfig(key);

      const configData = {
        key,
        [options.is_encrypted ? 'encrypted_value' : 'value']: value,
        description: options.description,
        category: options.category || 'general',
        data_type: options.data_type || 'string',
        is_encrypted: options.is_encrypted || false,
        is_public: options.is_public || false,
        is_active: true,
        updated_at: new Date().toISOString(),
        updated_by: options.changed_by || 'system',
        change_reason: options.change_reason
      };

      const { error } = await supabase
        .from('app_config')
        .upsert(configData, { onConflict: 'key' });

      if (error) throw error;

      // Log the change for audit trail
      await configAuditService.logConfigChange(
        key,
        options.is_encrypted ? '[ENCRYPTED]' : value,
        oldValue,
        options.changed_by || 'system',
        options.change_reason
      );

      logger.info('Config updated with audit:', { key, changed_by: options.changed_by });
      return true;
    } catch (error) {
      logger.error('Error setting config:', { key, error });
      return false;
    }
  }

  /**
   * Get email configuration (backward compatibility)
   */
  async getEmailConfig(configName: string): Promise<EmailConfig | null> {
    try {
      // Try to get from function first (new system)
      const { data: functionData, error: functionError } = await supabase
        .rpc('get_email_config', { config_name_param: configName });

      if (!functionError && functionData) {
        return functionData as EmailConfig;
      }

      // Old table no longer exists, return null
      console.warn('email_configs table no longer exists, all data migrated to app_config');
      return null;

      if (error) {
        if (error.code === 'PGRST116') { // Not found
          return null;
        }
        throw error;
      }

      return data;
    } catch (error) {
      logger.error('Error getting email config:', { configName, error });
      return null;
    }
  }

  /**
   * Get all active email configurations
   */
  async getEmailConfigs(): Promise<EmailConfig[]> {
    try {
      // Try to get from app_config first
      const { data: appConfigData } = await supabase
        .from('app_config')
        .select('key, value')
        .like('key', 'email.config.%')
        .not('key', 'like', '%.password')
        .eq('is_active', true);

      if (appConfigData && appConfigData.length > 0) {
        return appConfigData.map(config => {
          const parsed = JSON.parse(config.value || '{}');
          return parsed as EmailConfig;
        });
      }

      // Old table no longer exists, return empty array
      console.warn('email_configs table no longer exists, all data migrated to app_config');
      return [];

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Error getting email configs:', error);
      return [];
    }
  }

  /**
   * Get webhook configuration (backward compatibility)
   */
  async getWebhookConfig(webhookName: string): Promise<WebhookConfig | null> {
    try {
      // Try to get from function first (new system)
      const { data: functionData, error: functionError } = await supabase
        .rpc('get_webhook_config', { webhook_name_param: webhookName });

      if (!functionError && functionData) {
        return {
          name: webhookName,
          url: functionData.url,
          secret_key: functionData.secret_key,
          is_active: true
        };
      }

      // Fallback to direct table query (old system)
      const { data, error } = await supabase
        .from('webhook_config')
        .select('*')
        .eq('name', webhookName)
        .eq('is_active', true)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // Not found
          return null;
        }
        throw error;
      }

      return {
        name: data.name,
        url: data.url,
        secret_key: data.secret_key,
        is_active: data.is_active
      };
    } catch (error) {
      logger.error('Error getting webhook config:', { webhookName, error });
      return null;
    }
  }

  /**
   * Get all webhook configurations
   */
  async getWebhookConfigs(): Promise<WebhookConfig[]> {
    try {
      // Try to get from app_config first
      const { data: appConfigData } = await supabase
        .from('app_config')
        .select('key, value')
        .like('key', 'webhook.%.url')
        .eq('is_active', true);

      if (appConfigData && appConfigData.length > 0) {
        const webhooks: WebhookConfig[] = [];
        
        for (const config of appConfigData) {
          const name = config.key.replace('webhook.', '').replace('.url', '');
          const secretKey = await this.getConfig(`webhook.${name}.secret_key`);
          
          webhooks.push({
            name: name.replace('_', ' '),
            url: config.value || '',
            secret_key: secretKey || undefined,
            is_active: true
          });
        }
        
        return webhooks;
      }

      // Fallback to old table
      const { data, error } = await supabase
        .from('webhook_config')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      return (data || []).map(webhook => ({
        name: webhook.name,
        url: webhook.url,
        secret_key: webhook.secret_key,
        is_active: webhook.is_active
      }));
    } catch (error) {
      logger.error('Error getting webhook configs:', error);
      return [];
    }
  }

  /**
   * Get Supabase configuration
   */
  async getSupabaseConfig(): Promise<{
    url: string;
    anonKey: string;
    projectRef: string;
  }> {
    try {
      const [url, anonKey, projectRef] = await Promise.all([
        this.getConfig('supabase.url', import.meta.env.VITE_SUPABASE_URL),
        this.getConfig('supabase.anon_key', import.meta.env.VITE_SUPABASE_ANON_KEY),
        this.getConfig('supabase.project_ref', 'gfsokdunlgahmjdarwaf')
      ]);

      return {
        url: url || import.meta.env.VITE_SUPABASE_URL,
        anonKey: anonKey || import.meta.env.VITE_SUPABASE_ANON_KEY,
        projectRef: projectRef || 'gfsokdunlgahmjdarwaf'
      };
    } catch (error) {
      logger.error('Error getting Supabase config:', error);
      
      // Fallback to environment variables
      return {
        url: import.meta.env.VITE_SUPABASE_URL,
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        projectRef: 'gfsokdunlgahmjdarwaf'
      };
    }
  }

  /**
   * Delete a configuration
   */
  async deleteConfig(key: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('app_config')
        .update({ is_active: false })
        .eq('key', key);

      if (error) throw error;
      return true;
    } catch (error) {
      logger.error('Error deleting config:', { key, error });
      return false;
    }
  }

  /**
   * Check if migration is needed
   */
  async needsMigration(): Promise<boolean> {
    try {
      // Old tables have been removed, migration is complete
      return false;
    } catch (error) {
      logger.error('Error checking migration status:', error);
      return false;
    }
  }
}

export const configService = new ConfigService();
export default configService;