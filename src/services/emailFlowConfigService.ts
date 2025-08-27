/**
 * 🔧 Email Flow Configuration Service
 * 
 * Service quản lý cấu hình email flow:
 * - Bật/tắt n8n flow
 * - Bật/tắt direct Supabase email
 * - Cấu hình webhook URLs
 * - AI settings
 */

import { BaseService } from './core/BaseService';
import { ServiceResult } from './core/interfaces';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface EmailFlowConfig {
  id: string;
  
  // N8n Configuration
  useN8nFlow: boolean;
  n8nWebhookUrl: string | null;
  n8nApiKey: string | null;
  n8nWorkflowIds: {
    interview: string | null;
    offer: string | null;
    rejection: string | null;
    custom: string | null;
  };
  
  // Direct Email Configuration
  useSupabaseEmail: boolean;
  defaultEmailConfigId: string | null;
  
  // AI Configuration
  enableAIGeneration: boolean;
  aiProvider: 'gemini' | 'openai' | 'claude';
  aiSettings: {
    maxTokens: number;
    temperature: number;
    defaultTone: 'formal' | 'friendly' | 'professional' | 'casual';
    defaultLanguage: 'vi' | 'en';
  };
  
  // General Settings
  maxRecipientsPerEmail: number;
  allowScheduling: boolean;
  enableEmailTracking: boolean;
  autoSaveTemplates: boolean;
  
  // Security & Compliance
  requireApproval: boolean;
  approverEmails: string[];
  enableAuditLog: boolean;
  
  // Metadata
  isActive: boolean;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailFlowConfigInsert {
  useN8nFlow?: boolean;
  n8nWebhookUrl?: string | null;
  n8nApiKey?: string | null;
  n8nWorkflowIds?: {
    interview?: string | null;
    offer?: string | null;
    rejection?: string | null;
    custom?: string | null;
  };
  useSupabaseEmail?: boolean;
  defaultEmailConfigId?: string | null;
  enableAIGeneration?: boolean;
  aiProvider?: 'gemini' | 'openai' | 'claude';
  aiSettings?: {
    maxTokens?: number;
    temperature?: number;
    defaultTone?: 'formal' | 'friendly' | 'professional' | 'casual';
    defaultLanguage?: 'vi' | 'en';
  };
  maxRecipientsPerEmail?: number;
  allowScheduling?: boolean;
  enableEmailTracking?: boolean;
  autoSaveTemplates?: boolean;
  requireApproval?: boolean;
  approverEmails?: string[];
  enableAuditLog?: boolean;
  isActive?: boolean;
}

export interface N8nWebhookTestResult {
  success: boolean;
  responseTime: number;
  statusCode: number;
  response: Record<string, unknown>;
  error?: string;
}

/**
 * Email Flow Configuration Service
 */
export class EmailFlowConfigService extends BaseService {
  private static readonly CONFIG_KEY = 'email_flow_config';
  private static readonly DEFAULT_CONFIG: Partial<EmailFlowConfigInsert> = {
    useN8nFlow: false,
    useSupabaseEmail: true,
    enableAIGeneration: true,
    aiProvider: 'gemini',
    aiSettings: {
      maxTokens: 2000,
      temperature: 0.7,
      defaultTone: 'professional',
      defaultLanguage: 'vi'
    },
    maxRecipientsPerEmail: 50,
    allowScheduling: true,
    enableEmailTracking: true,
    autoSaveTemplates: true,
    requireApproval: false,
    approverEmails: [],
    enableAuditLog: true,
    isActive: true
  };

  constructor() {
    super('EmailFlowConfigService');
  }

  /**
   * Get current email flow configuration
   */
  async getConfig(): Promise<ServiceResult<EmailFlowConfig | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('email_flow_config')
          .select('*')
          .eq('is_active', true)
          .single();

        if (error && error.code !== 'PGRST116') throw error;
        
        // If no config exists, create default
        if (!data) {
          const defaultResult = await this.createDefaultConfig();
          if (defaultResult.success) {
            return defaultResult.data;
          }
        }
        
        return data;
      },
      'getConfig'
    );
  }

  /**
   * Update email flow configuration
   */
  async updateConfig(updates: Partial<EmailFlowConfigInsert>): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const { user } = await supabase.auth.getUser();
        const userId = user?.user?.id;

        // Get existing config
        const existingResult = await this.getConfig();
        
        let result;
        if (existingResult.success && existingResult.data) {
          // Update existing config
          const { data, error } = await supabase
            .from('email_flow_config')
            .update({
              ...updates,
              updatedBy: userId,
              updatedAt: new Date().toISOString()
            })
            .eq('id', existingResult.data.id)
            .select()
            .single();

          if (error) throw error;
          result = data;
        } else {
          // Create new config
          const { data, error } = await supabase
            .from('email_flow_config')
            .insert({
              ...this.DEFAULT_CONFIG,
              ...updates,
              createdBy: userId,
              updatedBy: userId,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })
            .select()
            .single();

          if (error) throw error;
          result = data;
        }

        // Log configuration change
        await this.logConfigChange('UPDATE_CONFIG', updates, userId);

        return result;
      },
      'updateConfig'
    );
  }

  /**
   * Test N8n webhook connection
   */
  async testN8nWebhook(webhookUrl: string): Promise<ServiceResult<N8nWebhookTestResult>> {
    return this.execute(
      async () => {
        const startTime = Date.now();
        
        try {
          const testPayload = {
            test: true,
            timestamp: new Date().toISOString(),
            from: 'EmailFlowConfigService'
          };

          const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'EmailFlowConfigService/1.0'
            },
            body: JSON.stringify(testPayload),
            signal: AbortSignal.timeout(10000) // 10 second timeout
          });

          const responseTime = Date.now() - startTime;
          const responseData = await response.json().catch(() => ({}));

          return {
            success: response.ok,
            responseTime,
            statusCode: response.status,
            response: responseData,
            error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`
          };
        } catch (error) {
          const responseTime = Date.now() - startTime;
          
          return {
            success: false,
            responseTime,
            statusCode: 0,
            response: null,
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      'testN8nWebhook',
      { webhookUrl }
    );
  }

  /**
   * Get email sending method based on config
   */
  async getSendingMethod(): Promise<ServiceResult<'n8n' | 'supabase' | 'both' | 'none'>> {
    return this.execute(
      async () => {
        const configResult = await this.getConfig();
        
        if (!configResult.success || !configResult.data) {
          return 'supabase'; // Default fallback
        }

        const config = configResult.data;
        
        if (config.useN8nFlow && config.useSupabaseEmail) {
          return 'both';
        } else if (config.useN8nFlow) {
          return 'n8n';
        } else if (config.useSupabaseEmail) {
          return 'supabase';
        } else {
          return 'none';
        }
      },
      'getSendingMethod'
    );
  }

  /**
   * Check if AI generation is enabled
   */
  async isAIGenerationEnabled(): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const configResult = await this.getConfig();
        return configResult.data?.enableAIGeneration ?? true;
      },
      'isAIGenerationEnabled'
    );
  }

  /**
   * Get AI settings
   */
  async getAISettings(): Promise<ServiceResult<EmailFlowConfig['aiSettings']>> {
    return this.execute(
      async () => {
        const configResult = await this.getConfig();
        return configResult.data?.aiSettings ?? this.DEFAULT_CONFIG.aiSettings!;
      },
      'getAISettings'
    );
  }

  /**
   * Toggle n8n flow
   */
  async toggleN8nFlow(enabled: boolean): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const result = await this.updateConfig({ useN8nFlow: enabled });
        
        if (result.success) {
          logger.info(`N8n flow ${enabled ? 'enabled' : 'disabled'}`, 'EmailFlowConfigService');
        }
        
        return result.data!;
      },
      'toggleN8nFlow',
      { enabled }
    );
  }

  /**
   * Toggle Supabase email
   */
  async toggleSupabaseEmail(enabled: boolean): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const result = await this.updateConfig({ useSupabaseEmail: enabled });
        
        if (result.success) {
          logger.info(`Supabase email ${enabled ? 'enabled' : 'disabled'}`, 'EmailFlowConfigService');
        }
        
        return result.data!;
      },
      'toggleSupabaseEmail',
      { enabled }
    );
  }

  /**
   * Toggle AI generation
   */
  async toggleAIGeneration(enabled: boolean): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const result = await this.updateConfig({ enableAIGeneration: enabled });
        
        if (result.success) {
          logger.info(`AI generation ${enabled ? 'enabled' : 'disabled'}`, 'EmailFlowConfigService');
        }
        
        return result.data!;
      },
      'toggleAIGeneration',
      { enabled }
    );
  }

  /**
   * Get configuration for Smart Email Composer
   */
  async getComposerConfig(): Promise<ServiceResult<{
    useN8nFlow: boolean;
    n8nWebhookUrl?: string;
    useSupabaseEmail: boolean;
    allowScheduling: boolean;
    enableAIGeneration: boolean;
    maxRecipients: number;
  }>> {
    return this.execute(
      async () => {
        const configResult = await this.getConfig();
        const config = configResult.data;

        return {
          useN8nFlow: config?.useN8nFlow ?? false,
          n8nWebhookUrl: config?.n8nWebhookUrl ?? undefined,
          useSupabaseEmail: config?.useSupabaseEmail ?? true,
          allowScheduling: config?.allowScheduling ?? true,
          enableAIGeneration: config?.enableAIGeneration ?? true,
          maxRecipients: config?.maxRecipientsPerEmail ?? 50
        };
      },
      'getComposerConfig'
    );
  }

  /**
   * Validate configuration
   */
  async validateConfig(config: Partial<EmailFlowConfigInsert>): Promise<ServiceResult<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }>> {
    return this.execute(
      async () => {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Validate N8n configuration
        if (config.useN8nFlow) {
          if (!config.n8nWebhookUrl) {
            errors.push('N8n webhook URL is required when N8n flow is enabled');
          } else if (!this.isValidUrl(config.n8nWebhookUrl)) {
            errors.push('N8n webhook URL is not valid');
          }
        }

        // Validate email configuration
        if (!config.useN8nFlow && !config.useSupabaseEmail) {
          errors.push('At least one sending method (N8n or Supabase) must be enabled');
        }

        // Validate AI settings
        if (config.enableAIGeneration && config.aiSettings) {
          if (config.aiSettings.maxTokens && config.aiSettings.maxTokens > 4000) {
            warnings.push('High token count may result in slower AI generation');
          }
          
          if (config.aiSettings.temperature && (config.aiSettings.temperature < 0 || config.aiSettings.temperature > 1)) {
            errors.push('AI temperature must be between 0 and 1');
          }
        }

        // Validate recipient limits
        if (config.maxRecipientsPerEmail && config.maxRecipientsPerEmail > 100) {
          warnings.push('High recipient limit may affect email delivery rates');
        }

        // Validate approver emails
        if (config.requireApproval && config.approverEmails) {
          for (const email of config.approverEmails) {
            if (!this.isValidEmail(email)) {
              errors.push(`Invalid approver email: ${email}`);
            }
          }
        }

        return {
          isValid: errors.length === 0,
          errors,
          warnings
        };
      },
      'validateConfig'
    );
  }

  /**
   * Create default configuration
   */
  private async createDefaultConfig(): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const { user } = await supabase.auth.getUser();
        const userId = user?.user?.id;

        const { data, error } = await supabase
          .from('email_flow_config')
          .insert({
            ...this.DEFAULT_CONFIG,
            createdBy: userId,
            updatedBy: userId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          })
          .select()
          .single();

        if (error) throw error;

        await this.logConfigChange('CREATE_DEFAULT_CONFIG', this.DEFAULT_CONFIG, userId);

        return data;
      },
      'createDefaultConfig'
    );
  }

  /**
   * Log configuration changes
   */
  private async logConfigChange(
    action: string, 
    changes: Record<string, unknown>, 
    userId: string | undefined
  ): Promise<void> {
    try {
      await supabase
        .from('email_config_audit_log')
        .insert({
          action,
          changes: JSON.stringify(changes),
          userId,
          timestamp: new Date().toISOString(),
          ipAddress: null, // Could be populated if available
          userAgent: navigator?.userAgent || null
        });
    } catch (error) {
      logger.warn('Failed to log config change', 'EmailFlowConfigService', { error });
    }
  }

  /**
   * Utility methods
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * Export configuration
   */
  async exportConfig(): Promise<ServiceResult<string>> {
    return this.execute(
      async () => {
        const configResult = await this.getConfig();
        
        if (!configResult.success || !configResult.data) {
          throw new Error('No configuration found to export');
        }

        // Remove sensitive data for export
        const exportData = { ...configResult.data };
        const exportDataCopy = { ...exportData } as Record<string, unknown>;
        delete exportDataCopy.n8nApiKey;
        delete exportDataCopy.id;
        delete exportDataCopy.createdBy;
        delete exportDataCopy.updatedBy;
        delete exportDataCopy.createdAt;
        delete exportDataCopy.updatedAt;
        
        return JSON.stringify(exportDataCopy, null, 2);
      },
      'exportConfig'
    );
  }

  /**
   * Import configuration
   */
  async importConfig(configJson: string): Promise<ServiceResult<EmailFlowConfig>> {
    return this.execute(
      async () => {
        const importData = JSON.parse(configJson);
        
        // Validate imported data
        const validationResult = await this.validateConfig(importData);
        
        if (!validationResult.success || !validationResult.data!.isValid) {
          throw new Error(`Invalid configuration: ${validationResult.data!.errors.join(', ')}`);
        }

        // Update configuration
        return await this.updateConfig(importData);
      },
      'importConfig'
    );
  }
}

// Export singleton instance
export const emailFlowConfigService = new EmailFlowConfigService();