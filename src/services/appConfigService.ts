/**
 * 🔧 Application Configuration Service
 *
 * Database-driven configuration management to replace hardcoded values
 * Addresses CWE-547 Hardcoded Secret vulnerabilities identified by Snyk
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService } from "./core/BaseService";
import { ServiceResult } from "./core/interfaces";
import { logger } from "@/utils/logger";

export interface AppConfig {
  id: string;
  key: string;
  value: string | null;
  encrypted_value: string | null;
  description: string | null;
  category: string;
  data_type: "string" | "number" | "boolean" | "json";
  is_encrypted: boolean;
  is_public: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface ConfigValue {
  key: string;
  value: string | number | boolean | object | null;
  description?: string;
  category: string;
}

export interface ConfigSummary {
  total: number;
  active: number;
  encrypted: number;
  public: number;
}

/**
 * Configuration service with caching and type safety
 */
export class AppConfigService extends BaseService {
  private static instance: AppConfigService;
  private cache = new Map<string, string | number | boolean | object | null>();
  private cacheExpiry = new Map<string, number>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    super("AppConfigService");
  }

  static getInstance(): AppConfigService {
    if (!AppConfigService.instance) {
      AppConfigService.instance = new AppConfigService();
    }
    return AppConfigService.instance;
  }

  /**
   * Get configuration value with type safety and caching
   */
  async get<T = string>(
    key: string,
    defaultValue?: T,
    options: { useCache?: boolean; publicOnly?: boolean } = {},
  ): Promise<ServiceResult<T>> {
    return this.execute(
      async () => {
        const { useCache = true, publicOnly = false } = options;

        // Check cache first
        if (useCache && this.isCacheValid(key)) {
          const cachedValue = this.cache.get(key);
          logger.debug(`Config cache hit for key: ${key}`, "AppConfigService");
          return cachedValue as T;
        }

        // Fetch from database
        // Use a safe single-row fetch to avoid 406 when duplicates exist
        let query = supabase
          .from("app_config")
          .select("*")
          .eq("key", key)
          .limit(1)
          .maybeSingle();

        if (publicOnly) {
          query = query.eq("is_public", true);
        }

        const { data, error } = await query;

        if (error) {
          if (error.code === "PGRST116") {
            // No rows found
            logger.info(
              `Config key not found: ${key}, using default`,
              "AppConfigService",
            );
            return defaultValue as T;
          }
          // If we still hit an error (e.g., duplicates), try a last-resort fallback
          logger.warn(
            `Config fetch error for ${key}: ${error.message}. Attempting fallback with limit(1).`,
            "AppConfigService",
          );
          const { data: fallback, error: fallbackError } = await supabase
            .from("app_config")
            .select("*")
            .eq("key", key)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (fallbackError) {
            throw new Error(`Failed to fetch config: ${fallbackError.message}`);
          }
          if (!fallback) {
            return defaultValue as T;
          }
          const parsedFallback = this.parseConfigValue(fallback);
          if (useCache) {
            this.cache.set(key, parsedFallback);
            this.cacheExpiry.set(key, Date.now() + this.CACHE_TTL);
          }
          return parsedFallback as T;
        }

        if (!data) {
          return defaultValue as T;
        }

        // Parse value based on data type
        const parsedValue = this.parseConfigValue(data);

        // Cache the result
        if (useCache) {
          this.cache.set(key, parsedValue);
          this.cacheExpiry.set(key, Date.now() + this.CACHE_TTL);
        }

        logger.debug(`Config loaded from DB: ${key}`, "AppConfigService");
        return parsedValue as T;
      },
      "get",
      { key },
    );
  }

  /**
   * Get multiple configuration values
   */
  async getMultiple(
    keys: string[],
    options: { useCache?: boolean; publicOnly?: boolean } = {},
  ): Promise<
    ServiceResult<Record<string, string | number | boolean | object | null>>
  > {
    return this.execute(
      async () => {
        const { publicOnly = false } = options;
        const results: Record<
          string,
          string | number | boolean | object | null
        > = {};
        const keysToFetch: string[] = [];

        // Check cache for each key
        for (const key of keys) {
          if (options.useCache !== false && this.isCacheValid(key)) {
            results[key] = this.cache.get(key);
          } else {
            keysToFetch.push(key);
          }
        }

        // Fetch missing keys from database
        if (keysToFetch.length > 0) {
          let query = supabase
            .from("app_config")
            .select("*")
            .in("key", keysToFetch);

          if (publicOnly) {
            query = query.eq("is_public", true);
          }

          const { data, error } = await query;

          if (error) {
            throw new Error(`Failed to fetch configs: ${error.message}`);
          }

          if (data) {
            for (const config of data) {
              const parsedValue = this.parseConfigValue(config);
              results[config.key] = parsedValue;

              // Cache the result
              if (options.useCache !== false) {
                this.cache.set(config.key, parsedValue);
                this.cacheExpiry.set(config.key, Date.now() + this.CACHE_TTL);
              }
            }
          }
        }

        logger.info(
          `Loaded ${Object.keys(results).length} configurations`,
          "AppConfigService",
        );
        return results;
      },
      "getMultiple",
      { keyCount: keys.length },
    );
  }

  /**
   * Get configurations by category
   */
  async getByCategory(
    category: string,
    options: { publicOnly?: boolean } = {},
  ): Promise<
    ServiceResult<Record<string, string | number | boolean | object | null>>
  > {
    return this.execute(
      async () => {
        let query = supabase
          .from("app_config")
          .select("*")
          .eq("category", category);

        if (options.publicOnly) {
          query = query.eq("is_public", true);
        }

        const { data, error } = await query;

        if (error) {
          throw new Error(`Failed to fetch category configs: ${error.message}`);
        }

        const results: Record<
          string,
          string | number | boolean | object | null
        > = {};
        if (data) {
          for (const config of data) {
            const parsedValue = this.parseConfigValue(config);
            results[config.key] = parsedValue;
          }
        }

        logger.info(
          `Loaded ${Object.keys(results).length} configs for category: ${category}`,
          "AppConfigService",
        );
        return results;
      },
      "getByCategory",
      { category },
    );
  }

  /**
   * Set configuration value (admin only)
   */
  async set(
    key: string,
    value: string | number | boolean | object | null,
    options: {
      description?: string;
      category?: string;
      dataType?: "string" | "number" | "boolean" | "json";
      isPublic?: boolean;
      isEncrypted?: boolean;
    } = {},
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const {
          description,
          category = "general",
          dataType = "string",
          isPublic = false,
          isEncrypted = false,
        } = options;

        // Convert value to string for storage
        const stringValue = this.stringifyConfigValue(value, dataType);

        // Prepare upsert data based on encryption setting
        const upsertData: any = {
          key,
          description,
          category,
          data_type: dataType,
          is_public: isPublic,
          is_encrypted: isEncrypted,
          updated_at: new Date().toISOString(),
        };

        // If encrypted, store in encrypted_value column and clear plain value
        if (isEncrypted) {
          upsertData.encrypted_value = stringValue;
          upsertData.value = null;
        } else {
          upsertData.value = stringValue;
          upsertData.encrypted_value = null;
        }

        const { error } = await supabase.from("app_config").upsert(upsertData, {
          onConflict: "key",
          ignoreDuplicates: false,
        });

        if (error) {
          throw new Error(`Failed to set config: ${error.message}`);
        }

        // Clear cache for this key
        this.cache.delete(key);
        this.cacheExpiry.delete(key);

        logger.info(
          `Config ${isEncrypted ? "(encrypted) " : ""}updated: ${key}`,
          "AppConfigService",
        );
      },
      "set",
      { key },
    );
  }

  /**
   * Clear configuration cache
   */
  clearCache(key?: string): void {
    if (key) {
      this.cache.delete(key);
      this.cacheExpiry.delete(key);
      logger.debug(`Cache cleared for key: ${key}`, "AppConfigService");
    } else {
      this.cache.clear();
      this.cacheExpiry.clear();
      logger.info("All config cache cleared", "AppConfigService");
    }
  }

  /**
   * Get public configurations for client-side use
   */
  async getPublicConfigs(): Promise<
    ServiceResult<Record<string, string | number | boolean | object | null>>
  > {
    return this.getByCategory("ui", { publicOnly: true }).then(
      async (uiResult) => {
        if (uiResult.success) {
          // Also get other public configs
          const otherPublicResult = await this.execute(async () => {
            const { data, error } = await supabase
              .from("app_config")
              .select("*")
              .eq("is_public", true)
              .neq("category", "ui");

            if (error) {
              throw new Error(
                `Failed to fetch public configs: ${error.message}`,
              );
            }

            const results: Record<
              string,
              string | number | boolean | object | null
            > = { ...uiResult.data };
            if (data) {
              for (const config of data) {
                const parsedValue = this.parseConfigValue(config);
                results[config.key] = parsedValue;
              }
            }

            return results;
          }, "getPublicConfigs");

          return otherPublicResult;
        }
        return uiResult;
      },
    );
  }

  /**
   * Helper: Check if cache is valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    return expiry !== undefined && Date.now() < expiry;
  }

  /**
   * Helper: Parse configuration value based on data type
   */
  private parseConfigValue(
    config: AppConfig,
  ): string | number | boolean | object | null {
    // Prefer encrypted_value if it exists and is_encrypted is true
    const rawValue =
      config.is_encrypted && config.encrypted_value
        ? config.encrypted_value
        : config.value;

    if (rawValue === null) {
      return null;
    }

    const { data_type } = config;

    switch (data_type) {
      case "number":
        return Number(rawValue);
      case "boolean":
        return rawValue === "true";
      case "json":
        try {
          return JSON.parse(rawValue);
        } catch {
          logger.warn(
            `Failed to parse JSON config: ${config.key}`,
            "AppConfigService",
          );
          return rawValue;
        }
      case "string":
      default:
        return rawValue;
    }
  }

  /**
   * Helper: Convert value to string for database storage
   */
  private stringifyConfigValue(
    value: string | number | boolean | object | null,
    dataType: string,
  ): string {
    switch (dataType) {
      case "json":
        return typeof value === "string" ? value : JSON.stringify(value);
      case "boolean":
        return String(Boolean(value));
      case "number":
        return String(Number(value));
      default:
        return String(value);
    }
  }

  /**
   * Get configuration for email settings (migrated from email_configs table)
   */
  async getEmailConfig(): Promise<
    ServiceResult<Record<string, string | number | boolean | object | null>>
  > {
    return this.getByCategory("email");
  }

  /**
   * Get configuration for webhook settings (migrated from webhook_config table)
   */
  async getWebhookConfig(): Promise<
    ServiceResult<Record<string, string | number | boolean | object | null>>
  > {
    return this.getByCategory("webhook");
  }

  /**
   * Set encrypted configuration value for sensitive data
   */
  async setEncryptedConfig(
    key: string,
    encryptedValue: string,
    options: {
      description?: string;
      category?: string;
    } = {},
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { description, category = "general" } = options;

        const { error } = await supabase.from("app_config").upsert({
          key,
          encrypted_value: encryptedValue,
          value: null, // Clear plain value when setting encrypted
          description,
          category,
          is_encrypted: true,
          updated_at: new Date().toISOString(),
        });

        if (error) {
          throw new Error(`Failed to set encrypted config: ${error.message}`);
        }

        // Clear cache for this key
        this.cache.delete(key);
        this.cacheExpiry.delete(key);

        logger.info(`Encrypted config updated: ${key}`, "AppConfigService");
      },
      "setEncryptedConfig",
      { key },
    );
  }

  /**
   * Get all configurations for a specific purpose (replaces old table queries)
   */
  async getConfigurationSummary(): Promise<
    ServiceResult<Record<string, ConfigSummary>>
  > {
    return this.execute(async () => {
      const { data, error } = await supabase.from("config_summary").select("*");

      if (error) {
        throw new Error(
          `Failed to fetch configuration summary: ${error.message}`,
        );
      }

      const summary: Record<string, ConfigSummary> = {};
      if (data) {
        for (const row of data) {
          summary[row.category] = {
            total: row.total_configs as number,
            active: row.active_configs as number,
            encrypted: row.encrypted_configs as number,
            public: row.public_configs as number,
          };
        }
      }

      return summary;
    }, "getConfigurationSummary");
  }

  /**
   * Migrate data from old configuration tables (for admin use)
   */
  async migrateOldConfigurations(): Promise<
    ServiceResult<{ migrated: number; errors: string[] }>
  > {
    return this.execute(async () => {
      const errors: string[] = [];
      let migrated = 0;

      try {
        // Check if old tables exist and migrate webhook configurations
        const { data: webhookConfigs, error: webhookError } = await supabase
          .from("webhook_config")
          .select("*");

        if (!webhookError && webhookConfigs) {
          for (const config of webhookConfigs) {
            try {
              await this.set(`webhook.${config.name}.url`, config.url, {
                category: "webhook",
                description: `Webhook URL for ${config.name}`,
              });

              if (config.secret_key) {
                await this.setEncryptedConfig(
                  `webhook.${config.name}.secret_key`,
                  config.secret_key,
                  {
                    category: "webhook",
                    description: `Webhook secret for ${config.name}`,
                  },
                );
              }
              migrated++;
            } catch (error) {
              errors.push(
                `Failed to migrate webhook ${config.name}: ${error.message}`,
              );
            }
          }
        }

        // Skip checking old email_configs table as it no longer exists
        // Migration has already been completed to app_config table
        const emailConfigs = null;
        const emailError = null;

        if (!emailError && emailConfigs && emailConfigs.length > 0) {
          const config = emailConfigs[0]; // Get active config
          try {
            await this.set("email.method", config.email_method, {
              category: "email",
              description: `Email delivery method: ${config.config_name}`,
            });

            if (config.smtp_host) {
              await this.set("email.smtp.host", config.smtp_host, {
                category: "email",
              });
              migrated++;
            }

            if (config.smtp_username) {
              await this.setEncryptedConfig(
                "email.smtp.username",
                config.smtp_username,
                { category: "email" },
              );
              migrated++;
            }

            if (config.smtp_password) {
              await this.setEncryptedConfig(
                "email.smtp.password",
                config.smtp_password,
                { category: "email" },
              );
              migrated++;
            }
          } catch (error) {
            errors.push(`Failed to migrate email config: ${error.message}`);
          }
        }
      } catch (error) {
        errors.push(`Migration error: ${error.message}`);
      }

      return { migrated, errors };
    }, "migrateOldConfigurations");
  }

  /**
   * Convenience methods for common configurations
   */
  static async getSidebarConfig() {
    const instance = AppConfigService.getInstance();
    return instance.getMultiple(
      [
        "sidebar.cookie_name",
        "sidebar.cookie_max_age",
        "sidebar.width",
        "sidebar.width_mobile",
        "sidebar.width_icon",
        "sidebar.keyboard_shortcut",
      ],
      { publicOnly: true },
    );
  }

  static async getFileProcessingConfig() {
    const instance = AppConfigService.getInstance();
    return instance.getByCategory("file_processing");
  }

  static async getExcelConfig() {
    const instance = AppConfigService.getInstance();
    return instance.getByCategory("excel");
  }

  static async getEmailConfig() {
    const instance = AppConfigService.getInstance();
    return instance.getByCategory("email");
  }

  static async getWebhookConfig() {
    const instance = AppConfigService.getInstance();
    return instance.getByCategory("webhook");
  }
}

// Export singleton instance
export const appConfigService = AppConfigService.getInstance();
