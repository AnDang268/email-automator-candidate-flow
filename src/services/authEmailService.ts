import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { WebhookQueue } from "@/types/database";

/**
 * AuthEmailService - Handles authentication emails through N8N webhook system
 * Ensures all auth emails use custom templates instead of Supabase built-in emails
 */
export class AuthEmailService {
  /**
   * Send activation email for new user
   */
  static async sendActivationEmail(
    email: string,
    fullName: string,
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc(
        "trigger_user_activation_email",
        {
          user_email: email,
          user_name: fullName,
          activation_token: null, // Let Supabase handle this
          redirect_url: `${window.location.origin}/auth`,
        },
      );

      if (error) {
        console.error("Error sending activation email:", error);
        toast.error(`Lỗi gửi email kích hoạt: ${error.message}`);
        return false;
      }

      toast.success("Đã gửi email kích hoạt qua N8N template!");
      return data || true;
    } catch (error) {
      console.error("Exception in sendActivationEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email kích hoạt");
      return false;
    }
  }

  /**
   * Send password reset email
   */
  static async sendPasswordResetEmail(email: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc(
        "send_custom_password_reset_email",
        {
          user_email: email,
        },
      );

      if (error) {
        console.error("Error sending password reset email:", error);
        toast.error(`Lỗi gửi email đặt lại mật khẩu: ${error.message}`);
        return false;
      }

      toast.success("Đã gửi email đặt lại mật khẩu qua N8N template!");
      return data || true;
    } catch (error) {
      console.error("Exception in sendPasswordResetEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email đặt lại mật khẩu");
      return false;
    }
  }

  /**
   * Send welcome email for new user (after signup completion)
   */
  static async sendWelcomeEmail(
    email: string,
    fullName: string,
    tempPassword?: string,
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc("trigger_user_welcome_email", {
        user_email: email,
        user_name: fullName,
        temp_password: tempPassword || null,
        activation_token: null,
        redirect_url: `${window.location.origin}/`,
      });

      if (error) {
        console.error("Error sending welcome email:", error);
        toast.error(`Lỗi gửi email chào mừng: ${error.message}`);
        return false;
      }

      toast.success("Đã gửi email chào mừng qua N8N template!");
      return data || true;
    } catch (error) {
      console.error("Exception in sendWelcomeEmail:", error);
      toast.error("Có lỗi xảy ra khi gửi email chào mừng");
      return false;
    }
  }

  /**
   * Check email queue status for auth emails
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

  /**
   * Test auth email system by sending a test activation email
   */
  static async testAuthEmailSystem(): Promise<boolean> {
    const testEmail = "test@example.com";
    const testName = "Test User";

    console.log("🧪 Testing auth email system...");

    try {
      // Test sending activation email
      const result = await this.sendActivationEmail(testEmail, testName);

      if (result) {
        console.log("✅ Auth email system test passed!");
        toast.success("Auth email system working correctly!");
        return true;
      } else {
        console.log("❌ Auth email system test failed!");
        toast.error("Auth email system test failed");
        return false;
      }
    } catch (error) {
      console.error("❌ Auth email system test error:", error);
      toast.error("Auth email system test error");
      return false;
    }
  }
}
