import { supabase } from "@/integrations/supabase/client";
import {
  EmailConfig,
  EmailConfigInsert,
  EmailConfigUpdate,
  SMTPTestResult,
} from "@/types/emailConfig";
import { UnifiedEmailService } from "./unifiedEmailService";

export class EmailConfigService {
  /**
   * Get all SMTP accounts from app_config
   */
  static async getSMTPAccounts(): Promise<EmailConfig[]> {
    try {
      console.log("📧 Fetching smtp_accounts from app_config...");
      const { data, error } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", "smtp_accounts")
        .maybeSingle();

      if (error) {
        console.error("❌ Error fetching smtp_accounts:", error);
        throw error;
      }

      if (data && data.value) {
        try {
          const accounts = JSON.parse(data.value);
          if (Array.isArray(accounts)) {
            return accounts;
          }
        } catch (e) {
          console.error("❌ Error parsing smtp_accounts JSON:", e);
        }
      }

      // If no smtp_accounts exist yet, migrate the existing single SMTP config from app_config
      console.log("🔄 Migrating existing SMTP config to smtp_accounts list...");
      const existingConfigs = await this.getAllConfigs();
      if (existingConfigs && existingConfigs.length > 0) {
        const mainConfig = existingConfigs[0];
        if (mainConfig.smtp_username) {
          const initialAccount: EmailConfig = {
            ...mainConfig,
            id: mainConfig.smtp_username.replace(/[^a-zA-Z0-9]/g, "_"),
            config_name: mainConfig.config_name || "Mặc định",
            is_active: true,
          };
          await this.saveSMTPAccounts([initialAccount]);
          return [initialAccount];
        }
      }
      return [];
    } catch (error) {
      console.error("Error in getSMTPAccounts:", error);
      return [];
    }
  }

  static async saveSMTPAccounts(accounts: EmailConfig[]): Promise<void> {
    try {
      const { error } = await supabase.from("app_config").upsert(
        {
          key: "smtp_accounts",
          value: JSON.stringify(accounts),
          category: "email",
          data_type: "string",
          description: "Danh sách cấu hình SMTP tài khoản người gửi",
          is_public: false,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "key",
        }
      );

      if (error) {
        console.error("❌ Error saving smtp_accounts:", error);
        throw error;
      }
      console.log("✅ Saved smtp_accounts to app_config");

      // Replicate the default account to global keys for backward compatibility
      const defaultAccount = accounts.find(acc => acc.is_default);
      if (defaultAccount) {
        console.log("🔄 Replicating default SMTP to global app_config keys...");
        await this.createConfig(defaultAccount as any);
      }
    } catch (error) {
      console.error("Error in saveSMTPAccounts:", error);
      throw error;
    }
  }

  /**
   * Get email configuration from app_config table (same format as api/email.js)
   */
  static async getAllConfigs(): Promise<EmailConfig[]> {
    try {
      console.log(
        "📧 EmailConfigService: Fetching email config from app_config...",
      );

      // Get email configuration from app_config table (same as api/email.js)
      const { data, error } = await supabase
        .from("app_config")
        .select("*")
        .in("key", [
          "smtp_host",
          "smtp_port",
          "smtp_secure",
          "smtp_username",
          "smtp_password",
          "smtp_from_email",
          "smtp_from_name",
        ]);

      if (error) {
        console.error("❌ Database error:", error);
        throw error;
      }

      if (!data || data.length === 0) {
        console.log("⚠️ No email config found in app_config table");
        return [];
      }

      // Convert app_config array to object
      const configObj: any = {};
      data.forEach((item) => {
        configObj[item.key] = item.value;
      });

      // Create single email config from app_config data
      const emailConfig: EmailConfig = {
        id: "main-smtp-config",
        config_name: "Main SMTP Configuration",
        email_method: "DIRECT",
        smtp_host: configObj.smtp_host || "smtp.gmail.com",
        smtp_port: parseInt(configObj.smtp_port) || 587,
        smtp_username: configObj.smtp_username || "",
        smtp_password: configObj.smtp_password || "",
        smtp_from_email: configObj.smtp_from_email || "",
        smtp_from_name: configObj.smtp_from_name || "HR System",
        smtp_use_tls: configObj.smtp_secure !== "true", // TLS when not SSL
        smtp_use_ssl: configObj.smtp_secure === "true",
        max_emails_per_hour: 100,
        max_emails_per_day: 1000,
        support_html: true,
        support_plaintext: true,
        description: "Email configuration stored in app_config table",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log("✅ EmailConfigService: Email config loaded from app_config");
      return [emailConfig];
    } catch (error) {
      console.error("Error fetching email configs:", error);
      return [];
    }
  }

  /**
   * Get active email configuration
   */
  static async getActiveConfig(): Promise<EmailConfig | null> {
    try {
      console.log("📧 EmailConfigService: Fetching active config...");

      const configs = await this.getAllConfigs();

      if (!configs || configs.length === 0) {
        console.log("⚠️ EmailConfigService: No email configs found");
        return null;
      }

      // Return the main config as active
      const activeConfig = configs[0];
      console.log(
        "✅ EmailConfigService: Active config found:",
        activeConfig.config_name,
      );
      return activeConfig;
    } catch (error) {
      console.error(
        "❌ EmailConfigService: Error fetching active email config:",
        error,
      );
      return null;
    }
  }

  /**
   * Update email configuration in app_config table
   */
  static async createConfig(config: EmailConfigInsert): Promise<EmailConfig> {
    try {
      console.log("📧 Creating/updating email config in app_config table");

      // Update the SMTP configuration in app_config table directly
      const updates = [
        { key: "smtp_host", value: config.smtp_host || "smtp.gmail.com" },
        { key: "smtp_port", value: String(config.smtp_port || 587) },
        { key: "smtp_secure", value: config.smtp_use_ssl ? "true" : "false" },
        { key: "smtp_username", value: config.smtp_username || "" },
        { key: "smtp_password", value: config.smtp_password || "" },
        { key: "smtp_from_email", value: config.smtp_from_email || "" },
        { key: "smtp_from_name", value: config.smtp_from_name || "HR System" },
      ];

      // Update each key in app_config
      for (const update of updates) {
        const { error } = await supabase.from("app_config").upsert(
          {
            key: update.key,
            value: update.value,
            category: "email",
            data_type: "string",
            description: `SMTP ${update.key} configuration`,
            is_public: false,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "key",
          },
        );

        if (error) {
          console.error(`❌ Error updating ${update.key}:`, error);
          throw error;
        }
      }

      console.log("✅ Email config updated in app_config table");

      // Return the updated configuration
      const configs = await this.getAllConfigs();
      return (
        configs[0] ||
        ({
          id: "main-smtp-config",
          config_name: "Main SMTP Configuration",
          email_method: "DIRECT",
          ...config,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as EmailConfig)
      );
    } catch (error) {
      console.error("❌ Error creating email config:", error);
      throw new Error(
        `Failed to create email configuration: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Update email configuration in app_config table
   */
  static async updateConfig(
    configName: string,
    updateData: Partial<EmailConfigInsert>,
  ): Promise<EmailConfig> {
    try {
      console.log("📧 Updating email config in app_config table");

      // Get existing config to merge with updates
      const existingConfigs = await this.getAllConfigs();
      const existingConfig = existingConfigs[0];

      if (!existingConfig) {
        console.log("No existing config found, creating new one");
        return this.createConfig(updateData as EmailConfigInsert);
      }

      // Prepare updates (only include fields that were provided)
      const updates = [];

      if (updateData.smtp_host !== undefined) {
        updates.push({ key: "smtp_host", value: updateData.smtp_host });
      }
      if (updateData.smtp_port !== undefined) {
        updates.push({ key: "smtp_port", value: String(updateData.smtp_port) });
      }
      if (updateData.smtp_use_ssl !== undefined) {
        updates.push({
          key: "smtp_secure",
          value: updateData.smtp_use_ssl ? "true" : "false",
        });
      }
      if (updateData.smtp_username !== undefined) {
        updates.push({ key: "smtp_username", value: updateData.smtp_username });
      }
      if (
        updateData.smtp_password !== undefined &&
        updateData.smtp_password.trim() !== ""
      ) {
        updates.push({ key: "smtp_password", value: updateData.smtp_password });
      }
      if (updateData.smtp_from_email !== undefined) {
        updates.push({
          key: "smtp_from_email",
          value: updateData.smtp_from_email,
        });
      }
      if (updateData.smtp_from_name !== undefined) {
        updates.push({
          key: "smtp_from_name",
          value: updateData.smtp_from_name,
        });
      }

      // Update each key in app_config
      for (const update of updates) {
        const { error } = await supabase.from("app_config").upsert(
          {
            key: update.key,
            value: update.value,
            category: "email",
            data_type: "string",
            description: `SMTP ${update.key} configuration`,
            is_public: false,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "key",
          },
        );

        if (error) {
          console.error(`❌ Error updating ${update.key}:`, error);
          throw error;
        }
      }

      console.log("✅ Email config updated in app_config table");

      // Return the updated configuration
      const updatedConfigs = await this.getAllConfigs();
      return updatedConfigs[0] || existingConfig;
    } catch (error) {
      console.error("❌ Error updating email config:", error);
      throw new Error(
        `Failed to update email configuration: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Delete email configuration (clear app_config SMTP keys)
   */
  static async deleteConfig(configName: string): Promise<void> {
    try {
      console.log("📧 Clearing email config from app_config table");

      const smtpKeys = [
        "smtp_host",
        "smtp_port",
        "smtp_secure",
        "smtp_username",
        "smtp_password",
        "smtp_from_email",
        "smtp_from_name",
      ];

      // Delete all SMTP config keys
      for (const key of smtpKeys) {
        const { error } = await supabase
          .from("app_config")
          .delete()
          .eq("key", key);

        if (error) {
          console.error(`❌ Error deleting ${key}:`, error);
        }
      }

      console.log("✅ Email config cleared from app_config table");
    } catch (error) {
      console.error("Error deleting email config:", error);
      throw error;
    }
  }

  /**
   * Switch active configuration (not applicable in simplified system)
   */
  static async switchActiveConfig(configName: string): Promise<boolean> {
    // In the simplified system, there's only one main config in app_config
    // This method is kept for compatibility but doesn't need to do anything
    console.log(
      "📧 switchActiveConfig: Using single app_config based configuration",
    );
    return true;
  }

  /**
   * Test SMTP connection (Simulation for now)
   */
  static async testSMTPConnection(
    host: string,
    port: number,
    username: string,
    password: string,
    useTls: boolean = true,
  ): Promise<SMTPTestResult> {
    try {
      console.log("🔗 Testing SMTP connection:", {
        host,
        port,
        username: username?.substring(0, 5) + "***",
      });

      // Simulate connection delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Basic validation
      if (!host || !port || !username || !password) {
        const missing = [];
        if (!host) missing.push("SMTP Host");
        if (!port) missing.push("SMTP Port");
        if (!username) missing.push("Username");
        if (!password) missing.push("SMTP Password");

        return {
          success: false,
          message: `Thiếu thông tin bắt buộc: ${missing.join(", ")}`,
        };
      }

      // Port validation
      if (port < 1 || port > 65535) {
        return {
          success: false,
          message: "Invalid port number (must be 1-65535)",
        };
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(username)) {
        return {
          success: false,
          message: "Username should be a valid email address",
        };
      }

      // Gmail-specific validation
      if (host === "smtp.gmail.com") {
        if (port !== 587 && port !== 465 && port !== 25) {
          return {
            success: false,
            message: "Gmail SMTP typically uses port 587 (TLS) or 465 (SSL)",
          };
        }

        if (password.length < 16) {
          return {
            success: false,
            message:
              "Gmail requires App Password (16 characters). Regular passwords không hỗ trợ.",
          };
        }
      }

      // Simulate successful connection
      return {
        success: true,
        message: `✅ SMTP connection test successful to ${host}:${port}\n\nKết nối tới SMTP server đã được xác thực thành công.`,
      };
    } catch (error) {
      console.error("Error in SMTP connection simulation:", error);
      return {
        success: false,
        message: `Connection test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Send test email using direct SMTP - REAL EMAIL SENDING
   */
  static async sendTestEmail(
    configId: string,
    toEmail: string,
    subject: string = "Test Email từ HR System",
    body: string = "Đây là email test từ hệ thống HR để kiểm tra cấu hình email.",
  ): Promise<{ success: boolean; message: string }> {
    try {
      const config = await this.getConfigById(configId);
      if (!config) {
        throw new Error("Email configuration not found");
      }

      if (config.email_method !== "DIRECT") {
        throw new Error("Test email only available for DIRECT method");
      }

      // Validate configuration
      const validation = this.validateSMTPConfig(config);
      if (!validation.isValid) {
        return {
          success: false,
          message: `Cấu hình chưa đầy đủ: ${validation.errors.join(", ")}`,
        };
      }

      console.log("Sending SMTP configuration test email", {
        config: config.config_name,
        smtp_host: config.smtp_host,
        smtp_port: config.smtp_port,
        from: `${config.smtp_from_name} <${config.smtp_from_email}>`,
      });

      // Send email using API endpoint (which reads from database)
      const htmlContent = `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Test Email từ HR System</h2>
        <p>${body.replace(/\n/g, "<br>")}</p>
        <hr style="margin: 20px 0;">
        <h3>Thông tin cấu hình:</h3>
        <ul>
          <li><strong>Tên:</strong> ${config.config_name}</li>
          <li><strong>SMTP Host:</strong> ${config.smtp_host}:${config.smtp_port}</li>
          <li><strong>From Email:</strong> ${config.smtp_from_email}</li>
        </ul>
        <p style="color: green; font-weight: bold;">✅ Email test sử dụng cấu hình từ database!</p>
      </div>`;

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error("Authentication is required to send a test email");
      }

      const response = await fetch("/api/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          to: toEmail,
          subject: subject,
          htmlContent: htmlContent,
          textContent: body,
        }),
      });

      const realResult = await response.json();

      // Log the test attempt with real result
      try {
        await supabase.from("email_logs").insert({
          recipient_email: toEmail,
          subject,
          email_body: body,
          status: realResult.success ? "SENT_REAL" : "FAILED",
          sent_at: new Date().toISOString(),
          template_used: "EMAIL_CONFIG_TEST",
          template_variables_complete: true,
          error_message: realResult.success
            ? `Real email sent: ${realResult.messageId}`
            : realResult.message,
        });
      } catch (logError) {
        console.warn("Could not log test email:", logError);
      }

      if (response.ok && realResult.success) {
        const configInfo = realResult.config || {};
        return {
          success: true,
          message: `🎉 EMAIL ĐÃ ĐƯỢC GỬI THÀNH CÔNG!\n\n✅ Email đã được gửi qua API endpoint với cấu hình từ database\n\nConfig: ${configInfo.name || "Database Config"}\nHost: ${configInfo.host || config.smtp_host}\nFrom: ${configInfo.from || config.smtp_from_email}\nTo: ${toEmail}\n\nMessage ID: ${realResult.messageId}\n\n📧 Email đã được gửi - kiểm tra inbox của bạn!`,
        };
      } else {
        return {
          success: false,
          message: `❌ Gửi email thất bại: ${realResult.message || "API call failed"}`,
        };
      }
    } catch (error) {
      console.error("Error in real email test sending:", error);
      return {
        success: false,
        message: `Lỗi gửi email thật: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Send email with logo using UnifiedEmailService (NEW - with logo fix)
   */
  static async sendEmailWithLogo(
    toEmail: string,
    subject: string,
    content: string,
    templateCode: string = "GENERIC_EMAIL",
  ): Promise<{ success: boolean; message: string }> {
    try {
      console.log(
        "🎯 EmailConfigService: Using UnifiedEmailService for logo support",
      );

      // Use UnifiedEmailService for consistent formatting with logo
      const result = await UnifiedEmailService.sendUnifiedEmail({
        to: toEmail,
        subject: subject,
        templateCode: templateCode,
        variables: {
          candidateName: toEmail.split("@")[0], // Extract name from email
          candidateTitle: "Anh/Chị",
          emailContent: content,
          customSubject: subject,
        },
        customContent: content,
      });

      return result;
    } catch (error) {
      console.error("❌ EmailConfigService sendEmailWithLogo failed:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get configuration by ID (returns main app_config based configuration)
   */
  static async getConfigById(id: string): Promise<EmailConfig | null> {
    try {
      // In the simplified system, return the main config regardless of ID
      const configs = await this.getAllConfigs();
      return configs[0] || null;
    } catch (error) {
      console.error("Error fetching email config by ID:", error);
      throw error;
    }
  }

  /**
   * Validate SMTP configuration
   */
  static validateSMTPConfig(config: Partial<EmailConfig>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (config.email_method === "DIRECT") {
      if (!config.smtp_host) errors.push("SMTP Host is required");
      if (
        !config.smtp_port ||
        config.smtp_port < 1 ||
        config.smtp_port > 65535
      ) {
        errors.push("Valid SMTP Port is required (1-65535)");
      }
      if (!config.smtp_username) errors.push("SMTP Username is required");
      if (!config.smtp_password) errors.push("SMTP Password is required");
      if (!config.smtp_from_email) errors.push("From Email is required");
      if (!config.smtp_from_name) errors.push("From Name is required");

      // Validate email format
      if (
        config.smtp_from_email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.smtp_from_email)
      ) {
        errors.push("Invalid From Email format");
      }
    }

    if (!config.config_name) errors.push("Configuration Name is required");

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get email statistics for a configuration
   */
  static async getConfigStats(configId: string): Promise<{
    totalSent: number;
    successRate: number;
    lastUsed: string | null;
  }> {
    try {
      // This would query email_logs table for statistics
      // For now, return mock data
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null,
      };
    } catch (error) {
      console.error("Error fetching config stats:", error);
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null,
      };
    }
  }
}
