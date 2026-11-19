import { supabase } from "@/integrations/supabase/client";

export class DynamicEmailService {
  static async sendEmail(
    to: string,
    subject: string,
    textContent?: string,
    htmlContent?: string,
  ): Promise<{ success: boolean; message: string; messageId?: string }> {
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError || !sessionData.session?.access_token) {
        return {
          success: false,
          message: "Sign in with an HR account to send email.",
        };
      }

      const response = await fetch("/api/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({ to, subject, textContent, htmlContent }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        return {
          success: false,
          message: result.message || "Email delivery failed.",
        };
      }

      return {
        success: true,
        message: result.message || "Email sent successfully.",
        messageId: result.messageId,
      };
    } catch {
      return {
        success: false,
        message: "Email delivery failed.",
      };
    }
  }
}
