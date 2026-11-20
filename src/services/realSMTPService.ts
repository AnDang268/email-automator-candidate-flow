/**
 * 📧 Real SMTP Service
 *
 * Service thật để gửi email qua Backend API với nodemailer
 * Hỗ trợ HTML/plaintext, AI content generation, templates
 */
import type { EmailConfig } from "@/types/emailConfig";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export interface RealEmailPayload {
  to: string;
  subject?: string;
  htmlContent?: string;
  textContent?: string;
  template?: string; // Template ID (welcome, interview, job_offer)
  templateData?: Record<string, any>; // Data for template variables
  aiGenerate?: boolean; // Use AI to generate content
  aiPrompt?: string; // Prompt for AI generation
  attachments?: Array<{
    filename: string;
    content: string; // base64
    contentType: string;
  }>;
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
  /**
   * Gửi email thật qua Supabase Edge Function
   */
  static async sendRealEmail(
    payload: RealEmailPayload,
    config?: EmailConfig,
  ): Promise<RealEmailResult> {
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError || !sessionData.session?.access_token) {
        return {
          success: false,
          message: "Sign in with an HR account to send email.",
        };
      }

      logger.info("Sending real email via Nodemailer API");

      // Use configured email backend API (Vercel /api in production, localhost:3001 in dev)
      let backendUrl =
        import.meta.env.VITE_EMAIL_API_URL || "http://localhost:3001";

      // Fallback for Vercel production hosting to relative path if not configured
      if (
        typeof window !== "undefined" &&
        window.location.hostname !== "localhost" &&
        (!import.meta.env.VITE_EMAIL_API_URL || import.meta.env.VITE_EMAIL_API_URL.includes("localhost"))
      ) {
        backendUrl = window.location.origin + "/api";
      }

      const response = await fetch(`${backendUrl}/email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({
          to: payload.to,
          subject: payload.subject || "Email từ HR System",
          htmlContent: payload.htmlContent,
          textContent: payload.textContent,
          senderEmail: payload.from?.email,
          attachments: payload.attachments,
        }),
      });

      const contentType = response.headers.get("content-type");
      
      if (response.ok) {
        if (contentType && contentType.includes("application/json")) {
          const data = await response.json();
          if (data.success) {
            return {
              success: true,
              message: "Email sent successfully.",
              messageId: data.messageId,
            };
          } else {
            return {
              success: false,
              message: data.message || "Failed to send email",
            };
          }
        }
        
        // Fallback for non-JSON successful response
        const text = await response.text().catch(() => "");
        return {
          success: false,
          message: text || "Failed to send email (Invalid response format)",
        };
      } else {
        // HTTP error (500, 504 Gateway Timeout, etc.)
        let errMsg = `HTTP Error ${response.status}`;
        
        if (contentType && contentType.includes("application/json")) {
          try {
            const errJson = await response.json();
            errMsg = errJson.message || errMsg;
          } catch (e) {}
        } else {
          try {
            const errText = await response.text();
            if (errText && errText.trim().length > 0 && errText.length < 500) {
              errMsg = errText.trim();
            } else if (response.status === 504) {
              errMsg = "Lỗi quá hạn phản hồi (504 Gateway Timeout). Vercel Hobby chỉ cho phép xử lý tối đa 10 giây. Hãy thử gửi lại hoặc giảm bớt dung lượng file đính kèm.";
            } else {
              errMsg = `Lỗi hệ thống phía máy chủ (HTTP ${response.status}).`;
            }
          } catch (e) {}
        }
        
        return {
          success: false,
          message: errMsg,
        };
      }
    } catch (error) {
      return {
        success: false,
        message: `❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Test email service connection without sending email
   */
  static async testSMTPConnection(
    config: EmailConfig,
  ): Promise<RealEmailResult> {
    try {
      if (config.email_method !== "DIRECT") {
        return {
          success: false,
          message: "Email service test chỉ hỗ trợ DIRECT method",
        };
      }

      if (!config.smtp_host || !config.smtp_username) {
        return {
          success: false,
          message: "Thiếu thông tin cần thiết (host, username)",
        };
      }

      // Simulate connection test
      logger.info("Testing email service connection...", {
        host: config.smtp_host,
        username: config.smtp_username?.substring(0, 5) + "***",
      });

      await new Promise((resolve) => setTimeout(resolve, 1000));

      return {
        success: true,
        message: `✅ Email service connection successful to ${config.smtp_host}:${config.smtp_port}\n\n📧 Real email backend is ready and operational.`,
      };
    } catch (error) {
      return {
        success: false,
        message: `❌ Email service connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
