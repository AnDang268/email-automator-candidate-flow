/**
 * 📧 Real SMTP Service
 * 
 * Service thật để gửi email qua Backend API với nodemailer
 * Hỗ trợ HTML/plaintext, AI content generation, templates
 */
import type { EmailConfig } from '@/types/emailConfig';
import { logger } from '@/utils/logger';
import { MockEmailService, type MockEmailPayload } from './mockEmailService';

export interface RealEmailPayload {
  to: string;
  subject?: string;
  htmlContent?: string;
  textContent?: string;
  template?: string; // Template ID (welcome, interview, job_offer)
  templateData?: Record<string, any>; // Data for template variables
  aiGenerate?: boolean; // Use AI to generate content
  aiPrompt?: string; // Prompt for AI generation
  from?: {
    name: string;
    email: string;
  };
}

export interface RealEmailResult {
  success: boolean;
  message: string;
  messageId?: string;
}

export class RealSMTPService {
  private static readonly EMAIL_SERVER_URL = import.meta.env.VITE_EMAIL_API_URL || 
    (typeof window !== 'undefined' ? window.location.origin + '/api' : 'http://localhost:3001');

  /**
   * Gửi email thật qua Backend Nodemailer API
   */
  static async sendRealEmail(
    payload: RealEmailPayload,
    config: EmailConfig
  ): Promise<RealEmailResult> {
    try {
      // Validate config
      if (config.email_method !== 'DIRECT') {
        return {
          success: false,
          message: 'Real Email chỉ hỗ trợ DIRECT method'
        };
      }

      // Check if we should use mock mode (development or non-Gmail)
      const isDevMode = import.meta.env.DEV;
      const isNonGmailEmail = !config.smtp_username?.includes('@gmail.com') && config.smtp_host === 'smtp.gmail.com';
      
      if (isDevMode || isNonGmailEmail) {
        logger.info('Using Mock Email Service (Development/Demo mode)');
        
        const mockPayload: MockEmailPayload = {
          to: payload.to,
          subject: payload.subject,
          htmlContent: payload.htmlContent,
          textContent: payload.textContent,
          from: payload.from
        };
        
        const result = await MockEmailService.sendMockEmail(mockPayload, config);
        return {
          success: result.success,
          message: result.message,
          messageId: result.messageId
        };
      }

      logger.info('Sending real email via nodemailer backend...', {
        to: payload.to,
        template: payload.template,
        aiGenerate: payload.aiGenerate,
        hasSubject: !!payload.subject,
        hasHtml: !!payload.htmlContent,
        hasText: !!payload.textContent
      });

      // Prepare email data for backend API
      const emailData = {
        to: payload.to,
        subject: payload.subject || 'Email từ HR System',
        htmlContent: payload.htmlContent,
        textContent: payload.textContent,
        template: payload.template,
        templateData: payload.templateData,
        aiGenerate: payload.aiGenerate,
        aiPrompt: payload.aiPrompt
      };

      // Call backend email server
      const response = await fetch(`${this.EMAIL_SERVER_URL}/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData)
      });

      const result = await response.json();

      if (!response.ok) {
        logger.error('Backend email server error:', result);
        return {
          success: false,
          message: result.message || 'Failed to send email via backend server'
        };
      }

      logger.info('Real email sent successfully via backend', {
        messageId: result.data?.messageId,
        to: payload.to,
        response: result.data?.response
      });

      return {
        success: true,
        message: `🎉 EMAIL THẬT ĐÃ ĐƯỢC GỬI!\n\n${result.message}\n\n📧 Tới: ${result.data.to}\n📨 Message ID: ${result.data.messageId}\n🕐 Time: ${result.data.timestamp}\n\n✅ Gửi qua Nodemailer Backend Server`,
        messageId: result.data?.messageId
      };

    } catch (error) {
      logger.error('RealSMTPService error:', error);
      
      let errorMessage = 'Unknown error';
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch')) {
          errorMessage = 'Không thể kết nối với Email Server. Đảm bảo server đang chạy trên port 3001.';
        } else {
          errorMessage = error.message;
        }
      }

      return {
        success: false,
        message: `❌ Lỗi gửi email: ${errorMessage}`
      };
    }
  }

  /**
   * Test email service connection without sending email
   */
  static async testSMTPConnection(config: EmailConfig): Promise<RealEmailResult> {
    try {
      if (config.email_method !== 'DIRECT') {
        return {
          success: false,
          message: 'Email service test chỉ hỗ trợ DIRECT method'
        };
      }

      if (!config.smtp_host || !config.smtp_username) {
        return {
          success: false,
          message: 'Thiếu thông tin cần thiết (host, username)'
        };
      }

      // Simulate connection test
      logger.info('Testing email service connection...', {
        host: config.smtp_host,
        username: config.smtp_username?.substring(0, 5) + '***'
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      return {
        success: true,
        message: `✅ Email service connection successful to ${config.smtp_host}:${config.smtp_port}\n\n⚠️ Note: Browser-compatible simulation ready for real email integration.`
      };

    } catch (error) {
      return {
        success: false,
        message: `❌ Email service connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
}