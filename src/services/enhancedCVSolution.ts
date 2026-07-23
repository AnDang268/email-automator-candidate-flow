/**
 * 🚀 ENHANCED CV EXTRACTION SOLUTION
 *
 * Giải pháp toàn diện cho việc trích xuất và lưu trữ CV tiếng Việt và tiếng Anh
 * Xử lý các vấn đề:
 * - PDF bị corrupt với binary data
 * - Text cleaning không hiệu quả
 * - Validation không chính xác cho Vietnamese content
 * - Database storage optimization
 */

import { supabase } from "@/integrations/supabase/client";
import { JSONPDFExtractor } from "./jsonPDFExtractor";
import { EnhancedPDFTextExtractor } from "./enhancedPDFTextExtractor";
import {
  VietnameseCVExtractor,
  VietnameseCVData,
} from "./vietnameseCVExtractor";
import { FixedVietnameseCVExtractor } from "./fixedVietnameseCVExtractor";
import { UniversalCVExtractor } from "./universalCVExtractor";
import { OCRService } from "./ocrService";
import PDFProcessingConfig from "@/utils/pdfProcessingConfig";
import { ValidationUtils } from "@/utils/validationUtils";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";

export interface EnhancedCVData extends VietnameseCVData {
  // Extended fields for better storage
  language: "vietnamese" | "english" | "mixed";
  source_file: string;
  extraction_method: string;
  extraction_confidence: number;
  processing_notes: string[];
  data_quality_score: number;
  // Structured fields for better search
  parsed_skills: string[];
  parsed_experience_years?: number;
  parsed_education_level?: string;
  // File metadata
  file_size: number;
  file_last_modified: Date;
  processing_duration: number;
}

export interface CVExtractionResult {
  success: boolean;
  data?: EnhancedCVData;
  errors: string[];
  warnings: string[];
  processing_stats: {
    total_time: number;
    extraction_method: string;
    confidence: number;
    file_info: {
      size: number;
      name: string;
      type: string;
    };
  };
}

export class EnhancedCVSolution {
  /**
   * 🎯 MAIN EXTRACTION WORKFLOW
   * Quy trình xử lý CV hoàn chỉnh với error handling và optimization
   */
  static async extractAndStoreCV(file: File): Promise<CVExtractionResult> {
    const startTime = Date.now();
    const result: CVExtractionResult = {
      success: false,
      errors: [],
      warnings: [],
      processing_stats: {
        total_time: 0,
        extraction_method: "none",
        confidence: 0,
        file_info: {
          size: file.size,
          name: file.name,
          type: file.type,
        },
      },
    };

    try {
      console.log(`🚀 Starting enhanced CV extraction for: ${file.name}`);

      // STEP 1: File validation
      const fileValidation = PDFProcessingConfig.validateFile(file);
      if (!fileValidation.isValid) {
        result.errors.push(fileValidation.error!);
        return result;
      }

      // STEP 2: Multi-stage extraction with fallbacks
      const extractionResult = await this.performMultiStageExtraction(file);

      if (!extractionResult.success) {
        result.errors = extractionResult.errors;
        result.warnings = extractionResult.warnings;
        return result;
      }

      // STEP 3: Enhanced data processing and validation
      const enhancedData = await this.enhanceExtractedData(
        extractionResult.data!,
        file,
        extractionResult.processing_stats,
      );

      // STEP 4: Database storage with optimization
      const storageResult = await this.storeEnhancedCV(enhancedData, file);

      if (!storageResult.success) {
        result.errors.push(storageResult.error || "Database storage failed");
        return result;
      }

      // STEP 5: Success response
      result.success = true;
      result.data = enhancedData;
      result.processing_stats = {
        ...extractionResult.processing_stats,
        total_time: Date.now() - startTime,
      };

      console.log(
        `✅ CV extraction completed successfully in ${result.processing_stats.total_time}ms`,
      );
      return result;
    } catch (error) {
      result.errors.push(`Unexpected error: ${error.message}`);
      result.processing_stats.total_time = Date.now() - startTime;
      console.error("❌ CV extraction failed:", error);
      return result;
    }
  }

  /**
   * 🔄 MULTI-STAGE EXTRACTION
   * Thử nhiều phương pháp extraction theo thứ tự ưu tiên - JSON FIRST!
   */
  private static async performMultiStageExtraction(
    file: File,
  ): Promise<CVExtractionResult> {
    const extractionMethods = [
      {
        name: "json-pdf-extraction",
        priority: 1,
        method: () => this.tryJSONPDFExtraction(file),
      },
      {
        name: "enhanced-pdf-extraction",
        priority: 2,
        method: () => this.tryEnhancedPDFExtraction(file),
      },
      {
        name: "ocr-fallback",
        priority: 3,
        method: () => this.tryOCRExtraction(file),
      },
      {
        name: "legacy-extraction",
        priority: 4,
        method: () => this.tryLegacyExtraction(file),
      },
    ];

    for (const { name, method, priority } of extractionMethods) {
      try {
        console.log(`🔍 Trying extraction method ${priority}: ${name}`);
        const result = await method();

        if (result.success && result.data) {
          console.log(
            `✅ Successful extraction with: ${name} (priority ${priority})`,
          );
          result.processing_stats.extraction_method = name;
          return result;
        } else {
          console.log(`⚠️ Method ${name} failed:`, result.errors);
        }
      } catch (error) {
        console.warn(`❌ Method ${name} threw error:`, error.message);
      }
    }

    return {
      success: false,
      errors: ["All extraction methods failed"],
      warnings: [
        "Consider using a higher quality PDF or converting to text format",
      ],
      processing_stats: {
        total_time: 0,
        extraction_method: "none",
        confidence: 0,
        file_info: { size: file.size, name: file.name, type: file.type },
      },
    };
  }

  /**
   * 🎯 JSON PDF Extraction (PRIORITY #1)
   * Sử dụng PDF.js để extract trực tiếp JSON data - hiệu quả nhất
   */
  private static async tryJSONPDFExtraction(
    file: File,
  ): Promise<CVExtractionResult> {
    try {
      console.log(`🚀 Using JSON PDF extractor for: ${file.name}`);

      const extractionResult = await JSONPDFExtractor.extractCVFromJSON(file);

      if (!extractionResult.success || !extractionResult.cvData) {
        return {
          success: false,
          errors: extractionResult.errors || ["JSON extraction failed"],
          warnings: ["JSON extraction failed, will try binary methods"],
          processing_stats: {
            total_time: 0,
            extraction_method: "json-pdf-failed",
            confidence: 0,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      console.log(`✅ JSON PDF extraction successful:`, {
        method: extractionResult.jsonResult?.extraction_method || "json",
        confidence: extractionResult.jsonResult?.confidence || 0.8,
        textLength:
          extractionResult.jsonResult?.metadata.cleanedCharacters || 0,
        candidate: extractionResult.cvData.full_name,
      });

      return {
        success: true,
        data: extractionResult.cvData,
        errors: [],
        warnings: [],
        processing_stats: {
          total_time: 0,
          extraction_method: "json-pdf",
          confidence: extractionResult.jsonResult?.confidence || 0.8,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    } catch (error) {
      console.warn("⚠️ JSON PDF extraction failed:", error.message);

      return {
        success: false,
        errors: [`JSON PDF extraction failed: ${error.message}`],
        warnings: ["Will fallback to binary extraction methods"],
        processing_stats: {
          total_time: 0,
          extraction_method: "json-pdf-error",
          confidence: 0,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    }
  }

  /**
   * 🚀 Enhanced PDF Extraction (PRIORITY #2)
   * Fallback binary extraction method
   */
  private static async tryEnhancedPDFExtraction(
    file: File,
  ): Promise<CVExtractionResult> {
    try {
      const extractionResult =
        await EnhancedPDFTextExtractor.extractCleanText(file);

      if (!extractionResult || extractionResult.text.length < 50) {
        return {
          success: false,
          errors: ["Enhanced extraction produced insufficient text"],
          warnings: [],
          processing_stats: {
            total_time: 0,
            extraction_method: "enhanced-pdf",
            confidence: extractionResult?.confidence || 0,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      // Apply FIXED Vietnamese CV extraction
      const cvData = UniversalCVExtractor.extractCandidateInfo(
        extractionResult.text,
        file.name,
      );

      if (!cvData || (!cvData.full_name && !cvData.email)) {
        return {
          success: false,
          errors: ["Could not extract candidate information"],
          warnings: ["PDF text was extracted but no candidate data found"],
          processing_stats: {
            total_time: 0,
            extraction_method: "enhanced-pdf",
            confidence: extractionResult.confidence,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      return {
        success: true,
        data: cvData,
        errors: [],
        warnings: [],
        processing_stats: {
          total_time: 0,
          extraction_method: "enhanced-pdf",
          confidence: extractionResult.confidence,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    } catch (error) {
      return {
        success: false,
        errors: [`Enhanced PDF extraction failed: ${error.message}`],
        warnings: [],
        processing_stats: {
          total_time: 0,
          extraction_method: "enhanced-pdf",
          confidence: 0,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    }
  }

  /**
   * 🖼️ OCR Extraction Fallback
   */
  private static async tryOCRExtraction(
    file: File,
  ): Promise<CVExtractionResult> {
    try {
      const ocrService = OCRService.getInstance();
      const ocrResult = await ocrService.processImageBasedPDF(file);

      if (!ocrResult || ocrResult.text.length < 30) {
        return {
          success: false,
          errors: ["OCR produced insufficient text"],
          warnings: ["PDF may be image-based with poor quality"],
          processing_stats: {
            total_time: 0,
            extraction_method: "ocr",
            confidence: ocrResult?.confidence || 0,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      const cvData = UniversalCVExtractor.extractCandidateInfo(
        ocrResult.text,
        file.name,
      );

      if (!cvData || (!cvData.full_name && !cvData.email)) {
        return {
          success: false,
          errors: ["OCR successful but no candidate data found"],
          warnings: ["Consider manual data entry for this CV"],
          processing_stats: {
            total_time: 0,
            extraction_method: "ocr",
            confidence: ocrResult.confidence,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      return {
        success: true,
        data: cvData,
        errors: [],
        warnings: ["Used OCR processing - please verify extracted data"],
        processing_stats: {
          total_time: 0,
          extraction_method: "ocr",
          confidence: ocrResult.confidence,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    } catch (error) {
      return {
        success: false,
        errors: [`OCR extraction failed: ${error.message}`],
        warnings: [],
        processing_stats: {
          total_time: 0,
          extraction_method: "ocr",
          confidence: 0,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    }
  }

  /**
   * 🔄 Legacy Extraction
   */
  private static async tryLegacyExtraction(
    file: File,
  ): Promise<CVExtractionResult> {
    try {
      // Use universal filename-based extraction as last resort
      const filenameResult = UniversalCVExtractor.extractCandidateInfo(
        "",
        file.name,
      );

      if (filenameResult && filenameResult.full_name) {
        return {
          success: true,
          data: {
            ...filenameResult,
            extractedText: `Filename-based extraction: ${file.name}`,
          },
          errors: [],
          warnings: [
            "Used filename-based extraction only",
            "Please verify all extracted data manually",
          ],
          processing_stats: {
            total_time: 0,
            extraction_method: "filename",
            confidence: 0.3,
            file_info: { size: file.size, name: file.name, type: file.type },
          },
        };
      }

      return {
        success: false,
        errors: ["All extraction methods failed including filename fallback"],
        warnings: ["Consider manual data entry"],
        processing_stats: {
          total_time: 0,
          extraction_method: "failed",
          confidence: 0,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    } catch (error) {
      return {
        success: false,
        errors: [`Legacy extraction failed: ${error.message}`],
        warnings: [],
        processing_stats: {
          total_time: 0,
          extraction_method: "failed",
          confidence: 0,
          file_info: { size: file.size, name: file.name, type: file.type },
        },
      };
    }
  }

  /**
   * ⚡ ENHANCE EXTRACTED DATA
   * Cải thiện và validate dữ liệu đã trích xuất
   */
  private static async enhanceExtractedData(
    cvData: VietnameseCVData,
    file: File,
    processingStats: { extractionTime?: number; [key: string]: unknown },
  ): Promise<EnhancedCVData> {
    console.log("🔧 Enhancing extracted CV data...");

    // Language detection
    const language = this.detectCVLanguage(
      cvData.extractedText,
      cvData.full_name,
    );

    // Data quality scoring
    const dataQualityScore = this.calculateDataQuality(cvData);

    // Skills parsing
    const parsedSkills = this.parseSkills(cvData.skills || "");

    // Experience years extraction
    const experienceYears = this.extractExperienceYears(
      cvData.experience || "",
    );

    // Education level detection
    const educationLevel = this.detectEducationLevel(cvData.education || "");

    // Clean and validate all text fields
    const cleanedData = {
      full_name: UnicodeSanitizer.sanitizeVietnameseText(cvData.full_name),
      email: cvData.email?.toLowerCase().trim() || "",
      phone: this.normalizePhone(cvData.phone || ""),
      address: cvData.address
        ? UnicodeSanitizer.sanitizeVietnameseText(cvData.address)
        : undefined,
      linkedin_url: cvData.linkedin_url,
      gender: cvData.gender,
      skills: cvData.skills
        ? UnicodeSanitizer.sanitizeVietnameseText(cvData.skills)
        : undefined,
      experience: cvData.experience
        ? UnicodeSanitizer.sanitizeVietnameseText(cvData.experience)
        : undefined,
      education: cvData.education
        ? UnicodeSanitizer.sanitizeVietnameseText(cvData.education)
        : undefined,
      extractedText: UnicodeSanitizer.sanitizeVietnameseText(
        cvData.extractedText,
      ),
    };

    const enhancedData: EnhancedCVData = {
      ...cleanedData,
      // Enhanced fields
      language,
      source_file: file.name,
      extraction_method: processingStats.extraction_method,
      extraction_confidence: processingStats.confidence,
      processing_notes: [],
      data_quality_score: dataQualityScore,
      // Structured fields
      parsed_skills: parsedSkills,
      parsed_experience_years: experienceYears,
      parsed_education_level: educationLevel,
      // File metadata
      file_size: file.size,
      file_last_modified: new Date(file.lastModified),
      processing_duration: processingStats.total_time || 0,
    };

    console.log("✅ Data enhancement completed:", {
      language,
      qualityScore: dataQualityScore,
      skillsCount: parsedSkills.length,
      experienceYears,
      educationLevel,
    });

    return enhancedData;
  }

  /**
   * 💾 STORE ENHANCED CV
   * Lưu trữ CV vào database với optimization
   */
  private static async storeEnhancedCV(
    enhancedData: EnhancedCVData,
    file: File,
  ): Promise<{ success: boolean; error?: string; candidateId?: string }> {
    try {
      console.log("💾 Storing enhanced CV data...");

      // Check for duplicates first
      const existingCandidate = await this.checkForDuplicates(enhancedData);

      if (existingCandidate) {
        console.log("⚠️ Duplicate candidate detected:", existingCandidate.id);
        return {
          success: false,
          error: `Candidate already exists: ${existingCandidate.full_name} (${existingCandidate.email})`,
        };
      }

      // Upload CV file to Supabase storage
      const { data: fileUpload, error: fileError } = await supabase.storage
        .from("candidate-cvs")
        .upload(`${Date.now()}_${file.name}`, file);

      if (fileError) {
        console.error("File upload error:", fileError);
        return {
          success: false,
          error: `File upload failed: ${fileError.message}`,
        };
      }

      // Get public URL for the uploaded file
      const { data: urlData } = supabase.storage
        .from("candidate-cvs")
        .getPublicUrl(fileUpload.path);

      // Get default source
      const defaultSource = await this.getDefaultImportSource();

      // Insert candidate data with correct schema fields
      const { data: candidateData, error: candidateError } = await supabase
        .from("candidates")
        .insert({
          full_name: enhancedData.full_name,
          email: enhancedData.email,
          phone: enhancedData.phone,
          cv_url: urlData.publicUrl,
          linkedin_url: enhancedData.linkedin_url,
          gender: enhancedData.gender,
          source: defaultSource,
        })
        .select()
        .single();

      if (candidateError) {
        console.error("Candidate insert error:", candidateError);

        // Cleanup uploaded file if candidate creation fails
        await supabase.storage.from("candidate-cvs").remove([fileUpload.path]);

        return {
          success: false,
          error: `Database insert failed: ${candidateError.message}`,
        };
      }

      // Prepare profile data with correct schema mapping
      const profileData: any = {
        candidate_id: candidateData.id,
        experience_years: enhancedData.parsed_experience_years || 0,
      };

      // Add skills if available (TEXT field)
      if (enhancedData.skills) {
        profileData.skills = enhancedData.skills;
      }

      // Add education if available (JSONB field - parse string to JSON if needed)
      if (enhancedData.education) {
        try {
          // If education is a string, try to convert it to a structured format
          if (typeof enhancedData.education === "string") {
            profileData.education = [{ description: enhancedData.education }];
          } else {
            profileData.education = enhancedData.education;
          }
        } catch (e) {
          console.warn("Failed to parse education data:", e);
          profileData.education = [
            { description: String(enhancedData.education) },
          ];
        }
      }

      // Add language skills if available (should be JSONB)
      if (enhancedData.language) {
        profileData.language_skills = { primary: enhancedData.language };
      }

      // Add certifications if available
      if (enhancedData.parsed_skills && enhancedData.parsed_skills.length > 0) {
        profileData.technical_skills = { skills: enhancedData.parsed_skills };
      }

      // Store extended data in candidate_profiles table
      const { error: profileError } = await supabase
        .from("candidate_profiles")
        .insert(profileData);

      if (profileError) {
        console.warn("Profile insert warning:", profileError);
        // Don't fail the whole process if profile insert fails
      }

      console.log("✅ CV stored successfully:", candidateData.id);
      return { success: true, candidateId: candidateData.id };
    } catch (error) {
      console.error("Storage error:", error);
      return { success: false, error: `Storage failed: ${error.message}` };
    }
  }

  private static async getDefaultImportSource(): Promise<string> {
    try {
      const { data, error } = await supabase
        .from("candidate_sources")
        .select("id")
        .eq("name", "CV_IMPORT")
        .maybeSingle();

      if (error || !data) {
        // Return a default value if source not found
        return "CV_IMPORT";
      }

      return data.id;
    } catch (error) {
      console.warn("Failed to get default import source:", error);
      return "CV_IMPORT";
    }
  }

  // HELPER METHODS

  private static detectCVLanguage(
    text: string,
    name: string,
  ): "vietnamese" | "english" | "mixed" {
    const vietnameseChars = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
      ) || []
    ).length;
    const totalChars = text.length;

    const vietnameseRatio = vietnameseChars / totalChars;

    if (vietnameseRatio > 0.05) return "mixed";
    if (vietnameseRatio > 0.02) return "vietnamese";
    return "english";
  }

  private static calculateDataQuality(cvData: VietnameseCVData): number {
    let score = 0;

    // Essential fields
    if (cvData.full_name && cvData.full_name !== "Unknown Candidate")
      score += 30;
    if (cvData.email && ValidationUtils.isValidEmail(cvData.email)) score += 25;
    if (cvData.phone) score += 20;

    // Optional but valuable fields
    if (cvData.address && cvData.address.length > 10) score += 5;
    if (cvData.linkedin_url) score += 5;
    if (cvData.skills && cvData.skills.length > 50) score += 5;
    if (cvData.experience && cvData.experience.length > 50) score += 5;
    if (cvData.education && cvData.education.length > 20) score += 5;

    return Math.min(score, 100);
  }

  private static parseSkills(skillsText: string): string[] {
    if (!skillsText) return [];

    const skills = skillsText
      .split(/[,;.\n]/)
      .map((skill) => skill.trim())
      .filter((skill) => skill.length > 2 && skill.length < 50)
      .slice(0, 20); // Limit to prevent spam

    return skills;
  }

  private static extractExperienceYears(
    experienceText: string,
  ): number | undefined {
    if (!experienceText) return undefined;

    const yearPatterns = [
      /(\d+)\s*năm/gi,
      /(\d+)\s*years?/gi,
      /(\d+)\s*yrs?/gi,
    ];

    for (const pattern of yearPatterns) {
      const match = experienceText.match(pattern);
      if (match) {
        const years = parseInt(match[1]);
        if (years >= 0 && years <= 50) return years;
      }
    }

    return undefined;
  }

  private static detectEducationLevel(
    educationText: string,
  ): string | undefined {
    if (!educationText) return undefined;

    const lowerText = educationText.toLowerCase();

    if (lowerText.includes("phd") || lowerText.includes("tiến sĩ"))
      return "PhD";
    if (lowerText.includes("master") || lowerText.includes("thạc sĩ"))
      return "Master";
    if (
      lowerText.includes("bachelor") ||
      lowerText.includes("cử nhân") ||
      lowerText.includes("đại học")
    )
      return "Bachelor";
    if (lowerText.includes("college") || lowerText.includes("cao đẳng"))
      return "College";
    if (lowerText.includes("high school") || lowerText.includes("trung học"))
      return "High School";

    return undefined;
  }

  private static normalizePhone(phone: string): string {
    if (!phone) return "";

    // Clean and normalize Vietnamese phone numbers
    let normalized = phone.replace(/[^\d+]/g, "");

    if (normalized.startsWith("84") && !normalized.startsWith("+84")) {
      normalized = "+84" + normalized.slice(2);
    } else if (normalized.startsWith("0")) {
      normalized = "+84" + normalized.slice(1);
    }

    return normalized;
  }

  /**
   * Check for duplicate candidates using EXACT matching only
   * Fixed: Removed fuzzy name matching to prevent false positives
   * - "Nguyễn Văn A" no longer matches "Nguyễn Văn Anh"
   * - Uses exact email, exact name, and exact phone matching
   */
  private static async checkForDuplicates(cvData: EnhancedCVData) {
    console.log("🔍 Checking for duplicates (exact match only)...", {
      name: cvData.full_name,
      email: cvData.email,
      phone: cvData.phone,
    });

    // STEP 1: Exact email match (highest priority)
    if (cvData.email && cvData.email.includes("@")) {
      const { data: emailMatch, error: emailError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .eq("email", cvData.email.toLowerCase())
        .limit(1);

      if (!emailError && emailMatch && emailMatch.length > 0) {
        console.log("✅ Found duplicate by email:", emailMatch[0]);
        return emailMatch[0];
      }
    }

    // STEP 2: Exact name match (case-insensitive, but EXACT)
    if (cvData.full_name && cvData.full_name !== "Unknown Candidate") {
      const { data: exactNameMatch, error: nameError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .ilike("full_name", cvData.full_name) // Exact match, not fuzzy
        .limit(1);

      if (!nameError && exactNameMatch && exactNameMatch.length > 0) {
        console.log("✅ Found duplicate by exact name:", exactNameMatch[0]);
        return exactNameMatch[0];
      }
    }

    // STEP 3: Exact phone match
    if (cvData.phone && cvData.phone.length >= 10) {
      const { data: phoneMatch, error: phoneError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .eq("phone", cvData.phone)
        .limit(1);

      if (!phoneError && phoneMatch && phoneMatch.length > 0) {
        console.log("✅ Found duplicate by phone:", phoneMatch[0]);
        return phoneMatch[0];
      }
    }

    // NO fuzzy matching - too dangerous for false positives
    console.log("✅ No duplicates found");
    return null;
  }
}
