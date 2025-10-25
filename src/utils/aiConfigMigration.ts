/**
 * 🔄 AI Configuration Migration Utility
 * 
 * Safely migrates between legacy AIConfigDialog and modern AIProviderManagement systems
 * Ensures no data loss and proper handling of Gemini 1.5 vs 2.0 distinctions
 */

import { configService } from '@/services/configService';
import { AIConfigService, AIProvider as LegacyAIProvider } from '@/services/aiConfigService';
import { AIProviderService, AIProviderConfig } from '@/services/aiProviderService';
import { logger } from '@/utils/logger';

interface MigrationResult {
  success: boolean;
  message: string;
  migratedProviders: number;
  errors: string[];
  warnings: string[];
}

interface LegacyConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
}

export class AIConfigMigrationUtility {
  private static readonly MIGRATION_KEY = 'ai_migration_status';
  private static readonly BACKUP_KEY = 'ai_legacy_backup';

  /**
   * Check if migration is needed
   */
  static async needsMigration(): Promise<boolean> {
    try {
      // Check if already migrated
      const migrationStatus = await configService.getConfig(this.MIGRATION_KEY);
      if (migrationStatus === 'completed') {
        return false;
      }

      // Check if legacy config exists
      const legacyConfig = await this.getLegacyConfig();
      const modernProviders = await AIConfigService.getProvidersList();

      // Need migration if we have legacy config but no modern providers
      return !!legacyConfig && modernProviders.length === 0;
    } catch (error) {
      logger.error('Error checking migration status:', error instanceof Error ? error.message : String(error));
      return false;
    }
  }

  /**
   * Get legacy configuration from various sources
   */
  private static async getLegacyConfig(): Promise<LegacyConfig | null> {
    try {
      // Try to get from AIConfigService (legacy)
      const legacyConfig = await AIConfigService.getConfig();
      if (legacyConfig && legacyConfig.enabled && legacyConfig.apiKey) {
        return {
          enabled: legacyConfig.enabled,
          apiKey: legacyConfig.apiKey,
          endpoint: legacyConfig.endpoint,
          model: legacyConfig.model,
          temperature: legacyConfig.temperature,
          maxTokens: legacyConfig.maxTokens,
          timeout: legacyConfig.timeout
        };
      }

      // Try to get from individual configs in app_config
      const [
        enabled,
        apiKey,
        endpoint,
        model,
        temperature,
        maxTokens,
        timeout
      ] = await Promise.all([
        configService.getConfig('ai.gemini.enabled'),
        configService.getConfig('ai.gemini.api_key'),
        configService.getConfig('ai.gemini.endpoint'),
        configService.getConfig('ai.gemini.model'),
        configService.getConfig('ai.temperature'),
        configService.getConfig('ai.max_tokens'),
        configService.getConfig('ai.timeout')
      ]);

      if (enabled === 'true' && apiKey) {
        return {
          enabled: true,
          apiKey,
          endpoint: endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
          model: model || 'gemini-1.5-flash-latest',
          temperature: parseFloat(temperature || '0.7'),
          maxTokens: parseInt(maxTokens || '2048'),
          timeout: parseInt(timeout || '30000')
        };
      }

      return null;
    } catch (error) {
      logger.error('Error getting legacy config:', error instanceof Error ? error.message : String(error));
      return null;
    }
  }

  /**
   * Create backup of current configuration
   */
  private static async createBackup(): Promise<void> {
    try {
      const [legacyConfig, legacyProviders, modernConfigs] = await Promise.all([
        this.getLegacyConfig(),
        AIConfigService.getProvidersList().catch(() => []),
        AIProviderService.getAllProviderConfigs().catch(() => ({}))
      ]);

      const backup = {
        timestamp: new Date().toISOString(),
        legacyConfig,
        legacyProviders,
        modernConfigs
      };

      await configService.setConfig(this.BACKUP_KEY, JSON.stringify(backup));
      logger.info('AI configuration backup created successfully');
    } catch (error) {
      logger.error('Error creating backup:', error instanceof Error ? error.message : String(error));
      throw new Error('Failed to create configuration backup');
    }
  }

  /**
   * Restore from backup
   */
  static async restoreFromBackup(): Promise<MigrationResult> {
    try {
      const backupString = await configService.getConfig(this.BACKUP_KEY);
      if (!backupString) {
        return {
          success: false,
          message: 'No backup found',
          migratedProviders: 0,
          errors: ['No backup configuration found'],
          warnings: []
        };
      }

      const backup = JSON.parse(backupString);
      
      // Restore legacy providers
      if (backup.legacyProviders && backup.legacyProviders.length > 0) {
        await AIConfigService.saveProvidersList(backup.legacyProviders);
      }

      // Restore modern configs
      if (backup.modernConfigs) {
        for (const [provider, config] of Object.entries(backup.modernConfigs)) {
          try {
            await AIProviderService.saveProviderConfig(config as AIProviderConfig);
          } catch (error) {
            logger.warn(`Failed to restore config for ${provider}:`, error instanceof Error ? error.message : String(error));
          }
        }
      }

      return {
        success: true,
        message: 'Configuration restored from backup successfully',
        migratedProviders: backup.legacyProviders?.length || 0,
        errors: [],
        warnings: []
      };
    } catch (error) {
      logger.error('Error restoring from backup:', error instanceof Error ? error.message : String(error));
      return {
        success: false,
        message: 'Failed to restore from backup',
        migratedProviders: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        warnings: []
      };
    }
  }

  /**
   * Detect model version from model string
   */
  private static detectModelVersion(model: string): string | undefined {
    if (model.includes('2.0')) return '2.0';
    if (model.includes('1.5')) return '1.5';
    if (model.includes('1.0')) return '1.0';
    return undefined;
  }

  /**
   * Generate proper provider ID with version distinction
   */
  private static generateProviderID(provider: string, model: string): string {
    const version = this.detectModelVersion(model);
    const base = `${provider}-${model}`;
    
    // For Gemini, explicitly include version to avoid conflicts
    if (provider === 'google' && version) {
      return `gemini-${version}-${model.split('-').pop()}`;
    }
    
    return base;
  }

  /**
   * Main migration function
   */
  static async migrate(): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      message: '',
      migratedProviders: 0,
      errors: [],
      warnings: []
    };

    try {
      logger.info('Starting AI configuration migration...');

      // Create backup first
      await this.createBackup();
      result.warnings.push('Backup created successfully');

      // Get legacy configuration
      const legacyConfig = await this.getLegacyConfig();
      if (!legacyConfig) {
        result.success = true;
        result.message = 'No legacy configuration found to migrate';
        return result;
      }

      // Check existing providers to avoid duplicates
      const existingProviders = await AIConfigService.getProvidersList();
      const existingModels = new Set(existingProviders.map(p => p.model));

      // Convert legacy config to modern provider format
      const migratedProviders: LegacyAIProvider[] = [];

      // Determine provider and model details
      const isGemini = legacyConfig.endpoint.includes('generativelanguage.googleapis.com');
      const isOpenAI = legacyConfig.endpoint.includes('api.openai.com');
      const isClaude = legacyConfig.endpoint.includes('api.anthropic.com');

      let providerType: string;
      let modelName: string;

      if (isGemini) {
        providerType = 'google';
        modelName = legacyConfig.model || 'gemini-1.5-flash-latest';
      } else if (isOpenAI) {
        providerType = 'openai';
        modelName = legacyConfig.model || 'gpt-3.5-turbo';
      } else if (isClaude) {
        providerType = 'anthropic';
        modelName = legacyConfig.model || 'claude-3-sonnet-20240229';
      } else {
        providerType = 'google'; // Default fallback
        modelName = 'gemini-1.5-flash-latest';
        result.warnings.push('Unknown provider endpoint, defaulting to Gemini');
      }

      const version = this.detectModelVersion(modelName);
      const providerId = this.generateProviderID(providerType, modelName);

      // Only add if not already exists
      if (!existingModels.has(modelName)) {
        const newProvider: LegacyAIProvider = {
          id: providerId,
          name: this.generateProviderName(providerType, modelName, version),
          provider: providerType as 'google' | 'openai' | 'anthropic',
          model: modelName,
          enabled: legacyConfig.enabled,
          apiKey: legacyConfig.apiKey,
          endpoint: legacyConfig.endpoint,
          temperature: legacyConfig.temperature,
          maxTokens: legacyConfig.maxTokens
        };

        migratedProviders.push(newProvider);
        result.migratedProviders++;
      } else {
        result.warnings.push(`Provider ${modelName} already exists, skipping`);
      }

      // Add default templates for other common providers if not exist
      const defaultTemplates = this.getDefaultProviderTemplates();
      for (const template of defaultTemplates) {
        if (!existingModels.has(template.model) && !migratedProviders.find(p => p.model === template.model)) {
          migratedProviders.push({
            ...template,
            enabled: false, // Disabled by default
            apiKey: '' // No API key by default
          });
        }
      }

      // Save migrated providers
      const allProviders = [...existingProviders, ...migratedProviders];
      await AIConfigService.saveProvidersList(allProviders);

      // Set the migrated provider as active if it was enabled
      if (legacyConfig.enabled && migratedProviders.length > 0) {
        await AIConfigService.setActiveProvider(migratedProviders[0].id);
        result.warnings.push(`Set ${migratedProviders[0].name} as active provider`);
      }

      // Also save to modern system for compatibility
      for (const provider of migratedProviders) {
        if (provider.enabled) {
          try {
            const modernConfig: AIProviderConfig = {
              provider: provider.provider as any,
              enabled: provider.enabled,
              apiKey: provider.apiKey || '',
              endpoint: provider.endpoint || '',
              model: provider.model,
              temperature: provider.temperature || 0.7,
              maxTokens: provider.maxTokens || 4096,
              timeoutMs: 30000 // Default 30 seconds
            };
            
            await AIProviderService.saveProviderConfig(modernConfig);
          } catch (error) {
            result.warnings.push(`Failed to save modern config for ${provider.name}: ${error}`);
          }
        }
      }

      // Mark migration as completed
      await configService.setConfig(this.MIGRATION_KEY, 'completed');
      await configService.setConfig('ai_migration_date', new Date().toISOString());

      result.success = true;
      result.message = `Successfully migrated ${result.migratedProviders} provider(s)`;
      
      logger.info(`AI configuration migration completed successfully. Migrated ${result.migratedProviders} providers with ${result.warnings.length} warnings.`);

    } catch (error) {
      logger.error('AI configuration migration failed:', error instanceof Error ? error.message : String(error));
      result.success = false;
      result.message = 'Migration failed';
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');

      // Attempt to restore from backup on failure
      try {
        const restoreResult = await this.restoreFromBackup();
        if (restoreResult.success) {
          result.warnings.push('Configuration restored from backup after migration failure');
        }
      } catch (restoreError) {
        result.errors.push('Failed to restore backup after migration error');
      }
    }

    return result;
  }

  /**
   * Generate human-readable provider name
   */
  private static generateProviderName(provider: string, model: string, version?: string): string {
    switch (provider) {
      case 'google':
        if (version) {
          return `Gemini ${version} ${model.includes('pro') ? 'Pro' : 'Flash'}`;
        }
        return `Gemini ${model.includes('pro') ? 'Pro' : 'Flash'}`;
      case 'openai':
        return `OpenAI ${model.toUpperCase()}`;
      case 'anthropic':
        return `Claude ${model.split('-')[1]} ${model.split('-')[2] || ''}`.trim();
      default:
        return `${provider} ${model}`;
    }
  }

  /**
   * Get default provider templates
   */
  private static getDefaultProviderTemplates(): Omit<LegacyAIProvider, 'enabled' | 'apiKey'>[] {
    return [
      {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        provider: 'google',
        model: 'gemini-1.5-flash-latest',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
        temperature: 0.7,
        maxTokens: 8192
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        provider: 'google',
        model: 'gemini-1.5-pro-latest',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent',
        temperature: 0.7,
        maxTokens: 8192
      },
      {
        id: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash (Experimental)',
        provider: 'google',
        model: 'gemini-2.0-flash-exp',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent',
        temperature: 0.7,
        maxTokens: 8192
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4O Mini',
        provider: 'openai',
        model: 'gpt-4o-mini',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        temperature: 0.7,
        maxTokens: 4096
      },
      {
        id: 'claude-3.5-sonnet',
        name: 'Claude 3.5 Sonnet',
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        endpoint: 'https://api.anthropic.com/v1/messages',
        temperature: 0.7,
        maxTokens: 4096
      }
    ];
  }

  /**
   * Get migration status
   */
  static async getMigrationStatus(): Promise<{
    completed: boolean;
    date?: string;
    hasBackup: boolean;
  }> {
    try {
      const [status, date, backup] = await Promise.all([
        configService.getConfig(this.MIGRATION_KEY),
        configService.getConfig('ai_migration_date'),
        configService.getConfig(this.BACKUP_KEY)
      ]);

      return {
        completed: status === 'completed',
        date: date || undefined,
        hasBackup: !!backup
      };
    } catch (error) {
      logger.error('Error getting migration status:', error instanceof Error ? error.message : String(error));
      return {
        completed: false,
        hasBackup: false
      };
    }
  }

  /**
   * Reset migration status (for testing)
   */
  static async resetMigrationStatus(): Promise<void> {
    try {
      await Promise.all([
        configService.deleteConfig(this.MIGRATION_KEY),
        configService.deleteConfig('ai_migration_date')
      ]);
      logger.info('Migration status reset successfully');
    } catch (error) {
      logger.error('Error resetting migration status:', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }
}

export default AIConfigMigrationUtility;