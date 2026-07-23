/**
 * 🔄 Auto OCR Migration Service
 *
 * Automatically migrates OCR config from app_config to new tables
 * Runs on app startup if needed
 */

import { supabase } from "@/integrations/supabase/client";
import { DynamicOCRConfigService } from "./dynamicOCRConfigService";

interface LegacyOCRProvider {
  id: string;
  provider_name: string;
  display_name: string;
  description?: string;
  enabled: boolean;
  is_default: boolean;
  priority: number;
  config: Record<string, any>;
  total_requests?: number;
  successful_requests?: number;
  failed_requests?: number;
  success_rate?: number;
  avg_processing_time?: number;
}

interface LegacyOCRConfig {
  providers: LegacyOCRProvider[];
}

export class AutoOCRMigrationService {
  /**
   * Check if migration is needed and auto-migrate
   */
  static async autoMigrate(): Promise<{
    success: boolean;
    migrated: boolean;
    message: string;
    error?: string;
  }> {
    try {
      console.log("🔍 Checking OCR migration status...");

      // Step 1: Check if new system has data
      const existingInstances =
        await DynamicOCRConfigService.getUserInstanceConfigs();

      if (existingInstances && existingInstances.length > 0) {
        console.log("✅ OCR new system already has data, no migration needed");
        return {
          success: true,
          migrated: false,
          message: "OCR system already migrated",
        };
      }

      // Step 2: Check for legacy OCR config in app_config
      const legacyConfig = await this.getLegacyOCRConfig();

      if (
        !legacyConfig ||
        !legacyConfig.providers ||
        legacyConfig.providers.length === 0
      ) {
        console.log(
          "ℹ️ No legacy OCR config found, initializing with defaults",
        );
        await this.initializeDefaultProviders();
        return {
          success: true,
          migrated: false,
          message: "No legacy config found, initialized with defaults",
        };
      }

      console.log(
        `🔄 Found ${legacyConfig.providers.length} legacy OCR providers, starting migration...`,
      );

      // Step 3: Perform migration
      const migrationResult = await this.migrateFromLegacy(legacyConfig);

      if (migrationResult.success) {
        // Step 4: Backup and disable legacy config
        await this.backupAndDisableLegacyConfig(legacyConfig);

        console.log("✅ OCR migration completed successfully!");
        return {
          success: true,
          migrated: true,
          message: `Successfully migrated ${legacyConfig.providers.length} OCR providers`,
        };
      } else {
        return {
          success: false,
          migrated: false,
          message: "Migration failed",
          error: migrationResult.error,
        };
      }
    } catch (error: any) {
      console.error("❌ OCR auto-migration failed:", error);
      return {
        success: false,
        migrated: false,
        message: "Auto-migration failed",
        error: error?.message || "Unknown error",
      };
    }
  }

  /**
   * Get legacy OCR config from app_config
   */
  private static async getLegacyOCRConfig(): Promise<LegacyOCRConfig | null> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("config_value")
        .eq("config_key", "ocr")
        .maybeSingle();

      if (error || !data) {
        console.log("No legacy OCR config found in app_config");
        return null;
      }

      return data.config_value as LegacyOCRConfig;
    } catch (error) {
      console.error("Failed to get legacy OCR config:", error);
      return null;
    }
  }

  /**
   * Migrate legacy providers to new system
   */
  private static async migrateFromLegacy(
    legacyConfig: LegacyOCRConfig,
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Get existing provider configs
      const providerConfigs =
        await DynamicOCRConfigService.getProviderConfigs();

      for (const legacyProvider of legacyConfig.providers) {
        console.log(`📦 Migrating provider: ${legacyProvider.display_name}`);

        // Find matching provider config
        const providerConfig = providerConfigs.find(
          (pc) =>
            pc.provider_id === legacyProvider.id ||
            pc.provider_id === legacyProvider.provider_name,
        );

        if (!providerConfig) {
          console.warn(
            `⚠️ No matching provider config found for ${legacyProvider.id}`,
          );
          continue;
        }

        // Extract credentials from config
        const credentials: Record<string, any> = {};
        const config = { ...legacyProvider.config };

        // Move sensitive data to credentials
        if (config.apiKey) {
          credentials.api_key = config.apiKey;
          delete config.apiKey;
        }
        if (config.public_key) {
          credentials.public_key = config.public_key;
          delete config.public_key;
        }
        if (config.secret_key) {
          credentials.secret_key = config.secret_key;
          delete config.secret_key;
        }

        // Create instance config
        const instanceResult =
          await DynamicOCRConfigService.createInstanceConfig({
            provider_config_id: providerConfig.id,
            instance_name: `${legacyProvider.display_name} (Migrated)`,
            instance_description: `Auto-migrated from app_config: ${legacyProvider.description || ""}`,
            config_data: config,
            credentials: credentials,
            enabled: legacyProvider.enabled,
            is_default: legacyProvider.is_default,
            use_ai_analysis: true, // Enable AI analysis by default
            ai_provider: "gemini",
            ai_model: "gemini-1.5-flash",
          });

        if (instanceResult.success) {
          console.log(`✅ Migrated ${legacyProvider.display_name}`);

          // Update usage statistics if available
          if (
            legacyProvider.total_requests ||
            legacyProvider.successful_requests
          ) {
            await this.updateMigratedStats(
              instanceResult.data.id,
              legacyProvider.total_requests || 0,
              legacyProvider.successful_requests || 0,
              legacyProvider.failed_requests || 0,
            );
          }
        } else {
          console.error(
            `❌ Failed to migrate ${legacyProvider.display_name}:`,
            instanceResult.error,
          );
        }
      }

      return { success: true };
    } catch (error: any) {
      console.error("Migration process failed:", error);
      return {
        success: false,
        error: error?.message || "Unknown migration error",
      };
    }
  }

  /**
   * Update statistics for migrated instance
   */
  private static async updateMigratedStats(
    instanceId: string,
    totalRequests: number,
    successfulRequests: number,
    failedRequests: number,
  ) {
    try {
      await supabase
        .from("ocr_instance_configs")
        .update({
          total_requests: totalRequests,
          successful_requests: successfulRequests,
          failed_requests: failedRequests,
          updated_at: new Date().toISOString(),
        })
        .eq("id", instanceId);
    } catch (error) {
      console.error("Failed to update migrated stats:", error);
    }
  }

  /**
   * Backup and disable legacy config
   */
  private static async backupAndDisableLegacyConfig(
    legacyConfig: LegacyOCRConfig,
  ) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "_");

      // Create backup
      await supabase.from("app_config").insert({
        config_key: `ocr_backup_${timestamp}`,
        config_value: legacyConfig,
        description:
          "Backup of OCR config before migration to dedicated tables",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      // Disable original config (rename, don't delete)
      await supabase
        .from("app_config")
        .update({
          config_key: "ocr_legacy_disabled",
          description: `MIGRATED TO DEDICATED OCR TABLES - Legacy config disabled on ${new Date().toISOString()}`,
          updated_at: new Date().toISOString(),
        })
        .eq("config_key", "ocr");

      console.log("📦 Legacy OCR config backed up and disabled");
    } catch (error) {
      console.error("Failed to backup legacy config:", error);
    }
  }

  /**
   * Initialize default providers if no legacy config exists
   */
  private static async initializeDefaultProviders() {
    try {
      console.log("🔧 Initializing default OCR providers...");

      // This will create default provider configs and instances
      // The seed migration should handle this, but we can also do it programmatically

      const providerConfigs =
        await DynamicOCRConfigService.getProviderConfigs();

      if (providerConfigs.length === 0) {
        console.log(
          "⚠️ No provider configs found. Please run database migrations first.",
        );
        return;
      }

      // Create default Tesseract instance
      const tesseractProvider = providerConfigs.find(
        (p) => p.provider_id === "tesseract",
      );
      if (tesseractProvider) {
        await DynamicOCRConfigService.createInstanceConfig({
          provider_config_id: tesseractProvider.id,
          instance_name: "Tesseract Free OCR",
          instance_description: "Default free OCR using Tesseract.js engine",
          config_data: { language: "eng", psm: 3, oem: 3 },
          credentials: {},
          enabled: true,
          is_default: true,
          use_ai_analysis: true,
          ai_provider: "gemini",
          ai_model: "gemini-1.5-flash",
        });
      }

      console.log("✅ Default OCR providers initialized");
    } catch (error) {
      console.error("Failed to initialize default providers:", error);
    }
  }

  /**
   * Get migration status for UI
   */
  static async getMigrationStatus() {
    try {
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
      const hasNewSystem = instances && instances.length > 0;

      const legacyConfig = await this.getLegacyOCRConfig();
      const hasLegacySystem =
        legacyConfig &&
        legacyConfig.providers &&
        legacyConfig.providers.length > 0;

      // Check for disabled legacy config
      const { data: disabledConfig } = await supabase
        .from("app_config")
        .select("config_key")
        .eq("config_key", "ocr_legacy_disabled")
        .maybeSingle();

      const legacyDisabled = !!disabledConfig;

      return {
        hasNewSystem,
        hasLegacySystem,
        legacyDisabled,
        instanceCount: instances?.length || 0,
        legacyProviderCount: legacyConfig?.providers?.length || 0,
        migrationCompleted:
          hasNewSystem && (!hasLegacySystem || legacyDisabled),
        needsMigration: hasLegacySystem && !legacyDisabled && !hasNewSystem,
      };
    } catch (error) {
      console.error("Failed to get migration status:", error);
      return {
        hasNewSystem: false,
        hasLegacySystem: false,
        legacyDisabled: false,
        instanceCount: 0,
        legacyProviderCount: 0,
        migrationCompleted: false,
        needsMigration: false,
        error: error?.message,
      };
    }
  }
}
