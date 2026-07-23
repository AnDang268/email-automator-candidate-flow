/**
 * 🚨 AI Error Handler Service
 *
 * Gracefully handles AI API errors and provides user-friendly guidance
 */

export interface AIErrorInfo {
  type:
    | "missing_key"
    | "invalid_key"
    | "rate_limit"
    | "network_error"
    | "model_not_found";
  provider: "gemini" | "openai" | "claude";
  message: string;
  userMessage: string;
  resolution: string[];
  severity: "critical" | "warning" | "info";
}

export class AIErrorHandler {
  /**
   * Analyze and categorize AI-related errors
   */
  static analyzeError(error: any, provider: string = "unknown"): AIErrorInfo {
    const errorStr = error?.message || error?.toString() || "";
    const status = error?.status || error?.response?.status;

    // Google AI specific errors
    if (
      errorStr.includes("generativelanguage.googleapis.com") ||
      provider === "gemini"
    ) {
      // 404 - Model not found or invalid endpoint
      if (status === 404 || errorStr.includes("404")) {
        return {
          type: "model_not_found",
          provider: "gemini",
          message: "Gemini model or endpoint not found",
          userMessage:
            "🤖 Mô hình AI Gemini không tồn tại hoặc API endpoint sai",
          resolution: [
            "Kiểm tra tên model trong System Admin → AI/ML tab",
            "Đảm bảo sử dụng model name hợp lệ (gemini-1.5-flash-latest)",
            "Kiểm tra API endpoint configuration",
            "Liên hệ admin để cập nhật cấu hình AI",
          ],
          severity: "critical",
        };
      }

      // 429 - Rate limit exceeded
      if (
        status === 429 ||
        errorStr.includes("429") ||
        errorStr.includes("Too Many Requests")
      ) {
        return {
          type: "rate_limit",
          provider: "gemini",
          message: "Google AI API rate limit exceeded",
          userMessage: "⏰ Đã vượt quá giới hạn API calls cho Gemini",
          resolution: [
            "Chờ vài phút trước khi thử lại",
            "Nâng cấp Google AI quota nếu cần",
            "Sử dụng AI provider khác tạm thời",
            "Kiểm tra System Admin để switch provider",
          ],
          severity: "warning",
        };
      }

      // 401/403 - Invalid API key
      if (
        status === 401 ||
        status === 403 ||
        errorStr.includes("API key") ||
        errorStr.includes("unauthorized")
      ) {
        return {
          type: "invalid_key",
          provider: "gemini",
          message: "Invalid or missing Google AI API key",
          userMessage:
            "🔑 API key Google AI không hợp lệ hoặc chưa được cấu hình",
          resolution: [
            "Vào System Admin → AI/ML tab để cấu hình API key",
            "Lấy API key tại: https://makersuite.google.com/app/apikey",
            "Đảm bảo API key có quyền truy cập Gemini models",
            "Kiểm tra API key không bị expire",
          ],
          severity: "critical",
        };
      }
    }

    // Network/CORS errors
    if (
      errorStr.includes("CORS") ||
      errorStr.includes("network") ||
      errorStr.includes("fetch")
    ) {
      return {
        type: "network_error",
        provider: provider as any,
        message: "Network or CORS error",
        userMessage: "🌐 Lỗi kết nối mạng hoặc CORS",
        resolution: [
          "Kiểm tra kết nối internet",
          "Thử refresh trang",
          "Kiểm tra firewall/proxy settings",
          "Sử dụng AI provider khác nếu có",
        ],
        severity: "warning",
      };
    }

    // Missing API key (placeholder values)
    if (errorStr.includes("example-key") || errorStr.includes("replace-this")) {
      return {
        type: "missing_key",
        provider: provider as any,
        message: "API key not configured (using placeholder)",
        userMessage: "⚙️ AI API key chưa được cấu hình (đang dùng placeholder)",
        resolution: [
          "Vào System Admin → AI/ML tab",
          "Nhập API key thực từ provider tương ứng",
          "Gemini: https://makersuite.google.com/app/apikey",
          "OpenAI: https://platform.openai.com/api-keys",
          "Claude: https://console.anthropic.com/",
        ],
        severity: "critical",
      };
    }

    // Generic error
    return {
      type: "network_error",
      provider: provider as any,
      message: errorStr || "Unknown AI error",
      userMessage: "❌ Lỗi AI không xác định",
      resolution: [
        "Thử lại sau vài phút",
        "Kiểm tra cấu hình AI trong System Admin",
        "Liên hệ support nếu lỗi tiếp tục",
      ],
      severity: "warning",
    };
  }

  /**
   * Format error for user display
   */
  static formatUserError(errorInfo: AIErrorInfo): {
    title: string;
    message: string;
    actions: string[];
    variant: "destructive" | "default";
  } {
    const severityMap = {
      critical: "destructive" as const,
      warning: "default" as const,
      info: "default" as const,
    };

    return {
      title: `AI Error (${errorInfo.provider.toUpperCase()})`,
      message: errorInfo.userMessage,
      actions: errorInfo.resolution,
      variant: severityMap[errorInfo.severity],
    };
  }

  /**
   * Check if AI is properly configured
   */
  static async checkAIConfiguration(): Promise<{
    isConfigured: boolean;
    missingProviders: string[];
    issues: AIErrorInfo[];
  }> {
    const issues: AIErrorInfo[] = [];
    const missingProviders: string[] = [];

    try {
      // Use NEW aiProvidersTableService instead of OLD aiConfigService
      const { aiProvidersTableService } = await import(
        "./aiProvidersTableService"
      );

      // Try to get providers list and active provider
      const providersResult = await aiProvidersTableService.getProviders();
      const activeProviderResult =
        await aiProvidersTableService.getActiveProvider();

      if (!providersResult.success) {
        throw new Error(
          providersResult.error || "Failed to fetch AI providers",
        );
      }

      const providers = providersResult.data || [];
      const activeProvider = activeProviderResult.success
        ? activeProviderResult.data
        : null;

      // Check if we have any enabled providers with API keys
      const enabledProviders = providers.filter(
        (p) => p.enabled && p.api_key && !p.api_key.includes("example"),
      );

      if (enabledProviders.length === 0) {
        // No enabled providers found
        missingProviders.push("gemini", "openai", "claude");
        issues.push(
          this.analyzeError({ message: "no-enabled-providers" }, "gemini"),
        );
      } else if (!activeProvider) {
        // Have providers but no active one
        missingProviders.push("active_provider");
        issues.push(
          this.analyzeError({ message: "no-active-provider" }, "gemini"),
        );
      }

      return {
        isConfigured: enabledProviders.length > 0 && !!activeProvider,
        missingProviders,
        issues,
      };
    } catch (error) {
      // Database not configured properly
      console.warn("AI configuration check failed:", error);
      missingProviders.push("database_config");
      issues.push(this.analyzeError(error, "gemini"));

      return {
        isConfigured: false,
        missingProviders,
        issues,
      };
    }
  }

  /**
   * Console warning for AI configuration issues
   */
  static logConfigurationWarning(): void {
    console.warn(`
🚨 AI CONFIGURATION WARNING
============================
AI API keys are not properly configured.
Current keys appear to be placeholder values.

✅ TO FIX:
1. Go to System Admin → AI/ML tab
2. Configure proper API keys from:
   • Gemini: https://makersuite.google.com/app/apikey
   • OpenAI: https://platform.openai.com/api-keys  
   • Claude: https://console.anthropic.com/

💡 The system will continue to work but AI features will be disabled.
    `);
  }
}

export const aiErrorHandler = new AIErrorHandler();
