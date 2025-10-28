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
   * Get active AI provider với environment fallback
   * Không throw error, luôn trả về ServiceResult
   */
  async getActiveProvider(): Promise<ServiceResult<AIProvider | null>> {
    return this.execute(
      async () => {
        try {
          // Try database first
          const provider = await AIConfigService.getActiveProvider();
          if (provider?.apiKey && !provider.apiKey.includes('example') && !provider.apiKey.includes('replace-this')) {
            logger.info(`Using AI provider from database: ${provider.name}`);
            return provider;
          }
        } catch (dbError) {
          logger.warn(`Database AI config failed, trying environment fallback: ${dbError}`);
        }

        // Environment fallback
        const envKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GOOGLE_AI_API_KEY;
        if (envKey && !envKey.includes('example') && !envKey.includes('replace-this')) {
          const fallbackProvider: AIProvider = {
            id: 'gemini-env-fallback',
            name: 'Gemini (Environment)',
            provider: 'google',
            model: 'gemini-1.5-flash',
            apiKey: envKey,
            enabled: true,
            description: 'Environment variable fallback for CV import',
            endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
            maxTokens: 8192,
            temperature: 0.1
          };
          
          logger.info('Using AI provider from environment variables');
          return fallbackProvider;
        }

        // No valid provider found
        return null;
      },
      'getActiveProvider'
    );
  }

  /**
   * Get providers list với error handling
   */
  async getProvidersList(): Promise<ServiceResult<AIProvider[]>> {
    return this.execute(
      async () => {
        try {
          const providers = await AIConfigService.getProvidersList();
          return providers;
        } catch (error) {
          logger.warn(`Database providers list failed, using environment fallback: ${error}`);
          
          // Return environment fallback provider
          const envKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GOOGLE_AI_API_KEY;
          if (envKey && !envKey.includes('example') && !envKey.includes('replace-this')) {
            return await AIConfigService.getEnvironmentFallbackProviders();
          }
          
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