import { EnhancedPDFTextExtractor } from "./enhancedPDFTextExtractor";
import { VietnameseCVExtractor } from "./vietnameseCVExtractor";
import { OCRService } from "./ocrService";
import PDFProcessingConfig from "@/utils/pdfProcessingConfig";

export interface ExtractedCVData {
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

/**
 * Client-side PDF text extraction service
 * Used as fallback when Edge Function fails
 * Pure regex-based extraction (No AI) with OCR support for image-based PDFs
 */
export class ClientSidePDFParser {
  /**
   * Detect if extracted text contains garbled characters due to font encoding issues
   * Common with Vietnamese PDFs using custom/composite fonts
   */
  private static isTextGarbled(text: string): boolean {
    if (!text || text.length < 10) return false;

    // Check first 500 characters for garbled patterns (where names/contact info usually are)
    const sample = text.substring(0, 500);
    const words = sample.split(/\s+/);

    // Pattern 1: Mixed case gibberish (e.g., "Bii", "Lé", "Hoc", "Hqc")
    const mixedCaseGibberish = words.filter(
      (word) =>
        word.length >= 2 &&
        /[a-z]+[A-Z]+[a-z]*|[A-Z]+[a-z]+[A-Z]+/.test(word) && // Mixed case patterns
        !/^[A-Z][a-z]+$/.test(word) && // Exclude normal capitalized words
        !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/.test(
          word,
        ), // No Vietnamese chars
    ).length;

    // Pattern 2: Very short alphanumeric sequences (e.g., "2gX2", "TINj4", "xAqD")
    const shortAlphanumeric = words.filter(
      (word) =>
        /^[a-zA-Z]{1,2}[0-9]+$|^[0-9]+[a-zA-Z]{1,2}$/.test(word) ||
        (word.length <= 4 && /[A-Z]{2,}/.test(word) && /[a-z]/.test(word)),
    ).length;

    // Pattern 3: Excessive short random-looking words
    const shortWeirdWords = words.filter(
      (word) =>
        word.length === 2 &&
        /^[a-zA-Z]+$/.test(word) &&
        // Exclude common English/Vietnamese words
        ![
          "is",
          "to",
          "in",
          "on",
          "at",
          "by",
          "it",
          "or",
          "of",
          "an",
          "as",
          "be",
          "he",
          "we",
          "my",
          "so",
          "do",
          "if",
          "up",
          "us",
          "no",
          "go",
          "me",
          "cv",
          "id",
          "Cv",
          "CV",
          "Id",
          "ID",
        ].includes(word),
    ).length;

    const garbageRatio =
      (mixedCaseGibberish + shortAlphanumeric + shortWeirdWords) /
      Math.max(words.length, 1);

    // Check for valid Vietnamese name patterns
    const hasVietnameseName =
      /[ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{2,}/i.test(
        sample,
      );
    const hasValidEmail =
      /@(gmail|yahoo|outlook|hotmail|[\w-]+\.[\w-]+)\.com/i.test(sample);
    const hasValidPhone = /(0|\+84)[1-9][0-9]{8,9}/.test(sample);

    console.log("🔍 Garbled text detection:", {
      sampleLength: sample.length,
      totalWords: words.length,
      mixedCaseGibberish,
      shortAlphanumeric,
      shortWeirdWords,
      garbageRatio: garbageRatio.toFixed(2),
      hasVietnameseName,
      hasValidEmail,
      hasValidPhone,
      isGarbled: garbageRatio > 0.15 && !hasVietnameseName,
    });

    // Text is garbled if:
    // 1. High garbage ratio (> 15%)
    // 2. No valid Vietnamese characters in names
    // 3. OR high garbage ratio but has some valid info (phone/email) but no Vietnamese name
    return (garbageRatio > 0.15 && !hasVietnameseName) || garbageRatio > 0.25;
  }

  /**
   * Enhanced PDF processing with OCR support for image-based PDFs
   */
  static async processEnhancedPDFFile(file: File): Promise<ExtractedCVData> {
    try {
      console.log(`🔍 Enhanced PDF processing: ${file.name}`);

      // Step 1: Try new enhanced text extraction first
      let extractedText = "";
      let processingMethod = "enhanced-text-extraction";

      try {
        console.log("🚀 Using Enhanced PDF Text Extractor...");
        const extractionResult =
          await EnhancedPDFTextExtractor.extractCleanText(file);

        const threshold = PDFProcessingConfig.getThreshold("textExtraction");
        if (
          extractionResult &&
          extractionResult.text.length >= threshold.minCharacters
        ) {
          extractedText = extractionResult.text;
          processingMethod = `enhanced-${extractionResult.method}`;

          console.log(`✅ Enhanced extraction successful:`, {
            method: extractionResult.method,
            confidence: extractionResult.confidence,
            textLength: extractionResult.text.length,
            vietnameseChars: extractionResult.metadata.vietnameseCharacters,
          });

          console.log(
            `📝 Enhanced preview: "${extractionResult.text.substring(0, 200)}..."`,
          );
        } else {
          throw new Error(
            `Enhanced extraction did not produce sufficient text (${extractionResult?.text.length || 0} < ${threshold.minCharacters} chars)`,
          );
        }
      } catch (enhancedError) {
        console.warn(
          "⚠️ Enhanced extraction failed, falling back to legacy method:",
          String(enhancedError),
        );

        // Step 2: Fallback to legacy text extraction
        extractedText = await this.extractTextFromPDF(file);
        processingMethod = "legacy-text-extraction";
      }

      // Step 3: Check if extracted text is garbled due to font encoding issues
      const isGarbled = this.isTextGarbled(extractedText);

      if (isGarbled) {
        console.warn(
          "⚠️ GARBLED TEXT DETECTED! Text extraction produced garbled characters, likely due to PDF font encoding issues.",
        );
        console.log("🔄 Forcing OCR processing to extract correct text...");
      }

      // Step 4: Check if this is an image-based PDF (only if text extraction produced poor results)
      const isImageBased =
        OCRService.isImageBasedPDF(extractedText) ||
        file.name.toLowerCase().includes("scan") ||
        file.name.toLowerCase().includes("image") ||
        file.name.toLowerCase().includes("scanned");
      const ocrThreshold = PDFProcessingConfig.getThreshold("ocrProcessing");

      console.log(`🔍 OCR Decision Analysis:`, {
        fileName: file.name,
        extractedTextLength: extractedText.length,
        isGarbled,
        isImageBasedPDF: OCRService.isImageBasedPDF(extractedText),
        hasImageKeywords:
          file.name.toLowerCase().includes("scan") ||
          file.name.toLowerCase().includes("image") ||
          file.name.toLowerCase().includes("scanned"),
        ocrThreshold: ocrThreshold.minCharacters * 2,
        shouldTriggerOCR:
          isGarbled ||
          isImageBased ||
          extractedText.length < ocrThreshold.minCharacters * 2,
      });

      if (
        isGarbled ||
        isImageBased ||
        extractedText.length < ocrThreshold.minCharacters * 2
      ) {
        if (isGarbled) {
          console.log(
            "🔤 Garbled text detected - PDF uses custom font encoding, attempting OCR...",
          );
        } else {
          console.log(
            "🖼️ Image-based PDF detected or poor text extraction, attempting OCR...",
          );
        }
        processingMethod = "OCR";

        try {
          // Step 5: Process with OCR
          const ocrService = OCRService.getInstance();
          const ocrResult = await ocrService.processImageBasedPDF(file);

          // Validate OCR results - be more lenient for image-based PDFs
          const validation = OCRService.validateOCRResult(ocrResult);

          // ⭐ FIX: Use OCR result if it produces ANY meaningful text, even if validation fails
          const hasUsefulText =
            ocrResult.text && ocrResult.text.trim().length > 3;
          const isSignificantlyBetter =
            ocrResult.text.length > extractedText.length * 1.5;

          if (validation.isValid || hasUsefulText || isSignificantlyBetter) {
            extractedText = ocrResult.text;
            console.log(
              `✅ OCR successful: ${extractedText.length} characters extracted`,
            );

            if (validation.suggestions.length > 0) {
              console.log("💡 OCR suggestions:", validation.suggestions);
            }

            if (!validation.isValid && hasUsefulText) {
              console.log(
                "⚠️ OCR validation failed but extracted some text, using it anyway",
              );
            }
          } else {
            console.warn("⚠️ OCR quality concerns:", validation.issues);
            console.log("🔄 Using text extraction result (if any)");
          }
        } catch (ocrError) {
          console.error("❌ OCR processing failed:", String(ocrError));
          console.log("🔄 Providing fallback text for image-based PDF");

          // ⭐ FIX: Always provide meaningful fallback text for image-based PDFs
          if (extractedText.length < 20) {
            extractedText = `[IMAGE-BASED PDF DETECTED]

File: ${file.name}
Status: OCR processing attempted but encountered an error

Error Details: ${String(ocrError)}

This PDF appears to contain scanned images rather than extractable text.

Possible Solutions:
1. Convert the PDF to a text-based format
2. Try a different PDF processing tool
3. Manually enter the candidate information
4. Provide a higher-quality scan

Technical Info: The system detected this as an image-based PDF and attempted OCR (Optical Character Recognition) processing, but the OCR engine could not extract readable text from the images.`;
          }
        }
      }

      // Step 6: Extract candidate information from the final text
      if (!extractedText || extractedText.length < 10) {
        // ⭐ FIX: More specific error message for image-based PDFs
        if (processingMethod === "OCR") {
          throw new Error(
            "Could not extract readable text from PDF using any method. The PDF may be corrupted, encrypted, or contain only images. Please try converting to a text-based PDF or use OCR processing.",
          );
        } else {
          throw new Error(
            "Could not extract meaningful text from PDF - OCR processing was not attempted. This may be an image-based PDF.",
          );
        }
      }

      console.log(
        `📄 Final text extraction (${processingMethod}): ${extractedText.length} characters`,
      );

      // ⭐ STEP 6: Check if AI extraction should be used (Config-Driven Decision)
      console.log("🤖 Checking if AI extraction should be used...");

      let candidateInfo;

      try {
        const { AITriggerDecisionService } = await import(
          "./aiTriggerDecisionService"
        );

        const aiDecision = await AITriggerDecisionService.shouldUseAI({
          rawText: extractedText,
          userManualMode: false, // This is fallback/background processing
          fileName: file.name,
          fileSize: file.size,
        });

        console.log(
          `🎯 AI Decision: ${aiDecision.shouldUseAI ? "USE AI" : "USE REGEX"}`,
        );
        console.log(`📝 Reason: ${aiDecision.reason}`);

        if (aiDecision.shouldUseAI) {
          // Use AI Prompt-Based Extraction
          console.log("🤖 Using AI Prompt-Based Extraction...");
          try {
            const { getAIPromptExtractor } = await import(
              "./aiPromptBasedExtractor"
            );
            const extractor = getAIPromptExtractor();
            await extractor.initialize();

            const aiResult =
              await extractor.extractCandidateDataCompat(extractedText);

            // Convert AI result to VietnameseCVData format
            candidateInfo = {
              full_name: aiResult.fullName || "",
              email: aiResult.email || "",
              phone: aiResult.phone || "",
              linkedin_url: undefined,
              gender: undefined,
              skills: aiResult.skills?.join(", "),
              experience: aiResult.experience?.toString(),
              education: aiResult.education,
              extractedText: extractedText,
            };

            console.log("✅ AI extraction successful");
          } catch (aiError) {
            console.warn(
              "⚠️ AI extraction failed, falling back to regex:",
              aiError,
            );
            // Fallback to regex
            candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
              extractedText,
              file.name,
            );
          }
        } else {
          // Use Regex-Based Extraction (Fast & Free)
          console.log(
            "📝 Using Regex-Based Extraction (VietnameseCVExtractor)",
          );
          candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
            extractedText,
            file.name,
          );
        }
      } catch (decisionError) {
        console.error(
          "❌ AI decision service failed, defaulting to regex:",
          decisionError,
        );
        // Fallback to regex if decision service fails
        candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
          extractedText,
          file.name,
        );
      }

      // Check if extraction failed due to poor text quality
      if (!candidateInfo) {
        throw new Error(
          "PDF text extraction quality is too low for reliable candidate information extraction. The document may be image-based or have encoding issues.",
        );
      }

      // Add processing metadata
      candidateInfo.extractedText = `[Processing Method: ${processingMethod}]\n\n${candidateInfo.extractedText}`;

      console.log(`✅ Enhanced PDF processing completed:`, {
        name: candidateInfo.full_name,
        email: candidateInfo.email,
        phone: candidateInfo.phone,
        method: processingMethod,
        textLength: candidateInfo.extractedText.length,
      });

      return candidateInfo;
    } catch (error) {
      console.error("Enhanced PDF processing failed:", error);
      throw error;
    }
  }

  /**
   * Extract text from PDF with enhanced Vietnamese support and multiple encoding attempts
   */
  static async extractTextFromPDF(file: File): Promise<string> {
    try {
      console.log("🔍 Starting PDF text extraction for:", file.name);

      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      // Convert to string for parsing with multiple encoding attempts
      let pdfString = "";
      let extractedText = "";

      // Method 1: UTF-8 with TextDecoder
      try {
        const decoder = new TextDecoder("utf-8", { fatal: false });
        pdfString = decoder.decode(uint8Array);
        console.log("✅ UTF-8 decoding successful");
      } catch (utf8Error) {
        console.warn("⚠️ UTF-8 decoding failed, trying Latin-1");

        // Method 2: Latin-1 fallback
        try {
          const decoder = new TextDecoder("latin1", { fatal: false });
          pdfString = decoder.decode(uint8Array);
          console.log("✅ Latin-1 decoding successful");
        } catch (latinError) {
          console.warn("⚠️ Latin-1 decoding failed, using manual conversion");

          // Method 3: Manual byte-to-string conversion
          pdfString = Array.from(uint8Array)
            .map((byte) => String.fromCharCode(byte))
            .join("");
          console.log("✅ Manual conversion completed");
        }
      }

      console.log(`📄 PDF String length: ${pdfString.length} characters`);

      // Enhanced extraction methods - try multiple approaches
      const extractionMethods = [
        () => this.extractViaStringLiterals(pdfString),
        () => this.extractViaTjOperators(pdfString),
        () => this.extractViaBTOperators(pdfString),
        () => this.extractViaStreamContent(pdfString),
        () => this.extractViaFallbackPattern(pdfString),
      ];

      for (const [index, method] of extractionMethods.entries()) {
        try {
          console.log(`🚀 Trying extraction method ${index + 1}...`);
          const result = method();

          if (result && result.length > extractedText.length) {
            extractedText = result;
            console.log(
              `✅ Method ${index + 1} improved result: ${result.length} chars`,
            );
            console.log(`📝 Preview: "${result.substring(0, 150)}..."`);

            // Quick check if we found potentially good Vietnamese text
            const vietnameseIndicators =
              /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
            if (vietnameseIndicators.test(result)) {
              console.log(
                `🇻🇳 Method ${index + 1} found Vietnamese characters!`,
              );
            }
          }
        } catch (methodError) {
          console.warn(`⚠️ Method ${index + 1} failed:`, String(methodError));
        }
      }

      // Final cleanup and validation
      extractedText = this.cleanPDFArtifacts(extractedText)
        .replace(/\s+/g, " ")
        .trim();

      console.log(
        `🎯 Final extracted text: ${extractedText.length} characters`,
      );
      if (extractedText.length > 0) {
        console.log(
          `📝 Final preview: "${extractedText.substring(0, 200)}..."`,
        ); // Check for Vietnamese content
        const vietnameseContent =
          /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
            extractedText,
          );
        console.log(`🇻🇳 Contains Vietnamese characters: ${vietnameseContent}`);

        // Normalize Unicode for consistent processing
        try {
          extractedText = extractedText.normalize("NFC");
          console.log("✅ Unicode normalization applied");
        } catch (normError) {
          console.warn("⚠️ Unicode normalization failed:", normError);
        }

        // Check for potential names in first lines
        const firstLines = extractedText.split("\n").slice(0, 10);
        console.log(`👀 First 10 lines for name detection:`, firstLines);
      }

      if (extractedText.length < 10) {
        console.error(
          `❌ Extracted text too short: ${extractedText.length} characters`,
        );
        return extractedText || "";
      }

      return extractedText;
    } catch (error) {
      console.error("💥 PDF text extraction failed:", error);
      return "";
    }
  }

  /**
   * Decode Vietnamese PDF text with proper character handling
   */
  static decodeVietnamescPDFText(encodedText: string): string {
    try {
      // Handle common PDF text encoding issues for Vietnamese
      let decoded = encodedText
        .replace(/\\(\d{3})/g, (_, octal) => {
          // Convert octal codes to characters
          const charCode = parseInt(octal, 8);
          return String.fromCharCode(charCode);
        })
        .replace(/\\u([0-9A-Fa-f]{4})/g, (_, hex) => {
          // Convert Unicode escape sequences
          const charCode = parseInt(hex, 16);
          return String.fromCharCode(charCode);
        })
        .replace(/\\n/g, " ")
        .replace(/\\r/g, " ")
        .replace(/\\t/g, " ")
        .replace(/\\/g, "\\")
        .replace(/'/g, "'")
        .replace(/"/g, '"');

      // Clean up extra spaces and normalize Unicode
      decoded = decoded.replace(/\s+/g, " ").trim();

      // Normalize Unicode to prevent JSON serialization issues
      try {
        decoded = decoded.normalize("NFC");
      } catch (normError) {
        console.warn("Unicode normalization failed:", normError);
      }

      return decoded;
    } catch (error) {
      console.warn("Vietnamese text decode error:", error);
      return encodedText;
    }
  }

  /**
   * Enhanced contact extraction
   */
  static extractEnhancedContact(text: string): {
    email: string;
    phone: string;
    address: string;
    linkedin_url: string;
  } {
    // Enhanced email patterns - more conservative to avoid false matches
    const emailPatterns = [
      // Direct email pattern - strict validation
      /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g,
      // Labeled email pattern
      /(?:Email|E-mail|Gmail|Mail|email)[:\s]*([a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,}))/gi,
    ];

    let email = "";
    for (const pattern of emailPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanEmail = match
            .replace(/^(Email|E-mail|Gmail|Mail|email)[:\s]*/i, "")
            .trim();
          // Validate email format more strictly
          if (this.isValidEmail(cleanEmail)) {
            email = cleanEmail;
            break;
          }
        }
        if (email) break;
      }
    }

    // Enhanced phone patterns - more conservative
    const phonePatterns = [
      // Vietnamese phone patterns
      /(?:\+84|84)?[\s\-.?]?0[1-9]\d{8,9}\b/g,
      /0[1-9]\d{8,9}\b/g,
      // Labeled phone pattern
      /(?:Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*(\+?[0-9][\d\s\-()]{7,14})/gi,
    ];

    let phone = "";
    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match
            .replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*/i, "")
            .replace(/[^\d+]/g, ""); // Keep only digits and +
          // Validate phone number
          if (this.isValidVietnamesePhone(cleanPhone)) {
            phone = cleanPhone;
            break;
          }
        }
        if (phone) break;
      }
    }

    // Enhanced address extraction - more specific
    const addressPatterns = [
      /(?:Address|Địa chỉ|Nơi ở|Chỗ ở)[:\s]*([^,\n]{15,100})/gi,
      /(?:Tỉnh|Thành phố|TP|Quận|Huyện|Phường|Xã)\s+[A-Za-zÀ-ỹ\s,]+/gi,
    ];

    let address = "";
    for (const pattern of addressPatterns) {
      const match = text.match(pattern);
      if (match && match[0]) {
        address = match[0]
          .replace(/^(Address|Địa chỉ|Nơi ở|Chỗ ở)[:\s]*/i, "")
          .trim();
        if (address.length > 10) break; // Only accept meaningful addresses
      }
    }

    // LinkedIn extraction - more conservative
    const linkedinPatterns = [
      /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9-]+)/gi,
      /(?:LinkedIn|linkedin)[:\s]*([a-zA-Z0-9-]+)/gi,
    ];

    let linkedin_url = "";
    for (const pattern of linkedinPatterns) {
      const match = text.match(pattern);
      if (match && match[0]) {
        const linkedinMatch = match[0];
        if (linkedinMatch.includes("linkedin.com")) {
          linkedin_url = linkedinMatch;
        } else {
          const username = linkedinMatch
            .replace(/^(LinkedIn|linkedin)[:\s]*/i, "")
            .trim();
          if (username.length > 2 && username.length < 50) {
            linkedin_url = `https://linkedin.com/in/${username}`;
          }
        }
        break;
      }
    }

    return { email, phone, address, linkedin_url };
  }

  /**
   * Enhanced name extraction with multiple strategies for Vietnamese names
   */
  static extractEnhancedName(text: string, fileName: string): string {
    let full_name = "";

    // Strategy 1: Look for labeled names first (most reliable)
    const labeledNamePatterns = [
      /(?:Họ tên|Tên|Name|Full name|Candidate|CANDIDATE|Họ và tên)[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ\s]{3,40})/gi,
    ];

    for (const pattern of labeledNamePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanMatch = match
            .replace(
              /^(Họ tên|Tên|Name|Full name|Candidate|CANDIDATE|Họ và tên)[:\s]*/i,
              "",
            )
            .trim();
          // Validate Vietnamese name: should have at least 2 words, reasonable length, no numbers/special chars
          if (
            cleanMatch.length > 3 &&
            cleanMatch.length < 50 &&
            cleanMatch.split(" ").length >= 2 &&
            !/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(cleanMatch) &&
            cleanMatch.split(" ").every((word) => word.length > 0)
          ) {
            full_name = this.formatVietnameseName(cleanMatch);
            break;
          }
        }
        if (full_name) break;
      }
    }

    // Strategy 2: Look for Vietnamese name at beginning of document
    if (!full_name) {
      const lines = text.split("\n").slice(0, 5); // Check first 5 lines only
      for (const line of lines) {
        const cleanLine = line.trim();
        // Look for Vietnamese names - broader pattern
        const nameMatch = cleanLine.match(
          /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]+(?:\s[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]*){1,4})/,
        );
        if (nameMatch && nameMatch[1]) {
          const candidate = nameMatch[1];
          if (
            candidate.length > 3 &&
            candidate.length < 50 &&
            candidate.split(" ").length >= 2 &&
            !/[\d@#$%^&*()_+=[\]{};':"\\|,.<>?/]/.test(candidate)
          ) {
            full_name = this.formatVietnameseName(candidate);
            break;
          }
        }
      }
    }

    // Strategy 3: Extract from filename if no name found
    if (!full_name) {
      full_name = this.extractNameFromFilename(fileName);
    }

    return full_name || "Unknown Name";
  }

  /**
   * Format Vietnamese name properly
   */
  static formatVietnameseName(name: string): string {
    return name
      .split(" ")
      .map((word) => {
        if (word.length === 0) return "";
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .filter((word) => word.length > 0)
      .join(" ");
  }

  /**
   * Extract name from filename with Vietnamese support
   */
  static extractNameFromFilename(fileName: string): string {
    return (
      fileName
        .replace(/\.(pdf|PDF)$/, "")
        .replace(/[_-]/g, " ")
        .replace(/^[0-9]+\.?\s*/, "") // Remove leading numbers
        .replace(/\s+(AC|CV|Resume)$/i, "") // Remove suffixes
        .split(" ")
        .map((word) => {
          if (word.length === 0) return "";
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .filter((word) => word.length > 0)
        .join(" ")
        .trim() || "Unknown Name"
    );
  }

  /**
   * Extract candidate information from text using enhanced regex patterns with strict validation
   */
  static extractCandidateInfo(text: string, fileName: string): ExtractedCVData {
    console.log(
      `🔍 Extracting info from text (${text.length} chars):`,
      text.substring(0, 200),
    );

    // STEP 1: Clean text from PDF artifacts first
    const cleanedText = this.cleanPDFArtifacts(text);
    console.log(
      `🧹 After cleaning (${cleanedText.length} chars):`,
      cleanedText.substring(0, 200),
    );

    // STEP 2: Enhanced email extraction with strict validation
    const emailPatterns = [
      // Direct email pattern - strict validation
      /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g,
      // Labeled email pattern
      /(?:Email|E-mail|Gmail|Mail|email)[:\s]*([a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,}))/gi,
    ];

    let email = "";
    for (const pattern of emailPatterns) {
      const matches = cleanedText.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanEmail = match
            .replace(/^(Email|E-mail|Gmail|Mail|email)[:\s]*/i, "")
            .trim();
          // Strict email validation
          if (this.isValidEmail(cleanEmail)) {
            email = cleanEmail;
            console.log(`📧 Found valid email: ${email}`);
            break;
          }
        }
        if (email) break;
      }
    }

    // STEP 3: Enhanced phone extraction with strict Vietnamese validation
    const phonePatterns = [
      // Vietnamese phone patterns - strict
      /(?:\+84|84)?[\s\-.?]?0[1-9]\d{8,9}\b/g,
      /0[1-9]\d{8,9}\b/g,
      // Labeled phone pattern
      /(?:Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*(\+?[0-9][\d\s\-()]{7,14})/gi,
    ];

    let phone = "";
    for (const pattern of phonePatterns) {
      const matches = cleanedText.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match
            .replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*/i, "")
            .replace(/[^\d+]/g, ""); // Keep only digits and +
          // Strict phone validation
          if (this.isValidVietnamesePhone(cleanPhone)) {
            phone = cleanPhone;
            console.log(`📱 Found valid phone: ${phone}`);
            break;
          }
        }
        if (phone) break;
      }
    }

    // STEP 4: Enhanced name extraction with VERY strict Vietnamese validation
    let full_name = this.extractVietnameseNameStrict(cleanedText);

    // STEP 5: Fallback to filename extraction if no valid name found
    if (!full_name) {
      const filenameName = this.extractNameFromFilename(fileName);
      if (filenameName && this.isStrictVietnameseName(filenameName)) {
        full_name = this.formatVietnameseName(filenameName);
        console.log(`📂 Using filename for name: ${full_name}`);
      }
    }

    // STEP 6: Final validation - reject if we only have garbage
    if (!full_name || this.isGarbageName(full_name)) {
      full_name = "Unknown Name";
      console.warn("⚠️ Could not extract valid name, using fallback");
    }

    // Generate fallback email if none found
    if (!email) {
      const nameForEmail =
        full_name !== "Unknown Name"
          ? full_name
              .toLowerCase()
              .replace(/\s+/g, ".")
              .replace(/[^\w.]/g, "")
          : "candidate";
      email = `${nameForEmail}.${Date.now()}@candidate.local`;
      console.warn("⚠️ Generated fallback email:", email);
    }

    console.log("📋 Final extracted info:", {
      full_name,
      email,
      phone: phone || "Not found",
      hasValidData: full_name !== "Unknown Name" && email.includes("@"),
    });

    return {
      full_name,
      email,
      phone,
      address: "",
      linkedin_url: "",
      skills: "",
      experience: "",
      education: "",
      extractedText: cleanedText,
    };
  }

  /**
   * Clean PDF artifacts and garbage characters
   */
  private static cleanPDFArtifacts(text: string): string {
    try {
      // Remove common PDF artifacts and binary data
      const cleaned = text
        // Remove excessive Unicode symbols and decorative characters
        .replace(/[\u2190-\u21FF\u2600-\u26FF\u2700-\u27BF]/g, " ")
        // Remove font-related metadata patterns
        .replace(
          /\b(?:arial|times|calibri|courier|helvetica|verdana|tahoma)[\w\s]*(?:bold|italic|regular|normal|flags?)\b/gi,
          " ",
        )
        // Remove PDF technical strings
        .replace(
          /\b(?:PDF|%%EOF|stream|endstream|obj|endobj|xref|trailer|startxref)\b/gi,
          " ",
        )
        // Remove excessive symbols and repeated characters
        .replace(/[^\w\s\u00C0-\u017F\u1EA0-\u1EF9@._-]{3,}/g, " ")
        // Remove sequences of repeated characters (like )
        .replace(/(.)\1{3,}/g, " ")
        // Clean up multiple spaces
        .replace(/\s+/g, " ")
        .trim();

      console.log(`🧹 Cleaned text: ${text.length} → ${cleaned.length} chars`);
      return cleaned;
    } catch (error) {
      console.warn("Text cleaning failed:", error);
      return text;
    }
  }

  /**
   * Extract Vietnamese name with VERY strict validation
   */
  private static extractVietnameseNameStrict(text: string): string {
    // Strategy 1: Look for labeled names
    const labelPatterns = [
      /(?:Họ\s+tên|Tên|Full\s+name|Name)[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ\s]{4,40})/gi,
    ];

    for (const pattern of labelPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const name = match
            .replace(/^(?:Họ\s+tên|Tên|Full\s+name|Name)[:\s]*/i, "")
            .trim();
          if (this.isStrictVietnameseName(name)) {
            console.log(`✅ Found labeled name: ${name}`);
            return this.formatVietnameseName(name);
          }
        }
      }
    }

    // Strategy 2: Look at document start (first 5 lines only)
    const lines = text.split("\n").slice(0, 5);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length < 6 || trimmed.length > 50) continue;

      // Must be a clean Vietnamese name pattern
      const nameMatch = trimmed.match(
        /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]*){1,3})$/,
      );
      if (nameMatch && this.isStrictVietnameseName(nameMatch[1])) {
        console.log(`✅ Found name at line start: ${nameMatch[1]}`);
        return this.formatVietnameseName(nameMatch[1]);
      }
    }

    console.log("❌ No valid Vietnamese name found in text");
    return "";
  }

  /**
   * Very strict Vietnamese name validation
   */
  private static isStrictVietnameseName(name: string): boolean {
    if (!name || name.length < 4 || name.length > 50) {
      console.log(
        `❌ Name length invalid: "${name}" (${name?.length || 0} chars)`,
      );
      return false;
    }

    const trimmed = name.trim();
    const words = trimmed.split(/\s+/);

    if (words.length < 2 || words.length > 5) {
      console.log(`❌ Word count invalid: "${name}" (${words.length} words)`);
      return false;
    }

    // Must contain only Vietnamese/Latin characters and spaces
    if (!/^[A-Za-zÀ-ỹ\s]+$/.test(trimmed)) {
      console.log(`❌ Invalid characters in: "${name}"`);
      return false;
    }

    // CRITICAL: Reject technical terms first
    if (this.isGarbageName(trimmed)) {
      console.log(`❌ Contains garbage terms: "${name}"`);
      return false;
    }

    // Each word validation (more flexible)
    for (const word of words) {
      if (word.length < 2 || word.length > 20) {
        console.log(`❌ Invalid word length: "${word}" in "${name}"`);
        return false;
      }

      // Allow both uppercase and lowercase first letters (more flexible)
      if (!/^[A-Za-zÀ-ỹ]/.test(word)) {
        console.log(
          `❌ Word doesn't start with letter: "${word}" in "${name}"`,
        );
        return false;
      }
    }

    // Check if it looks like a real Vietnamese name pattern
    const vietnameseNamePattern =
      /^[A-Za-zÀ-ỹ][a-zA-ZÀ-ỹ]*(?:\s+[A-Za-zÀ-ỹ][a-zA-ZÀ-ỹ]*)+$/;
    if (!vietnameseNamePattern.test(trimmed)) {
      console.log(`❌ Doesn't match Vietnamese name pattern: "${name}"`);
      return false;
    }

    console.log(`✅ Strict name validation passed: "${name}"`);
    return true;
  }

  /**
   * Check if name is garbage/technical term - enhanced detection
   */
  private static isGarbageName(name: string): boolean {
    const lowerName = name.toLowerCase();

    // Enhanced garbage terms list
    const garbageTerms = [
      // Font terms
      "arial",
      "times",
      "calibri",
      "courier",
      "helvetica",
      "verdana",
      "tahoma",
      "georgia",
      "trebuchet",
      "impact",
      "comic",
      "sans",
      "serif",
      "mono",
      "opentype",
      "truetype",
      "postscript",
      "woff",
      "ttf",
      "otf",
      // PDF terms
      "font",
      "bold",
      "italic",
      "regular",
      "normal",
      "flags",
      "mt",
      "pdf",
      "document",
      "page",
      "header",
      "footer",
      "title",
      "content",
      "stream",
      "endstream",
      "obj",
      "endobj",
      "xref",
      "trailer",
      "startxref",
      "type",
      "catalog",
      "pages",
      // Generic terms
      "unknown",
      "test",
      "sample",
      "example",
      "null",
      "undefined",
      "name",
      "candidate",
      "resume",
      "curriculum",
      "vitae",
    ];

    // Check if name contains any garbage terms
    for (const term of garbageTerms) {
      if (lowerName.includes(term)) {
        console.log(`❌ Contains garbage term "${term}": "${name}"`);
        return true;
      }
    }

    // Check for repeated characters (likely garbage)
    if (/(.)\1{3,}/.test(name)) {
      console.log(`❌ Contains repeated characters: "${name}"`);
      return true;
    }

    // Check for mixed numbers and letters (likely garbage)
    if (/\d/.test(name) && /[a-zA-Z]/.test(name)) {
      console.log(`❌ Contains mixed numbers and letters: "${name}"`);
      return true;
    }

    return false;
  }

  /**
   * Validate extracted data quality (More lenient validation)
   */
  static validateExtractedData(data: ExtractedCVData): {
    isValid: boolean;
    issues: string[];
  } {
    const issues: string[] = [];
    const warnings: string[] = [];

    console.log(`🔍 Validating extracted data:`, {
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      textLength: data.extractedText?.length || 0,
    });

    // Check name (more lenient - accept any non-empty name that's not obviously garbage)
    const nameIsValid =
      data.full_name &&
      data.full_name !== "Unknown Name" &&
      data.full_name.length >= 2 &&
      data.full_name.length <= 100 &&
      !/^\s*$/.test(data.full_name) && // Not just spaces
      !/^[^\w\s]+$/.test(data.full_name); // Not just symbols

    if (!nameIsValid) {
      issues.push("Could not extract valid candidate name");
      console.warn(`❌ Name validation failed: "${data.full_name}"`);
    } else {
      console.log(`✅ Name validation passed: "${data.full_name}"`);
    }

    // Check contact info (more lenient - accept any reasonable email or phone)
    const emailIsValid =
      data.email &&
      data.email.includes("@") &&
      data.email.includes(".") &&
      data.email.length > 5 &&
      data.email.length < 100 &&
      !data.email.includes(" ");

    const phoneIsValid =
      data.phone &&
      data.phone.length >= 8 &&
      data.phone.length <= 20 &&
      /\d{8,}/.test(data.phone); // At least 8 digits somewhere

    console.log(`📧 Email check: valid=${emailIsValid}, email="${data.email}"`);
    console.log(`📱 Phone check: valid=${phoneIsValid}, phone="${data.phone}"`);

    if (!emailIsValid && !phoneIsValid) {
      // Instead of failing, generate fallback contact info
      warnings.push("No valid contact info found, generated fallback");
      console.warn(`⚠️ No contact info found, will generate fallback`);
    } else {
      if (!emailIsValid) warnings.push("No valid email found");
      if (!phoneIsValid) warnings.push("No valid phone found");
      console.log(
        `✅ Contact validation passed: email=${emailIsValid}, phone=${phoneIsValid}`,
      );
    }

    // Check extracted text (more lenient)
    if (!data.extractedText || data.extractedText.length < 10) {
      warnings.push("Extracted text is very short");
      console.warn(
        `⚠️ Short text warning: ${data.extractedText?.length || 0} chars`,
      );
    }

    // More lenient validation - accept if we have a reasonable name
    // Don't require contact info as we can generate fallbacks
    const isValid =
      nameIsValid && data.extractedText && data.extractedText.length > 5;

    console.log(`🔍 Final validation result:`, {
      isValid,
      nameIsValid,
      emailIsValid,
      phoneIsValid,
      textLength: data.extractedText?.length || 0,
      issues,
      warnings,
    });

    return {
      isValid: Boolean(isValid),
      issues: [...issues, ...warnings.map((w) => `Warning: ${w}`)],
    };
  }

  /**
   * Validate email format strictly
   */
  private static isValidEmail(email: string): boolean {
    if (!email || email.length < 5 || email.length > 50) {
      console.log(`❌ Email validation failed - length: "${email}"`);
      return false;
    }

    // Strict email regex
    const emailRegex =
      /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;

    if (!emailRegex.test(email)) {
      console.log(`❌ Email validation failed - regex: "${email}"`);
      return false;
    }

    // Additional checks
    if (email.includes("..")) {
      console.log(`❌ Email validation failed - consecutive dots: "${email}"`);
      return false;
    }
    if (email.includes(".-") || email.includes("-.")) {
      console.log(
        `❌ Email validation failed - dash after/before dot: "${email}"`,
      );
      return false;
    }
    if (email.split("@").length !== 2) {
      console.log(`❌ Email validation failed - multiple @: "${email}"`);
      return false;
    }

    const [localPart, domain] = email.split("@");
    if (localPart.length === 0 || domain.length === 0) {
      console.log(`❌ Email validation failed - empty parts: "${email}"`);
      return false;
    }
    if (localPart.startsWith(".") || localPart.endsWith(".")) {
      console.log(`❌ Email validation failed - local part dots: "${email}"`);
      return false;
    }
    if (domain.startsWith(".") || domain.endsWith(".")) {
      console.log(`❌ Email validation failed - domain dots: "${email}"`);
      return false;
    }

    console.log(`✅ Email validation passed: "${email}"`);
    return true;
  }

  /**
   * Validate Vietnamese phone number
   */
  private static isValidVietnamesePhone(phone: string): boolean {
    if (!phone || phone.length < 9 || phone.length > 15) {
      console.log(`❌ Phone validation failed - length: "${phone}"`);
      return false;
    }

    // Remove all non-digits except +
    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Vietnamese phone patterns
    const vietnamesePatterns = [
      /^0[1-9]\d{8,9}$/, // 0xxx xxx xxx or 0xxx xxxx xxx
      /^\+84[1-9]\d{8,9}$/, // +84xxx xxx xxx
      /^84[1-9]\d{8,9}$/, // 84xxx xxx xxx
    ];

    const isValid = vietnamesePatterns.some((pattern) =>
      pattern.test(cleanPhone),
    );
    console.log(
      `${isValid ? "✅" : "❌"} Phone validation: "${phone}" -> "${cleanPhone}" = ${isValid}`,
    );
    return isValid;
  }

  /**
   * Main method to process PDF file and extract candidate data
   * Used as fallback when Edge Function fails
   * Now includes automatic OCR for image-based PDFs
   */
  static async processPDFFile(file: File): Promise<ExtractedCVData> {
    try {
      console.log(`🔍 Client-side PDF processing: ${file.name}`);

      // Try enhanced processing first (includes new extraction methods + OCR for image-based PDFs)
      try {
        return await this.processEnhancedPDFFile(file);
      } catch (enhancedError) {
        console.warn(
          "⚠️ Enhanced processing failed, falling back to basic extraction:",
          enhancedError,
        );
      }

      // Fallback to legacy basic extraction
      console.log("🔄 Using legacy regex-based extraction");
      const extractedText = await this.extractTextFromPDF(file);

      if (!extractedText || extractedText.length < 30) {
        throw new Error(
          "Could not extract meaningful text from PDF using any method",
        );
      }

      console.log(
        `📄 Legacy text extracted: ${extractedText.length} characters`,
      );

      // ⭐ Check if AI extraction should be used (Config-Driven Decision)
      console.log(
        "🤖 Checking if AI extraction should be used (legacy fallback path)...",
      );

      let candidateInfo;

      try {
        const { AITriggerDecisionService } = await import(
          "./aiTriggerDecisionService"
        );

        const aiDecision = await AITriggerDecisionService.shouldUseAI({
          rawText: extractedText,
          userManualMode: false,
          fileName: file.name,
          fileSize: file.size,
        });

        console.log(
          `🎯 AI Decision: ${aiDecision.shouldUseAI ? "USE AI" : "USE REGEX"}`,
        );
        console.log(`📝 Reason: ${aiDecision.reason}`);

        if (aiDecision.shouldUseAI) {
          console.log("🤖 Using AI Prompt-Based Extraction...");
          try {
            const { getAIPromptExtractor } = await import(
              "./aiPromptBasedExtractor"
            );
            const extractor = getAIPromptExtractor();
            await extractor.initialize();

            const aiResult =
              await extractor.extractCandidateDataCompat(extractedText);

            candidateInfo = {
              full_name: aiResult.fullName || "",
              email: aiResult.email || "",
              phone: aiResult.phone || "",
              linkedin_url: undefined,
              gender: undefined,
              skills: aiResult.skills?.join(", "),
              experience: aiResult.experience?.toString(),
              education: aiResult.education,
              extractedText: extractedText,
            };

            console.log("✅ AI extraction successful (legacy path)");
          } catch (aiError) {
            console.warn(
              "⚠️ AI extraction failed, falling back to regex:",
              aiError,
            );
            candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
              extractedText,
              file.name,
            );
          }
        } else {
          console.log(
            "📝 Using Regex-Based Extraction (VietnameseCVExtractor - legacy path)",
          );
          candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
            extractedText,
            file.name,
          );
        }
      } catch (decisionError) {
        console.error(
          "❌ AI decision service failed, defaulting to regex:",
          decisionError,
        );
        candidateInfo = VietnameseCVExtractor.extractCandidateInfo(
          extractedText,
          file.name,
        );
      }

      // Check if extraction failed due to poor text quality
      if (!candidateInfo) {
        throw new Error(
          "PDF text extraction quality is too low for reliable candidate information extraction. The document may be image-based or have encoding issues.",
        );
      }

      console.log(`✅ Legacy extraction completed:`, {
        name: candidateInfo.full_name,
        email: candidateInfo.email,
        phone: candidateInfo.phone,
        textLength: candidateInfo.extractedText.length,
      });

      return candidateInfo;
    } catch (error) {
      console.error("Client-side PDF processing failed:", error);
      throw error;
    }
  }

  // Missing extraction methods
  static extractViaStringLiterals(pdfString: string): string {
    const stringMatches = pdfString.match(/\(([^)]+)\)/g) || [];
    return stringMatches.map((match) => match.slice(1, -1)).join(" ");
  }

  static extractViaTjOperators(pdfString: string): string {
    const tjMatches = pdfString.match(/\[\(([^)]+)\)\] TJ/g) || [];
    return tjMatches
      .map((match) => {
        const content = match.match(/\(([^)]+)\)/)?.[1] || "";
        return content;
      })
      .join(" ");
  }

  static extractViaBTOperators(pdfString: string): string {
    const btMatches = pdfString.match(/BT\s+(.*?)\s+ET/gs) || [];
    return btMatches
      .map((match) => {
        const strings = match.match(/\(([^)]+)\)/g) || [];
        return strings.map((s) => s.slice(1, -1)).join(" ");
      })
      .join(" ");
  }

  static extractViaStreamContent(pdfString: string): string {
    const streamMatches = pdfString.match(/stream\s+(.*?)\s+endstream/gs) || [];
    return streamMatches
      .map((match) => {
        const content = match
          .replace(/^stream\s+/, "")
          .replace(/\s+endstream$/, "");
        const strings = content.match(/\(([^)]+)\)/g) || [];
        return strings.map((s) => s.slice(1, -1)).join(" ");
      })
      .join(" ");
  }

  static extractViaFallbackPattern(pdfString: string): string {
    // Extract any readable text patterns
    const patterns = [
      /(?:\d+\.?\d*\s+){2,}(\w+(?:\s+\w+)*)/g,
      /([A-Za-z\u00C0-\u024F\u1E00-\u1EFF]{2,}(?:\s+[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]{2,})*)/g,
    ];

    let text = "";
    patterns.forEach((pattern) => {
      const matches = pdfString.match(pattern) || [];
      text += matches.join(" ") + " ";
    });

    return text.trim();
  }
}
