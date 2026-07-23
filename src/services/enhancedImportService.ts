import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import { ParsedCandidate } from "./fileProcessingService";
import {
  RealTimeProcessingService,
  ProcessingProgress,
} from "./realTimeProcessingService";
import {
  SmartDuplicateDetectionService,
  DuplicateResult,
} from "./smartDuplicateDetectionService";
import {
  AutoCategorizationService,
  CategorizationResult,
} from "./autoCategorizationService";
import { FileOptimizationService } from "./fileOptimizationService";
import { toast } from "sonner";
import { mapToValidCandidateSource } from "./candidateSourceUtils";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { ValidationUtils } from "@/utils/validationUtils";

export interface EnhancedImportResult {
  success: number;
  failed: number;
  duplicates: number;
  errors: string[];
  processed_files: Array<{
    fileName: string;
    status: "success" | "failed" | "duplicate";
    candidate?: ParsedCandidate;
    duplicateResult?: DuplicateResult;
    categorization?: CategorizationResult;
    processing_time: number;
    file_size: {
      original: number;
      compressed?: number;
    };
  }>;
  total_processing_time: number;
  storage_optimization: {
    files_compressed: number;
    space_saved: number;
    cleanup_performed: boolean;
  };
}

export class EnhancedImportService {
  /**
   * 🚀 ENHANCED PDF IMPORT với tất cả tính năng AI
   */
  static async importPDFWithAI(
    file: File,
    onProgress?: (progress: ProcessingProgress) => void,
  ): Promise<EnhancedImportResult> {
    const startTime = Date.now();
    // Generate cryptographically secure file ID
    const array = new Uint8Array(9);
    crypto.getRandomValues(array);
    const secureRandom = Array.from(array, (byte) => byte.toString(36))
      .join("")
      .slice(0, 9);
    const fileId = `import_${Date.now()}_${secureRandom}`;

    // Initialize real-time processing
    await RealTimeProcessingService.initialize();
    if (onProgress) {
      RealTimeProcessingService.subscribe(fileId, onProgress);
    }

    const result: EnhancedImportResult = {
      success: 0,
      failed: 0,
      duplicates: 0,
      errors: [],
      processed_files: [],
      total_processing_time: 0,
      storage_optimization: {
        files_compressed: 0,
        space_saved: 0,
        cleanup_performed: false,
      },
    };

    try {
      // Use the enhanced processing workflow
      const processedResult =
        await RealTimeProcessingService.trackProcessingWorkflow(
          fileId,
          file.name,
          async (updateProgress) => {
            // STAGE 1: COMPRESSION
            await updateProgress("compressing", 10, "Compressing PDF file...", {
              fileSize: file.size,
            });
            const compressedFile =
              await FileOptimizationService.compressPDFFile(file);
            const compressionSaved = file.size - compressedFile.size;
            if (compressionSaved > 0) {
              result.storage_optimization.files_compressed++;
              result.storage_optimization.space_saved += compressionSaved;
            }

            // STAGE 2: UPLOAD
            await updateProgress("uploading", 20, "Uploading to storage...", {
              compressedSize: compressedFile.size,
            });
            const filePath = await this.uploadFile(compressedFile);

            // STAGE 3: TEXT EXTRACTION
            await updateProgress(
              "extracting",
              35,
              "Extracting text from PDF...",
            );
            const pdfResult = await this.processPDFCV(filePath, file);
            const extractedText = pdfResult.extractedText || "";

            await updateProgress(
              "extracting",
              50,
              "Text extraction completed",
              {
                extractedTextLength: extractedText.length,
              },
            );

            // STAGE 4: DUPLICATE DETECTION
            await updateProgress(
              "checking_duplicates",
              60,
              "Running smart duplicate detection...",
            );
            const candidates = pdfResult.candidates || [];
            if (candidates.length === 0) {
              throw new Error(
                "Could not extract candidate information from PDF",
              );
            }

            const candidateData = candidates[0];
            const duplicateResult =
              await SmartDuplicateDetectionService.detectDuplicates(
                { ...candidateData, extractedText },
                extractedText,
                file.name,
              );

            await updateProgress(
              "checking_duplicates",
              70,
              `Duplicate check: ${duplicateResult.recommendation}`,
              {
                duplicateScore: duplicateResult.confidence,
              },
            );

            // Handle duplicates based on recommendation
            if (duplicateResult.recommendation === "block") {
              result.duplicates++;
              result.processed_files.push({
                fileName: file.name,
                status: "duplicate",
                duplicateResult,
                processing_time: Date.now() - startTime,
                file_size: {
                  original: file.size,
                  compressed: compressedFile.size,
                },
              });
              return {
                blocked: true,
                reason: duplicateResult.matches[0]?.reason,
              };
            }

            // STAGE 5: AI CATEGORIZATION
            await updateProgress("categorizing", 75, "Auto-categorizing CV...");
            const categorization = await AutoCategorizationService.categorizeCV(
              extractedText,
              {
                ...candidateData,
                id: crypto.randomUUID(),
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            );

            await updateProgress(
              "categorizing",
              85,
              `Categorized as: ${categorization.primary.position}`,
              {
                category: categorization.primary.position,
                level: categorization.primary.level,
              },
            );

            // STAGE 6: SAVE TO DATABASE
            await updateProgress("saving", 90, "Saving candidate data...");

            // Validate candidate data before processing
            if (!ValidationUtils.isValidEmail(candidateData.email)) {
              throw new Error(`Email không hợp lệ: ${candidateData.email}`);
            }

            if (!ValidationUtils.isValidName(candidateData.full_name)) {
              throw new Error(`Tên không hợp lệ: ${candidateData.full_name}`);
            }

            if (
              candidateData.phone &&
              !ValidationUtils.isValidPhone(candidateData.phone)
            ) {
              console.warn(`Invalid phone: ${candidateData.phone}`);
              candidateData.phone = null; // Clear invalid phone
            }

            // Enhanced duplicate checking for both email AND phone
            let duplicateQuery = `email.eq.${candidateData.email}`;
            if (candidateData.phone && candidateData.phone.trim()) {
              duplicateQuery += `,phone.eq.${candidateData.phone.trim()}`;
            }

            const { data: existingCandidates } = await supabase
              .from("candidates")
              .select("id, email, phone")
              .or(duplicateQuery);

            if (existingCandidates && existingCandidates.length > 0) {
              const emailMatch = existingCandidates.find(
                (c: { email: string }) => c.email === candidateData.email,
              );
              const phoneMatch = candidateData.phone
                ? existingCandidates.find(
                    (c: { phone: string | null }) =>
                      c.phone === candidateData.phone,
                  )
                : null;

              if (emailMatch) {
                // Email duplicate - check if profile/documents exist and create if missing
                const existingId = emailMatch.id;

                // Check if profile exists
                const { data: existingProfile } = await supabase
                  .from("candidate_profiles")
                  .select("candidate_id")
                  .eq("candidate_id", existingId)
                  .maybeSingle();

                // Create profile if it doesn't exist
                if (!existingProfile) {
                  await this.createEnhancedCandidateProfile(
                    existingId,
                    candidateData,
                    extractedText,
                    categorization,
                  );
                  console.log(
                    "✅ Created missing profile for existing candidate:",
                    existingId,
                  );
                }

                // Create document record if it doesn't exist
                const { data: existingDoc } = await supabase
                  .from("documents")
                  .select("id")
                  .eq("candidate_id", existingId)
                  .eq("file_name", file.name)
                  .maybeSingle();

                if (!existingDoc) {
                  await this.createOptimizedDocumentRecord(
                    existingId,
                    file.name,
                    filePath,
                    extractedText,
                    {
                      original_size: file.size,
                      compressed_size: compressedFile.size,
                      compression_ratio: compressionSaved / file.size,
                      categorization: categorization,
                      duplicate_check: duplicateResult,
                    },
                  );
                  console.log(
                    "✅ Created document record for existing candidate:",
                    existingId,
                  );
                }

                result.duplicates++;
                result.processed_files.push({
                  fileName: file.name,
                  status: "duplicate",
                  duplicateResult,
                  processing_time: Date.now() - startTime,
                  file_size: {
                    original: file.size,
                    compressed: compressedFile.size,
                  },
                });

                throw new Error(
                  `Candidate with email ${candidateData.email} already exists (updated profile/documents)`,
                );
              }

              if (phoneMatch) {
                throw new Error(
                  `Candidate with phone ${candidateData.phone} already exists`,
                );
              }
            }

            // Create candidate with enhanced data - fix source mapping
            const enhancedCandidateData = {
              full_name: candidateData.full_name,
              email: candidateData.email,
              phone: candidateData.phone || null,
              linkedin_url: candidateData.linkedin_url || null,
              cv_url: filePath,
              source: await mapToValidCandidateSource(
                candidateData.source || "enhanced_import",
                "enhanced_import",
              ),
              gender: candidateData.gender || null,
              // AI categorization fields
              suggested_position: categorization.primary.position,
              career_level: categorization.primary.level,
              department: categorization.primary.department,
              ai_confidence_score: categorization.primary.confidence,
            };

            // Insert into candidates
            const newCandidate = await CandidateService.createCandidate(
              enhancedCandidateData,
            );

            // Insert into candidate_profiles (AI-enhanced)
            await this.createEnhancedCandidateProfile(
              newCandidate.id,
              candidateData,
              extractedText,
              categorization,
            );

            // Insert into documents (always for PDF/AI mode)
            await this.createOptimizedDocumentRecord(
              newCandidate.id,
              file.name,
              filePath,
              extractedText,
              {
                original_size: file.size,
                compressed_size: compressedFile.size,
                compression_ratio: compressionSaved / file.size,
                categorization: categorization,
                duplicate_check: duplicateResult,
              },
            );

            // Apply categorization to profile
            await AutoCategorizationService.applyCategorization(
              newCandidate.id,
              categorization,
            );

            await updateProgress(
              "saving",
              100,
              "Candidate saved successfully!",
            );

            result.success++;
            result.processed_files.push({
              fileName: file.name,
              status: "success",
              candidate: newCandidate,
              categorization,
              duplicateResult,
              processing_time: Date.now() - startTime,
              file_size: {
                original: file.size,
                compressed: compressedFile.size,
              },
            });

            return {
              candidate: newCandidate,
              categorization,
              duplicateResult,
              metadata: {
                extractedTextLength: extractedText.length,
                category: categorization.primary.position,
                level: categorization.primary.level,
                compressionSaved,
              },
            };
          },
        );

      // STAGE 7: AUTO-CLEANUP CHECK
      const storageCheck = await FileOptimizationService.checkStorageUsage();
      if (storageCheck.needsCleanup) {
        toast.info("Performing storage cleanup...");
        const cleanupResult =
          await FileOptimizationService.performSmartCleanup();
        result.storage_optimization.cleanup_performed = true;
        result.storage_optimization.space_saved += cleanupResult.spaceFreed;

        if (cleanupResult.filesRemoved > 0) {
          toast.success(`Cleaned up ${cleanupResult.filesRemoved} old files`);
        }
      }
    } catch (error) {
      console.error("❌ Enhanced import failed:", error);
      result.failed++;
      result.errors.push(`Import failed: ${error.message}`);

      result.processed_files.push({
        fileName: file.name,
        status: "failed",
        processing_time: Date.now() - startTime,
        file_size: { original: file.size },
      });
    } finally {
      result.total_processing_time = Date.now() - startTime;
      RealTimeProcessingService.unsubscribe(fileId);
    }

    return result;
  }

  /**
   * 🎯 BATCH IMPORT với AI Processing
   */
  static async importFilesBatchWithAI(
    files: File[],
    onProgress?: (
      fileProgress: ProcessingProgress,
      batchProgress: { completed: number; total: number },
    ) => void,
  ): Promise<EnhancedImportResult> {
    const startTime = Date.now();

    await RealTimeProcessingService.initialize();

    const batchResult: EnhancedImportResult = {
      success: 0,
      failed: 0,
      duplicates: 0,
      errors: [],
      processed_files: [],
      total_processing_time: 0,
      storage_optimization: {
        files_compressed: 0,
        space_saved: 0,
        cleanup_performed: false,
      },
    };

    console.log(
      `🚀 Starting enhanced batch import of ${files.length} files...`,
    );

    // Process files sequentially with AI features
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      try {
        const fileResult = await this.importPDFWithAI(file, (progress) => {
          if (onProgress) {
            onProgress(progress, { completed: i, total: files.length });
          }
        });

        // Merge results
        batchResult.success += fileResult.success;
        batchResult.failed += fileResult.failed;
        batchResult.duplicates += fileResult.duplicates;
        batchResult.errors.push(...fileResult.errors);
        batchResult.processed_files.push(...fileResult.processed_files);
        batchResult.storage_optimization.files_compressed +=
          fileResult.storage_optimization.files_compressed;
        batchResult.storage_optimization.space_saved +=
          fileResult.storage_optimization.space_saved;

        if (fileResult.storage_optimization.cleanup_performed) {
          batchResult.storage_optimization.cleanup_performed = true;
        }
      } catch (error) {
        console.error(`❌ Failed to process ${file.name}:`, error);
        batchResult.failed++;
        batchResult.errors.push(`${file.name}: ${error.message}`);
      }
    }

    batchResult.total_processing_time = Date.now() - startTime;

    console.log(
      `🎉 Enhanced batch import completed: ${batchResult.success} success, ${batchResult.failed} failed, ${batchResult.duplicates} duplicates`,
    );
    console.log(
      `📊 Optimization: ${batchResult.storage_optimization.files_compressed} compressed, ${this.formatFileSize(batchResult.storage_optimization.space_saved)} saved`,
    );

    return batchResult;
  }

  /**
   * Upload file with enhanced metadata
   */
  private static async uploadFile(file: File): Promise<string> {
    const timestamp = Date.now();
    const fileName = `enhanced_${timestamp}_${file.name}`;

    const { data, error } = await supabase.storage
      .from("candidate-files")
      .upload(fileName, file, {
        metadata: {
          original_name: file.name,
          upload_method: "enhanced_import",
          file_size: file.size.toString(),
          compressed: "true",
        },
      });

    if (error) throw error;
    return data.path;
  }

  /**
   * Process PDF with fallback handling
   */
  private static async processPDFCV(
    filePath: string,
    file?: File,
  ): Promise<{ candidates: ParsedCandidate[]; extractedText: string }> {
    try {
      console.log(`📝 Processing PDF CV: ${filePath}`);

      // Try Edge Function first
      const { data, error } = await supabase.functions.invoke("parse-cv", {
        body: { filePath },
      });

      if (error) {
        console.warn("⚠️ Edge Function error:", error);
        throw error;
      }

      console.log("✅ Edge Function success");
      return {
        candidates: data.candidates || [],
        extractedText: data.extractedText || "",
      };
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.error("❌ Edge Function failed:", errorMsg);

      // Fallback to client-side parsing if file is provided
      if (file) {
        console.log("🔄 Falling back to client-side PDF parsing...");
        try {
          const { ClientSidePDFParser } = await import("./clientSidePDFParser");
          const extracted =
            await ClientSidePDFParser.processEnhancedPDFFile(file);

          // Convert to ParsedCandidate format
          const candidate: ParsedCandidate = {
            full_name: extracted.full_name,
            email: extracted.email,
            phone: extracted.phone,
            linkedin_url: extracted.linkedin_url,
            cv_url: filePath,
            source: "Imported from PDF (Client-side)",
            gender: extracted.gender,
          };

          console.log("✅ Client-side parsing successful");
          return {
            candidates: [candidate],
            extractedText: extracted.extractedText,
          };
        } catch (clientError) {
          console.error("❌ Client-side parsing also failed:", clientError);
        }
      }

      // Both methods failed
      console.error("❌ All parsing methods failed");
      return {
        candidates: [],
        extractedText: "",
      };
    }
  }

  /**
   * Create enhanced candidate profile with AI categorization
   */
  private static async createEnhancedCandidateProfile(
    candidateId: string,
    candidateData: ParsedCandidate,
    extractedText: string,
    categorization: CategorizationResult,
  ) {
    const profileData = {
      candidate_id: candidateId,
      birthday: null,
      marital_status: null,
      nationality: "Vietnamese",
      salary_expectation_low: null,
      salary_expectation_high: null,
      experience_years: 0,
      career_level: categorization.primary.level,
      job_type: "full_time",
      preferred_location: null,
      preferred_industries: categorization.primary.department,
      career_objectives: null,
      language_skills: null,
      certs: null,
      education: null,
      skills: categorization.keywords_found.join(", ") || null,
      cv_summary: extractedText
        ? UnicodeSanitizer.sanitizeExtractedText(extractedText).substring(
            0,
            2000,
          )
        : null,
      current_position: null,
      current_company: null,
      availability_date: null,
      work_history: null,
      technical_skills: null,
      soft_skills: null,
      achievements: null,
      professional_references: null,
    };

    const { error } = await supabase
      .from("candidate_profiles")
      .insert(profileData);

    if (error) {
      console.error("Error creating enhanced candidate profile:", error);
      throw error;
    }

    console.log(
      `✅ Created enhanced profile for candidate ${candidateId} with AI categorization`,
    );
  }

  /**
   * Create optimized document record with all metadata
   */
  private static async createOptimizedDocumentRecord(
    candidateId: string,
    fileName: string,
    filePath: string,
    extractedText: string,
    optimizationData: {
      original_size: number;
      compressed_size: number;
      compression_ratio: number;
      categorization: CategorizationResult;
      duplicate_check: DuplicateResult;
    },
  ) {
    // Sanitize text content for safe database storage
    const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);

    const wordCount = sanitizedText
      .split(/\s+/)
      .filter((w) => w.length > 0).length;
    const characterCount = sanitizedText.length;
    const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
      sanitizedText,
    );
    const hasPhone =
      /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/.test(
        sanitizedText,
      );

    const documentData = {
      candidate_id: candidateId,
      file_name: fileName,
      file_id: filePath,
      content: sanitizedText, // Sanitized text content
      metadata: {
        // File optimization
        file_optimization: {
          original_size: optimizationData.original_size,
          compressed_size: optimizationData.compressed_size,
          compression_ratio: optimizationData.compression_ratio,
          space_saved:
            optimizationData.original_size - optimizationData.compressed_size,
        },

        // AI categorization results
        ai_categorization: optimizationData.categorization,

        // Duplicate detection results
        duplicate_analysis: {
          confidence: optimizationData.duplicate_check.confidence,
          recommendation: optimizationData.duplicate_check.recommendation,
          matches_found: optimizationData.duplicate_check.matches.length,
        },

        // Content analysis
        content_analysis: {
          word_count: wordCount,
          character_count: characterCount,
          has_email: hasEmail,
          has_phone: hasPhone,
          text_preview: UnicodeSanitizer.sanitizeForJSON(
            sanitizedText.substring(0, 200),
          ),
        },

        // Processing metadata
        processing_info: {
          method: "enhanced_ai_import",
          engine: "supabase_edge_function_with_ai",
          features_used: [
            "compression",
            "duplicate_detection",
            "auto_categorization",
          ],
          processed_at: new Date().toISOString(),
        },
      },
      imported_at: new Date().toISOString(),
      processed_at: new Date().toISOString(),
      processing_status: "completed",
      processing_type: "enhanced_cv_processing",
      batch_id: null,
      // Note: id field is auto-increment bigint, don't include it
      // Note: embedding field will be handled separately if needed
    };

    const { error } = await supabase.from("documents").insert(documentData);

    if (error) {
      console.error("Error creating optimized document record:", error);
      console.error(
        "Document data that failed:",
        JSON.stringify(documentData, null, 2),
      );
      throw error;
    }

    console.log(
      `✅ Created optimized document record: ${fileName} (${this.formatFileSize(optimizationData.original_size)} → ${this.formatFileSize(optimizationData.compressed_size)})`,
    );
  }

  /**
   * Format file size helper
   */
  private static formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}
