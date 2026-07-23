/**
 * Unicode Text Sanitization Utility
 * Fixes Unicode escape sequence errors in AI import and N8N webhook flows
 */

export class UnicodeSanitizer {
  /**
   * Sanitize Vietnamese text for safe processing
   */
  static sanitizeVietnameseText(text: string): string {
    return this.sanitizeForJSON(text);
  }
  /**
   * Sanitize text for safe JSON serialization
   * Handles Vietnamese characters and prevents Unicode escape sequence errors
   * ENHANCED for PDF import issues
   */
  static sanitizeForJSON(text: string): string {
    if (!text || typeof text !== "string") {
      return "";
    }

    try {
      // First, normalize Unicode characters to prevent encoding issues
      let sanitized = text.normalize("NFC");

      // ENHANCED: Remove PDF-specific garbage patterns before Unicode processing
      sanitized = this.removePDFGarbage(sanitized);

      // Remove or fix problematic Unicode escape sequences
      sanitized = sanitized
        // Fix malformed Unicode escape sequences
        .replace(/\\u([0-9a-fA-F]{1,3})(?![0-9a-fA-F])/g, (match, hex) => {
          // Pad incomplete Unicode sequences
          const paddedHex = hex.padStart(4, "0");
          try {
            return String.fromCharCode(parseInt(paddedHex, 16));
          } catch {
            return ""; // Remove malformed sequences
          }
        })
        // Remove invalid Unicode escape sequences
        .replace(/\\u[^0-9a-fA-F]/g, "")
        // Handle octal escape sequences
        .replace(/\\([0-7]{1,3})/g, (match, octal) => {
          try {
            const charCode = parseInt(octal, 8);
            if (charCode <= 127) {
              return String.fromCharCode(charCode);
            }
            return match; // Keep as-is if outside ASCII range
          } catch {
            return "";
          }
        })
        // Remove other problematic escape sequences
        .replace(/\\x[0-9a-fA-F]{0,2}/g, "")
        .replace(/\\[^nrtbfav"'\\]/g, "")
        // Normalize whitespace
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\t/g, " ")
        .replace(/\f/g, " ")
        .replace(/\v/g, " ") // Remove control characters using character code filtering
        .replace(/./g, (char) => {
          const code = char.charCodeAt(0);
          // Keep printable ASCII, newlines, and Unicode above 127
          if (
            code === 10 ||
            code === 32 ||
            (code >= 33 && code <= 126) ||
            code >= 127
          ) {
            return char;
          }
          return "";
        })
        // Clean up excessive whitespace
        .replace(/\n{3,}/g, "\n\n")
        .replace(/[ ]{2,}/g, " ")
        .trim();

      // Ensure the result is valid for JSON
      try {
        JSON.stringify({ test: sanitized });
        return sanitized;
      } catch (jsonError) {
        console.warn(
          "JSON serialization failed after sanitization, using fallback:",
          jsonError,
        );
        // Fallback: remove all non-printable characters except Vietnamese
        return sanitized.replace(
          /[^\u0020-\u007E\u00C0-\u1EF9\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01A0\u01A1\u01AF\u01B0]/g,
          "",
        );
      }
    } catch (error) {
      console.error("Unicode sanitization error:", error);
      // Emergency fallback: return ASCII-safe version
      return text.replace(/[^\u0020-\u007E]/g, "").trim();
    }
  }

  /**
   * Remove PDF garbage patterns that cause extraction issues
   */
  private static removePDFGarbage(text: string): string {
    if (!text) return "";

    return (
      text
        // Remove PDF object references
        .replace(/\d+\s+0\s+R\b/g, " ")
        .replace(/\d+\s+0\s+obj\b/g, " ")
        .replace(/endobj\b/g, " ")

        // Remove PDF commands and operators
        .replace(/\/Type\s*\/\w+/g, " ")
        .replace(/\/Filter\s*\/\w+/g, " ")
        .replace(/\/Length\s*\d+/g, " ")
        .replace(/\/ProcSet\s*\[[^\]]+\]/g, " ")
        .replace(/\/Font\s*\{[^}]+\}/g, " ")
        .replace(/\/MediaBox\s*\[[^\]]+\]/g, " ")
        .replace(/\/Contents\s*\d+/g, " ")
        .replace(/\/StructParents\s*\d+/g, " ")

        // Remove font information
        .replace(/\/F\d+\s+\d+\s+Tf/g, " ")
        .replace(/\/FontDescriptor\s*\d+/g, " ")
        .replace(/\/FontName\s*\/\w+/g, " ")
        .replace(/\/Ascent\s*\d+/g, " ")
        .replace(/\/Descent\s*-?\d+/g, " ")
        .replace(/\/CapHeight\s*\d+/g, " ")
        .replace(/\/Flags\s*\d+/g, " ")
        .replace(/\/FontBBox\s*\[[^\]]+\]/g, " ")
        .replace(/\/ItalicAngle\s*-?\d+/g, " ")
        .replace(/\/StemV\s*\d+/g, " ")

        // Remove positioning commands
        .replace(/BT\b/g, " ")
        .replace(/ET\b/g, " ")
        .replace(/Tj\b/g, " ")
        .replace(/TJ\b/g, " ")
        .replace(/Td\b/g, " ")
        .replace(/TD\b/g, " ")

        // ENHANCED: Remove garbled character sequences like "miMGy xAqD Ub KS b2gX2"
        .replace(/\b[a-z]+[A-Z]+[a-z]*\b/g, " ") // Mixed case patterns
        .replace(/\b[A-Z]+[a-z]*[0-9]+\b/g, " ") // Alphanumeric patterns
        .replace(/\b[a-zA-Z]{1,2}\b/g, " ") // Very short letter sequences

        // Remove excessive numbers and special sequences
        .replace(/\b\d+\s+\d+\s+\d+\b/g, " ")
        .replace(/\b[0-9a-fA-F]{8,}\b/g, " ")

        // Clean up spaces
        .replace(/\s+/g, " ")
        .trim()
    );
  }
  /**
   * Sanitize candidate data for AI import workflow
   */
  static sanitizeCandidateData(
    data: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!data || typeof data !== "object") {
      return data;
    }

    const sanitized = { ...data };

    // Sanitize string fields that commonly contain Vietnamese text
    const stringFields = [
      "full_name",
      "email",
      "phone",
      "address",
      "linkedin_url",
      "marital_status",
      "nationality",
      "preferred_location",
      "preferred_industries",
      "career_objectives",
    ];

    stringFields.forEach((field) => {
      if (typeof sanitized[field] === "string") {
        sanitized[field] = this.sanitizeForJSON(sanitized[field]);
      }
    }); // Handle nested objects
    if (
      sanitized.candidate_profiles &&
      typeof sanitized.candidate_profiles === "object"
    ) {
      sanitized.candidate_profiles = this.sanitizeCandidateData(
        sanitized.candidate_profiles as Record<string, unknown>,
      );
    }

    return sanitized;
  }

  /**
   * Sanitize extracted text content for document storage
   */
  static sanitizeExtractedText(text: string): string {
    if (!text || typeof text !== "string") {
      return "";
    }

    return (
      this.sanitizeForJSON(text)
        // Additional cleaning for extracted text
        .replace(/\n{4,}/g, "\n\n\n") // Limit consecutive newlines
        .replace(/[ \t]{4,}/g, "   ") // Limit consecutive spaces
        .substring(0, 50000)
    ); // Limit size for database storage
  }
  /**
   * Sanitize N8N webhook payload
   */
  static sanitizeWebhookPayload(
    payload: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!payload || typeof payload !== "object") {
      return payload;
    }

    try {
      // Deep clone and sanitize
      const sanitized = JSON.parse(
        JSON.stringify(payload, (key, value) => {
          if (typeof value === "string") {
            return this.sanitizeForJSON(value);
          }
          return value;
        }),
      );

      // Verify the result is JSON-serializable
      JSON.stringify(sanitized);
      return sanitized;
    } catch (error) {
      console.error("Webhook payload sanitization failed:", error);
      return this.sanitizeCandidateData(payload);
    }
  }

  /**
   * Validate if text is safe for JSON serialization
   */
  static isJSONSafe(text: string): boolean {
    if (!text || typeof text !== "string") {
      return true;
    }

    try {
      JSON.stringify({ test: text });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get safe preview of text for logging
   */
  static getSafePreview(text: string, maxLength: number = 100): string {
    if (!text) return "";

    const sanitized = this.sanitizeForJSON(text);
    const preview = sanitized.substring(0, maxLength);
    return preview + (sanitized.length > maxLength ? "..." : "");
  }
}
