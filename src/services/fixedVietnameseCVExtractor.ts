/**
 * FIXED CV Information Extractor
 *
 * Corrected issues with:
 * - Over-aggressive PDF metadata detection
 * - Too strict text corruption handling
 * - Name validation that rejects valid names
 */

export interface VietnameseCVData {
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
}

export class FixedVietnameseCVExtractor {
  /**
   * Extract candidate information from Vietnamese CV text - FIXED VERSION
   */
  static extractCandidateInfo(
    text: string,
    fileName?: string,
  ): VietnameseCVData | null {
    console.log(
      `🇻🇳 Starting FIXED Vietnamese CV extraction for: ${fileName || "unknown"}`,
    );
    console.log(`📄 Input text length: ${text.length} characters`);
    console.log(`📝 Text preview: "${text.substring(0, 300)}..."`);

    // FIXED: More lenient edge case detection
    if (!text || text.length < 10) {
      console.warn(
        `❌ Text too short for meaningful extraction: ${text.length} chars`,
      );
      return this.extractFromFilenameFallback(fileName || "");
    }

    // FIXED: Less aggressive corruption detection
    const readableRatio =
      (text.match(/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g) || [])
        .length / text.length;
    if (readableRatio < 0.05) {
      // Changed from 0.1 to 0.05
      console.warn(
        `❌ Text severely corrupted (${Math.round(readableRatio * 100)}% readable) - using filename fallback`,
      );
      return this.extractFromFilenameFallback(fileName || "");
    }

    // Clean and normalize the text with FIXED logic
    const cleanedText = this.fixedCleanAndNormalizeText(text);
    console.log(`🧹 Cleaned text length: ${cleanedText.length} characters`);

    // Extract information in order of reliability
    const name = this.fixedExtractVietnameseName(cleanedText, fileName);
    const email = this.extractEmail(cleanedText);

    // FIXED: Less strict minimum viable extraction check
    if (!name && !email) {
      console.warn(
        `❌ Critical extraction failure: No valid name or email found`,
      );
      console.warn(
        `📊 Text quality: ${cleanedText.length} chars, ${cleanedText.split(/\s+/).length} words`,
      );

      // Try filename fallback
      const fallbackResult = this.extractFromFilenameFallback(fileName || "");
      if (fallbackResult) {
        console.log(`🆘 Using filename fallback extraction`);
        return {
          ...fallbackResult,
          extractedText: cleanedText,
        };
      }

      return null;
    }

    const phone = this.extractPhone(cleanedText);
    const address = this.extractAddress(cleanedText);
    const linkedin = this.extractLinkedIn(cleanedText);
    const skills = this.extractSkills(cleanedText);
    const experience = this.extractExperience(cleanedText);
    const education = this.extractEducation(cleanedText);

    const finalEmail = email || "";

    // FIXED: Less aggressive final validation
    let finalName = name || "Unknown Candidate";

    if (finalName && finalName !== "Unknown Candidate") {
      if (this.fixedIsPDFMetadata(finalName)) {
        console.warn(
          `🚨 CRITICAL: Final validation caught PDF metadata as name: "${finalName}"`,
        );

        const filenameName = this.extractNameFromFilename(fileName || "");
        if (filenameName && !this.fixedIsPDFMetadata(filenameName)) {
          finalName = filenameName;
          console.log(`✅ Using filename extracted name: "${finalName}"`);
        } else {
          console.warn(
            `❌ No valid filename extraction available - using fallback`,
          );
          finalName = "Candidate " + Date.now().toString().slice(-6); // Generate fallback name
        }
      }
    }

    const result: VietnameseCVData = {
      full_name: finalName,
      email: finalEmail,
      phone: phone,
      address: address,
      linkedin_url: linkedin,
      gender: undefined,
      skills: skills,
      experience: experience,
      education: education,
      extractedText: cleanedText,
    };

    console.log(`✅ FIXED Vietnamese CV extraction completed:`, {
      name: result.full_name,
      email: result.email,
      phone: result.phone || "Not found",
      hasAddress: !!result.address,
      hasLinkedIn: !!result.linkedin_url,
      hasSkills: !!result.skills,
      hasExperience: !!result.experience,
      hasEducation: !!result.education,
    });

    return result;
  }

  /**
   * FIXED: Clean and normalize text with more lenient approach
   */
  private static fixedCleanAndNormalizeText(text: string): string {
    if (!text) return "";

    let cleanedText = text;

    // STEP 1: Remove obvious PDF metadata only
    cleanedText = cleanedText
      .replace(/^[a-z]{2}_/, "") // Remove language prefixes like "en_"
      .replace(/Skia\/PDF[^a-zA-Z]*/g, "") // Remove Skia/PDF metadata
      .replace(/GoogleDocsRenderer[^a-zA-Z]*/g, "") // Remove Google Docs metadata
      .replace(/mailto:/g, ""); // Clean mailto: prefixes

    // STEP 2: FIXED - Much more lenient corruption handling
    const totalLength = cleanedText.length;
    const corruptedChars = cleanedText.match(
      /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g,
    );
    const corruptionRatio = corruptedChars
      ? corruptedChars.length / totalLength
      : 0;

    console.log(
      `🔍 FIXED text corruption analysis: ${Math.round(corruptionRatio * 100)}% corrupted characters`,
    );

    // FIXED: Extract readable segments first, regardless of corruption ratio
    const readableSegments =
      cleanedText.match(
        /[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._\-\d\s:]{4,}/g,
      ) || [];

    if (readableSegments.length > 0) {
      // Very gentle filtering - just remove obviously corrupted segments
      const goodSegments = readableSegments.filter((segment) => {
        const segmentCorruption =
          (
            segment.match(
              /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g,
            ) || []
          ).length / segment.length;
        return segmentCorruption < 0.9; // Very lenient - allow up to 90% corruption
      });

      if (goodSegments.length > 0) {
        cleanedText = goodSegments.join(" ");
        console.log(
          `🔧 Salvaged ${goodSegments.length} readable segments from ${readableSegments.length} total`,
        );
      } else {
        // Fallback: use original text with minimal cleaning
        cleanedText = cleanedText.replace(
          /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._\-:\n\r]/g,
          " ",
        );
        console.log(`🆘 Using minimally cleaned text as fallback`);
      }
    } else {
      console.log(`💀 No readable segments found - using raw text`);
      // Keep the raw text for filename extraction
    }

    // STEP 3: Final normalization
    cleanedText = cleanedText.replace(/\s+/g, " ").trim();

    console.log(
      `🧹 FIXED text cleaning: ${text.length} → ${cleanedText.length} chars`,
    );
    console.log(`📝 Cleaned preview: "${cleanedText.substring(0, 200)}..."`);

    return cleanedText;
  }

  /**
   * FIXED: Extract Vietnamese name with more lenient validation
   */
  private static fixedExtractVietnameseName(
    text: string,
    fileName?: string,
  ): string {
    console.log(`👤 FIXED extracting name (Vietnamese/English support)...`);

    // Try text-based extraction methods first
    const textMethods = [
      { name: "Header", method: () => this.extractNameFromHeader(text) },
      {
        name: "Vietnamese Patterns",
        method: () => this.extractNameFromPatterns(text),
      },
      {
        name: "English Patterns",
        method: () => this.extractNameFromEnglishPatterns(text),
      },
      { name: "Position", method: () => this.extractNameFromPosition(text) },
      { name: "Context", method: () => this.extractNameFromContext(text) },
    ];

    for (const [index, { name: methodName, method }] of textMethods.entries()) {
      try {
        const extractedName = method();
        console.log(
          `🔍 Method "${methodName}" extracted: "${extractedName || "none"}"`,
        );

        if (extractedName) {
          // FIXED: Less aggressive PDF metadata check
          if (this.fixedIsPDFMetadata(extractedName)) {
            console.warn(
              `🚨 Method "${methodName}" extracted PDF metadata: "${extractedName}" - REJECTING`,
            );
            continue;
          }

          if (this.fixedIsValidVietnameseName(extractedName)) {
            console.log(
              `✅ Method "${methodName}" found valid name: "${extractedName}"`,
            );
            return this.formatVietnameseName(extractedName);
          } else {
            console.log(
              `⚠️ Method "${methodName}" found name but validation failed: "${extractedName}"`,
            );
          }
        }
      } catch (error) {
        console.warn(
          `⚠️ Name extraction method "${methodName}" failed:`,
          error.message,
        );
      }
    }

    // Try filename extraction
    const fileNameExtracted = this.extractNameFromFilename(fileName || "");
    console.log(
      `📂 Filename extraction result: "${fileNameExtracted || "none"}"`,
    );

    if (fileNameExtracted) {
      if (this.fixedIsValidVietnameseName(fileNameExtracted)) {
        console.log(`⚠️ Using filename as fallback: "${fileNameExtracted}"`);
        return this.formatVietnameseName(fileNameExtracted);
      }
    }

    console.warn(`❌ Could not extract valid Vietnamese name from any source`);
    return null;
  }

  /**
   * FIXED: More lenient PDF metadata detection
   */
  private static fixedIsPDFMetadata(text: string): boolean {
    if (!text || text.length < 3) return false;

    const lowerText = text.toLowerCase();

    // FIXED: Only check for very obvious PDF metadata combinations
    const strictPdfMetadataKeywords = [
      "basefont arialmt encoding",
      "google docs renderer",
      "type font subtype",
      "fontdescriptor truetype",
      "creator producer moddate",
    ];

    // Only flag if it contains very specific PDF-only combinations
    for (const keyword of strictPdfMetadataKeywords) {
      if (lowerText.includes(keyword)) {
        console.log(
          `🚨 Detected strict PDF metadata: "${keyword}" in "${text}"`,
        );
        return true;
      }
    }

    // Check for obvious PDF object patterns
    const strictMetadataPatterns = [
      /^Type\s+Font\s+BaseFont/i,
      /^\d+\s+\d+\s+obj/i,
      /BaseFont\s+ArialMT\s+Encoding\s+WinAnsiEncoding/i,
    ];

    const isMetadata = strictMetadataPatterns.some((pattern) =>
      pattern.test(text),
    );
    if (isMetadata) {
      console.log(`🚨 Detected strict PDF pattern in "${text}"`);
    }

    return isMetadata;
  }

  /**
   * FIXED: More lenient Vietnamese name validation
   */
  private static fixedIsValidVietnameseName(name: string): boolean {
    if (!name || name.length < 3 || name.length > 80) {
      // More lenient length
      return false;
    }

    const trimmed = name.trim();

    // Check if it's obvious PDF metadata
    if (this.fixedIsPDFMetadata(trimmed)) {
      console.log(`❌ Vietnamese name rejected as PDF metadata: "${trimmed}"`);
      return false;
    }

    const words = trimmed.split(/\s+/);

    // FIXED: Allow single names and up to 8 words
    if (words.length < 1 || words.length > 8) {
      console.log(`❌ Name rejected: ${words.length} words (expected 1-8)`);
      return false;
    }

    // Each word should be reasonable length - very lenient
    for (const word of words) {
      if (word.length < 1 || word.length > 25) {
        console.log(
          `❌ Name rejected: word "${word}" length ${word.length} (expected 1-25)`,
        );
        return false;
      }
    }

    // FIXED: Allow periods and hyphens in names
    if (/[\d@#$%^&*()_+=[\]{};:"\\|<>?/]/.test(trimmed)) {
      console.log(`❌ Name rejected: contains invalid characters`);
      return false;
    }

    // Extended list of Vietnamese family names
    const commonVietnameseFamilyNames = [
      "Nguyễn",
      "Nguyen",
      "Trần",
      "Tran",
      "Lê",
      "Le",
      "Phạm",
      "Pham",
      "Hoàng",
      "Hoang",
      "Huỳnh",
      "Huynh",
      "Phan",
      "Vũ",
      "Vu",
      "Võ",
      "Vo",
      "Đặng",
      "Dang",
      "Bùi",
      "Bui",
      "Đỗ",
      "Do",
      "Hồ",
      "Ho",
      "Ngô",
      "Ngo",
      "Dương",
      "Duong",
      "Lý",
      "Ly",
      "Mai",
      "Cao",
      "Lam",
      "Minh",
      "Quyen",
      "Thu",
      "Anh",
      "Duc",
      "Hung",
      "Lan",
      "Linh",
      "Long",
      "Nam",
      "Vinh",
      "Phu",
      "Thi",
      "Van",
      "Thanh",
      "Kim",
      "Son",
      "Dinh",
      "Bach",
      "Tri",
    ];

    const firstWord = words[0];
    const hasVietnameseFamilyName = commonVietnameseFamilyNames.some(
      (familyName) => firstWord.toLowerCase() === familyName.toLowerCase(),
    );

    // If it has a Vietnamese family name, accept it
    if (hasVietnameseFamilyName) {
      console.log(`✅ Accepted Vietnamese family name: "${firstWord}"`);
      return true;
    }

    // FIXED: Very lenient pattern matching
    const hasValidCharacters = /^[A-Za-zÀ-ỹĐđ\s.,-]+$/.test(trimmed);

    if (!hasValidCharacters) {
      console.log(`❌ Name rejected: invalid character pattern`);
      return false;
    }

    // Check for obvious non-name words
    const nonNameWords = [
      "email",
      "phone",
      "address",
      "resume",
      "curriculum",
      "vitae",
      "basefont",
      "encoding",
    ];
    const lowerName = trimmed.toLowerCase();
    const hasNonNameWords = nonNameWords.some((word) =>
      lowerName.includes(word),
    );

    if (hasNonNameWords) {
      console.log(`❌ Name rejected: contains non-name words`);
      return false;
    }

    console.log(`✅ FIXED name validation passed: "${trimmed}"`);
    return true;
  }

  /**
   * Extract name from document header (first lines)
   */
  private static extractNameFromHeader(text: string): string {
    console.log(`🔍 FIXED looking for name in document header...`);

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    // Check first 5 lines for name patterns
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const line = lines[i];
      console.log(`📝 Checking line ${i + 1}: "${line.substring(0, 50)}..."`);

      // Skip lines that are obviously not names
      if (this.isNotName(line)) {
        console.log(`❌ Line ${i + 1} is not a name`);
        continue;
      }

      // Look for name patterns
      const nameMatch = line.match(
        /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,5})/,
      );

      if (nameMatch) {
        const potentialName = nameMatch[1].trim();
        console.log(
          `🎯 Found potential name in line ${i + 1}: "${potentialName}"`,
        );

        if (this.fixedIsValidVietnameseName(potentialName)) {
          return potentialName;
        }
      }
    }

    return "";
  }

  /**
   * Extract name using Vietnamese CV patterns
   */
  private static extractNameFromPatterns(text: string): string {
    console.log(`🔍 FIXED looking for name using Vietnamese CV patterns...`);

    const patterns = [
      // "Họ và tên: NAME" pattern
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên|Ho\s+va\s+ten)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)*)/gi,

      // "Full Name" patterns
      /(?:Full\s*Name|Fullname)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)*)/gi,

      // Name before contact info
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)(?:\s+[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\s+(?:\+84|0)[1-9]\d{8,9})/gi,
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(
            /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)*)/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 Pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            if (this.fixedIsValidVietnameseName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }

    return "";
  }

  /**
   * Extract name using English CV patterns
   */
  private static extractNameFromEnglishPatterns(text: string): string {
    console.log(`🔍 FIXED looking for name using English CV patterns...`);

    const patterns = [
      // "Full Name: NAME" pattern
      /(?:Full\s+Name)[:\s]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,

      // Name at document start
      /^([A-Z][A-Z\s]+)$/gm,

      // Name before contact info
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})[\s\n]*(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+?1)?[0-9\s\-.()]{10,14})/gi,
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(
            /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 English pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            if (
              !this.fixedIsPDFMetadata(potentialName) &&
              this.fixedIsValidVietnameseName(potentialName)
            ) {
              return potentialName;
            }
          }
        }
      }
    }

    return "";
  }

  /**
   * Extract name from document position (usually at the top)
   */
  private static extractNameFromPosition(text: string): string {
    console.log(`🔍 FIXED looking for name by position...`);

    // Get first 500 characters
    const firstPart = text.substring(0, 500);
    const namePattern =
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;

    const matches = firstPart.match(namePattern) || [];

    for (const match of matches) {
      const potentialName = match.trim();
      console.log(`🎯 Position-based extraction found: "${potentialName}"`);

      if (this.fixedIsValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }

    return "";
  }

  /**
   * Extract name from context clues
   */
  private static extractNameFromContext(text: string): string {
    console.log(`🔍 FIXED looking for name using context clues...`);

    const contextPatterns = [
      // Name before phone/email
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)[\s\n]*(?:(?:Phone|Tel|Mobile|SĐT|Điện thoại)[:\s]*(?:\+84|0)[1-9]\d{8,9}|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi,

      // Name in contact section
      /(?:Contact|Liên hệ|Thông tin)[\s\S]*?([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
    ];

    for (const [index, pattern] of contextPatterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(
            /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 Context pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            if (this.fixedIsValidVietnameseName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }

    return "";
  }

  /**
   * Check if line is not a name
   */
  private static isNotName(line: string): boolean {
    const lowerLine = line.toLowerCase();

    const nonNameIndicators = [
      "curriculum",
      "vitae",
      "resume",
      "cv",
      "email",
      "phone",
      "tel",
      "mobile",
      "address",
      "linkedin",
      "skype",
      "facebook",
      "website",
      "www",
      "objective",
      "summary",
      "experience",
      "education",
      "skills",
      "projects",
      "languages",
      "certifications",
      "awards",
      "references",
      "hobbies",
      "@",
      "http",
      "www.",
      ".com",
      ".net",
      ".org",
      "+84",
      "0",
      // PDF metadata patterns
      "google docs renderer",
      "docs renderer",
      "pdf renderer",
      "renderer",
      "basefont",
      "arialmt",
      "encoding",
      "fontdescriptor",
      "truetype",
      "google docs",
      "microsoft",
      "adobe",
      "creator",
      "producer",
      "skia",
    ];

    return nonNameIndicators.some((indicator) => lowerLine.includes(indicator));
  }

  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";

    console.log(`📂 FIXED extracting name from filename: "${fileName}"`);

    // Handle underscore-separated names (like TRAN_LAM_MINH_QUYEN.pdf)
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, "");
      const nameParts = nameWithoutExtension.split("_");

      console.log(
        `🔍 Processing underscore-separated filename: parts = [${nameParts.join(", ")}]`,
      );

      if (nameParts.length >= 2 && nameParts.length <= 5) {
        const extractedName = nameParts
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(
          `📋 Vietnamese name without diacritics detected: "${extractedName}"`,
        );

        if (extractedName.length >= 4 && extractedName.split(" ").length >= 2) {
          console.log(`✅ Filename extraction successful: "${extractedName}"`);
          return extractedName;
        }
      }
    }

    // Handle job-suffixed filenames (like Cao_Phu_Vinh_Backend_Developer.pdf)
    if (
      fileName.includes("_Backend_Developer") ||
      fileName.includes("_Developer") ||
      fileName.includes("_Engineer") ||
      fileName.includes("_Frontend_Developer")
    ) {
      console.log(`🔍 Analyzing job-suffixed filename: "${fileName}"`);

      const nameMatch = fileName.match(
        /^([A-Z][a-z]+(?:_[A-Z][a-z]+){1,3})_(?:Backend_|Frontend_|Full_Stack_)?(?:Developer|Engineer)/i,
      );
      if (nameMatch) {
        const extractedName = nameMatch[1].replace(/_/g, " ");
        console.log(
          `📋 Job-suffixed filename pattern detected: "${extractedName}"`,
        );

        if (extractedName.length >= 4 && extractedName.split(" ").length >= 2) {
          return extractedName;
        }
      }
    }

    // Standard filename processing
    const cleanName = fileName
      .replace(/\.(pdf|doc|docx|txt)$/i, "")
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, "")
      .replace(/[\s_-]+/g, " ")
      .trim();

    const nameMatch = cleanName.match(
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐA-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
    );

    if (nameMatch) {
      const potentialName = nameMatch[1].trim();
      console.log(`📂 Filename extraction found: "${potentialName}"`);

      if (this.fixedIsValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }

    return "";
  }

  private static extractFromFilenameFallback(
    fileName: string,
  ): VietnameseCVData | null {
    console.log(
      `🆘 FIXED using filename fallback extraction for: "${fileName}"`,
    );

    if (!fileName) return null;

    const extractedName = this.extractNameFromFilename(fileName);

    if (extractedName && extractedName.length >= 3) {
      // More lenient length requirement
      console.log(`✅ Filename fallback successful: "${extractedName}"`);

      return {
        full_name: extractedName,
        email: "",
        phone: "",
        address: undefined,
        linkedin_url: undefined,
        gender: undefined,
        skills: undefined,
        experience: undefined,
        education: undefined,
        extractedText: `Filename-based extraction from: ${fileName}`,
      };
    }

    // If standard extraction fails, try aggressive approach
    if (fileName.match(/[A-Z_]+\.pdf$/i)) {
      const baseName = fileName.replace(/\.pdf$/i, "");
      const parts = baseName.split("_").filter((part) => part.length > 1);

      if (parts.length >= 2) {
        const aggressiveName = parts
          .slice(0, 4) // Take first 4 parts maximum
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(`🔧 Aggressive filename extraction: "${aggressiveName}"`);

        if (aggressiveName.length >= 3) {
          return {
            full_name: aggressiveName,
            email: "",
            phone: "",
            address: undefined,
            linkedin_url: undefined,
            gender: undefined,
            skills: undefined,
            experience: undefined,
            education: undefined,
            extractedText: `Aggressive filename-based extraction from: ${fileName}`,
          };
        }
      }
    }

    console.log(`❌ Filename fallback failed for: "${fileName}"`);
    return null;
  }

  private static formatVietnameseName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  private static extractEmail(text: string): string {
    console.log(`📧 FIXED extracting email address...`);
    console.log(`📝 Looking in text: "${text.substring(0, 200)}..."`);

    // FIXED: Better email extraction with cleanup
    const emailPatterns = [
      // Standard email pattern
      /\b[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
      // Email after mailto:
      /mailto:([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    ];

    const foundEmails = new Set();

    for (const pattern of emailPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          let cleanEmail = match;

          // Clean up mailto: prefix
          cleanEmail = cleanEmail.replace(/^mailto:/, "");

          // Extract just the email part (remove any trailing junk)
          const emailMatch = cleanEmail.match(
            /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
          );
          if (emailMatch) {
            const email = emailMatch[0].toLowerCase().trim();
            console.log(`🔧 Cleaned email: "${email}"`);

            if (this.isValidEmail(email)) {
              foundEmails.add(email);
            }
          }
        }
      }
    }

    const emailArray = Array.from(foundEmails);
    if (emailArray.length > 0) {
      const bestEmail = emailArray[0];
      console.log(`✅ FIXED email found: ${bestEmail}`);
      return bestEmail;
    }

    console.log(`❌ No valid email found`);
    return "";
  }

  private static isValidEmail(email: string): boolean {
    if (!email || email.length < 5 || email.length > 50) {
      return false;
    }

    const emailRegex =
      /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  }

  private static extractPhone(text: string): string {
    console.log(`📱 FIXED extracting phone number...`);

    const phonePatterns = [
      // Vietnamese mobile patterns with better boundaries
      /\b(?:\+84|84)?[\s\-.()]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}\b/g,
      // General Vietnamese patterns
      /\b(?:\+84|84)?[\s\-.()]?0[1-9]\d{8,9}\b/g,
      // Labeled patterns
      /(?:Phone|Tel|Mobile|SĐT|Điện\s+thoại|Di\s+động)[::\s-]*(\+?84?[\s-.]?0?[1-9][\d\s-()]{8,12})/gi,
    ];

    const foundPhones = new Set();

    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match
            .replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|Di động)[:\s]*/i, "")
            .replace(/[^\d+]/g, "");

          console.log(`🔧 Processing phone: "${match}" → "${cleanPhone}"`);

          if (this.isValidVietnamesePhone(cleanPhone)) {
            console.log(`✅ FIXED valid phone: ${cleanPhone}`);
            foundPhones.add(cleanPhone);
          } else {
            console.log(`❌ Invalid phone: ${cleanPhone}`);
          }
        }
      }
    }

    const phoneArray = Array.from(foundPhones);
    if (phoneArray.length > 0) {
      console.log(`✅ Selected phone: ${phoneArray[0]}`);
      return phoneArray[0];
    }

    console.log(`❌ No valid phone found`);
    return "";
  }

  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      return false;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // FIXED: Exclude date patterns that look like phone numbers
    const datePatterns = [
      /^[12]\d{7}$/, // 8-digit dates like 20230101
      /^0?[12]\d{7}$/, // 9-digit dates with leading 0
      /^[0-3]\d[01]\d20\d{2}$/, // Date formats like 15012023
      /^320001\d{3}$/, // Specific corrupted pattern we're seeing
    ];

    for (const datePattern of datePatterns) {
      if (datePattern.test(cleanPhone)) {
        console.log(`📅 Filtered out date/corrupted pattern: ${cleanPhone}`);
        return false;
      }
    }

    // Vietnamese patterns
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/, // Vietnamese local: 0xxxxxxxxx
      /^\+84[1-9]\d{8,9}$/, // Vietnamese international: +84xxxxxxxxx
      /^84[1-9]\d{8,9}$/, // Vietnamese without +: 84xxxxxxxxx
    ];

    return vietnamesePatterns.some((pattern) => pattern.test(cleanPhone));
  }

  private static extractAddress(text: string): string {
    console.log(`🏠 FIXED extracting address...`);

    // FIXED: Don't extract corrupted binary data as addresses
    const addressPatterns = [
      // Vietnamese address patterns with better validation
      /(?:Địa\s*chỉ|Address|Nơi\s*ở)[::\s-]*([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,100})/gi,
      // City/Province patterns
      /(?:TP\.|Thành\s+phố|City|Tỉnh|Province)\s*([a-zA-ZÀ-ỹĐđ\s,.-]{5,50})/gi,
      // Street patterns
      /(?:Số\s*\d+[^\n,]*,\s*(?:Đường|Phố)[^\n,]*,\s*(?:Quận|Huyện)[^\n,]*)/gi,
    ];

    for (const pattern of addressPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanAddress = match
            .replace(
              /^(Địa chỉ|Address|Nơi ở|TP\.|Thành phố|City|Tỉnh|Province)[:\s]*/i,
              "",
            )
            .trim();

          // FIXED: Validate address contains readable content
          if (this.isValidReadableAddress(cleanAddress)) {
            console.log(`✅ FIXED address found: ${cleanAddress}`);
            return cleanAddress;
          }
        }
      }
    }

    console.log(`❌ No valid address found`);
    return "";
  }

  private static isValidReadableAddress(address: string): boolean {
    if (!address || address.length < 10 || address.length > 200) {
      return false;
    }

    // FIXED: Check for corrupted/binary characters
    const readableChars = address.match(/[a-zA-ZÀ-ỹĐđ0-9\s,.-]/g);
    const readableRatio = readableChars
      ? readableChars.length / address.length
      : 0;

    // Must be at least 70% readable characters
    if (readableRatio < 0.7) {
      console.log(
        `❌ Address rejected: Only ${Math.round(readableRatio * 100)}% readable`,
      );
      return false;
    }

    // Check for address indicators
    const hasAddressIndicators =
      /(?:street|st\.|road|rd\.|avenue|ave\.|district|ward|city|province|đường|phố|quận|huyện|thành phố|tỉnh|xã|phường|số)/i.test(
        address,
      );
    const hasNumbers = /\d/.test(address);

    if (hasAddressIndicators || hasNumbers) {
      return true;
    }

    console.log(`❌ Address rejected: No recognizable patterns`);
    return false;
  }

  private static extractLinkedIn(text: string): string {
    const linkedinPattern =
      /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)[^\s]+/gi;
    const match = text.match(linkedinPattern);
    return match ? match[0] : "";
  }

  private static extractSkills(text: string): string {
    console.log(`🛠️ FIXED extracting skills...`);

    const skillsPatterns = [
      /(?:Kỹ\s*năng|Skills|Abilities)[::\s-]*([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,500})/gi,
      /(?:Technical\s+Skills|Programming|Lập\s*trình)[::\s-]*([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,500})/gi,
    ];

    for (const pattern of skillsPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanSkills = match
            .replace(
              /^(Kỹ năng|Skills|Abilities|Technical\s+Skills|Programming|Lập trình)[:\s]*/i,
              "",
            )
            .trim();

          if (
            cleanSkills &&
            cleanSkills.length > 5 &&
            this.isValidReadableContent(cleanSkills)
          ) {
            console.log(
              `✅ FIXED skills found: ${cleanSkills.substring(0, 100)}...`,
            );
            return cleanSkills;
          }
        }
      }
    }

    console.log(`❌ No skills section found`);
    return "";
  }

  private static extractExperience(text: string): string {
    const expPatterns = [
      /(?:Kinh nghiệm|Experience|Work\s+Experience)[::\s]*([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,1000})/gi,
    ];

    for (const pattern of expPatterns) {
      const match = text.match(pattern);
      if (match && match[1] && this.isValidReadableContent(match[1])) {
        return match[1].trim().substring(0, 1000);
      }
    }

    return "";
  }

  private static extractEducation(text: string): string {
    const eduPatterns = [
      /(?:Học vấn|Education|Academic)[::\s]*([a-zA-ZÀ-ỹĐđ0-9\s,.-]{10,500})/gi,
    ];

    for (const pattern of eduPatterns) {
      const match = text.match(pattern);
      if (match && match[1] && this.isValidReadableContent(match[1])) {
        return match[1].trim().substring(0, 500);
      }
    }

    return "";
  }

  private static isValidReadableContent(content: string): boolean {
    if (!content || content.length < 5) return false;

    // Check if content is mostly readable
    const readableChars = content.match(/[a-zA-ZÀ-ỹĐđ0-9\s,.-]/g);
    const readableRatio = readableChars
      ? readableChars.length / content.length
      : 0;

    return readableRatio > 0.6; // Must be at least 60% readable
  }
}
