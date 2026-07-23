/**
 * 📧 Template Email Sender Service
 *
 * Service để gửi email sử dụng template từ database
 * Tích hợp với authentication email templates
 */

import { supabase } from "@/integrations/supabase/client";
import { authEmailService } from "./authEmailService";
import { UnifiedEmailService } from "./unifiedEmailService";
import { toast } from "sonner";

export interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: any[];
  category: string;
  isActive: boolean;
}

export interface TemplateEmailRequest {
  templateCode: string;
  recipientEmail: string;
  variables: Record<string, string>;
  userId?: string;
}

export interface TemplateEmailResult {
  success: boolean;
  message: string;
  messageId?: string;
  templateUsed?: string;
  mode?: string;
}

/**
 * Template Email Sender Service
 */
export class TemplateEmailSender {
  /**
   * Lấy template từ database bằng code
   */
  static async getTemplate(
    templateCode: string,
  ): Promise<EmailTemplate | null> {
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .eq("code", templateCode)
        .eq("isActive", true)
        .single();

      if (error) {
        console.error("❌ Error getting template:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("💥 Exception getting template:", error);
      return null;
    }
  }

  /**
   * Thay thế variables trong template
   */
  static replaceVariables(
    content: string,
    variables: Record<string, string>,
  ): string {
    let result = content;

    // Replace {{variable}} với giá trị thực
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
      result = result.replace(regex, value || "");
    }

    // Thay thế các default variables
    result = result.replace(
      /\{\{currentDate\}\}/g,
      new Date().toLocaleDateString("vi-VN"),
    );
    result = result.replace(
      /\{\{currentTime\}\}/g,
      new Date().toLocaleString("vi-VN"),
    );
    result = result.replace(
      /\{\{currentYear\}\}/g,
      new Date().getFullYear().toString(),
    );

    return result;
  }

  /**
   * Gửi email với template cho ứng viên
   */
  static async sendCandidateEmail(
    request: TemplateEmailRequest,
  ): Promise<TemplateEmailResult> {
    try {
      console.log(
        "📧 Sending candidate email with template:",
        request.templateCode,
      );

      // Lấy template từ database
      const template = await this.getTemplate(request.templateCode);

      if (!template) {
        return {
          success: false,
          message: `Template ${request.templateCode} not found in database`,
        };
      }

      // Thay thế variables trong subject và content
      const finalSubject = this.replaceVariables(
        template.subject,
        request.variables,
      );
      const finalHtmlContent = this.replaceVariables(
        template.htmlContent,
        request.variables,
      );
      const finalTextContent = this.replaceVariables(
        template.textContent,
        request.variables,
      );

      console.log("✅ Template processed successfully");
      console.log("📝 Subject:", finalSubject);

      // Gửi email bằng UnifiedEmailService với logo support
      console.log(
        "🎯 TemplateEmailSender: Using UnifiedEmailService for logo support",
      );

      const emailResult = await UnifiedEmailService.sendUnifiedEmail({
        to: request.recipientEmail,
        subject: finalSubject,
        templateCode: request.templateCode,
        variables: request.variables,
        customContent: finalHtmlContent,
      });

      if (emailResult.success) {
        // Log email đã gửi
        await this.logEmailSent({
          templateCode: request.templateCode,
          recipientEmail: request.recipientEmail,
          subject: finalSubject,
          status: "sent",
          messageId: emailResult.messageId,
          userId: request.userId,
        });

        return {
          success: true,
          message: `Email sent successfully using template ${template.name}`,
          messageId: emailResult.messageId,
          templateUsed: template.name,
          mode: emailResult.mode || "DIRECT_SMTP",
        };
      } else {
        return {
          success: false,
          message: `Failed to send email: ${emailResult.message}`,
          templateUsed: template.name,
        };
      }
    } catch (error) {
      console.error("💥 Error in sendCandidateEmail:", error);
      return {
        success: false,
        message: `Exception: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Gửi email kích hoạt tài khoản với template
   */
  static async sendAccountActivationEmail(
    userEmail: string,
    userName: string,
    userId: string,
    metadata?: Record<string, any>,
  ): Promise<TemplateEmailResult> {
    try {
      const authEmailInstance = new authEmailService.constructor();

      const result = await authEmailInstance.sendAccountActivationEmail({
        user: {
          id: userId,
          email: userEmail,
          name: userName,
        },
        type: "activation",
        metadata: metadata,
        expirationMinutes: 1440, // 24 hours
      });

      if (result.success) {
        toast.success("Email kích hoạt đã được gửi!");
        return {
          success: true,
          message: "Account activation email sent successfully",
          messageId: result.data?.messageId,
          templateUsed: "TEMPLATE_ACCOUNT_ACTIVATION",
        };
      } else {
        toast.error(`Lỗi gửi email kích hoạt: ${result.error}`);
        return {
          success: false,
          message: `Failed to send activation email: ${result.error}`,
        };
      }
    } catch (error) {
      console.error("💥 Error sending activation email:", error);
      toast.error("Có lỗi xảy ra khi gửi email kích hoạt");
      return {
        success: false,
        message: `Exception: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Lấy danh sách templates theo category
   */
  static async getTemplatesByCategory(
    category: string,
  ): Promise<EmailTemplate[]> {
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .eq("category", category)
        .eq("isActive", true)
        .order("name");

      if (error) {
        console.error("❌ Error getting templates by category:", error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error("💥 Exception getting templates by category:", error);
      return [];
    }
  }

  /**
   * Lấy tất cả templates
   */
  static async getAllTemplates(): Promise<EmailTemplate[]> {
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .eq("isActive", true)
        .order("category, name");

      if (error) {
        console.error("❌ Error getting all templates:", error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error("💥 Exception getting all templates:", error);
      return [];
    }
  }

  /**
   * Log email đã gửi vào database
   */
  private static async logEmailSent(emailLog: {
    templateCode: string;
    recipientEmail: string;
    subject: string;
    status: string;
    messageId?: string;
    userId?: string;
  }) {
    try {
      const { error } = await supabase.from("email_logs").insert({
        template_code: emailLog.templateCode,
        recipient_email: emailLog.recipientEmail,
        subject: emailLog.subject,
        status: emailLog.status,
        message_id: emailLog.messageId,
        application_id: emailLog.userId,
        sent_at: new Date().toISOString(),
        email_method: "TEMPLATE_SERVICE",
      });

      if (error) {
        console.error("❌ Error logging email:", error);
      }
    } catch (error) {
      console.error("💥 Exception logging email:", error);
    }
  }

  /**
   * Test template với sample data
   */
  static async previewTemplate(
    templateCode: string,
    sampleVariables: Record<string, string>,
  ): Promise<{
    success: boolean;
    preview?: {
      subject: string;
      htmlContent: string;
      textContent: string;
    };
    error?: string;
  }> {
    try {
      const template = await this.getTemplate(templateCode);

      if (!template) {
        return {
          success: false,
          error: `Template ${templateCode} not found`,
        };
      }

      // Thay thế variables để preview
      const preview = {
        subject: this.replaceVariables(template.subject, sampleVariables),
        htmlContent: this.replaceVariables(
          template.htmlContent,
          sampleVariables,
        ),
        textContent: this.replaceVariables(
          template.textContent,
          sampleVariables,
        ),
      };

      return {
        success: true,
        preview,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}

// Export default instance
export const templateEmailSender = TemplateEmailSender;
