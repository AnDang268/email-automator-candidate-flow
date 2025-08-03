import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import {
  FileProcessingService,
  ParsedCandidate,
} from "./fileProcessingService";
import { CandidateFormData, CandidateWithApplication } from "@/types/database";
import { ClientSidePDFParser } from "./clientSidePDFParser";
import { mapToValidCandidateSource } from "./candidateSourceUtils";

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  duplicates: number;
}

export class ImportExportService {
  // Upload file to storage
  static async uploadFile(file: File): Promise<string> {
    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.name}`;

    const { data, error } = await supabase.storage
      .from("candidate-files")
      .upload(fileName, file);

    if (error) throw error;
    return data.path;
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
              // Generate fallback email if needed
              let finalEmail = clientExtracted.email;
              if (!finalEmail || finalEmail.includes("@candidate.local")) {
                finalEmail = this.generateFallbackEmail(
                  clientExtracted.full_name,
                  file.name,
                );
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

            // Final fallback: create basic candidate from filename
            const basicCandidate = this.createBasicCandidateFromFilename(
              file.name,
              filePath,
            );
            candidates = [basicCandidate];
            extractedText = `PDF file: ${file.name} (extraction failed, created from filename)`;

            result.errors.push(
              `PDF processing failed for ${file.name}: ${(clientError as Error).message} (created basic record from filename)`,
            );

            console.log(
              `⚠️ Using fallback candidate from filename for ${file.name}`,
            );
          }
        }
      }

      // --- Insert logic for all modes ---
      for (const candidateData of candidates) {
        try {
          const isPDF = fileExtension === ".pdf";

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

            const { data, error: findError } = await supabase
              .from("candidates")
              .select("id, email, phone")
              .or(emailQuery);

            if (findError) throw findError;
            existingCandidates = data || [];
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
                await this.createDocumentRecord(
                  exactMatch.id,
                  file.name,
                  filePath,
                  extractedText,
                );
              }

              // Check if profile exists
              const { data: existingProfile } = await supabase
                .from("candidate_profiles")
                .select("id")
                .eq("candidate_id", exactMatch.id)
                .single();

              if (!existingProfile) {
                await this.createCandidateProfile(
                  exactMatch.id,
                  candidateData,
                  extractedText,
                );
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
          const newCandidate = await CandidateService.createCandidate({
            full_name: candidateData.full_name,
            email: candidateData.email,
            phone: candidateData.phone || null,
            linkedin_url: candidateData.linkedin_url || null,
            cv_url: isPDF ? filePath : null,
            source: mapToValidCandidateSource(candidateData.source),
            gender: candidateData.gender || null,
          });

          // Create document record for PDFs
          if (isPDF && filePath && extractedText) {
            await this.createDocumentRecord(
              newCandidate.id,
              file.name,
              filePath,
              extractedText,
            );
          }

          // Always create candidate profile
          await this.createCandidateProfile(
            newCandidate.id,
            candidateData,
            extractedText,
          );

          result.success++;
        } catch (error) {
          result.failed++;
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          const candidateName = candidateData?.full_name || "Unknown candidate";
          result.errors.push(
            `Failed to process candidate ${candidateName}: ${errorMessage}`,
          );
        }
      }
      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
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
      const profileData = {
        candidate_id: candidateId,
        // Only fields from ParsedCandidate are available, so set others to null/default
        experience_years: null,
        skills: null,
        education: null,
        certs: null,
        language_skills: null,
        salary_expectation_low: null,
        salary_expectation_high: null,
        career_level: null,
        job_type: null,
        preferred_location: null,
        preferred_industries: null,
        career_objectives: null,
        birthday: null,
        marital_status: null,
        nationality: "Vietnamese",
        cv_summary: extractedText ? extractedText.substring(0, 2000) : null,
        current_position: null,
        current_company: null,
        availability_date: null,
      };
      const { error } = await supabase
        .from("candidate_profiles")
        .insert(profileData);
      if (error) {
        console.error("Error creating candidate profile:", error);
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
      // Calculate text statistics for metadata
      const wordCount = extractedText
        .split(/\s+/)
        .filter((w) => w.length > 0).length;
      const characterCount = extractedText.length;
      const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
        extractedText,
      );
      const hasPhone =
        /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/.test(
          extractedText,
        );
      const documentData = {
        candidate_id: candidateId,
        file_name: fileName,
        file_id: filePath, // Reference to Supabase Storage (for file tracking, not content)
        content: extractedText, // ONLY extracted text, NO raw PDF binary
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
            text_preview: extractedText.substring(0, 200),
          },
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
          storage_optimization: "text_only_no_pdf_binary",
        },
        processing_status: "completed",
        processing_type: "cv_text_extraction",
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
      };
      const { error } = await supabase.from("documents").insert(documentData);
      if (error) {
        console.error("Error creating document record:", error);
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

  // Create basic candidate from filename (for fallback)
  static createBasicCandidateFromFilename(
    fileName: string,
    filePath: string | null,
  ): ParsedCandidate {
    const baseName =
      fileName.substring(0, fileName.lastIndexOf(".")) || fileName;

    // Try different parsing strategies
    let nameParts = baseName
      .split(/[_\-\s]+/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    // If no meaningful parts, use the whole filename
    if (nameParts.length === 0) {
      nameParts = [baseName];
    }

    let fullName = "Unknown Name";
    let phone = "";
    let gender = null;

    // Extract name (first 2-3 parts that look like names)
    const nameWords = nameParts.filter(
      (part) =>
        isNaN(Number(part)) && // Not a number
        part.length > 1 && // More than 1 char
        !/^[mf]$/i.test(part), // Not gender indicator
    );

    if (nameWords.length > 0) {
      fullName = nameWords.slice(0, 3).join(" ");
      // Capitalize each word
      fullName = fullName
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
        )
        .join(" ");
    }

    // Extract phone (look for number sequences)
    const phoneCandidate = nameParts.find((part) =>
      /^\d{8,11}$/.test(part.replace(/[^\d]/g, "")),
    );
    if (phoneCandidate) {
      phone = phoneCandidate.replace(/[^\d]/g, "").substring(0, 11);
    }

    // Extract gender
    const genderCandidate = nameParts.find((part) => /^[mf]$/i.test(part));
    if (genderCandidate) {
      gender = genderCandidate.toLowerCase() === "m" ? "male" : "female";
    }

    // Generate email using the new method
    const email = this.generateFallbackEmail(fullName, fileName);

    return {
      full_name: fullName,
      email,
      phone,
      linkedin_url: null,
      cv_url: filePath,
      source: "file_import_fallback",
      gender,
    };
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
