/**
 * 🎯 Unified Email Service - Single source of truth for email formatting
 *
 * CRITICAL: ALL 3 email sending methods MUST use this service
 * 1. BulkEmailDialog -> Use UnifiedEmailService.sendBulkEmails()
 * 2. EmailSendDialog -> Use UnifiedEmailService.sendEmail()
 * 3. StatusUpdateDialog -> Use UnifiedEmailService.sendStatusEmail()
 *
 * This ensures consistent formatting via EmailFormatConverter
 */

import { supabase } from "../integrations/supabase/client";
import { EmailConfigService } from "./emailConfigService";
import { RealSMTPService } from "./realSMTPService";
import { EmailFormatConverter } from "../utils/emailFormatConverter";
import { companyInfoService } from "./companyInfoService";
import { configService } from "./configService";
import { logger } from "../utils/logger";
import type { EmailConfig } from "../types/emailConfig";

export interface EmailPayload {
  to: string;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  templateCode?: string;
  templateVariables?: Record<string, string | number | boolean>;
  senderEmail?: string;
  attachments?: Array<{
    filename: string;
    content: string;
    contentType: string;
  }>;
}

// Application data interface for type safety
export interface ApplicationEmailData {
  status: "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT";
  position?: string;
  interview_date?: string;
  interview_location?: string;
  interviewer?: string;
  salary_offer?: string;
  start_date?: string;
  decision_reason?: string;
}

// 🎯 NEW: Unified payload for consistent email processing
export interface UnifiedEmailPayload {
  to: string;
  candidateName: string;
  templateCode: string;
  variables: Record<string, string>;
  customContent?: string;
  customSubject?: string; // Allow custom subject override
  senderEmail?: string;
  attachments?: Array<{
    filename: string;
    content: string; // Base64
    contentType: string;
  }>;
}

export interface EmailResult {
  success: boolean;
  message: string;
  emailId?: string;
  method?: "DIRECT" | "N8N";
}

export class UnifiedEmailService {
  /**
   * Get dynamic company name from database
   */
  private static async getCompanyName(): Promise<string> {
    const result = await companyInfoService.getEmailVariables();

    if (result.success && result.data?.companyName) {
      return result.data.companyName;
    }

    // Fallback if service fails
    return "Kiên Thành Tín";
  }

  /**
   * 🎯 CORE METHOD - Process template with consistent formatting
   * All email sending methods MUST use this for consistent format
   */
  static async processEmailContent(
    templateCode: string,
    variables: Record<string, string>,
    customContent?: string,
    customSubject?: string,
  ): Promise<{
    success: boolean;
    data?: {
      subject: string;
      htmlContent: string;
      textContent: string;
    };
    error?: string;
  }> {
    try {
      console.log("🎯 UnifiedEmailService processing:", {
        templateCode,
        variableCount: Object.keys(variables).length,
        hasCustomContent: !!customContent,
      });

      // 1. Get template from database
      const { data: template, error } = await supabase
        .from("email_templates")
        .select(
          "template_code, template_name, subject_template, body_template, is_active",
        )
        .eq("template_code", templateCode)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !template) {
        throw new Error(`Template not found: ${templateCode}`);
      }

      // 2. Use custom content/subject or template content/subject
      const rawSubject = customSubject || template.subject_template;
      const rawContent = customContent || template.body_template;

      if (!rawContent || !rawSubject) {
        throw new Error(`Template content is empty: ${templateCode}`);
      }

      // 3. 🎯 FORMAT FIRST with variables intact, THEN substitute
      // This ensures {{variables}} get bolded before being replaced with actual values

      // Generate dynamic signature from company variables (nếu có)
      let dynamicSignature = undefined;
      console.log("🔍 Checking signature variables:", {
        hrManagerName: variables.hrManagerName,
        companyName: variables.companyName,
        allVariables: Object.keys(variables),
      });

      if (variables.hrManagerName && variables.companyName) {
        // Map variables to match generateDynamicSignature interface with all required fields
        const hrContact = {
          full_name: variables.hrManagerName,
          title: variables.hrManagerTitle,
          phone: variables.contactPhone,
          email: variables.companyEmail,
          hrManagerName: variables.hrManagerName,
          hrManagerTitle: variables.hrManagerTitle,
          contactPhone: variables.contactPhone,
          companyEmail: variables.companyEmail,
        };
        const companyInfo = {
          company_name: variables.companyName,
          address: variables.companyAddress,
          website: variables.companyWebsite,
          companyName: variables.companyName,
          companyAddress: variables.companyAddress,
          companyWebsite: variables.companyWebsite,
          companyBranchAddress: variables.companyBranchAddress,
          companyTaxCode: variables.companyTaxCode,
          companyLogoUrl: variables.companyLogoUrl,
          companyPhone: variables.companyPhone || variables.supportPhone,
        };

        dynamicSignature = EmailFormatConverter.generateDynamicSignature(
          hrContact,
          companyInfo,
        );
        console.log(
          "✅ Generated dynamic signature:",
          dynamicSignature ? "YES" : "NO",
        );
        console.log("🔧 HR Contact:", hrContact);
        console.log("🏢 Company Info:", companyInfo);
      } else {
        console.log(
          "⚠️ Missing signature variables, will use fallback signature",
        );
        console.log("📝 Available variables:", Object.keys(variables));
      }

      const htmlContentWithVariables = EmailFormatConverter.plaintextToHtml(
        rawContent,
        dynamicSignature,
      );

      // 4. NOW substitute variables in the formatted HTML
      let processedSubject = rawSubject;
      let processedContent = htmlContentWithVariables;

      Object.entries(variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        const escapedPlaceholder = placeholder.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&",
        );
        const regex = new RegExp(escapedPlaceholder, "g");

        processedSubject = processedSubject.replace(regex, value || "");
        // Replace in HTML content (variables are already wrapped in <strong> tags)
        processedContent = processedContent.replace(regex, value || "");
      });

      const htmlContent = processedContent;
      const textContent = EmailFormatConverter.htmlToPlaintext(htmlContent);

      console.log("✅ UnifiedEmailService processed successfully:", {
        templateCode,
        subjectLength: processedSubject.length,
        htmlLength: htmlContent.length,
        textLength: textContent.length,
      });

      return {
        success: true,
        data: {
          subject: processedSubject,
          htmlContent,
          textContent,
        },
      };
    } catch (error) {
      console.error("❌ UnifiedEmailService processing error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * 🎯 ENHANCED: Send email with unified formatting
   */
  static async sendUnifiedEmail(
    payload: UnifiedEmailPayload,
  ): Promise<EmailResult> {
    try {
      console.log("📧 UnifiedEmailService sending email:", {
        to: payload.to,
        templateCode: payload.templateCode,
        candidateName: payload.candidateName,
      });

      // 🎯 Automatically merge dynamic company info variables if not already present
      let variables = { ...payload.variables };
      if (!variables.companyName || !variables.hrManagerName) {
        try {
          const companyVariablesResult =
            await companyInfoService.getEmailVariables();
          if (companyVariablesResult.success && companyVariablesResult.data) {
            variables = {
              ...companyVariablesResult.data,
              ...variables,
            };
          }
        } catch (companyError) {
          console.warn(
            "⚠️ Failed to load company info for unified email:",
            companyError,
          );
        }
      }

      // 1. Process email content with unified formatting
      const processResult = await this.processEmailContent(
        payload.templateCode,
        variables,
        payload.customContent,
        payload.customSubject,
      );

      if (!processResult.success || !processResult.data) {
        throw new Error(`Content processing failed: ${processResult.error}`);
      }

      const { subject, htmlContent, textContent } = processResult.data;

      // 2. Send via existing sendEmail method
      const result = await this.sendEmail({
        to: payload.to,
        subject,
        htmlContent,
        textContent,
        templateCode: payload.templateCode,
        templateVariables: payload.variables,
        senderEmail: payload.senderEmail,
        attachments: payload.attachments,
      });

      if (result.success) {
        // 3. Log email with unified status (skip if schema issues)
        try {
          await supabase.from("email_logs").insert({
            application_id: null, // Bulk emails don't have application_id
            recipient_email: payload.to,
            subject,
            content: htmlContent,
            status: "SENT",
            sent_at: new Date().toISOString(),
            template_code: payload.templateCode,
          });
        } catch (logError) {
          console.warn(
            "⚠️ Email sent successfully but logging failed:",
            logError,
          );
          // Don't fail the email send if logging fails
        }

        return {
          success: true,
          message: `Email sent successfully to ${payload.candidateName}`,
          emailId: result.emailId,
          method: result.method,
        };
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("❌ UnifiedEmailService send error:", error);

      // Log failed email attempt
      try {
        await supabase.from("email_logs").insert({
          application_id: null, // Bulk emails don't have application_id
          recipient_email: payload.to,
          subject: `Failed: ${payload.templateCode}`,
          content: error instanceof Error ? error.message : "Unknown error",
          status: "FAILED",
          sent_at: new Date().toISOString(),
          template_code: payload.templateCode,
          error_message:
            error instanceof Error ? error.message : "Unknown error",
        });
      } catch (logError) {
        console.warn("⚠️ Failed to log email error (non-critical):", logError);
      }

      return {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to send email",
      };
    }
  }

  /**
   * Original sendEmail method (now used internally)
   */
  static async sendEmail(payload: EmailPayload): Promise<EmailResult> {
    try {
      // Validate input payload first
      if (!payload.to || typeof payload.to !== "string") {
        return {
          success: false,
          message: "Email recipient is required and must be a valid string",
        };
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(payload.to)) {
        return {
          success: false,
          message: "Invalid email format for recipient",
        };
      }

      // Validate subject
      if (!payload.subject || typeof payload.subject !== "string") {
        return {
          success: false,
          message: "Email subject is required and must be a valid string",
        };
      }

      if (payload.subject.length > 200) {
        return {
          success: false,
          message: "Email subject must be 200 characters or less",
        };
      }

      // Lấy config đang active
      const activeConfig = await EmailConfigService.getActiveConfig();

      if (!activeConfig) {
        logger.warn("No active email config found");
        return {
          success: false,
          message: "Không có cấu hình email nào được kích hoạt",
        };
      }

      logger.info(
        `Sending email via active config: method=${activeConfig.email_method}, configName=${activeConfig.config_name}, to=${payload.to}`,
        "sendEmail",
      );

      // Route đến phương thức phù hợp
      if (activeConfig.email_method === "DIRECT") {
        return await this.sendViaDirectSMTP(payload, activeConfig);
      } else if (activeConfig.email_method === "N8N") {
        return await this.sendViaN8N(payload, activeConfig);
      } else {
        return {
          success: false,
          message: `Phương thức email không được hỗ trợ: ${activeConfig.email_method}`,
        };
      }
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error),
        "UnifiedEmailService.sendEmail error",
      );
      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Gửi email qua DIRECT SMTP - REAL EMAIL SENDING
   */
  private static async sendViaDirectSMTP(
    payload: EmailPayload,
    config: EmailConfig,
  ): Promise<EmailResult> {
    // Use correct type for emailLog (EmailLog | null)
    let emailLog: { id?: string } | null = null;
    try {
      // Tạo record trong email_logs
      const { data, error: logError } = await supabase
        .from("email_logs")
        .insert({
          recipient_email: payload.to,
          subject: payload.subject,
          email_body: payload.htmlContent || payload.textContent || "",
          status: "PROCESSING",
          template_used: payload.templateCode || "DIRECT_EMAIL",
          template_variables_complete: !!payload.templateVariables,
          sent_at: new Date().toISOString(),
        })
        .select()
        .single();
      emailLog = data;

      if (logError) {
        logger.error(
          typeof logError === "object" && "message" in logError
            ? logError.message
            : String(logError),
          "sendViaDirectSMTP/email_logs.insert",
        );
      }

      // GỬI EMAIL THẬT qua RealSMTPService
      logger.info(
        `Sending real email via SMTP... to: ${payload.to}, subject: ${payload.subject}, config: ${config.config_name}`,
        "sendViaDirectSMTP",
      );

      const realResult = await RealSMTPService.sendRealEmail(
        {
          to: payload.to,
          subject: payload.subject,
          htmlContent: payload.htmlContent,
          textContent: payload.textContent,
          attachments: payload.attachments,
          from: {
            name: config.smtp_from_name || "HR System",
            email: payload.senderEmail || config.smtp_from_email || config.smtp_username || "",
          },
        },
        config,
      );

      // Cập nhật status dựa trên kết quả thật
      if (emailLog && emailLog.id) {
        await supabase
          .from("email_logs")
          .update({
            status: realResult.success ? "SENT_REAL" : "FAILED",
            error_message: realResult.success
              ? `Real email sent: ${realResult.messageId}`
              : realResult.message,
          })
          .eq("id", emailLog.id);
      }

      if (realResult.success) {
        logger.info(
          `Real email sent successfully to: ${payload.to}, messageId: ${realResult.messageId}, config: ${config.config_name}`,
          "sendViaDirectSMTP",
        );

        return {
          success: true,
          message: `✅ Email đã được gửi thành công qua SMTP thực tế!\n\n📧 Tới: ${payload.to}\n📨 Server: ${config.smtp_host}:${config.smtp_port}\n🕐 ${new Date().toLocaleString("vi-VN")}\n\n🎉 EMAIL PRODUCTION ĐÃ ĐƯỢC GỬI!`,
          emailId: emailLog?.id,
          method: "DIRECT",
        };
      } else {
        logger.error(
          `Real email sending failed to: ${payload.to}, error: ${realResult.message}, config: ${config.config_name}`,
          "sendViaDirectSMTP",
        );

        return {
          success: false,
          message: realResult.message,
          emailId: emailLog?.id,
          method: "DIRECT",
        };
      }
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error),
        "sendViaDirectSMTP/catch",
      );
      // Update log with error
      if (emailLog && emailLog.id) {
        await supabase
          .from("email_logs")
          .update({
            status: "FAILED",
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          })
          .eq("id", emailLog.id);
      }
      return {
        success: false,
        message: `Lỗi gửi email SMTP: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Gửi email qua N8N Webhook
   */
  private static async sendViaN8N(
    payload: EmailPayload,
    config: EmailConfig,
  ): Promise<EmailResult> {
    let emailLog: { id?: string } | null = null;
    let webhookLog: { id?: string } | null = null;
    try {
      // Tạo record trong webhook_queue
      const { data: webhookData, error: queueError } = await supabase
        .from("webhook_queue")
        .insert({
          table_name: "unified_email",
          operation: "SEND_EMAIL",
          payload: {
            email: payload.to,
            subject: payload.subject,
            html_content: payload.htmlContent,
            text_content: payload.textContent,
            template_code: payload.templateCode,
            template_variables: payload.templateVariables,
            webhook_type: "unified_email",
            n8n_webhook_trigger: true,
            config_name: config.config_name,
            attachments: payload.attachments,
          },
          processed: false,
        })
        .select()
        .single();
      webhookLog = webhookData;

      if (queueError) {
        logger.error(
          typeof queueError === "object" && "message" in queueError
            ? queueError.message
            : String(queueError),
          "sendViaN8N/webhook_queue.insert",
        );
        return {
          success: false,
          message: `Lỗi xếp hàng email N8N: ${typeof queueError === "object" && "message" in queueError ? queueError.message : String(queueError)}`,
        };
      }

      // Tạo record trong email_logs
      const { data: emailData, error: logError } = await supabase
        .from("email_logs")
        .insert({
          recipient_email: payload.to,
          subject: payload.subject,
          email_body: payload.htmlContent || payload.textContent || "",
          status: "QUEUED_N8N",
          template_used: payload.templateCode || "N8N_WEBHOOK",
          template_variables_complete: !!payload.templateVariables,
          sent_at: new Date().toISOString(),
          webhook_queue_id: webhookLog?.id,
        })
        .select()
        .single();
      emailLog = emailData;

      if (logError) {
        logger.warn(
          typeof logError === "object" && "message" in logError
            ? logError.message
            : String(logError),
          "sendViaN8N/email_logs.insert",
        );
      }

      logger.info(
        `Email queued via N8N webhook to: ${payload.to}, webhookUrl: ${config.n8n_webhook_url}, queueId: ${webhookLog?.id}`,
        "sendViaN8N",
      );

      return {
        success: true,
        message: `✅ Email đã được xếp hàng qua N8N workflow\n\nWebhook: ${config.n8n_webhook_url}\nQueue ID: ${webhookLog?.id}`,
        emailId: emailLog?.id,
        method: "N8N",
      };
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error),
        "sendViaN8N/catch",
      );
      return {
        success: false,
        message: `Lỗi gửi email N8N: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Gửi email kích hoạt người dùng
   */
  static async sendUserActivationEmail(
    email: string,
    fullName: string,
    activationToken?: string,
  ): Promise<EmailResult> {
    const companyName = await this.getCompanyName();

    // Lấy thông tin System Admin từ config
    const systemAdmin = await configService.getSystemAdminInfo();

    return await this.sendEmail({
      to: email,
      subject: `Kích hoạt tài khoản - ${email} | ${companyName}`,
      templateCode: "TEMPLATE_ACCOUNT_ACTIVATION",
      templateVariables: {
        // Template variables theo format mới
        userName: fullName,
        userEmail: email,
        activationLink: `${typeof window !== "undefined" ? window.location.origin : "https://portal.kienthanhtin.com"}/auth/activate?token=${activationToken || ""}`,
        expirationTime: "24 giờ",
        companyName: companyName,
        supportEmail: systemAdmin.email,
        supportPhone: systemAdmin.phone,
        companyAddress: "66 An Dương Vương, P. An Lạc, TP. HCM",
        senderName: systemAdmin.name,
        senderTitle: systemAdmin.title,
      },
    });
  }

  /**
   * Gửi email reset password (dùng cho TEMPLATE_PASSWORD_RESET)
   */
  static async sendPasswordResetEmail(
    email: string,
    fullName: string,
    resetToken: string,
  ): Promise<EmailResult> {
    const companyName = await this.getCompanyName();

    // Lấy thông tin System Admin từ config
    const systemAdmin = await configService.getSystemAdminInfo();

    const resetUrl = `${typeof window !== "undefined" ? window.location.origin : "https://portal.kienthanhtin.com"}/auth/reset-password?token=${resetToken}`;

    return await this.sendEmail({
      to: email,
      subject: `Yêu cầu đặt lại mật khẩu - ${fullName}`,
      templateCode: "TEMPLATE_PASSWORD_RESET",
      templateVariables: {
        // Template variables theo SQL template
        full_name: fullName,
        reset_url: resetUrl,
        company_name: companyName,
        support_email: systemAdmin.email,
        support_phone: systemAdmin.phone,
        company_website: "www.kienthanhtin.com",
      },
    });
  }

  /**
   * Gửi email quên mật khẩu/khôi phục (dùng cho TEMPLATE_FORGOT_PASSWORD)
   */
  static async sendForgotPasswordEmail(
    email: string,
    fullName: string,
    recoveryToken: string,
  ): Promise<EmailResult> {
    const companyName = await this.getCompanyName();

    // Lấy thông tin System Admin từ config
    const systemAdmin = await configService.getSystemAdminInfo();

    const recoveryUrl = `${typeof window !== "undefined" ? window.location.origin : "https://portal.kienthanhtin.com"}/auth/reset-password?token=${recoveryToken}`;

    return await this.sendEmail({
      to: email,
      subject: `Hướng dẫn khôi phục mật khẩu - ${fullName}`,
      templateCode: "TEMPLATE_FORGOT_PASSWORD",
      templateVariables: {
        // Template variables theo SQL template
        full_name: fullName,
        recovery_url: recoveryUrl,
        company_name: companyName,
        support_email: systemAdmin.email,
        support_phone: systemAdmin.phone,
      },
    });
  }

  /**
   * Gửi email chào mừng
   */
  static async sendWelcomeEmail(
    email: string,
    fullName: string,
    tempPassword?: string,
  ): Promise<EmailResult> {
    const companyName = await this.getCompanyName();
    return await this.sendEmail({
      to: email,
      subject: `Chào mừng ${fullName} đến với hệ thống HR`,
      templateCode: "TEMPLATE_WELCOME",
      templateVariables: {
        full_name: fullName,
        email: email,
        temp_password: tempPassword || "",
        login_url: `${typeof window !== "undefined" ? window.location.origin : "https://portal.kienthanhtin.com"}/auth`,
        company_name: companyName,
      },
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
    templateCode?: string,
  ): Promise<EmailResult> {
    const companyName = await this.getCompanyName();

    return await this.sendEmail({
      to: email,
      subject: subject,
      htmlContent: content,
      templateCode: templateCode || "TEMPLATE_CANDIDATE_NOTIFICATION",
      templateVariables: {
        candidate_name: candidateName,
        email: email,
        company_name: companyName,
      },
    });
  }

  /**
   * 🎯 BULK EMAIL METHOD - Consistent with single email using unified formatting
   */
  static async sendBulkEmails(
    candidates: Array<{
      email: string;
      full_name: string;
      gender?: string;
      position?: string;
      application?: import("../types/database").Application;
    }>,
    templateCode: string,
    customContent?: string,
    customSubject?: string,
    senderEmail?: string,
  ): Promise<{
    success: boolean;
    results: Array<{
      candidate: { email: string; full_name: string };
      success: boolean;
      message: string;
    }>;
    summary: {
      total: number;
      successful: number;
      failed: number;
    };
  }> {
    const results: Array<{
      candidate: { email: string; full_name: string };
      success: boolean;
      message: string;
    }> = [];

    // Load selected SMTP account once for signature override
    let selectedAccount: any = null;
    if (senderEmail) {
      try {
        const accounts = await EmailConfigService.getSMTPAccounts();
        selectedAccount = accounts.find(
          (acc) => (acc.smtp_from_email || acc.smtp_username) === senderEmail
        );
      } catch (err) {
        console.error("Error loading SMTP accounts in bulk sending:", err);
      }
    }

    for (const candidate of candidates) {
      try {
        // 🎯 Lấy dynamic company variables - REQUIRED từ database
        const companyVariablesResult =
          await companyInfoService.getEmailVariables();
        if (!companyVariablesResult.success) {
          throw new Error(
            "Company information not available - email cannot be sent",
          );
        }
        const baseCompanyVariables = companyVariablesResult.data!;

        // Map gender to Vietnamese title
        const getCandidateTitle = (gender?: string | null): string => {
          if (gender === "male" || gender === "nam") return "Anh";
          if (gender === "female" || gender === "nữ" || gender === "nu")
            return "Chị";
          return "Anh/Chị"; // Default for 'other' or null
        };

        // Prepare variables for each candidate with dynamic data
        const variables: Record<string, string> = {
          candidateName: candidate.full_name,
          candidateTitle: getCandidateTitle(candidate.gender),
          position:
            candidate.position ||
            candidate.application?.position ||
            "Tuyển dụng",
          ...baseCompanyVariables,
        };

        // Override signature variables if custom sender is selected
        if (selectedAccount) {
          variables.hrManagerName = selectedAccount.smtp_from_name || variables.hrManagerName;
          variables.contactPerson = selectedAccount.smtp_from_name || variables.contactPerson;
          variables.companyEmail = selectedAccount.smtp_from_email || selectedAccount.smtp_username || variables.companyEmail;
          variables.supportEmail = selectedAccount.smtp_from_email || selectedAccount.smtp_username || variables.supportEmail;
        }

        // 🎯 Send using unified service for consistent formatting
        const result = await this.sendUnifiedEmail({
          to: candidate.email,
          candidateName: candidate.full_name,
          templateCode,
          variables,
          customContent,
          customSubject,
          senderEmail,
        });

        results.push({
          candidate: { email: candidate.email, full_name: candidate.full_name },
          success: result.success,
          message: result.message,
        });

        // Delay between emails to avoid rate limiting
        if (candidates.indexOf(candidate) < candidates.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      } catch (error) {
        results.push({
          candidate: { email: candidate.email, full_name: candidate.full_name },
          success: false,
          message: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    return {
      success: true,
      results,
      summary: {
        total: candidates.length,
        successful,
        failed,
      },
    };
  }

  /**
   * 🎯 STATUS EMAIL METHOD - For status change notifications with unified formatting
   * Overloaded to support both old API and new UnifiedEmailPayload
   */
  static async sendStatusEmail(
    payload: UnifiedEmailPayload,
  ): Promise<EmailResult>;
  static async sendStatusEmail(
    candidateId: string,
    newStatus: string,
    applicationData?: ApplicationEmailData,
  ): Promise<EmailResult>;
  static async sendStatusEmail(
    candidateIdOrPayload: string | UnifiedEmailPayload,
    newStatus?: string,
    applicationData?: ApplicationEmailData,
  ): Promise<EmailResult> {
    if (typeof candidateIdOrPayload === "object") {
      // 🎯 CRITICAL FIX: Use sendUnifiedEmail to process template with logo signature
      // sendEmail() bypasses template processing and signature generation
      return this.sendUnifiedEmail(candidateIdOrPayload);
    }

    // Handle legacy format
    const candidateId = candidateIdOrPayload;
    try {
      // Map status to template code
      const statusTemplateMap: Record<string, string> = {
        PENDING: "TEMPLATE_APPLICATION_RECEIVED",
        INTERVIEW: "TEMPLATE_INTERVIEW_INVITATION",
        ACCEPT: "TEMPLATE_JOB_OFFER",
        REJECT: "TEMPLATE_POLITE_REJECTION",
      };
      if (!newStatus || !(newStatus in statusTemplateMap)) {
        throw new Error("Invalid status for status email");
      }
      const templateCode = statusTemplateMap[newStatus];

      // Get candidate info
      const { data: candidate, error } = await supabase
        .from("candidates")
        .select("email, full_name, gender, position")
        .eq("id", candidateId)
        .single();

      if (error || !candidate) {
        throw new Error(`Candidate not found: ${candidateId}`);
      }

      // Map gender to Vietnamese title (support both English and Vietnamese values)
      const getCandidateTitle = (gender?: string | null): string => {
        if (gender === "male" || gender === "nam") return "Anh";
        if (gender === "female" || gender === "nữ" || gender === "nu")
          return "Chị";
        return "Anh/Chị"; // Default for 'other' or null
      };
      const candidateTitle = getCandidateTitle(candidate.gender);

      // 🎯 Lấy dynamic company variables - REQUIRED từ database
      const companyVariablesResult =
        await companyInfoService.getEmailVariables();
      if (!companyVariablesResult.success) {
        throw new Error(
          "Company information not available - email cannot be sent",
        );
      }
      const baseCompanyVariables = companyVariablesResult.data!;

      const variables: Record<string, string> = {
        candidateName: candidate.full_name,
        candidateTitle,
        position:
          candidate.position || applicationData?.position || "Tuyển dụng",
        interviewDate: applicationData?.interview_date
          ? new Date(applicationData.interview_date).toLocaleDateString("vi-VN")
          : new Date().toLocaleDateString("vi-VN"),
        interviewLocation:
          applicationData?.interview_location ||
          baseCompanyVariables.interviewLocation,
        interviewer:
          applicationData?.interviewer || baseCompanyVariables.hrManagerTitle,
        ...baseCompanyVariables,
        startDate: applicationData?.start_date
          ? new Date(applicationData.start_date).toLocaleDateString("vi-VN")
          : new Date().toLocaleDateString("vi-VN"),
        salaryOffer:
          applicationData?.salary_offer?.toString() ||
          "Thoả thuận theo năng lực",
      };

      // 🎯 Send using unified service for consistent formatting
      return await this.sendUnifiedEmail({
        to: candidate.email,
        candidateName: candidate.full_name,
        templateCode,
        variables,
      });
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error),
        "sendStatusEmail/legacy-catch",
      );
      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to send status email",
      };
    }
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
        .from("email_logs")
        .select("status, sent_at")
        .order("sent_at", { ascending: false })
        .limit(1000);

      if (error) {
        logger.error(
          error instanceof Error ? error.message : String(error),
          "getEmailStats/stats-error",
        );
        return {
          totalSent: 0,
          successRate: 0,
          lastUsed: null,
          activeConfig,
        };
      }

      const totalSent = logs?.length || 0;
      const successful =
        logs?.filter(
          (log) =>
            log.status === "SENT" ||
            log.status === "SENT_SIMULATION" ||
            log.status === "SENT_UNIFIED" ||
            log.status === "QUEUED_N8N",
        ).length || 0;

      const successRate = totalSent > 0 ? (successful / totalSent) * 100 : 0;
      const lastUsed = logs?.[0]?.sent_at || null;

      return {
        totalSent,
        successRate,
        lastUsed,
        activeConfig,
      };
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error),
        "getEmailStats/catch",
      );
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null,
        activeConfig: null,
      };
    }
  }
}
