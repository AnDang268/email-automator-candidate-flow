/**
 * 🏗️ BASE SERVICE - ABSTRACT SERVICE CLASS
 * 
 * Common functionality and patterns for all services
 */

import { logger } from '@/utils/logger';
import { ErrorHandler, ErrorType, ServiceResult, ServiceResultHandler } from '@/utils/errorHandler';
import type { ServiceResult as IServiceResult } from './interfaces';

export abstract class BaseService {
  protected serviceName: string;

  constructor(serviceName: string) {
    this.serviceName = serviceName;
    logger.debug(`${serviceName} service initialized`, serviceName);
  }

  /**
   * Execute operation with standardized error handling and logging
   */
  protected async execute<T>(
    operation: () => Promise<T>,
    operationName: string,
    context?: Record<string, unknown>
  ): Promise<IServiceResult<T>> {
    const startTime = Date.now();
    
    try {
      logger.debug(
        `${operationName} started`,
        this.serviceName,
        { context, startTime }
      );

      const result = await operation();
      const duration = Date.now() - startTime;
      
      logger.debug(
        `${operationName} completed successfully`,
        this.serviceName,
        { duration, context }
      );

      return {
        success: true,
        data: result,
        metadata: { duration, timestamp: new Date().toISOString() }
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      
      logger.error(
        `${operationName} failed`,
        this.serviceName,
        { 
          error: error instanceof Error ? error.message : String(error),
          context,
          duration,
          stack: error instanceof Error ? error.stack : undefined
        }
      );

      const appError = ErrorHandler.handleError(error as Error, `${this.serviceName}.${operationName}`);
      
      return {
        success: false,
        error: this.getUserFriendlyError(appError),
        metadata: { duration, timestamp: new Date().toISOString(), operationName }
      };
    }
  }

  /**
   * Validate required parameters
   */
  protected validateRequired(params: Record<string, unknown>, requiredFields: string[]): void {
    const missing = requiredFields.filter(field => 
      params[field] === undefined || 
      params[field] === null || 
      params[field] === ''
    );

    if (missing.length > 0) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        `Missing required fields: ${missing.join(', ')}`,
        { context: this.serviceName, missingFields: missing }
      );
    }
  }

  /**
   * Validate data against schema (basic implementation)
   */
  protected validateSchema<T>(data: unknown, validator: (data: unknown) => data is T): T {
    if (!validator(data)) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        'Data validation failed',
        { context: this.serviceName, data }
      );
    }
    return data;
  }

  /**
   * Handle pagination parameters
   */
  protected normalizePagination(params?: { page?: number; limit?: number }) {
    return {
      page: Math.max(1, params?.page || 1),
      limit: Math.min(100, Math.max(1, params?.limit || 10)),
      offset: ((params?.page || 1) - 1) * (params?.limit || 10)
    };
  }

  /**
   * Handle sorting parameters
   */
  protected normalizeSorting(params?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }) {
    return {
      sortBy: params?.sortBy || 'created_at',
      sortOrder: (params?.sortOrder === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc'
    };
  }

  /**
   * Sanitize input data (remove undefined values, trim strings)
   */
  protected sanitizeInput<T extends Record<string, unknown>>(data: T): T {
    const sanitized = { ...data };
    
    Object.keys(sanitized).forEach(key => {
      const value = sanitized[key];
      
      if (value === undefined) {
        delete sanitized[key];
      } else if (typeof value === 'string') {
        sanitized[key] = value.trim() as T[Extract<keyof T, string>];
      }
    });

    return sanitized;
  }

  /**
   * Convert internal error to user-friendly message
   */
  private getUserFriendlyError(error: { type: ErrorType; message: string }): string {
    switch (error.type) {
      case ErrorType.VALIDATION:
        return error.message; // Validation messages are already user-friendly
      case ErrorType.NETWORK:
        return 'Lỗi kết nối mạng. Vui lòng thử lại.';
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

  /**
   * Log service metrics for monitoring
   */
  protected logMetrics(operation: string, metrics: Record<string, unknown>): void {
    logger.info(
      `Service metrics: ${operation}`,
      `${this.serviceName}.Metrics`,
      metrics
    );
  }

  /**
   * Check if environment is development
   */
  protected get isDevelopment(): boolean {
    return import.meta.env.MODE === 'development';
  }

  /**
   * Get service configuration from environment
   */
  protected getConfig(key: string, defaultValue?: string): string | undefined {
    return import.meta.env[key] || defaultValue;
  }
}