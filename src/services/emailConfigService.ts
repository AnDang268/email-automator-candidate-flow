import { supabase } from "@/integrations/supabase/client";
import { EmailConfig, EmailConfigInsert, EmailConfigUpdate, SMTPTestResult } from "@/types/emailConfig";

export class EmailConfigService {
  /**
   * Get all email configurations
   */
  static async getAllConfigs(): Promise<EmailConfig[]> {
    try {
      const { data, error } = await supabase
        .from("email_configs")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching email configs:", error);
      throw error;
    }
  }

  /**
   * Get active email configuration
   */
  static async getActiveConfig(): Promise<EmailConfig | null> {
    try {
      console.log('📧 EmailConfigService: Fetching active config...');
      const { data, error } = await supabase
        .from("email_configs")
        .select("*")
        .eq("is_active", true)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No active config found
          console.log('⚠️ EmailConfigService: No active email config found');
          return null;
        }
        console.error('❌ EmailConfigService: Database error:', error);
        throw error;
      }

      console.log('✅ EmailConfigService: Active config found:', data?.config_name);
      return data || null;
    } catch (error) {
      console.error("❌ EmailConfigService: Error fetching active email config:", error);
      // Return null instead of throwing to prevent component crash
      return null;
    }
  }

  /**
   * Create new email configuration
   */
  static async createConfig(config: EmailConfigInsert): Promise<EmailConfig> {
    try {
      const { data, error } = await supabase
        .from("email_configs")
        .insert(config)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error creating email config:", error);
      throw error;
    }
  }

  /**
   * Update email configuration
   */
  static async updateConfig(config: EmailConfigUpdate): Promise<EmailConfig> {
    try {
      const { id, ...updateData } = config;
      const { data, error } = await supabase
        .from("email_configs")
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error updating email config:", error);
      throw error;
    }
  }

  /**
   * Delete email configuration
   */
  static async deleteConfig(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("email_configs")
        .delete()
        .eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error deleting email config:", error);
      throw error;
    }
  }

  /**
   * Switch active configuration
   */
  static async switchActiveConfig(configId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc("switch_email_config", {
        config_id: configId
      });

      if (error) throw error;
      return data || true;
    } catch (error) {
      console.error("Error switching email config:", error);
      throw error;
    }
  }

  /**
   * Test SMTP connection
   */
  static async testSMTPConnection(
    host: string,
    port: number,
    username: string,
    password: string,
    useTls: boolean = true
  ): Promise<SMTPTestResult> {
    try {
      const { data, error } = await supabase.rpc("test_smtp_connection", {
        p_host: host,
        p_port: port,
        p_username: username,
        p_password: password,
        p_use_tls: useTls
      });

      if (error) throw error;
      return data as SMTPTestResult;
    } catch (error) {
      console.error("Error testing SMTP connection:", error);
      return {
        success: false,
        message: `Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Send test email using direct SMTP
   */
  static async sendTestEmail(
    configId: string,
    toEmail: string,
    subject: string = "Test Email từ HR System",
    body: string = "Đây là email test từ hệ thống HR để kiểm tra cấu hình email."
  ): Promise<{ success: boolean; message: string }> {
    try {
      const config = await this.getConfigById(configId);
      if (!config) {
        throw new Error("Email configuration not found");
      }

      if (config.email_method !== 'DIRECT') {
        throw new Error("Test email only available for DIRECT method");
      }

      // Call Edge Function to send email
      const { data, error } = await supabase.functions.invoke('send-direct-email', {
        body: {
          to: toEmail,
          subject,
          body: `${body}\n\nThông tin cấu hình:\n- Tên: ${config.config_name}\n- SMTP Host: ${config.smtp_host}\n- From Email: ${config.smtp_from_email}\n\nNếu bạn nhận được email này, cấu hình đã hoạt động chính xác.\n\nTrân trọng,\nHR System`,
          isHtml: false,
          configId
        }
      });

      if (error) {
        throw error;
      }

      if (data?.success) {
        return {
          success: true,
          message: `Email test đã được gửi thành công đến ${toEmail}`
        };
      } else {
        return {
          success: false,
          message: data?.error || "Không thể gửi email test"
        };
      }
    } catch (error) {
      console.error("Error sending test email:", error);
      return {
        success: false,
        message: `Lỗi gửi email test: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get configuration by ID
   */
  static async getConfigById(id: string): Promise<EmailConfig | null> {
    try {
      const { data, error } = await supabase
        .from("email_configs")
        .select("*")
        .eq("id", id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data || null;
    } catch (error) {
      console.error("Error fetching email config by ID:", error);
      throw error;
    }
  }

  /**
   * Validate SMTP configuration
   */
  static validateSMTPConfig(config: Partial<EmailConfig>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (config.email_method === 'DIRECT') {
      if (!config.smtp_host) errors.push("SMTP Host is required");
      if (!config.smtp_port || config.smtp_port < 1 || config.smtp_port > 65535) {
        errors.push("Valid SMTP Port is required (1-65535)");
      }
      if (!config.smtp_username) errors.push("SMTP Username is required");
      if (!config.smtp_password) errors.push("SMTP Password is required");
      if (!config.smtp_from_email) errors.push("From Email is required");
      if (!config.smtp_from_name) errors.push("From Name is required");

      // Validate email format
      if (config.smtp_from_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.smtp_from_email)) {
        errors.push("Invalid From Email format");
      }
    }

    if (!config.config_name) errors.push("Configuration Name is required");

    return {
      isValid: errors.length === 0,
      errors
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
        lastUsed: null
      };
    } catch (error) {
      console.error("Error fetching config stats:", error);
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null
      };
    }
  }
}
