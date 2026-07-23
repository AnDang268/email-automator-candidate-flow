/**
 * Dynamic Email Service - Gets SMTP config from app_config table
 */

import { supabase } from "@/integrations/supabase/client";
import { APP_INFO } from "@/config/constants";

interface SMTPConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from_name: string;
  from_email: string;
}

export class DynamicEmailService {
  private static configCache: SMTPConfig | null = null;
  private static lastFetch = 0;
  private static CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Get SMTP configuration from app_config table
   */
  static async getSMTPConfig(): Promise<SMTPConfig> {
    // Return cached config if still fresh
    const now = Date.now();
    if (this.configCache && now - this.lastFetch < this.CACHE_DURATION) {
      return this.configCache;
    }

    try {
      console.log("📧 Fetching SMTP config from app_config...");

      // Fetch SMTP config from app_config table
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .in("key", [
          "email.smtp.gmail.host",
          "email.smtp.gmail.port",
          "email.smtp.gmail.user",
          "email.smtp.gmail.password",
        ]);

      if (error) {
        console.error("❌ Error fetching SMTP config:", error);
        return this.getFallbackConfig();
      }

      // Build config object from results
      const config: any = {};
      data.forEach((row) => {
        const value = row.is_encrypted ? row.encrypted_value : row.value;

        switch (row.key) {
          case "email.smtp.gmail.host":
            config.host = value;
            break;
          case "email.smtp.gmail.port":
            config.port = parseInt(value);
            break;
          case "email.smtp.gmail.user":
            config.user = value;
            config.from_email = value; // Use same email as from
            break;
          case "email.smtp.gmail.password":
            config.password = value;
            break;
        }
      });

      // Add default from_name
      config.from_name = APP_INFO.DEFAULT_FROM_NAME;

      // Validate config
      if (!config.host || !config.user || !config.password) {
        console.warn("⚠️ Incomplete SMTP config, using fallback");
        return this.getFallbackConfig();
      }

      console.log("✅ SMTP config loaded from database:", {
        host: config.host,
        port: config.port,
        user: config.user,
        from_name: config.from_name,
      });

      // Cache the config
      this.configCache = config;
      this.lastFetch = now;

      return config;
    } catch (error) {
      console.error("❌ Error in getSMTPConfig:", error);
      return this.getFallbackConfig();
    }
  }

  /**
   * Send email using dynamic SMTP config
   */
  static async sendEmail(
    to: string,
    subject: string,
    textContent?: string,
    htmlContent?: string,
  ): Promise<{ success: boolean; message: string; messageId?: string }> {
    try {
      const config = await this.getSMTPConfig();

      console.log("📧 Sending email with dynamic config:", {
        to,
        subject,
        fromConfig: config.from_email,
        hasHtml: !!htmlContent,
        hasText: !!textContent,
      });

      // Call the /api/email endpoint with dynamic config
      const response = await fetch("/api/email-dynamic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to,
          subject,
          textContent,
          htmlContent,
          smtpConfig: {
            host: config.host,
            port: config.port,
            user: config.user,
            password: config.password,
            from_name: config.from_name,
            from_email: config.from_email,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "API call failed");
      }

      return result;
    } catch (error) {
      console.error("❌ Error in DynamicEmailService.sendEmail:", error);
      return {
        success: false,
        message: `Failed to send email: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Fallback SMTP configuration
   */
  private static getFallbackConfig(): SMTPConfig {
    return {
      host: "smtp.gmail.com",
      port: 587,
      user: "nhansu@kienthanhtin.com",
      password: "dywf pumi yofk tpbv", // Keep as fallback
      from_name: APP_INFO.DEFAULT_FROM_NAME,
      from_email: "nhansu@kienthanhtin.com",
    };
  }
}
