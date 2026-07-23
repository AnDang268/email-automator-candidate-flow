/**
 * 🚀 Enhanced Import Manager
 *
 * High-level import orchestrator with comprehensive error handling,
 * retry logic, partial success handling, and user-friendly progress tracking
 */

import {
  ImportErrorRecoveryService,
  ImportError,
} from "./importErrorRecoveryService";
import { ImportExportService, ImportResult } from "./importExportService";
import { BatchImportService, BatchImportResult } from "./batchImportService";
import { IntegratedCVService } from "./integratedCVService";
import { importFromExcel } from "./genericImportEngine";
import { toast } from "@/hooks/use-toast";

export interface EnhancedImportResult {
  success: boolean;
  totalFiles: number;
  processedFiles: number;
  successfulFiles: number;
  failedFiles: number;
  partialSuccessFiles: number;
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  duplicateRecords: number;
  errors: ImportError[];
  warnings: string[];
  recoveryActions: string[];
  processingTime: number;
  summary: {
    overallStatus: "complete_success" | "partial_success" | "complete_failure";
    recommendation: string;
    nextSteps?: string[];
  };
}

export interface ImportOptions {
  useAI: boolean;
  allowPartialSuccess: boolean;
  continueOnError: boolean;
  maxRetries: number;
  batchSize: number;
  onProgress?: (progress: ImportProgress) => void;
  onFileComplete?: (fileName: string, result: any) => void;
  onError?: (error: ImportError) => void;
}

export interface ImportProgress {
  currentFile: string;
  fileIndex: number;
  totalFiles: number;
  currentRecord: number;
  totalRecords: number;
  stage:
    | "validating"
    | "processing"
    | "extracting"
    | "saving"
    | "recovering"
    | "complete";
  message: string;
  overallProgress: number; // 0-100
}

/**
 * Enhanced Import Manager with comprehensive error handling
 */
export class EnhancedImportManager {
  private static readonly DEFAULT_OPTIONS: ImportOptions = {
    useAI: true,
    allowPartialSuccess: true,
    continueOnError: true,
    maxRetries: 3,
    batchSize: 10,
  };

  /**
   * Import multiple files with comprehensive error handling
   */
  static async importFiles(
    files: File[],
    options: Partial<ImportOptions> = {},
  ): Promise<EnhancedImportResult> {
    const startTime = Date.now();
    const opts = { ...this.DEFAULT_OPTIONS, ...options };

    const result: EnhancedImportResult = {
      success: false,
      totalFiles: files.length,
      processedFiles: 0,
      successfulFiles: 0,
      failedFiles: 0,
      partialSuccessFiles: 0,
      totalRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
      duplicateRecords: 0,
      errors: [],
      warnings: [],
      recoveryActions: [],
      processingTime: 0,
      summary: {
        overallStatus: "complete_failure",
        recommendation: "",
      },
    };

    console.log(`🚀 Enhanced Import Manager: Processing ${files.length} files`);

    // Initial validation
    const validationResult = await this.validateFiles(files);
    if (!validationResult.valid) {
      result.errors.push({
        type: "validation",
        message: validationResult.error!,
        recoverable: false,
        userMessage: `Validation failed: ${validationResult.error}`,
      } as ImportError);
      return this.finalizeResult(result, startTime);
    }

    // Process files with batching
    const batches = this.createBatches(files, opts.batchSize);
    let totalProcessedFiles = 0;

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      console.log(
        `📦 Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} files)`,
      );

      // Process batch with error recovery
      const batchResult = await this.processBatch(
        batch,
        opts,
        totalProcessedFiles,
        files.length,
      );

      // Aggregate results
      result.processedFiles += batchResult.processedFiles;
      result.successfulFiles += batchResult.successfulFiles;
      result.failedFiles += batchResult.failedFiles;
      result.partialSuccessFiles += batchResult.partialSuccessFiles;
      result.totalRecords += batchResult.totalRecords;
      result.successfulRecords += batchResult.successfulRecords;
      result.failedRecords += batchResult.failedRecords;
      result.duplicateRecords += batchResult.duplicateRecords;
      result.errors.push(...batchResult.errors);
      result.warnings.push(...batchResult.warnings);
      result.recoveryActions.push(...batchResult.recoveryActions);

      totalProcessedFiles += batch.length;

      // Check if should continue on batch failure
      if (!opts.continueOnError && batchResult.failedFiles > 0) {
        console.log(
          "🚫 Stopping import due to batch failures (continueOnError: false)",
        );
        break;
      }
    }

    return this.finalizeResult(result, startTime);
  }

  /**
   * Import single file with enhanced error handling
   */
  static async importSingleFile(
    file: File,
    options: Partial<ImportOptions> = {},
  ): Promise<EnhancedImportResult> {
    const startTime = Date.now();
    const opts = { ...this.DEFAULT_OPTIONS, ...options };

    console.log(`📄 Enhanced Import: Processing single file ${file.name}`);

    const result: EnhancedImportResult = {
      success: false,
      totalFiles: 1,
      processedFiles: 0,
      successfulFiles: 0,
      failedFiles: 0,
      partialSuccessFiles: 0,
      totalRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
      duplicateRecords: 0,
      errors: [],
      warnings: [],
      recoveryActions: [],
      processingTime: 0,
      summary: {
        overallStatus: "complete_failure",
        recommendation: "",
      },
    };

    try {
      // Progress callback
      const onProgress = (stage: string, message: string) => {
        opts.onProgress?.({
          currentFile: file.name,
          fileIndex: 0,
          totalFiles: 1,
          currentRecord: 0,
          totalRecords: 1,
          stage: stage as any,
          message,
          overallProgress: 50,
        });
      };

      onProgress("validating", "Validating file...");

      // Validate file
      const validation = await this.validateSingleFile(file);
      if (!validation.valid) {
        result.errors.push({
          type: "validation",
          message: validation.error!,
          recoverable: false,
          userMessage: validation.error!,
        } as ImportError);
        return this.finalizeResult(result, startTime);
      }

      onProgress("processing", "Processing file with error recovery...");

      // Process file with error recovery
      const fileResult = await ImportErrorRecoveryService.executeWithRecovery(
        async () => {
          return await this.processFileByType(file, opts);
        },
        `import file ${file.name}`,
        {
          maxRetries: opts.maxRetries,
          retryableErrors: ["network", "timeout", "ai", "database"],
        },
      );

      // Map file result to enhanced result
      result.processedFiles = 1;
      if (fileResult.success) {
        result.successfulFiles = 1;
        result.successfulRecords = fileResult.successfulRecords || 1;
        result.duplicateRecords = fileResult.duplicateRecords || 0;
      } else {
        result.failedFiles = 1;
        result.failedRecords = 1;
      }

      if (fileResult.warnings) {
        result.warnings.push(...fileResult.warnings);
      }

      onProgress("complete", "Import completed");
      opts.onProgress?.({
        currentFile: file.name,
        fileIndex: 1,
        totalFiles: 1,
        currentRecord: 1,
        totalRecords: 1,
        stage: "complete",
        message: "Import completed",
        overallProgress: 100,
      });
    } catch (error) {
      const importError = ImportErrorRecoveryService.analyzeError(
        error,
        `import ${file.name}`,
      );
      result.errors.push(importError);
      result.failedFiles = 1;
      result.failedRecords = 1;

      ImportErrorRecoveryService.logError(
        importError,
        `single file import: ${file.name}`,
      );
    }

    return this.finalizeResult(result, startTime);
  }

  // =================== PRIVATE METHODS ===================

  private static async validateFiles(
    files: File[],
  ): Promise<{ valid: boolean; error?: string }> {
    if (files.length === 0) {
      return { valid: false, error: "No files provided" };
    }

    if (files.length > 20) {
      return { valid: false, error: "Too many files (max 20)" };
    }

    // Check file sizes and types
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        // 10MB
        return {
          valid: false,
          error: `File ${file.name} is too large (max 10MB)`,
        };
      }

      const validExtensions = [
        ".csv",
        ".xlsx",
        ".xls",
        ".json",
        ".pdf",
        ".docx",
        ".doc",
        ".jpg",
        ".jpeg",
        ".png",
      ];
      const extension = "." + file.name.split(".").pop()?.toLowerCase();
      if (!validExtensions.includes(extension)) {
        return {
          valid: false,
          error: `File ${file.name} has unsupported format`,
        };
      }
    }

    return { valid: true };
  }

  private static async validateSingleFile(
    file: File,
  ): Promise<{ valid: boolean; error?: string }> {
    return this.validateFiles([file]);
  }

  private static createBatches(files: File[], batchSize: number): File[][] {
    const batches: File[][] = [];
    for (let i = 0; i < files.length; i += batchSize) {
      batches.push(files.slice(i, i + batchSize));
    }
    return batches;
  }

  private static async processBatch(
    files: File[],
    options: ImportOptions,
    startIndex: number,
    totalFiles: number,
  ): Promise<EnhancedImportResult> {
    const batchResult: EnhancedImportResult = {
      success: false,
      totalFiles: files.length,
      processedFiles: 0,
      successfulFiles: 0,
      failedFiles: 0,
      partialSuccessFiles: 0,
      totalRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
      duplicateRecords: 0,
      errors: [],
      warnings: [],
      recoveryActions: [],
      processingTime: 0,
      summary: {
        overallStatus: "complete_failure",
        recommendation: "",
      },
    };

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileIndex = startIndex + i;

      try {
        // Progress callback
        const onProgress = (stage: string, message: string) => {
          options.onProgress?.({
            currentFile: file.name,
            fileIndex,
            totalFiles,
            currentRecord: 0,
            totalRecords: 0,
            stage: stage as any,
            message,
            overallProgress: Math.round((fileIndex / totalFiles) * 100),
          });
        };

        onProgress("processing", `Processing ${file.name}...`);

        // Process file with error recovery
        const fileResult = await ImportErrorRecoveryService.executeWithRecovery(
          async () => {
            return await this.processFileByType(file, options);
          },
          `import file ${file.name}`,
          {
            maxRetries: options.maxRetries,
            retryableErrors: ["network", "timeout", "ai", "database"],
          },
        );

        // Track results
        batchResult.processedFiles++;

        if (fileResult.success) {
          batchResult.successfulFiles++;
          batchResult.successfulRecords += fileResult.successfulRecords || 1;
          batchResult.duplicateRecords += fileResult.duplicateRecords || 0;
        } else {
          batchResult.failedFiles++;
          batchResult.failedRecords++;
        }

        if (fileResult.warnings) {
          batchResult.warnings.push(...fileResult.warnings);
        }

        // Notify completion
        options.onFileComplete?.(file.name, fileResult);
      } catch (error) {
        const importError = ImportErrorRecoveryService.analyzeError(
          error,
          `batch import ${file.name}`,
        );
        batchResult.errors.push(importError);
        batchResult.failedFiles++;
        batchResult.failedRecords++;

        ImportErrorRecoveryService.logError(
          importError,
          `batch file import: ${file.name}`,
        );
        options.onError?.(importError);
      }
    }

    return batchResult;
  }

  private static async processFileByType(
    file: File,
    options: ImportOptions,
  ): Promise<any> {
    const extension = "." + file.name.split(".").pop()?.toLowerCase();

    // CV/Resume files (PDF, DOC, images)
    if (
      [".pdf", ".docx", ".doc", ".jpg", ".jpeg", ".png"].includes(extension)
    ) {
      return await IntegratedCVService.importSingleCV(file);
    }

    // Structured data files (CSV, Excel, JSON)
    if ([".csv", ".xlsx", ".xls"].includes(extension)) {
      // Use generic import engine for structured data
      const results = await importFromExcel(file);
      return {
        success: results.some((r) => r.success),
        successfulRecords: results.reduce(
          (sum, r) => sum + r.recordsInserted,
          0,
        ),
        failedRecords: results.reduce((sum, r) => sum + r.recordsFailed, 0),
        warnings: results.filter((r) => r.error).map((r) => r.error!),
      };
    }

    // JSON files
    if (extension === ".json") {
      return await ImportExportService.importCandidates(file, {
        onOCRProgress: (progress, stage, confidence) => {
          options.onProgress?.({
            currentFile: file.name,
            fileIndex: 0,
            totalFiles: 1,
            currentRecord: 0,
            totalRecords: 1,
            stage: "extracting",
            message: `${stage} (${progress}%)`,
            overallProgress: progress,
          });
        },
      });
    }

    throw new Error(`Unsupported file format: ${extension}`);
  }

  private static finalizeResult(
    result: EnhancedImportResult,
    startTime: number,
  ): EnhancedImportResult {
    result.processingTime = Date.now() - startTime;

    // Determine overall status
    if (result.failedFiles === 0) {
      result.success = true;
      result.summary.overallStatus = "complete_success";
      result.summary.recommendation = "Tất cả file đã được import thành công!";
    } else if (result.successfulFiles > 0) {
      result.success = true;
      result.summary.overallStatus = "partial_success";
      result.summary.recommendation = `Import hoàn thành với ${result.successfulFiles}/${result.totalFiles} file thành công. Xem chi tiết lỗi để khắc phục các file thất bại.`;
      result.summary.nextSteps = [
        "Xem lại các file thất bại",
        "Sửa dữ liệu và thử import lại",
        "Liên hệ hỗ trợ nếu lỗi tiếp tục",
      ];
    } else {
      result.success = false;
      result.summary.overallStatus = "complete_failure";
      result.summary.recommendation =
        "Import thất bại hoàn toàn. Vui lòng kiểm tra dữ liệu và thử lại.";
      result.summary.nextSteps = [
        "Kiểm tra định dạng file",
        "Xem chi tiết lỗi",
        "Thử với file mẫu",
        "Liên hệ hỗ trợ",
      ];
    }

    // Show final toast
    if (result.success) {
      toast({
        title: "Import hoàn thành",
        description: result.summary.recommendation,
        variant: "default",
      });
    } else {
      toast({
        title: "Import thất bại",
        description: result.summary.recommendation,
        variant: "destructive",
      });
    }

    console.log(`📊 Enhanced Import Summary:`, {
      overallStatus: result.summary.overallStatus,
      totalFiles: result.totalFiles,
      successfulFiles: result.successfulFiles,
      failedFiles: result.failedFiles,
      processingTime: `${result.processingTime}ms`,
      errors: result.errors.length,
      warnings: result.warnings.length,
    });

    return result;
  }
}
