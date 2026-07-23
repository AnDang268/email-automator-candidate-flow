/**
 * Unified Configuration Service
 * Provides unified access to app_config table with backward compatibility
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";
import { configAuditService } from "./configAuditService";

export interface ConfigValue {
  key: string;
  value?: string;
  encrypted_value?: string;
  description?: string;
  category: string;
  data_type: "string" | "number" | "boolean" | "json";
  is_encrypted: boolean;
  is_public: boolean;
  is_active: boolean;
}

export interface EmailConfig {
  config_name: string;
  email_method: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  smtp_from_email?: string;
  smtp_from_name?: string;
  smtp_use_tls?: boolean;
  smtp_use_ssl?: boolean;
  max_emails_per_hour?: number;
  max_emails_per_day?: number;
  support_html?: boolean;
  support_plaintext?: boolean;
  description?: string;
}

export interface WebhookConfig {
  name: string;
  url: string;
  secret_key?: string;
  is_active: boolean;
}

class ConfigService {
  // In-memory cache to prevent repeated DB queries
  private configCache: Map<
    string,
    { value: string | null; timestamp: number }
  > = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute cache

  /**
   * Get a single configuration value with caching
   */
  async getConfig(key: string, defaultValue?: string): Promise<string | null> {
    try {
      // Check cache first
      const cached = this.configCache.get(key);
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.value ?? defaultValue ?? null;
      }

      const { data, error } = await supabase
        .from("app_config")
        .select("value, encrypted_value")
        .eq("key", key)
        .eq("is_active", true)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // Not found
          // Cache the miss
          this.configCache.set(key, {
            value: defaultValue ?? null,
            timestamp: Date.now(),
          });
          return defaultValue || null;
        }
        throw error;
      }

      const value = data.value || data.encrypted_value || defaultValue || null;

      // Cache the result
      this.configCache.set(key, { value, timestamp: Date.now() });

      return value;
    } catch (error) {
      logger.error("Error getting config:", { key, error });
      return defaultValue || null;
    }
  }

  /**
   * Clear the cache (useful after config updates)
   */
  clearCache(): void {
    this.configCache.clear();
  }

  /**
   * Clear a specific cache entry
   */
  clearCacheEntry(key: string): void {
    this.configCache.delete(key);
  }

  /**
   * Get multiple configuration values by category
   */
  async getConfigsByCategory(category: string): Promise<ConfigValue[]> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("*")
        .eq("category", category)
        .eq("is_active", true)
        .order("key");

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error("Error getting configs by category:", { category, error });
      return [];
    }
  }

  /**
   * Get all public configurations (for client-side use)
   */
  async getPublicConfigs(): Promise<Record<string, string>> {
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("is_public", true)
        .eq("is_active", true);

      if (error) throw error;

      const configs: Record<string, string> = {};
      data?.forEach((config) => {
        if (config.value) {
          configs[config.key] = config.value;
        }
      });

      return configs;
    } catch (error) {
      logger.error("Error getting public configs:", error);
      return {};
    }
  }

  /**
   * Set a configuration value with audit tracking
   */
  async setConfig(
    key: string,
    value: string,
    options: {
      description?: string;
      category?: string;
      data_type?: "string" | "number" | "boolean" | "json";
      is_encrypted?: boolean;
      is_public?: boolean;
      changed_by?: string;
      change_reason?: string;
    } = {},
  ): Promise<boolean> {
    try {
      // Get old value for audit trail
      const oldValue = await this.getConfig(key);

      const configData = {
        key,
        [options.is_encrypted ? "encrypted_value" : "value"]: value,
        description: options.description,
        category: options.category || "general",
        data_type: options.data_type || "string",
        is_encrypted: options.is_encrypted || false,
        is_public: options.is_public || false,
        is_active: true,
        updated_at: new Date().toISOString(),
        updated_by: options.changed_by || "system",
        change_reason: options.change_reason,
      };

      const { error } = await supabase
        .from("app_config")
        .upsert(configData, { onConflict: "key" });

      if (error) throw error;

      // Clear cache for this key
      this.clearCacheEntry(key);

      // Log the change for audit trail
      await configAuditService.logConfigChange(
        key,
        options.is_encrypted ? "[ENCRYPTED]" : value,
        oldValue,
        options.changed_by || "system",
        options.change_reason,
      );

      logger.info("Config updated with audit:", {
        key,
        changed_by: options.changed_by,
      });
      return true;
    } catch (error) {
      logger.error("Error setting config:", { key, error });
      return false;
    }
  }

  /**
   * Get email configuration (backward compatibility)
   */
  async getEmailConfig(configName: string): Promise<EmailConfig | null> {
    try {
      // Try to get from function first (new system)
      const { data: functionData, error: functionError } = await supabase.rpc(
        "get_email_config",
        { config_name_param: configName },
      );

      if (!functionError && functionData) {
        return functionData as EmailConfig;
      }

      // Old table no longer exists, return null
      console.warn(
        "email_configs table no longer exists, all data migrated to app_config",
      );
      return null;

      if (error) {
        if (error.code === "PGRST116") {
          // Not found
          return null;
        }
        throw error;
      }

      return data;
    } catch (error) {
      logger.error("Error getting email config:", { configName, error });
      return null;
    }
  }

  /**
   * Get all active email configurations
   */
  async getEmailConfigs(): Promise<EmailConfig[]> {
    try {
      // Try to get from app_config first
      const { data: appConfigData } = await supabase
        .from("app_config")
        .select("key, value")
        .like("key", "email.config.%")
        .not("key", "like", "%.password")
        .eq("is_active", true);

      if (appConfigData && appConfigData.length > 0) {
        return appConfigData.map((config) => {
          const parsed = JSON.parse(config.value || "{}");
          return parsed as EmailConfig;
        });
      }

      // Old table no longer exists, return empty array
      console.warn(
        "email_configs table no longer exists, all data migrated to app_config",
      );
      return [];

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error("Error getting email configs:", error);
      return [];
    }
  }

  /**
   * Get webhook configuration (backward compatibility)
   */
  async getWebhookConfig(webhookName: string): Promise<WebhookConfig | null> {
    try {
      // Try to get from function first (new system)
      const { data: functionData, error: functionError } = await supabase.rpc(
        "get_webhook_config",
        { webhook_name_param: webhookName },
      );

      if (!functionError && functionData) {
        return {
          name: webhookName,
          url: functionData.url,
          secret_key: functionData.secret_key,
          is_active: true,
        };
      }

      // Fallback to direct table query (old system)
      const { data, error } = await supabase
        .from("webhook_config")
        .select("*")
        .eq("name", webhookName)
        .eq("is_active", true)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // Not found
          return null;
        }
        throw error;
      }

      return {
        name: data.name,
        url: data.url,
        secret_key: data.secret_key,
        is_active: data.is_active,
      };
    } catch (error) {
      logger.error("Error getting webhook config:", { webhookName, error });
      return null;
    }
  }

  /**
   * Get all webhook configurations
   */
  async getWebhookConfigs(): Promise<WebhookConfig[]> {
    try {
      // Try to get from app_config first
      const { data: appConfigData } = await supabase
        .from("app_config")
        .select("key, value")
        .like("key", "webhook.%.url")
        .eq("is_active", true);

      if (appConfigData && appConfigData.length > 0) {
        const webhooks: WebhookConfig[] = [];

        for (const config of appConfigData) {
          const name = config.key.replace("webhook.", "").replace(".url", "");
          const secretKey = await this.getConfig(`webhook.${name}.secret_key`);

          webhooks.push({
            name: name.replace("_", " "),
            url: config.value || "",
            secret_key: secretKey || undefined,
            is_active: true,
          });
        }

        return webhooks;
      }

      // Fallback to old table
      const { data, error } = await supabase
        .from("webhook_config")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((webhook) => ({
        name: webhook.name,
        url: webhook.url,
        secret_key: webhook.secret_key,
        is_active: webhook.is_active,
      }));
    } catch (error) {
      logger.error("Error getting webhook configs:", error);
      return [];
    }
  }

  /**
   * Get Supabase configuration
   */
  async getSupabaseConfig(): Promise<{
    url: string;
    anonKey: string;
    projectRef: string;
  }> {
    try {
      const [url, anonKey, projectRef] = await Promise.all([
        this.getConfig("supabase.url", import.meta.env.VITE_SUPABASE_URL),
        this.getConfig(
          "supabase.anon_key",
          import.meta.env.VITE_SUPABASE_ANON_KEY,
        ),
        this.getConfig("supabase.project_ref", "gfsokdunlgahmjdarwaf"),
      ]);

      return {
        url: url || import.meta.env.VITE_SUPABASE_URL,
        anonKey: anonKey || import.meta.env.VITE_SUPABASE_ANON_KEY,
        projectRef: projectRef || "gfsokdunlgahmjdarwaf",
      };
    } catch (error) {
      logger.error("Error getting Supabase config:", error);

      // Fallback to environment variables
      return {
        url: import.meta.env.VITE_SUPABASE_URL,
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        projectRef: "gfsokdunlgahmjdarwaf",
      };
    }
  }

  /**
   * Delete a configuration
   */
  async deleteConfig(key: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("app_config")
        .update({ is_active: false })
        .eq("key", key);

      if (error) throw error;
      return true;
    } catch (error) {
      logger.error("Error deleting config:", { key, error });
      return false;
    }
  }

  /**
   * Check if migration is needed
   */
  async needsMigration(): Promise<boolean> {
    try {
      // Old tables have been removed, migration is complete
      return false;
    } catch (error) {
      logger.error("Error checking migration status:", error);
      return false;
    }
  }

  // ==========================
  // DYNAMIC HELPERS - Replace hardcoded values
  // ==========================

  /**
   * Batch get multiple configs (1 DB query instead of N queries)
   */
  private async getBatchConfigs(keys: string[]): Promise<Map<string, string>> {
    try {
      // Check what's in cache
      const results = new Map<string, string>();
      const keysToFetch: string[] = [];

      for (const key of keys) {
        const cached = this.configCache.get(key);
        if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
          if (cached.value) results.set(key, cached.value);
        } else {
          keysToFetch.push(key);
        }
      }

      // If all in cache, return early
      if (keysToFetch.length === 0) {
        return results;
      }

      // Batch fetch from DB
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value")
        .in("key", keysToFetch)
        .eq("is_active", true);

      if (!error && data) {
        data.forEach(
          (config: {
            key: string;
            value: string | null;
            encrypted_value: string | null;
          }) => {
            const value = config.value || config.encrypted_value;
            if (value) {
              results.set(config.key, value);
              // Cache it
              this.configCache.set(config.key, {
                value,
                timestamp: Date.now(),
              });
            }
          },
        );
      }

      return results;
    } catch (error) {
      logger.error("Error batch getting configs:", error);
      return new Map();
    }
  }

  /**
   * Get company information with fallback to hardcoded values (OPTIMIZED - 1 DB query)
   */
  async getCompanyInfo(): Promise<{
    name: string;
    address: string;
    branch_address: string;
    phone: string;
    website: string;
    tax_code: string;
  }> {
    const defaults = {
      "company.name": "CÔNG TY TNHH KIÊN THÀNH TÍN",
      "company.address": "30 Đường số 5, Phường Bình Phú, TP.HCM",
      "company.branch_address": "66 An Dương Vương, Phường An Lạc, TP.HCM",
      "company.phone": "(028) 3751 9135",
      "company.website": "www.kienthanhtin.com",
      "company.tax_code": "0311814107",
    };

    const configs = await this.getBatchConfigs(Object.keys(defaults));

    return {
      name: configs.get("company.name") || defaults["company.name"],
      address: configs.get("company.address") || defaults["company.address"],
      branch_address:
        configs.get("company.branch_address") ||
        defaults["company.branch_address"],
      phone: configs.get("company.phone") || defaults["company.phone"],
      website: configs.get("company.website") || defaults["company.website"],
      tax_code: configs.get("company.tax_code") || defaults["company.tax_code"],
    };
  }

  /**
   * Get email HR contact info with fallback to hardcoded values (OPTIMIZED - 1 DB query)
   */
  async getEmailHRInfo(): Promise<{
    company_email: string;
    hr_contact_name: string;
    hr_contact_title: string;
    hr_contact_phone: string;
  }> {
    const defaults = {
      "email.company_email": "nhansu@kienthanhtin.com",
      "email.hr_contact_name": "Trần Thúy Ngọc",
      "email.hr_contact_title": "Nhân viên Nhân sự hành chính",
      "email.hr_contact_phone": "0919 534 349",
    };

    const configs = await this.getBatchConfigs(Object.keys(defaults));

    return {
      company_email:
        configs.get("email.company_email") || defaults["email.company_email"],
      hr_contact_name:
        configs.get("email.hr_contact_name") ||
        defaults["email.hr_contact_name"],
      hr_contact_title:
        configs.get("email.hr_contact_title") ||
        defaults["email.hr_contact_title"],
      hr_contact_phone:
        configs.get("email.hr_contact_phone") ||
        defaults["email.hr_contact_phone"],
    };
  }

  /**
   * Get status options with fallback to hardcoded values
   */
  async getStatusOptions(): Promise<
    Array<{
      value: string;
      label: string;
      color: string;
      icon: string;
    }>
  > {
    const statusOptionsString = await this.getConfig("ui.status_options");

    if (statusOptionsString) {
      try {
        return JSON.parse(statusOptionsString);
      } catch (error) {
        logger.error("Error parsing status_options from database:", error);
      }
    }

    // Fallback to hardcoded values
    return [
      {
        value: "PENDING",
        label: "Chờ xử lý",
        color: "bg-yellow-100 text-yellow-800",
        icon: "⏳",
      },
      {
        value: "INTERVIEW",
        label: "Phỏng vấn",
        color: "bg-blue-100 text-blue-800",
        icon: "🎯",
      },
      {
        value: "ACCEPT",
        label: "Chấp nhận",
        color: "bg-green-100 text-green-800",
        icon: "✅",
      },
      {
        value: "REJECT",
        label: "Từ chối",
        color: "bg-red-100 text-red-800",
        icon: "❌",
      },
    ];
  }

  /**
   * Generate dynamic email signature using app_config data
   */
  async generateEmailSignature(): Promise<string> {
    const hrInfo = await this.getEmailHRInfo();
    const companyInfo = await this.getCompanyInfo();

    return `
<div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #e5e7eb;">
  <p style="margin: 0; font-size: 14px; color: #374151;">
    <strong>${hrInfo.hr_contact_name}</strong> - ${hrInfo.hr_contact_title}<br>
    Di động: <strong>${hrInfo.hr_contact_phone}</strong><br>
    Email: ${hrInfo.company_email} | Website: ${companyInfo.website}
  </p>
  <p style="margin: 8px 0 0 0; font-size: 12px; color: #6b7280;">
    <strong>${companyInfo.name}</strong><br>
    ${companyInfo.branch_address}
  </p>
</div>`.trim();
  }

  /**
   * Generate plain text email signature
   */
  async generatePlainTextSignature(): Promise<string> {
    const hrInfo = await this.getEmailHRInfo();
    const companyInfo = await this.getCompanyInfo();

    return `
---
${hrInfo.hr_contact_name} - ${hrInfo.hr_contact_title}
Di động: ${hrInfo.hr_contact_phone}
Email: ${hrInfo.company_email} | Website: ${companyInfo.website}

${companyInfo.name}
${companyInfo.branch_address}
`.trim();
  }

  /**
   * Get base URLs dynamically
   */
  async getBaseUrls(): Promise<{
    baseUrl: string;
    apiUrl: string;
    logoUrl: string;
  }> {
    // Import NETWORK constant for fallback
    const { NETWORK } = await import("@/config/constants");
    const defaultUrl =
      process.env.NODE_ENV === "production"
        ? NETWORK.PRODUCTION.BASE_URL
        : NETWORK.DEVELOPMENT.BASE_URL;
    const baseUrl =
      (await this.getConfig("general.base_url", defaultUrl)) || defaultUrl;
    return {
      baseUrl,
      apiUrl:
        (await this.getConfig("general.api_url", `${baseUrl}/api`)) ||
        `${baseUrl}/api`,
      logoUrl:
        (await this.getConfig(
          "general.logo_url",
          `${baseUrl}/logo-ktt-do.png`,
        )) || `${baseUrl}/logo-ktt-do.png`,
    };
  }

  /**
   * Get System Administrator contact info for system emails (activation, notifications, etc.)
   */

  async getSystemAdminInfo(): Promise<{
    name: string;
    email: string;
    phone: string;
    title: string;
  }> {
    try {
      // First try to get specific system admin config
      const [name, email, phone, title] = await Promise.all([
        this.getConfig("system.admin.name"),
        this.getConfig("system.admin.email"),
        this.getConfig("system.admin.phone"),
        this.getConfig("system.admin.title"),
      ]);

      // If specific admin info is missing, fallback to HR/Company info which is usually better maintained
      // This ensures we don't show "System Administrator" or hardcoded values if the DB has company info
      let fallbackEmail = "admin@kienthanhtin.com";
      let fallbackPhone = "";

      if (!email || !phone) {
        const hrInfo = await this.getEmailHRInfo();
        if (!email)
          fallbackEmail = hrInfo.company_email || "admin@kienthanhtin.com";
        if (!phone) fallbackPhone = hrInfo.hr_contact_phone || "";
      }

      return {
        name: name || "System Administrator",
        email: email || fallbackEmail,
        phone: phone || fallbackPhone || "0919 534 349", // Keep existing phone if no other source, as it seems to be the main hotline
        title: title || "System Administrator",
      };
    } catch (error) {
      logger.error("Error getting system admin info:", error);
      // Return safer fallback values
      return {
        name: "System Administrator",
        email: "admin@kienthanhtin.com",
        phone: "0919 534 349",
        title: "System Administrator",
      };
    }
  }
}

export const configService = new ConfigService();
export default configService;
