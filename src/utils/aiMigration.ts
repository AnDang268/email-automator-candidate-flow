/**
 * 🔄 AI Configuration Migration Utility
 * 
 * Helps migrate from legacy localStorage AI config to new database-backed multi-provider system
 */

import { AIConfigService } from '@/services/aiConfigService';
import { AIProviderService, AIProviderConfig } from '@/services/aiProviderService';

export class AIMigrationHelper {
  /**
   * Migrate legacy AI configuration from localStorage to database
   */
  static async migrateLegacyConfig(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔄 Starting AI configuration migration...');

      // Check if legacy config exists
      const legacyConfig = await AIConfigService.getConfig();
      if (!legacyConfig.enabled || !legacyConfig.apiKey) {
        return {
          success: true,
          message: 'No legacy AI configuration found to migrate'
        };
      }

      console.log('📋 Found legacy configuration:', await AIConfigService.getMaskedConfig());

      // Convert legacy config to new Gemini provider config
      const geminiConfig: AIProviderConfig = {
        provider: 'gemini',
        enabled: legacyConfig.enabled,
        apiKey: legacyConfig.apiKey,
        endpoint: legacyConfig.endpoint,
        model: legacyConfig.model,
        temperature: legacyConfig.temperature,
        maxTokens: legacyConfig.maxTokens,
        timeoutMs: legacyConfig.timeout
      };

      // Validate the configuration
      const validation = AIProviderService.validateProviderConfig(geminiConfig);
      if (!validation.isValid) {
        return {
          success: false,
          message: `Invalid legacy configuration: ${validation.errors.join(', ')}`
        };
      }

      // Save to new database system
      await AIProviderService.saveProviderConfig(geminiConfig);
      
      // Set Gemini as active provider
      await AIProviderService.switchActiveProvider('gemini');

      // Clear legacy localStorage config (optional - keep for rollback)
      // AIConfigService.resetConfig();

      console.log('✅ AI configuration migration completed successfully');
      
      return {
        success: true,
        message: 'Successfully migrated AI configuration to new multi-provider system'
      };
    } catch (error) {
      console.error('❌ AI migration failed:', error);
      return {
        success: false,
        message: `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Check if migration is needed
   */
  static async needsMigration(): Promise<boolean> {
    try {
      // Check if legacy config exists and is enabled
      const legacyConfig = await AIConfigService.getConfig();
      if (!legacyConfig.enabled || !legacyConfig.apiKey) {
        return false;
      }

      // Check if new system has any enabled providers
      const systemStatus = await AIProviderService.getSystemStatus();
      return systemStatus.enabledProviders.length === 0;
    } catch (error) {
      console.error('❌ Error checking migration status:', error);
      return false;
    }
  }

  /**
   * Auto-migrate if needed (call this on app startup)
   */
  static async autoMigrate(): Promise<void> {
    try {
      console.log('🔍 Checking AI configuration status...');
      
      // First check if we need old-style migration
      let needsMigration = await this.needsMigration();
      if (needsMigration) {
        console.log('🔄 Auto-migrating legacy AI configuration...');
        const result = await this.migrateLegacyConfig();
        if (result.success) {
          console.log('✅ Auto-migration completed:', result.message);
        } else {
          console.error('❌ Auto-migration failed:', result.message);
        }
      }

      // Also check for newer auto-migration from app_config
      const { AIConfigAutoMigration } = await import('./aiConfigAutoMigration');
      const autoMigrationResult = await AIConfigAutoMigration.checkAndMigrate();
      
      if (autoMigrationResult.migrated) {
        console.log('✅ Auto-migration from app_config completed');
        console.log(`📊 Status: ${autoMigrationResult.providers} providers, active: ${autoMigrationResult.activeProvider || 'none'}`);
      } else if (autoMigrationResult.hasExistingConfig) {
        console.log(`📊 Existing AI configuration found: ${autoMigrationResult.providers} providers, active: ${autoMigrationResult.activeProvider || 'none'}`);
      } else {
        console.log('ℹ️ No existing AI configuration found - user will need to configure providers');
      }
      
    } catch (error) {
      console.error('❌ Auto-migration error:', error);
    }
  }

  /**
   * Get migration status report
   */
  static async getMigrationStatus(): Promise<{
    legacyConfigExists: boolean;
    legacyConfigValid: boolean;
    newSystemConfigured: boolean;
    migrationNeeded: boolean;
    recommendations: string[];
  }> {
    try {
      const legacyConfig = await AIConfigService.getConfig();
      const systemStatus = await AIProviderService.getSystemStatus();

      const legacyConfigExists = legacyConfig.enabled && !!legacyConfig.apiKey;
      const legacyConfigValid = legacyConfigExists && AIConfigService.validateConfig(legacyConfig).isValid;
      const newSystemConfigured = systemStatus.enabledProviders.length > 0;
      const migrationNeeded = legacyConfigExists && !newSystemConfigured;

      const recommendations: string[] = [];
      
      if (migrationNeeded) {
        recommendations.push('Migrate legacy configuration to new multi-provider system');
      }
      
      if (!newSystemConfigured && !legacyConfigExists) {
        recommendations.push('Configure at least one AI provider to enable AI features');
      }
      
      if (newSystemConfigured && legacyConfigExists) {
        recommendations.push('Consider removing legacy configuration after confirming new system works');
      }

      return {
        legacyConfigExists,
        legacyConfigValid,
        newSystemConfigured,
        migrationNeeded,
        recommendations
      };
    } catch (error) {
      console.error('❌ Error getting migration status:', error);
      return {
        legacyConfigExists: false,
        legacyConfigValid: false,
        newSystemConfigured: false,
        migrationNeeded: false,
        recommendations: ['Error checking migration status - please check console']
      };
    }
  }

  /**
   * Rollback migration (restore legacy config)
   */
  static async rollbackMigration(): Promise<{ success: boolean; message: string }> {
    try {
      // This would disable new system and re-enable legacy
      // Implementation depends on specific rollback requirements
      console.log('🔄 Rolling back AI configuration migration...');
      
      // For now, just provide instructions
      return {
        success: true,
        message: 'To rollback: disable all providers in new system and ensure legacy localStorage config is present'
      };
    } catch (error) {
      return {
        success: false,
        message: `Rollback failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
}