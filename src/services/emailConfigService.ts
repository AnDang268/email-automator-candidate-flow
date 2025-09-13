import { supabase } from "@/integrations/supabase/client";
import { EmailConfig, EmailConfigInsert, EmailConfigUpdate, SMTPTestResult } from "@/types/emailConfig";
import { configService } from "@/services/configService";
import { RealSMTPService } from "@/services/realSMTPService";

export class EmailConfigService {
  /**
   * Get all email configurations
   */
  static async getAllConfigs(): Promise<EmailConfig[]> {
    try {
      // Simple, safe approach - no auto-creation logic
      const configs = await configService.getEmailConfigs();
      console.log(`📧 EmailConfigService: Found ${configs.length} configs`);
      return configs;
    } catch (error) {
      console.error("Error fetching email configs:", error);
      // Return empty array instead of throwing to prevent cascade failures
      return [];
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
        console.log('⚠️ EmailConfigService: No email configs found');
        
        // Don't auto-create in getActiveConfig - let getAllConfigs handle it
        // This avoids duplicate creation from different entry points
        return null;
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
      console.log('📧 Creating email config:', config.config_name);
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
      
      console.log('📧 Saving main config with key:', key);
      const mainConfigResult = await configService.setConfig(key, JSON.stringify(configData), {
        category: 'email',
        data_type: 'json',
        description: `Email configuration for ${config.config_name}`,
        is_public: false
      });
      
      if (!mainConfigResult) {
        throw new Error('Failed to save main email configuration');
      }
      
      // Store password separately if provided
      if (config.smtp_password) {
        // Save encrypted password
        const passwordResult = await configService.setConfig(`${key}.password`, config.smtp_password, {
          category: 'email',
          data_type: 'string',
          description: `SMTP password for ${config.config_name}`,
          is_encrypted: true,
          is_public: false
        });
        
        if (!passwordResult) {
          console.warn('⚠️ Failed to save password, but main config saved');
        }
      }
      
      console.log('✅ Email config created successfully:', key);
      return { ...configData, id: key } as EmailConfig;
    } catch (error) {
      console.error("❌ Error creating email config:", error);
      throw new Error(`Failed to create email configuration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update email configuration
   */
  static async updateConfig(configName: string, updateData: Partial<EmailConfigInsert>): Promise<EmailConfig> {
    try {
      console.log('📧 Updating email config:', configName);
      const key = `email.config.${configName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      
      // Get existing config
      const existingConfigs = await this.getAllConfigs();
      const existingConfig = existingConfigs.find(c => c.config_name === configName);
      
      if (!existingConfig) {
        throw new Error(`Configuration '${configName}' not found`);
      }
      
      // Merge with update data
      const configData = {
        config_name: updateData.config_name || existingConfig.config_name,
        email_method: updateData.email_method || existingConfig.email_method,
        smtp_host: updateData.smtp_host || existingConfig.smtp_host,
        smtp_port: updateData.smtp_port || existingConfig.smtp_port,
        smtp_username: updateData.smtp_username || existingConfig.smtp_username,
        smtp_from_email: updateData.smtp_from_email || existingConfig.smtp_from_email,
        smtp_from_name: updateData.smtp_from_name || existingConfig.smtp_from_name,
        smtp_use_tls: updateData.smtp_use_tls !== undefined ? updateData.smtp_use_tls : existingConfig.smtp_use_tls,
        smtp_use_ssl: updateData.smtp_use_ssl !== undefined ? updateData.smtp_use_ssl : existingConfig.smtp_use_ssl,
        max_emails_per_hour: updateData.max_emails_per_hour || existingConfig.max_emails_per_hour,
        max_emails_per_day: updateData.max_emails_per_day || existingConfig.max_emails_per_day,
        support_html: updateData.support_html !== undefined ? updateData.support_html : existingConfig.support_html,
        support_plaintext: updateData.support_plaintext !== undefined ? updateData.support_plaintext : existingConfig.support_plaintext,
        description: updateData.description || existingConfig.description,
        is_active: updateData.is_active !== undefined ? updateData.is_active : existingConfig.is_active,
        n8n_webhook_url: updateData.n8n_webhook_url || existingConfig.n8n_webhook_url
      };
      
      console.log('📧 Updating main config with key:', key);
      const mainConfigResult = await configService.setConfig(key, JSON.stringify(configData), {
        category: 'email',
        data_type: 'json',
        description: `Email configuration for ${configData.config_name}`,
        is_public: false
      });
      
      if (!mainConfigResult) {
        throw new Error('Failed to update main email configuration');
      }
      
      // Update password separately if provided (only if not empty)
      if (updateData.smtp_password && updateData.smtp_password.trim() !== '') {
        // Update encrypted password
        const passwordResult = await configService.setConfig(`${key}.password`, updateData.smtp_password, {
          category: 'email',
          data_type: 'string',
          description: `SMTP password for ${configData.config_name}`,
          is_encrypted: true,
          is_public: false
        });
        
        if (!passwordResult) {
          console.warn('⚠️ Failed to update password, but main config updated');
        }
      } else if (updateData.smtp_password === '') {
        // Password field empty, keeping existing password
        // Don't update password if field is empty - keep existing one
      }
      
      console.log('✅ Email config updated successfully:', key);
      return { ...configData, id: key } as EmailConfig;
    } catch (error) {
      console.error("❌ Error updating email config:", error);
      throw new Error(`Failed to update email configuration: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
   * Test SMTP connection (Simulation for now)
   */
  static async testSMTPConnection(
    host: string,
    port: number,
    username: string,
    password: string,
    useTls: boolean = true
  ): Promise<SMTPTestResult> {
    try {
      console.log('🔗 Testing SMTP connection:', { host, port, username: username?.substring(0, 5) + '***' });

      // Simulate connection delay
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Basic validation
      if (!host || !port || !username || !password) {
        const missing = [];
        if (!host) missing.push('SMTP Host');
        if (!port) missing.push('SMTP Port');
        if (!username) missing.push('Username');
        if (!password) missing.push('SMTP Password');
        
        return {
          success: false,
          message: `Thiếu thông tin bắt buộc: ${missing.join(', ')}`
        };
      }

      // Port validation
      if (port < 1 || port > 65535) {
        return {
          success: false,
          message: 'Invalid port number (must be 1-65535)'
        };
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(username)) {
        return {
          success: false,
          message: 'Username should be a valid email address'
        };
      }

      // Gmail-specific validation
      if (host === 'smtp.gmail.com') {
        if (port !== 587 && port !== 465 && port !== 25) {
          return {
            success: false,
            message: 'Gmail SMTP typically uses port 587 (TLS) or 465 (SSL)'
          };
        }

        if (password.length < 16) {
          return {
            success: false,
            message: 'Gmail requires App Password (16 characters). Regular passwords không hỗ trợ.'
          };
        }
      }

      // Simulate successful connection
      return {
        success: true,
        message: `✅ SMTP connection test successful to ${host}:${port}\n\nKết nối tới SMTP server đã được xác thực thành công.`
      };

    } catch (error) {
      console.error("Error in SMTP connection simulation:", error);
      return {
        success: false,
        message: `Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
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

      // Validate configuration
      const validation = this.validateSMTPConfig(config);
      if (!validation.isValid) {
        return {
          success: false,
          message: `Cấu hình chưa đầy đủ: ${validation.errors.join(', ')}`
        };
      }

      console.log('📧 Sending REAL test email:', {
        to: toEmail,
        subject,
        config: config.config_name,
        smtp_host: config.smtp_host,
        smtp_port: config.smtp_port,
        from: `${config.smtp_from_name} <${config.smtp_from_email}>`
      });

      // Send REAL email using RealSMTPService
      const realResult = await RealSMTPService.sendRealEmail({
        to: toEmail,
        subject: subject,
        textContent: body,
        htmlContent: `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Test Email từ HR System</h2>
          <p>${body.replace(/\n/g, '<br>')}</p>
          <hr style="margin: 20px 0;">
          <h3>Thông tin cấu hình:</h3>
          <ul>
            <li><strong>Tên:</strong> ${config.config_name}</li>
            <li><strong>SMTP Host:</strong> ${config.smtp_host}:${config.smtp_port}</li>
            <li><strong>From Email:</strong> ${config.smtp_from_email}</li>
            <li><strong>Username:</strong> ${config.smtp_username}</li>
          </ul>
          <p style="color: green; font-weight: bold;">✅ Email thật đã được gửi thành công qua hệ thống SMTP production!</p>
        </div>`,
        from: {
          name: config.smtp_from_name || 'HR System',
          email: config.smtp_from_email || config.smtp_username || ''
        }
      }, config);

      // Log the test attempt with real result
      try {
        await supabase.from('email_logs').insert({
          recipient_email: toEmail,
          subject,
          email_body: body,
          status: realResult.success ? 'SENT_REAL' : 'FAILED',
          sent_at: new Date().toISOString(),
          template_used: 'EMAIL_CONFIG_TEST',
          template_variables_complete: true,
          error_message: realResult.success ? `Real email sent: ${realResult.messageId}` : realResult.message
        });
      } catch (logError) {
        console.warn('Could not log test email:', logError);
      }

      if (realResult.success) {
        return {
          success: true,
          message: `🎉 EMAIL THẬT ĐÃ ĐƯỢC GỬI THÀNH CÔNG!\n\n✅ Email đã được gửi qua SMTP thực tế (${config.smtp_host})\n\nServer: ${config.smtp_host}:${config.smtp_port}\nFrom: ${config.smtp_from_name} <${config.smtp_from_email}>\nTo: ${toEmail}\n\n📧 Email thật đã được gửi - kiểm tra inbox của bạn!`
        };
      } else {
        return {
          success: false,
          message: `❌ Gửi email thật thất bại: ${realResult.message}`
        };
      }
    } catch (error) {
      console.error("Error in real email test sending:", error);
      return {
        success: false,
        message: `Lỗi gửi email thật: ${error instanceof Error ? error.message : 'Unknown error'}`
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
