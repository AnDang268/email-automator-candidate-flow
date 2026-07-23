import { logger } from "./logger";

export enum ErrorType {
  VALIDATION = "VALIDATION",
  NETWORK = "NETWORK",
  AUTHENTICATION = "AUTHENTICATION",
  AUTHORIZATION = "AUTHORIZATION",
  NOT_FOUND = "NOT_FOUND",
  INTERNAL = "INTERNAL",
  EXTERNAL_API = "EXTERNAL_API",
  BUSINESS_LOGIC = "BUSINESS_LOGIC",
}

export interface AppError {
  type: ErrorType;
  message: string;
  code?: string;
  context?: string;
  metadata?: Record<string, unknown>;
  originalError?: Error;
}

export class ErrorHandler {
  static createError(
    type: ErrorType,
    message: string,
    options?: {
      code?: string;
      context?: string;
      metadata?: Record<string, unknown>;
      originalError?: Error;
    },
  ): AppError {
    return {
      type,
      message,
      code: options?.code,
      context: options?.context,
      metadata: options?.metadata,
      originalError: options?.originalError,
    };
  }

  static handleError(error: AppError | Error, context?: string): AppError {
    let appError: AppError;

    if ("type" in error) {
      appError = error;
    } else {
      // Smart error type detection based on error message and properties
      let errorType = ErrorType.INTERNAL;

      if (this.isNetworkError(error)) {
        errorType = ErrorType.NETWORK;
      } else if (
        error.message.includes("401") ||
        error.message.includes("unauthorized")
      ) {
        errorType = ErrorType.AUTHENTICATION;
      } else if (
        error.message.includes("403") ||
        error.message.includes("forbidden")
      ) {
        errorType = ErrorType.AUTHORIZATION;
      } else if (
        error.message.includes("404") ||
        error.message.includes("not found")
      ) {
        errorType = ErrorType.NOT_FOUND;
      } else if (
        error.message.includes("validation") ||
        error.message.includes("invalid")
      ) {
        errorType = ErrorType.VALIDATION;
      } else if (context?.includes("API") || context?.includes("external")) {
        errorType = ErrorType.EXTERNAL_API;
      }

      console.log(`🔍 ErrorHandler: Classified error as ${errorType}:`, {
        message: error.message,
        context,
        name: error.name,
      });

      appError = this.createError(
        errorType,
        error.message || "Unknown error occurred",
        {
          context,
          originalError: error,
        },
      );
    }

    // Log error appropriately
    logger.error(appError.message, appError.context || context, {
      type: appError.type,
      code: appError.code,
      metadata: appError.metadata,
      stack: appError.originalError?.stack,
    });

    return appError;
  }

  static handleAsyncError<T>(
    promise: Promise<T>,
    context?: string,
  ): Promise<{ data?: T; error?: AppError }> {
    return promise
      .then((data) => ({ data }))
      .catch((error) => ({ error: this.handleError(error, context) }));
  }

  static isNetworkError(error: Error): boolean {
    return (
      error.name === "NetworkError" ||
      error.message.includes("fetch") ||
      error.message.includes("network") ||
      error.message.includes("timeout")
    );
  }

  static getUserFriendlyMessage(error: AppError): string {
    // In development, show more detailed messages
    if (process.env.NODE_ENV === "development") {
      return `[${error.type}] ${error.message}`;
    }

    switch (error.type) {
      case ErrorType.VALIDATION:
        return error.message;
      case ErrorType.BUSINESS_LOGIC:
        return error.message; // Business logic errors should have user-friendly messages
      case ErrorType.NETWORK:
        return "Lỗi kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.";
      case ErrorType.AUTHENTICATION:
        return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
      case ErrorType.AUTHORIZATION:
        return "Bạn không có quyền thực hiện thao tác này.";
      case ErrorType.NOT_FOUND:
        return "Không tìm thấy dữ liệu yêu cầu.";
      case ErrorType.EXTERNAL_API:
        return `Lỗi từ dịch vụ bên ngoài: ${error.message}`;
      default:
        return `Lỗi hệ thống: ${error.message}. Vui lòng thử lại sau.`;
    }
  }
}

// React Error Boundary Helper
export interface ErrorBoundaryState {
  hasError: boolean;
  error?: AppError;
}

export class ErrorBoundaryHelper {
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const appError = ErrorHandler.handleError(error, "ErrorBoundary");
    return {
      hasError: true,
      error: appError,
    };
  }

  static componentDidCatch(
    error: Error,
    errorInfo: { componentStack: string },
  ): void {
    ErrorHandler.handleError(error, "ErrorBoundary");
    logger.error("React Error Boundary caught error", "ErrorBoundary", {
      componentStack: errorInfo.componentStack,
    });
  }
}

// Service Result Pattern
export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: AppError;
}

export class ServiceResultHandler {
  static success<T>(data: T): ServiceResult<T> {
    return { success: true, data };
  }

  static failure<T>(error: AppError): ServiceResult<T> {
    return { success: false, error };
  }

  static async fromPromise<T>(
    promise: Promise<T>,
    context?: string,
  ): Promise<ServiceResult<T>> {
    try {
      const data = await promise;
      return this.success(data);
    } catch (error) {
      const appError = ErrorHandler.handleError(error as Error, context);
      return this.failure(appError);
    }
  }
}
