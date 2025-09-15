/**
 * Real Email Service - Uses Supabase Edge Functions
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
  /**
   * Send email using existing nodemailer API endpoint
   */
  static async sendEmail(payload: RealEmailPayload): Promise<RealEmailResult> {
    try {
      console.log("📧 Sending real email via API endpoint:", {
        to: payload.to,
        subject: payload.subject,
        hasHtml: !!payload.htmlContent,
        hasText: !!payload.textContent
      });

      const response = await fetch('/api/email', {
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

      const data = await response.json();

      if (!response.ok || !data.success) {
        console.error("❌ Email API error:", data.message);
        return {
          success: false,
          message: data.message || 'Email API failed'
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
   * Send candidate notification email with template
   */
  static async sendCandidateNotificationEmail(
    email: string,
    candidateName: string,
    subject: string,
    content: string,
    templateCode?: string
  ): Promise<RealEmailResult> {
    // Convert plain text to simple HTML
    const htmlContent = content
      .replace(/\n/g, '<br>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    return this.sendEmail({
      to: email,
      subject: subject,
      htmlContent: htmlContent,
      textContent: content,
      from: {
        name: "Kiên Thành Tín HR",
        email: "hr@kienthanhtin.com"
      }
    });
  }
}