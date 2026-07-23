/**
 * Configuration Audit & Tracking Service
 * Provides comprehensive tracking of configuration changes
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export interface ConfigAuditLog {
  id?: string;
  config_key: string;
  old_value?: string;
  new_value: string;
  changed_by: string;
  change_reason?: string;
  change_type: "create" | "update" | "delete";
  timestamp: string;
  environment: "development" | "staging" | "production";
}

export interface ConfigHealthCheck {
  key: string;
  status: "healthy" | "warning" | "error";
  last_checked: string;
  message?: string;
}

class ConfigAuditService {
  /**
   * Log configuration changes
   */
  async logConfigChange(
    key: string,
    newValue: string,
    oldValue: string | null,
    changedBy: string,
    reason?: string,
  ): Promise<void> {
    try {
      const auditLog: ConfigAuditLog = {
        config_key: key,
        old_value: oldValue || undefined,
        new_value: newValue,
        changed_by: changedBy,
        change_reason: reason,
        change_type: oldValue ? "update" : "create",
        timestamp: new Date().toISOString(),
        environment: this.getCurrentEnvironment(),
      };

      // Store in audit table (create if needed)
      const { error } = await supabase
        .from("config_audit_log")
        .insert(auditLog);

      if (error && error.code === "42P01") {
        // Table doesn't exist
        await this.createAuditTable();
        // Retry insert
        await supabase.from("config_audit_log").insert(auditLog);
      } else if (error) {
        throw error;
      }

      logger.info("Config change logged:", auditLog);
    } catch (error) {
      logger.error("Failed to log config change:", { key, error });
    }
  }

  /**
   * Get configuration change history
   */
  async getConfigHistory(key?: string, limit = 50): Promise<ConfigAuditLog[]> {
    try {
      let query = supabase
        .from("config_audit_log")
        .select("*")
        .order("timestamp", { ascending: false })
        .limit(limit);

      if (key) {
        query = query.eq("config_key", key);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data || [];
    } catch (error) {
      logger.error("Error getting config history:", { key, error });
      return [];
    }
  }

  /**
   * Health check for critical configurations
   */
  async performHealthCheck(): Promise<ConfigHealthCheck[]> {
    const criticalConfigs = [
      "supabase.url",
      "supabase.anon_key",
      "gmail.smtp_username",
      "gmail.smtp_password",
    ];

    const results: ConfigHealthCheck[] = [];

    for (const key of criticalConfigs) {
      try {
        const { data, error } = await supabase
          .from("app_config")
          .select("value, encrypted_value, updated_at")
          .eq("key", key)
          .eq("is_active", true)
          .single();

        if (error || !data) {
          results.push({
            key,
            status: "error",
            last_checked: new Date().toISOString(),
            message: "Configuration missing or inactive",
          });
          continue;
        }

        const hasValue = data.value || data.encrypted_value;
        const lastUpdated = new Date(data.updated_at);
        const daysSinceUpdate =
          (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);

        let status: "healthy" | "warning" | "error" = "healthy";
        let message = "Configuration is healthy";

        if (!hasValue) {
          status = "error";
          message = "Configuration value is empty";
        } else if (daysSinceUpdate > 90) {
          status = "warning";
          message = `Configuration not updated for ${Math.floor(daysSinceUpdate)} days`;
        }

        results.push({
          key,
          status,
          last_checked: new Date().toISOString(),
          message,
        });
      } catch (error) {
        results.push({
          key,
          status: "error",
          last_checked: new Date().toISOString(),
          message: `Health check failed: ${error.message}`,
        });
      }
    }

    return results;
  }

  /**
   * Compare configurations between environments
   */
  async compareEnvironments(
    env1: string,
    env2: string,
  ): Promise<{
    missing_in_env1: string[];
    missing_in_env2: string[];
    different_values: string[];
  }> {
    // This would require environment-specific config storage
    // For now, return basic structure
    return {
      missing_in_env1: [],
      missing_in_env2: [],
      different_values: [],
    };
  }

  /**
   * Export current configuration (sanitized)
   */
  async exportConfiguration(): Promise<Record<string, any>> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, category, description, is_public, is_encrypted")
        .eq("is_active", true)
        .order("category", { ascending: true });

      if (error) throw error;

      const exportData: Record<string, any> = {};
      data?.forEach((config) => {
        exportData[config.key] = {
          category: config.category,
          description: config.description,
          is_public: config.is_public,
          is_encrypted: config.is_encrypted,
          // Only export non-sensitive values
          value: config.is_encrypted ? "[ENCRYPTED]" : config.value,
        };
      });

      return {
        exported_at: new Date().toISOString(),
        environment: this.getCurrentEnvironment(),
        total_configs: Object.keys(exportData).length,
        configurations: exportData,
      };
    } catch (error) {
      logger.error("Error exporting configuration:", error);
      return {};
    }
  }

  private getCurrentEnvironment(): "development" | "staging" | "production" {
    if (typeof window !== "undefined") {
      const hostname = window.location.hostname;
      if (hostname === "localhost" || hostname === "127.0.0.1") {
        return "development";
      } else if (hostname.includes("staging") || hostname.includes("dev")) {
        return "staging";
      }
    }
    return process.env.NODE_ENV === "production" ? "production" : "development";
  }

  private async createAuditTable(): Promise<void> {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS config_audit_log (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        config_key TEXT NOT NULL,
        old_value TEXT,
        new_value TEXT NOT NULL,
        changed_by TEXT NOT NULL,
        change_reason TEXT,
        change_type TEXT NOT NULL CHECK (change_type IN ('create', 'update', 'delete')),
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        environment TEXT NOT NULL DEFAULT 'development',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_config_audit_key ON config_audit_log(config_key);
      CREATE INDEX IF NOT EXISTS idx_config_audit_timestamp ON config_audit_log(timestamp DESC);
    `;

    const { error } = await supabase.rpc("exec_sql", {
      query: createTableQuery,
    });
    if (error) {
      logger.error("Failed to create audit table:", error);
    }
  }
}

export const configAuditService = new ConfigAuditService();
export default configAuditService;
