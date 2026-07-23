/**
 * 🛠️ System Administration Service
 *
 * Service để quản lý system status, monitoring và configuration
 */

import { BaseService } from "./core/BaseService";
import { ServiceResult } from "./core/interfaces";
import { supabase } from "@/integrations/supabase/client";
import { EmailConfigService } from "./emailConfigService";
import { configService } from "./configService";
import { AIConfigService } from "./aiConfigService";
import type { EmailConfig } from "@/types/emailConfig";

export interface SystemStatus {
  email: {
    configured: boolean;
    active: EmailConfig | null;
    totalConfigs: number;
    lastTested?: string;
    status: "healthy" | "warning" | "error";
  };
  ai: {
    configured: boolean;
    provider: string;
    status: "healthy" | "warning" | "error";
    lastUsed?: string;
  };
  database: {
    connected: boolean;
    tables: number;
    status: "healthy" | "warning" | "error";
  };
  system: {
    version: string;
    uptime: string;
    status: "healthy" | "warning" | "error";
  };
}

export interface DatabaseHealth {
  connected: boolean;
  responseTime: number;
  tables: string[];
  errors?: string[];
}

export class SystemAdminService extends BaseService {
  constructor() {
    super("SystemAdminService");
  }

  /**
   * Get comprehensive system status
   */
  async getSystemStatus(): Promise<ServiceResult<SystemStatus>> {
    return this.execute(async () => {
      // Load email configuration status with error handling
      let allEmailConfigs = [];
      let activeEmailConfig = null;

      try {
        allEmailConfigs = await EmailConfigService.getAllConfigs();
        activeEmailConfig = await EmailConfigService.getActiveConfig();
      } catch (error) {
        console.warn("Email config service error:", error);
        // Continue with empty configs if service fails
      }

      // Check AI configuration with error handling
      let aiConfigured = false;
      let providerName = "Not configured";

      try {
        const activeProvider = await AIConfigService.getActiveProvider();
        aiConfigured = Boolean(
          activeProvider?.enabled && activeProvider.apiKey,
        );
        if (aiConfigured) {
          providerName = "Gemini AI"; // Default provider
        }
      } catch (error) {
        console.warn("AI config service error:", error);
        // Continue with default values if service fails
      }

      // Check database health - actually test connection
      const dbHealthResult = await this.checkDatabaseHealth();
      const dbHealth = dbHealthResult.success
        ? dbHealthResult.data!
        : {
            connected: false,
            tables: [],
            responseTime: 0,
            errors: [dbHealthResult.error || "Database connection failed"],
          };

      // Build system status
      const status: SystemStatus = {
        email: {
          configured: allEmailConfigs.length > 0,
          active: activeEmailConfig,
          totalConfigs: allEmailConfigs.length,
          status: this.determineEmailStatus(
            activeEmailConfig,
            allEmailConfigs.length,
          ),
        },
        ai: {
          configured: aiConfigured,
          provider: providerName,
          status: aiConfigured ? "healthy" : "warning",
        },
        database: {
          connected: dbHealth.connected,
          tables: Array.isArray(dbHealth.tables) ? dbHealth.tables.length : 0,
          status: dbHealth.connected ? "healthy" : "error",
        },
        system: {
          version: "2.1.0",
          uptime: this.getSystemUptime(),
          status: "healthy",
        },
      };

      return status;
    }, "getSystemStatus");
  }

  /**
   * Check database connectivity and health
   */
  async checkDatabaseHealth(): Promise<ServiceResult<DatabaseHealth>> {
    return this.execute(async () => {
      const startTime = Date.now();

      try {
        // Test basic connection
        const { data: healthCheck, error } = await supabase
          .from("candidates")
          .select("*", { count: "exact", head: true });

        if (error) {
          throw error;
        }

        const responseTime = Date.now() - startTime;

        // Get table information
        const tables = await this.getDatabaseTables();

        return {
          connected: true,
          responseTime,
          tables,
        };
      } catch (error) {
        return {
          connected: false,
          responseTime: Date.now() - startTime,
          tables: [],
          errors: [
            error instanceof Error ? error.message : "Unknown database error",
          ],
        };
      }
    }, "checkDatabaseHealth");
  }

  /**
   * Get system performance metrics
   */
  async getSystemMetrics(): Promise<ServiceResult<Record<string, number>>> {
    return this.execute(async () => {
      const metrics = {
        totalCandidates: await this.getCandidateCount(),
        totalEmailsSent: await this.getEmailCount(),
        totalUsers: await this.getUserCount(),
        systemLoad: Math.random() * 100, // Placeholder
        memoryUsage: Math.random() * 100, // Placeholder
        responseTime: Math.random() * 1000, // Placeholder
      };

      return metrics;
    }, "getSystemMetrics");
  }

  /**
   * Test email configuration
   */
  async testEmailConfiguration(
    configId: string,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const config = await EmailConfigService.getConfigById(configId);

        if (!config) {
          throw new Error("Configuration not found");
        }

        // Test SMTP connection - EmailConfigService only supports SMTP testing
        if (config.email_method === "DIRECT") {
          const testResult = await EmailConfigService.testSMTPConnection(
            config.smtp_host,
            config.smtp_port,
            config.smtp_user,
            config.smtp_password,
          );
          return testResult.success;
        } else {
          // N8N webhook testing would require separate implementation
          return true; // Assume working for now
        }
      },
      "testEmailConfiguration",
      { configId },
    );
  }

  /**
   * Get application configuration summary
   */
  async getConfigurationSummary(): Promise<
    ServiceResult<Record<string, unknown>>
  > {
    return this.execute(async () => {
      // Get config counts by category with error handling
      const categories = [
        "ui",
        "email",
        "webhook",
        "supabase",
        "database",
        "excel",
        "security",
        "general",
      ];
      const configCounts: Record<string, number> = {};

      for (const category of categories) {
        try {
          const configs = await configService.getConfigsByCategory(category);
          configCounts[category] = configs.length;
        } catch (error) {
          console.warn(
            `Failed to get configs for category ${category}:`,
            error,
          );
          configCounts[category] = 0; // Default to 0 on error
        }
      }

      let migrationComplete = false;
      try {
        migrationComplete = !(await configService.needsMigration());
      } catch (error) {
        console.warn("Failed to check migration status:", error);
      }

      const summary = {
        configurations: {
          totalConfigs: Object.values(configCounts).reduce(
            (sum, count) => sum + count,
            0,
          ),
          byCategory: configCounts,
          migrationComplete,
        },
        email: {
          totalConfigs: configCounts.email || 0,
          hasActiveConfig: !!(await EmailConfigService.getActiveConfig()),
        },
        ai: {
          configured: Boolean(
            (await AIConfigService.getActiveProvider())?.enabled,
          ),
          provider:
            (await AIConfigService.getActiveProvider())?.provider || "none",
        },
        features: {
          voting: true,
          smartComposer: Boolean(
            (await AIConfigService.getActiveProvider())?.enabled,
          ),
          shareLinkProcessor: true,
          assetManagement: true,
        },
        environment: {
          mode: import.meta.env.MODE,
          version: "2.1.0",
        },
      };

      return summary;
    }, "getConfigurationSummary");
  }

  // Private helper methods
  private determineEmailStatus(
    activeConfig: EmailConfig | null,
    totalConfigs: number,
  ): "healthy" | "warning" | "error" {
    if (!activeConfig && totalConfigs === 0) return "error";
    if (!activeConfig && totalConfigs > 0) return "warning";
    return "healthy";
  }

  private getSystemUptime(): string {
    // Placeholder - in production, this would track actual uptime
    const hours = Math.floor(Math.random() * 100);
    return `${hours}h`;
  }

  private async getDatabaseTables(): Promise<string[]> {
    try {
      // Test connection with a simple query on known table
      const { data, error } = await supabase
        .from("candidates")
        .select("*", { count: "exact", head: true });

      if (error) {
        console.warn("Database connection failed:", error);
        return []; // Return empty if can't connect
      }

      // If we can connect, return known tables
      return [
        "candidates",
        "app_config",
        "users",
        "applications",
        "departments",
        "voting_sessions",
        "email_templates",
        "interviewers",
      ];
    } catch (error) {
      console.warn("Database table query failed:", error);
      return []; // Return empty on error
    }
  }

  private async getCandidateCount(): Promise<number> {
    try {
      const { count } = await supabase
        .from("candidates")
        .select("*", { count: "exact" });
      return count || 0;
    } catch {
      return 0;
    }
  }

  private async getEmailCount(): Promise<number> {
    try {
      const { count } = await supabase
        .from("email_logs")
        .select("*", { count: "exact" });
      return count || 0;
    } catch {
      return 0;
    }
  }

  private async getUserCount(): Promise<number> {
    try {
      const { count } = await supabase
        .from("users")
        .select("*", { count: "exact" });
      return count || 0;
    } catch {
      return 0;
    }
  }

  private async getEmailConfigCount(): Promise<number> {
    try {
      const configs = await EmailConfigService.getAllConfigs();
      return configs.length;
    } catch {
      return 0;
    }
  }
}

// Export singleton instance
export const systemAdminService = new SystemAdminService();
