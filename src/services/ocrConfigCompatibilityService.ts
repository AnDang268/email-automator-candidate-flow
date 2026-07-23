/**
 * 🔄 OCR Config Compatibility Service
 *
 * Bridges old app_config OCR system with new dedicated OCR tables
 * Provides backward compatibility during transition period
 */

import { DynamicOCRConfigService } from "./dynamicOCRConfigService";
import { OCRConfigAppService, type OCRProvider } from "./ocrAppConfigService";

export class OCRConfigCompatibilityService {
  /**
   * Get providers - tries new system first, falls back to app_config
   */
  static async getProviders(): Promise<OCRProvider[]> {
    try {
      // Try new system first
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

      if (instances && instances.length > 0) {
        console.log("✅ Using new OCR provider system (database tables)");

        // Convert new format to old format for compatibility
        return instances.map((instance) => ({
          id: instance.provider_config.provider_id,
          provider_name: instance.provider_config.provider_id as any,
          display_name: instance.provider_config.display_name,
          description:
            instance.instance_description ||
            instance.provider_config.description,
          enabled: instance.enabled,
          is_default: instance.is_default,
          priority: instance.priority || 99,
          config: {
            ...instance.provider_config.default_config,
            ...instance.config_data,
            // Don't expose credentials in config
          },
          total_requests: instance.total_requests || 0,
          successful_requests: instance.successful_requests || 0,
          failed_requests: instance.failed_requests || 0,
          success_rate:
            instance.total_requests > 0
              ? (instance.successful_requests / instance.total_requests) * 100
              : 0,
          avg_processing_time: 0, // TODO: Add avg_processing_time_ms to OCRInstanceConfig interface
          current_month_usage: instance.total_requests || 0,
          usage_month: new Date().toISOString().substring(0, 7),
        }));
      }

      // Fallback to old system
      console.log("⚠️ Falling back to app_config OCR system");
      return await OCRConfigAppService.getProviders();
    } catch (error) {
      console.error(
        "❌ Error getting OCR providers, using app_config fallback:",
        error,
      );
      return await OCRConfigAppService.getProviders();
    }
  }

  /**
   * Toggle provider - updates both systems if available
   */
  static async toggleProvider(providerId: string, enabled: boolean) {
    try {
      // Try to update new system
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
      const matchingInstance = instances.find(
        (i) => i.provider_config.provider_id === providerId,
      );

      if (matchingInstance) {
        console.log(`✅ Updating provider ${providerId} in new system`);
        await DynamicOCRConfigService.updateInstanceConfig(
          matchingInstance.id,
          { enabled },
        );
        return { success: true };
      }

      // Fallback to old system
      console.log(`⚠️ Updating provider ${providerId} in app_config system`);
      return await OCRConfigAppService.toggleProvider(providerId, enabled);
    } catch (error: any) {
      console.error("❌ Error toggling provider:", error);
      return { success: false, error: error?.message || "Unknown error" };
    }
  }

  /**
   * Set default provider - updates both systems if available
   */
  static async setDefaultProvider(providerId: string) {
    try {
      // Try to update new system
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
      const matchingInstance = instances.find(
        (i) => i.provider_config.provider_id === providerId,
      );

      if (matchingInstance) {
        console.log(`✅ Setting default provider ${providerId} in new system`);
        await DynamicOCRConfigService.setDefaultInstance(matchingInstance.id);
        return { success: true };
      }

      // Fallback to old system
      console.log(
        `⚠️ Setting default provider ${providerId} in app_config system`,
      );
      return await OCRConfigAppService.setDefaultProvider(providerId);
    } catch (error: any) {
      console.error("❌ Error setting default provider:", error);
      return { success: false, error: error?.message || "Unknown error" };
    }
  }

  /**
   * Update provider config - updates both systems if available
   */
  static async updateProvider(
    providerId: string,
    updates: Partial<OCRProvider>,
  ) {
    try {
      // Try to update new system
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
      const matchingInstance = instances.find(
        (i) => i.provider_config.provider_id === providerId,
      );

      if (matchingInstance) {
        console.log(`✅ Updating provider ${providerId} config in new system`);

        // Convert old format updates to new format
        const instanceUpdates: any = {};

        if (updates.enabled !== undefined)
          instanceUpdates.enabled = updates.enabled;
        if (updates.is_default !== undefined)
          instanceUpdates.is_default = updates.is_default;
        if (updates.priority !== undefined)
          instanceUpdates.priority = updates.priority;
        if (updates.description !== undefined)
          instanceUpdates.instance_description = updates.description;

        // Update config_data if config is provided
        if (updates.config) {
          instanceUpdates.config_data = {
            ...matchingInstance.config_data,
            ...updates.config,
          };
        }

        await DynamicOCRConfigService.updateInstanceConfig(
          matchingInstance.id,
          instanceUpdates,
        );
        return { success: true };
      }

      // Fallback to old system
      console.log(
        `⚠️ Updating provider ${providerId} config in app_config system`,
      );
      return await OCRConfigAppService.updateProvider(providerId, updates);
    } catch (error: any) {
      console.error("❌ Error updating provider:", error);
      return { success: false, error: error?.message || "Unknown error" };
    }
  }

  /**
   * Initialize providers - checks if migration is needed
   */
  static async initializeIfNeeded() {
    try {
      // Check if new system has data
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

      if (instances && instances.length > 0) {
        console.log("✅ New OCR system already initialized");
        return { success: true, migrated: false };
      }

      // Check if old system has data to migrate
      const oldProviders = await OCRConfigAppService.getProviders();

      if (oldProviders && oldProviders.length > 0) {
        console.log("⚠️ Found old OCR config, migration may be needed");
        console.log("💡 Run database migration to transfer data to new system");
        return { success: true, migrated: false, needsMigration: true };
      }

      // Initialize with defaults in old system
      console.log("🔧 Initializing OCR providers in app_config system");
      return await OCRConfigAppService.initializeIfNeeded();
    } catch (error: any) {
      console.error("❌ Error initializing OCR providers:", error);
      return { success: false, error: error?.message || "Unknown error" };
    }
  }

  /**
   * Get system status - which system is being used
   */
  static async getSystemStatus() {
    try {
      const newInstances =
        await DynamicOCRConfigService.getUserInstanceConfigs();
      const newSystemActive = newInstances && newInstances.length > 0;

      const oldProviders = await OCRConfigAppService.getProviders();
      const oldSystemActive = oldProviders && oldProviders.length > 0;

      return {
        newSystemActive,
        oldSystemActive,
        recommendedAction: newSystemActive
          ? "Using new OCR system"
          : oldSystemActive
            ? "Consider migrating to new OCR system"
            : "Initialize OCR system",
        instanceCount: newInstances?.length || 0,
        providerCount: oldProviders?.length || 0,
      };
    } catch (error: any) {
      console.error("❌ Error getting system status:", error);
      return {
        newSystemActive: false,
        oldSystemActive: false,
        recommendedAction: "Error checking system status",
        error: error?.message || "Unknown error",
      };
    }
  }

  /**
   * Get default provider ID
   */
  static async getDefaultProvider(): Promise<string | null> {
    try {
      // Try new system first
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

      if (instances && instances.length > 0) {
        const defaultInstance = instances.find(
          (instance) => instance.is_default,
        );
        return defaultInstance?.provider_config.provider_id || null;
      }

      // Fallback to old system
      const providers = await OCRConfigAppService.getProviders();
      const defaultProvider = providers.find((p) => p.is_default);
      return defaultProvider?.provider_name || null;
    } catch (error: any) {
      console.error("❌ Error getting default provider:", error);
      return null;
    }
  }
}

// Export singleton instance for compatibility
export const ocrConfigCompatibilityService =
  new OCRConfigCompatibilityService();
