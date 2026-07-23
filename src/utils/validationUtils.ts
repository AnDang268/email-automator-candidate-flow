/**
 * Validation utilities for candidate data
 * Handles email, phone, and content validation with proper Unicode support
 */

export class ValidationUtils {
  /**
   * Validate email format with comprehensive checks
   */
  static isValidEmail(email: string): boolean {
    if (!email || typeof email !== "string") {
      return false;
    }

    // Clean the email
    const cleanEmail = email.trim().toLowerCase();

    // Basic length check
    if (cleanEmail.length < 5 || cleanEmail.length > 100) {
      return false;
    }

    // Check for placeholder emails - ENHANCED for PDF import
    const placeholderPatterns = [
      "@candidate.local",
      "@example.com",
      "@test.com",
      "@placeholder.com",
      "noemail@",
      "unknown@",
      "temp@",
      "fake@",
      "dummy@",
      "sample@",
      "no-email@",
      "extract@",
      "pdf@",
    ];

    if (placeholderPatterns.some((pattern) => cleanEmail.includes(pattern))) {
      console.warn(
        `❌ Email validation failed - placeholder detected: ${cleanEmail}`,
      );
      return false;
    }

    // ENHANCED: Check for PDF metadata terms that sometimes get extracted as emails
    const metadataTerms = [
      "font",
      "arial",
      "times",
      "calibri",
      "obj",
      "stream",
      "endobj",
    ];
    const emailParts = cleanEmail.split("@");
    if (metadataTerms.some((term) => emailParts[0].includes(term))) {
      console.warn(
        `❌ Email validation failed - metadata term detected: ${cleanEmail}`,
      );
      return false;
    }

    // Comprehensive email regex with Unicode support
    const emailRegex =
      /^[a-zA-Z0-9](?:[a-zA-Z0-9._+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;

    if (!emailRegex.test(cleanEmail)) {
      return false;
    }

    // Additional checks for common issues
    if (
      cleanEmail.includes("..") ||
      cleanEmail.startsWith(".") ||
      cleanEmail.endsWith(".")
    ) {
      return false;
    }

    // Check for invalid characters after @
    const [, domain] = cleanEmail.split("@");
    if (
      domain &&
      (domain.includes("_") || domain.startsWith("-") || domain.endsWith("-"))
    ) {
      return false;
    }

    return true;
  }

  /**
   * Validate Vietnamese phone number format - ENHANCED
   */
  static isValidPhone(phone: string): boolean {
    if (!phone || typeof phone !== "string") {
      return false;
    }

    // Clean the phone number
    const cleanPhone = phone.replace(/[\s\-()\\+.]/g, "");

    // Basic length check
    if (cleanPhone.length < 9 || cleanPhone.length > 15) {
      return false;
    }

    // ENHANCED: Check for garbled patterns from PDF extraction
    // Pattern 1: Mixed letters and numbers that aren't valid phone patterns
    if (/[a-zA-Z]/.test(cleanPhone)) {
      console.warn(`❌ Phone validation failed - contains letters: ${phone}`);
      return false;
    }

    // Pattern 2: Too many repeated digits (likely extraction error)
    const digitCount: Record<string, number> = {};
    for (const digit of cleanPhone) {
      digitCount[digit] = (digitCount[digit] || 0) + 1;
    }
    const maxRepeats = Math.max(...Object.values(digitCount));
    if (maxRepeats > cleanPhone.length * 0.7) {
      console.warn(
        `❌ Phone validation failed - too many repeated digits: ${phone}`,
      );
      return false;
    }

    // Check if it's all digits (with optional leading +)
    const phoneRegex = /^(\+84|84|0)?[0-9]{8,11}$/;
    if (!phoneRegex.test(cleanPhone)) {
      return false;
    }

    // Vietnamese phone number patterns - ENHANCED validation
    const vnPatterns = [
      /^(\+84|84)?0?[1-9][0-9]{8}$/, // Mobile: 10 digits starting with 0x
      /^(\+84|84)?[1-9][0-9]{8}$/, // Mobile: 9 digits without leading 0
      /^(\+84|84)?0?2[0-9]{8,9}$/, // Landline: starts with 02, 10-11 digits
      /^(\+84|84)?0?[3-9][0-9]{8}$/, // Mobile: starts with 03-09
      /^(\+84|84)?0?[4-9][0-9]{9,10}$/, // Extended landline: starts with 04-09, 11-12 digits
    ];

    const isValidPattern = vnPatterns.some((pattern) =>
      pattern.test(cleanPhone),
    );

    if (!isValidPattern) {
      console.warn(
        `❌ Phone validation failed - invalid Vietnamese pattern: ${phone}`,
      );
      return false;
    }

    return true;
  }

  /**
   * Validate candidate name - ENHANCED for PDF import
   */
  static isValidName(name: string): boolean {
    if (!name || typeof name !== "string") {
      return false;
    }

    let cleanName = name.trim();

    // Basic length check
    if (cleanName.length < 2 || cleanName.length > 100) {
      return false;
    }

    // Check for placeholder names
    const placeholderNames = [
      "unknown candidate",
      "unknown name",
      "no name",
      "candidate",
      "test",
      "example",
      "placeholder",
      "temp",
      "untitled",
      "extract",
      "dummy",
      "sample",
    ];

    if (
      placeholderNames.some((placeholder) =>
        cleanName.toLowerCase().includes(placeholder),
      )
    ) {
      return false;
    }

    // ENHANCED: Check for obvious PDF metadata or garbled text
    const metadataPatterns = [
      /^\d+\s+0\s+obj/i,
      /\/type\s*\/\w+/i,
      /\/filter\s*\/\w+/i,
      /\/length\s*\d+/i,
      /\/font/i,
      /\/page/i,
      /endobj/i,
      /stream/i,
      /endstream/i,
      /arial/i,
      /times/i,
      /calibri/i,
    ];

    if (metadataPatterns.some((pattern) => pattern.test(cleanName))) {
      console.warn(
        `❌ Name validation failed - PDF metadata detected: ${cleanName}`,
      );
      return false;
    }

    // ⭐ EARLY RETURN: Accept valid Vietnamese/English names FIRST
    // Pattern 1: Capitalized words (e.g., "Nguyễn Văn A", "John Smith")
    const looksLikeTitleCase =
      /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđa-zA-Z]*(\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđa-zA-Z]*){1,4}$/.test(
        cleanName,
      );

    // Pattern 2: ALL CAPS (common in CV headers, e.g., "BẠCH THỊ TÚ VÂN")
    const looksLikeAllCaps =
      /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+(\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+){1,4}$/.test(
        cleanName,
      );

    const wordCount = cleanName.split(/\s+/).length;

    // 🔧 NEW: Clean up common filename patterns before validation
    let processedName = cleanName;

    // Remove common CV filename suffixes that get mixed with names
    const suffixPatterns = [
      /\s*-\s*[A-Z]\d+[A-Z]*$/i, // "- A24H", "- B12C"
      /\s*-\s*(CV|Resume|curriculum|vitae)$/i, // "- CV", "- Resume"
      /\s+[A-Z]\d+[A-Z]*$/i, // " A24H", " B12C" (no dash)
      /\s+(CV|Resume|curriculum|vitae)$/i, // " CV", " Resume" (no dash)
      /\s*\(.*\)$/, // "(anything)"
      /\s*_.*$/, // "_anything"
    ];

    for (const pattern of suffixPatterns) {
      processedName = processedName.replace(pattern, "").trim();
    }

    // If we cleaned something significant, use the processed version
    if (processedName.length >= 5 && processedName !== cleanName) {
      console.log(
        `🔧 Name cleaned for validation: "${cleanName}" → "${processedName}"`,
      );
      cleanName = processedName;
    }

    // CRITICAL: Reject obvious non-names even if pattern matches
    const nonNameKeywords = [
      "CONTENT",
      "MARKETING",
      "MANAGER",
      "DIRECTOR",
      "ENGINEER",
      "DEVELOPER",
      "CÔNG TY",
      "COMPANY",
      "CORPORATION",
      "TRUYỀN THÔNG",
      "MEDIA",
      "ĐẠI HỌC",
      "UNIVERSITY",
      "COLLEGE",
      "SCHOOL",
      "TRƯỜNG",
      "KINH NGHIỆM",
      "EXPERIENCE",
      "EDUCATION",
      "HỌC VẤN",
    ];

    const hasNonNameKeyword = nonNameKeywords.some((keyword) =>
      cleanName.toUpperCase().includes(keyword),
    );

    if (
      (looksLikeTitleCase || looksLikeAllCaps) &&
      wordCount >= 2 &&
      wordCount <= 5 &&
      cleanName.length >= 5 &&
      !hasNonNameKeyword
    ) {
      console.log(
        `✅ Name validation passed - looks like real person name: ${cleanName} (${looksLikeTitleCase ? "Title Case" : "ALL CAPS"})`,
      );
      return true; // Accept immediately
    }

    // ENHANCED: Check for garbled patterns common in PDF extraction errors
    // Pattern 1: Mixed case without proper capitalization (e.g., "miMGy", "xAqD")
    const hasGarbagePattern =
      /^[a-z]+[A-Z]+[a-z]*$/.test(cleanName) &&
      cleanName.length <= 8 &&
      !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
        cleanName,
      );

    // Pattern 2: Mixed alphanumeric like "TINj4", "b2gX2"
    const hasAlphaNumericGarbage =
      /^[A-Z]+[a-z]*[0-9]+$/.test(cleanName) && cleanName.length <= 8;

    // Pattern 3: ALL CAPS short words (likely acronyms/garbage) - NEW FIX
    const isAllCapsShort =
      /^[A-Z]{2,6}$/.test(cleanName) && cleanName.length <= 6;

    // Pattern 4: Very short mixed case without normal name patterns
    const isShortMixedCase =
      cleanName.length <= 6 &&
      /[a-z]/.test(cleanName) &&
      /[A-Z]/.test(cleanName) &&
      !/^[A-Z][a-z]+$/.test(cleanName) && // Not normal capitalization
      !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
        cleanName,
      );

    if (
      hasGarbagePattern ||
      hasAlphaNumericGarbage ||
      isAllCapsShort ||
      isShortMixedCase
    ) {
      console.warn(
        `❌ Name validation failed - garbled pattern detected: ${cleanName}`,
      );
      return false;
    }

    // Vietnamese name pattern (allows Vietnamese characters, spaces, dots, apostrophes)
    const nameRegex = /^[a-zA-ZÀ-ỹĐđ\s.'\\-]+$/;
    if (!nameRegex.test(cleanName)) {
      return false;
    }

    // Must contain at least one letter
    if (!/[a-zA-ZÀ-ỹĐđ]/.test(cleanName)) {
      return false;
    }

    // ENHANCED: Must have reasonable word structure
    const words = cleanName.split(/\s+/).filter((word) => word.length > 0);
    if (words.length === 0) {
      return false;
    }

    // Check that words are reasonable length (not all 1-2 char words)
    const reasonableWords = words.filter((word) => word.length >= 2);
    if (reasonableWords.length === 0) {
      console.warn(
        `❌ Name validation failed - no reasonable length words: ${cleanName}`,
      );
      return false;
    }

    return true;
  }

  /**
   * Validate extracted content quality - ENHANCED for PDF import
   */
  static isValidContent(
    content: string,
    isOCRProcessed: boolean = false,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!content || typeof content !== "string") {
      errors.push("Nội dung không hợp lệ");
      return { isValid: false, errors };
    }

    const cleanContent = content.trim();

    // Adjust minimum length based on processing method
    const minimumLength = isOCRProcessed ? 30 : 50;
    if (cleanContent.length < minimumLength) {
      errors.push(
        `Nội dung quá ngắn (tối thiểu ${minimumLength} ký tự cho ${isOCRProcessed ? "OCR" : "text"} processing)`,
      );
    }

    // Maximum length check
    if (cleanContent.length > 500000) {
      errors.push("Nội dung quá dài (tối đa 500KB)");
    }

    // ENHANCED: Check for excessive metadata
    const metadataRatio = this.calculateMetadataRatio(cleanContent);
    if (metadataRatio > 0.7) {
      errors.push("Nội dung chứa quá nhiều metadata PDF");
    }

    // ENHANCED: Check for meaningful text (more lenient for OCR)
    const meaningfulTextRatio = this.calculateMeaningfulTextRatio(cleanContent);
    const meaningfulThreshold = isOCRProcessed ? 0.2 : 0.3;
    if (meaningfulTextRatio < meaningfulThreshold) {
      errors.push(
        `Nội dung không chứa đủ text có ý nghĩa (${Math.round(meaningfulTextRatio * 100)}% < ${meaningfulThreshold * 100}%)`,
      );
    }

    // NEW: Check for garbled text patterns (more lenient for OCR)
    const garbageRatio = this.calculateGarbageTextRatio(cleanContent);
    const garbageThreshold = isOCRProcessed ? 0.7 : 0.5;
    if (garbageRatio > garbageThreshold) {
      errors.push(
        `Nội dung chứa quá nhiều text bị lỗi trích xuất (${Math.round(garbageRatio * 100)}% > ${garbageThreshold * 100}%)`,
      );
    }

    // NEW: Check for font metadata contamination
    if (this.containsExcessiveFontMetadata(cleanContent)) {
      errors.push("Nội dung chứa chủ yếu metadata font thay vì text thực");
    }

    // Test JSON serialization
    try {
      JSON.stringify(cleanContent);
    } catch (jsonError) {
      errors.push("Nội dung chứa ký tự không hợp lệ cho JSON");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Calculate ratio of PDF metadata in content
   */
  private static calculateMetadataRatio(content: string): number {
    const metadataPatterns = [
      /\d+\s+0\s+obj/g,
      /\/Type\s*\/\w+/g,
      /\/Filter\s*\/\w+/g,
      /\/Length\s*\d+/g,
      /\/Font/g,
      /\/Page/g,
      /endobj/g,
      /stream/g,
      /endstream/g,
      /\/ProcSet/g,
      /\/MediaBox/g,
      /\/Contents/g,
    ];

    let metadataCharCount = 0;
    metadataPatterns.forEach((pattern) => {
      const matches = content.match(pattern);
      if (matches) {
        metadataCharCount += matches.join("").length;
      }
    });

    return metadataCharCount / content.length;
  }

  /**
   * Calculate ratio of meaningful text (letters, Vietnamese characters, common words)
   */
  private static calculateMeaningfulTextRatio(content: string): number {
    // Count meaningful characters (letters, Vietnamese characters, spaces, punctuation)
    const meaningfulChars = content.match(/[a-zA-ZÀ-ỹĐđ\s.,;:!?()-]/g);
    const meaningfulCharCount = meaningfulChars ? meaningfulChars.length : 0;

    return meaningfulCharCount / content.length;
  }

  /**
   * Calculate ratio of garbled/corrupted text patterns
   */
  private static calculateGarbageTextRatio(content: string): number {
    if (!content) return 0;

    const words = content.split(/\s+/).filter((word) => word.length > 0);
    if (words.length === 0) return 1;

    let garbageWords = 0;

    for (const word of words) {
      // Check for mixed case garbage patterns like "miMGy", "xAqD"
      const hasMixedCaseGarbage =
        /^[a-z]+[A-Z]+[a-z]*$/.test(word) &&
        word.length <= 8 &&
        !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
          word,
        );

      // Check for alphanumeric garbage like "TINj4", "b2gX2"
      const hasAlphaNumericGarbage =
        /^[A-Z]+[a-z]*[0-9]+$/.test(word) && word.length <= 8;

      // Check for excessive special characters
      const specialCharRatio =
        (word.match(/[^a-zA-ZÀ-ỹĐđ0-9]/g) || []).length / word.length;
      const hasExcessiveSpecialChars =
        specialCharRatio > 0.5 && word.length > 3;

      if (
        hasMixedCaseGarbage ||
        hasAlphaNumericGarbage ||
        hasExcessiveSpecialChars
      ) {
        garbageWords++;
      }
    }

    return garbageWords / words.length;
  }

  /**
   * Check if content contains excessive font metadata
   */
  private static containsExcessiveFontMetadata(content: string): boolean {
    if (!content) return false;

    const fontTerms = [
      "fontname",
      "fontfile",
      "fontbbox",
      "ascent",
      "descent",
      "capheight",
      "italicangle",
      "stemv",
      "flags",
      "arial",
      "times",
      "calibri",
      "courier",
      "helvetica",
      "verdana",
      "bold",
      "italic",
      "regular",
      "normal",
    ];

    const lowerContent = content.toLowerCase();
    let fontTermCount = 0;

    for (const term of fontTerms) {
      if (lowerContent.includes(term)) {
        fontTermCount++;
      }
    }

    // If more than 30% of font terms are present, likely font metadata
    const fontTermRatio = fontTermCount / fontTerms.length;
    return fontTermRatio > 0.3;
  }

  /**
   * Validate candidate profile data before database insertion
   */
  static validateCandidateProfile(profileData: Record<string, unknown>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check required candidate_id
    if (!profileData.candidate_id) {
      errors.push("Thiếu candidate_id");
    }

    // Validate CV summary if present
    if (profileData.cv_summary && typeof profileData.cv_summary === "string") {
      const contentValidation = this.isValidContent(
        profileData.cv_summary,
        false,
      );
      if (!contentValidation.isValid) {
        errors.push(...contentValidation.errors.map((e) => `CV Summary: ${e}`));
      }
    }

    // Validate text fields length
    const textFields = [
      "skills",
      "career_objectives",
      "preferred_industries",
      "achievements",
    ];
    textFields.forEach((field) => {
      if (profileData[field] && typeof profileData[field] === "string") {
        const value = profileData[field] as string;
        if (value.length > 5000) {
          errors.push(`${field} quá dài (tối đa 5000 ký tự)`);
        }
      }
    });

    // Validate numeric fields
    if (
      profileData.experience_years &&
      typeof profileData.experience_years === "number"
    ) {
      if (
        profileData.experience_years < 0 ||
        profileData.experience_years > 50
      ) {
        errors.push("Số năm kinh nghiệm không hợp lệ (0-50)");
      }
    }

    // Validate salary expectations
    if (
      profileData.salary_expectation_low &&
      typeof profileData.salary_expectation_low === "number"
    ) {
      if (profileData.salary_expectation_low < 0) {
        errors.push("Mức lương mong muốn không hợp lệ");
      }
    }

    if (
      profileData.salary_expectation_high &&
      typeof profileData.salary_expectation_high === "number"
    ) {
      if (profileData.salary_expectation_high < 0) {
        errors.push("Mức lương mong muốn không hợp lệ");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Generate fallback email for candidates without valid email
   */
  static generateFallbackEmail(fullName: string, fileName: string): string {
    // Clean the name for email
    const cleanName = fullName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, ".")
      .substring(0, 20);

    // Clean the filename
    const cleanFileName = fileName
      .replace(/\.[^/.]+$/, "") // Remove extension
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .substring(0, 10);

    const timestamp = Date.now().toString().slice(-6);

    return `${cleanName}.${cleanFileName}.${timestamp}@candidate.local`;
  }
}
