import { EnhancedImportService } from "./enhancedImportService";
import { IntegratedCVService } from "./integratedCVService";
import {
  ProcessingProgress,
} from "./realTimeProcessingService";

interface CVImportRequest {
  file: File;
  aiMode: boolean;
  onProgress?: (progress: ProcessingProgress) => void;
}

interface CVImportOutcome {
  success: boolean;
  duplicate: boolean;
  candidateId?: string;
  candidateName?: string;
  warnings: string[];
  errors: string[];
}

export class CvImportManager {
  static async importFile({
    file,
    aiMode,
    onProgress,
  }: CVImportRequest): Promise<CVImportOutcome> {
    if (aiMode) {
      const result = await EnhancedImportService.importPDFWithAI(
        file,
        (progress) => onProgress?.(progress),
      );

      const processed = result.processed_files[0];
      if (!processed) {
        return {
          success: false,
          duplicate: false,
          warnings: [],
          errors: result.errors.length
            ? result.errors
            : ["Không thể xử lý PDF bằng AI."],
        };
      }

      if (processed.status === "duplicate") {
        return {
          success: false,
          duplicate: true,
          candidateId: processed.duplicateResult?.matches?.[0]?.id,
          candidateName: processed.duplicateResult?.matches?.[0]?.full_name,
          warnings: result.errors,
          errors: processed.duplicateResult?.matches?.map(
            (match) =>
              `Ứng viên trùng với "${match.full_name}" (${match.reason ?? "trùng lặp"})`,
          ) || ["Ứng viên trùng lặp"],
        };
      }

      return {
        success: processed.status === "success",
        duplicate: false,
        candidateId: processed.candidate?.id,
        candidateName: processed.candidate?.full_name,
        warnings: result.errors,
        errors:
          processed.status === "failed"
            ? [
                ...result.errors,
                ...processed.message ? [processed.message] : [],
              ]
            : [],
      };
    }

    const response = await IntegratedCVService.importSingleCV(file);

    return {
      success: response.success,
      duplicate: false,
      candidateId: response.candidateId,
      candidateName: response.details?.data?.full_name,
      warnings: response.details?.warnings || [],
      errors: response.success
        ? []
        : response.details?.errors || [response.message || "Import thất bại"],
    };
  }
}

export type { CVImportOutcome, CVImportRequest };
