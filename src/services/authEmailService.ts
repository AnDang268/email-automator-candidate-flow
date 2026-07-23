import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { WebhookQueue } from "@/types/database";
import { UnifiedEmailService } from "./unifiedEmailService";
import { BaseService } from "./core/BaseService";
import { ServiceResult } from "./core/interfaces";
import { logger } from "@/utils/logger";
import { EnhancedEmailTemplateService } from "./enhancedEmailTemplateService";

export interface AuthToken {
  id: string;
  user_id: string;
  token_type: "activation" | "password_reset" | "forgot_password" | "2fa";
  token_hash: string;
  expires_at: string;
  used_at?: string;
  created_at: string;
  metadata: Record<string, any>;
}

export interface UserInfo {
  id: string;
  email: string;
  name?: string;
  phone?: string;
}

export interface AuthEmailRequest {
  user: UserInfo;
  type: "activation" | "password_reset" | "forgot_password" | "2fa";
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    deviceInfo?: string;
    location?: string;
  };
  customVariables?: Record<string, string>;
  expirationMinutes?: number;
}

export interface AuthEmailResult {
  success: boolean;
  message: string;
  token?: string;
  expiresAt?: string;
  messageId?: string;
}

/**
 * 🔐 Enhanced Authentication Email Service
 *
 * Xử lý tất cả email liên quan đến authentication:
 * - Kích hoạt tài khoản với template mới
 * - Đặt lại mật khẩu với bảo mật cao
 * - Quên mật khẩu với hướng dẫn chi tiết
 * - Xác thực hai yếu tố (2FA)
 *
 * Tương thích ngược với hệ thống cũ
 */
export class AuthEmailService extends BaseService {
  private templateService: EnhancedEmailTemplateService;

  constructor() {
    super("AuthEmailService");
    this.templateService = new EnhancedEmailTemplateService();
  }
  /**
   * 🚀 Gửi email kích hoạt tài khoản với template mới
   */
  async sendAccountActivationEmail(
    request: AuthEmailRequest,
  ): Promise<ServiceResult<AuthEmailResult>> {
    return this.execute(
      async () => {
        // Tạo activation token
        const tokenData = await this.createAuthToken(
          request.user.id,
          "activation",
          request.expirationMinutes || 1440, // 24 hours default
          request.metadata,
        );

        if (!tokenData.success) {
          throw new Error(
            `Failed to create activation token: ${tokenData.error}`,
          );
        }

        const token = tokenData.data!;
        const activationLink = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/activate?token=${token.token}`;

        // Chuẩn bị variables cho template
        const variables = {
          userName: request.user.name || request.user.email.split("@")[0],
          userEmail: request.user.email,
          activationLink,
          expirationTime: "24 giờ",
          companyName: "",
          supportEmail: "nhansu@kienthanhtin.com",
          supportPhone: "0919 534 349",
          companyAddress: "66 An Dương Vương, P. An Lạc, TP. HCM",
          ...request.customVariables,
        };

        // Lấy template từ database bằng code
        const template = await this.getTemplateByCode(
          "TEMPLATE_ACCOUNT_ACTIVATION",
        );

        // Gửi email bằng template service
        const emailResult = await this.templateService.sendTemplateEmail({
          templateId: template.id,
          recipients: [request.user.email],
          variables,
          priority: "high",
        });

        if (!emailResult.success) {
          throw new Error(
            `Failed to send activation email: ${emailResult.error}`,
          );
        }

        return {
          success: true,
          message: "Account activation email sent successfully",
          token: token.token,
          expiresAt: token.expires_at,
          messageId: emailResult.data?.messageId,
        };
      },
      "sendAccountActivationEmail",
      { userId: request.user.id, email: request.user.email },
    );
  }

  /**
   * Send activation email for new user using active config (Backward compatibility)
   */
  static async sendActivationEmail(
    email: string,
    fullName: string,
    activationToken?: string,
  ): Promise<boolean> {
    try {
      const result = await UnifiedEmailService.sendUserActivationEmail(
        email,
        fullName,
        activationToken,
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
   * 🔒 Gửi email đặt lại mật khẩu với bảo mật cao
   */
  async sendPasswordResetEmail(
    request: AuthEmailRequest,
  ): Promise<ServiceResult<AuthEmailResult>> {
    return this.execute(
      async () => {
        // Tạo reset token
        const tokenData = await this.createAuthToken(
          request.user.id,
          "password_reset",
          request.expirationMinutes || 60, // 1 hour default
          request.metadata,
        );

        if (!tokenData.success) {
          throw new Error(`Failed to create reset token: ${tokenData.error}`);
        }

        const token = tokenData.data!;
        const resetLink = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/reset-password?token=${token.token}`;

        // Chuẩn bị variables cho template
        const variables = {
          userName: request.user.name || request.user.email.split("@")[0],
          userEmail: request.user.email,
          resetLink,
          expirationTime: "1 giờ",
          requestTime: new Date().toLocaleString("vi-VN"),
          requestIP: request.metadata?.ipAddress || "Unknown",
          companyName: "",
          supportEmail: "nhansu@kienthanhtin.com",
          supportPhone: "0919 534 349",
          companyAddress: "66 An Dương Vương, P. An Lạc, TP. HCM",
          ...request.customVariables,
        };

        // Lấy template từ database bằng code
        const template = await this.getTemplateByCode(
          "TEMPLATE_PASSWORD_RESET",
        );

        // Gửi email bằng template service
        const emailResult = await this.templateService.sendTemplateEmail({
          templateId: template.id,
          recipients: [request.user.email],
          variables,
          priority: "high",
        });

        if (!emailResult.success) {
          throw new Error(
            `Failed to send password reset email: ${emailResult.error}`,
          );
        }

        return {
          success: true,
          message: "Password reset email sent successfully",
          token: token.token,
          expiresAt: token.expires_at,
          messageId: emailResult.data?.messageId,
        };
      },
      "sendPasswordResetEmail",
      { userId: request.user.id, email: request.user.email },
    );
  }

  /**
   * 🔍 Gửi email quên mật khẩu với hướng dẫn khôi phục
   */
  async sendForgotPasswordEmail(
    request: AuthEmailRequest,
  ): Promise<ServiceResult<AuthEmailResult>> {
    return this.execute(
      async () => {
        // Tạo recovery token
        const tokenData = await this.createAuthToken(
          request.user.id,
          "forgot_password",
          request.expirationMinutes || 120, // 2 hours default
          request.metadata,
        );

        if (!tokenData.success) {
          throw new Error(
            `Failed to create recovery token: ${tokenData.error}`,
          );
        }

        const token = tokenData.data!;
        const recoveryLink = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/recover-password?token=${token.token}`;

        // Chuẩn bị variables cho template
        const variables = {
          userName: request.user.name || request.user.email.split("@")[0],
          userEmail: request.user.email,
          recoveryLink,
          expirationTime: "2 giờ",
          companyName: "",
          supportEmail: "nhansu@kienthanhtin.com",
          supportPhone: "0919 534 349",
          companyAddress: "66 An Dương Vương, P. An Lạc, TP. HCM",
          ...request.customVariables,
        };

        // Lấy template từ database bằng code
        const template = await this.getTemplateByCode(
          "TEMPLATE_FORGOT_PASSWORD",
        );

        // Gửi email bằng template service
        const emailResult = await this.templateService.sendTemplateEmail({
          templateId: template.id,
          recipients: [request.user.email],
          variables,
          priority: "high",
        });

        if (!emailResult.success) {
          throw new Error(
            `Failed to send forgot password email: ${emailResult.error}`,
          );
        }

        return {
          success: true,
          message: "Forgot password email sent successfully",
          token: token.token,
          expiresAt: token.expires_at,
          messageId: emailResult.data?.messageId,
        };
      },
      "sendForgotPasswordEmail",
      { userId: request.user.id, email: request.user.email },
    );
  }

  /**
   * 🔐 Gửi email xác thực hai yếu tố (2FA)
   */
  async sendTwoFactorAuthEmail(
    request: AuthEmailRequest & { authCode: string },
  ): Promise<ServiceResult<AuthEmailResult>> {
    return this.execute(
      async () => {
        // Tạo 2FA token (lưu mã xác thực)
        const tokenData = await this.createAuthToken(
          request.user.id,
          "2fa",
          request.expirationMinutes || 10, // 10 minutes default
          {
            ...request.metadata,
            authCode: request.authCode,
          },
        );

        if (!tokenData.success) {
          throw new Error(`Failed to create 2FA token: ${tokenData.error}`);
        }

        const token = tokenData.data!;

        // Chuẩn bị variables cho template
        const variables = {
          userName: request.user.name || request.user.email.split("@")[0],
          userEmail: request.user.email,
          authCode: request.authCode,
          expirationMinutes: (request.expirationMinutes || 10).toString(),
          generationTime: new Date().toLocaleString("vi-VN"),
          deviceInfo: request.metadata?.deviceInfo || "Unknown Device",
          loginIP: request.metadata?.ipAddress || "Unknown",
          loginTime: new Date().toLocaleString("vi-VN"),
          location: request.metadata?.location || "Unknown",
          companyName: "",
          supportEmail: "nhansu@kienthanhtin.com",
          supportPhone: "0919 534 349",
          ...request.customVariables,
        };

        // Lấy template từ database bằng code
        const template = await this.getTemplateByCode(
          "TEMPLATE_TWO_FACTOR_AUTH",
        );

        // Gửi email bằng template service
        const emailResult = await this.templateService.sendTemplateEmail({
          templateId: template.id,
          recipients: [request.user.email],
          variables,
          priority: "high",
        });

        if (!emailResult.success) {
          throw new Error(`Failed to send 2FA email: ${emailResult.error}`);
        }

        return {
          success: true,
          message: "2FA authentication email sent successfully",
          token: token.token,
          expiresAt: token.expires_at,
          messageId: emailResult.data?.messageId,
        };
      },
      "sendTwoFactorAuthEmail",
      { userId: request.user.id, email: request.user.email },
    );
  }

  /**
   * Send password reset email using active config (Backward compatibility)
   *
   * ✅ CHECK is_active status before sending reset password email
   */
  static async sendPasswordResetEmail(email: string): Promise<boolean> {
    try {
      // ✅ Get user profile WITH is_active check
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, email, is_active")
        .eq("email", email)
        .maybeSingle();

      // If profile doesn't exist at all, show a more helpful error
      if (profileError) {
        console.error("Error fetching profile:", profileError);
        toast.error("Có lỗi khi kiểm tra tài khoản");
        return false;
      }

      if (!profile) {
        // Email not found in profiles - might not be registered yet
        console.warn(`Email not found in profiles: ${email}`);
        // Don't reveal if email exists or not (security best practice)
        // Still return success message to prevent email enumeration
        toast.info(
          "Nếu email tồn tại trong hệ thống, link đặt lại mật khẩu sẽ được gửi đến email của bạn",
        );
        return false;
      }

      // ✅ CHECK: User must be active to receive password reset email
      if (!profile.is_active) {
        console.warn(
          `Cannot send password reset email to inactive user: ${email}`,
        );
        toast.error(
          "❌ Tài khoản của bạn đã bị vô hiệu hóa. Không thể gửi email đặt lại mật khẩu. Vui lòng liên hệ quản trị viên.",
        );
        return false;
      }

      const fullName = profile.full_name || email.split("@")[0];
      const resetToken = this.generateSecureToken();

      console.log(
        `Sending password reset email to: ${email}, fullName: ${fullName}`,
      );

      const result = await UnifiedEmailService.sendPasswordResetEmail(
        email,
        fullName,
        resetToken,
      );

      if (result.success) {
        console.log(`✅ Password reset email sent successfully to: ${email}`);
        toast.success(
          `Email đặt lại mật khẩu đã được gửi qua ${result.method}!`,
        );
        return true;
      } else {
        console.error("Error sending password reset email:", result.message);
        toast.error(`Lỗi gửi email: ${result.message}`);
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
        tempPassword,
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
        activeConfig: null,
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
          "SEND_EMAIL", // Add unified email operation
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

  // ==========================================
  // 🎨 TEMPLATE HELPER METHODS
  // ==========================================

  /**
   * Lấy template từ database bằng code (helper method)
   */
  private async getTemplateByCode(templateCode: string) {
    const templateResult =
      await this.templateService.getTemplateByCode(templateCode);

    if (!templateResult.success || !templateResult.data) {
      throw new Error(
        `Template ${templateCode} not found in email_templates database table. Make sure authentication templates have been migrated to database.`,
      );
    }

    return templateResult.data;
  }

  /**
   * Validate tất cả authentication templates đã tồn tại trong database
   */
  async validateAllAuthTemplates(): Promise<
    ServiceResult<{
      valid: boolean;
      missingTemplates: string[];
      availableTemplates: string[];
    }>
  > {
    return this.execute(async () => {
      const requiredTemplates = [
        "TEMPLATE_ACCOUNT_ACTIVATION",
        "TEMPLATE_PASSWORD_RESET",
        "TEMPLATE_FORGOT_PASSWORD",
        "TEMPLATE_TWO_FACTOR_AUTH",
      ];

      const missingTemplates: string[] = [];
      const availableTemplates: string[] = [];

      for (const templateCode of requiredTemplates) {
        try {
          const templateResult =
            await this.templateService.getTemplateByCode(templateCode);
          if (templateResult.success && templateResult.data) {
            availableTemplates.push(templateCode);
          } else {
            missingTemplates.push(templateCode);
          }
        } catch (error) {
          missingTemplates.push(templateCode);
        }
      }

      return {
        valid: missingTemplates.length === 0,
        missingTemplates,
        availableTemplates,
      };
    }, "validateAllAuthTemplates");
  }

  // ==========================================
  // 🛠️ TOKEN MANAGEMENT METHODS
  // ==========================================

  /**
   * Xác minh token authentication
   */
  async verifyAuthToken(
    token: string,
    tokenType?: string,
  ): Promise<ServiceResult<AuthToken | null>> {
    return this.execute(
      async () => {
        const tokenHash = await this.hashToken(token);

        let query = supabase
          .from("user_auth_tokens")
          .select("*")
          .eq("token_hash", tokenHash)
          .is("used_at", null)
          .gt("expires_at", new Date().toISOString());

        if (tokenType) {
          query = query.eq("token_type", tokenType);
        }

        const { data, error } = await query.single();

        if (error) {
          if (error.code === "PGRST116") {
            return null; // Token not found or expired
          }
          throw error;
        }

        return data;
      },
      "verifyAuthToken",
      { tokenType },
    );
  }

  /**
   * Đánh dấu token đã được sử dụng
   */
  async markTokenAsUsed(token: string): Promise<ServiceResult<void>> {
    return this.execute(async () => {
      const tokenHash = await this.hashToken(token);

      const { error } = await supabase
        .from("user_auth_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("token_hash", tokenHash);

      if (error) throw error;
    }, "markTokenAsUsed");
  }

  /**
   * Xóa tất cả token hết hạn
   */
  async cleanupExpiredTokens(): Promise<ServiceResult<number>> {
    return this.execute(async () => {
      const { data, error } = await supabase
        .from("user_auth_tokens")
        .delete()
        .lt("expires_at", new Date().toISOString());

      if (error) throw error;

      return Array.isArray(data) ? data.length : 0;
    }, "cleanupExpiredTokens");
  }

  /**
   * Hủy tất cả token của user cho loại cụ thể
   */
  async revokeUserTokens(
    userId: string,
    tokenType?: string,
  ): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("user_auth_tokens")
          .update({ used_at: new Date().toISOString() })
          .eq("user_id", userId)
          .is("used_at", null);

        if (tokenType) {
          query = query.eq("token_type", tokenType);
        }

        const { data, error } = await query;

        if (error) throw error;

        return Array.isArray(data) ? data.length : 0;
      },
      "revokeUserTokens",
      { userId, tokenType },
    );
  }

  /**
   * Tạo authentication token
   */
  private async createAuthToken(
    userId: string,
    tokenType: AuthToken["token_type"],
    expirationMinutes: number,
    metadata?: Record<string, any>,
  ): Promise<ServiceResult<{ token: string; expires_at: string }>> {
    return this.execute(
      async () => {
        // Hủy tất cả token cũ cùng loại
        await this.revokeUserTokens(userId, tokenType);

        // Tạo token mới
        const token = this.generateSecureToken();
        const tokenHash = await this.hashToken(token);
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);

        const { error } = await supabase.from("user_auth_tokens").insert({
          user_id: userId,
          token_type: tokenType,
          token_hash: tokenHash,
          expires_at: expiresAt.toISOString(),
          metadata: metadata || {},
        });

        if (error) throw error;

        return {
          token,
          expires_at: expiresAt.toISOString(),
        };
      },
      "createAuthToken",
      { userId, tokenType, expirationMinutes },
    );
  }

  /**
   * Generate secure random token
   */
  private generateSecureToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  }

  /**
   * Hash token để bảo mật
   */
  private async hashToken(token: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(token);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  /**
   * Generate random 6-digit code for 2FA using cryptographically secure random
   */
  static generateTwoFactorCode(): string {
    const array = new Uint8Array(4);
    crypto.getRandomValues(array);
    const randomNum = Array.from(array).reduce((acc, byte) => acc + byte, 0);
    return (100000 + (randomNum % 900000)).toString();
  }

  /**
   * Get user authentication statistics
   */
  async getUserAuthStats(userId: string): Promise<
    ServiceResult<{
      totalTokens: number;
      activeTokens: number;
      lastActivity: string | null;
      tokensByType: Record<string, number>;
    }>
  > {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("user_auth_tokens")
          .select("token_type, created_at, used_at, expires_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (error) throw error;

        const tokens = data || [];
        const now = new Date();

        const stats = {
          totalTokens: tokens.length,
          activeTokens: tokens.filter(
            (t) => !t.used_at && new Date(t.expires_at) > now,
          ).length,
          lastActivity: tokens.length > 0 ? tokens[0].created_at : null,
          tokensByType: tokens.reduce(
            (acc, token) => {
              acc[token.token_type] = (acc[token.token_type] || 0) + 1;
              return acc;
            },
            {} as Record<string, number>,
          ),
        };

        return stats;
      },
      "getUserAuthStats",
      { userId },
    );
  }

  // ==========================================
  // 🔧 UTILITY METHODS
  // ==========================================

  /**
   * Validate email template exists
   */
  async validateTemplate(
    templateCode: string,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const templateResult =
          await this.templateService.getTemplateByCode(templateCode);
        return !!(templateResult.success && templateResult.data);
      },
      "validateTemplate",
      { templateCode },
    );
  }

  /**
   * Get authentication email history for user
   */
  async getUserEmailHistory(
    userId: string,
    limit: number = 10,
  ): Promise<ServiceResult<any[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("email_logs")
          .select(
            `
            id,
            recipient_email,
            subject,
            template_code,
            status,
            sent_at,
            email_method
          `,
          )
          .eq("application_id", userId) // Assuming user auth emails use user_id as application_id
          .in("template_code", [
            "TEMPLATE_ACCOUNT_ACTIVATION",
            "TEMPLATE_PASSWORD_RESET",
            "TEMPLATE_FORGOT_PASSWORD",
            "TEMPLATE_TWO_FACTOR_AUTH",
          ])
          .order("sent_at", { ascending: false })
          .limit(limit);

        if (error) throw error;
        return data || [];
      },
      "getUserEmailHistory",
      { userId, limit },
    );
  }
}

// Export singleton instance
export const authEmailService = new AuthEmailService();
