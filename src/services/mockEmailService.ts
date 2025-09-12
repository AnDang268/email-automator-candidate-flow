/**
 * 📧 Mock Email Service
 * 
 * Service giả lập gửi email cho demo/testing
 * Không gửi email thật nhưng log đầy đủ thông tin
 */

import { logger } from '@/utils/logger';
import type { EmailConfig } from '@/types/emailConfig';

export interface MockEmailPayload {
  to: string;
  subject?: string;
  htmlContent?: string;
  textContent?: string;
  from?: {
    name: string;
    email: string;
  };
}

export interface MockEmailResult {
  success: boolean;
  message: string;
  messageId?: string;
  simulatedDelay?: number;
}

export class MockEmailService {
  /**
   * Giả lập gửi email với delay thực tế
   */
  static async sendMockEmail(
    payload: MockEmailPayload,
    config: EmailConfig
  ): Promise<MockEmailResult> {
    // Simulate network delay
    const simulatedDelay = Math.random() * 2000 + 500; // 0.5-2.5s
    await new Promise(resolve => setTimeout(resolve, simulatedDelay));
    
    // Generate fake message ID
    const messageId = `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}@${config.smtp_host || 'demo.localhost'}`;
    
    // Detailed logging
    logger.info('📧 MOCK EMAIL SENT (Demo Mode)', {
      to: payload.to,
      from: `${payload.from?.name || 'HR Team'} <${payload.from?.email || config.smtp_username}>`,
      subject: payload.subject || '(No Subject)',
      messageId,
      smtpHost: config.smtp_host,
      method: config.email_method,
      hasHtmlContent: !!payload.htmlContent,
      hasTextContent: !!payload.textContent,
      contentLength: (payload.htmlContent?.length || 0) + (payload.textContent?.length || 0)
    });

    // Pretty console log for user visibility
    console.group('📧 Mock Email Sent (Demo Mode)');
    console.log(`📬 To: ${payload.to}`);
    console.log(`📝 Subject: ${payload.subject || '(No Subject)'}`);
    console.log(`👤 From: ${payload.from?.name || 'HR Team'} <${payload.from?.email || config.smtp_username}>`);
    console.log(`🏷️ Message ID: ${messageId}`);
    console.log(`⚙️ SMTP: ${config.smtp_host}:${config.smtp_port} (${config.email_method})`);
    console.log(`⏱️ Simulated Delay: ${Math.round(simulatedDelay)}ms`);
    
    if (payload.htmlContent) {
      console.log(`📄 HTML Content: ${payload.htmlContent.length} characters`);
    }
    if (payload.textContent) {
      console.log(`📝 Text Content: ${payload.textContent.length} characters`);
    }
    
    console.groupEnd();

    // Simulate occasional failures for realistic testing
    if (Math.random() < 0.05) { // 5% failure rate
      return {
        success: false,
        message: 'Mock SMTP connection timeout (simulated)',
        simulatedDelay
      };
    }

    return {
      success: true,
      message: `Email sent successfully via Mock SMTP (${config.smtp_host})`,
      messageId,
      simulatedDelay
    };
  }

  /**
   * Validate email configuration cho mock mode
   */
  static validateConfig(config: EmailConfig): { valid: boolean; message: string } {
    if (!config.smtp_username) {
      return {
        valid: false,
        message: 'Email address (Username) is required'
      };
    }

    if (!config.smtp_host) {
      return {
        valid: false,
        message: 'SMTP host is required'
      };
    }

    // Mock validation always passes for demo
    return {
      valid: true,
      message: 'Mock configuration is valid'
    };
  }

  /**
   * Test connection cho mock mode
   */
  static async testConnection(config: EmailConfig): Promise<MockEmailResult> {
    // Simulate connection test
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('🔍 Testing Mock SMTP Connection...');
    console.log(`Host: ${config.smtp_host}:${config.smtp_port}`);
    console.log(`User: ${config.smtp_username}`);
    console.log(`Auth: Mock authentication successful`);
    
    return {
      success: true,
      message: `Mock SMTP connection test successful (${config.smtp_host})`,
      messageId: `test-${Date.now()}@mock.localhost`
    };
  }
}