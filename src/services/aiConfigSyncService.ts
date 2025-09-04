/**
 * 🔄 AI Configuration Sync Service
 * 
 * Synchronizes between legacy AIConfigService (localStorage) 
 * and new enhancedAIProviderService (database)
 */

import { AIConfig, AIConfigService } from '@/services/aiConfigService';
import { enhancedAIProviderService, AIProviderConfig } from '@/services/enhancedAIProviderService';
import { logger } from '@/utils/logger';

export class AIConfigSyncService {
  private static readonly SYNCED_PROVIDER_ID = 'legacy-gemini-config';
  
  /**
   * Sync localStorage AI config to database provider
   */
  static async syncConfigToProvider(config: AIConfig): Promise<void> {
    try {
      logger.info('🔄 Syncing AI config to provider database...');
      
      // Security: Input validation
      if (!config || typeof config !== 'object') {
        logger.error('Invalid config object provided');
        return;
      }
      
      if (!config.enabled || !config.apiKey || typeof config.apiKey !== 'string') {
        // If disabled or no API key, remove from database
        await this.removeLegacyProvider();
        return;
      }

      // Security: Validate API key format (basic check)
      if (config.apiKey.length < 10 || config.apiKey.length > 500) {
        logger.error('API key length validation failed');
        throw new Error('Invalid API key format');
      }

      // Security: Validate endpoint URL
      if (config.endpoint && typeof config.endpoint === 'string') {
        try {
          const url = new URL(config.endpoint);
          if (!['https:', 'http:'].includes(url.protocol)) {
            throw new Error('Invalid protocol');
          }
        } catch (error) {
          logger.error('Invalid endpoint URL provided');
          throw new Error('Invalid endpoint URL format');
        }
      }

      // Security: Sanitize string values
      const sanitizedConfig = {
        ...config,
        apiKey: config.apiKey.trim(),
        endpoint: config.endpoint?.trim(),
        model: config.model?.trim()
      };

      // Create provider config from AI config (using sanitized values)
      const providerConfig: Omit<AIProviderConfig, 'created_at' | 'updated_at'> = {
        id: this.SYNCED_PROVIDER_ID,
        provider_type: 'gemini',
        name: 'Gemini (Legacy Config)',
        description: 'Synced from legacy AI configuration dialog',
        is_enabled: sanitizedConfig.enabled,
        is_primary: true, // Make it primary since it's the main config
        api_key: sanitizedConfig.apiKey,
        api_endpoint: sanitizedConfig.endpoint,
        model_name: sanitizedConfig.model,
        max_tokens: Math.max(1, Math.min(32000, sanitizedConfig.maxTokens || 8192)), // Bound check
        temperature: Math.max(0, Math.min(2, sanitizedConfig.temperature || 0.1)), // Bound check
        settings: {
          timeout: Math.max(1000, Math.min(300000, sanitizedConfig.timeout || 30000)), // Bound check
          legacy_sync: true
        },
        features_supported: [
          'text_generation',
          'cv_parsing', 
          'email_composition',
          'sharelink_processing'
        ],
        rate_limit: {
          requests_per_minute: 60,
          requests_per_day: 1440
        }
      };

      // Check if provider already exists
      const existingProviders = await enhancedAIProviderService.getAllProviders();
      const existingProvider = existingProviders.find(p => p.id === this.SYNCED_PROVIDER_ID);

      if (existingProvider) {
        // Update existing provider
        await enhancedAIProviderService.saveProvider(providerConfig);
        logger.info('✅ Updated existing legacy provider in database');
      } else {
        // Create new provider
        await enhancedAIProviderService.saveProvider(providerConfig);
        logger.info('✅ Created new legacy provider in database');
      }

      // Set as primary provider
      await enhancedAIProviderService.setPrimaryProvider(this.SYNCED_PROVIDER_ID);
      
    } catch (error) {
      logger.error('❌ Failed to sync AI config to provider:', error);
      // Don't throw - sync is optional, shouldn't break main flow
    }
  }

  /**
   * Sync provider config back to localStorage (for reverse sync)
   */
  static async syncProviderToConfig(providerId: string): Promise<void> {
    try {
      logger.info('🔄 Syncing provider to AI config...');
      
      // Security: Input validation
      if (!providerId || typeof providerId !== 'string' || providerId.trim().length === 0) {
        logger.error('Invalid providerId provided');
        return;
      }

      const sanitizedProviderId = providerId.trim();
      const providers = await enhancedAIProviderService.getAllProviders();
      const provider = providers.find(p => p.id === sanitizedProviderId && p.provider_type === 'gemini');
      
      if (!provider) {
        logger.warn('Provider not found for reverse sync');
        return;
      }

      // Create AI config from provider
      const aiConfig: AIConfig = {
        enabled: provider.is_enabled,
        apiKey: provider.api_key || '',
        endpoint: provider.api_endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
        model: provider.model_name || 'gemini-1.5-flash-latest',
        temperature: provider.temperature || 0.1,
        maxTokens: provider.max_tokens || 8192,
        timeout: provider.settings?.timeout || 30000
      };

      // Save to localStorage
      AIConfigService.saveConfig(aiConfig);
      logger.info('✅ Synced provider back to AI config');
      
    } catch (error) {
      logger.error('❌ Failed to sync provider to AI config:', error);
    }
  }

  /**
   * Remove legacy provider from database
   */
  private static async removeLegacyProvider(): Promise<void> {
    try {
      const providers = await enhancedAIProviderService.getAllProviders();
      const legacyProvider = providers.find(p => p.id === this.SYNCED_PROVIDER_ID);
      
      if (legacyProvider) {
        // Note: enhancedAIProviderService doesn't have delete method
        // We'll just disable it
        await enhancedAIProviderService.toggleProvider(this.SYNCED_PROVIDER_ID, false);
        logger.info('✅ Disabled legacy provider');
      }
    } catch (error) {
      logger.error('❌ Failed to remove legacy provider:', error);
    }
  }

  /**
   * Get current sync status
   */
  static async getSyncStatus(): Promise<{
    hasLegacyConfig: boolean;
    hasProviderConfig: boolean;
    inSync: boolean;
  }> {
    try {
      const legacyConfig = AIConfigService.getConfig();
      const providers = await enhancedAIProviderService.getAllProviders();
      const legacyProvider = providers.find(p => p.id === this.SYNCED_PROVIDER_ID);

      const hasLegacyConfig = legacyConfig.enabled && !!legacyConfig.apiKey;
      const hasProviderConfig = !!legacyProvider && legacyProvider.is_enabled;
      
      // Simple sync check - both should exist or both shouldn't
      const inSync = hasLegacyConfig === hasProviderConfig;

      return {
        hasLegacyConfig,
        hasProviderConfig,
        inSync
      };
    } catch (error) {
      logger.error('❌ Failed to get sync status:', error);
      return {
        hasLegacyConfig: false,
        hasProviderConfig: false,
        inSync: false
      };
    }
  }

  /**
   * Force full sync - ensure both systems are aligned
   */
  static async forceSync(): Promise<void> {
    try {
      logger.info('🔄 Starting force sync...');
      
      const legacyConfig = AIConfigService.getConfig();
      
      if (legacyConfig.enabled && legacyConfig.apiKey) {
        // Sync localStorage to database
        await this.syncConfigToProvider(legacyConfig);
      } else {
        // Remove from database
        await this.removeLegacyProvider();
      }
      
      logger.info('✅ Force sync completed');
    } catch (error) {
      logger.error('❌ Force sync failed:', error);
      throw error;
    }
  }
}

export default AIConfigSyncService;