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
      // Try the database function first
      const { data, error } = await supabase.rpc(
        "send_custom_password_reset_email",
        {
          user_email: email,
        },
      );

      if (error) {
        console.warn("Database function not available, using fallback method:", error.message);
        
        // Fallback: Create webhook queue entry directly
        return await this.sendPasswordResetEmailFallback(email);
      }

      toast.success("Đã gửi email đặt lại mật khẩu qua N8N template!");
      return data || true;
    } catch (error) {
      console.error("Exception in sendPasswordResetEmail:", error);
      
      // Try fallback method as last resort
      try {
        console.log("Attempting fallback method...");
        return await this.sendPasswordResetEmailFallback(email);
      } catch (fallbackError) {
        console.error("Fallback also failed:", fallbackError);
        toast.error("Có lỗi xảy ra khi gửi email đặt lại mật khẩu");
        return false;
      }
    }
  }

  /**
   * Fallback method to send password reset email when database function is not available
   */
  private static async sendPasswordResetEmailFallback(email: string): Promise<boolean> {
    try {
      // Get user profile information
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", email)
        .eq("is_active", true)
        .single();

      if (profileError || !profile) {
        console.error("User not found or inactive:", email);
        toast.error("Không tìm thấy người dùng hoặc tài khoản đã bị vô hiệu hóa");
        return false;
      }

      // Generate a simple reset token
      const resetToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
      
      // Insert webhook queue entry for password reset email
      const { error: queueError } = await supabase
        .from("webhook_queue")
        .insert({
          table_name: "auth_users",
          operation: "SEND_PASSWORD_RESET",
          payload: {
            email: email,
            full_name: profile.full_name,
            reset_token: resetToken,
            reset_url: `https://hrflow.kienthanhtin.com/auth?reset=${resetToken}`,
            template_code: "TEMPLATE_PASSWORD_RESET",
            webhook_type: "auth_email",
            n8n_webhook_trigger: true
          },
          processed: false
        });

      if (queueError) {
        console.error("Error inserting into webhook queue:", queueError);
        toast.error("Lỗi xếp hàng email đặt lại mật khẩu");
        return false;
      }

      toast.success("Đã gửi email đặt lại mật khẩu qua N8N template! (Fallback method)");
      return true;
    } catch (error) {
      console.error("Fallback method failed:", error);
      throw error;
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

}
