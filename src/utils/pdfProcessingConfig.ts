/**
 * Centralized PDF Processing Configuration
 * Provides consistent validation thresholds and settings across all PDF services
 */

export interface PDFProcessingThresholds {
  textExtraction: {
    minCharacters: number;
    minConfidence: number;
  };
  ocrProcessing: {
    minCharacters: number;
    minConfidence: number;
  };
  aiProcessing: {
    minCharacters: number;
    minConfidence: number;
  };
  general: {
    maxFileSize: number; // in bytes
    maxContentLength: number; // in characters
    timeoutMs: number;
  };
}

export interface PDFErrorMessages {
  [key: string]: string;
}

export class PDFProcessingConfig {
  // Simple cache for processing results (memory-based, session-scoped)
  private static processingCache = new Map<
    string,
    { result: unknown; timestamp: number }
  >();
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  // Adaptive thresholds based on processing method
  static readonly THRESHOLDS: PDFProcessingThresholds = {
    textExtraction: {
      minCharacters: 30,
      minConfidence: 0.05, // Lowered from 0.6 to handle Google Docs PDFs
    },
    ocrProcessing: {
      minCharacters: 3, // ⭐ ULTRA-RELAXED: Down from 5 - Vietnamese names can be very short
      minConfidence: 0.05, // ⭐ ULTRA-RELAXED: Down from 0.15 to 0.05 (5%) for image-based Vietnamese PDFs
    },
    aiProcessing: {
      minCharacters: 10,
      minConfidence: 0.2, // Lowered from 0.3
    },
    general: {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxContentLength: 500000, // 500KB of text
      timeoutMs: 60000, // 60 seconds
    },
  };

  // Standardized Vietnamese error messages
  static readonly ERROR_MESSAGES: PDFErrorMessages = {
    // File validation errors
    FILE_TOO_LARGE: "Tệp PDF quá lớn (tối đa 10MB). Vui lòng chọn tệp nhỏ hơn.",
    INVALID_FILE_TYPE: "Chỉ chấp nhận tệp PDF. Vui lòng chọn tệp .pdf.",
    FILE_CORRUPTED:
      "Tệp PDF bị lỗi hoặc không thể đọc được. Vui lòng thử tệp khác.",

    // Text extraction errors
    NO_TEXT_CONTENT: "PDF không chứa nội dung văn bản có thể đọc được.",
    INSUFFICIENT_TEXT: "Nội dung văn bản trong PDF quá ít để xử lý.",
    LOW_EXTRACTION_QUALITY:
      "Chất lượng trích xuất văn bản quá thấp. Hãy thử với PDF chất lượng tốt hơn.",

    // OCR specific errors
    OCR_PROCESSING_FAILED:
      "Không thể xử lý PDF bằng OCR. PDF có thể chứa hình ảnh phức tạp.",
    OCR_LOW_CONFIDENCE:
      "Chất lượng OCR thấp. PDF có thể bị mờ hoặc chữ không rõ. Vui lòng thử với PDF chất lượng tốt hơn hoặc chuyển đổi sang text-based PDF.",
    IMAGE_BASED_PDF_DETECTED:
      "Đã phát hiện PDF dạng hình ảnh. Đang xử lý bằng OCR...",

    // AI processing errors
    AI_PROCESSING_FAILED:
      "Xử lý AI thất bại. Vui lòng kiểm tra cấu hình AI hoặc thử chế độ thông thường.",
    AI_CONFIG_MISSING:
      "Chưa cấu hình AI. Vui lòng thiết lập API key hoặc tắt chế độ AI.",

    // Content validation errors
    PDF_METADATA_ONLY:
      "PDF này chỉ chứa thông tin kỹ thuật hoặc bị lỗi. Hãy thử PDF khác hoặc chuyển đổi sang định dạng text-based.",
    GARBLED_TEXT_DETECTED:
      "Phát hiện văn bản bị lỗi font. PDF có thể cần xử lý OCR hoặc chuyển đổi lại.",

    // Candidate extraction errors
    NO_CANDIDATE_INFO:
      "Không tìm thấy thông tin ứng viên (tên, email, SĐT) trong PDF.",
    INVALID_CANDIDATE_DATA:
      "Thông tin ứng viên trong PDF không hợp lệ hoặc thiếu sót.",

    // Database and system errors
    DATABASE_CONNECTION_FAILED: "Lỗi kết nối cơ sở dữ liệu. Vui lòng thử lại.",
    AUTH_SESSION_EXPIRED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    STORAGE_ACCESS_DENIED:
      "Không có quyền truy cập lưu trữ. Vui lòng liên hệ quản trị viên.",
    PROCESSING_TIMEOUT:
      "Quá thời gian xử lý PDF. Vui lòng thử với tệp nhỏ hơn.",

    // Success messages
    PROCESSING_SUCCESS: "Xử lý PDF thành công!",
    OCR_SUCCESS: "OCR thành công! Đã trích xuất văn bản từ hình ảnh.",
    AI_SUCCESS: "AI xử lý thành công! Đã trích xuất thông tin ứng viên.",
  };

  /**
   * Get validation threshold for specific processing method
   */
  static getThreshold(
    method: "textExtraction" | "ocrProcessing" | "aiProcessing",
  ): {
    minCharacters: number;
    minConfidence: number;
  } {
    return this.THRESHOLDS[method];
  }

  /**
   * Get error message by key
   */
  static getErrorMessage(key: string): string {
    return this.ERROR_MESSAGES[key] || `Lỗi không xác định: ${key}`;
  }

  /**
   * Validate file basic requirements
   */
  static validateFile(file: File): { isValid: boolean; error?: string } {
    // Check file type
    if (
      !file.type.includes("pdf") &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return {
        isValid: false,
        error: this.getErrorMessage("INVALID_FILE_TYPE"),
      };
    }

    // Check file size
    if (file.size > this.THRESHOLDS.general.maxFileSize) {
      return { isValid: false, error: this.getErrorMessage("FILE_TOO_LARGE") };
    }

    // Basic file integrity check
    if (file.size < 1000) {
      // Less than 1KB is suspicious
      return { isValid: false, error: this.getErrorMessage("FILE_CORRUPTED") };
    }

    return { isValid: true };
  }

  /**
   * Validate extracted text based on processing method
   */
  static validateExtractedText(
    text: string,
    confidence: number,
    method: "textExtraction" | "ocrProcessing" | "aiProcessing",
  ): { isValid: boolean; error?: string; warnings?: string[] } {
    const threshold = this.getThreshold(method);
    const warnings: string[] = [];

    // Check minimum text length
    if (!text || text.trim().length < threshold.minCharacters) {
      return {
        isValid: false,
        error:
          method === "ocrProcessing"
            ? this.getErrorMessage("OCR_LOW_CONFIDENCE")
            : this.getErrorMessage("INSUFFICIENT_TEXT"),
      };
    }

    // Enhanced confidence check with Vietnamese character detection
    const vietnameseCharCount = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
      ) || []
    ).length;
    const hasSignificantVietnamese = vietnameseCharCount > 3; // Lower threshold for short Vietnamese names
    const hasLongContent = text.length > 1000; // Reduced from 10000
    const hasBasicInfo =
      /[\w\.-]+@[\w\.-]+\.\w+|[\d\s\(\)\+\-]{10,}|[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+/.test(
        text,
      );

    if (confidence < threshold.minConfidence) {
      // Be more lenient for Vietnamese content or basic info detection
      if (
        method === "textExtraction" &&
        (hasSignificantVietnamese || hasLongContent)
      ) {
        warnings.push(
          "Confidence thấp nhưng phát hiện nội dung Vietnamese đáng kể - tiếp tục xử lý",
        );
      } else if (
        method === "ocrProcessing" &&
        (hasSignificantVietnamese || hasBasicInfo)
      ) {
        warnings.push(
          "OCR confidence thấp nhưng phát hiện thông tin cơ bản - tiếp tục xử lý",
        );
      } else if (method === "textExtraction") {
        // For text extraction, low confidence might indicate image-based PDF
        warnings.push(this.getErrorMessage("IMAGE_BASED_PDF_DETECTED"));
      } else {
        return {
          isValid: false,
          error:
            method === "ocrProcessing"
              ? this.getErrorMessage("OCR_LOW_CONFIDENCE")
              : this.getErrorMessage("LOW_EXTRACTION_QUALITY"),
        };
      }
    }

    // ⭐ CRITICAL FIX: Do NOT check metadata for OCR processing!
    // OCR text is already clean and may have weird patterns that look like "garbage"
    // but are actually valid OCR artifacts. Only check metadata for text extraction.
    if (method !== "ocrProcessing") {
      // Check for metadata contamination (only for text extraction, not OCR)
      if (this.isPDFMetadata(text)) {
        return {
          isValid: false,
          error: this.getErrorMessage("PDF_METADATA_ONLY"),
        };
      }
    }

    return { isValid: true, warnings };
  }

  /**
   * Detect if text is primarily PDF metadata
   */
  private static isPDFMetadata(text: string): boolean {
    if (!text || text.length < 20) return true;

    const lowerText = text.toLowerCase();

    // Common PDF metadata indicators
    const metadataIndicators = [
      "fontname",
      "fontfile",
      "ascent",
      "descent",
      "capheight",
      "flags",
      "endobj",
      "startxref",
      "xref",
      "trailer",
      "%%eof",
      "stream",
      "catalog",
      "pages",
      "procset",
      "font",
      "xobject",
      "colorspace",
    ];

    // Count metadata terms
    const metadataCount = metadataIndicators.filter((indicator) =>
      lowerText.includes(indicator),
    ).length;

    // Check for garbled text patterns
    const hasGarbagePattern =
      /\b[a-z]+[A-Z]+[a-z]*\b/.test(text) && /\b[a-zA-Z]{1,2}\b/.test(text);

    return metadataCount >= 3 || hasGarbagePattern;
  }

  /**
   * Get processing method recommendation based on initial analysis
   */
  static recommendProcessingMethod(
    fileSize: number,
    hasSelectableText: boolean,
  ): "textExtraction" | "ocrProcessing" | "aiProcessing" {
    // Large files with selectable text - use text extraction
    if (fileSize > 1024 * 1024 && hasSelectableText) {
      return "textExtraction";
    }

    // Small files or image-based - prefer OCR
    if (!hasSelectableText || fileSize < 500 * 1024) {
      return "ocrProcessing";
    }

    // Medium files - use AI processing for best accuracy
    return "aiProcessing";
  }

  /**
   * Create processing context with recommended settings
   */
  static createProcessingContext(file: File): {
    recommendedMethod: "textExtraction" | "ocrProcessing" | "aiProcessing";
    thresholds: { minCharacters: number; minConfidence: number };
    timeout: number;
    cacheKey: string;
  } {
    const recommendedMethod = this.recommendProcessingMethod(
      file.size,
      true, // We'll determine this during processing
    );

    const cacheKey = this.generateCacheKey(file);

    return {
      recommendedMethod,
      thresholds: this.getThreshold(recommendedMethod),
      timeout: this.THRESHOLDS.general.timeoutMs,
      cacheKey,
    };
  }

  /**
   * Generate cache key for file processing results
   */
  private static generateCacheKey(file: File): string {
    return `${file.name}_${file.size}_${file.lastModified}`;
  }

  /**
   * Check if processing result is cached and still valid
   */
  static getCachedResult(cacheKey: string): unknown | null {
    const cached = this.processingCache.get(cacheKey);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > this.CACHE_TTL;
    if (isExpired) {
      this.processingCache.delete(cacheKey);
      return null;
    }

    // Using cached processing result
    return cached.result;
  }

  /**
   * Cache processing result
   */
  static setCachedResult(cacheKey: string, result: unknown): void {
    // Limit cache size to prevent memory issues
    if (this.processingCache.size > 50) {
      const firstKey = this.processingCache.keys().next().value;
      this.processingCache.delete(firstKey);
    }

    this.processingCache.set(cacheKey, {
      result,
      timestamp: Date.now(),
    });

    // Processing result cached successfully
  }

  /**
   * Clear expired cache entries
   */
  static cleanupCache(): void {
    const now = Date.now();
    for (const [key, value] of this.processingCache.entries()) {
      if (now - value.timestamp > this.CACHE_TTL) {
        this.processingCache.delete(key);
      }
    }
  }

  /**
   * Performance monitoring wrapper
   */
  static async withPerformanceMonitoring<T>(
    operation: () => Promise<T>,
    operationName: string,
    _file: File, // Prefixed with _ to indicate intentionally unused
  ): Promise<T> {
    const startTime = Date.now();

    // Starting operation for file processing

    try {
      const result = await operation();
      const duration = Date.now() - startTime;

      // Operation completed successfully

      // Log performance metrics for optimization
      if (duration > 10000) {
        // > 10 seconds
        console.warn(
          `⚠️ Slow processing detected: ${operationName} took ${duration}ms`,
        );
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ ${operationName} failed after ${duration}ms:`, error);
      throw error;
    }
  }

  /**
   * Get processing statistics for monitoring
   */
  static getStats(): {
    cacheSize: number;
    cacheHits: number;
    avgProcessingTime: number;
  } {
    return {
      cacheSize: this.processingCache.size,
      cacheHits: 0, // Could be tracked if needed
      avgProcessingTime: 0, // Could be tracked if needed
    };
  }
}

export default PDFProcessingConfig;
