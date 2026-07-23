/**
 * UNIVERSAL CV EXTRACTOR - COMPREHENSIVE FIX
 *
 * Handles both English and Vietnamese CVs with robust extraction
 * - Proper name extraction for both languages
 * - Reliable profile detail extraction
 * - Database insertion compatibility
 */

export interface UniversalCVData {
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
}

export class UniversalCVExtractor {
  /**
   * MAIN EXTRACTION - Works for both English and Vietnamese CVs
   */
  static extractCandidateInfo(
    text: string,
    fileName?: string,
  ): UniversalCVData | null {
    console.log(`🌐 UNIVERSAL CV extraction for: ${fileName || "unknown"}`);
    console.log(`📄 Text length: ${text.length} characters`);

    if (!text || text.length < 10) {
      console.warn(`❌ Text too short: ${text.length} chars`);
      return this.createFallbackFromFilename(fileName || "");
    }

    // Step 1: Clean and prepare text
    const cleanedText = this.intelligentTextCleaning(text);
    if (!cleanedText || cleanedText.length < 10) {
      console.warn(`❌ Cleaned text too short, using filename fallback`);
      return this.createFallbackFromFilename(fileName || "");
    }

    // Step 2: Detect language
    const language = this.detectLanguage(cleanedText);
    console.log(`🔍 Detected language: ${language}`);

    // Step 3: Extract name with language-specific approach
    const name = this.extractNameUniversal(cleanedText, fileName, language);

    // Step 4: Extract contact details
    const email = this.extractEmailRobust(cleanedText);
    const phone = this.extractPhoneRobust(cleanedText);

    // Step 5: Validate minimum requirements
    if (!name && !email && !phone) {
      console.warn(`❌ No name, email, or phone found - critical failure`);
      return this.createFallbackFromFilename(fileName || "");
    }

    // Step 6: Extract additional details
    const address = this.extractAddressRobust(cleanedText, language);
    const linkedin = this.extractLinkedInRobust(cleanedText);
    const skills = this.extractSkillsRobust(cleanedText, language);
    const experience = this.extractExperienceRobust(cleanedText, language);
    const education = this.extractEducationRobust(cleanedText, language);

    // Step 7: Calculate confidence score
    const confidenceScore = this.calculateConfidenceScore({
      name: name || "",
      email: email || "",
      phone: phone || "",
      address: address || "",
      skills: skills || "",
      experience: experience || "",
      education: education || "",
    });

    const result: UniversalCVData = {
      full_name: name || this.generateFallbackName(fileName),
      email: email || "",
      phone: phone || "",
      address: address,
      linkedin_url: linkedin,
      gender: undefined,
      skills: skills,
      experience: experience,
      education: education,
      extractedText: cleanedText,
      language: language,
      confidence_score: confidenceScore,
    };

    console.log(`✅ UNIVERSAL extraction completed:`, {
      name: result.full_name,
      email: result.email,
      phone: result.phone,
      language: result.language,
      confidence: Math.round(result.confidence_score * 100) + "%",
    });

    return result;
  }

  /**
   * INTELLIGENT TEXT CLEANING - Preserves both English and Vietnamese content
   */
  private static intelligentTextCleaning(text: string): string {
    if (!text) return "";

    let cleaned = text;

    // Step 1: Remove obvious PDF artifacts
    cleaned = cleaned
      .replace(/Skia\/PDF[^a-zA-Z\u00C0-\u1EF9]*/g, "") // Remove Skia/PDF
      .replace(/GoogleDocsRenderer[^a-zA-Z\u00C0-\u1EF9]*/g, "") // Remove Google Docs
      .replace(/mailto:/g, "") // Remove mailto:
      .replace(/https?:\/\/[^\s]+/g, " "); // Replace URLs with spaces

    // Step 2: Preserve readable segments
    const readableSegments =
      cleaned.match(/[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,().]{4,}/g) || [];

    if (readableSegments.length > 0) {
      // Filter segments that are at least 50% readable
      const goodSegments = readableSegments.filter((segment) => {
        const readableChars = segment.match(
          /[a-zA-Z\u00C0-\u1EF9@._\-\d\s:,()]/g,
        );
        const readableRatio = readableChars
          ? readableChars.length / segment.length
          : 0;
        return readableRatio > 0.5;
      });

      cleaned = goodSegments.join(" ");
    }

    // Step 3: Final cleanup
    cleaned = cleaned
      .replace(/\s+/g, " ") // Normalize spaces
      .replace(/([.!?])\s*([A-Z\u00C0-\u1EF9])/g, "$1 $2") // Fix sentence spacing
      .trim();

    console.log(`🧹 Text cleaning: ${text.length} → ${cleaned.length} chars`);
    return cleaned;
  }

  /**
   * DETECT LANGUAGE - English, Vietnamese, or Mixed
   */
  private static detectLanguage(
    text: string,
  ): "vietnamese" | "english" | "mixed" {
    const vietnameseChars = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
      ) || []
    ).length;
    const totalChars = text.length;
    const vietnameseRatio = vietnameseChars / totalChars;

    // Check for Vietnamese words
    const vietnameseWords = [
      "họ",
      "tên",
      "email",
      "điện thoại",
      "địa chỉ",
      "kinh nghiệm",
      "học vấn",
      "kỹ năng",
    ];
    const hasVietnameseWords = vietnameseWords.some((word) =>
      text.toLowerCase().includes(word),
    );

    // Check for English words
    const englishWords = [
      "name",
      "email",
      "phone",
      "address",
      "experience",
      "education",
      "skills",
    ];
    const hasEnglishWords = englishWords.some((word) =>
      text.toLowerCase().includes(word),
    );

    if (hasVietnameseWords || vietnameseRatio > 0.02) {
      return hasEnglishWords ? "mixed" : "vietnamese";
    } else if (hasEnglishWords) {
      return "english";
    } else {
      return vietnameseRatio > 0.01 ? "vietnamese" : "english";
    }
  }

  /**
   * UNIVERSAL NAME EXTRACTION - Works for both languages
   */
  private static extractNameUniversal(
    text: string,
    fileName: string = "",
    language: string,
  ): string {
    console.log(`👤 UNIVERSAL name extraction (${language})...`);

    // 🎯 PRIORITY 0: Extract LARGE HEADER NAME (usually candidate's name)
    const headerName = this.extractNameFromLargeHeader(text, language);
    if (headerName && this.isValidCandidateName(headerName, language)) {
      console.log(`✅ HEADER extraction (highest priority): "${headerName}"`);
      return this.formatName(headerName);
    }

    // Method 1: Pattern-based extraction
    const patternName = this.extractNameByPatterns(text, language);
    if (patternName && this.isValidCandidateName(patternName, language)) {
      console.log(`✅ Pattern extraction: "${patternName}"`);
      return this.formatName(patternName);
    }

    // Method 2: Position-based extraction (first lines)
    const positionName = this.extractNameByPosition(text);
    if (positionName && this.isValidCandidateName(positionName, language)) {
      console.log(`✅ Position extraction: "${positionName}"`);
      return this.formatName(positionName);
    }

    // Method 3: Context-based extraction (near contact info)
    const contextName = this.extractNameByContext(text, language);
    if (contextName && this.isValidCandidateName(contextName, language)) {
      console.log(`✅ Context extraction: "${contextName}"`);
      return this.formatName(contextName);
    }

    // Method 4: Filename extraction
    const filenameName = this.extractNameFromFilename(fileName);
    if (filenameName && this.isValidCandidateName(filenameName, language)) {
      console.log(`✅ Filename extraction: "${filenameName}"`);
      return this.formatName(filenameName);
    }

    console.warn(`❌ No valid name found with any method`);
    return "";
  }

  /**
   * 🎯 EXTRACT NAME FROM LARGE HEADER (HIGHEST PRIORITY)
   * Tìm tên ứng viên trong tiêu đề lớn ở đầu CV - thường là tên thật
   * FIXED: Comprehensive role keyword checking to avoid extracting manager/director names
   */
  private static extractNameFromLargeHeader(
    text: string,
    language: string,
  ): string {
    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 2);

    // ✅ COMPREHENSIVE role keywords pattern (Vietnamese + English)
    const roleKeywordsPattern =
      /(Chủ tịch|Chủ Tịch|CT\.|CT |HĐQT|Giám đốc|Giám Đốc|GĐ\.|GD\.|TGĐ|Trưởng phòng|Trưởng Phòng|TP\.|Phó|Phó giám đốc|Kế toán|Kế Toán|Manager|Director|CEO|CFO|CTO|COO|CMO|VP|Vice President|President|Chairman|Head of|Lead|Senior Manager|HR Manager|Recruiter|Account Manager|Accountant)/i;

    // Check first 5 lines for ALL-CAPS names or title-case names
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const line = lines[i];

      // Skip lines with job titles or labels
      if (
        /^(Họ và tên|Họ tên|Full Name|Name|Email|Phone|Address|CV|Resume|Curriculum Vitae)/i.test(
          line,
        )
      ) {
        continue;
      }

      // ✅ FIX: Check role keywords BEFORE pattern matching
      // This prevents "CT. NGUYỄN VĂN ANH" from being matched
      if (roleKeywordsPattern.test(line)) {
        console.log(`⚠️ Skipping line with role keyword: "${line}"`);
        continue; // Skip ENTIRE line if it contains any role keyword
      }

      // Look for ALL-CAPS names (common in Vietnamese CVs)
      const allCapsMatch = line.match(
        /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]{4,50})$/,
      );
      if (allCapsMatch) {
        const potentialName = allCapsMatch[1].trim();

        // ✅ DOUBLE-CHECK: Validate again even after line check
        // In case role keyword is INSIDE the name itself
        if (roleKeywordsPattern.test(potentialName)) {
          console.log(
            `⚠️ ALL-CAPS name contains role keyword: "${potentialName}"`,
          );
          continue;
        }

        // Validate it's not a job title or section header
        if (
          !/(ỨNG TUYỂN|CURRICULUM|RESUME|THÔNG TIN|INFORMATION|KINH NGHIỆM|EXPERIENCE|HỌC VẤN|EDUCATION|KẾ TOÁN|ACCOUNTANT|NHÂN VIÊN|CHUYÊN VIÊN)/i.test(
            potentialName,
          )
        ) {
          console.log(`✅ Found ALL-CAPS header name: "${potentialName}"`);
          return potentialName;
        }
      }

      // Look for Title Case names (Châu Văn Lên)
      const titleCaseMatch = line.match(
        /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,4})$/,
      );
      if (titleCaseMatch) {
        const potentialName = titleCaseMatch[1].trim();

        // ✅ DOUBLE-CHECK role keywords again
        if (roleKeywordsPattern.test(potentialName)) {
          console.log(
            `⚠️ Title-Case name contains role keyword: "${potentialName}"`,
          );
          continue;
        }

        if (
          !/(Ứng Tuyển|Curriculum|Resume|Thông Tin|Information|Kinh Nghiệm|Experience|Học Vấn|Education)/i.test(
            potentialName,
          )
        ) {
          console.log(`✅ Found Title-Case header name: "${potentialName}"`);
          return potentialName;
        }
      }
    }

    return "";
  }

  /**
   * PATTERN-BASED NAME EXTRACTION
   */
  private static extractNameByPatterns(text: string, language: string): string {
    const patterns =
      language === "vietnamese"
        ? [
            // Vietnamese patterns
            /(?:Họ\s+và\s+tên|Họ\s+tên|Tên|Full\s+Name)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})/gi,
            /(?:Name|Tên)[:\s]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})/gi,
          ]
        : [
            // English patterns
            /(?:Full\s+Name|Name)[:\s]+([A-Z][a-zA-Z\s]{2,40})/gi,
            /(?:Candidate|Applicant)[:\s]+([A-Z][a-zA-Z\s]{2,40})/gi,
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
            if (!this.containsPDFMetadata(name)) {
              return name;
            }
          }
        }
      }
    }

    return "";
  }

  /**
   * POSITION-BASED NAME EXTRACTION (first 3 lines)
   */
  private static extractNameByPosition(text: string): string {
    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 2);

    for (let i = 0; i < Math.min(3, lines.length); i++) {
      const line = lines[i];

      // Skip lines with obvious non-name content
      if (
        /\b(email|phone|tel|mobile|address|experience|education|skills|cv|resume)\b/i.test(
          line,
        )
      ) {
        continue;
      }

      // Look for name-like patterns
      const nameMatch = line.match(
        /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s.,-]{2,40})/,
      );

      if (nameMatch) {
        const potentialName = nameMatch[1].trim();
        if (
          !this.containsPDFMetadata(potentialName) &&
          potentialName.split(" ").length >= 2
        ) {
          return potentialName;
        }
      }
    }

    return "";
  }

  /**
   * CONTEXT-BASED NAME EXTRACTION (near email/phone)
   */
  private static extractNameByContext(text: string, language: string): string {
    // Look for name patterns near contact information
    const contextPattern =
      language === "vietnamese"
        ? /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,40})[\s\S]{0,100}(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+84|0)[1-9]\d{8,9})/gi
        : /([A-Z][a-zA-Z\s]{2,40})[\s\S]{0,100}(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|[0-9\s\-()]{10,14})/gi;

    const matches = text.match(contextPattern);
    if (matches) {
      for (const match of matches) {
        const nameMatch = match.match(
          /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s.,-]{2,40})/,
        );
        if (nameMatch) {
          const name = nameMatch[1].trim();
          if (!this.containsPDFMetadata(name)) {
            return name;
          }
        }
      }
    }

    return "";
  }

  /**
   * FILENAME EXTRACTION - Enhanced for all formats
   */
  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";

    console.log(`📂 Extracting from filename: "${fileName}"`);

    // Handle underscore-separated names (NGUYEN_VAN_A.pdf)
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,5}\.pdf$/i)) {
      const baseName = fileName.replace(/\.pdf$/i, "");
      const parts = baseName.split("_");

      // Filter out job titles
      const nameParts = parts.filter(
        (part) =>
          ![
            "BACKEND",
            "FRONTEND",
            "FULL",
            "STACK",
            "DEVELOPER",
            "ENGINEER",
            "CV",
            "RESUME",
          ].includes(part.toUpperCase()),
      );

      if (nameParts.length >= 2 && nameParts.length <= 5) {
        const name = nameParts
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(`✅ Extracted from underscore format: "${name}"`);
        return name;
      }
    }

    // Handle space-separated names
    const cleanName = fileName
      .replace(/\.(pdf|doc|docx)$/i, "")
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, "")
      .replace(/[\s_-]+/g, " ")
      .trim();

    if (cleanName.length >= 5 && cleanName.split(" ").length >= 2) {
      console.log(`✅ Extracted from clean format: "${cleanName}"`);
      return cleanName;
    }

    return "";
  }

  /**
   * ROBUST EMAIL EXTRACTION
   */
  private static extractEmailRobust(text: string): string {
    const emailPatterns = [
      /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
      /(?:mailto:)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    ];

    for (const pattern of emailPatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const email = match[1] || match[0];

        // Clean up the email
        const cleanEmail = email
          .replace(/^mailto:/, "")
          .trim()
          .toLowerCase();

        // Validate email format
        if (
          /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(cleanEmail)
        ) {
          console.log(`✅ Found valid email: ${cleanEmail}`);
          return cleanEmail;
        }
      }
    }

    return "";
  }

  /**
   * ROBUST PHONE EXTRACTION
   */
  private static extractPhoneRobust(text: string): string {
    const phonePatterns = [
      // Vietnamese patterns
      /\b(?:\+84|84)?[\s\-.]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g,
      // International patterns
      /\b(?:\+1)?[\s\-.]?\d{3}[\s\-.]?\d{3}[\s\-.]?\d{4}\b/g,
      // General pattern
      /\b(?:\+\d{1,3})?[\s\-.]?\d{2,4}[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}\b/g,
    ];

    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match.replace(/[^\d+]/g, "");

          // Skip date-like patterns
          if (
            /^[12]\d{7}$/.test(cleanPhone) ||
            /^0[12]\d{7}$/.test(cleanPhone)
          ) {
            continue;
          }

          // Validate phone length
          if (cleanPhone.length >= 9 && cleanPhone.length <= 15) {
            console.log(`✅ Found valid phone: ${cleanPhone}`);
            return cleanPhone;
          }
        }
      }
    }

    return "";
  }

  /**
   * ROBUST ADDRESS EXTRACTION
   */
  private static extractAddressRobust(text: string, language: string): string {
    const patterns =
      language === "vietnamese"
        ? [
            /(?:Địa\s*chỉ|Address)[:\s]+([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,100})/gi,
            /(?:TP\.|Thành phố|Tỉnh)\s+([a-zA-ZÀ-ỹĐđ0-9\s,.-]{5,50})/gi,
          ]
        : [
            /(?:Address|Location)[:\s]+([a-zA-Z0-9\s,.-]{10,100})/gi,
            /\d+\s+[a-zA-Z\s,.-]{5,50}/g,
          ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const address = match
            .replace(/^(Địa chỉ|Address|Location)[:\s]*/i, "")
            .trim();

          // Validate address is readable
          const readableChars = address.match(/[a-zA-ZÀ-ỹĐđ0-9\s,.-]/g);
          const readableRatio = readableChars
            ? readableChars.length / address.length
            : 0;

          if (
            readableRatio > 0.7 &&
            address.length >= 10 &&
            address.length <= 200
          ) {
            console.log(
              `✅ Found valid address: ${address.substring(0, 50)}...`,
            );
            return address;
          }
        }
      }
    }

    return "";
  }

  /**
   * ROBUST LINKEDIN EXTRACTION
   */
  private static extractLinkedInRobust(text: string): string {
    const linkedinPattern =
      /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)([a-zA-Z0-9-]+)/gi;
    const match = text.match(linkedinPattern);
    return match ? `https://${match[0]}` : "";
  }

  /**
   * ROBUST SKILLS EXTRACTION
   */
  private static extractSkillsRobust(text: string, language: string): string {
    const patterns =
      language === "vietnamese"
        ? [/(?:Kỹ\s*năng|Skills)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi]
        : [
            /(?:Skills|Technical Skills|Competencies)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
          ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const skills = match[1].trim().substring(0, 500);
        console.log(`✅ Found skills: ${skills.substring(0, 50)}...`);
        return skills;
      }
    }

    return "";
  }

  /**
   * ROBUST EXPERIENCE EXTRACTION
   */
  private static extractExperienceRobust(
    text: string,
    language: string,
  ): string {
    const patterns =
      language === "vietnamese"
        ? [/(?:Kinh\s*nghiệm|Experience)[:\s]+([\s\S]{10,1000}?)(?:\n\n|$)/gi]
        : [
            /(?:Experience|Work Experience|Employment)[:\s]+([\s\S]{10,1000}?)(?:\n\n|$)/gi,
          ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const experience = match[1].trim().substring(0, 1000);
        console.log(`✅ Found experience: ${experience.substring(0, 50)}...`);
        return experience;
      }
    }

    return "";
  }

  /**
   * ROBUST EDUCATION EXTRACTION
   */
  private static extractEducationRobust(
    text: string,
    language: string,
  ): string {
    const patterns =
      language === "vietnamese"
        ? [/(?:Học\s*vấn|Education)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi]
        : [
            /(?:Education|Academic Background|Qualifications)[:\s]+([\s\S]{10,500}?)(?:\n\n|$)/gi,
          ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const education = match[1].trim().substring(0, 500);
        console.log(`✅ Found education: ${education.substring(0, 50)}...`);
        return education;
      }
    }

    return "";
  }

  /**
   * VALIDATE NAME - Works for both languages
   */
  private static isValidName(name: string, language: string): boolean {
    return this.isValidCandidateName(name, language);
  }

  /**
   * 🔒 ENHANCED CANDIDATE NAME VALIDATION
   * Validates that the name is actually a candidate's name, not a job title or other person
   */
  private static isValidCandidateName(name: string, language: string): boolean {
    if (!name || name.length < 2 || name.length > 60) {
      console.log(`❌ Invalid name length: ${name?.length || 0}`);
      return false;
    }

    const words = name.trim().split(/\s+/);
    if (words.length < 2 || words.length > 8) {
      console.log(`❌ Invalid word count: ${words.length} (expected 2-8)`);
      return false;
    }

    // Check for PDF metadata
    if (this.containsPDFMetadata(name)) {
      console.log(`❌ Contains PDF metadata: "${name}"`);
      return false;
    }

    // Check for invalid characters
    if (/[\d@#$%^&*()_+=[\]{};:"\\|<>?/]/.test(name)) {
      console.log(`❌ Contains invalid characters: "${name}"`);
      return false;
    }

    // ⚠️ CRITICAL: Check for job titles or role indicators (not candidate's name)
    const roleKeywords = [
      "Chủ tịch",
      "Chủ Tịch",
      "CT.",
      "CT. HĐQT",
      "Giám đốc",
      "Giám Đốc",
      "GĐ.",
      "TGĐ",
      "Trưởng phòng",
      "Trưởng Phòng",
      "TP.",
      "Phó giám đốc",
      "Phó Giám Đốc",
      "Manager",
      "Director",
      "CEO",
      "CFO",
      "CTO",
      "COO",
      "Chairman",
      "President",
      "Vice President",
    ];

    for (const keyword of roleKeywords) {
      if (name.includes(keyword)) {
        console.log(`❌ Name contains role keyword "${keyword}": "${name}"`);
        return false;
      }
    }

    // ⚠️ CRITICAL: Check for weird patterns like "Toán Ki Toán"
    // These are usually OCR errors or metadata corruption
    const weirdPatterns = [
      /\b(\w+)\s+\w+\s+\1\b/i, // Repeated words: "Toán Ki Toán"
      /^[A-Z][a-z]+ [A-Z][a-z] [A-Z][a-z]+$/, // Pattern like "Word Wo Word"
    ];

    for (const pattern of weirdPatterns) {
      if (pattern.test(name)) {
        console.log(`❌ Name matches weird pattern: "${name}"`);
        return false;
      }
    }

    // Language-specific validation
    if (language === "vietnamese") {
      // Check for common Vietnamese family names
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
        "lâm",
        "châu",
        "quyên",
        "nguyen",
        "tran",
        "le",
        "pham",
        "hoang",
        "huynh",
        "vu",
        "vo",
        "dang",
        "bui",
        "do",
        "ho",
        "ngo",
        "duong",
        "ly",
        "chau",
      ];

      const firstWord = words[0].toLowerCase();
      const hasValidFamilyName = vietnameseFamilyNames.includes(firstWord);

      if (!hasValidFamilyName) {
        console.log(
          `⚠️ Vietnamese name without recognized family name: "${name}"`,
        );
        // Don't reject completely, but it's suspicious
      }
    }

    // Check for valid character pattern
    const validPattern = /^[A-Za-zÀ-ỹĐđ\s.,-]+$/;
    if (!validPattern.test(name)) {
      console.log(`❌ Invalid character pattern: "${name}"`);
      return false;
    }

    console.log(`✅ Valid candidate name: "${name}"`);
    return true;
  }

  /**
   * CHECK FOR PDF METADATA
   */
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

  /**
   * FORMAT NAME PROPERLY
   */
  private static formatName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  /**
   * CALCULATE CONFIDENCE SCORE
   */
  private static calculateConfidenceScore(
    data: Record<string, unknown>,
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
    if (data.linkedin) score += 0.05;

    return Math.min(score, 1.0);
  }

  /**
   * CREATE FALLBACK FROM FILENAME
   */
  private static createFallbackFromFilename(
    fileName: string,
  ): UniversalCVData | null {
    const name = this.extractNameFromFilename(fileName);
    if (!name) return null;

    return {
      full_name: name,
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
    };
  }

  /**
   * GENERATE FALLBACK NAME
   */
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
}
