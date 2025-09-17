/**
 * 📧 Central Email Template Service
 *
 * Service tập trung để lấy email template từ database
 * Ưu tiên database, fallback về hardcode content
 */

import { supabase } from "@/integrations/supabase/client";
import { getEmailTemplateContent } from "@/utils/emailTemplateContent";
import { logger } from "@/utils/logger";
import { EmailFormatConverter } from "@/utils/emailFormatConverter";

export interface EmailTemplate {
  templateCode: string;
  subject: string;
  content: string;
  source: 'DATABASE' | 'HARDCODE';
}

export interface EmailTemplateRendered {
  subject: string;
  htmlContent: string;
  textContent: string;
  source: string;
}

export class EmailTemplateService {
  private static cache = new Map<string, EmailTemplate>();
  private static cacheExpiry = new Map<string, number>();
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Lấy template từ database (ưu tiên) hoặc fallback hardcode
   */
  static async getTemplate(templateCode: string): Promise<EmailTemplate | null> {
    try {
      // Check cache first
      const cached = this.getCachedTemplate(templateCode);
      if (cached) {
        return cached;
      }

      // Try database first
      const dbTemplate = await this.getTemplateFromDatabase(templateCode);
      if (dbTemplate) {
        this.cacheTemplate(templateCode, dbTemplate);
        return dbTemplate;
      }

      // Fallback to hardcode
      const hardcodeTemplate = this.getHardcodeTemplate(templateCode);
      if (hardcodeTemplate) {
        this.cacheTemplate(templateCode, hardcodeTemplate);
        return hardcodeTemplate;
      }

      logger.warn(`Template not found: ${templateCode}`);
      return null;

    } catch (error) {
      logger.error(`Error getting template ${templateCode}:`, error);

      // Try hardcode as fallback on error
      const hardcodeTemplate = this.getHardcodeTemplate(templateCode);
      if (hardcodeTemplate) {
        return hardcodeTemplate;
      }

      return null;
    }
  }

  /**
   * Lấy template từ database
   */
  private static async getTemplateFromDatabase(templateCode: string): Promise<EmailTemplate | null> {
    try {
      logger.debug(`🔍 Fetching template from database: ${templateCode}`);

      const { data, error } = await supabase
        .from('email_templates')
        .select('template_code, subject_template, body_template')
        .eq('template_code', templateCode)
        .eq('is_active', true)
        .single();

      if (error) {
        logger.warn(`Database template error for ${templateCode}:`, error.message);
        return null;
      }

      if (!data) {
        logger.debug(`Template not found in database: ${templateCode}`);
        return null;
      }

      logger.debug(`✅ Database template found: ${templateCode}`);
      return {
        templateCode: data.template_code,
        subject: data.subject_template,
        content: data.body_template,
        source: 'DATABASE'
      };

    } catch (error) {
      logger.error(`Database template fetch error for ${templateCode}:`, error);
      return null;
    }
  }

  /**
   * Lấy template từ hardcode (fallback)
   */
  private static getHardcodeTemplate(templateCode: string): EmailTemplate | null {
    try {
      const content = getEmailTemplateContent(templateCode);
      if (!content) {
        return null;
      }

      logger.debug(`📝 Using hardcode template: ${templateCode}`);

      // Generate subject from template code
      let subject = templateCode
        .replace('TEMPLATE_', '')
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, l => l.toUpperCase());

      // Specific subject mappings
      const subjectMap: Record<string, string> = {
        'TEMPLATE_INTERVIEW_INVITATION': 'Mời phỏng vấn - {{position}}',
        'TEMPLATE_JOB_OFFER': 'Thư mời làm việc - {{position}}',
        'TEMPLATE_POLITE_REJECTION': 'Thông báo kết quả ứng tuyển - {{position}}',
        'TEMPLATE_USER_ACTIVATION': 'Chào mừng {{full_name}} - Kích hoạt tài khoản',
        'TEMPLATE_PASSWORD_RESET': 'Yêu cầu đặt lại mật khẩu - {{full_name}}',
        'TEMPLATE_WELCOME': 'Chào mừng {{full_name}} đến với hệ thống HR'
      };

      subject = subjectMap[templateCode] || subject;

      return {
        templateCode,
        subject,
        content,
        source: 'HARDCODE'
      };

    } catch (error) {
      logger.error(`Hardcode template error for ${templateCode}:`, error);
      return null;
    }
  }

  /**
   * Simple template variable replacement
   */
  static renderTemplate(template: string, variables: Record<string, any>): string {
    if (!template || !variables) return template;

    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      result = result.replace(regex, String(value || ''));
    }
    return result;
  }

  /**
   * Render template với variables
   */
  static async renderEmailTemplate(
    templateCode: string,
    variables: Record<string, any>
  ): Promise<{subject: string, content: string, source: string} | null> {
    const template = await this.getTemplate(templateCode);
    if (!template) {
      return null;
    }

    const renderedSubject = this.renderTemplate(template.subject, variables);
    const renderedContent = this.renderTemplate(template.content, variables);

    return {
      subject: renderedSubject,
      content: renderedContent,
      source: template.source
    };
  }

  /**
   * Render template với dual format (HTML + Text)
   */
  static async renderEmailTemplateWithFormat(
    templateCode: string,
    variables: Record<string, any>,
    preferredFormat: 'html' | 'text' = 'html'
  ): Promise<EmailTemplateRendered | null> {
    const template = await this.getTemplate(templateCode);
    if (!template) {
      return null;
    }

    // Render subject
    const renderedSubject = this.renderTemplate(template.subject, variables);

    // Render content and convert to both formats
    const renderedContent = this.renderTemplate(template.content, variables);
    const processed = EmailFormatConverter.processTemplate(renderedContent);

    return {
      subject: renderedSubject,
      htmlContent: processed.html,
      textContent: processed.text,
      source: template.source
    };
  }

  /**
   * Get template in specific format
   */
  static async getTemplateInFormat(
    templateCode: string,
    variables: Record<string, any>,
    format: 'html' | 'text'
  ): Promise<{subject: string, content: string, source: string} | null> {
    const rendered = await this.renderEmailTemplateWithFormat(templateCode, variables, format);
    if (!rendered) {
      return null;
    }

    return {
      subject: rendered.subject,
      content: format === 'html' ? rendered.htmlContent : rendered.textContent,
      source: rendered.source
    };
  }

  /**
   * Cache management
   */
  private static getCachedTemplate(templateCode: string): EmailTemplate | null {
    const cached = this.cache.get(templateCode);
    const expiry = this.cacheExpiry.get(templateCode);

    if (cached && expiry && Date.now() < expiry) {
      return cached;
    }

    // Clean expired cache
    this.cache.delete(templateCode);
    this.cacheExpiry.delete(templateCode);
    return null;
  }

  private static cacheTemplate(templateCode: string, template: EmailTemplate): void {
    this.cache.set(templateCode, template);
    this.cacheExpiry.set(templateCode, Date.now() + this.CACHE_DURATION);
  }

  /**
   * Clear all cached templates
   */
  static clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
    logger.debug('Email template cache cleared');
  }

  /**
   * Get all available templates
   */
  static async getAllTemplates(): Promise<EmailTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('email_templates')
        .select('template_code, subject_template, body_template')
        .eq('is_active', true)
        .order('template_code');

      if (error) {
        logger.error('Error fetching all templates:', error);
        return [];
      }

      return data.map(item => ({
        templateCode: item.template_code,
        subject: item.subject_template,
        content: item.body_template,
        source: 'DATABASE' as const
      }));

    } catch (error) {
      logger.error('Error getting all templates:', error);
      return [];
    }
  }
}