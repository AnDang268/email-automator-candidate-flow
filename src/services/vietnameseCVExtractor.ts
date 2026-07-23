/**
 * CV Information Extractor
 *
 * Specialized service for extracting candidate information from Vietnamese and English CVs
 * Handles common name patterns, contact formats, and CV structures for both languages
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

export class VietnameseCVExtractor {
  /**
   * Extract candidate information from Vietnamese CV text - ENHANCED
   */
  static extractCandidateInfo(
    text: string,
    fileName?: string,
  ): VietnameseCVData | null {
    console.log(
      `🇻🇳 Starting Vietnamese CV extraction for: ${fileName || "unknown"}`,
    );
    console.log(`📄 Input text length: ${text.length} characters`);
    console.log(`📝 Text preview: "${text.substring(0, 300)}..."`);

    // CRITICAL: Ensure we have clean, isolated state for each extraction
    // Generate cryptographically secure extraction ID
    const array = new Uint8Array(9);
    crypto.getRandomValues(array);
    const secureRandom = Array.from(array, (byte) => byte.toString(36))
      .join("")
      .slice(0, 9);
    const extractionId = `extract_${Date.now()}_${secureRandom}`;
    console.log(`🔑 Extraction ID: ${extractionId}`);

    // ENHANCED: Early edge case detection
    if (!text || text.length < 20) {
      console.warn(
        `❌ Text too short for meaningful extraction: ${text.length} chars`,
      );
      return this.extractFromFilenameFallback(fileName || "");
    }

    // Check for severely corrupted PDF (mostly binary/metadata)
    const readableRatio =
      (text.match(/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g) || [])
        .length / text.length;
    if (readableRatio < 0.1) {
      console.warn(
        `❌ Text severely corrupted (${Math.round(readableRatio * 100)}% readable) - using filename fallback`,
      );
      return this.extractFromFilenameFallback(fileName || "");
    }

    // 🎯 ENHANCED: Try to extract email from RAW text BEFORE cleaning
    // This prevents losing emails that might be removed during cleaning
    console.log(`🔍 Pre-clean email extraction from raw text...`);
    const rawEmail = this.extractEmail(text);
    console.log(`📧 Raw email extraction result: "${rawEmail || "none"}"`);

    // Clean and normalize the text first
    const cleanedText = this.cleanAndNormalizeText(text);
    console.log(`🧹 Cleaned text length: ${cleanedText.length} characters`);

    // Extract information in order of reliability
    const name = this.extractVietnameseName(cleanedText, fileName);
    // 🎯 ENHANCED: Use raw email if found, otherwise try cleaned text
    const email = rawEmail || this.extractEmail(cleanedText);

    // Check if we have minimum viable extraction results
    if (!name && !email) {
      console.warn(
        `❌ Critical extraction failure: No valid name or email found`,
      );
      console.warn(
        `📊 Text quality: ${cleanedText.length} chars, ${cleanedText.split(/\s+/).length} words`,
      );

      // ENHANCED FALLBACK: Try to extract info from filename when text extraction fails
      const fallbackResult = this.extractFromFilenameFallback(fileName || "");
      if (fallbackResult) {
        console.log(`🆘 Using filename fallback extraction`);
        return {
          ...fallbackResult,
          extractedText: cleanedText,
        };
      }

      // Return null or throw error to indicate extraction failure
      return null; // This will be handled by the caller
    }

    const phone = this.extractPhone(cleanedText);
    const address = this.extractAddress(cleanedText);
    const linkedin = this.extractLinkedIn(cleanedText);
    const skills = this.extractSkills(cleanedText);
    const experience = this.extractExperience(cleanedText);
    const education = this.extractEducation(cleanedText);

    // 🎯 ENHANCED: Generate placeholder email if not found, using name or filename
    let finalEmail = email;
    if (!finalEmail) {
      console.warn(`⚠️ No email found, generating placeholder...`);
      const sourceForEmail =
        name || this.extractNameFromFilename(fileName || "");
      if (sourceForEmail && sourceForEmail !== "Unknown Candidate") {
        const nameForEmail = sourceForEmail
          .toLowerCase()
          .replace(/đ/g, "d")
          .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, "a")
          .replace(/[èéẹẻẽêềếệểễ]/g, "e")
          .replace(/[ìíịỉĩ]/g, "i")
          .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, "o")
          .replace(/[ùúụủũưừứựửữ]/g, "u")
          .replace(/[ỳýỵỷỹ]/g, "y")
          .replace(/\s+/g, "")
          .replace(/[^a-z0-9]/g, "");
        finalEmail = `${nameForEmail}.${Date.now()}@noemail.local`;
      } else {
        finalEmail = `candidate.${Date.now()}@noemail.local`;
      }
      console.log(`📧 Generated placeholder email: ${finalEmail}`);
    }

    // CRITICAL: Final validation to prevent PDF metadata as names
    let finalName = name || "Unknown Candidate";

    // Double-check the extracted name one more time
    if (finalName && finalName !== "Unknown Candidate") {
      // Check if the name is unreasonably long (likely full text extraction)
      if (finalName.length > 100) {
        console.warn(
          `🚨 CRITICAL: Name too long (${finalName.length} chars), likely text extraction error`,
        );
        console.warn(`🔄 Falling back to filename extraction...`);

        // Try filename extraction as final fallback
        const filenameName = this.extractNameFromFilename(fileName || "");
        if (filenameName && filenameName.length <= 50) {
          finalName = filenameName;
          console.log(`✅ Using filename extracted name: "${finalName}"`);
        } else {
          console.warn(
            `❌ No valid filename extraction available - blocking import`,
          );
          return null; // Block the import completely
        }
      }

      // Check for obvious PDF metadata or non-name content
      if (
        this.isPDFMetadata(finalName) ||
        this.isObviouslyNotAName(finalName)
      ) {
        console.warn(
          `🚨 CRITICAL: Final validation caught invalid name: "${finalName}"`,
        );
        console.warn(`🔄 Falling back to filename extraction...`);

        // Try filename extraction as final fallback
        const filenameName = this.extractNameFromFilename(fileName || "");
        if (
          filenameName &&
          !this.isPDFMetadata(filenameName) &&
          !this.isObviouslyNotAName(filenameName)
        ) {
          finalName = filenameName;
          console.log(`✅ Using filename extracted name: "${finalName}"`);
        } else {
          console.warn(
            `❌ No valid filename extraction available - blocking import`,
          );
          return null; // Block the import completely
        }
      }
    }

    // CRITICAL: Final cross-validation to prevent data pollution
    console.log(`🔍 Final validation for extraction ${extractionId}:`);
    console.log(`   - Name: "${finalName}" (from ${fileName})`);
    console.log(`   - Email: "${finalEmail}"`);
    console.log(`   - Phone: "${phone}"`);

    // Ensure the extracted name makes sense for this specific file
    if (fileName && finalName && finalName !== "Unknown Candidate") {
      const nameFromFile = this.extractNameFromFilename(fileName);
      if (
        nameFromFile &&
        nameFromFile !== finalName &&
        !this.isPDFMetadata(nameFromFile) &&
        !this.isObviouslyNotAName(nameFromFile)
      ) {
        console.warn(`⚠️ Potential name mismatch:`);
        console.warn(`   - Extracted: "${finalName}"`);
        console.warn(`   - Filename suggests: "${nameFromFile}"`);
        console.warn(`   - File: ${fileName}`);

        // Use filename if extracted name seems wrong but filename looks valid
        if (this.isObviouslyNotAName(finalName) || finalName.length > 50) {
          console.log(
            `🔄 Switching to filename-based name due to extraction error`,
          );
          finalName = nameFromFile;
        }

        // If filename suggests a different valid name, consider it
        if (
          this.isValidVietnameseNameRelaxed(nameFromFile) &&
          !this.isValidVietnameseNameRelaxed(finalName)
        ) {
          console.log(`🔄 Using filename-based name as it seems more reliable`);
          finalName = nameFromFile;
        }

        // 🎯 NEW: If OCR result has obvious corruption but filename is clear, prefer filename
        if (
          finalName.includes("Hoc Hqc") ||
          finalName.includes("Lé Nh") ||
          finalName.includes("�") ||
          (finalName.split(" ").length > 5 &&
            nameFromFile.split(" ").length <= 4)
        ) {
          console.log(
            `🔄 OCR result appears corrupted, using filename: "${nameFromFile}"`,
          );
          finalName = nameFromFile;
        }
      }
    }

    // Final sanity check: reject if we still have obvious PDF metadata
    if (this.isPDFMetadata(finalName)) {
      console.error(
        `🚨 CRITICAL: Final validation failed - rejecting PDF metadata as name: "${finalName}"`,
      );
      return null;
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

    console.log(`✅ Vietnamese CV extraction completed for ${extractionId}:`, {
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
   * Clean and normalize text with enhanced PDF metadata removal and corruption handling
   */
  private static cleanAndNormalizeText(text: string): string {
    if (!text) return "";

    let cleanedText = text;

    // STEP 1: Remove PDF metadata and technical strings
    cleanedText = cleanedText
      // Remove PDF metadata prefixes
      .replace(/^[a-z]{2}_/, "") // Remove language prefixes like "en_"
      .replace(/Skia\/PDF[^a-zA-Z]*/g, "") // Remove Skia/PDF metadata
      .replace(/GoogleDocsRenderer[^a-zA-Z]*/g, "") // Remove Google Docs metadata
      .replace(/mailto:/g, "") // Clean mailto: prefixes
      .replace(/https?:\/\/[^\s]+/g, " "); // Remove URLs (keep as spaces for structure)

    // STEP 2: Enhanced binary/corrupted content removal
    // Calculate corruption ratio to determine cleaning strategy
    const totalLength = cleanedText.length;
    const corruptedChars = cleanedText.match(
      /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g,
    );
    const corruptionRatio = corruptedChars
      ? corruptedChars.length / totalLength
      : 0;

    console.log(
      `🔍 Text corruption analysis: ${Math.round(corruptionRatio * 100)}% corrupted characters`,
    );

    if (corruptionRatio > 0.8) {
      // Severely corrupted - aggressive cleaning
      console.log(
        `🚨 Severely corrupted PDF detected - applying aggressive cleaning`,
      );

      // Try to salvage readable segments
      const readableSegments =
        cleanedText.match(
          /[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._\-\d\s]{10,}/g,
        ) || [];

      if (readableSegments.length > 0) {
        cleanedText = readableSegments
          .filter((segment) => {
            // Filter out segments that are still mostly corrupted
            const segmentCorruption =
              (
                segment.match(
                  /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g,
                ) || []
              ).length / segment.length;
            return segmentCorruption < 0.5;
          })
          .join(" ");
      } else {
        // If no readable segments found, return empty (will trigger filename fallback)
        console.log(`💀 No readable segments found in severely corrupted PDF`);
        return "";
      }
    } else {
      // Standard cleaning for moderately corrupted or clean PDFs
      // CRITICAL: Keep Vietnamese diacritics - \w doesn't include them!
      cleanedText = cleanedText
        .replace(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]+/g, " ") // Keep only printable ASCII + Vietnamese
        // Don't remove special chars that might be Vietnamese diacritics
        .replace(
          /[^\sa-zA-Z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ@._\-()\/,.:;'"]+/g,
          " ",
        );
    }

    // STEP 3: Final normalization
    cleanedText = cleanedText
      .replace(/\s+/g, " ") // Normalize whitespace
      .trim();

    // STEP 4: Final quality check - extract meaningful text segments
    if (cleanedText.length > 0) {
      // Try to find readable segments with word boundaries
      const readableSegments =
        cleanedText.match(
          /\b[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._-]{2,}(?:\s+[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._-]{2,})*\b/g,
        ) || [];

      if (
        readableSegments.length > 0 &&
        readableSegments.join(" ").length > cleanedText.length * 0.3
      ) {
        // Use segments if they represent a substantial portion of the original
        cleanedText = readableSegments.join(" ");
      }
    }

    console.log(
      `🧹 Text cleaning: ${text.length} → ${cleanedText.length} chars`,
    );
    console.log(`📝 Cleaned preview: "${cleanedText.substring(0, 200)}..."`);

    return cleanedText;
  }
  /**
   * Extract Vietnamese and English names with enhanced patterns
   */
  private static extractVietnameseName(
    text: string,
    fileName?: string,
  ): string {
    console.log(`👤 Extracting name (Vietnamese/English support)...`);
    console.log(`📝 First 200 chars of text: "${text.substring(0, 200)}"`);

    // PRIORITY FIX: Check if text is heavily corrupted/metadata first
    const isTextCorrupted = this.isTextCorrupted(text);

    if (isTextCorrupted && fileName) {
      console.log(
        `🚨 Text is heavily corrupted - prioritizing filename extraction`,
      );
      const fileNameExtracted = this.extractNameFromFilename(fileName);
      if (fileNameExtracted) {
        console.log(
          `✅ Using filename extraction for corrupted PDF: "${fileNameExtracted}"`,
        );
        return this.formatVietnameseName(fileNameExtracted);
      }
    }

    // Try text-based extraction methods first (more reliable for clean text)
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

    for (const [
      _index,
      { name: methodName, method },
    ] of textMethods.entries()) {
      try {
        const extractedName = method();
        console.log(
          `🔍 Method "${methodName}" extracted: "${extractedName || "none"}"`,
        );

        if (extractedName) {
          // ENHANCED: Check for PDF metadata before validation
          if (this.isPDFMetadata(extractedName)) {
            console.warn(
              `🚨 Method "${methodName}" extracted PDF metadata: "${extractedName}" - REJECTING`,
            );
            continue;
          }

          if (this.isValidVietnameseName(extractedName)) {
            console.log(
              `✅ Method "${methodName}" found valid name: "${extractedName}"`,
            );
            return this.formatVietnameseName(extractedName);
          } else {
            console.log(
              `❌ Method "${methodName}" found name but invalid: "${extractedName}"`,
            );
          }
        }
      } catch (error: unknown) {
        const err = error as Error;
        console.warn(
          `⚠️ Name extraction method "${methodName}" failed:`,
          err.message,
        );
      }
    }

    // Try relaxed text extraction before falling back to filename
    const relaxedName = this.extractNameRelaxed(text);
    if (relaxedName && this.isValidVietnameseNameRelaxed(relaxedName)) {
      // ENHANCED: Check for PDF metadata in relaxed extraction too
      if (this.isPDFMetadata(relaxedName)) {
        console.warn(
          `🚨 Relaxed extraction found PDF metadata: "${relaxedName}" - REJECTING`,
        );
      } else {
        console.log(`✅ Relaxed extraction found: "${relaxedName}"`);
        return this.formatVietnameseName(relaxedName);
      }
    }

    // Try filename extraction - prioritize this for corrupted PDFs
    const fileNameExtracted = this.extractNameFromFilename(fileName || "");
    console.log(
      `📂 Filename extraction result: "${fileNameExtracted || "none"}"`,
    );

    if (fileNameExtracted) {
      // Check for various indicators of corrupted or metadata-heavy PDFs
      const hasCorruptedText =
        text.length < 100 ||
        text.includes("BaseFont") ||
        text.includes("ArialMT") ||
        text.includes("Google Docs Renderer") ||
        text.includes("FontDescriptor") ||
        text.includes("Encoding") ||
        text.includes("TrueType");

      const hasPrimaryMetadataInText =
        text.includes("Google Docs Renderer") ||
        text.includes("BaseFont ArialMT");

      if (hasCorruptedText || hasPrimaryMetadataInText) {
        console.log(
          `🔧 Corrupted/metadata PDF detected - prioritizing filename extraction: "${fileNameExtracted}"`,
        );
        // More lenient validation for corrupted PDFs - just check basic structure
        if (
          fileNameExtracted.length >= 6 &&
          fileNameExtracted.split(" ").length >= 2
        ) {
          console.log(
            `✅ Using filename as primary source due to text corruption`,
          );
          return this.formatVietnameseName(fileNameExtracted);
        }
      } else {
        // Standard validation for good text extraction
        if (this.isValidVietnameseName(fileNameExtracted)) {
          console.log(`⚠️ Using filename as fallback: "${fileNameExtracted}"`);
          return this.formatVietnameseName(fileNameExtracted);
        }
      }
    } else {
      console.warn(
        `❌ No filename extraction possible from: "${fileName || "no filename"}"`,
      );
    }

    console.warn(`❌ Could not extract valid Vietnamese name from any source`);
    return null as unknown as string; // Return null to indicate failure (type assertion for legacy compatibility)
  }

  /**
   * Check if text is heavily corrupted with PDF metadata
   */
  private static isTextCorrupted(text: string): boolean {
    if (!text || text.length < 50) return true;

    // Count corruption indicators
    const corruptionIndicators = [
      text.includes("BaseFont"),
      text.includes("ArialMT"),
      text.includes("GoogleDocsRenderer"),
      text.includes("FontDescriptor"),
      text.includes("Encoding"),
      text.includes("TrueType"),
      text.includes("endobj"),
      text.includes("endstream"),
      text.includes("/Type /Page"),
      text.includes("/Filter /FlateDecode"),
      // Check for high ratio of special characters
      (text.match(/[^\w\s\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9@._-]/g) || [])
        .length /
        text.length >
        0.6,
      // ENHANCED: Check for corrupted Vietnamese characters patterns
      text.includes("Hoc Hqc") ||
        text.includes("Lé Nh") ||
        text.includes("Bii L"),
      // Check for gibberish words (multiple uppercase/lowercase mix in short words)
      (text.match(/\b[a-z]+[A-Z][a-z]*[A-Z][a-z]*\b/g) || []).length > 5,
      // Check readable text ratio
      (() => {
        const words = text.split(/\s+/).filter((w) => w.length > 2);
        const readableWords = words.filter((w) =>
          /^[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]+$/.test(w),
        );
        return words.length > 0 && readableWords.length / words.length < 0.3;
      })(),
    ];

    const corruptionCount = corruptionIndicators.filter(Boolean).length;
    // STRICTER: Reduce threshold from 3 to 2 for faster detection
    const isCorrupted = corruptionCount >= 2;

    console.log(
      `🔍 Text corruption check: ${corruptionCount}/11 indicators - ${isCorrupted ? "CORRUPTED" : "CLEAN"}`,
    );

    return isCorrupted;
  }

  /**
   * Extract name from document header (first lines)
   */
  private static extractNameFromHeader(text: string): string {
    console.log(`🔍 Looking for name in document header...`);

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    // Check first 5 lines for name patterns
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const line = lines[i];
      console.log(`📝 Checking line ${i + 1}: "${line}"`);

      // Skip lines that are obviously not names (check only first 6 words)
      const lineFirstWords = line.split(/\s+/).slice(0, 6).join(" ");
      if (this.isNotName(lineFirstWords)) {
        console.log(
          `❌ Line ${i + 1} first part is not a name: "${lineFirstWords}"`,
        );
        continue;
      }

      // Look for name patterns (both Vietnamese and English) - Check ONLY first part of line
      const firstWords = line.split(/\s+/).slice(0, 6).join(" "); // First 6 words max
      const nameMatch = firstWords.match(
        /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
      );

      if (nameMatch) {
        const potentialName = nameMatch[1].trim();
        console.log(
          `🎯 Found potential name in line ${i + 1}: "${potentialName}"`,
        );

        if (this.isValidVietnameseName(potentialName)) {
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
    console.log(`🔍 Looking for name using Vietnamese CV patterns...`);

    // Common Vietnamese CV patterns - ENHANCED with more variations
    const patterns = [
      // PRIORITY 1: Extract name between "Full" and next word (for "Full TRÚC PHƯƠNG Date")
      /Full\s+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỶỸỴĐa-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỶỸỴĐa-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*)+)\s+(?:Date|Email|Phone|Address|Birth)/gi,

      // "Họ và tên: NAME" pattern (with and without diacritics)
      /(?:Họ\s+và\s+tên|Họ\s+tên|Tên|Ho\s+va\s+ten|Ho\s+ten|Ten)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,

      // "Full Name" or "Fullname" patterns
      /(?:Full\s*Name|Fullname|Họ\s+tên\s+đầy\s+đủ)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,

      // "Name:" at start of line
      /^(?:Name|Tên)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gm,

      // "CURRICULUM VITAE" followed by name
      /(?:CURRICULUM\s+VITAE|CV|Resume|Hồ\s+sơ)\s+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,

      // Name before email or phone (Vietnamese context)
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)(?:\s+[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\s+(?:\+84|0)[1-9]\d{8,9})/gi,

      // Vietnamese personal information section
      /(?:Thông\s+tin\s+cá\s+nhân|Thông\s+tin\s+liên\s+hệ|Personal\s+Information)[\s\S]{0,200}?(?:Họ\s+tên|Tên|Name)[:\s-]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          // Extract the name part from the match
          const nameMatch = match.match(
            /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 Pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            if (this.isValidVietnameseName(potentialName)) {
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
    console.log(`🔍 Looking for name using English CV patterns...`);

    // English CV patterns with PDF metadata exclusion
    const patterns = [
      // "Full Name: NAME" pattern (but not "Name BaseFont" or similar PDF metadata)
      /(?:Full\s+Name)[:\s]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,

      // Name at document start (often first line in English CVs)
      /^([A-Z][A-Z\s]+)$/gm,

      // Name before contact info in English format
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})[\s\n]*(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+?1)?[0-9\s\-.()]{10,14})/gi,

      // Name in header context with English titles
      /(?:Curriculum\s+Vitae|Resume|CV)[\s\n]+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,

      // Name with date format (common in English CVs)
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})[\s\n]*\d{2}[-/]\d{2}[-/]\d{4}/gi,
    ];

    for (const [index, pattern] of patterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          // Extract the name part from the match
          const nameMatch = match.match(
            /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 English pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            // Skip PDF metadata patterns
            if (this.isPDFMetadata(potentialName)) {
              console.log(`❌ Rejected PDF metadata: "${potentialName}"`);
              continue;
            }

            if (this.isValidEnglishName(potentialName)) {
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
    console.log(`🔍 Looking for name by position...`);

    // Get first 500 characters and look for Vietnamese name patterns
    const firstPart = text.substring(0, 500);
    const namePattern =
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;

    const matches = firstPart.match(namePattern) || [];

    for (const match of matches) {
      const potentialName = match.trim();
      console.log(`🎯 Position-based extraction found: "${potentialName}"`);

      if (this.isValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }

    return "";
  }
  /**
   * Extract name from filename with enhanced Vietnamese name support (with/without diacritics)
   */
  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";

    console.log(`📂 Extracting name from filename: "${fileName}"`);

    // ENHANCED: Handle space-separated names with suffix (like "BUI THI KHANH DIEM - ATOP.pdf")
    if (fileName.match(/^[A-Z\s]+ - [A-Z]{2,10}\.pdf$/i)) {
      const beforeSuffix = fileName.split(" - ")[0];
      console.log(
        `🔍 Processing space-separated filename with suffix: "${beforeSuffix}"`,
      );

      // Validate it looks like a Vietnamese name
      if (beforeSuffix.length >= 6 && beforeSuffix.split(" ").length >= 2) {
        const extractedName = beforeSuffix
          .split(" ")
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(
          `✅ Space-separated filename extraction successful: "${extractedName}"`,
        );
        return extractedName;
      }
    }

    // Enhanced handling for Vietnamese names WITHOUT diacritics (like TRAN_LAM_MINH_QUYEN)
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, "");
      let nameParts = nameWithoutExtension.split("_");

      console.log(
        `🔍 Processing underscore-separated filename: "${fileName}" → parts: [${nameParts.join(", ")}]`,
      );

      // ENHANCED: If we have 4 parts and last part is very short (likely suffix like "AC"), use only first 3 parts
      if (nameParts.length === 4 && nameParts[3].length <= 2) {
        console.log(
          `🔧 Detected 4 parts with short suffix "${nameParts[3]}" - using first 3 parts only`,
        );
        nameParts = nameParts.slice(0, 3); // Take only first 3 parts
      }

      if (nameParts.length >= 2 && nameParts.length <= 5) {
        // Convert to proper case and join with spaces
        const extractedName = nameParts
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(
          `📋 Vietnamese name without diacritics detected: "${extractedName}"`,
        );

        // For names without diacritics, be more lenient with validation - just check basic structure
        if (extractedName.length >= 6 && extractedName.split(" ").length >= 2) {
          console.log(`✅ Filename extraction successful: "${extractedName}"`);
          return extractedName;
        } else {
          console.log(
            `❌ Filename extraction failed validation: length=${extractedName.length}, words=${extractedName.split(" ").length}`,
          );
        }
      } else {
        console.log(
          `❌ Invalid name parts count: ${nameParts.length} (expected 2-5)`,
        );
      }
    }

    // Special handling for Google Docs generated filenames or job-suffixed filenames
    if (
      fileName.includes("_Backend_Developer") ||
      fileName.includes("_Developer") ||
      fileName.includes("_Engineer") ||
      fileName.includes("_Frontend_Developer") ||
      fileName.includes("_Full_Stack_Developer")
    ) {
      console.log(`🔍 Analyzing job-suffixed filename: "${fileName}"`);

      // Look for pattern like "Cao_Phu_Vinh_Backend_Developer.pdf"
      const nameMatch = fileName.match(
        /^([A-Z][a-z]+(?:_[A-Z][a-z]+){1,3})_(?:Backend_|Frontend_|Full_Stack_)?(?:Developer|Engineer)/i,
      );
      if (nameMatch) {
        const extractedName = nameMatch[1].replace(/_/g, " ");
        console.log(
          `📋 Job-suffixed filename pattern detected: "${extractedName}"`,
        );

        // Validate the extracted name is reasonable
        if (extractedName.length >= 6 && extractedName.split(" ").length >= 2) {
          return extractedName;
        }
      }

      // Fallback: try to extract first 2-4 parts before job title
      const parts = fileName.replace(/\.pdf$/i, "").split("_");
      if (parts.length >= 4) {
        // Need at least name parts + job title
        const nameParts = [];
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          // Stop when we hit common job title words
          if (
            /^(Backend|Frontend|Full|Stack|Developer|Engineer|Manager|Analyst)$/i.test(
              part,
            )
          ) {
            break;
          }
          nameParts.push(part);
        }

        if (nameParts.length >= 2 && nameParts.length <= 4) {
          const extractedName = nameParts
            .map(
              (part) =>
                part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
            )
            .join(" ");
          console.log(
            `📋 Fallback job-suffixed extraction: "${extractedName}"`,
          );

          if (extractedName.length >= 6) {
            return extractedName;
          }
        }
      }
    }

    // Remove extension and common prefixes
    const cleanName = fileName
      .replace(/\.(pdf|doc|docx|txt)$/i, "")
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, "")
      .replace(/[\s_-]+/g, " ")
      .trim();

    // Look for Vietnamese name pattern in filename (with diacritics)
    const nameMatch = cleanName.match(
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
    );

    if (nameMatch) {
      const potentialName = nameMatch[1].trim();
      console.log(`📂 Filename extraction found: "${potentialName}"`);

      if (this.isValidVietnameseName(potentialName)) {
        return potentialName;
      }
    }

    return "";
  }

  /**
   * Extract name from context clues (near contact info, titles, etc.)
   */
  private static extractNameFromContext(text: string): string {
    console.log(`🔍 Looking for name using context clues...`);

    // Look for names near contact information
    const contextPatterns = [
      // Name before phone/email pattern
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)[\s\n]*(?:(?:Phone|Tel|Mobile|SĐT|Điện thoại)[:\s]*(?:\+84|0)[1-9]\d{8,9}|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi,

      // Name after job title pattern
      /(?:Developer|Engineer|Programmer|Designer|Manager|Analyst|Assistant|Specialist|Kỹ sư|Lập trình viên|Thiết kế|Quản lý)[\s\n]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,

      // Name in contact section
      /(?:Contact|Liên hệ|Thông tin)[\s\S]*?([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/gi,
    ];

    for (const [index, pattern] of contextPatterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const nameMatch = match.match(
            /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/,
          );

          if (nameMatch) {
            const potentialName = nameMatch[1].trim();
            console.log(
              `🎯 Context pattern ${index + 1} found potential name: "${potentialName}"`,
            );

            if (this.isValidVietnameseName(potentialName)) {
              return potentialName;
            }
          }
        }
      }
    }

    return "";
  }

  /**
   * Relaxed name extraction for difficult cases
   */
  private static extractNameRelaxed(text: string): string {
    console.log(`🔍 Using relaxed name extraction...`);

    // Get first 1000 characters where names are most likely
    const firstPart = text.substring(0, 1000);

    // Find all potential Vietnamese name patterns
    const namePattern =
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;

    const allMatches = firstPart.match(namePattern) || [];

    // Score each potential name
    let bestName = "";
    let bestScore = 0;

    for (const match of allMatches) {
      const potentialName = match.trim();
      let score = 0;

      // Prefer names that appear early in document
      const position = firstPart.indexOf(potentialName);
      score += Math.max(0, 500 - position) / 100; // Early appearance bonus

      // Prefer names with proper Vietnamese structure
      const words = potentialName.split(/\s+/);
      if (words.length === 2 || words.length === 3) score += 2; // Common Vietnamese name length
      if (words.length === 4) score += 1;

      // Prefer names that don't contain common non-name words
      const lowerName = potentialName.toLowerCase();
      if (!this.isNotName(lowerName)) score += 2;

      // Prefer names near contact info
      const context = firstPart.substring(
        Math.max(0, position - 100),
        position + potentialName.length + 100,
      );
      if (/@|\+84|0[1-9]\d{8}|phone|email|tel/i.test(context)) score += 1;

      console.log(`📊 Scoring "${potentialName}": ${score} points`);

      if (
        score > bestScore &&
        this.isValidVietnameseNameRelaxed(potentialName)
      ) {
        bestScore = score;
        bestName = potentialName;
      }
    }

    if (bestName) {
      console.log(
        `🏆 Best relaxed match: "${bestName}" with score ${bestScore}`,
      );
    }

    return bestName;
  }
  /**
   * Extract email address with enhanced corruption handling
   */
  private static extractEmail(text: string): string {
    console.log(`📧 EMAIL EXTRACTION starting...`);
    console.log(`📝 Looking in text: "${text.substring(0, 200)}..."`);

    // STEP 1: Look for emails with possible corruption/concatenation
    // ✅ ENHANCED: Support Unicode emails (Vietnamese domains, IDN)
    const emailPatterns = [
      // Unicode-aware email pattern (supports Vietnamese and international chars)
      /[\p{L}0-9._%+-]+@[\p{L}0-9.-]+\.[\p{L}]{2,}/gu,
      // Standard ASCII email pattern (fallback)
      /[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      // Email that might be concatenated with other text
      /([\p{L}0-9._%+-]+@[\p{L}0-9.-]+\.[\p{L}]{2,})[^\p{L}0-9@._-]*/gu,
      // Email within metadata context
      /mailto:([\p{L}0-9._%+-]+@[\p{L}0-9.-]+\.[\p{L}]{2,})/gu,
    ];

    const foundEmails: Array<{
      email: string;
      position: number;
      priority: number;
    }> = [];

    for (const pattern of emailPatterns) {
      const regex = new RegExp(pattern);
      let match;
      const textLower = text.toLowerCase();

      // Reset regex to find all matches
      const globalPattern = new RegExp(pattern.source, "g");
      const matches = text.match(globalPattern);

      if (matches) {
        console.log(
          `🔍 Pattern found ${matches.length} matches: ${JSON.stringify(matches)}`,
        );

        for (const matchStr of matches) {
          let cleanEmail = matchStr;

          // Clean up common corruptions
          cleanEmail = cleanEmail
            .replace(/^mailto:/, "") // Remove mailto: prefix
            .replace(
              /(\.com|\.net|\.org|\.vn|\.edu|\.gov)[^a-zA-Z0-9@._-]*.*$/i,
              "$1",
            ) // Cut after domain
            .replace(/[^a-zA-Z0-9@._-]/g, "") // Remove any non-email characters
            .toLowerCase()
            .trim();

          console.log(`🧹 Processing: "${matchStr}" → "${cleanEmail}"`);

          if (cleanEmail && this.isValidEmail(cleanEmail)) {
            // Find position of email in text
            const position = text.toLowerCase().indexOf(cleanEmail);

            // Calculate priority based on context
            let priority = 0;

            // Look for personal info section indicators before the email (within 500 chars)
            const contextBefore = textLower.substring(
              Math.max(0, position - 500),
              position,
            );

            if (
              /thông\s*tin\s*(cá\s*nhân|liên\s*(hệ|lạc))|personal\s*information|contact\s*info/i.test(
                contextBefore,
              )
            ) {
              priority += 100; // High priority for personal info section
              console.log(`🎯 Email in personal info section: ${cleanEmail}`);
            }

            if (/email|e-mail|gmail/i.test(contextBefore)) {
              priority += 50; // Medium-high priority if labeled as email
              console.log(`📧 Email with label: ${cleanEmail}`);
            }

            // Penalize emails in work experience section
            if (
              /kinh\s*nghiệm|experience|công\s*ty|company/i.test(contextBefore)
            ) {
              priority -= 50; // Lower priority for experience section
              console.log(
                `⚠️ Email in experience section (lower priority): ${cleanEmail}`,
              );
            }

            foundEmails.push({ email: cleanEmail, position, priority });
          }
        }
      }
    }

    // STEP 2: If no emails found in text, try filename extraction
    if (foundEmails.length === 0) {
      console.log(
        `🔍 No emails in text, checking if filename contains clues...`,
      );
      // Sometimes filenames might hint at email domains
      // This is a fallback for very corrupted PDFs
      console.log(`❌ No valid email after processing all patterns`);
      return "";
    }

    // Sort by priority (highest first), then by position (earliest first)
    foundEmails.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return a.position - b.position;
    });

    const bestEmail = foundEmails[0].email;
    console.log(
      `✅ BEST EMAIL SELECTED: ${bestEmail} (priority: ${foundEmails[0].priority}, position: ${foundEmails[0].position})`,
    );
    console.log(
      `📊 All candidates: ${JSON.stringify(foundEmails.map((e) => ({ email: e.email, priority: e.priority })))}`,
    );

    return bestEmail;
  }
  /**
   * Extract phone number with enhanced validation and filtering
   */
  private static extractPhone(text: string): string {
    console.log(`📱 Extracting phone number...`);

    const phonePatterns = [
      // Vietnamese mobile patterns with boundary checking - ENHANCED
      /(?:\+84|84)?[\s\-.()]?0?(3[2-9]|5[25689]|7[06-9]|8[1-689]|9[0-46-9])\d{7,8}(?!\d)/g,
      // General Vietnamese landline and mobile with boundary checking
      /(?:\+84|84)?[\s\-.()]?0[1-9]\d{8,9}(?!\d)/g,
      // Labeled phone patterns - ENHANCED with Vietnamese variations
      /(?:Phone|Tel|Mobile|SĐT|S\u0110T|Điện\s+thoại|Di\s+động|Đt|phone|tel|mobile|sđt|điện\s*thoại|di\s*động)[::\s-]*(\+?84?[\s-.]?0?[1-9][\d\s-()]{8,12})/gi,
      // Contact section phones - ENHANCED
      /(?:Contact|Liên\s+hệ|Thông\s+tin\s+liên\s+hệ|Liên\s+lạc)[\s\S]{0,200}?(\+?84[\s-.]?0?[1-9][\d\s-()]{8,12})/gi,
      // Phone in personal info section
      /(?:Thông\s+tin\s+cá\s+nhân|Personal\s+Information)[\s\S]{0,300}?(?:Phone|Tel|Mobile|SĐT|Điện\s+thoại|Di\s+động|Đt)[::\s-]*(\+?84?[\s-.]?0?[1-9][\d\s-()]{8,12})/gi,
      // Phone number in format: "Số điện thoại: xxxx"
      /(?:Số\s+điện\s+thoại|Phone\s+number)[::\s-]*(\+?84?[\s-.]?0?[1-9][\d\s-()]{8,12})/gi,
    ];

    const foundPhones = new Set<string>();

    for (const [index, pattern] of phonePatterns.entries()) {
      const matches = text.match(pattern);
      if (matches) {
        console.log(`📞 Pattern ${index + 1} found ${matches.length} matches`);

        for (const match of matches) {
          const cleanPhone = match
            .replace(
              /^(Phone|Tel|Mobile|SĐT|Điện thoại|Di động|phone|tel|mobile|Contact|Liên hệ|Thông tin liên hệ)[:\s]*/i,
              "",
            )
            .replace(/[^\d+]/g, "");

          console.log(`🧹 Processing phone: "${match}" → "${cleanPhone}"`);

          // Enhanced validation with date filtering
          if (this.isValidPhoneNotDate(cleanPhone)) {
            console.log(`✅ Found valid phone: ${cleanPhone}`);
            foundPhones.add(cleanPhone);
          } else {
            console.log(`❌ Invalid/date phone filtered: ${cleanPhone}`);
          }
        }
      }
    }

    // Return the first valid phone found
    const phoneArray = Array.from(foundPhones);
    if (phoneArray.length > 0) {
      console.log(`✅ Selected phone: ${phoneArray[0]}`);
      return phoneArray[0];
    }

    console.log(`❌ No valid phone found`);
    return "";
  }

  /**
   * Enhanced phone validation that excludes dates and invalid patterns
   */
  private static isValidPhoneNotDate(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      return false;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Exclude obvious date patterns
    const datePatterns = [
      /^[12]\d{7}$/, // 8-digit dates like 15012001, 20230101
      /^0?[12]\d{7}$/, // 9-digit dates with leading 0
      /^[0-3]\d[01]\d20\d{2}$/, // Date formats like 15012001, 31122023
    ];

    for (const datePattern of datePatterns) {
      if (datePattern.test(cleanPhone)) {
        console.log(`📅 Filtered out date pattern: ${cleanPhone}`);
        return false;
      }
    }

    // Original phone validation
    return this.isValidVietnamesePhone(cleanPhone);
  }
  /**
   * Extract address with enhanced validation to filter corrupted content
   */
  private static extractAddress(text: string): string {
    console.log(`🏠 Extracting address...`);

    const addressPatterns = [
      // Vietnamese address patterns - ENHANCED
      /(?:Địa\s*chỉ|Address|Nơi\s*ở|Chỗ\s*ở|Đ\/C|Dia\s*chi)[::\s-]*([^\n]+)/gi,
      // Full address in personal information section
      /(?:Thông\s+tin\s+cá\s+nhân|Personal\s+Information)[\s\S]{0,400}?(?:Địa\s*chỉ|Address|Nơi\s*ở)[::\s-]*([^\n]+)/gi,
      // City/Province patterns - ENHANCED
      /(?:TP\.?|Thành\s+phố|City|Tỉnh|Province|Tp\.|T\.P)\s*([^\n,]+)/gi,
      // District patterns - ENHANCED
      /(?:Quận|Huyện|Q\.|H\.|Quan|Huyen)\s*([^\n,]+)/gi,
      // Ward patterns
      /(?:Phường|Xã|P\.|X\.|Phuong|Xa)\s*([^\n,]+)/gi,
      // Street patterns - ENHANCED
      /(?:Đường|Phố|Street|St\.|Duong|Pho)\s*([^\n,]+)/gi,
      // Address near contact section - ENHANCED
      /(?:Contact|Liên\s+hệ|Thông\s+tin|Liên\s+lạc|Lien\s+he)[\s\S]{0,400}?(?:Địa\s*chỉ|Address|Nơi\s*ở)[::\s-]*([^\n]+)/gi,
      // Common Vietnamese address format: "Số XX, Đường YYY, Quận ZZZ, TP AAA"
      /(?:Số\s*\d+[^\n,]*,\s*(?:Đường|Phố)[^\n,]*,\s*(?:Quận|Huyện)[^\n,]*,\s*(?:TP|Thành\s+phố)[^\n]+)/gi,
    ];

    const foundAddresses = [];

    for (const pattern of addressPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanAddress = match
            .replace(
              /^(Địa chỉ|Address|Nơi ở|Chỗ ở|TP\.?|Thành phố|City|Tỉnh|Province|Quận|Huyện|Q\.|H\.|Đường|Phố|Street|St\.|Contact|Liên hệ|Thông tin)[:\s]*/i,
              "",
            )
            .trim();

          if (
            cleanAddress &&
            cleanAddress.length > 10 &&
            cleanAddress.length < 200
          ) {
            // Enhanced validation: Check if address contains readable content
            if (this.isValidReadableAddress(cleanAddress)) {
              console.log(`✅ Found valid address: ${cleanAddress}`);
              foundAddresses.push(cleanAddress);
            } else {
              console.log(
                `❌ Filtered corrupted address: ${cleanAddress.substring(0, 50)}...`,
              );
            }
          }
        }
      }
    }

    // Return the longest/most complete address found
    if (foundAddresses.length > 0) {
      const bestAddress = foundAddresses.reduce((longest, current) =>
        current.length > longest.length ? current : longest,
      );
      console.log(`✅ Selected address: ${bestAddress}`);
      return bestAddress;
    }

    console.log(`❌ No valid address found`);
    return "";
  }

  /**
   * Validate that an address contains readable content and not corrupted data
   */
  private static isValidReadableAddress(address: string): boolean {
    if (!address || address.length < 10) {
      return false;
    }

    // Check for excessive binary/corrupted characters
    const corruptedChars =
      /[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]/g;
    const corruptedMatches = address.match(corruptedChars);
    const corruptedRatio = corruptedMatches
      ? corruptedMatches.length / address.length
      : 0;

    // If more than 30% of characters are corrupted/binary, reject
    if (corruptedRatio > 0.3) {
      console.log(
        `❌ Address rejected: ${Math.round(corruptedRatio * 100)}% corrupted characters`,
      );
      return false;
    }

    // Check for readable words (at least 50% should be recognizable characters)
    const readableChars = address.match(
      /[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9\s,.-]/g,
    );
    const readableRatio = readableChars
      ? readableChars.length / address.length
      : 0;

    if (readableRatio < 0.5) {
      console.log(
        `❌ Address rejected: Only ${Math.round(readableRatio * 100)}% readable characters`,
      );
      return false;
    }

    // Check for common address indicators (Vietnamese and English)
    const hasAddressIndicators =
      /(?:street|st\.|road|rd\.|avenue|ave\.|district|ward|city|province|đường|phố|quận|huyện|thành phố|tỉnh|xã|phường)/i.test(
        address,
      );
    const hasNumbers = /\d/.test(address); // Addresses often contain numbers

    // Accept if it has address indicators OR numbers with good readability
    if (hasAddressIndicators || (hasNumbers && readableRatio > 0.7)) {
      return true;
    }

    console.log(`❌ Address rejected: No recognizable address patterns`);
    return false;
  }

  /**
   * Extract LinkedIn URL
   */
  private static extractLinkedIn(text: string): string {
    const linkedinPattern =
      /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)[^\s]+/gi;
    const match = text.match(linkedinPattern);
    return match ? match[0] : "";
  }
  /**
   * Extract skills section
   */
  private static extractSkills(text: string): string {
    console.log(`🛠️ Extracting skills...`);

    const skillsPatterns = [
      // Vietnamese skills section - ENHANCED
      /(?:Kỹ\s*năng|Skills|Abilities|Năng\s*lực|Chuyên\s*môn|Ky\s*nang|Nang\s*luc|Chuyen\s*mon)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Technical skills - ENHANCED
      /(?:Technical\s+Skills|Programming|Lập\s*trình|Công\s*nghệ|Lap\s*trinh|Cong\s*nghe|Kỹ\s*thuật|Ky\s*thuat)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Professional skills - ENHANCED
      /(?:Professional\s+Skills|Chuyên\s*nghiệp|Nghề\s*nghiệp|Chuyen\s*nghiep|Nghe\s*nghiep)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Software and tools - ENHANCED
      /(?:Software|Phần\s*mềm|Tools|Công\s*cụ|Phan\s*mem|Cong\s*cu|Công\s*nghệ|Cong\s*nghe)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Computer skills
      /(?:Computer\s*Skills|Tin\s*học|Tin\s*hoc|IT\s*Skills)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Language skills
      /(?:Language\s*Skills|Ngoại\s*ngữ|Ngoai\s*ngu|Languages|Ngôn\s*ngữ|Ngon\s*ngu)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
      // Certifications
      /(?:Certifications?|Chứng\s*chỉ|Chung\s*chi|Bằng\s*cấp|Bang\s*cap)[::\s-]*([^]+?)(?:\n\n|\n(?:[A-Z][a-z]+:)|$)/gi,
    ];

    const foundSkills = [];

    for (const pattern of skillsPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanSkills = match
            .replace(
              /^(Kỹ năng|Skills|Abilities|Năng lực|Chuyên môn|Technical\s+Skills|Programming|Lập trình|Công nghệ|Professional\s+Skills|Chuyên nghiệp|Nghề nghiệp|Software|Phần mềm|Tools|Công cụ)[:\s]*/i,
              "",
            )
            .trim()
            .substring(0, 1000); // Limit length

          if (cleanSkills && cleanSkills.length > 5) {
            console.log(
              `✅ Found skills section: ${cleanSkills.substring(0, 100)}...`,
            );
            foundSkills.push(cleanSkills);
          }
        }
      }
    }

    // Combine or return the most comprehensive skills section
    if (foundSkills.length > 0) {
      const bestSkills = foundSkills.reduce((longest, current) =>
        current.length > longest.length ? current : longest,
      );
      console.log(`✅ Selected skills: ${bestSkills.substring(0, 100)}...`);
      return bestSkills;
    }

    console.log(`❌ No skills section found`);
    return "";
  }

  /**
   * Extract experience section
   */
  private static extractExperience(text: string): string {
    const expPatterns = [
      /(?:Kinh nghiệm|Experience|Work\s+Experience)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
      /(?:Employment|Career)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
    ];

    for (const pattern of expPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim().substring(0, 1000) || "";
      }
    }

    return "";
  }

  /**
   * Extract education section
   */
  private static extractEducation(text: string): string {
    const eduPatterns = [
      /(?:Học vấn|Education|Academic)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
      /(?:University|College|School)[:\s]*([^]+?)(?:\n\n|\n(?:[A-Z])|$)/gi,
    ];

    for (const pattern of eduPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1]?.trim().substring(0, 500) || "";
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
    ];

    return nonNameIndicators.some((indicator) => lowerLine.includes(indicator));
  }
  /**
   * Validate Vietnamese name - ENHANCED with non-diacritics support
   */
  private static isValidVietnameseName(name: string): boolean {
    if (!name || name.length < 4 || name.length > 50) {
      // ⭐ RELAXED: 4 chars (was 6) for OCR
      return false;
    }

    const trimmed = name.trim();

    // CRITICAL: Reject names containing common non-name words
    const lowerName = trimmed.toLowerCase();
    const invalidWords = [
      // CV Header patterns (Vietnamese standard)
      "công hòa",
      "cong hoa",
      "xã hội",
      "xa hoi",
      "chủ nghĩa",
      "chu nghia",
      "việt nam",
      "viet nam",
      "độc lập",
      "doc lap",
      "tự do",
      "tu do",
      "hạnh phúc",
      "hanh phuc",
      "cộng hòa",
      "cong hoa",

      // Contact info
      "email",
      "phone",
      "tel",
      "mobile",
      "address",
      "street",
      "city",
      "province",
      "gmail",
      "yahoo",
      "hotmail",
      "outlook",
      "company",
      "ltd",
      "inc",
      "corp",
      "contact",
      "info",
      "website",
      "facebook",
      "linkedin",
      "skype",
      "zalo",

      // Location names
      "nha trang",
      "ho chi minh",
      "ha noi",
      "da nang",
      "can tho",
      "bien hoa",
      "vung tau",
      "nha be",
      "thu duc",
      "binh duong",
      "dong nai",
      "ba ria",
      "district",
      "ward",
      "commune",
      "quarter",
      "block",
      "building",
      "floor",

      // Job titles & positions - Vietnamese (common job titles in Vietnam recruitment)
      "ct.",
      "gđ.",
      "tgđ.",
      "tp.",
      "chủ tịch",
      "chu tich",
      "giám đốc",
      "giam doc",
      "trưởng phòng",
      "truong phong",
      "phó",
      "pho",
      "kế toán",
      "ke toan",
      "kiểm toán",
      "kiem toan",
      "kế toán kiểm toán",
      "ke toan kiem toan",
      "chuyên viên",
      "chuyen vien",
      "nhân viên",
      "nhan vien",
      "ứng tuyển",
      "ung tuyen",
      "chức danh",
      "chuc danh",
      "vị trí",
      "vi tri",
      "kế toán trưởng",
      "ke toan truong",
      "trợ lý",
      "tro ly",
      "thư ký",
      "thu ky",
      "quản lý",
      "quan ly",
      "giám sát",
      "giam sat",

      // Job titles & positions - English
      "ceo",
      "cfo",
      "cto",
      "coo",
      "director",
      "manager",
      "chairman",
      "vice president",
      "president",
      "accountant",
      "auditor",
      "staff",
      "employee",
      "officer",
      "specialist",
      "coordinator",
      "position",
      "applying for",
      "title",
      "role",
      "assistant",
      "secretary",
      "supervisor",
      "executive",
      "lead",
      "senior",
      "junior",

      // Educational terms
      "chuyên ngành",
      "chuyen nganh",
      "ngành",
      "nganh",
      "major",
      "degree",
      "cử nhân",
      "cu nhan",
      "thạc sĩ",
      "thac si",
      "bachelor",
      "master",
      "đại học",
      "dai hoc",
      "university",
      "college",
      "học viện",
      "hoc vien",
      "tiến sĩ",
      "tien si",
      "cao đẳng",
      "cao dang",
      "trung cấp",
      "trung cap",
    ];

    for (const invalidWord of invalidWords) {
      if (lowerName.includes(invalidWord)) {
        console.log(
          `❌ Rejected name "${trimmed}" - contains invalid word: "${invalidWord}"`,
        );
        return false;
      }
    }

    // First check if it's PDF metadata
    if (this.isPDFMetadata(trimmed)) {
      console.log(`❌ Vietnamese name rejected as PDF metadata: "${trimmed}"`);
      return false;
    }

    const words = trimmed.split(/\s+/);

    // Must have at least 2 words, max 6
    if (words.length < 2 || words.length > 6) {
      return false;
    }

    // Each word should be reasonable length
    for (const word of words) {
      if (word.length < 2 || word.length > 15) {
        return false;
      }
    }

    // Should not contain numbers or special characters
    if (/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(trimmed)) {
      return false;
    }

    // ENHANCED: Check for common Vietnamese family names (with and without diacritics)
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
    ];

    const firstWord = words[0];
    const hasVietnameseFamilyName = commonVietnameseFamilyNames.some(
      (familyName) => firstWord.toLowerCase() === familyName.toLowerCase(),
    );

    // If it has a Vietnamese family name, be more lenient
    if (hasVietnameseFamilyName) {
      console.log(`✅ Detected Vietnamese family name: "${firstWord}"`);
      return true;
    }

    // Should match Vietnamese or English name pattern
    // Pattern supports both Vietnamese diacritical characters and English ASCII
    const namePattern =
      /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+$/;

    return namePattern.test(trimmed);
  }

  /**
   * Validate English name
   */
  private static isValidEnglishName(name: string): boolean {
    if (!name || name.length < 4 || name.length > 50) {
      return false;
    }

    const trimmed = name.trim();

    // First check if it's PDF metadata
    if (this.isPDFMetadata(trimmed)) {
      console.log(`❌ English name rejected as PDF metadata: "${trimmed}"`);
      return false;
    }

    const words = trimmed.split(/\s+/);

    // Must have at least 2 words (first + last name), max 5
    if (words.length < 2 || words.length > 5) {
      return false;
    }

    // Each word should be reasonable length
    for (const word of words) {
      if (word.length < 2 || word.length > 15) {
        return false;
      }
    }

    // Should not contain numbers or special characters
    if (/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(trimmed)) {
      return false;
    }

    // Check for common non-name English words
    const lowerName = trimmed.toLowerCase();
    const nonNameWords = [
      // CV sections
      "experience",
      "education",
      "skills",
      "objective",
      "summary",
      "employment",
      "qualification",
      "certificate",
      "project",

      // Job titles - Technical
      "developer",
      "engineer",
      "manager",
      "programmer",
      "analyst",
      "designer",
      "architect",
      "consultant",
      "administrator",

      // Job titles - General
      "accountant",
      "auditor",
      "director",
      "chairman",
      "president",
      "ceo",
      "cfo",
      "cto",
      "coo",
      "vice president",
      "supervisor",
      "coordinator",
      "specialist",
      "officer",
      "assistant",
      "secretary",
      "executive",
      "lead",
      "senior",
      "junior",
      "staff",
      "employee",

      // Educational
      "university",
      "college",
      "degree",
      "bachelor",
      "master",
      "major",
      "doctorate",
      "phd",

      // Position indicators
      "position",
      "title",
      "role",
      "applying for",
      "applying",
    ];

    if (nonNameWords.some((word) => lowerName.includes(word))) {
      return false;
    }

    // Should match English name pattern (only ASCII letters)
    const englishNamePattern = /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+$/;

    return englishNamePattern.test(trimmed);
  }

  /**
   * Check if text appears to be PDF metadata rather than a real name
   * ENHANCED: More comprehensive detection of PDF artifacts
   */
  private static isPDFMetadata(text: string): boolean {
    if (!text) return false;

    const lowerText = text.toLowerCase();
    const trimmedText = text.trim();

    // CRITICAL: Common PDF filter and encoding patterns that are mistaken for names
    const criticalPDFPatterns = [
      /^Filter\s+[A-Za-z]+decode$/i, // "Filter Flatedecode", "Filter ASCIIHexDecode"
      /^[A-Za-z]+decode$/i, // "Flatedecode", "LZWDecode", "ASCIIHexDecode"
      /Filter\s+/i, // Any text starting with "Filter "
      /^TI[A-Z0-9]+[a-z]*$/i, // Technical IDs like "TINj4", "TIrpc"
      /^[A-Z]{2,}[0-9]+[A-Za-z]*$/, // Technical codes like "ABCD123", "XYZ456abc"
    ];

    // Check critical patterns first
    for (const pattern of criticalPDFPatterns) {
      if (pattern.test(trimmedText)) {
        console.warn(
          `🚨 CRITICAL PDF PATTERN DETECTED: "${trimmedText}" matches ${pattern}`,
        );
        return true;
      }
    }

    // Common PDF metadata keywords that indicate this is not a name
    const pdfMetadataKeywords = [
      "basefont",
      "arialmt",
      "encoding",
      "winansiencoding",
      "fontdescriptor",
      "truetype",
      "subtype",
      "firstchar",
      "lastchar",
      "widths",
      "avgwidth",
      "maxwidth",
      "fontweight",
      "xheight",
      "leading",
      "author",
      "creator",
      "producer",
      "title",
      "subject",
      "keywords",
      "moddate",
      "creationdate",
      "pdf",
      "generator",
      "googledocs",
      "renderer",
      "microsoft",
      "adobe",
      "skia",
      "identity",
      "objstm",
      "first",
      "type font",
      "type fontdescriptor",
      "google docs renderer",
      "docs renderer",
      "pdf renderer",
      // PDF filters and compression methods
      "filter",
      "flatedecode",
      "filterdecode",
      "asciihexdecode",
      "ascii85decode",
      "lzwdecode",
      "runlengthdecode",
      "ccittfaxdecode",
      "jbig2decode",
      "dctdecode",
      "jpxdecode",
      "crypt",
      "length",
      "decodeparms",
      "predictor",
      // PDF structure keywords
      "stream",
      "endstream",
      "startxref",
      "xref",
      "trailer",
      "endobj",
      "catalog",
      "pages",
      "page",
      "procset",
      "font",
      "xobject",
      "colorspace",
      // Font names commonly mistaken for names
      "calibri",
      "arial",
      "times",
      "helvetica",
      "verdana",
      "tahoma",
    ];

    // Check if text contains PDF metadata keywords
    for (const keyword of pdfMetadataKeywords) {
      if (lowerText.includes(keyword)) {
        console.warn(
          `🚨 PDF KEYWORD DETECTED: "${trimmedText}" contains "${keyword}"`,
        );
        return true;
      }
    }

    // Check for patterns that look like PDF metadata
    const metadataPatterns = [
      /^[A-Z][a-z]+ [A-Z][a-z]+[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+$/, // "Name BaseFont ArialMT Encoding WinAnsiEncoding"
      /Font\s+.*Type/i,
      /Encoding.*Ansi/i,
      /^Type\s+/i,
      /\d+\s+\d+\s+obj/i,
      /^[A-Z]+[a-z]*MT$/i, // Font names like "ArialMT", "TimesRomanMT"
      /^[A-Z]{3,}[0-9]{2,}$/, // Technical codes like "ABC123", "DEFG4567"
      /^\w+\s+\w+\s+\w+\s+\w+$/, // Four random words (common in PDF metadata)
    ];

    return metadataPatterns.some((pattern) => pattern.test(text));
  }

  /**
   * Relaxed validation for difficult extraction cases
   */
  private static isValidVietnameseNameRelaxed(name: string): boolean {
    if (!name || name.length < 4 || name.length > 60) {
      return false;
    }

    const trimmed = name.trim();

    // CRITICAL: Reject names containing common non-name words
    const lowerName = trimmed.toLowerCase();
    const invalidWords = [
      // CV Header patterns (Vietnamese standard)
      "công hòa",
      "cong hoa",
      "xã hội",
      "xa hoi",
      "chủ nghĩa",
      "chu nghia",
      "việt nam",
      "viet nam",
      "độc lập",
      "doc lap",
      "tự do",
      "tu do",
      "hạnh phúc",
      "hanh phuc",
      "cộng hòa",
      "cong hoa",

      // Contact info
      "email",
      "phone",
      "tel",
      "mobile",
      "address",
      "street",
      "city",
      "province",
      "gmail",
      "yahoo",
      "hotmail",
      "outlook",
      "company",
      "ltd",
      "inc",
      "corp",
      "contact",
      "info",
      "website",
      "facebook",
      "linkedin",
      "skype",
      "zalo",

      // Location names
      "nha trang",
      "ho chi minh",
      "ha noi",
      "da nang",
      "can tho",
      "bien hoa",
      "vung tau",
      "nha be",
      "thu duc",
      "binh duong",
      "dong nai",
      "ba ria",
      "district",
      "ward",
      "commune",
      "quarter",
      "block",
      "building",
      "floor",

      // Job titles & positions - Vietnamese (common job titles in Vietnam recruitment)
      "ct.",
      "gđ.",
      "tgđ.",
      "tp.",
      "chủ tịch",
      "chu tich",
      "giám đốc",
      "giam doc",
      "trưởng phòng",
      "truong phong",
      "phó",
      "pho",
      "kế toán",
      "ke toan",
      "kiểm toán",
      "kiem toan",
      "kế toán kiểm toán",
      "ke toan kiem toan",
      "chuyên viên",
      "chuyen vien",
      "nhân viên",
      "nhan vien",
      "ứng tuyển",
      "ung tuyen",
      "chức danh",
      "chuc danh",
      "vị trí",
      "vi tri",
      "kế toán trưởng",
      "ke toan truong",
      "trợ lý",
      "tro ly",
      "thư ký",
      "thu ky",
      "quản lý",
      "quan ly",
      "giám sát",
      "giam sat",

      // Job titles & positions - English
      "ceo",
      "cfo",
      "cto",
      "coo",
      "director",
      "manager",
      "chairman",
      "vice president",
      "president",
      "accountant",
      "auditor",
      "staff",
      "employee",
      "officer",
      "specialist",
      "coordinator",
      "position",
      "applying for",
      "title",
      "role",
      "assistant",
      "secretary",
      "supervisor",
      "executive",
      "lead",
      "senior",
      "junior",

      // Educational terms
      "chuyên ngành",
      "chuyen nganh",
      "ngành",
      "nganh",
      "major",
      "degree",
      "cử nhân",
      "cu nhan",
      "thạc sĩ",
      "thac si",
      "bachelor",
      "master",
      "đại học",
      "dai hoc",
      "university",
      "college",
      "học viện",
      "hoc vien",
      "tiến sĩ",
      "tien si",
      "cao đẳng",
      "cao dang",
      "trung cấp",
      "trung cap",
    ];

    for (const invalidWord of invalidWords) {
      if (lowerName.includes(invalidWord)) {
        console.log(
          `❌ Rejected name "${trimmed}" - contains invalid word: "${invalidWord}"`,
        );
        return false;
      }
    }

    const words = trimmed.split(/\s+/);

    // Allow wider range of word count
    if (words.length < 2 || words.length > 8) {
      return false;
    }

    // Each word should be reasonable length (more relaxed)
    for (const word of words) {
      if (word.length < 1 || word.length > 20) {
        return false;
      }
    }

    // Should not contain excessive numbers or special characters (more relaxed)
    const specialCharCount = (
      trimmed.match(/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/g) || []
    ).length;
    if (specialCharCount > trimmed.length * 0.3) {
      return false;
    }

    // Must contain at least some Vietnamese or Latin characters
    const hasValidChars =
      /[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈỸÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮÝỲỶỸỴĐa-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
        trimmed,
      );

    return hasValidChars;
  }

  /**
   * Format Vietnamese name properly
   */
  private static formatVietnameseName(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  /**
   * Check if text is obviously not a name (too long, contains CV structure, etc.)
   */
  private static isObviouslyNotAName(text: string): boolean {
    if (!text || text.length < 2) return true;

    // Too long to be a name
    if (text.length > 100) return true;

    // Contains multiple sentences or CV-like structure
    const sentenceIndicators = [". ", "? ", "! ", ": ", "; "];
    let sentenceCount = 0;
    for (const indicator of sentenceIndicators) {
      sentenceCount += text.split(indicator).length - 1;
    }
    if (sentenceCount > 2) return true;

    // Contains obvious CV keywords
    const cvKeywords = [
      "CURRICULUM VITAE",
      "PERSONAL INFORMATION",
      "EDUCATION",
      "EXPERIENCE",
      "SKILLS",
      "OBJECTIVE",
      "SUMMARY",
      "EMPLOYMENT",
      "QUALIFICATION",
      "CERTIFICATE",
      "DEGREE",
      "UNIVERSITY",
      "COLLEGE",
      "COMPANY",
      "PROJECT",
      "RESPONSIBILITIES",
      "ACHIEVEMENTS",
      "LANGUAGES",
      "MỤC TIÊU",
      "KINH NGHIỆM",
      "HỌC VẤN",
      "KỸ NĂNG",
      "CHỨNG CHỈ",
      "TP. HCM",
      "HỒ CHÍ MINH",
      "HÀ NỘI",
      "ĐẠI HỌC",
      "CÔNG TY",
      "PERSONAL PROFILE",
      "CAREER OBJECTIVE",
      "WORKING EXPERIENCE",
      "Date of birth",
      "Place of birth",
      "Hand Phone",
      "Email",
      "Address",
      "Gender",
      "Marital status",
      "Nationality",
    ];

    const upperText = text.toUpperCase();
    for (const keyword of cvKeywords) {
      if (upperText.includes(keyword.toUpperCase())) {
        return true;
      }
    }

    // Contains too many non-name words
    const words = text.split(/\s+/);
    const nonNameWords = words.filter((word) => {
      const lowerWord = word.toLowerCase();
      return [
        "the",
        "and",
        "of",
        "in",
        "to",
        "for",
        "with",
        "on",
        "at",
        "by",
        "từ",
        "trong",
        "của",
        "và",
        "với",
        "tại",
        "theo",
        "về",
        "cho",
        "email",
        "phone",
        "address",
        "contact",
        "information",
        "profile",
      ].includes(lowerWord);
    });

    if (nonNameWords.length > words.length * 0.3) return true;

    return false;
  }

  /**
   * Validate email format and filter out PDF metadata
   */
  private static isValidEmail(email: string): boolean {
    if (!email || email.length < 5 || email.length > 50) {
      return false;
    }

    // Check for PDF metadata keywords that indicate this is not a real email
    const pdfMetadataKeywords = [
      "GoogleDocsRenderer",
      "PDFRenderer",
      "DocRenderer",
      "Microsoft",
      "Adobe",
      "Creator",
      "Producer",
      "Title",
      "Subject",
      "Keywords",
      "Author",
      "ModDate",
      "CreationDate",
      "PDF",
      "Generator",
    ];

    // Check if email contains any PDF metadata keywords
    const lowerEmail = email.toLowerCase();
    for (const keyword of pdfMetadataKeywords) {
      if (lowerEmail.includes(keyword.toLowerCase())) {
        console.log(
          `❌ Email rejected due to PDF metadata keyword: ${keyword}`,
        );
        return false;
      }
    }

    const emailRegex =
      /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone number (Vietnamese and international formats)
   */
  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      return false;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Vietnamese patterns
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/, // Vietnamese local: 0xxxxxxxxx
      /^\+84[1-9]\d{8,9}$/, // Vietnamese international: +84xxxxxxxxx
      /^84[1-9]\d{8,9}$/, // Vietnamese without +: 84xxxxxxxxx
    ];

    // International patterns
    const internationalPatterns = [
      /^\+1[0-9]{10}$/, // US/Canada: +1xxxxxxxxxx
      /^1[0-9]{10}$/, // US/Canada without +: 1xxxxxxxxxx
      /^\+[1-9]\d{7,14}$/, // General international: +countrycode + 7-14 digits
      /^[1-9]\d{7,12}$/, // General format: 8-13 digits
    ];

    // Test Vietnamese patterns first
    for (const pattern of vietnamesePatterns) {
      if (pattern.test(cleanPhone)) {
        return true;
      }
    }

    // Test international patterns
    for (const pattern of internationalPatterns) {
      if (pattern.test(cleanPhone)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Enhanced fallback extraction from filename when text extraction fails
   */
  static extractFromFilenameFallback(
    fileName: string,
  ): VietnameseCVData | null {
    console.log(`🆘 Using filename fallback extraction for: "${fileName}"`);

    if (!fileName) {
      return null;
    }

    // Try the enhanced filename extraction logic
    const extractedName = this.extractNameFromFilename(fileName);

    if (extractedName && extractedName.length >= 6) {
      console.log(`✅ Filename fallback successful: "${extractedName}"`);

      // 🎯 ENHANCED: Generate placeholder email from name instead of empty string
      const nameForEmail = extractedName
        .toLowerCase()
        .replace(/đ/g, "d")
        .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, "a")
        .replace(/[èéẹẻẽêềếệểễ]/g, "e")
        .replace(/[ìíịỉĩ]/g, "i")
        .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, "o")
        .replace(/[ùúụủũưừứựửữ]/g, "u")
        .replace(/[ỳýỵỷỹ]/g, "y")
        .replace(/\s+/g, "")
        .replace(/[^a-z0-9]/g, "");

      const placeholderEmail = `${nameForEmail}.${Date.now()}@noemail.local`;
      console.log(`📧 Generated placeholder email: ${placeholderEmail}`);

      return {
        full_name: extractedName,
        email: placeholderEmail, // Generated from filename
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

    // If standard extraction fails, try a more aggressive approach for underscore names
    if (fileName.match(/[A-Z_]+\.pdf$/i)) {
      const baseName = fileName.replace(/\.pdf$/i, "");
      const parts = baseName.split("_").filter((part) => part.length > 1);

      if (parts.length >= 2) {
        const aggressiveName = parts
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");

        console.log(`🔧 Aggressive filename extraction: "${aggressiveName}"`);

        if (aggressiveName.length >= 6) {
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

  /**
   * Generate fallback email if none found (Reserved for future use)
   */

  private static generateFallbackEmail(
    _name: string,
    _fileName?: string,
  ): string {
    const baseName =
      _name !== "Unknown Candidate"
        ? _name
            .toLowerCase()
            .replace(/\s+/g, ".")
            .replace(/[^\w.]/g, "")
        : _fileName
          ? _fileName
              .replace(/\.(pdf|doc|docx|txt)$/i, "")
              .toLowerCase()
              .replace(/[^\w]/g, "")
          : "candidate";

    return `${baseName}.${Date.now()}@candidate.local`;
  }
}
