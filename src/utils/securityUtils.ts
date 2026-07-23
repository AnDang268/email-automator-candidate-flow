// Security utilities that use app_config instead of hardcoded values
import { configService } from "../services/configService";

export class SecurityUtils {
  /**
   * Get password validation regex from config
   */
  static async getPasswordRegex(): Promise<string> {
    const regex = await configService.getConfig("security.password_regex");
    return regex || "^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d@$!%*#?&]{8,}$";
  }

  /**
   * Validate password against configured regex
   */
  static async validatePassword(password: string): Promise<boolean> {
    const regexPattern = await this.getPasswordRegex();
    const regex = new RegExp(regexPattern);
    return regex.test(password);
  }

  /**
   * Get session timeout from config
   */
  static async getSessionTimeout(): Promise<number> {
    const timeout = await configService.getConfig(
      "auth.session_timeout",
      "3600",
    );
    return parseInt(timeout);
  }

  /**
   * Get max login attempts from config
   */
  static async getMaxLoginAttempts(): Promise<number> {
    const attempts = await configService.getConfig(
      "auth.max_login_attempts",
      "5",
    );
    return parseInt(attempts);
  }

  /**
   * Get default sender email from config
   */
  static async getDefaultSenderEmail(): Promise<string> {
    return await configService.getConfig(
      "email.default_sender",
      "noreply@company.com",
    );
  }
}

// For backward compatibility, export individual functions
export const getPasswordRegex = () => SecurityUtils.getPasswordRegex();
export const validatePassword = (password: string) =>
  SecurityUtils.validatePassword(password);
export const getSessionTimeout = () => SecurityUtils.getSessionTimeout();
export const getMaxLoginAttempts = () => SecurityUtils.getMaxLoginAttempts();
export const getDefaultSenderEmail = () =>
  SecurityUtils.getDefaultSenderEmail();
