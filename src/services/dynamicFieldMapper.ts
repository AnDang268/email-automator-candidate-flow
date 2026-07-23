/**
 * 🔄 Dynamic Field Mapper Service
 *
 * Maps CV extracted data to database fields using ai_mapping_config
 * Replaces hardcoded mapping with database-driven configuration
 *
 * Features:
 * - Load field mappings from ai_mapping_config table
 * - Apply validation rules for each field
 * - Use extraction hints for better AI prompts
 * - Handle fallback values when data missing
 * - Track statistics and confidence scores
 */

import type { AIMappingConfig } from "@/types/aiMappingConfig";
import { aiMappingConfigService } from "./aiMappingConfigService";
import { ValidationUtils } from "@/utils/validationUtils";

export interface MappedData {
  candidates: Record<string, any>;
  candidate_profiles: Record<string, any>;
  confidence: number;
  mappedFields: string[];
  missingFields: string[];
  warnings: string[];
}

export interface ExtractionContext {
  cvText: string;
  fileName: string;
  ocrConfidence?: number;
  extractedData?: Record<string, any>; // From AI extractor
}

export class DynamicFieldMapper {
  private config: AIMappingConfig | null = null;

  /**
   * Initialize mapper with active config from database
   */
  async initialize(): Promise<boolean> {
    try {
      console.log("🔄 Initializing DynamicFieldMapper...");

      const result = await aiMappingConfigService.getActiveConfig();

      if (!result.success || !result.data) {
        console.warn("⚠️ No active AI mapping config found");
        return false;
      }

      this.config = result.data;
      console.log(
        "✅ DynamicFieldMapper initialized with config:",
        this.config.name,
      );

      return true;
    } catch (error) {
      console.error("❌ Failed to initialize DynamicFieldMapper:", error);
      return false;
    }
  }

  /**
   * Check if mapping should be triggered based on conditions
   */
  async shouldTriggerMapping(
    ocrConfidence: number,
    textLength: number,
  ): Promise<boolean> {
    if (!this.config) {
      await this.initialize();
    }

    if (!this.config) {
      return false;
    }

    const result = await aiMappingConfigService.shouldTriggerMapping(
      ocrConfidence,
      textLength,
    );

    return result.should_trigger;
  }

  /**
   * Map extracted CV data to database fields using config
   */
  async mapCVToDatabase(context: ExtractionContext): Promise<MappedData> {
    if (!this.config) {
      throw new Error(
        "DynamicFieldMapper not initialized. Call initialize() first.",
      );
    }

    console.log("🔄 Mapping CV data using config:", this.config.name);

    const result: MappedData = {
      candidates: {},
      candidate_profiles: {},
      confidence: 0,
      mappedFields: [],
      missingFields: [],
      warnings: [],
    };

    const fieldMappings = this.config.field_mappings as any;

    // ⚠️ CRITICAL: Check if field_mappings exists
    if (!fieldMappings) {
      console.warn(
        "⚠️ field_mappings is null/undefined in config, cannot map. Use fallback extraction instead.",
      );
      throw new Error(
        "field_mappings not configured in ai_mapping_config. System will use fallback extraction.",
      );
    }

    // ⚠️ CRITICAL: Validate field_mappings structure
    if (!fieldMappings.candidates || !fieldMappings.candidate_profiles) {
      console.error("❌ Invalid field_mappings structure:", {
        hasCandidates: !!fieldMappings.candidates,
        hasProfiles: !!fieldMappings.candidate_profiles,
        actualKeys: Object.keys(fieldMappings),
      });
      throw new Error(
        "field_mappings missing required tables (candidates/candidate_profiles). Use fallback extraction.",
      );
    }

    // Map candidates table fields
    if (fieldMappings.candidates) {
      const candidatesMapping = await this.mapTableFields(
        "candidates",
        fieldMappings.candidates,
        context,
      );
      result.candidates = candidatesMapping.data;
      result.mappedFields.push(...candidatesMapping.mappedFields);
      result.missingFields.push(...candidatesMapping.missingFields);
      result.warnings.push(...candidatesMapping.warnings);
    }

    // Map candidate_profiles table fields
    if (fieldMappings.candidate_profiles) {
      console.log("🔄 Mapping candidate_profiles fields...");
      const profilesMapping = await this.mapTableFields(
        "candidate_profiles",
        fieldMappings.candidate_profiles,
        context,
      );
      result.candidate_profiles = profilesMapping.data;
      result.mappedFields.push(...profilesMapping.mappedFields);
      result.missingFields.push(...profilesMapping.missingFields);
      result.warnings.push(...profilesMapping.warnings);

      console.log(
        "✅ candidate_profiles mapped fields:",
        profilesMapping.mappedFields.length,
      );
      console.log(
        "📊 candidate_profiles data keys:",
        Object.keys(result.candidate_profiles),
      );

      // ✅ FIX: linkedin_url belongs to candidates table, not candidate_profiles
      if (profilesMapping.data.linkedin_url) {
        result.candidates.linkedin_url = profilesMapping.data.linkedin_url;
        delete result.candidate_profiles.linkedin_url;
        result.warnings.push(
          "linkedin_url moved from candidate_profiles to candidates table",
        );
      }
    }

    // Calculate overall confidence
    result.confidence = this.calculateMappingConfidence(result);

    console.log("✅ Mapping completed:", {
      mappedFields: result.mappedFields.length,
      missingFields: result.missingFields.length,
      confidence: result.confidence,
    });

    return result;
  }

  /**
   * Map fields for a specific table (candidates or candidate_profiles)
   */
  private async mapTableFields(
    tableName: string,
    fieldDefinitions: Record<string, any>,
    context: ExtractionContext,
  ): Promise<{
    data: Record<string, any>;
    mappedFields: string[];
    missingFields: string[];
    warnings: string[];
  }> {
    const data: Record<string, any> = {};
    const mappedFields: string[] = [];
    const missingFields: string[] = [];
    const warnings: string[] = [];

    // Sort fields by priority
    const sortedFields = Object.entries(fieldDefinitions).sort(
      ([, a]: [string, any], [, b]: [string, any]) => a.priority - b.priority,
    );

    for (const [fieldName, fieldDef] of sortedFields) {
      const fieldConfig = fieldDef as any;

      // ✅ SPECIAL CASE: Handle expected_salary → salary_expectation_low + salary_expectation_high
      if (
        fieldName === "expected_salary" &&
        tableName === "candidate_profiles"
      ) {
        const salaryValue = this.extractFieldValue(
          fieldName,
          fieldConfig,
          context,
        );

        if (salaryValue !== null && salaryValue !== undefined) {
          // If it's a single number, use it as high, calculate low as 80%
          if (typeof salaryValue === "number") {
            data["salary_expectation_low"] = Math.floor(salaryValue * 0.8);
            data["salary_expectation_high"] = salaryValue;
            mappedFields.push(
              `${tableName}.salary_expectation_low`,
              `${tableName}.salary_expectation_high`,
            );
          }
          // If it's an object with low/high
          else if (
            typeof salaryValue === "object" &&
            (salaryValue.low || salaryValue.high)
          ) {
            if (salaryValue.low) {
              data["salary_expectation_low"] = salaryValue.low;
              mappedFields.push(`${tableName}.salary_expectation_low`);
            }
            if (salaryValue.high) {
              data["salary_expectation_high"] = salaryValue.high;
              mappedFields.push(`${tableName}.salary_expectation_high`);
            }
          }
        }
        continue; // Skip normal processing
      }

      // Try to extract value
      let extractedValue = this.extractFieldValue(
        fieldName,
        fieldConfig,
        context,
      );

      // Validate if value exists
      if (extractedValue !== null && extractedValue !== undefined) {
        // ✅ Map field name to database column
        const dbFieldName = this.mapAIConfigFieldToDBColumn(fieldName);

        // SPECIAL NORMALIZATION: Normalize gender values to canonical codes used in gender_options.code
        // AI extractors may return localized labels like 'Nữ' or 'Nam' which would violate FK (expects codes like 'female'/'male')
        if (dbFieldName === "gender") {
          try {
            const normalized = this.normalizeGender(extractedValue);
            if (normalized) {
              // overwrite extractedValue with canonical code
              // keep original value in warnings if different
              if (String(normalized) !== String(extractedValue)) {
                warnings.push(
                  `${tableName}.gender: normalized '${extractedValue}' -> '${normalized}'`,
                );
              }
              // assign normalized value for validation/insert
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              extractedValue = normalized;
            }
          } catch (normErr) {
            console.warn("⚠️ Gender normalization failed:", normErr);
          }
        }

        const validationResult = this.validateField(
          dbFieldName,
          extractedValue,
          fieldConfig,
        );

        if (validationResult.isValid) {
          data[dbFieldName] = extractedValue;
          mappedFields.push(`${tableName}.${dbFieldName}`);
        } else {
          warnings.push(
            `${tableName}.${dbFieldName}: ${validationResult.error} - using fallback`,
          );

          // Use fallback value
          if (
            fieldConfig.fallback !== null &&
            fieldConfig.fallback !== undefined
          ) {
            data[dbFieldName] = fieldConfig.fallback;
          }
        }
      } else {
        // Value not found
        const dbFieldName = this.mapAIConfigFieldToDBColumn(fieldName);

        if (fieldConfig.required) {
          missingFields.push(`${tableName}.${dbFieldName} (required)`);
        } else if (
          fieldConfig.fallback !== null &&
          fieldConfig.fallback !== undefined
        ) {
          data[dbFieldName] = fieldConfig.fallback;
          warnings.push(
            `${tableName}.${dbFieldName}: not found, using fallback value`,
          );
        }
      }
    }

    return { data, mappedFields, missingFields, warnings };
  }

  /**
   * Extract field value from context (AI extracted data or raw text)
   * ⭐ UPDATED: Handle special field mappings and aliases
   */
  private extractFieldValue(
    fieldName: string,
    fieldConfig: any,
    context: ExtractionContext,
  ): any {
    // ✅ SPECIAL CASE: Handle field name mappings from ai_mapping_config
    const mappedFieldName = this.mapAIConfigFieldToDBColumn(fieldName);

    // Priority 1: Use AI extracted data if available
    if (context.extractedData) {
      // ✅ HELPER: Extract value from AIExtractionResult format if needed
      const getValue = (data: any): any => {
        // If it's an AIExtractionResult object with .value property
        if (
          data &&
          typeof data === "object" &&
          "value" in data &&
          "field_name" in data
        ) {
          return data.value;
        }
        // Otherwise return as is
        return data;
      };

      // Try mapped field name first
      if (context.extractedData[mappedFieldName] !== undefined) {
        return getValue(context.extractedData[mappedFieldName]);
      }

      // Try direct field name match
      if (context.extractedData[fieldName] !== undefined) {
        return getValue(context.extractedData[fieldName]);
      }

      // Try common aliases
      const aliases = this.getFieldAliases(fieldName);
      for (const alias of aliases) {
        if (context.extractedData[alias] !== undefined) {
          return getValue(context.extractedData[alias]);
        }
      }

      // ✅ SPECIAL CASE: Try mapped field aliases too
      if (mappedFieldName !== fieldName) {
        const mappedAliases = this.getFieldAliases(mappedFieldName);
        for (const alias of mappedAliases) {
          if (context.extractedData[alias] !== undefined) {
            return getValue(context.extractedData[alias]);
          }
        }
      }
    }

    // Priority 2: Use extraction hints to search in raw text
    if (fieldConfig.extraction_hints && context.cvText) {
      const value = this.searchInTextByHints(
        context.cvText,
        fieldConfig.extraction_hints,
        fieldConfig.validation,
      );

      if (value !== null) {
        return value;
      }
    }

    // Priority 3: Try to extract from filename (e.g., for name)
    if (fieldName === "full_name" && context.fileName) {
      const nameFromFile = this.extractNameFromFilename(context.fileName);
      if (nameFromFile) {
        return nameFromFile;
      }
    }

    return null;
  }

  /**
   * ⭐ NEW: Map ai_mapping_config field names to actual database column names
   */
  private mapAIConfigFieldToDBColumn(configFieldName: string): string {
    const FIELD_MAPPING: Record<string, string> = {
      // ai_mapping_config name → database column name
      years_of_experience: "experience_years",
      certifications: "certs",
      languages: "language_skills",
      work_experience_json: "work_history",
      // expected_salary is special - handled separately
    };

    return FIELD_MAPPING[configFieldName] || configFieldName;
  }

  /**
   * Get common aliases for a field name
   * ⭐ UPDATED: Added field name mappings from ai_mapping_config to database columns
   */
  private getFieldAliases(fieldName: string): string[] {
    const aliasMap: Record<string, string[]> = {
      full_name: ["fullName", "name", "candidateName", "applicantName"],
      email: ["emailAddress", "email_address", "contact_email"],
      phone: ["phoneNumber", "phone_number", "mobile", "telephone"],
      date_of_birth: ["dateOfBirth", "dob", "birthday", "birthDate"],
      current_position: ["currentPosition", "position", "jobTitle", "title"],
      current_company: ["currentCompany", "company", "employer"],

      // ✅ FIX: Map ai_mapping_config names → database column names
      years_of_experience: [
        "yearsOfExperience",
        "experience",
        "experienceYears",
        "experience_years",
      ],
      experience_years: [
        "yearsOfExperience",
        "years_of_experience",
        "experience",
        "experienceYears",
      ],

      certifications: ["certs", "certificates", "certification"],
      certs: ["certifications", "certificates", "certification"],

      languages: ["language_skills", "languageSkills", "languageProficiency"],
      language_skills: ["languages", "languageSkills", "languageProficiency"],

      expected_salary: [
        "expectedSalary",
        "salary",
        "salaryExpectation",
        "salary_expectation_low",
        "salary_expectation_high",
      ],
      salary_expectation_low: [
        "expectedSalary",
        "expected_salary",
        "salary",
        "salaryLow",
      ],
      salary_expectation_high: [
        "expectedSalary",
        "expected_salary",
        "salary",
        "salaryHigh",
      ],

      work_experience_json: [
        "work_history",
        "workHistory",
        "workExperience",
        "employmentHistory",
      ],
      work_history: [
        "work_experience_json",
        "workExperience",
        "employmentHistory",
      ],

      education_level: ["educationLevel", "degree", "education"],
      linkedin_url: ["linkedinUrl", "linkedin", "linkedIn"],
      portfolio_url: ["portfolioUrl", "portfolio", "website"],
      major: ["fieldOfStudy", "studyField", "specialization"],
    };

    return aliasMap[fieldName] || [];
  }

  /**
   * Search for field value in text using extraction hints
   */
  private searchInTextByHints(
    text: string,
    hints: string[],
    validationType: string,
  ): any {
    const lowerText = text.toLowerCase();

    for (const hint of hints) {
      const lowerHint = hint.toLowerCase();
      const index = lowerText.indexOf(lowerHint);

      if (index !== -1) {
        // Extract value after hint
        const afterHint = text.substring(index + hint.length);

        // Use validation type to determine extraction pattern
        switch (validationType) {
          case "email":
            return this.extractEmail(afterHint);
          case "phone":
            return this.extractPhone(afterHint);
          case "date":
            return this.extractDate(afterHint);
          case "numeric":
            return this.extractNumber(afterHint);
          case "url":
            return this.extractURL(afterHint);
          default:
            // Extract text up to next line or 100 chars
            return afterHint.split("\n")[0].trim().substring(0, 100);
        }
      }
    }

    return null;
  }

  /**
   * Validate field value according to validation rules
   */
  private validateField(
    fieldName: string,
    value: any,
    fieldConfig: any,
  ): { isValid: boolean; error?: string } {
    const validationType = fieldConfig.validation;
    const validationRules = this.config?.validation_rules as any;
    const fieldRules = validationRules?.[fieldName];

    switch (validationType) {
      case "email":
        if (!ValidationUtils.isValidEmail(value)) {
          return { isValid: false, error: "Invalid email format" };
        }
        break;

      case "phone":
        if (!ValidationUtils.isValidPhone(value)) {
          return { isValid: false, error: "Invalid phone format" };
        }
        break;

      case "date":
        if (fieldRules) {
          // Check age constraints
          if (fieldRules.min_age || fieldRules.max_age) {
            const age = this.calculateAge(value);
            if (age < fieldRules.min_age || age > fieldRules.max_age) {
              return {
                isValid: false,
                error: `Age must be between ${fieldRules.min_age} and ${fieldRules.max_age}`,
              };
            }
          }
        }
        break;

      case "numeric":
        if (fieldRules) {
          const numValue =
            typeof value === "number" ? value : parseFloat(value);
          if (isNaN(numValue)) {
            return { isValid: false, error: "Not a valid number" };
          }
          if (fieldRules.min !== undefined && numValue < fieldRules.min) {
            return {
              isValid: false,
              error: `Value below minimum (${fieldRules.min})`,
            };
          }
          if (fieldRules.max !== undefined && numValue > fieldRules.max) {
            return {
              isValid: false,
              error: `Value above maximum (${fieldRules.max})`,
            };
          }
        }
        break;

      case "url":
        if (typeof value === "string" && !value.match(/^https?:\/\/.+/)) {
          return { isValid: false, error: "Invalid URL format" };
        }
        break;

      case "enum":
        if (
          fieldConfig.allowed_values &&
          !fieldConfig.allowed_values.includes(value)
        ) {
          return {
            isValid: false,
            error: `Value must be one of: ${fieldConfig.allowed_values.join(", ")}`,
          };
        }
        break;

      case "non_empty":
        if (
          !value ||
          (typeof value === "string" && value.trim().length === 0)
        ) {
          return { isValid: false, error: "Value cannot be empty" };
        }
        break;
    }

    return { isValid: true };
  }

  /**
   * Calculate overall mapping confidence
   */
  private calculateMappingConfidence(result: MappedData): number {
    const totalFields =
      result.mappedFields.length + result.missingFields.length;
    if (totalFields === 0) return 0;

    const mappedRatio = result.mappedFields.length / totalFields;
    const warningPenalty = Math.min(result.warnings.length * 0.05, 0.3);

    return Math.max(0, Math.min(1, mappedRatio - warningPenalty));
  }

  /**
   * Update mapping statistics in database
   */
  async updateStatistics(
    success: boolean,
    confidence: number,
    processingTime: number,
  ): Promise<void> {
    if (!this.config) {
      console.warn("⚠️ Cannot update stats - no config loaded");
      return;
    }

    try {
      await aiMappingConfigService.updateStats(
        this.config.id,
        success,
        confidence,
        processingTime,
      );

      console.log("✅ Mapping statistics updated");
    } catch (error) {
      console.error("❌ Failed to update mapping statistics:", error);
    }
  }

  // Helper extraction methods
  private extractEmail(text: string): string | null {
    const match = text.match(/[\w\.-]+@[\w\.-]+\.\w+/);
    return match ? match[0] : null;
  }

  private extractPhone(text: string): string | null {
    const match = text.match(/[\d\s\(\)\+\-]{8,15}/);
    return match ? match[0].trim() : null;
  }

  private extractDate(text: string): string | null {
    const patterns = [
      /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
      /(\d{2})\/(\d{2})\/(\d{4})/, // DD/MM/YYYY
      /(\d{2})-(\d{2})-(\d{4})/, // DD-MM-YYYY
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }

    return null;
  }

  private extractNumber(text: string): number | null {
    const match = text.match(/\d+/);
    return match ? parseInt(match[0]) : null;
  }

  private extractURL(text: string): string | null {
    const match = text.match(/https?:\/\/[^\s]+/);
    return match ? match[0] : null;
  }

  /**
   * Normalize gender values to canonical codes used by gender_options.code
   * Accepts localized labels (e.g. 'Nữ', 'Nam') and short forms ('f', 'm')
   * Returns 'male' | 'female' | 'other' or null when not resolvable
   */
  private normalizeGender(value: any): string | null {
    if (value === null || value === undefined) return null;
    let val = String(value).trim().toLowerCase();

    // Remove diacritics for robust matching
    val = this.removeDiacritics(val);

    // Common mappings
    if (val === "male" || val === "nam" || val === "m") return "male";
    if (
      val === "female" ||
      val === "nu" ||
      val === "nA" ||
      val === "nữ" ||
      val === "f"
    )
      return "female";

    // Attempt contains checks
    if (val.includes("nam") || val.includes("male")) return "male";
    if (val.includes("nu") || val.includes("nu")) return "female";

    // Fallback: if it looks like a label other than male/female, map to 'other'
    return "other";
  }

  /** Remove diacritics from unicode string (normalize NFD and strip marks) */
  private removeDiacritics(text: string): string {
    return text.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  }

  private extractNameFromFilename(filename: string): string | null {
    // Remove extension and common prefixes
    const cleaned = filename
      .replace(/\.(pdf|doc|docx)$/i, "")
      .replace(/^(cv|resume|curriculum)/i, "")
      .replace(/[-_]/g, " ")
      .trim();

    const words = cleaned.split(/\s+/).filter((w) => w.length > 1);

    if (words.length >= 2 && words.length <= 5) {
      return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
    }

    return null;
  }

  private calculateAge(dateString: string): number {
    const birthDate = new Date(dateString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  }

  /**
   * Get current config
   */
  getConfig(): AIMappingConfig | null {
    return this.config;
  }

  /**
   * Reload config from database
   */
  async reloadConfig(): Promise<boolean> {
    this.config = null;
    return await this.initialize();
  }
}

// Export singleton instance
export const dynamicFieldMapper = new DynamicFieldMapper();
export default dynamicFieldMapper;
