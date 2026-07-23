/**
 * 🚨 Import Error Recovery Service
 *
 * Comprehensive error handling and recovery mechanisms for all import operations
 * Handles authentication, network, validation, and processing errors with smart recovery
 */

import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface ImportError {
  type: "auth" | "network" | "validation" | "processing" | "database" | "ai";
  code?: string;
  message: string;
  context?: string;
  recoverable: boolean;
  userMessage: string;
  technicalDetails?: any;
}

export interface RecoveryResult {
  recovered: boolean;
  shouldRetry: boolean;
  delayMs?: number;
  fallbackAction?: string;
  userAction?: string;
}

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  exponentialBackoff: boolean;
  retryableErrors: string[];
}

/**
 * Import Error Recovery Service
 */
export class ImportErrorRecoveryService {
  private static readonly DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxRetries: 3,
    baseDelayMs: 1000,
    maxDelayMs: 10000,
    exponentialBackoff: true,
    retryableErrors: [
      "network",
      "timeout",
      "rate_limit",
      "temporary_unavailable",
      "connection_error",
      "429", // Rate limit
      "502", // Bad Gateway
      "503", // Service Unavailable
      "504", // Gateway Timeout
    ],
  };

  /**
   * Analyze error and determine recovery strategy
   */
  static analyzeError(error: unknown, context: string = ""): ImportError {
    const errorObj = error as any;
    const message = errorObj?.message || String(error);
    const code = errorObj?.code || errorObj?.status;

    // 1. Authentication Errors
    if (this.isAuthError(errorObj, message)) {
      return {
        type: "auth",
        code: code || "401",
        message,
        context,
        recoverable: true,
        userMessage:
          "Phiên đăng nhập đã hết hạn. Đang tự động đăng nhập lại...",
        technicalDetails: errorObj,
      };
    }

    // 2. Network Errors
    if (this.isNetworkError(errorObj, message)) {
      return {
        type: "network",
        code: code || "NETWORK_ERROR",
        message,
        context,
        recoverable: true,
        userMessage: "Lỗi kết nối mạng. Đang thử lại...",
        technicalDetails: errorObj,
      };
    }

    // 3. Validation Errors
    if (this.isValidationError(errorObj, message)) {
      return {
        type: "validation",
        code: code || "VALIDATION_ERROR",
        message,
        context,
        recoverable: false,
        userMessage: "Dữ liệu không hợp lệ. Vui lòng kiểm tra file và thử lại.",
        technicalDetails: errorObj,
      };
    }

    // 4. Database Errors
    if (this.isDatabaseError(errorObj, message)) {
      return {
        type: "database",
        code: code || "DB_ERROR",
        message,
        context,
        recoverable: true,
        userMessage: "Lỗi cơ sở dữ liệu. Đang thử khôi phục...",
        technicalDetails: errorObj,
      };
    }

    // 5. AI Processing Errors
    if (this.isAIError(errorObj, message)) {
      return {
        type: "ai",
        code: code || "AI_ERROR",
        message,
        context,
        recoverable: true,
        userMessage: "Lỗi xử lý AI. Đang chuyển sang phương thức dự phòng...",
        technicalDetails: errorObj,
      };
    }

    // 6. Generic Processing Errors
    return {
      type: "processing",
      code: code || "UNKNOWN",
      message,
      context,
      recoverable: false,
      userMessage:
        "Đã xảy ra lỗi không xác định. Vui lòng thử lại hoặc liên hệ hỗ trợ.",
      technicalDetails: errorObj,
    };
  }

  /**
   * Attempt error recovery
   */
  static async attemptRecovery(
    importError: ImportError,
  ): Promise<RecoveryResult> {
    console.log(
      `🔄 Attempting recovery for ${importError.type} error:`,
      importError.message,
    );

    switch (importError.type) {
      case "auth":
        return await this.recoverAuthError(importError);

      case "network":
        return await this.recoverNetworkError(importError);

      case "database":
        return await this.recoverDatabaseError(importError);

      case "ai":
        return await this.recoverAIError(importError);

      case "validation":
        return this.recoverValidationError(importError);

      case "processing":
      default:
        return this.recoverProcessingError(importError);
    }
  }

  /**
   * Execute operation with retry logic and error recovery
   */
  static async executeWithRecovery<T>(
    operation: () => Promise<T>,
    context: string,
    retryConfig: Partial<RetryConfig> = {},
  ): Promise<T> {
    const config = { ...this.DEFAULT_RETRY_CONFIG, ...retryConfig };
    let lastError: ImportError | null = null;

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      try {
        console.log(
          `🔄 Attempt ${attempt + 1}/${config.maxRetries + 1} for ${context}`,
        );
        return await operation();
      } catch (error) {
        const importError = this.analyzeError(error, context);
        lastError = importError;

        console.error(`❌ Attempt ${attempt + 1} failed:`, importError);

        // Show user message on first attempt
        if (attempt === 0 && importError.userMessage) {
          toast({
            title: "Đang xử lý lỗi",
            description: importError.userMessage,
            variant: "default",
          });
        }

        // Don't retry if error is not recoverable
        if (!importError.recoverable) {
          console.log(`🚫 Error not recoverable, stopping retries`);
          break;
        }

        // Don't retry on last attempt
        if (attempt === config.maxRetries) {
          console.log(`🚫 Max retries reached`);
          break;
        }

        // Attempt recovery
        const recovery = await this.attemptRecovery(importError);

        if (!recovery.shouldRetry) {
          console.log(`🚫 Recovery advised not to retry`);
          break;
        }

        // Calculate delay
        const delay = recovery.delayMs || this.calculateDelay(attempt, config);
        console.log(`⏳ Waiting ${delay}ms before retry...`);
        await this.sleep(delay);
      }
    }

    // All retries failed
    if (lastError) {
      toast({
        title: "Import thất bại",
        description: lastError.userMessage,
        variant: "destructive",
      });
      throw new Error(lastError.message);
    }

    throw new Error(`Operation failed after ${config.maxRetries + 1} attempts`);
  }

  // =================== PRIVATE METHODS ===================

  private static isAuthError(errorObj: any, message: string): boolean {
    return (
      errorObj?.code === "401" ||
      errorObj?.code === "PGRST301" ||
      message.includes("JWT") ||
      message.includes("Invalid Refresh Token") ||
      message.includes("authorization") ||
      message.includes("authentication")
    );
  }

  private static isNetworkError(errorObj: any, message: string): boolean {
    return (
      errorObj?.code === "NETWORK_ERROR" ||
      errorObj?.code === "FETCH_ERROR" ||
      message.includes("fetch failed") ||
      message.includes("network") ||
      message.includes("connection") ||
      ["429", "502", "503", "504"].includes(String(errorObj?.status))
    );
  }

  private static isValidationError(errorObj: any, message: string): boolean {
    return (
      errorObj?.code === "VALIDATION_ERROR" ||
      message.includes("validation") ||
      message.includes("invalid format") ||
      message.includes("required field") ||
      message.includes("constraint violation")
    );
  }

  private static isDatabaseError(errorObj: any, message: string): boolean {
    return (
      errorObj?.code?.startsWith("PG") ||
      errorObj?.code === "23505" || // Unique violation
      errorObj?.code === "23503" || // Foreign key violation
      message.includes("duplicate key") ||
      message.includes("violates") ||
      message.includes("relation") ||
      message.includes("column")
    );
  }

  private static isAIError(errorObj: any, message: string): boolean {
    return (
      errorObj?.status === 404 ||
      errorObj?.status === 429 ||
      message.includes("generativelanguage.googleapis.com") ||
      message.includes("openai.com") ||
      message.includes("anthropic.com") ||
      message.includes("quota") ||
      message.includes("rate limit") ||
      message.includes("model not found")
    );
  }

  private static async recoverAuthError(
    error: ImportError,
  ): Promise<RecoveryResult> {
    try {
      // Clear invalid session
      await supabase.auth.signOut();

      // Wait a moment
      await this.sleep(1000);

      // Try to get fresh session
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session) {
        return {
          recovered: false,
          shouldRetry: false,
          userAction: "Vui lòng đăng nhập lại",
        };
      }

      return {
        recovered: true,
        shouldRetry: true,
        delayMs: 500,
      };
    } catch (recoveryError) {
      return {
        recovered: false,
        shouldRetry: false,
        userAction: "Vui lòng tải lại trang và đăng nhập lại",
      };
    }
  }

  private static async recoverNetworkError(
    error: ImportError,
  ): Promise<RecoveryResult> {
    // Check if network is available
    if (!navigator.onLine) {
      return {
        recovered: false,
        shouldRetry: false,
        userAction: "Vui lòng kiểm tra kết nối mạng",
      };
    }

    // Network appears available, can retry
    return {
      recovered: true,
      shouldRetry: true,
      delayMs: 2000, // Wait 2 seconds for network to stabilize
    };
  }

  private static async recoverDatabaseError(
    error: ImportError,
  ): Promise<RecoveryResult> {
    // Check if it's a duplicate key error
    if (error.message.includes("duplicate key")) {
      return {
        recovered: true,
        shouldRetry: false,
        fallbackAction: "skip_duplicate",
      };
    }

    // Generic database error - can retry
    return {
      recovered: true,
      shouldRetry: true,
      delayMs: 1500,
    };
  }

  private static async recoverAIError(
    error: ImportError,
  ): Promise<RecoveryResult> {
    // Rate limit error
    if (error.code === "429") {
      return {
        recovered: true,
        shouldRetry: true,
        delayMs: 5000, // Wait 5 seconds for rate limit
      };
    }

    // Model not found - fallback to regex extraction
    if (error.code === "404") {
      return {
        recovered: true,
        shouldRetry: false,
        fallbackAction: "use_regex_extraction",
      };
    }

    // Generic AI error
    return {
      recovered: true,
      shouldRetry: true,
      delayMs: 3000,
    };
  }

  private static recoverValidationError(error: ImportError): RecoveryResult {
    // Validation errors are not recoverable by retry
    return {
      recovered: false,
      shouldRetry: false,
      userAction: "Vui lòng kiểm tra và sửa dữ liệu đầu vào",
    };
  }

  private static recoverProcessingError(error: ImportError): RecoveryResult {
    // Generic processing errors might be recoverable
    return {
      recovered: false,
      shouldRetry: true,
      delayMs: 1000,
    };
  }

  private static calculateDelay(attempt: number, config: RetryConfig): number {
    if (!config.exponentialBackoff) {
      return config.baseDelayMs;
    }

    const delay = config.baseDelayMs * Math.pow(2, attempt);
    return Math.min(delay, config.maxDelayMs);
  }

  private static sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Log error for debugging and analytics
   */
  static logError(error: ImportError, context: string): void {
    const logData = {
      timestamp: new Date().toISOString(),
      type: error.type,
      code: error.code,
      message: error.message,
      context,
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    console.error("🚨 Import Error Log:", logData);

    // Could send to analytics service here
    // analytics.track('import_error', logData);
  }
}
