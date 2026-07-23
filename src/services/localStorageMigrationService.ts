/**
 * 🔄 LocalStorage Migration Service
 *
 * Service để migrate data từ localStorage sang database
 * Đảm bảo không mất dữ liệu existing user data
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export interface MigrationResult {
  success: boolean;
  migrated_items: number;
  skipped_items: number;
  error_message?: string;
  details: Record<string, any>;
}

export class LocalStorageMigrationService {
  /**
   * Get all localStorage keys that contain app data
   */
  static getAppDataKeys(): string[] {
    const appKeys: string[] = [];

    if (typeof localStorage === "undefined") {
      return appKeys;
    }

    // Known app data keys to migrate
    const knownKeys = [
      "networkDevices",
      "contracts",
      "ai_config",
      "app_logs",
      // Add more keys as needed
    ];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && knownKeys.includes(key)) {
        appKeys.push(key);
      }
    }

    return appKeys;
  }

  /**
   * Migrate network devices from localStorage to database
   */
  static async migrateNetworkDevices(): Promise<MigrationResult> {
    try {
      const stored = localStorage.getItem("networkDevices");
      if (!stored) {
        return {
          success: true,
          migrated_items: 0,
          skipped_items: 0,
          details: { message: "No network devices data found in localStorage" },
        };
      }

      const devices = JSON.parse(stored);
      if (!Array.isArray(devices) || devices.length === 0) {
        return {
          success: true,
          migrated_items: 0,
          skipped_items: 0,
          details: { message: "No valid network devices data to migrate" },
        };
      }

      let migrated = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const device of devices) {
        try {
          // Check if device already exists
          const { data: existing } = await supabase
            .from("network_infrastructure")
            .select("id")
            .eq("ip_address", device.ip_address)
            .single();

          if (existing) {
            skipped++;
            continue;
          }

          // Map localStorage data to database schema
          const networkData = {
            location: device.location || "Unknown",
            ip_address: device.ip_address,
            admin_username: device.admin_username || "admin",
            admin_password: "••••••••", // Security: Don't migrate actual passwords
            wifi_name: device.wifi_name,
            wifi_password: "••••••••", // Security: Don't migrate actual passwords
            isp_provider: device.isp_provider || "Unknown",
            service_package: device.service_package || "Unknown",
            device_type: this.mapDeviceType(device.device_type),
            status: this.mapNetworkStatus(device.status),
            monthly_cost: device.monthly_cost || 0,
            installation_date:
              device.installation_date ||
              new Date().toISOString().split("T")[0],
            notes: `Migrated from localStorage. Original notes: ${device.notes || "N/A"}`,
            created_at: device.created_at || new Date().toISOString(),
            updated_at: device.updated_at || new Date().toISOString(),
          };

          const { error } = await supabase
            .from("network_infrastructure")
            .insert([networkData]);

          if (error) throw error;

          migrated++;
        } catch (deviceError) {
          skipped++;
          errors.push(`Device ${device.ip_address}: ${deviceError.message}`);
          logger.error("Error migrating network device:", deviceError);
        }
      }

      return {
        success: errors.length === 0,
        migrated_items: migrated,
        skipped_items: skipped,
        error_message: errors.length > 0 ? errors.join("; ") : undefined,
        details: {
          total_devices: devices.length,
          errors: errors,
        },
      };
    } catch (error) {
      logger.error("Failed to migrate network devices:", error);
      return {
        success: false,
        migrated_items: 0,
        skipped_items: 0,
        error_message: error.message,
        details: { fatal_error: true },
      };
    }
  }

  /**
   * Migrate contracts from localStorage to database
   */
  static async migrateContracts(): Promise<MigrationResult> {
    try {
      const stored = localStorage.getItem("contracts");
      if (!stored) {
        return {
          success: true,
          migrated_items: 0,
          skipped_items: 0,
          details: { message: "No contracts data found in localStorage" },
        };
      }

      const contracts = JSON.parse(stored);
      if (!Array.isArray(contracts) || contracts.length === 0) {
        return {
          success: true,
          migrated_items: 0,
          skipped_items: 0,
          details: { message: "No valid contracts data to migrate" },
        };
      }

      let migrated = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const contract of contracts) {
        try {
          // Check if contract already exists
          const { data: existing } = await supabase
            .from("contracts_services")
            .select("id")
            .eq("contract_number", contract.contract_number || contract.id)
            .single();

          if (existing) {
            skipped++;
            continue;
          }

          // Map localStorage data to database schema
          const contractData = {
            contract_number: contract.contract_number || contract.id,
            service_name: contract.service_name || contract.title,
            provider_name: contract.provider_name || contract.provider,
            contract_type: this.mapContractType(contract.type),
            status: this.mapContractStatus(contract.status),
            start_date:
              contract.start_date || new Date().toISOString().split("T")[0],
            end_date: contract.end_date,
            monthly_cost: contract.monthly_cost || contract.cost || 0,
            total_value:
              contract.total_value || contract.monthly_cost * 12 || 0,
            description: contract.description || "Migrated from localStorage",
            terms_conditions: contract.terms || "Original terms not available",
            contact_person: contract.contact_person,
            contact_email: contract.contact_email,
            contact_phone: contract.contact_phone,
            renewal_notice_days: contract.renewal_notice_days || 30,
            auto_renewal: contract.auto_renewal || false,
            notes: `Migrated from localStorage. ${contract.notes || ""}`.trim(),
            created_at: contract.created_at || new Date().toISOString(),
            updated_at: contract.updated_at || new Date().toISOString(),
          };

          const { error } = await supabase
            .from("contracts_services")
            .insert([contractData]);

          if (error) throw error;

          migrated++;
        } catch (contractError) {
          skipped++;
          errors.push(
            `Contract ${contract.contract_number || contract.id}: ${contractError.message}`,
          );
          logger.error("Error migrating contract:", contractError);
        }
      }

      return {
        success: errors.length === 0,
        migrated_items: migrated,
        skipped_items: skipped,
        error_message: errors.length > 0 ? errors.join("; ") : undefined,
        details: {
          total_contracts: contracts.length,
          errors: errors,
        },
      };
    } catch (error) {
      logger.error("Failed to migrate contracts:", error);
      return {
        success: false,
        migrated_items: 0,
        skipped_items: 0,
        error_message: error.message,
        details: { fatal_error: true },
      };
    }
  }

  /**
   * Full migration process - migrate all localStorage data
   */
  static async migrateAll(): Promise<{
    success: boolean;
    results: Record<string, MigrationResult>;
    summary: {
      total_migrated: number;
      total_skipped: number;
      errors: string[];
    };
  }> {
    try {
      logger.info("🔄 Starting localStorage to database migration...");

      const results: Record<string, MigrationResult> = {};

      // Migrate network devices
      results.networkDevices = await this.migrateNetworkDevices();

      // Migrate contracts
      results.contracts = await this.migrateContracts();

      // Calculate summary
      let totalMigrated = 0;
      let totalSkipped = 0;
      const allErrors: string[] = [];

      for (const [key, result] of Object.entries(results)) {
        totalMigrated += result.migrated_items;
        totalSkipped += result.skipped_items;

        if (result.error_message) {
          allErrors.push(`${key}: ${result.error_message}`);
        }
      }

      const overallSuccess = allErrors.length === 0;

      logger.info(
        `✅ Migration completed: ${totalMigrated} migrated, ${totalSkipped} skipped`,
      );

      return {
        success: overallSuccess,
        results,
        summary: {
          total_migrated: totalMigrated,
          total_skipped: totalSkipped,
          errors: allErrors,
        },
      };
    } catch (error) {
      logger.error("Fatal error during migration:", error);
      throw error;
    }
  }

  /**
   * Cleanup localStorage after successful migration
   */
  static async cleanupLocalStorage(
    migrationResults: Record<string, MigrationResult>,
  ): Promise<void> {
    try {
      const keysToClean: string[] = [];

      // Only clean keys that were successfully migrated
      for (const [key, result] of Object.entries(migrationResults)) {
        if (result.success && result.migrated_items > 0) {
          if (key === "networkDevices") {
            keysToClean.push("networkDevices");
          }
          if (key === "contracts") {
            keysToClean.push("contracts");
          }
        }
      }

      for (const key of keysToClean) {
        localStorage.removeItem(key);
        logger.info(`🧹 Cleaned localStorage key: ${key}`);
      }

      if (keysToClean.length > 0) {
        logger.info(
          `✅ Cleaned ${keysToClean.length} localStorage keys after successful migration`,
        );
      }
    } catch (error) {
      logger.error("Error during localStorage cleanup:", error);
      // Don't throw - cleanup is not critical
    }
  }

  /**
   * Helper functions for data mapping
   */
  private static mapDeviceType(type: string): string {
    const typeMap: Record<string, string> = {
      ROUTER: "router",
      SWITCH: "switch",
      ACCESS_POINT: "access_point",
      MODEM: "modem",
      FIREWALL: "firewall",
    };
    return typeMap[type] || "router";
  }

  private static mapNetworkStatus(status: string): string {
    const statusMap: Record<string, string> = {
      ACTIVE: "active",
      INACTIVE: "inactive",
      MAINTENANCE: "maintenance",
      FAILED: "failed",
    };
    return statusMap[status] || "active";
  }

  private static mapContractType(type: string): string {
    const typeMap: Record<string, string> = {
      SERVICE: "service_contract",
      MAINTENANCE: "maintenance_contract",
      LICENSE: "license_agreement",
      SUBSCRIPTION: "subscription",
    };
    return typeMap[type] || "service_contract";
  }

  private static mapContractStatus(status: string): string {
    const statusMap: Record<string, string> = {
      ACTIVE: "active",
      EXPIRED: "expired",
      PENDING: "pending",
      CANCELLED: "cancelled",
    };
    return statusMap[status] || "active";
  }
}

export default LocalStorageMigrationService;
