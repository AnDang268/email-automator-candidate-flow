import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { WebhookQueue } from "@/types/database";
import { UnifiedEmailService } from "./unifiedEmailService";

/**
 * AuthEmailService - Handles authentication emails through unified email system
 * Automatically uses active email config (DIRECT SMTP or N8N)
 */
export class AuthEmailService {
  /**
   * Send activation email for new user using active config
   */
  static async sendActivationEmail(
    email: string,
    fullName: string,
    activationToken?: string
  ): Promise<boolean> {
    try {
      const result = await UnifiedEmailService.sendUserActivationEmail(
        email,
        fullName,
        activationToken
      );

      if (result.success) {
        toast.success(`Email kích hoạt đã được gửi qua ${result.method}!`);
        return true;
      } else {
        console.error("Error sending activation email:", result.message);
        toast.error(`Lỗi gửi email kích hoạt: ${result.message}`);
        return false;
      }
    } catch (error) {
      console.error("Exception in sendActivationEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email kích hoạt");
      return false;
    }
  }

  /**
   * Send password reset email using active config
   */
  static async sendPasswordResetEmail(email: string): Promise<boolean> {
    try {
      // Get user profile to get full name
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("email", email)
        .eq("is_active", true)
        .single();

      const fullName = profile?.full_name || 'User';
      const resetToken = Math.random().toString(36).substring(2) + Date.now().toString(36);

      const result = await UnifiedEmailService.sendPasswordResetEmail(
        email,
        fullName,
        resetToken
      );

      if (result.success) {
        toast.success(`Email đặt lại mật khẩu đã được gửi qua ${result.method}!`);
        return true;
      } else {
        console.error("Error sending password reset email:", result.message);
        toast.error(`Lỗi gửi email đặt lại mật khẩu: ${result.message}`);
        return false;
      }
    } catch (error) {
      console.error("Exception in sendPasswordResetEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email đặt lại mật khẩu");
      return false;
    }
  }


  /**
   * Send welcome email for new user using active config
   */
  static async sendWelcomeEmail(
    email: string,
    fullName: string,
    tempPassword?: string,
  ): Promise<boolean> {
    try {
      const result = await UnifiedEmailService.sendWelcomeEmail(
        email,
        fullName,
        tempPassword
      );

      if (result.success) {
        toast.success(`Email chào mừng đã được gửi qua ${result.method}!`);
        return true;
      } else {
        console.error("Error sending welcome email:", result.message);
        toast.error(`Lỗi gửi email chào mừng: ${result.message}`);
        return false;
      }
    } catch (error) {
      console.error("Exception in sendWelcomeEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email chào mừng");
      return false;
    }
  }

  /**
   * Get unified email statistics using active config
   */
  static async getEmailStats() {
    try {
      return await UnifiedEmailService.getEmailStats();
    } catch (error) {
      console.error("Exception in getEmailStats:", error);
      return {
        totalSent: 0,
        successRate: 0,
        lastUsed: null,
        activeConfig: null
      };
    }
  }

  /**
   * Check email queue status for auth emails (for backward compatibility)
   */
  static async getAuthEmailQueueStatus(): Promise<WebhookQueue[]> {
    try {
      const { data, error } = await supabase
        .from("webhook_queue")
        .select("*")
        .in("operation", [
          "SEND_ACTIVATION_EMAIL",
          "SEND_PASSWORD_RESET",
          "SEND_FORGOT_PASSWORD",
          "SEND_WELCOME",
          "SEND_EMAIL" // Add unified email operation
        ])
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Error fetching auth email queue:", error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error("Exception in getAuthEmailQueueStatus:", error);
      return [];
    }
  }

}
