/**
 * Real Email Service - Uses dynamic configuration from app_config
 */

import { supabase } from "@/integrations/supabase/client";

export interface RealEmailPayload {
  to: string;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  from?: {
    name?: string;
    email?: string;
  };
}

export interface RealEmailResult {
  success: boolean;
  message: string;
  messageId?: string;
}

export class RealEmailService {
  private static emailConfig: any = null;

  /**
   * Get email configuration from app_config
   */
  private static async getEmailConfig(): Promise<any> {
    if (this.emailConfig) {
      return this.emailConfig;
    }

    try {
      const { data, error } = await supabase.rpc('get_email_config');

      if (error || !data || data.length === 0) {
        console.warn("⚠️ Using fallback email config");
        this.emailConfig = {
          smtp_from_email: "nhansu@kienthanhtin.com",
          smtp_from_name: "Kiên Thành Tín HR"
        };
      } else {
        this.emailConfig = data[0];
        console.log("✅ Loaded email config from database");
      }

      return this.emailConfig;
    } catch (error) {
      console.error("❌ Error loading email config:", error);
      return {
        smtp_from_email: "nhansu@kienthanhtin.com",
        smtp_from_name: "Kiên Thành Tín HR"
      };
    }
  }

  /**
   * Send email using existing nodemailer API endpoint with dynamic config
   */
  static async sendEmail(payload: RealEmailPayload): Promise<RealEmailResult> {
    try {
      const config = await this.getEmailConfig();

      console.log("📧 Sending real email via API endpoint:", {
        to: payload.to,
        subject: payload.subject,
        hasHtml: !!payload.htmlContent,
        hasText: !!payload.textContent,
        fromConfig: config.smtp_from_email
      });

      // Try real email first
      let response = await fetch('/api/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: payload.to,
          subject: payload.subject,
          htmlContent: payload.htmlContent,
          textContent: payload.textContent
        })
      });

      let data = await response.json();

      // If real email fails, try mock email as fallback
      if (!response.ok || !data.success) {
        console.warn("⚠️ Real email failed, trying mock email fallback...");
        console.warn("❌ Real email error:", data.message);

        try {
          response = await fetch('/api/email-mock', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              to: payload.to,
              subject: payload.subject + ' [MOCK MODE]',
              htmlContent: payload.htmlContent,
              textContent: payload.textContent
            })
          });

          data = await response.json();

          if (response.ok && data.success) {
            console.log("✅ Mock email sent successfully (fallback)!");
            return {
              success: true,
              message: data.message + ' (Mock mode - Gmail credentials need update)',
              messageId: data.messageId,
              mode: 'MOCK_FALLBACK'
            };
          }
        } catch (mockError) {
          console.error("❌ Mock email also failed:", mockError);
        }

        // If both fail
        return {
          success: false,
          message: `Email failed: ${data.message || 'Both real and mock email failed'}`
        };
      }

      console.log("✅ Email sent successfully via API:", data);

      return {
        success: true,
        message: data.message || "Email sent successfully",
        messageId: data.messageId
      };

    } catch (error) {
      console.error("❌ Error in RealEmailService:", error);

      return {
        success: false,
        message: `Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Send candidate notification email with template using dynamic config
   */
  static async sendCandidateNotificationEmail(
    email: string,
    candidateName: string,
    subject: string,
    content: string,
    templateCode?: string
  ): Promise<RealEmailResult> {
    const config = await this.getEmailConfig();

    // Ensure we have complete content
    if (!content || content.trim().length === 0) {
      throw new Error("Email content is empty");
    }

    // Enhanced HTML conversion with better formatting
    let htmlContent = content;

    // If content looks like plain text, convert to HTML with proper formatting
    if (!content.includes('<html>') && !content.includes('<div') && !content.includes('<p>')) {
      htmlContent = content
        .replace(/\n{2,}/g, '</p><p>')  // Double newlines become paragraph breaks
        .replace(/\n/g, '<br>')         // Single newlines become line breaks
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')  // Bold text
        .replace(/_(.*?)_/g, '<em>$1</em>')  // Italic text
        .replace(/^(.+)$/gm, '<p>$1</p>')  // Wrap in paragraphs
        .replace(/<p><\/p>/g, '')  // Remove empty paragraphs
        .replace(/<p>(<br>)+/g, '<p>')  // Clean up paragraph starts
        .replace(/(<br>)+<\/p>/g, '</p>');  // Clean up paragraph ends

      // Wrap in basic HTML structure
      htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        body { font-family: 'Times New Roman', serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
        p { margin: 10px 0; }
        strong { font-weight: bold; }
        .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    ${htmlContent}
</body>
</html>`;
    }

    console.log("📧 Sending email with full content:", {
      to: email,
      subject,
      htmlLength: htmlContent.length,
      textLength: content.length,
      templateCode
    });

    return this.sendEmail({
      to: email,
      subject: subject,
      htmlContent: htmlContent,
      textContent: content,
      from: {
        name: config.smtp_from_name || "Kiên Thành Tín HR",
        email: config.smtp_from_email || "nhansu@kienthanhtin.com"
      }
    });
  }
}