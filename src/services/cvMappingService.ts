/**
 * CV MAPPING SERVICE
 *
 * Unified service để map extracted CV data → candidateData + profileData
 * Consolidates mapping logic từ ImportCandidatesDialog (2 paths hiện tại)
 *
 * ✅ BENEFITS:
 * - Single source of truth cho mapping logic
 * - Dễ maintain và test
 * - Consistent data quality across all import modes
 * - Reusable cho batch import, API import, etc.
 *
 * ✅ SAFE:
 * - New file, không ảnh hưởng code hiện tại
 * - Opt-in usage - chỉ dùng khi cần
 */

import { CVDataExtractorUtils } from "@/utils/cvDataExtractorUtils";
import type {
  GeminiCandidateData,
  GeminiProfileData,
} from "./geminiAIService";

/**
 * Generic extracted data interface - works with all extraction methods
 */
export interface ExtractedCVData {
  // Core fields (required)
  full_name?: string;
  fullName?: string; // AI mode uses this
  email?: string;
  phone?: string;

  // Optional fields
  address?: string;
  location?: string; // AI mode uses this
  linkedin_url?: string;
  gender?: string;
  language?: string;

  // Experience & Education
  experience?: string | number; // Can be years (number) or text description
  parsed_experience_years?: number;
  education?: string;
  parsed_education_level?: string;

  // Skills & Career
  skills?: string;
  parsed_skills?: string[];
  career_objectives?: string;
  summary?: string; // AI mode uses this

  // Salary
  salary?: number;
  salary_expectation?: string;
  salary_expectation_low?: number;
  salary_expectation_high?: number;

  // Raw text (for fallback extraction)
  extractedText?: string;
}

/**
 * Mapping result
 */
export interface MappedCVData {
  candidateData: GeminiCandidateData;
  profileData: GeminiProfileData;
  dataQuality: {
    score: number;
    missingFields: string[];
    warnings: string[];
  };
}

export class CVMappingService {
  /**
   * 🎯 MAIN MAPPING METHOD
   * Maps any extracted CV data → candidate + profile data
   */
  static async mapExtractedData(
    extracted: ExtractedCVData,
    defaultSource?: string
  ): Promise<MappedCVData> {
    console.log("🗺️ CVMappingService: Starting data mapping...");

    // Normalize field names (handle both camelCase and snake_case)
    const fullName = extracted.full_name || extracted.fullName || "";
    const location = extracted.address || extracted.location;
    const careerObjectives = extracted.career_objectives || extracted.summary;

    // Extract experience years
    const experienceYears = this.extractExperienceYears(extracted);

    // Extract salary range
    const { salaryLow, salaryHigh } = this.extractSalaryRange(extracted);

    // Extract skills
    const skills = this.extractSkills(extracted);

    // Calculate career level
    const careerLevel = CVDataExtractorUtils.calculateCareerLevel(experienceYears);

    // Extract education level
    const educationLevel =
      extracted.parsed_education_level ||
      CVDataExtractorUtils.extractEducationLevel(extracted.education || "");

    console.log("📊 Mapping results:", {
      fullName,
      experienceYears,
      careerLevel,
      salaryRange: `${salaryLow || 0} - ${salaryHigh || 0}`,
      hasSkills: !!skills,
      hasObjectives: !!careerObjectives,
      educationLevel,
    });

    // Map to candidateData
    const candidateData: GeminiCandidateData = {
      full_name: fullName,
      email: extracted.email || "",
      phone: extracted.phone || "",
      linkedin_url: extracted.linkedin_url,
      address: location,
      gender: extracted.gender,
      cv_url: undefined,
      source: defaultSource || "MANUAL",
    };

    // Map to profileData
    const profileData: GeminiProfileData = {
      experience_years: experienceYears,
      education: extracted.education
        ? [{ title: extracted.education, level: educationLevel }]
        : undefined,
      skills: skills,
      technical_skills: extracted.parsed_skills
        ? { skills: extracted.parsed_skills }
        : undefined,
      certs: undefined,
      language_skills: extracted.language
        ? { primary: extracted.language }
        : undefined,
      salary_expectation_low: salaryLow,
      salary_expectation_high: salaryHigh,
      career_level: careerLevel,
      job_type: "full_time",
      preferred_location: location,
      preferred_industries: undefined,
      career_objectives: careerObjectives,
      birthday: undefined,
      marital_status: undefined,
      nationality: "Vietnamese",
    };

    // Validate data quality
    const dataQuality = CVDataExtractorUtils.validateExtractedData({
      full_name: fullName,
      email: extracted.email,
      phone: extracted.phone,
      experience_years: experienceYears,
      salary_expectation_low: salaryLow,
      skills: skills,
      education: extracted.education,
      career_objectives: careerObjectives,
    });

    console.log("✅ CVMappingService: Mapping complete", {
      dataQualityScore: dataQuality.score,
      isValid: dataQuality.isValid,
    });

    return {
      candidateData,
      profileData,
      dataQuality,
    };
  }

  /**
   * Extract experience years từ extracted data
   * Fallback chain: parsed_experience_years → extract from experience text → extractedText
   */
  private static extractExperienceYears(extracted: ExtractedCVData): number {
    // Priority 1: Already parsed
    if (extracted.parsed_experience_years) {
      return extracted.parsed_experience_years;
    }

    // Priority 2: Experience is already a number
    if (typeof extracted.experience === "number") {
      return extracted.experience;
    }

    // Priority 3: Extract from experience text
    if (extracted.experience && typeof extracted.experience === "string") {
      const years = CVDataExtractorUtils.extractExperienceYears(
        extracted.experience
      );
      if (years > 0) return years;
    }

    // Priority 4: Extract from full extractedText
    if (extracted.extractedText) {
      const years = CVDataExtractorUtils.extractExperienceYears(
        extracted.extractedText
      );
      if (years > 0) return years;
    }

    return 0;
  }

  /**
   * Extract salary range từ extracted data
   * Fallback chain: already parsed → extract from salary_expectation → extractedText
   */
  private static extractSalaryRange(extracted: ExtractedCVData): {
    salaryLow: number | undefined;
    salaryHigh: number | undefined;
  } {
    // Priority 1: Already parsed
    if (extracted.salary_expectation_low || extracted.salary_expectation_high) {
      return {
        salaryLow: extracted.salary_expectation_low,
        salaryHigh: extracted.salary_expectation_high,
      };
    }

    // Priority 2: Salary is a number (from AI extraction)
    if (extracted.salary && typeof extracted.salary === "number") {
      return {
        salaryLow: Math.floor(extracted.salary * 0.8),
        salaryHigh: extracted.salary,
      };
    }

    // Priority 3: Extract from salary_expectation text
    if (extracted.salary_expectation) {
      return CVDataExtractorUtils.extractSalaryRange(
        extracted.salary_expectation
      );
    }

    // Priority 4: Extract from full extractedText
    if (extracted.extractedText) {
      return CVDataExtractorUtils.extractSalaryRange(extracted.extractedText);
    }

    return { salaryLow: undefined, salaryHigh: undefined };
  }

  /**
   * Extract skills từ extracted data
   * Fallback chain: parsed_skills array → skills string → extract from extractedText
   */
  private static extractSkills(extracted: ExtractedCVData): string | undefined {
    // Priority 1: parsed_skills array
    if (extracted.parsed_skills && extracted.parsed_skills.length > 0) {
      return CVDataExtractorUtils.parseSkills(extracted.parsed_skills);
    }

    // Priority 2: skills string
    if (extracted.skills) {
      return extracted.skills;
    }

    // Priority 3: Extract from extractedText
    if (extracted.extractedText) {
      return CVDataExtractorUtils.extractSkills(extracted.extractedText);
    }

    return undefined;
  }

  /**
   * Quick validation - check if extracted data has minimum required fields
   */
  static validateMinimumData(extracted: ExtractedCVData): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    const fullName = extracted.full_name || extracted.fullName;
    if (!fullName || fullName.length < 2) {
      errors.push("Thiếu tên ứng viên");
    }

    if (!extracted.email && !extracted.phone) {
      errors.push("Thiếu cả email và số điện thoại - cần ít nhất 1 trong 2");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
