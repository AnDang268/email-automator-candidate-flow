import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import {
  FileProcessingService,
  ParsedCandidate,
} from "./fileProcessingService";
import { CandidateFormData, CandidateWithApplication } from "@/types/database";
import { ClientSidePDFParser } from "./clientSidePDFParser";
import { mapToValidCandidateSource } from "./candidateSourceUtils";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { ValidationUtils } from "@/utils/validationUtils";
import { AuthService } from "./authService";

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  duplicates: number;
}

export class ImportExportService {
  // Upload file to storage
  static async uploadFile(file: File): Promise<string> {
    // Validate authentication first
    const sessionValid = await AuthService.validateAndRefreshSession();
    if (!sessionValid) {
      throw new Error("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
    }

    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.name}`;

    const operation = async () => {
      const { data, error } = await supabase.storage
        .from("candidate-files")
        .upload(fileName, file);

      if (error) throw error;
      return data.path;
    };

    const result = await AuthService.retryDatabaseOperation(operation, 3);
    if (!result) {
      throw new Error("Không thể tải file lên. Vui lòng thử lại.");
    }
    
    return result;
  }

  // Import candidates from file
  static async importCandidates(
    file: File, 
    options?: {
      onOCRProgress?: (progress: number, stage: string, confidence?: number) => void;
    }
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
      duplicates: 0,
    };

    try {
      // Validate authentication first
      const sessionValid = await AuthService.validateAndRefreshSession();
      if (!sessionValid) {
        throw new Error("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
      }

      // Validate file
      const validation = FileProcessingService.validateFile(file);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      let candidates: ParsedCandidate[] = [];
      let filePath: string | null = null;
      let extractedText: string | null = null;
      const fileExtension = file.name
        .toLowerCase()
        .substring(file.name.lastIndexOf("."));

      // --- Standard Mode: CSV, Excel, JSON ---
      if ([".csv", ".xlsx", ".xls", ".json"].includes(fileExtension)) {
        if (fileExtension === ".csv") {
          candidates = await FileProcessingService.parseCSV(file);
        } else if ([".xlsx", ".xls"].includes(fileExtension)) {
          candidates = await FileProcessingService.parseExcel(file);
        } else if (fileExtension === ".json") {
          candidates = await FileProcessingService.parseJSON(file);
        }
        // For standard mode, do not set filePath or extractedText
        filePath = null;
        extractedText = null;
      }

      // --- AI/Standard Mode: PDF ---
      if (fileExtension === ".pdf") {
        filePath = await this.uploadFile(file);

        // Try server-side (Edge Function) first
        let serverSuccess = false;
        try {
          const pdfResult = await this.processPDFCV(filePath);
          if (pdfResult.candidates && pdfResult.candidates.length > 0) {
            candidates = pdfResult.candidates;
            extractedText = pdfResult.extractedText || "";
            serverSuccess = true;
            console.log(
              `✅ Server-side PDF processing successful for ${file.name}`,
            );
          }
        } catch (serverError) {
          console.warn(
            `⚠️ Server-side PDF processing failed for ${file.name}:`,
            serverError,
          );
        }

        // If server-side failed, try client-side parsing with OCR support
        if (!serverSuccess) {
          try {
            console.log(
              `🔄 Attempting client-side PDF processing for ${file.name}`,
            );
            
            // Use enhanced PDF processing for better OCR support
            const clientExtracted = await ClientSidePDFParser.processEnhancedPDFFile(file);
            
            // Add OCR progress tracking if callback is provided
            if (options?.onOCRProgress) {
              // Check if this is an image-based PDF first
              try {
                const { OCRService } = await import("./ocrService");
                const pdfText = await file.text();
                const isImageBased = OCRService.isImageBasedPDF(pdfText);
                
                if (isImageBased) {
                  options.onOCRProgress(25, "Phát hiện PDF hình ảnh, bắt đầu OCR...");
                  options.onOCRProgress(50, "Đang xử lý OCR...");
                  options.onOCRProgress(75, "Hoàn thành OCR, kiểm tra chất lượng...");
                  
                  // Simulate confidence check
                  const textLength = clientExtracted.extractedText.length;
                  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(clientExtracted.extractedText);
                  const hasPhone = /[\d\s\-+()]{10,}/.test(clientExtracted.extractedText);
                  const confidence = (textLength > 100 ? 0.3 : 0) + (hasEmail ? 0.4 : 0) + (hasPhone ? 0.3 : 0);
                  
                  options.onOCRProgress(100, "OCR hoàn thành", Math.min(confidence, 1));
                }
              } catch (ocrError) {
                console.warn("Could not track OCR progress:", ocrError);
              }
            }
            
            const validation = ClientSidePDFParser.validateExtractedData(clientExtracted);

            if (validation.isValid) {
              // Validate extracted data
              if (!ValidationUtils.isValidName(clientExtracted.full_name)) {
                throw new Error("Tên ứng viên không hợp lệ");
              }

              // Generate fallback email if needed
              let finalEmail = clientExtracted.email;
              if (!ValidationUtils.isValidEmail(finalEmail)) {
                finalEmail = ValidationUtils.generateFallbackEmail(
                  clientExtracted.full_name,
                  file.name,
                );
              }

              // Validate phone if present
              if (clientExtracted.phone && !ValidationUtils.isValidPhone(clientExtracted.phone)) {
                console.warn(`Invalid phone number: ${clientExtracted.phone}`);
                clientExtracted.phone = null; // Clear invalid phone
              }

              const candidateFromClient: ParsedCandidate = {
                full_name: clientExtracted.full_name,
                email: finalEmail,
                phone: clientExtracted.phone || "",
                linkedin_url: clientExtracted.linkedin_url || null,
                cv_url: filePath,
                source: "cv_upload",
                gender: clientExtracted.gender || null,
              };

              candidates = [candidateFromClient];
              extractedText = clientExtracted.extractedText;

              console.log(
                `✅ Client-side PDF processing successful for ${file.name}`,
              );

              // Add warnings to result if validation has issues
              if (validation.issues.length > 0) {
                result.errors.push(
                  `PDF processing warnings for ${file.name}: ${validation.issues.join(", ")}`,
                );
              }
            } else {
              throw new Error(
                `Client-side extraction failed validation: ${validation.issues.join(", ")}`,
              );
            }
          } catch (clientError) {
            console.error(
              `❌ Client-side PDF processing failed for ${file.name}:`,
              clientError,
            );

            // Don't create basic candidates from filename - this defeats the purpose
            // Instead, mark as failed and let user know processing failed
            result.failed++;
            result.errors.push(
              `PDF processing completely failed for ${file.name}: ${(clientError as Error).message}. Please try again or use a different file format.`,
            );

            console.log(
              `❌ PDF processing failed completely for ${file.name} - marking as failed`,
            );
            
            // Skip this file completely rather than creating fake data
            return result;
          }
        }
      }

      // --- Insert logic for all modes ---
      for (const candidateData of candidates) {
        try {
          const isPDF = fileExtension === ".pdf";

          // Validate candidate data before processing
          if (!ValidationUtils.isValidEmail(candidateData.email)) {
            result.failed++;
            result.errors.push(`Email không hợp lệ: ${candidateData.email}`);
            continue;
          }

          if (!ValidationUtils.isValidName(candidateData.full_name)) {
            result.failed++;
            result.errors.push(`Tên không hợp lệ: ${candidateData.full_name}`);
            continue;
          }

          if (candidateData.phone && !ValidationUtils.isValidPhone(candidateData.phone)) {
            console.warn(`Invalid phone for ${candidateData.email}: ${candidateData.phone}`);
            candidateData.phone = null; // Clear invalid phone
          }

          // Check for existing candidate by email (and phone if available)
          let existingCandidates: Array<{
            id: string;
            email: string;
            phone: string | null;
          }> = [];
          if (candidateData.email) {
            const emailQuery = candidateData.phone
              ? `email.eq.${candidateData.email},phone.eq.${candidateData.phone}`
              : `email.eq.${candidateData.email}`;

            const candidateResult = await AuthService.safeDatabaseOperation(
              async () => {
                const { data, error } = await supabase
                  .from("candidates")
                  .select("id, email, phone")
                  .or(emailQuery);

                if (error) throw error;
                return data || [];
              },
              "tìm kiếm ứng viên hiện có"
            );

            if (candidateResult) {
              existingCandidates = candidateResult;
            } else {
              // If query failed, skip this candidate
              result.failed++;
              result.errors.push(`Không thể kiểm tra ứng viên trùng lặp cho ${candidateData.email}`);
              continue;
            }
          }

          // Handle duplicate detection
          if (existingCandidates && existingCandidates.length > 0) {
            // Check for exact match (both email and phone if phone exists)
            const exactMatch = existingCandidates.find(
              (c) =>
                c.email === candidateData.email &&
                (!candidateData.phone || c.phone === candidateData.phone),
            );

            if (exactMatch) {
              // Exact duplicate: only insert document for PDFs, create profile if missing
              if (isPDF && filePath && extractedText) {
                const docResult = await AuthService.safeDatabaseOperation(
                  async () => {
                    await this.createDocumentRecord(
                      exactMatch.id,
                      file.name,
                      filePath,
                      extractedText,
                    );
                    return true;
                  },
                  "tạo bản ghi tài liệu"
                );
                
                if (!docResult) {
                  console.warn(`Không thể tạo tài liệu cho ứng viên trùng lặp ${exactMatch.id}`);
                }
              }

              // Check if profile exists
              const profileCheckResult = await AuthService.safeDatabaseOperation(
                async () => {
                  const { data, error } = await supabase
                    .from("candidate_profiles")
                    .select("id")
                    .eq("candidate_id", exactMatch.id)
                    .maybeSingle();

                  if (error) throw error;
                  return data;
                },
                "kiểm tra hồ sơ ứng viên"
              );

              if (profileCheckResult === null) {
                // No profile exists, create one
                const createProfileResult = await AuthService.safeDatabaseOperation(
                  async () => {
                    await this.createCandidateProfile(
                      exactMatch.id,
                      candidateData,
                      extractedText,
                    );
                    return true;
                  },
                  "tạo hồ sơ ứng viên"
                );
                
                if (!createProfileResult) {
                  console.warn(`Không thể tạo hồ sơ cho ứng viên trùng lặp ${exactMatch.id}`);
                }
              }

              result.duplicates++;
              result.errors.push(
                `Duplicate candidate: ${candidateData.email}${candidateData.phone ? `, ${candidateData.phone}` : ""}`,
              );
              continue;
            } else {
              // Partial match: create new profile for existing candidate
              const existing = existingCandidates[0];

              if (isPDF && filePath && extractedText) {
                await this.createDocumentRecord(
                  existing.id,
                  file.name,
                  filePath,
                  extractedText,
                );
              }

              await this.createCandidateProfile(
                existing.id,
                candidateData,
                extractedText,
              );

              result.success++;
              continue;
            }
          }

          // No match: create new candidate
          const newCandidateResult = await AuthService.safeDatabaseOperation(
            async () => {
              return await CandidateService.createCandidate({
                full_name: candidateData.full_name,
                email: candidateData.email,
                phone: candidateData.phone || null,
                linkedin_url: candidateData.linkedin_url || null,
                cv_url: isPDF ? filePath : null,
                source: mapToValidCandidateSource(candidateData.source),
                gender: candidateData.gender || null,
              });
            },
            "tạo ứng viên mới"
          );

          if (!newCandidateResult) {
            result.failed++;
            result.errors.push(`Không thể tạo ứng viên mới cho ${candidateData.email}`);
            continue;
          }

          // Create document record for PDFs
          if (isPDF && filePath && extractedText) {
            const docResult = await AuthService.safeDatabaseOperation(
              async () => {
                await this.createDocumentRecord(
                  newCandidateResult.id,
                  file.name,
                  filePath,
                  extractedText,
                );
                return true;
              },
              "tạo bản ghi tài liệu cho ứng viên mới"
            );
            
            if (!docResult) {
              console.warn(`Không thể tạo tài liệu cho ứng viên mới ${newCandidateResult.id}`);
            }
          }

          // Always create candidate profile
          const profileResult = await AuthService.safeDatabaseOperation(
            async () => {
              await this.createCandidateProfile(
                newCandidateResult.id,
                candidateData,
                extractedText,
              );
              return true;
            },
            "tạo hồ sơ ứng viên mới"
          );

          if (!profileResult) {
            console.warn(`Không thể tạo hồ sơ cho ứng viên mới ${newCandidateResult.id}`);
          }

          result.success++;
        } catch (error) {
          result.failed++;
          const candidateName = candidateData?.full_name || candidateData?.email || "Unknown candidate";
          
          // Use AuthService to handle the error properly
          AuthService.handleDatabaseError(error, `xử lý ứng viên ${candidateName}`);
          
          const errorMessage = error instanceof Error ? error.message : String(error);
          result.errors.push(
            `Failed to process candidate ${candidateName}: ${errorMessage}`,
          );
        }
      }
      return result;
    } catch (error) {
      // Use AuthService to handle the error properly
      AuthService.handleDatabaseError(error, "import candidates");
      
      const errorMessage = error instanceof Error ? error.message : String(error);
      result.failed++;
      result.errors.push(`Import failed: ${errorMessage}`);
      return result;
    }
  }

  // Process PDF CV using edge function
  static async processPDFCV(
    filePath: string,
  ): Promise<{ candidates: ParsedCandidate[]; extractedText: string }> {
    try {
      const { data, error } = await supabase.functions.invoke("parse-cv", {
        body: { filePath },
      });

      if (error) throw error;
      return {
        candidates: data.candidates || [],
        extractedText: data.extractedText || "",
      };
    } catch (error) {
      console.error("Error processing PDF CV:", error);
      return {
        candidates: [],
        extractedText: "",
      };
    }
  }

  // Create candidate profile from parsed PDF data
  static async createCandidateProfile(
    candidateId: string,
    candidateData: ParsedCandidate,
    extractedText: string | null,
  ) {
    try {
      // Sanitize and validate extracted text
      let sanitizedSummary = null;
      if (extractedText) {
        const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);
        const contentValidation = ValidationUtils.isValidContent(sanitizedText);
        
        if (contentValidation.isValid) {
          sanitizedSummary = sanitizedText.substring(0, 2000);
        } else {
          console.warn("Invalid extracted text for profile:", contentValidation.errors);
          // Use a minimal summary instead of invalid content
          sanitizedSummary = `CV từ file: ${candidateData.full_name || 'Unknown'}`;
        }
      }

      const profileData = {
        candidate_id: candidateId,
        birthday: null,
        marital_status: null,
        nationality: "Vietnamese",
        salary_expectation_low: null,
        salary_expectation_high: null,
        experience_years: 0,
        career_level: null,
        job_type: "full_time",
        preferred_location: null,
        preferred_industries: null,
        career_objectives: null,
        language_skills: null,
        certs: null,
        education: null,
        skills: null,
        cv_summary: sanitizedSummary,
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
        console.error("Error creating candidate profile:", error);
        AuthService.handleDatabaseError(error, "tạo hồ sơ ứng viên");
        throw error;
      }
      
      console.log(`✅ Created candidate profile for ${candidateId}`);
    } catch (error) {
      console.error("Error in createCandidateProfile:", error);
      throw error;
    }
  }

  // Create document record
  static async createDocumentRecord(
    candidateId: string,
    fileName: string,
    filePath: string,
    extractedText: string,
  ) {
    try {
      // Sanitize extracted text for safe database storage
      const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);
      
      // Calculate text statistics for metadata using sanitized text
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
        file_id: filePath, // Reference to Supabase Storage
        content: sanitizedText, // Sanitized extracted text
        metadata: {
          file_type: "pdf",
          file_path: filePath,
          original_filename: fileName,
          processing_method: "supabase_edge_function",
          extraction_engine: "custom_pdf_parser",
          imported_via: "web_upload",
          text_stats: {
            word_count: wordCount,
            character_count: characterCount,
            has_email: hasEmail,
            has_phone: hasPhone,
            text_preview: UnicodeSanitizer.sanitizeForJSON(sanitizedText.substring(0, 200)),
          },
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
          storage_optimization: "text_only_no_pdf_binary",
        },
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
        processing_status: "completed",
        processing_type: "cv_text_extraction",
        batch_id: null,
        // Note: id field is auto-increment bigint, don't include it
        // Note: embedding field will be handled separately if needed
      };
      
      const { error } = await supabase.from("documents").insert(documentData);
      
      if (error) {
        console.error("Error creating document record:", error);
        AuthService.handleDatabaseError(error, "tạo bản ghi tài liệu");
        throw error;
      }
      
      console.log(
        `✅ Created document record for candidate ${candidateId}, file: ${fileName}`,
      );
      console.log(
        `📊 Text stats: ${wordCount} words, ${characterCount} chars, email: ${hasEmail}, phone: ${hasPhone}`,
      );
    } catch (error) {
      console.error("Error in createDocumentRecord:", error);
      AuthService.handleDatabaseError(error, "tạo bản ghi tài liệu");
      throw error;
    }
  }

  // Generate fallback email from name or filename
  static generateFallbackEmail(fullName: string, fileName: string): string {
    let email = "";

    if (fullName && fullName !== "Unknown Name") {
      // Generate from name
      const nameParts = fullName
        .toLowerCase()
        .split(" ")
        .map((part) => part.replace(/[^\w]/g, ""))
        .filter((part) => part.length > 0);

      if (nameParts.length >= 2) {
        const firstName = nameParts[0];
        const lastName = nameParts[nameParts.length - 1];
        email = `${firstName}.${lastName}@candidate.local`;
      } else if (nameParts.length === 1) {
        email = `${nameParts[0]}.candidate@candidate.local`;
      }
    }

    if (!email) {
      // Generate from filename
      const baseName =
        fileName.substring(0, fileName.lastIndexOf(".")) || fileName;
      const cleanName = baseName.replace(/[^\w\s]/g, "").replace(/\s+/g, ".");
      email = `${cleanName}.${Date.now()}@candidate.local`;
    }

    return email;
  }

  // Export candidates to various formats
  static async exportCandidates(
    candidates: CandidateFormData[],
    format: "csv" | "excel" | "json",
  ): Promise<void> {
    const timestamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:.]/g, "-");
    const fileName = `candidates_export_${timestamp}`;

    if (format === "csv") {
      await this.exportToCSV(candidates, fileName);
    } else if (format === "excel") {
      await this.exportToExcel(candidates, fileName);
    } else if (format === "json") {
      await this.exportToJSON(candidates, fileName);
    }
  }

  private static async exportToCSV(
    candidates: CandidateFormData[],
    fileName: string,
  ): Promise<void> {
    const csvContent = this.convertToCSV(candidates);
    this.downloadFile(csvContent, `${fileName}.csv`, "text/csv");
  }

  private static async exportToExcel(
    candidates: CandidateFormData[],
    fileName: string,
  ): Promise<void> {
    // Simple Excel export using CSV format for now
    const csvContent = this.convertToCSV(candidates);
    this.downloadFile(
      csvContent,
      `${fileName}.xlsx`,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  }

  private static async exportToJSON(
    candidates: CandidateFormData[],
    fileName: string,
  ): Promise<void> {
    const jsonContent = JSON.stringify(candidates, null, 2);
    this.downloadFile(jsonContent, `${fileName}.json`, "application/json");
  }

  private static convertToCSV(candidates: CandidateFormData[]): string {
    if (candidates.length === 0) return "";

    const headers = Object.keys(candidates[0]);
    const csvRows = [
      headers.join(","),
      ...candidates.map((candidate) =>
        headers
          .map((header) => {
            const value = candidate[header];
            return typeof value === "string"
              ? `"${value.replace(/"/g, '""')}"`
              : value;
          })
          .join(","),
      ),
    ];

    return csvRows.join("\n");
  }

  private static downloadFile(
    content: string,
    fileName: string,
    mimeType: string,
  ): void {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}
