// @deprecated - Legacy AI Config Sync Service
// Use modern provider management instead

/**
 * @deprecated This service is deprecated. Use AIProviderService for provider management.
 */
export class AIConfigSyncService {
  /**
   * @deprecated Use AIProviderService for provider management
   */
  static async syncConfigToProvider() {
    throw new Error(
      "@deprecated AIConfigSyncService.syncConfigToProvider() - Use AIProviderService for provider management",
    );
  }

  /**
   * @deprecated Use AIProviderService for provider management
   */
  static async syncProviderToConfig() {
    throw new Error(
      "@deprecated AIConfigSyncService.syncProviderToConfig() - Use AIProviderService for provider management",
    );
  }

  /**
   * @deprecated Use AIProviderService for provider management
   */
  static async removeLegacyProvider() {
    throw new Error(
      "@deprecated AIConfigSyncService.removeLegacyProvider() - Use AIProviderService for provider management",
    );
  }
}

export default AIConfigSyncService;
