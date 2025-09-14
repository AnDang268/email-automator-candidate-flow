/**
 * 🔄 Unified Email Service
 * 
 * Service trung tâm để gửi email theo config đang active
 * Tự động chuyển đổi giữa DIRECT SMTP và N8N dựa trên cấu hình
 */

import { supabase } from "@/integrations/supabase/client";
import { EmailConfigService } from "./emailConfigService";
import { RealSMTPService } from "./realSMTPService";
import { logger } from "@/utils/logger";
import type { EmailConfig } from "@/types/emailConfig";

export interface EmailPayload {
  to: string;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  templateCode?: string;
  templateVariables?: Record<string, any>;
  attachments?: Array<{
    filename: string;
    content: string;
    contentType: string;
  }>;
}

export interface EmailResult {
  success: boolean;
  message: string;
  emailId?: string;
  method?: 'DIRECT' | 'N8N';
}

export class UnifiedEmailService {
  /**
   * Gửi email sử dụng config đang active
   */
  static async sendEmail(payload: EmailPayload): Promise<EmailResult> {
    try {
      // Validate input payload first
      if (!payload.to || typeof payload.to !== 'string') {
        return {
          success: false,
          message: 'Email recipient is required and must be a valid string'
        };
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(payload.to)) {
        return {
          success: false,
          message: 'Invalid email format for recipient'
        };
      }

      // Validate subject
      if (!payload.subject || typeof payload.subject !== 'string') {
        return {
          success: false,
          message: 'Email subject is required and must be a valid string'
        };
      }

      if (payload.subject.length > 200) {
        return {
          success: false,
          message: 'Email subject must be 200 characters or less'
        };
      }

      // Lấy config đang active
      const activeConfig = await EmailConfigService.getActiveConfig();

      if (!activeConfig) {
        logger.warn('No active email config found');
        return {
          success: false,
          message: 'Không có cấu hình email nào được kích hoạt'
        };
      }

      logger.info('Sending email via active config:', {
        method: activeConfig.email_method,
        configName: activeConfig.config_name,
        to: payload.to
      });

      // Route đến phương thức phù hợp
      if (activeConfig.email_method === 'DIRECT') {
        return await this.sendViaDirectSMTP(payload, activeConfig);
      } else if (activeConfig.email_method === 'N8N') {
        return await this.sendViaN8N(payload, activeConfig);
      } else {
        return {
          success: false,
          message: `Phương thức email không được hỗ trợ: ${activeConfig.email_method}`
        };
      }
    } catch (error) {
      logger.error('UnifiedEmailService.sendEmail error:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Gửi email qua DIRECT SMTP - REAL EMAIL SENDING
   */
  private static async sendViaDirectSMTP(
    payload: EmailPayload, 
    config: EmailConfig
  ): Promise<EmailResult> {
    try {
      // Tạo record trong email_logs
      const { data: emailLog, error: logError } = await supabase
        .from('email_logs')
        .insert({
          recipient_email: payload.to,
          subject: payload.subject,
          email_body: payload.htmlContent || payload.textContent || '',
          status: 'PROCESSING',
          template_used: payload.templateCode || 'DIRECT_EMAIL',
          template_variables_complete: !!payload.templateVariables,
          sent_at: new Date().toISOString()
        })
        .select()
        .single();

      if (logError) {
        logger.error('Failed to create email log:', logError);
      }

      // GỬI EMAIL THẬT qua RealSMTPService
      logger.info('Sending real email via SMTP...', {
        to: payload.to,
        subject: payload.subject,
        config: config.config_name
      });

      const realResult = await RealSMTPService.sendRealEmail({
        to: payload.to,
        subject: payload.subject,
        htmlContent: payload.htmlContent,
        textContent: payload.textContent,
        from: {
          name: config.smtp_from_name || 'HR System',
          email: config.smtp_from_email || config.smtp_username || ''
        }
      }, config);

      // Cập nhật status dựa trên kết quả thật
      if (emailLog) {
        await supabase
          .from('email_logs')
          .update({ 
            status: realResult.success ? 'SENT_REAL' : 'FAILED',
            error_message: realResult.success ? 
              `Real email sent: ${realResult.messageId}` : 
              realResult.message
          })
          .eq('id', emailLog.id);
      }

      if (realResult.success) {
        logger.info('Real email sent successfully', {
          to: payload.to,
          messageId: realResult.messageId,
          configName: config.config_name
        });

        return {
          success: true,
          message: `✅ Email đã được gửi thành công qua SMTP thực tế!\n\n📧 Tới: ${payload.to}\n📨 Server: ${config.smtp_host}:${config.smtp_port}\n🕐 ${new Date().toLocaleString('vi-VN')}\n\n🎉 EMAIL PRODUCTION ĐÃ ĐƯỢC GỬI!`,
          emailId: emailLog?.id,
          method: 'DIRECT'
        };
      } else {
        logger.error('Real email sending failed', {
          to: payload.to,
          error: realResult.message,
          configName: config.config_name
        });

        return {
          success: false,
          message: realResult.message,
          emailId: emailLog?.id,
          method: 'DIRECT'
        };
      }
    } catch (error) {
      logger.error('sendViaDirectSMTP error:', error);
      
      // Update log with error
      if (emailLog?.id) {
        await supabase
          .from('email_logs')
          .update({ 
            status: 'FAILED',
            error_message: error instanceof Error ? error.message : 'Unknown error'
          })
          .eq('id', emailLog.id);
      }

      return {
        success: false,
        message: `Lỗi gửi email SMTP: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Gửi email qua N8N Webhook
   */
  private static async sendViaN8N(
    payload: EmailPayload, 
    config: EmailConfig
  ): Promise<EmailResult> {
    try {
      // Tạo record trong webhook_queue
      const { data: webhookLog, error: queueError } = await supabase
        .from('webhook_queue')
        .insert({
          table_name: 'unified_email',
          operation: 'SEND_EMAIL',
          payload: {
            email: payload.to,
            subject: payload.subject,
            html_content: payload.htmlContent,
            text_content: payload.textContent,
            template_code: payload.templateCode,
            template_variables: payload.templateVariables,
            webhook_type: 'unified_email',
            n8n_webhook_trigger: true,
            config_name: config.config_name
          },
          processed: false
        })
        .select()
        .single();

      if (queueError) {
        logger.error('Failed to queue N8N webhook:', queueError);
        return {
          success: false,
          message: `Lỗi xếp hàng email N8N: ${queueError.message}`
        };
      }

      // Tạo record trong email_logs
      const { data: emailLog, error: logError } = await supabase
        .from('email_logs')
        .insert({
          recipient_email: payload.to,
          subject: payload.subject,
          email_body: payload.htmlContent || payload.textContent || '',
          status: 'QUEUED_N8N',
          template_used: payload.templateCode || 'N8N_WEBHOOK',
          template_variables_complete: !!payload.templateVariables,
          sent_at: new Date().toISOString(),
          webhook_queue_id: webhookLog.id
        })
        .select()
        .single();

      if (logError) {
        logger.warn('Failed to create email log for N8N:', logError);
      }

      logger.info('Email queued via N8N webhook', {
        to: payload.to,
        webhookUrl: config.n8n_webhook_url,
        queueId: webhookLog.id
      });

      return {
        success: true,
        message: `✅ Email đã được xếp hàng qua N8N workflow\n\nWebhook: ${config.n8n_webhook_url}\nQueue ID: ${webhookLog.id}`,
        emailId: emailLog?.id,
        method: 'N8N'
      };
    } catch (error) {
      logger.error('sendViaN8N error:', error);
      return {
        success: false,
        message: `Lỗi gửi email N8N: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Gửi email kích hoạt người dùng
   */
  static async sendUserActivationEmail(
    email: string,
    fullName: string,
    activationToken?: string
  ): Promise<EmailResult> {
    return await this.sendEmail({
      to: email,
      subject: `Chào mừng ${fullName} - Kích hoạt tài khoản của bạn`,
      templateCode: 'TEMPLATE_USER_ACTIVATION',
      templateVariables: {
        full_name: fullName,
        email: email,
        activation_token: activationToken,
        activation_url: `${typeof window !== 'undefined' ? window.location.origin : 'https://hrflow.kienthanhtin.com'}/auth?activate=${activationToken}`,
        company_name: 'Kiên Thành Tín'
      }
    });
  }

  /**
   * Gửi email reset password
   */
  static async sendPasswordResetEmail(
    email: string,
    fullName: string,
    resetToken: string
  ): Promise<EmailResult> {
    return await this.sendEmail({
      to: email,
      subject: `Yêu cầu đặt lại mật khẩu - ${fullName}`,
      templateCode: 'TEMPLATE_PASSWORD_RESET',
      templateVariables: {
        full_name: fullName,
        email: email,
        reset_token: resetToken,
        reset_url: `${typeof window !== 'undefined' ? window.location.origin : 'https://hrflow.kienthanhtin.com'}/auth?reset=${resetToken}`,
        company_name: 'Kiên Thành Tín'
      }
    });
  }

  /**
   * Gửi email chào mừng
   */
  static async sendWelcomeEmail(
    email: string,
    fullName: string,
    tempPassword?: string
  ): Promise<EmailResult> {
    return await this.sendEmail({
      to: email,
      subject: `Chào mừng ${fullName} đến với hệ thống HR`,
      templateCode: 'TEMPLATE_WELCOME',
      templateVariables: {
        full_name: fullName,
        email: email,
        temp_password: tempPassword,
        login_url: `${typeof window !== 'undefined' ? window.location.origin : 'https://hrflow.kienthanhtin.com'}/auth`,
        company_name: 'Kiên Thành Tín'
      }
    });
  }

  /**
   * Gửi email thông báo ứng viên
   */
  static async sendCandidateNotificationEmail(
    email: string,
    candidateName: string,
    subject: string,
    content: string,
    templateCode?: string
  ): Promise<EmailResult> {
    return await this.sendEmail({
      to: email,
      subject: subject,
      htmlContent: content,
      templateCode: templateCode || 'TEMPLATE_CANDIDATE_NOTIFICATION',
      templateVariables: {
        candidate_name: candidateName,
        email: email,
        company_name: 'Kiên Thành Tín'
      }
    });
  }

  /**
   * Lấy thống kê email theo config đang active
   */
  static async getEmailStats(): Promise<{
    totalSent: number;
    successRate: number;
    lastUsed: string | null;
    activeConfig: EmailConfig | null;
  }> {
    try {
      const activeConfig = await EmailConfigService.getActiveConfig();
      
      const { data: logs, error } = await supabase
        .from('email_logs')
        .select('status, sent_at')
        .order('sent_at', { ascending: false })
        .limit(1000);

      if (error) {
        logger.error('Failed to get email stats:', error);
        return {
          totalSent: 0,
          successRate: 0,
          lastUsed: null,
          activeConfig
        };
      }

      const totalSent = logs?.length || 0;
      const successful = logs?.filter(log => 
        log.status === 'SENT' || 
        log.status === 'SENT_SIMULATION' || 
        log.status === 'QUEUED_N8N'
      ).length || 0;
      
      const successRate = totalSent > 0 ? (successful / totalSent) * 100 : 0;
      const lastUsed = logs?.[0]?.sent_at || null;

      return {
        totalSent,
        successRate,
        lastUsed,
        activeConfig
      };
    } catch (error) {
      logger.error('getEmailStats error:', error);
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null,
        activeConfig: null
      };
    }
  }
}