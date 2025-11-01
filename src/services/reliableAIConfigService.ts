/**
 * Reliable AI Configuration Service
 * Wrapper around AIConfigService with proper error handling và environment fallback
 * Follows BaseService pattern per architecture requirements
 */

import { BaseService } from './core/BaseService';
import { ServiceResult } from './core/interfaces';
import { AIConfigService, type AIProvider } from './aiConfigService';
import { logger } from '@/utils/logger';

export class ReliableAIConfigService extends BaseService {
  constructor() {
    super('ReliableAIConfigService');
  }

  /**
   * Get active AI provider from database ONLY
   * Per project Rule #4: All config must come from database
   * Không throw error, luôn trả về ServiceResult
   */
  async getActiveProvider(): Promise<ServiceResult<AIProvider | null>> {
    return this.execute(
      async () => {
        try {
          // Get provider from database ONLY
          const provider = await AIConfigService.getActiveProvider();
          if (provider?.apiKey && !provider.apiKey.includes('example') && !provider.apiKey.includes('replace-this')) {
            logger.info(`Using AI provider from database: ${provider.name}`);
            return provider;
          }
          
          // No valid provider found - must configure via System Admin UI
          logger.warn('No valid AI provider configured in database. Please configure via System Admin → AI/ML tab');
          return null;
        } catch (dbError) {
          logger.error(`Database AI config failed: ${dbError}`);
          return null;
        }
      },
      'getActiveProvider'
    );
  }

  /**
   * Get providers list from database ONLY
   */
  async getProvidersList(): Promise<ServiceResult<AIProvider[]>> {
    return this.execute(
      async () => {
        try {
          const providers = await AIConfigService.getProvidersList();
          return providers;
        } catch (error) {
          logger.error(`Database providers list failed: ${error}`);
          return [];
        }
      },
      'getProvidersList'
    );
  }

  /**
   * Check if AI is available
   */
  async isAIAvailable(): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const providerResult = await this.getActiveProvider();
        return providerResult.success && providerResult.data !== null;
      },
      'isAIAvailable'
    );
  }
}

// Export singleton instance
export const reliableAIConfigService = new ReliableAIConfigService();