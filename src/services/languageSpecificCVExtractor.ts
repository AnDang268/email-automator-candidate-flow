/**
 * 🌐 LANGUAGE-SPECIFIC CV EXTRACTOR
 *
 * Hệ thống trích xuất CV theo ngôn ngữ với độ chính xác cao
 * - Tự động detect ngôn ngữ
 * - Parser riêng cho tiếng Việt và tiếng Anh
 * - Cải thiện đáng kể độ chính xác extraction
 */

import { supabase } from "@/integrations/supabase/client";

export interface CVData {
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  linkedin_url?: string;
  gender?: string;
  skills?: string;
  experience?: string;
  education?: string;
  extractedText: string;
  language: "vietnamese" | "english" | "mixed";
  confidence_score: number;
  extraction_method: string;
}

export interface ExtractionResult {
  success: boolean;
  data?: CVData;
  errors: string[];
  warnings: string[];
  processing_time: number;
}

export class LanguageSpecificCVExtractor {
  /**
   * 🎯 MAIN EXTRACTION WORKFLOW
   * Tự động detect ngôn ngữ và sử dụng parser phù hợp
   */
  static async extractCV(
    text: string,
    fileName?: string,
  ): Promise<ExtractionResult> {
    const startTime = Date.now();
    const result: ExtractionResult = {
      success: false,
      errors: [],
      warnings: [],
      processing_time: 0,
    };

    try {
      console.log(
        `🚀 Starting language-specific CV extraction for: ${fileName || "unknown"}`,
      );

      // Step 1: Validate and clean text
      if (!text || text.length < 20) {
        result.errors.push("Text too short for meaningful extraction");
        return this.handleFallback(fileName, result, startTime);
      }

      const cleanedText = this.intelligentTextCleaning(text);
      if (!cleanedText || cleanedText.length < 20) {
        result.errors.push("Cleaned text insufficient");
        return this.handleFallback(fileName, result, startTime);
      }

      // Step 2: Language detection
      const language = this.detectLanguage(cleanedText);
      console.log(`🔍 Detected language: ${language}`);

      // Step 3: Use appropriate parser
      let cvData: CVData | null = null;

      switch (language) {
        case "vietnamese":
          cvData = this.extractVietnameseCV(cleanedText, fileName);
          break;
        case "english":
          cvData = this.extractEnglishCV(cleanedText, fileName);
          break;
        case "mixed":
          cvData = this.extractMixedLanguageCV(cleanedText, fileName);
          break;
      }

      if (!cvData || (!cvData.full_name && !cvData.email)) {
        result.errors.push("No valid candidate information extracted");
        return this.handleFallback(fileName, result, startTime);
      }

      // Step 4: Post-processing validation
      cvData = this.validateAndEnhanceData(cvData, language);

      result.success = true;
      result.data = cvData;
      result.processing_time = Date.now() - startTime;

      console.log(
        `✅ Language-specific extraction completed in ${result.processing_time}ms:`,
        {
          name: cvData.full_name,
          email: cvData.email,
          language: cvData.language,
          confidence: Math.round(cvData.confidence_score * 100) + "%",
          method: cvData.extraction_method,
        },
      );

      return result;
    } catch (error) {
      result.errors.push(`Extraction failed: ${error.message}`);
      result.processing_time = Date.now() - startTime;
      console.error("❌ Language-specific extraction error:", error);
      return result;
    }
  }

  /**
   * 🧹 INTELLIGENT TEXT CLEANING
   * Loại bỏ PDF artifacts nhưng bảo toàn nội dung có ý nghĩa
   */
  private static intelligentTextCleaning(text: string): string {
    if (!text) return "";

    let cleaned = text;

    // Step 1: Remove obvious PDF metadata
    const pdfArtifacts = [
      /Skia\/PDF[^a-zA-Z\u00C0-\u1EF9]*/g,
      /GoogleDocsRenderer[^a-zA-Z\u00C0-\u1EF9]*/g,
      /Type\s+Font\s+BaseFont\s+ArialMT/gi,
      /BaseFont\s+ArialMT\s+Encoding\s+WinAnsiEncoding/gi,
      /FontDescriptor\s+\d+\s+\d+\s+R/gi,
      /^mailto:/gm,
    ];

    pdfArtifacts.forEach((pattern) => {
      cleaned = cleaned.replace(pattern, " ");
    });

    // Step 2: Extract readable segments
    const readableSegments =
      cleaned.match(/[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,().]{8,}/g) || [];

    if (readableSegments.length > 0) {
      // Filter segments with good readability ratio
      const goodSegments = readableSegments.filter((segment) => {
        const readableChars = segment.match(
          /[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,()]/g,
        );
        const readableRatio = readableChars
          ? readableChars.length / segment.length
          : 0;
        return readableRatio > 0.6; // At least 60% readable
      });

      if (goodSegments.length > 0) {
        cleaned = goodSegments.join(" ");
      }
    }

    // Step 3: Final normalization
    cleaned = cleaned
      .replace(/\s+/g, " ")
      .replace(/([.!?])\s*([A-Z\u00C0-\u1EF9])/g, "$1 $2")
      .trim();

    console.log(
      `🧹 Text cleaning: ${text.length} → ${cleaned.length} chars (${Math.round((cleaned.length / text.length) * 100)}% retained)`,
    );
    return cleaned;
  }

  /**
   * 🔍 LANGUAGE DETECTION
   * Phát hiện ngôn ngữ chính xác cho CV
   */
  private static detectLanguage(
    text: string,
  ): "vietnamese" | "english" | "mixed" {
    const lowerText = text.toLowerCase();

    // Count Vietnamese diacritics
    const vietnameseChars = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
      ) || []
    ).length;
    const vietnameseRatio = vietnameseChars / text.length;

    // Check for Vietnamese keywords
    const vietnameseKeywords = [
      "họ và tên",
      "họ tên",
      "điện thoại",
      "địa chỉ",
      "kinh nghiệm",
      "học vấn",
      "kỹ năng",
      "năm sinh",
      "giới tính",
      "quốc tịch",
      "thông tin cá nhân",
      "liên hệ",
      "mục tiêu",
      "sở thích",
    ];

    const vietnameseKeywordCount = vietnameseKeywords.reduce(
      (count, keyword) => {
        return count + (lowerText.includes(keyword) ? 1 : 0);
      },
      0,
    );

    // Check for English keywords
    const englishKeywords = [
      "full name",
      "email",
      "phone",
      "address",
      "experience",
      "education",
      "skills",
      "objective",
      "summary",
      "contact",
      "personal information",
      "work experience",
      "qualifications",
    ];

    const englishKeywordCount = englishKeywords.reduce((count, keyword) => {
      return count + (lowerText.includes(keyword) ? 1 : 0);
    }, 0);

    // Decision logic
    if (vietnameseRatio > 0.01 || vietnameseKeywordCount >= 2) {
      return englishKeywordCount >= 2 ? "mixed" : "vietnamese";
    } else if (englishKeywordCount >= 2) {
      return "english";
    } else {
      return vietnameseRatio > 0.005 ? "vietnamese" : "english";
    }
  }

  /**
   * 🇻🇳 VIETNAMESE CV EXTRACTION
   * Chuyên biệt cho CV tiếng Việt
   */
  private static extractVietnameseCV(
    text: string,
    fileName?: string,
  ): CVData | null {
    console.log("🇻🇳 Extracting Vietnamese CV...");

    const extractors = {
      name: () => this.extractVietnameseName(text, fileName),
      email: () => this.extractEmail(text),
      phone: () => this.extractVietnamesePhone(text),
      address: () => this.extractVietnameseAddress(text),
      linkedin: () => this.extractLinkedIn(text),
      skills: () => this.extractVietnameseSkills(text),
      experience: () => this.extractVietnameseExperience(text),
      education: () => this.extractVietnameseEducation(text),
    };

    const extracted = {};
    Object.entries(extractors).forEach(([key, extractor]) => {
      try {
        extracted[key] = extractor() || "";
      } catch (error) {
        console.warn(`Vietnamese ${key} extraction failed:`, error.message);
        extracted[key] = "";
      }
    });

    const extractedData = extracted as Record<string, string>;

    if (!extractedData.name && !extractedData.email) {
      return null;
    }

    const confidence = this.calculateConfidence(extractedData, "vietnamese");

    return {
      full_name: extractedData.name || this.generateFallbackName(fileName),
      email: extractedData.email,
      phone: extractedData.phone,
      address: extractedData.address,
      linkedin_url: extractedData.linkedin,
      gender: undefined,
      skills: extractedData.skills,
      experience: extractedData.experience,
      education: extractedData.education,
      extractedText: text,
      language: "vietnamese",
      confidence_score: confidence,
      extraction_method: "language-specific-vietnamese",
    };
  }

  /**
   * 🇺🇸 ENGLISH CV EXTRACTION
   * Chuyên biệt cho CV tiếng Anh
   */
  private static extractEnglishCV(
    text: string,
    fileName?: string,
  ): CVData | null {
    console.log("🇺🇸 Extracting English CV...");

    const extractors = {
      name: () => this.extractEnglishName(text, fileName),
      email: () => this.extractEmail(text),
      phone: () => this.extractEnglishPhone(text),
      address: () => this.extractEnglishAddress(text),
      linkedin: () => this.extractLinkedIn(text),
      skills: () => this.extractEnglishSkills(text),
      experience: () => this.extractEnglishExperience(text),
      education: () => this.extractEnglishEducation(text),
    };

    const extracted = {};
    Object.entries(extractors).forEach(([key, extractor]) => {
      try {
        extracted[key] = extractor() || "";
      } catch (error) {
        console.warn(`English ${key} extraction failed:`, error.message);
        extracted[key] = "";
      }
    });

    if (!extracted.name && !extracted.email) {
      return null;
    }

    const confidence = this.calculateConfidence(extracted, "english");

    return {
      full_name: extracted.name || this.generateFallbackName(fileName),
      email: extracted.email,
      phone: extracted.phone,
      address: extracted.address,
      linkedin_url: extracted.linkedin,
      gender: undefined,
      skills: extracted.skills,
      experience: extracted.experience,
      education: extracted.education,
      extractedText: text,
      language: "english",
      confidence_score: confidence,
      extraction_method: "language-specific-english",
    };
  }

  /**
   * 🌐 MIXED LANGUAGE CV EXTRACTION
   * Xử lý CV hỗn hợp tiếng Việt + tiếng Anh
   */
  private static extractMixedLanguageCV(
    text: string,
    fileName?: string,
  ): CVData | null {
    console.log("🌐 Extracting Mixed Language CV...");

    // Try both Vietnamese and English patterns
    const vietnameseResult = this.extractVietnameseCV(text, fileName);
    const englishResult = this.extractEnglishCV(text, fileName);

    if (!vietnameseResult && !englishResult) {
      return null;
    }

    // Combine best results from both
    const combined = {
      full_name: vietnameseResult?.full_name || englishResult?.full_name || "",
      email: vietnameseResult?.email || englishResult?.email || "",
      phone: vietnameseResult?.phone || englishResult?.phone || "",
      address: vietnameseResult?.address || englishResult?.address || "",
      linkedin_url:
        vietnameseResult?.linkedin_url || englishResult?.linkedin_url || "",
      skills: vietnameseResult?.skills || englishResult?.skills || "",
      experience:
        vietnameseResult?.experience || englishResult?.experience || "",
      education: vietnameseResult?.education || englishResult?.education || "",
    };

    const confidence = this.calculateConfidence(combined, "mixed");

    return {
      ...combined,
      gender: undefined,
      extractedText: text,
      language: "mixed",
      confidence_score: confidence,
      extraction_method: "language-specific-mixed",
    };
  }

  /**
   * 🇻🇳 VIETNAMESE NAME EXTRACTION
   * Patterns đặc biệt cho tên tiếng Việt
   */
  private static extractVietnameseName(
    text: string,
    fileName?: string,
  ): string {
    console.log("👤 Extracting Vietnamese name...");

    const patterns = [
      // Standard Vietnamese patterns
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})/gi,
      // Name before contact info
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})[\s\n]*(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+84|0)[1-9]\d{8,9})/gi,
      // Document header (first 3 lines)
      /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})$/gm,
    ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(
            /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s.,-]{2,40})/,
          );

          if (nameMatch) {
            const name = nameMatch[1].trim();
            if (this.isValidVietnameseName(name)) {
              console.log(`✅ Found Vietnamese name: "${name}"`);
              return this.formatName(name);
            }
          }
        }
      }
    }

    // Try filename extraction
    const filenameName = this.extractNameFromFilename(fileName || "");
    if (filenameName && this.isValidVietnameseName(filenameName)) {
      console.log(`✅ Using filename extraction: "${filenameName}"`);
      return this.formatName(filenameName);
    }

    return "";
  }

  /**
   * 🇺🇸 ENGLISH NAME EXTRACTION
   * Patterns đặc biệt cho tên tiếng Anh
   */
  private static extractEnglishName(text: string, fileName?: string): string {
    console.log("👤 Extracting English name...");

    const patterns = [
      // Standard English patterns
      /(?:Full\s+Name|Name)[:\s]+([A-Z][a-zA-Z\s]{2,40})/gi,
      /(?:Candidate|Applicant)[:\s]+([A-Z][a-zA-Z\s]{2,40})/gi,
      // Name before email/phone
      /([A-Z][a-zA-Z\s]{2,40})[\s\n]*(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|[+]?[0-9\s-()]{10,15})/gi,
      // Document header
      /^([A-Z][A-Z\s]{4,40})$/gm,
    ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(/([A-Z][a-zA-Z\s.,-]{2,40})/);

          if (nameMatch) {
            const name = nameMatch[1].trim();
            if (this.isValidEnglishName(name)) {
              console.log(`✅ Found English name: "${name}"`);
              return this.formatName(name);
            }
          }
        }
      }
    }

    // Try filename extraction
    const filenameName = this.extractNameFromFilename(fileName || "");
    if (filenameName && this.isValidEnglishName(filenameName)) {
      console.log(`✅ Using filename extraction: "${filenameName}"`);
      return this.formatName(filenameName);
    }

    return "";
  }

  /**
   * 📱 VIETNAMESE PHONE EXTRACTION
   */
  private static extractVietnamesePhone(text: string): string {
    const patterns = [
      // Vietnamese mobile patterns
      /\b(?:\+84|84)?[\s\-.]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g,
      // Labeled patterns
      /(?:SĐT|Điện\s+thoại|Di\s+động|Phone|Mobile)[:\s]*(\+?84?[\s\-.]?0?[1-9][\d\s\-()]{8,12})/gi,
    ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match.replace(/[^\d+]/g, "");
          if (this.isValidVietnamesePhone(cleanPhone)) {
            return cleanPhone;
          }
        }
      }
    }

    return "";
  }

  /**
   * 📱 ENGLISH PHONE EXTRACTION
   */
  private static extractEnglishPhone(text: string): string {
    const patterns = [
      // US/International patterns
      /\b(?:\+1)?[\s\-.]?\d{3}[\s\-.]?\d{3}[\s\-.]?\d{4}\b/g,
      /(?:Phone|Tel|Mobile)[:\s]*(\+?[\d\s-()]{10,15})/gi,
    ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match.replace(/[^\d+]/g, "");
          if (this.isValidInternationalPhone(cleanPhone)) {
            return cleanPhone;
          }
        }
      }
    }

    return "";
  }

  // VIETNAMESE CONTENT EXTRACTORS
  private static extractVietnameseAddress(text: string): string {
    const patterns = [
      /(?:Địa\s*chỉ)[:\s]+([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,100})/gi,
      /(?:TP\.|Thành phố|Tỉnh)\s+([a-zA-ZÀ-ỹĐđ0-9\s,.-]{5,50})/gi,
    ];

    return this.extractWithPatterns(patterns, text, "address");
  }

  private static extractVietnameseSkills(text: string): string {
    const patterns = [
      /(?:Kỹ\s*năng)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
      /(?:Chuyên môn)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "skills");
  }

  private static extractVietnameseExperience(text: string): string {
    const patterns = [
      /(?:Kinh\s*nghiệm|Kinh nghiệm làm việc)[:\s]+([\s\S]{10,1000}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "experience");
  }

  private static extractVietnameseEducation(text: string): string {
    const patterns = [
      /(?:Học\s*vấn|Trình độ học vấn)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "education");
  }

  // ENGLISH CONTENT EXTRACTORS
  private static extractEnglishAddress(text: string): string {
    const patterns = [
      /(?:Address|Location)[:\s]+([a-zA-Z0-9\s,.-]{10,100})/gi,
      /\d+\s+[a-zA-Z\s,.-]{5,50}/g,
    ];

    return this.extractWithPatterns(patterns, text, "address");
  }

  private static extractEnglishSkills(text: string): string {
    const patterns = [
      /(?:Skills|Technical Skills|Competencies)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "skills");
  }

  private static extractEnglishExperience(text: string): string {
    const patterns = [
      /(?:Experience|Work Experience|Employment)[:\s]+([\s\S]{10,1000}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "experience");
  }

  private static extractEnglishEducation(text: string): string {
    const patterns = [
      /(?:Education|Academic Background|Qualifications)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
    ];

    return this.extractWithPatterns(patterns, text, "education");
  }

  // UNIVERSAL EXTRACTORS
  private static extractEmail(text: string): string {
    const emailPattern =
      /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;

    let match;
    while ((match = emailPattern.exec(text)) !== null) {
      const email = match[1].toLowerCase().trim();
      if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
        return email;
      }
    }

    return "";
  }

  private static extractLinkedIn(text: string): string {
    const linkedinPattern =
      /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)([a-zA-Z0-9-]+)/gi;
    const match = text.match(linkedinPattern);
    return match ? `https://${match[0]}` : "";
  }

  // VALIDATION METHODS
  private static isValidVietnameseName(name: string): boolean {
    if (!name || name.length < 2 || name.length > 60) return false;

    const words = name.trim().split(/\s+/);
    if (words.length < 2 || words.length > 8) return false;

    // Check for Vietnamese family names
    const vietnameseFamilyNames = [
      "nguyễn",
      "trần",
      "lê",
      "phạm",
      "hoàng",
      "huỳnh",
      "phan",
      "vũ",
      "võ",
      "đặng",
      "bùi",
      "đỗ",
      "hồ",
      "ngô",
      "dương",
      "lý",
      "mai",
      "cao",
      "lam",
      "minh",
    ];

    const firstWord = words[0].toLowerCase();
    const hasVietnameseFamily = vietnameseFamilyNames.includes(firstWord);

    // Check for valid characters
    const validPattern = /^[A-Za-zÀ-ỹĐđ\s.,-]+$/;
    const validChars = validPattern.test(name);

    // Check for PDF metadata
    const isPDFMetadata = this.containsPDFMetadata(name);

    return (
      !isPDFMetadata && validChars && (hasVietnameseFamily || words.length >= 2)
    );
  }

  private static isValidEnglishName(name: string): boolean {
    if (!name || name.length < 2 || name.length > 60) return false;

    const words = name.trim().split(/\s+/);
    if (words.length < 2 || words.length > 6) return false;

    // Check for valid English name pattern
    const validPattern = /^[A-Za-z\s.,-]+$/;
    const validChars = validPattern.test(name);

    // Check for PDF metadata
    const isPDFMetadata = this.containsPDFMetadata(name);

    // Check for common English names patterns
    const hasValidPattern = /^[A-Z][a-z]+(\s+[A-Z][a-z]+)+$/.test(name);

    return !isPDFMetadata && validChars && hasValidPattern;
  }

  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) return false;

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Vietnamese patterns
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/, // 0xxxxxxxxx
      /^\+84[1-9]\d{8,9}$/, // +84xxxxxxxxx
      /^84[1-9]\d{8,9}$/, // 84xxxxxxxxx
    ];

    return vietnamesePatterns.some((pattern) => pattern.test(cleanPhone));
  }

  private static isValidInternationalPhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) return false;

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // International patterns
    const patterns = [
      /^\+?1\d{10}$/, // US: +1xxxxxxxxxx
      /^\+?\d{10,14}$/, // General international
    ];

    return patterns.some((pattern) => pattern.test(cleanPhone));
  }

  // UTILITY METHODS
  private static extractWithPatterns(
    patterns: RegExp[],
    text: string,
    type: string,
  ): string {
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const content = match[1].trim();
        if (this.isValidContent(content)) {
          console.log(`✅ Found ${type}: ${content.substring(0, 50)}...`);
          return content.substring(0, type === "experience" ? 1000 : 500);
        }
      }
    }
    return "";
  }

  private static isValidContent(content: string): boolean {
    if (!content || content.length < 5) return false;

    const readableChars = content.match(/[a-zA-ZÀ-ỹĐđ0-9\s,.-]/g);
    const readableRatio = readableChars
      ? readableChars.length / content.length
      : 0;

    return readableRatio > 0.6;
  }

  private static containsPDFMetadata(text: string): boolean {
    const metadataKeywords = [
      "google docs renderer",
      "skia/pdf",
      "basefont arialmt",
      "type font",
      "encoding winansi",
      "fontdescriptor",
    ];

    const lowerText = text.toLowerCase();
    return metadataKeywords.some((keyword) => lowerText.includes(keyword));
  }

  private static formatName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";

    // Handle underscore-separated names (NGUYEN_VAN_A.pdf)
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,5}\.pdf$/i)) {
      const baseName = fileName.replace(/\.pdf$/i, "");
      const parts = baseName.split("_");

      // Filter out job titles
      const nameParts = parts.filter(
        (part) =>
          !["BACKEND", "FRONTEND", "DEVELOPER", "ENGINEER", "CV"].includes(
            part.toUpperCase(),
          ),
      );

      if (nameParts.length >= 2 && nameParts.length <= 5) {
        return nameParts
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");
      }
    }

    return "";
  }

  private static calculateConfidence(
    data: Record<string, unknown>,
    language: string,
  ): number {
    let score = 0;

    if (
      data.name &&
      data.name !== "Unknown" &&
      !data.name.startsWith("Candidate ")
    )
      score += 0.3;
    if (data.email) score += 0.25;
    if (data.phone) score += 0.2;
    if (data.address) score += 0.05;
    if (data.skills) score += 0.05;
    if (data.experience) score += 0.05;
    if (data.education) score += 0.05;
    if (data.linkedin_url) score += 0.05;

    // Language-specific bonus
    if (language === "vietnamese" || language === "english") {
      score += 0.1; // Bonus for clear language detection
    }

    return Math.min(score, 1.0);
  }

  private static validateAndEnhanceData(
    cvData: CVData,
    language: string,
  ): CVData {
    // Clean and validate all text fields
    return {
      ...cvData,
      full_name: cvData.full_name?.trim() || "",
      email: cvData.email?.toLowerCase().trim() || "",
      phone: cvData.phone?.replace(/[^\d+]/g, "") || "",
      address: cvData.address?.trim() || undefined,
      skills: cvData.skills?.trim() || undefined,
      experience: cvData.experience?.trim() || undefined,
      education: cvData.education?.trim() || undefined,
    };
  }

  private static generateFallbackName(fileName: string): string {
    if (fileName) {
      const baseName = fileName
        .replace(/\.(pdf|doc|docx)$/i, "")
        .replace(/[_-]/g, " ");
      if (baseName.length > 3) {
        return this.formatName(baseName);
      }
    }

    return `Candidate ${Date.now().toString().slice(-6)}`;
  }

  private static handleFallback(
    fileName: string,
    result: ExtractionResult,
    startTime: number,
  ): ExtractionResult {
    // Try filename extraction as last resort
    const fallbackName = this.extractNameFromFilename(fileName || "");

    if (fallbackName) {
      result.success = true;
      result.data = {
        full_name: fallbackName,
        email: "",
        phone: "",
        address: undefined,
        linkedin_url: undefined,
        gender: undefined,
        skills: undefined,
        experience: undefined,
        education: undefined,
        extractedText: `Filename-based extraction from: ${fileName}`,
        language: "mixed",
        confidence_score: 0.3,
        extraction_method: "filename-fallback",
      };
      result.warnings.push("Used filename-based extraction only");
    }

    result.processing_time = Date.now() - startTime;
    return result;
  }
}
