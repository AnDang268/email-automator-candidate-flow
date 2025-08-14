import { logger } from './logger';

export enum ErrorType {
  VALIDATION = 'VALIDATION',
  NETWORK = 'NETWORK', 
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  NOT_FOUND = 'NOT_FOUND',
  INTERNAL = 'INTERNAL',
  EXTERNAL_API = 'EXTERNAL_API',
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
    }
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

    if ('type' in error) {
      appError = error;
    } else {
      appError = this.createError(
        ErrorType.INTERNAL,
        error.message || 'Unknown error occurred',
        {
          context,
          originalError: error,
        }
      );
    }

    // Log error appropriately
    logger.error(
      appError.message,
      appError.context || context,
      {
        type: appError.type,
        code: appError.code,
        metadata: appError.metadata,
        stack: appError.originalError?.stack,
      }
    );

    return appError;
  }

  static handleAsyncError<T>(
    promise: Promise<T>,
    context?: string
  ): Promise<{ data?: T; error?: AppError }> {
    return promise
      .then((data) => ({ data }))
      .catch((error) => ({ error: this.handleError(error, context) }));
  }

  static isNetworkError(error: Error): boolean {
    return (
      error.name === 'NetworkError' ||
      error.message.includes('fetch') ||
      error.message.includes('network') ||
      error.message.includes('timeout')
    );
  }

  static getUserFriendlyMessage(error: AppError): string {
    switch (error.type) {
      case ErrorType.VALIDATION:
        return error.message;
      case ErrorType.NETWORK:
        return 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.';
      case ErrorType.AUTHENTICATION:
        return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
      case ErrorType.AUTHORIZATION:
        return 'Bạn không có quyền thực hiện thao tác này.';
      case ErrorType.NOT_FOUND:
        return 'Không tìm thấy dữ liệu yêu cầu.';
      case ErrorType.EXTERNAL_API:
        return 'Lỗi từ dịch vụ bên ngoài. Vui lòng thử lại sau.';
      default:
        return 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau.';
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
    const appError = ErrorHandler.handleError(error, 'ErrorBoundary');
    return {
      hasError: true,
      error: appError,
    };
  }

  static componentDidCatch(error: Error, errorInfo: { componentStack: string }): void {
    ErrorHandler.handleError(error, 'ErrorBoundary');
    logger.error('React Error Boundary caught error', 'ErrorBoundary', {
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
    context?: string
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