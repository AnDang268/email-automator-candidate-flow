import { supabase } from "@/integrations/supabase/client";
import { EmailConfig, EmailConfigInsert, EmailConfigUpdate, SMTPTestResult } from "@/types/emailConfig";
import { configService } from "@/services/configService";

export class EmailConfigService {
  /**
   * Get all email configurations
   */
  static async getAllConfigs(): Promise<EmailConfig[]> {
    try {
      const configs = await configService.getEmailConfigs();
      
      // Always ensure N8N config exists - check if missing
      const hasN8NConfig = configs.some(c => c.email_method === 'N8N');
      
      if (!hasN8NConfig) {
        console.log('🔄 No N8N config found, creating default N8N config...');
        
        const defaultN8NConfig: EmailConfigInsert = {
          config_name: 'N8N Default',
          email_method: 'N8N',
          is_active: false,
          description: 'Default N8N webhook configuration - always available',
          n8n_webhook_url: 'https://n8n.kienthanhtin.com/webhook/hr-automation',
          support_html: true,
          support_plaintext: true,
          max_emails_per_hour: 1000,
          max_emails_per_day: 5000
        };
        
        try {
          await this.createConfig(defaultN8NConfig);
          console.log('✅ N8N config created and available');
          
          // Return updated list including N8N
          return await configService.getEmailConfigs();
        } catch (createError) {
          console.error('❌ Failed to create N8N config:', createError);
        }
      }
      
      return configs;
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
      
      const configs = await configService.getEmailConfigs();
      
      if (!configs || configs.length === 0) {
        console.log('⚠️ EmailConfigService: No email configs found, ensuring N8N config exists...');
        
        // Always ensure N8N config exists in database
        try {
          const defaultN8NConfig: EmailConfigInsert = {
            config_name: 'N8N Default',
            email_method: 'N8N',
            is_active: false, // Not active by default, user can activate when needed
            description: 'Default N8N webhook configuration - always available',
            n8n_webhook_url: 'https://n8n.kienthanhtin.com/webhook/hr-automation',
            support_html: true,
            support_plaintext: true,
            max_emails_per_hour: 1000,
            max_emails_per_day: 5000
          };
          
          await this.createConfig(defaultN8NConfig);
          console.log('✅ Created default N8N config (inactive)');
          
          // Return the newly created config
          const newConfigs = await configService.getEmailConfigs();
          return newConfigs.find(c => c.config_name === 'N8N Default') || null;
        } catch (createError) {
          console.error('❌ Failed to create default N8N config:', createError);
          return null;
        }
      }
      
      // Return the first config as active (new system doesn't use is_active flag)
      const activeConfig = configs[0];
      console.log('✅ EmailConfigService: Active config found:', activeConfig.config_name || 'default');
      return activeConfig;
    } catch (error) {
      console.error("❌ EmailConfigService: Error fetching active email config:", error);
      return null;
    }
  }

  /**
   * Create new email configuration
   */
  static async createConfig(config: EmailConfigInsert): Promise<EmailConfig> {
    try {
      const key = `email.config.${config.config_name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      
      // Store main config as JSON
      const configData = {
        config_name: config.config_name,
        email_method: config.email_method,
        smtp_host: config.smtp_host,
        smtp_port: config.smtp_port,
        smtp_username: config.smtp_username,
        smtp_from_email: config.smtp_from_email,
        smtp_from_name: config.smtp_from_name,
        smtp_use_tls: config.smtp_use_tls,
        smtp_use_ssl: config.smtp_use_ssl,
        max_emails_per_hour: config.max_emails_per_hour,
        max_emails_per_day: config.max_emails_per_day,
        support_html: config.support_html,
        support_plaintext: config.support_plaintext,
        description: config.description,
        is_active: config.is_active
      };
      
      await configService.setConfig(key, JSON.stringify(configData), {
        category: 'email',
        data_type: 'json',
        description: `Email configuration for ${config.config_name}`,
        is_public: false
      });
      
      // Store password separately if provided
      if (config.smtp_password) {
        await configService.setConfig(`${key}.password`, config.smtp_password, {
          category: 'email',
          data_type: 'string',
          description: `SMTP password for ${config.config_name}`,
          is_encrypted: true,
          is_public: false
        });
      }
      
      return configData as EmailConfig;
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
  static async deleteConfig(configName: string): Promise<void> {
    try {
      const key = `email.config.${configName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      await configService.deleteConfig(key);
      await configService.deleteConfig(`${key}.password`);
    } catch (error) {
      console.error("Error deleting email config:", error);
      throw error;
    }
  }

  /**
   * Switch active configuration
   */
  static async switchActiveConfig(configName: string): Promise<boolean> {
    try {
      // Deactivate all email configs first
      const configs = await this.getAllConfigs();
      for (const config of configs) {
        const key = `email.config.${config.config_name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        const configData = { ...config, is_active: false };
        await configService.setConfig(key, JSON.stringify(configData), {
          category: 'email',
          data_type: 'json',
          description: `Email configuration for ${config.config_name}`,
          is_public: false
        });
      }
      
      // Activate the selected config
      const targetConfig = configs.find(c => c.config_name === configName);
      if (targetConfig) {
        const key = `email.config.${configName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        const configData = { ...targetConfig, is_active: true };
        await configService.setConfig(key, JSON.stringify(configData), {
          category: 'email',
          data_type: 'json',
          description: `Email configuration for ${configName}`,
          is_public: false
        });
      }
      
      return true;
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
   * Get configuration by ID (now by config_name)
   */
  static async getConfigById(id: string): Promise<EmailConfig | null> {
    try {
      // In the new system, we use config_name as identifier
      const configs = await this.getAllConfigs();
      return configs.find(config => config.config_name === id || config.id === id) || null;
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
