import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import {
  FileProcessingService,
  ParsedCandidate,
} from "./fileProcessingService";
import { CandidateFormData, CandidateWithApplication } from "@/types/database";
import { ClientSidePDFParser } from "./clientSidePDFParser";
import {
  mapToValidCandidateSource,
  getDefaultImportSource,
} from "./candidateSourceUtils";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { ValidationUtils } from "@/utils/validationUtils";
import { AuthService } from "./authService";
import { sanitizeFilename } from "@/utils/fileNameUtils";
import { VietnameseCVData } from "./vietnameseCVExtractor";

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
      onOCRProgress?: (
        progress: number,
        stage: string,
        confidence?: number,
      ) => void;
    },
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
        throw new Error(
          "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
        );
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

        // Try server-side (Edge Function) first with client-side fallback
        let serverSuccess = false;
        try {
          const pdfResult = await this.processPDFCV(filePath, file);
          if (pdfResult.candidates && pdfResult.candidates.length > 0) {
            candidates = pdfResult.candidates;
            extractedText = pdfResult.extractedText || "";
            serverSuccess = true;
            console.log(`✅ PDF processing successful for ${file.name}`);
          }
        } catch (serverError) {
          console.warn(
            `⚠️ PDF processing failed for ${file.name}:`,
            serverError,
          );
        }

        // If server-side failed, try client-side parsing with OCR support
        if (!serverSuccess) {
          try {
            console.log(
              `🔄 Server-side parsing failed, trying client-side for ${file.name}...`,
            );
            const clientResult =
              await ClientSidePDFParser.processEnhancedPDFFile(file);
            const extractedData = clientResult;
            const clientProcessedResult = {
              candidates: [extractedData],
              extractedText: extractedData.extractedText || "",
            };
            candidates = clientProcessedResult.candidates;
            extractedText = clientProcessedResult.extractedText || "";
            serverSuccess = true;
            console.log(
              `✅ Client-side PDF processing successful for ${file.name}`,
            );
          } catch (clientError) {
            console.error(
              `❌ Client-side PDF processing failed for ${file.name}:`,
              clientError,
            );
            result.failed++;
            result.errors.push(
              `Không thể xử lý file PDF: ${clientError.message}`,
            );
            return result;
          }
        }
      }

      // --- Candidate Data Processing ---
      let validCandidateCount = 0;
      for (const candidateDataOrig of candidates) {
        try {
          const isPDF = fileExtension === ".pdf";
          // Clone to avoid mutating original
          const candidateData = { ...candidateDataOrig };

          // Validate and clean fields: if invalid, set to empty/null, but allow import
          if (!ValidationUtils.isValidEmail(candidateData.email)) {
            result.errors.push(`Email không hợp lệ: ${candidateData.email}`);
            candidateData.email = "";
          }
          if (!ValidationUtils.isValidName(candidateData.full_name)) {
            result.errors.push(`Tên không hợp lệ: ${candidateData.full_name}`);
            candidateData.full_name = "";
          }
          if (
            candidateData.phone &&
            !ValidationUtils.isValidPhone(candidateData.phone)
          ) {
            result.errors.push(
              `Số điện thoại không hợp lệ: ${candidateData.phone}`,
            );
            candidateData.phone = "";
          }

          // If all key fields are empty, skip this row
          if (
            !candidateData.full_name &&
            !candidateData.email &&
            !candidateData.phone
          ) {
            result.failed++;
            result.errors.push(
              "Bỏ qua dòng không có thông tin ứng viên hợp lệ",
            );
            continue;
          }

          validCandidateCount++;

          // Check for existing candidate by email (improved duplicate detection)
          let existingCandidates: Array<{
            id: string;
            email: string;
            phone: string | null;
            full_name: string;
          }> = [];

          if (candidateData.email) {
            try {
              // Use exact email match first to avoid false positives
              const { data: emailMatches, error: emailError } = await supabase
                .from("candidates")
                .select("id, email, phone, full_name")
                .eq("email", candidateData.email);

              if (emailError) {
                console.error("Email duplicate check failed:", emailError);
                result.failed++;
                result.errors.push(
                  `Không thể kiểm tra email trùng lặp cho ${candidateData.email}: ${emailError.message}`,
                );
                continue;
              }

              existingCandidates = emailMatches || [];

              // Also check phone if provided (as secondary check)
              if (candidateData.phone && existingCandidates.length === 0) {
                const { data: phoneMatches, error: phoneError } = await supabase
                  .from("candidates")
                  .select("id, email, phone, full_name")
                  .eq("phone", candidateData.phone);

                if (!phoneError && phoneMatches && phoneMatches.length > 0) {
                  existingCandidates.push(...phoneMatches);
                }
              }
            } catch (error) {
              console.error("Duplicate check failed:", error);
              result.failed++;
              result.errors.push(
                `Lỗi kiểm tra trùng lặp cho ${candidateData.email}: ${error instanceof Error ? error.message : "Lỗi không xác định"}`,
              );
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
                  "tạo bản ghi tài liệu",
                );

                if (!docResult) {
                  console.warn(
                    `Không thể tạo tài liệu cho ứng viên trùng lặp ${exactMatch.id}`,
                  );
                }
              }

              // Check if profile exists
              const profileCheckResult =
                await AuthService.safeDatabaseOperation(async () => {
                  const { data, error } = await supabase
                    .from("candidate_profiles")
                    .select("candidate_id")
                    .eq("candidate_id", exactMatch.id)
                    .maybeSingle();

                  if (error) throw error;
                  return data;
                }, "kiểm tra hồ sơ ứng viên");

              if (!profileCheckResult) {
                // Create profile if missing
                await this.createCandidateProfile(
                  exactMatch.id,
                  candidateData,
                  extractedText,
                );
              }

              result.duplicates++;
              result.errors.push(
                `Trùng lặp email: ${candidateData.email} (đã tồn tại: ${exactMatch.full_name})`,
              );
              continue;
            }
          }

          // Insert new candidate with enhanced error handling
          let newCandidate;
          try {
            // Validate and map source before creating
            const validSource = candidateData.source
              ? await mapToValidCandidateSource(candidateData.source, "OTHER")
              : await getDefaultImportSource();

            console.log(
              `📝 Creating candidate: ${candidateData.full_name} with source: ${candidateData.source} → ${validSource}`,
            );

            newCandidate = await CandidateService.createCandidate({
              full_name: candidateData.full_name,
              email: candidateData.email,
              phone: candidateData.phone || null,
              linkedin_url: candidateData.linkedin_url || null,
              cv_url: candidateData.cv_url || null,
              source: validSource,
              gender: candidateData.gender || null,
              // Note: address field added to database but not in current type definition
            });
          } catch (createError) {
            console.error("Failed to create candidate:", createError);

            // Check if it's a duplicate email error that wasn't caught earlier
            if (
              createError instanceof Error &&
              createError.message.includes("đã tồn tại")
            ) {
              result.duplicates++;
              result.errors.push(createError.message);
            } else {
              console.error("Detailed create error:", {
                error: createError,
                errorMessage:
                  createError instanceof Error
                    ? createError.message
                    : "Unknown",
                errorCode: createError?.code,
                candidateData: {
                  full_name: candidateData.full_name,
                  email: candidateData.email,
                  source: candidateData.source,
                },
              });

              result.failed++;
              const errorMsg =
                createError instanceof Error
                  ? createError.message
                  : String(createError);
              result.errors.push(
                `Không thể tạo ứng viên ${candidateData.full_name} (${candidateData.email}): ${errorMsg}`,
              );
            }
            continue;
          }

          // Create candidate profile
          await this.createCandidateProfile(
            newCandidate.id,
            candidateData,
            extractedText,
          );

          // Create document record if PDF
          if (isPDF && filePath && extractedText) {
            await this.createDocumentRecord(
              newCandidate.id,
              file.name,
              filePath,
              extractedText,
            );
          }

          // Create application if status is provided and not PENDING
          if (candidateData.status && candidateData.status !== "PENDING") {
            await this.createApplication(newCandidate.id, candidateData);
          }

          result.success++;
        } catch (error) {
          console.error("Error importing candidate:", error);
          result.failed++;
          result.errors.push(
            error instanceof Error ? error.message : String(error),
          );
        }
      }
      // If no valid candidates at all, block import
      if (validCandidateCount === 0) {
        throw new Error(
          "Không nhập được ứng viên nào: File không có dòng hợp lệ.",
        );
      }
      return result;
    } catch (error) {
      // Use AuthService to handle the error properly
      AuthService.handleDatabaseError(error, "import candidates");

      const errorMessage =
        error instanceof Error ? error.message : String(error);
      result.failed++;
      result.errors.push(`Import failed: ${errorMessage}`);
      return result;
    }
  }

  // Process PDF CV using edge function with fallback to client-side parsing
  static async processPDFCV(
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

  // Create candidate profile from parsed PDF data
  static async createCandidateProfile(
    candidateId: string,
    candidateData: ParsedCandidate,
    extractedText: string | null,
  ) {
    try {
      console.log(`🔧 Creating candidate profile for: ${candidateId}`);

      // ENHANCED: Sanitize and validate extracted text
      let sanitizedSummary = null;
      if (extractedText) {
        const sanitizedText =
          UnicodeSanitizer.sanitizeExtractedText(extractedText);
        const contentValidation = ValidationUtils.isValidContent(
          sanitizedText,
          false,
        );

        if (contentValidation.isValid) {
          sanitizedSummary = sanitizedText.substring(0, 2000);
          console.log(
            `✅ Valid CV summary created (${sanitizedSummary.length} chars)`,
          );
        } else {
          console.warn(
            "Invalid extracted text for profile:",
            contentValidation.errors,
          );
          // Use a minimal summary instead of invalid content
          sanitizedSummary = `CV từ file: ${candidateData.full_name || "Unknown"}`;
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

      // ENHANCED: Validate profile data before insertion
      const validation = ValidationUtils.validateCandidateProfile(profileData);
      if (!validation.isValid) {
        console.warn("⚠️ Profile validation warnings:", validation.errors);
        // Continue with warnings but log them
      }

      // ENHANCED: Apply Unicode sanitization to the entire profile
      const sanitizedProfileData =
        UnicodeSanitizer.sanitizeCandidateData(profileData);

      console.log(`📝 Inserting profile data:`, {
        candidate_id: candidateId,
        cv_summary_length: sanitizedSummary?.length || 0,
        nationality: sanitizedProfileData.nationality,
      });

      const { error } = await supabase
        .from("candidate_profiles")
        .insert(sanitizedProfileData);

      if (error) {
        console.error("❌ Error creating candidate profile:", error);

        // ENHANCED: Provide more specific error information
        if (error.code === "23505") {
          // Unique constraint violation
          console.error("Profile already exists for candidate:", candidateId);
          return; // Don't throw, just return - profile already exists
        }

        if (error.message?.includes("invalid input syntax")) {
          console.error("Invalid data format in profile:", error.message);
        }

        AuthService.handleDatabaseError(error, "tạo hồ sơ ứng viên");
        throw error;
      }

      console.log(`✅ Created candidate profile for ${candidateId}`);
    } catch (error) {
      console.error("💥 Error in createCandidateProfile:", error);

      // ENHANCED: Log detailed error context
      if (error instanceof Error) {
        console.error("Error details:", {
          message: error.message,
          candidateId,
          candidateName: candidateData?.full_name,
          extractedTextLength: extractedText?.length || 0,
        });
      }

      throw error;
    }
  }

  // Create document record - ENHANCED for Unicode handling
  static async createDocumentRecord(
    candidateId: string,
    fileName: string,
    filePath: string,
    extractedText: string,
  ) {
    try {
      console.log(`📄 Creating document record for candidate: ${candidateId}`);

      // ENHANCED: Sanitize extracted text for safe database storage
      const sanitizedText =
        UnicodeSanitizer.sanitizeExtractedText(extractedText);

      // ENHANCED: Validate content before storage
      const contentValidation = ValidationUtils.isValidContent(
        sanitizedText,
        false,
      );
      if (!contentValidation.isValid) {
        console.warn(
          "⚠️ Document content validation issues:",
          contentValidation.errors,
        );
        // Continue but log the issues
      }

      // ENHANCED: Limit document content size
      let finalContent = sanitizedText;
      if (finalContent.length > 100000) {
        // 100KB limit
        finalContent =
          finalContent.substring(0, 100000) +
          "\n\n[CONTENT TRUNCATED DUE TO SIZE]";
        console.warn("⚠️ Document content truncated due to size");
      }

      // Calculate text statistics for metadata using sanitized text
      const wordCount = finalContent
        .split(/\s+/)
        .filter((w) => w.length > 0).length;
      const characterCount = finalContent.length;
      const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
        finalContent,
      );
      const hasPhone =
        /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/.test(
          finalContent,
        );

      // ENHANCED: Sanitize metadata text preview
      const textPreview = UnicodeSanitizer.sanitizeForJSON(
        finalContent.substring(0, 200),
      );

      const documentData = {
        candidate_id: candidateId,
        file_name: fileName,
        file_id: filePath, // Reference to Supabase Storage
        content: finalContent, // Enhanced sanitized extracted text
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
            text_preview: textPreview,
          },
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
          storage_optimization: "text_only_no_pdf_binary",
          unicode_sanitized: true, // NEW: Flag indicating Unicode sanitization
          content_validation: {
            passed: contentValidation.isValid,
            issues: contentValidation.errors,
          },
        },
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
        processing_status: "completed",
        processing_type: "cv_text_extraction",
        batch_id: null,
        // Note: id field is auto-increment bigint, don't include it
        // Note: embedding field will be handled separately if needed
      };

      // ENHANCED: Test JSON serialization before insert
      try {
        JSON.stringify(documentData);
        console.log("✅ Document data JSON serialization test passed");
      } catch (jsonError) {
        console.error("❌ Document data JSON serialization failed:", jsonError);
        // Fallback: Use minimal metadata
        documentData.metadata = {
          file_type: "pdf",
          processing_method: "enhanced_with_fallback",
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
        } as Record<string, unknown>;
      }

      console.log(
        `📊 Document stats: ${wordCount} words, ${characterCount} chars`,
      );

      const { error } = await supabase.from("documents").insert(documentData);

      if (error) {
        console.error("❌ Error creating document record:", error);

        // ENHANCED: Specific error handling
        if (error.message?.includes("invalid input syntax")) {
          console.error("Invalid Unicode characters in document data");
        }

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
      console.error("💥 Error in createDocumentRecord:", error);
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
    const csvContent = "\uFEFF" + this.convertToCSV(candidates);
    this.downloadFile(csvContent, `${fileName}.csv`, "text/csv;charset=utf-8;");
  }

  private static async exportToExcel(
    candidates: CandidateFormData[],
    fileName: string,
  ): Promise<void> {
    // Simple Excel export using CSV format for now
    const csvContent = "\uFEFF" + this.convertToCSV(candidates);
    this.downloadFile(
      csvContent,
      `${fileName}.xlsx`,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8;",
    );
  }

  private static async exportToJSON(
    candidates: CandidateFormData[],
    fileName: string,
  ): Promise<void> {
    const jsonContent = JSON.stringify(candidates, null, 2);
    this.downloadFile(jsonContent, `${fileName}.json`, "application/json");
  }

  // Export employees
  static async exportEmployees(
    employees: any[],
    fileName: string = "danh_sach_nhan_vien",
  ): Promise<void> {
    const timestamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:.]/g, "-");

    // Format data for export
    const exportData = employees.map((emp) => ({
      "Mã NV": emp.employee_code || "",
      "Họ và tên": emp.full_name,
      Email: emp.email,
      "Điện thoại": emp.phone || "",
      "Bộ phận": emp.department || "",
      "Chức vụ": emp.position || "",
      "Vị trí": emp.office_location || "",
      Team: emp.team || "",
      "Ngày vào làm": emp.hire_date
        ? new Date(emp.hire_date).toLocaleDateString("vi-VN")
        : "",
      "Trạng thái": this.getEmployeeStatusLabel(emp.employment_status),
      "Ngày tạo": new Date(emp.created_at).toLocaleDateString("vi-VN"),
    }));

    await this.exportToCSV(exportData as any, `${fileName}_${timestamp}`);
  }

  private static getEmployeeStatusLabel(status: string): string {
    const statusMap: Record<string, string> = {
      ACTIVE: "Đang làm việc",
      INACTIVE: "Nghỉ việc",
      ON_LEAVE: "Nghỉ phép",
      TERMINATED: "Đã sa thải",
    };
    return statusMap[status] || status;
  }

  private static convertToCSV(candidates: any[]): string {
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
    // Sanitize filename to prevent XSS
    const sanitizedFileName = sanitizeFilename(fileName);

    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sanitizedFileName;
    link.style.display = "none"; // Hide the link element
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  // Create application for imported candidate with status
  static async createApplication(
    candidateId: string,
    candidateData: ParsedCandidate,
  ) {
    try {
      const validStatuses = ["PENDING", "INTERVIEW", "ACCEPT", "REJECT"];
      const status = candidateData.status?.toUpperCase();

      if (!status || !validStatuses.includes(status)) {
        console.warn(
          `Invalid status: ${candidateData.status}, skipping application creation`,
        );
        return;
      }

      console.log(
        `📝 Creating application for candidate ${candidateId} with status ${status}`,
      );

      const applicationData = {
        candidate_id: candidateId,
        status: status as "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT",
        position: candidateData.position || "Vị trí chưa xác định",
        department: "HR Department", // Default department
        priority: "NORMAL" as const,
        hr_handler: "HR Team", // Default handler
        notes: "Tạo từ import file",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("applications")
        .insert(applicationData)
        .select()
        .single();

      if (error) {
        console.error("Error creating application:", error);
        console.warn(
          `⚠️ Failed to create application for candidate ${candidateId}: ${error.message}`,
        );
        return; // Don't throw, just return to continue import
      }

      console.log(
        `✅ Application created successfully for candidate ${candidateId}`,
      );
      return data;
    } catch (error) {
      console.error("Error in createApplication:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.warn(
        `⚠️ Application creation failed for candidate ${candidateId}: ${errorMessage}`,
      );
      // Don't throw error to avoid failing the entire import
      // Just log the error and continue
    }
  }

  // Import candidate from VietnameseCVData (for preview dialog)
  static async importCandidateFromData(
    cvData: VietnameseCVData,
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
        throw new Error(
          "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
        );
      }

      // Convert VietnameseCVData to candidate format
      const candidateData = {
        full_name: cvData.full_name,
        email: cvData.email || null, // Use null instead of empty string
        phone: cvData.phone || null, // Use null instead of empty string
        address: cvData.address || "",
        source: await getDefaultImportSource(),
      };

      // Create the candidate
      const candidateResult =
        await CandidateService.createCandidate(candidateData);

      if (!candidateResult.success || !candidateResult.data) {
        throw new Error(candidateResult.error || "Failed to create candidate");
      }

      const candidateId = candidateResult.data.id;

      // Create candidate profile with better error handling
      try {
        await this.createCandidateProfile(
          candidateId,
          cvData,
          cvData.extractedText || "",
        );
        console.log(
          "✅ Candidate profile created successfully for:",
          candidateId,
        );
      } catch (profileError) {
        console.warn(
          "⚠️ Profile creation failed but candidate exists:",
          profileError,
        );
        // Don't fail the entire import if profile creation fails
        // The candidate record is already created successfully
      }

      result.success = 1;

      return result;
    } catch (error) {
      console.error("❌ Error importing candidate from data:", error);
      result.failed = 1;
      result.errors.push(
        error instanceof Error ? error.message : "Unknown error",
      );
      return result;
    }
  }
}
