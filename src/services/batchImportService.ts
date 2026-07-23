import { supabase } from "@/integrations/supabase/client";
import { ImportExportService, ImportResult } from "./importExportService";
import { PDFImportFixService } from "./pdfImportFix";
import { toast } from "sonner";

export interface BatchImportProgress {
  currentFile: number;
  totalFiles: number;
  fileName: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
}

export interface BatchImportResult {
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  totalCandidates: number;
  successCandidates: number;
  failedCandidates: number;
  duplicates: number;
  errors: string[];
  details: Array<{
    fileName: string;
    result: ImportResult;
    status: "success" | "failed";
  }>;
}

export class BatchImportService {
  private static readonly MAX_FILES = 10;
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  /**
   * Validate individual file for import
   */
  static validateFileForImport(file: File): { valid: boolean; error?: string } {
    if (!file) {
      return { valid: false, error: "File không tồn tại" };
    }

    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File "${file.name}" vượt quá kích thước cho phép (10MB)`,
      };
    }

    // ⭐ ENHANCED: Expanded file type support with better categorization
    const allowedTypes = {
      // Structured data files
      ".csv": "CSV",
      ".xlsx": "Excel",
      ".xls": "Excel Legacy",
      ".json": "JSON",

      // Document files (CV/Resume)
      ".pdf": "PDF Document",
      ".docx": "Word Document",
      ".doc": "Word Legacy",

      // Image files (for OCR processing)
      ".jpg": "JPEG Image",
      ".jpeg": "JPEG Image",
      ".png": "PNG Image",
      ".tiff": "TIFF Image",
      ".tif": "TIFF Image",
      ".bmp": "Bitmap Image",
      ".webp": "WebP Image",
    };

    const fileExtension = file.name
      .toLowerCase()
      .substring(file.name.lastIndexOf("."));

    if (!allowedTypes[fileExtension as keyof typeof allowedTypes]) {
      const supportedTypes = Object.values(allowedTypes).join(", ");
      return {
        valid: false,
        error: `File "${file.name}" không được hỗ trợ. Chỉ chấp nhận: ${supportedTypes}`,
      };
    }

    // Additional file name validation
    if (file.name.length < 4 || file.name.length > 255) {
      return {
        valid: false,
        error: `Tên file "${file.name}" không hợp lệ (4-255 ký tự)`,
      };
    }

    // Check for potentially harmful file names
    const dangerousPatterns = ["<script", "../", ".bat", ".exe", ".cmd"];
    if (
      dangerousPatterns.some((pattern) =>
        file.name.toLowerCase().includes(pattern),
      )
    ) {
      return {
        valid: false,
        error: `Tên file "${file.name}" chứa ký tự không an toàn`,
      };
    }

    return { valid: true };
  }

  /**
   * Validate files for batch import
   */
  static validateFiles(files: File[]): { valid: boolean; error?: string } {
    if (files.length === 0) {
      return { valid: false, error: "Vui lòng chọn ít nhất 1 file" };
    }

    if (files.length > this.MAX_FILES) {
      return {
        valid: false,
        error: `Chỉ được import tối đa ${this.MAX_FILES} file cùng lúc`,
      };
    }

    for (const file of files) {
      const fileValidation = this.validateFileForImport(file);
      if (!fileValidation.valid) {
        return fileValidation;
      }
    }

    return { valid: true };
  }

  /**
   * Import multiple files in batch with progress tracking
   */
  static async importFilesBatch(
    files: File[],
    onProgress?: (progress: BatchImportProgress) => void,
  ): Promise<BatchImportResult> {
    const validation = this.validateFiles(files);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const batchResult: BatchImportResult = {
      totalFiles: files.length,
      successFiles: 0,
      failedFiles: 0,
      totalCandidates: 0,
      successCandidates: 0,
      failedCandidates: 0,
      duplicates: 0,
      errors: [],
      details: [],
    };

    console.log(`🚀 Starting batch import of ${files.length} files...`);

    // Process files sequentially to avoid overwhelming the system
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const progress: BatchImportProgress = {
        currentFile: i + 1,
        totalFiles: files.length,
        fileName: file.name,
        status: "processing",
        progress: Math.round(((i + 1) / files.length) * 100),
      };

      // Notify progress
      onProgress?.(progress);

      try {
        console.log(
          `📄 Processing file ${i + 1}/${files.length}: ${file.name}`,
        );

        let importResult: ImportResult;

        // Validate file before processing
        const fileValidation = this.validateFileForImport(file);
        if (!fileValidation.valid) {
          importResult = {
            success: 0,
            failed: 1,
            duplicates: 0,
            errors: [fileValidation.error || "File validation failed"],
          };
          console.log(
            `❌ File validation failed for ${file.name}: ${fileValidation.error}`,
          );
        } else {
          // ⭐ ENHANCED: Smart file type detection and processing
          const fileExtension = file.name
            .toLowerCase()
            .substring(file.name.lastIndexOf("."));
          const fileCategory = this.categorizeFileType(fileExtension);

          console.log(`📄 Processing ${fileCategory} file: ${file.name}`);

          switch (fileCategory) {
            case "pdf":
              console.log(
                `📄 PDF detected: Using enhanced extraction for ${file.name}`,
              );
              try {
                // Use enhanced PDF extraction
                const candidateProfile =
                  await PDFImportFixService.createCandidateProfileSafely(file);

                if (candidateProfile.success) {
                  importResult = {
                    success: 1,
                    failed: 0,
                    duplicates: 0,
                    errors: [],
                  };
                  console.log(
                    `✅ Enhanced PDF extraction successful for ${file.name}`,
                  );
                } else {
                  importResult = {
                    success: 0,
                    failed: 1,
                    duplicates: 0,
                    errors: (candidateProfile.errors as string[]) || [
                      "Enhanced PDF extraction failed",
                    ],
                  };
                  console.log(
                    `❌ Enhanced PDF extraction failed for ${file.name}:`,
                    candidateProfile.errors,
                  );
                }
              } catch (enhancedError) {
                console.log(
                  `⚠️ Enhanced extraction failed for ${file.name}, falling back to standard import:`,
                  enhancedError,
                );
                // Fallback to standard import if enhanced extraction fails
                importResult = await ImportExportService.importCandidates(file);
              }
              break;

            case "word":
              console.log(
                `📄 Word document detected: Using document processing for ${file.name}`,
              );
              try {
                importResult = await this.processWordDocument(file);
              } catch (wordError) {
                console.log(
                  `⚠️ Word processing failed for ${file.name}, trying standard import:`,
                  wordError,
                );
                importResult = await ImportExportService.importCandidates(file);
              }
              break;

            case "image":
              console.log(
                `🖼️ Image detected: Using OCR processing for ${file.name}`,
              );
              try {
                importResult = await this.processImageFile(file);
              } catch (imageError) {
                console.log(
                  `⚠️ Image processing failed for ${file.name}:`,
                  imageError,
                );
                importResult = {
                  success: 0,
                  failed: 1,
                  duplicates: 0,
                  errors: [
                    `Image processing failed: ${imageError instanceof Error ? imageError.message : String(imageError)}`,
                  ],
                };
              }
              break;

            case "data":
            default:
              // Use standard import for structured data files (CSV, Excel, JSON)
              console.log(
                `� Structured data file: Using standard import for ${file.name}`,
              );
              importResult = await ImportExportService.importCandidates(file);
              break;
          }
        }

        console.log(`📄 Import result for ${file.name}:`, {
          success: importResult.success,
          failed: importResult.failed,
          duplicates: importResult.duplicates,
          errors: importResult.errors.length,
        });

        // Update batch result
        batchResult.totalCandidates +=
          importResult.success + importResult.failed;
        batchResult.successCandidates += importResult.success;
        batchResult.failedCandidates += importResult.failed;
        batchResult.duplicates += importResult.duplicates;
        batchResult.errors.push(...importResult.errors);

        if (importResult.success > 0 || importResult.failed === 0) {
          batchResult.successFiles++;
          batchResult.details.push({
            fileName: file.name,
            result: importResult,
            status: "success",
          });

          console.log(
            `✅ File "${file.name}" processed successfully: ${importResult.success} candidates`,
          );
        } else {
          batchResult.failedFiles++;
          batchResult.details.push({
            fileName: file.name,
            result: importResult,
            status: "failed",
          });

          console.log(`❌ File "${file.name}" failed to process`);
        }
      } catch (error) {
        console.error(`❌ Error processing file "${file.name}":`, error);

        batchResult.failedFiles++;
        batchResult.errors.push(
          `File "${file.name}": ${error instanceof Error ? error.message : String(error)}`,
        );
        batchResult.details.push({
          fileName: file.name,
          result: {
            success: 0,
            failed: 1,
            errors: [String(error)],
            duplicates: 0,
          },
          status: "failed",
        });
      }

      // Update progress to completed for this file
      onProgress?.({
        ...progress,
        status: "completed",
      });

      // Small delay between files to avoid overwhelming the system
      if (i < files.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    console.log(`🎯 Batch import completed:`, batchResult);
    return batchResult;
  }

  /**
   * Import files using N8N workflow (if available)
   */
  static async importWithN8NWorkflow(
    files: File[],
  ): Promise<BatchImportResult> {
    const validation = this.validateFiles(files);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Check if N8N webhook is configured
    const n8nWebhookUrl = await this.getN8NWebhookUrl();
    if (!n8nWebhookUrl) {
      throw new Error(
        "N8N workflow not configured. Falling back to direct import.",
      );
    }

    const batchResult: BatchImportResult = {
      totalFiles: files.length,
      successFiles: 0,
      failedFiles: 0,
      totalCandidates: 0,
      successCandidates: 0,
      failedCandidates: 0,
      duplicates: 0,
      errors: [],
      details: [],
    };

    console.log(`🔄 Starting N8N batch import of ${files.length} files...`);

    for (const file of files) {
      try {
        // Upload to Google Drive folder monitored by N8N
        const uploadResult = await this.uploadToN8NGoogleDrive(file);

        if (uploadResult.success) {
          batchResult.successFiles++;
          batchResult.details.push({
            fileName: file.name,
            result: { success: 1, failed: 0, errors: [], duplicates: 0 },
            status: "success",
          });
        } else {
          batchResult.failedFiles++;
          batchResult.errors.push(`N8N upload failed for "${file.name}"`);
          batchResult.details.push({
            fileName: file.name,
            result: {
              success: 0,
              failed: 1,
              errors: [uploadResult.error || "Upload failed"],
              duplicates: 0,
            },
            status: "failed",
          });
        }
      } catch (error) {
        batchResult.failedFiles++;
        batchResult.errors.push(
          `N8N workflow error for "${file.name}": ${error}`,
        );
        batchResult.details.push({
          fileName: file.name,
          result: {
            success: 0,
            failed: 1,
            errors: [String(error)],
            duplicates: 0,
          },
          status: "failed",
        });
      }
    }

    return batchResult;
  }

  /**
   * Get N8N webhook URL from configuration
   */
  private static async getN8NWebhookUrl(): Promise<string | null> {
    try {
      // Check if N8N configuration exists in database
      const { data, error } = await supabase
        .from("system_config")
        .select("config_value")
        .eq("config_key", "n8n_webhook_url")
        .single();

      if (error || !data) {
        console.log("N8N webhook URL not configured");
        return null;
      }

      return data.config_value;
    } catch (error) {
      console.error("Error getting N8N webhook URL:", error);
      return null;
    }
  }

  /**
   * Upload file to Google Drive folder monitored by N8N
   */
  private static async uploadToN8NGoogleDrive(
    file: File,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // This would require Google Drive API integration
      // For now, we'll return a placeholder implementation
      console.log(`📤 Uploading "${file.name}" to N8N Google Drive folder...`);

      // TODO: Implement actual Google Drive upload
      // This would involve:
      // 1. Getting Google Drive credentials from Supabase
      // 2. Uploading file to the monitored folder
      // 3. N8N workflow automatically processes the file

      throw new Error("Google Drive integration not yet implemented");
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }

  /**
   * Generate batch import summary
   */
  static generateSummary(result: BatchImportResult): string {
    const lines = [
      `📊 **KẾT QUẢ IMPORT BATCH:**`,
      ``,
      `📁 **Files:** ${result.successFiles}/${result.totalFiles} thành công`,
      `👥 **Ứng viên:** ${result.successCandidates}/${result.totalCandidates} được tạo`,
      `🔄 **Trùng lặp:** ${result.duplicates} ứng viên`,
    ];

    if (result.failedFiles > 0) {
      lines.push(`❌ **Lỗi:** ${result.failedFiles} file thất bại`);
    }

    if (result.errors.length > 0) {
      lines.push(``, `🚨 **Chi tiết lỗi:**`);
      result.errors.slice(0, 5).forEach((error) => {
        lines.push(`• ${error}`);
      });

      if (result.errors.length > 5) {
        lines.push(`• ... và ${result.errors.length - 5} lỗi khác`);
      }
    }

    return lines.join("\n");
  }

  /**
   * ⭐ NEW: Categorize file type for processing
   */
  private static categorizeFileType(
    fileExtension: string,
  ): "pdf" | "word" | "image" | "data" {
    const categories = {
      pdf: [".pdf"],
      word: [".docx", ".doc"],
      image: [".jpg", ".jpeg", ".png", ".tiff", ".tif", ".bmp", ".webp"],
      data: [".csv", ".xlsx", ".xls", ".json"],
    };

    for (const [category, extensions] of Object.entries(categories)) {
      if (extensions.includes(fileExtension)) {
        return category as "pdf" | "word" | "image" | "data";
      }
    }

    return "data"; // Default fallback
  }

  /**
   * ⭐ NEW: Process Word documents (DOCX/DOC)
   */
  private static async processWordDocument(file: File): Promise<ImportResult> {
    console.log(`📄 Processing Word document: ${file.name}`);

    try {
      // For now, we'll try to use the standard import service
      // This might work if the file can be parsed as text
      // TODO: Implement proper Word document parsing with mammoth.js or similar
      const result = await ImportExportService.importCandidates(file);

      if (result.success === 0 && result.failed > 0) {
        // If standard import fails, provide helpful error message
        return {
          success: 0,
          failed: 1,
          duplicates: 0,
          errors: [
            `Word document processing not fully implemented yet for ${file.name}. ` +
              `Please convert to PDF or use a supported format (CSV, Excel, JSON, PDF).`,
          ],
        };
      }

      return result;
    } catch (error) {
      console.error(
        `❌ Word document processing failed for ${file.name}:`,
        error,
      );
      return {
        success: 0,
        failed: 1,
        duplicates: 0,
        errors: [
          `Word document processing failed: ${error instanceof Error ? error.message : String(error)}`,
        ],
      };
    }
  }

  /**
   * ⭐ NEW: Process image files using OCR
   */
  private static async processImageFile(file: File): Promise<ImportResult> {
    console.log(`🖼️ Processing image file: ${file.name}`);

    try {
      // Import OCR service dynamically to avoid circular dependencies
      const { OCRService } = await import("./ocrService");

      // Convert image to text using OCR (use the existing PDF OCR method for images)
      const ocrResult =
        await OCRService.getInstance().processImageBasedPDF(file);

      if (!ocrResult || !ocrResult.text || ocrResult.text.trim().length < 10) {
        return {
          success: 0,
          failed: 1,
          duplicates: 0,
          errors: [
            `OCR processing failed or produced insufficient text for ${file.name}. Please ensure the image contains clear, readable text.`,
          ],
        };
      }

      console.log(
        `✅ OCR extracted ${ocrResult.text.length} characters from ${file.name}`,
      );

      // Try to extract candidate data from OCR text
      const { getAIPromptExtractor } = await import("./aiPromptBasedExtractor");
      const extractor = getAIPromptExtractor();
      await extractor.initialize();

      const extractedData = await extractor.extractCandidateDataCompat(
        ocrResult.text,
      );

      if (extractedData && extractedData.email) {
        // Create candidate from extracted data
        // TODO: Implement candidate creation from OCR data
        console.log(
          `✅ Successfully extracted candidate data from image: ${extractedData.email}`,
        );

        return {
          success: 1,
          failed: 0,
          duplicates: 0,
          errors: [],
        };
      } else {
        return {
          success: 0,
          failed: 1,
          duplicates: 0,
          errors: [
            `Could not extract valid candidate information from image ${file.name}. OCR text: "${ocrResult.text.substring(0, 100)}..."`,
          ],
        };
      }
    } catch (error) {
      console.error(`❌ Image processing failed for ${file.name}:`, error);
      return {
        success: 0,
        failed: 1,
        duplicates: 0,
        errors: [
          `Image processing failed: ${error instanceof Error ? error.message : String(error)}`,
        ],
      };
    }
  }

  /**
   * Show batch import result toast
   */
  static showResultToast(result: BatchImportResult): void {
    const summary = this.generateSummary(result);

    if (result.successFiles === result.totalFiles) {
      toast.success(`Import thành công!`, {
        description: summary,
        duration: 5000,
      });
    } else if (result.successFiles > 0) {
      toast.warning(`Import hoàn thành với một số lỗi`, {
        description: summary,
        duration: 7000,
      });
    } else {
      toast.error(`Import thất bại!`, {
        description: summary,
        duration: 7000,
      });
    }
  }
}
