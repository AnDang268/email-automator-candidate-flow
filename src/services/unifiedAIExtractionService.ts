/**
 * 🎯 Unified AI Extraction Service
 *
 * Kết hợp AI Mapping Config + AI Extraction Prompts
 * Mục đích: Extract chính xác từ CV → Mapping vào database đầy đủ
 *
 * Flow:
 * 1. Check AI Mapping Config → Trigger conditions
 * 2. Use AI Extraction Prompts → Extract data
 * 3. FuzzyValidator → Validate & correct
 * 4. Map to database columns → Return complete candidate data
 */

import { aiMappingConfigService } from "./aiMappingConfigService";
import { getAIPromptExtractor } from "./aiPromptBasedExtractor";
import { FuzzyValidator } from "./fuzzyValidator";
import type { AIMappingConfig } from "@/types/aiMappingConfig";

export interface UnifiedExtractionContext {
  cvText: string;
  fileName?: string;
  fileSize?: number;
  ocrConfidence?: number;
  userManualMode?: boolean;
}

export interface UnifiedExtractionResult {
  // Extraction metadata
  success: boolean;
  method: "ai_prompts" | "regex_fallback";
  ai_mapping_config_used?: AIMappingConfig;

  // Extracted data (mapped to database columns)
  candidate_data: {
    // Core fields (required)
    full_name: string;
    email: string;
    phone: string;

    // Additional fields (optional)
    address?: string;
    dob?: string;
    linkedin_url?: string;

    // Professional fields
    position?: string;
    experience_years?: number;
    education?: string;
    skills?: string;
    career_objectives?: string;
    salary_expectation?: number;
    location?: string;

    // CV metadata
    cv_file_name?: string;
    cv_file_size?: number;
    extracted_text?: string;
  };

  // Validation results
  validation: {
    total_fields: number;
    valid_fields: number;
    invalid_fields: number;
    fuzzy_corrections: number;
    errors: Array<{ field: string; error: string }>;
  };

  // Performance metrics
  metrics: {
    extraction_time_ms: number;
    ai_confidence: number;
    trigger_reason?: string;
  };

  // Errors
  error?: string;
  warnings?: string[];
}

export class UnifiedAIExtractionService {
  /**
   * Main extraction method - Unified approach
   */
  static async extractFromCV(
    context: UnifiedExtractionContext,
  ): Promise<UnifiedExtractionResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    let fuzzyCorrectionCount = 0;

    try {
      // ⭐ STEP 1: Check AI Mapping Config trigger conditions
      const triggerDecision = await this.checkAIMappingTrigger(context);

      if (!triggerDecision.should_trigger) {
        console.warn(`⚠️ AI Mapping skipped: ${triggerDecision.reason}`);
        warnings.push(`AI không được kích hoạt: ${triggerDecision.reason}`);

        // Fallback to regex
        return this.fallbackToRegex(context, startTime, warnings);
      }

      console.log(`✅ AI Mapping triggered: ${triggerDecision.reason}`);

      // ⭐ STEP 2: Use AI Extraction Prompts to extract data
      const extractor = getAIPromptExtractor();
      await extractor.initialize();

      const aiResults = await extractor.extractFromCV(context.cvText);

      // ⭐ STEP 3: Apply FuzzyValidator to correct AI errors
      const correctedData: any = {};

      // Validate full_name
      if (aiResults.full_name?.value) {
        const fuzzyResult = FuzzyValidator.validateFullName(
          aiResults.full_name.value,
          context.cvText,
        );

        if (
          fuzzyResult.correctedValue &&
          fuzzyResult.correctedValue !== aiResults.full_name.value
        ) {
          console.warn(
            `🔧 Name corrected: "${aiResults.full_name.value}" → "${fuzzyResult.correctedValue}"`,
          );
          correctedData.full_name = fuzzyResult.correctedValue;
          fuzzyCorrectionCount++;
          warnings.push(`Tên đã được chỉnh sửa bởi FuzzyValidator`);
        } else {
          correctedData.full_name = aiResults.full_name.value;
        }
      }

      // Validate email
      if (aiResults.email?.value) {
        const fuzzyResult = FuzzyValidator.validateEmail(
          aiResults.email.value,
          context.cvText,
        );

        if (
          fuzzyResult.correctedValue &&
          fuzzyResult.correctedValue !== aiResults.email.value
        ) {
          console.warn(
            `🔧 Email corrected: "${aiResults.email.value}" → "${fuzzyResult.correctedValue}"`,
          );
          correctedData.email = fuzzyResult.correctedValue;
          fuzzyCorrectionCount++;
          warnings.push(`Email đã được chỉnh sửa bởi FuzzyValidator`);
        } else {
          correctedData.email = aiResults.email.value;
        }
      } else {
        // AI missed email, try fuzzy extraction
        const fuzzyResult = FuzzyValidator.validateEmail("", context.cvText);
        if (fuzzyResult.correctedValue) {
          console.warn(
            `🔧 Email found by FuzzyValidator: "${fuzzyResult.correctedValue}"`,
          );
          correctedData.email = fuzzyResult.correctedValue;
          fuzzyCorrectionCount++;
          warnings.push(`Email được tìm thấy bởi FuzzyValidator (AI bỏ sót)`);
        } else {
          correctedData.email = "";
        }
      }

      // Validate phone
      if (aiResults.phone?.value) {
        const fuzzyResult = FuzzyValidator.validatePhone(
          aiResults.phone.value,
          context.cvText,
        );

        if (
          fuzzyResult.correctedValue &&
          fuzzyResult.correctedValue !== aiResults.phone.value
        ) {
          console.warn(
            `🔧 Phone corrected: "${aiResults.phone.value}" → "${fuzzyResult.correctedValue}"`,
          );
          correctedData.phone = fuzzyResult.correctedValue;
          fuzzyCorrectionCount++;
          warnings.push(`Số điện thoại đã được chỉnh sửa bởi FuzzyValidator`);
        } else {
          correctedData.phone = aiResults.phone.value;
        }
      } else {
        // AI missed phone, try fuzzy extraction
        const fuzzyResult = FuzzyValidator.validatePhone("", context.cvText);
        if (fuzzyResult.correctedValue) {
          console.warn(
            `🔧 Phone found by FuzzyValidator: "${fuzzyResult.correctedValue}"`,
          );
          correctedData.phone = fuzzyResult.correctedValue;
          fuzzyCorrectionCount++;
          warnings.push(
            `Số điện thoại được tìm thấy bởi FuzzyValidator (AI bỏ sót)`,
          );
        } else {
          correctedData.phone = "";
        }
      }

      // ⭐ STEP 4: Map all other fields to database columns
      const candidateData = {
        // Core fields (corrected by FuzzyValidator)
        full_name: correctedData.full_name || "",
        email: correctedData.email || "",
        phone: correctedData.phone || "",

        // Additional fields (from AI)
        address: aiResults.address?.value || "",
        dob: aiResults.dob?.value || "",
        linkedin_url: aiResults.linkedin_url?.value || "",

        // Professional fields
        position: aiResults.position?.value || "",
        experience_years: aiResults.experience_years?.value || 0,
        education: aiResults.education?.value || "",
        skills: aiResults.skills?.value || "",
        career_objectives: aiResults.career_objectives?.value || "",
        salary_expectation: aiResults.salary_expectation?.value || 0,
        location: aiResults.location?.value || "",

        // CV metadata
        cv_file_name: context.fileName || "",
        cv_file_size: context.fileSize || 0,
        extracted_text: context.cvText,
      };

      // ⭐ STEP 5: Validate results
      const validationReport = extractor.getValidationReport(aiResults);

      // Calculate AI confidence (average of all valid fields)
      const allResults = Object.values(aiResults);
      const confidenceSum = allResults
        .filter((r) => r.validated && r.confidence)
        .reduce((sum, r) => sum + (r.confidence || 0), 0);
      const avgConfidence =
        allResults.length > 0 ? confidenceSum / allResults.length : 0;

      // Update AI Mapping Config stats
      if (triggerDecision.config) {
        const processingTime = Date.now() - startTime;
        await aiMappingConfigService.updateStats(
          triggerDecision.config.id,
          validationReport.invalidFields === 0, // success if no invalid fields
          avgConfidence,
          processingTime,
        );
      }

      return {
        success: true,
        method: "ai_prompts",
        ai_mapping_config_used: triggerDecision.config,
        candidate_data: candidateData,
        validation: {
          total_fields: validationReport.totalFields,
          valid_fields: validationReport.validFields,
          invalid_fields: validationReport.invalidFields,
          fuzzy_corrections: fuzzyCorrectionCount,
          errors: validationReport.errors,
        },
        metrics: {
          extraction_time_ms: Date.now() - startTime,
          ai_confidence: avgConfidence,
          trigger_reason: triggerDecision.reason,
        },
        warnings: warnings.length > 0 ? warnings : undefined,
      };
    } catch (error: any) {
      console.error("❌ Unified AI extraction failed:", error);

      // Fallback to regex on error
      return this.fallbackToRegex(context, startTime, [
        ...warnings,
        `AI extraction failed: ${error.message}`,
      ]);
    }
  }

  /**
   * Check if AI Mapping should be triggered
   */
  private static async checkAIMappingTrigger(
    context: UnifiedExtractionContext,
  ): Promise<{
    should_trigger: boolean;
    config?: AIMappingConfig;
    reason: string;
  }> {
    // User manual mode override
    if (context.userManualMode === false) {
      return {
        should_trigger: false,
        reason: "User manually disabled AI mode",
      };
    }

    if (context.userManualMode === true) {
      // User wants AI, skip config checks
      const configResult = await aiMappingConfigService.getActiveConfig();
      return {
        should_trigger: true,
        config: configResult.data,
        reason: "User manually enabled AI mode",
      };
    }

    // Check AI Mapping Config trigger conditions
    const ocrConfidence = context.ocrConfidence || 0;
    const textLength = context.cvText.length;

    const triggerCheck = await aiMappingConfigService.shouldTriggerMapping(
      ocrConfidence,
      textLength,
    );

    return {
      should_trigger: triggerCheck.should_trigger,
      config: triggerCheck.config,
      reason: triggerCheck.reason || "Unknown",
    };
  }

  /**
   * Fallback to regex-based extraction
   */
  private static async fallbackToRegex(
    context: UnifiedExtractionContext,
    startTime: number,
    warnings: string[],
  ): Promise<UnifiedExtractionResult> {
    try {
      // Import VietnameseCVExtractor dynamically
      const { VietnameseCVExtractor } = await import("./vietnameseCVExtractor");

      const regexResult = VietnameseCVExtractor.extractCandidateInfo(
        context.cvText,
        context.fileName,
      );

      if (!regexResult) {
        return {
          success: false,
          method: "regex_fallback",
          candidate_data: {
            full_name: "",
            email: "",
            phone: "",
            cv_file_name: context.fileName || "",
            cv_file_size: context.fileSize || 0,
            extracted_text: context.cvText,
          },
          validation: {
            total_fields: 0,
            valid_fields: 0,
            invalid_fields: 0,
            fuzzy_corrections: 0,
            errors: [
              { field: "all", error: "Regex extraction failed completely" },
            ],
          },
          metrics: {
            extraction_time_ms: Date.now() - startTime,
            ai_confidence: 0,
          },
          error: "Regex extraction returned null",
          warnings,
        };
      }

      return {
        success: true,
        method: "regex_fallback",
        candidate_data: {
          full_name: regexResult.full_name || "",
          email: regexResult.email || "",
          phone: regexResult.phone || "",
          address: regexResult.address || "",
          linkedin_url: regexResult.linkedin_url || "",
          skills: regexResult.skills || "",
          experience_years: 0,
          education: regexResult.education || "",
          position: "",
          career_objectives: "",
          salary_expectation: 0,
          location: "",
          cv_file_name: context.fileName || "",
          cv_file_size: context.fileSize || 0,
          extracted_text: regexResult.extractedText,
        },
        validation: {
          total_fields: 3,
          valid_fields: [
            regexResult.full_name,
            regexResult.email,
            regexResult.phone,
          ].filter(Boolean).length,
          invalid_fields: 0,
          fuzzy_corrections: 0,
          errors: [],
        },
        metrics: {
          extraction_time_ms: Date.now() - startTime,
          ai_confidence: 0,
          trigger_reason: "Fallback to regex",
        },
        warnings: [...warnings, "Sử dụng regex fallback thay vì AI"],
      };
    } catch (error: any) {
      return {
        success: false,
        method: "regex_fallback",
        candidate_data: {
          full_name: "",
          email: "",
          phone: "",
          cv_file_name: context.fileName || "",
          cv_file_size: context.fileSize || 0,
          extracted_text: context.cvText,
        },
        validation: {
          total_fields: 0,
          valid_fields: 0,
          invalid_fields: 0,
          fuzzy_corrections: 0,
          errors: [{ field: "all", error: error.message }],
        },
        metrics: {
          extraction_time_ms: Date.now() - startTime,
          ai_confidence: 0,
        },
        error: `Regex fallback failed: ${error.message}`,
        warnings,
      };
    }
  }
}
