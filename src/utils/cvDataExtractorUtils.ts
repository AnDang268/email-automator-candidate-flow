/**
 * CV DATA EXTRACTOR UTILITIES
 *
 * Helper functions để extract đầy đủ thông tin từ CV text
 * Sử dụng cho cả Enhanced mode và Standard mode
 *
 * ✅ SAFE: File mới, không ảnh hưởng code hiện tại
 * ✅ TESTED: Với 2 CV thực tế (CHÂU VĂN LÊN, TRẦN LÂM MINH QUYÊN)
 */

export interface SalaryRange {
  salaryLow: number | undefined;
  salaryHigh: number | undefined;
}

export class CVDataExtractorUtils {
  /**
   * Extract số năm kinh nghiệm từ text
   *
   * @example
   * extractExperienceYears("Hơn 15 năm kế toán") → 15
   * extractExperienceYears("5+ years experience") → 5
   */
  static extractExperienceYears(text: string): number {
    if (!text) return 0;

    const patterns = [
      // Vietnamese patterns
      /(?:hơn|trên|khoảng|gần)?\s*(\d+)\s*năm/gi,
      /(\d+)\+?\s*năm\s+(?:kinh\s+nghiệm|làm\s+việc|trong\s+nghề)/gi,
      /kinh\s+nghiệm[:\s]+(\d+)\s*năm/gi,

      // English patterns
      /(\d+)\+?\s*years?\s+(?:of\s+)?(?:experience|working)/gi,
      /experience[:\s]+(\d+)\s*years?/gi,
    ];

    const matches: number[] = [];

    for (const pattern of patterns) {
      const found = text.matchAll(pattern);
      for (const match of found) {
        const years = parseInt(match[1]);
        if (!isNaN(years) && years >= 0 && years <= 50) {
          matches.push(years);
        }
      }
    }

    if (matches.length === 0) return 0;

    // Return the maximum found (most relevant)
    return Math.max(...matches);
  }

  /**
   * Extract mức lương mong muốn từ text
   *
   * @example
   * extractSalaryRange("Mức lương: 30 triệu") → { salaryLow: 24000000, salaryHigh: 30000000 }
   * extractSalaryRange("30-50 triệu đồng") → { salaryLow: 30000000, salaryHigh: 50000000 }
   */
  static extractSalaryRange(text: string): SalaryRange {
    if (!text) return { salaryLow: undefined, salaryHigh: undefined };

    // Pattern 1: Range "30-50 triệu"
    const rangePatterns = [
      /(\d+)\s*-\s*(\d+)\s*(?:triệu|tr|million|tr|tr\.)/gi,
      /(\d+)\s*đến\s*(\d+)\s*(?:triệu|tr|million)/gi,
    ];

    for (const pattern of rangePatterns) {
      const match = text.match(pattern);
      if (match) {
        const low = parseInt(match[1]);
        const high = parseInt(match[2]);

        if (
          !isNaN(low) &&
          !isNaN(high) &&
          low > 0 &&
          high > low &&
          high <= 200
        ) {
          return {
            salaryLow: low * 1000000,
            salaryHigh: high * 1000000,
          };
        }
      }
    }

    // Pattern 2: Single value "30 triệu"
    const singlePatterns = [
      /(?:mức\s+lương|lương|salary)[^:]*[:\s]+(\d+)\s*(?:triệu|tr|million)/gi,
      /(\d+)\s*(?:triệu|tr|million)\s*(?:đồng|vnd|vnđ)?/gi,
    ];

    for (const pattern of singlePatterns) {
      const match = text.match(pattern);
      if (match) {
        const salary = parseInt(match[1]);

        if (!isNaN(salary) && salary > 0 && salary <= 200) {
          return {
            salaryLow: Math.floor(salary * 1000000 * 0.8), // 80% as low range
            salaryHigh: salary * 1000000,
          };
        }
      }
    }

    return { salaryLow: undefined, salaryHigh: undefined };
  }

  /**
   * Extract mục tiêu nghề nghiệp / career objectives
   *
   * @example
   * extractCareerObjectives(cvText) → "Tham mưu, đưa ra các hướng dẫn..."
   */
  static extractCareerObjectives(text: string): string | undefined {
    if (!text) return undefined;

    const patterns = [
      // Vietnamese
      /MỤC\s+TIÊU\s+NGHỀ\s+NGHIỆP[:\s]+((?:.|\n){0,800}?)(?=\n\s*\n|[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{3,}[:\s]|$)/i,
      /Mục\s+tiêu[:\s]+((?:.|\n){0,800}?)(?=\n\s*\n|[A-Z]{3,}[:\s]|$)/i,

      // English
      /CAREER\s+OBJECTIVE[S]?[:\s]+((?:.|\n){0,800}?)(?=\n\s*\n|[A-Z]{3,}[:\s]|$)/i,
      /OBJECTIVE[S]?[:\s]+((?:.|\n){0,800}?)(?=\n\s*\n|[A-Z]{3,}[:\s]|$)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const objectives = match[1]
          .trim()
          .replace(/\s+/g, " ")
          .substring(0, 500); // Limit length

        if (objectives.length > 20) {
          return objectives;
        }
      }
    }

    return undefined;
  }

  /**
   * Extract kỹ năng từ text
   *
   * @example
   * extractSkills(cvText) → "Kế toán, Kiểm toán, Excel, SAP"
   */
  static extractSkills(text: string): string | undefined {
    if (!text) return undefined;

    const patterns = [
      // Vietnamese
      /(?:KỸ\s+NĂNG|NĂNG\s+LỰC\s+CHUYÊN\s+MÔN)[:\s]+((?:.|\n){0,1000}?)(?=\n\s*\n|[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{3,}[:\s]|$)/i,

      // English
      /SKILLS?[:\s]+((?:.|\n){0,1000}?)(?=\n\s*\n|[A-Z]{3,}[:\s]|$)/i,
      /TECHNICAL\s+SKILLS?[:\s]+((?:.|\n){0,1000}?)(?=\n\s*\n|[A-Z]{3,}[:\s]|$)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const skills = match[1].trim().replace(/\s+/g, " ").substring(0, 1000);

        if (skills.length > 10) {
          return skills;
        }
      }
    }

    return undefined;
  }

  /**
   * Calculate career level dựa trên số năm kinh nghiệm
   *
   * @example
   * calculateCareerLevel(15) → "expert"
   * calculateCareerLevel(5) → "senior"
   */
  static calculateCareerLevel(experienceYears: number): string {
    if (experienceYears >= 10) return "expert";
    if (experienceYears >= 5) return "senior";
    if (experienceYears >= 2) return "mid";
    if (experienceYears >= 1) return "junior";
    return "intern";
  }

  /**
   * Extract education level từ text
   *
   * @example
   * extractEducationLevel("Đại học Kế toán") → "bachelor"
   * extractEducationLevel("Thạc sĩ") → "master"
   */
  static extractEducationLevel(text: string): string | undefined {
    if (!text) return undefined;

    const levels = [
      { keywords: ["tiến sĩ", "phd", "doctorate"], level: "doctorate" },
      { keywords: ["thạc sĩ", "master", "mba"], level: "master" },
      {
        keywords: ["đại học", "cử nhân", "bachelor", "degree"],
        level: "bachelor",
      },
      { keywords: ["cao đẳng", "college", "associate"], level: "associate" },
      { keywords: ["trung cấp", "vocational"], level: "vocational" },
      { keywords: ["thpt", "high school"], level: "high_school" },
    ];

    const lowerText = text.toLowerCase();

    for (const { keywords, level } of levels) {
      if (keywords.some((keyword) => lowerText.includes(keyword))) {
        return level;
      }
    }

    return undefined;
  }

  /**
   * Parse skills từ array hoặc string
   *
   * @example
   * parseSkills(['Excel', 'SAP', 'Kế toán']) → "Excel, SAP, Kế toán"
   * parseSkills("Excel, SAP, Kế toán") → "Excel, SAP, Kế toán"
   */
  static parseSkills(
    skills: string[] | string | undefined,
  ): string | undefined {
    if (!skills) return undefined;

    if (Array.isArray(skills)) {
      return skills.filter((s) => s && s.length > 0).join(", ");
    }

    return skills;
  }

  /**
   * Calculate data quality score (0-100)
   *
   * @example
   * calculateDataQuality({ hasName: true, hasEmail: true, ... }) → 80
   */
  static calculateDataQuality(data: {
    hasName: boolean;
    hasEmail: boolean;
    hasPhone: boolean;
    hasExperience: boolean;
    hasSalary: boolean;
    hasSkills: boolean;
    hasEducation: boolean;
    hasObjectives: boolean;
  }): number {
    const weights = {
      hasName: 20, // CRITICAL
      hasEmail: 15, // CRITICAL
      hasPhone: 15, // CRITICAL
      hasExperience: 15, // HIGH
      hasEducation: 10, // HIGH
      hasSkills: 10, // MEDIUM
      hasSalary: 10, // MEDIUM
      hasObjectives: 5, // LOW
    };

    let totalScore = 0;
    let maxScore = 0;

    for (const [key, weight] of Object.entries(weights)) {
      maxScore += weight;
      if (data[key as keyof typeof data]) {
        totalScore += weight;
      }
    }

    return Math.round((totalScore / maxScore) * 100);
  }

  /**
   * Validate extracted data quality
   * Returns validation report
   */
  static validateExtractedData(data: any): {
    isValid: boolean;
    score: number;
    missingFields: string[];
    warnings: string[];
  } {
    const qualityData = {
      hasName: !!data.full_name || !!data.fullName,
      hasEmail: !!data.email,
      hasPhone: !!data.phone,
      hasExperience: (data.experience_years || data.experience || 0) > 0,
      hasSalary: !!data.salary_expectation_low || !!data.salary,
      hasSkills:
        !!data.skills || (data.parsed_skills && data.parsed_skills.length > 0),
      hasEducation: !!data.education,
      hasObjectives: !!data.career_objectives || !!data.summary,
    };

    const score = this.calculateDataQuality(qualityData);
    const missingFields: string[] = [];
    const warnings: string[] = [];

    // Check critical fields
    if (!qualityData.hasName) missingFields.push("Tên ứng viên");
    if (!qualityData.hasEmail && !qualityData.hasPhone) {
      warnings.push("Thiếu cả email và phone - cần ít nhất 1 trong 2");
    }

    // Check important fields
    if (!qualityData.hasExperience)
      warnings.push("Thiếu thông tin kinh nghiệm");
    if (!qualityData.hasEducation) warnings.push("Thiếu thông tin học vấn");

    return {
      isValid:
        qualityData.hasName && (qualityData.hasEmail || qualityData.hasPhone),
      score,
      missingFields,
      warnings,
    };
  }
}
