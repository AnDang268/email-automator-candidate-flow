/**
 * 🎯 Fuzzy Validation Service
 *
 * Post-AI validation layer to ensure extracted data matches original text
 * Uses fuzzy matching to verify AI extraction accuracy
 */

interface FuzzyMatchResult {
  matched: boolean;
  confidence: number; // 0-100
  originalMatch?: string; // The actual text that was matched
  correctedValue?: string; // Suggested correction if AI extraction was wrong
  reason?: string;
}

export class FuzzyValidator {
  /**
   * Validate full_name extraction by fuzzy matching against original CV text
   */
  static validateFullName(
    aiExtracted: string,
    originalText: string,
  ): FuzzyMatchResult {
    if (!aiExtracted || !originalText) {
      return { matched: false, confidence: 0, reason: "Missing input" };
    }

    // Normalize both texts for comparison
    const normalizedAI = this.normalizeVietnameseName(aiExtracted);
    const normalizedText = this.normalizeText(originalText);

    // Strategy 1: Direct exact match (case-insensitive)
    const exactMatch = new RegExp(
      `\\b${this.escapeRegex(normalizedAI)}\\b`,
      "i",
    );
    if (exactMatch.test(normalizedText)) {
      // Find the ORIGINAL case version in text
      const originalCase = this.extractOriginalCase(aiExtracted, originalText);
      return {
        matched: true,
        confidence: 100,
        originalMatch: originalCase,
        correctedValue: originalCase,
      };
    }

    // Strategy 2: Check if name appears in HEADER (first 500 chars)
    const header = originalText.substring(0, 500);
    const headerLines = header.split("\n").slice(0, 10);

    for (const line of headerLines) {
      if (this.normalizeText(line).includes(normalizedAI)) {
        const originalCase = this.extractOriginalCase(aiExtracted, line);
        return {
          matched: true,
          confidence: 95,
          originalMatch: originalCase,
          correctedValue: originalCase,
          reason: "Found in CV header",
        };
      }
    }

    // Strategy 3: Fuzzy match with Levenshtein distance
    const fuzzyMatch = this.findBestFuzzyMatch(normalizedAI, originalText);
    if (fuzzyMatch.similarity > 0.85) {
      // 85% similarity threshold
      return {
        matched: true,
        confidence: Math.round(fuzzyMatch.similarity * 100),
        originalMatch: fuzzyMatch.match,
        correctedValue: fuzzyMatch.match,
        reason: `Fuzzy match (${Math.round(fuzzyMatch.similarity * 100)}% similar)`,
      };
    }

    // Strategy 4: Check for common AI errors (missing diacritics)
    const withoutDiacritics = this.removeDiacritics(aiExtracted);
    const textWithoutDiacritics = this.removeDiacritics(originalText);

    if (
      textWithoutDiacritics
        .toLowerCase()
        .includes(withoutDiacritics.toLowerCase())
    ) {
      // AI might have extracted name but lost diacritics
      const originalWithDiacritics = this.extractOriginalCase(
        aiExtracted,
        originalText,
      );
      return {
        matched: true,
        confidence: 80,
        originalMatch: originalWithDiacritics,
        correctedValue: originalWithDiacritics,
        reason: "AI lost diacritics - corrected",
      };
    }

    // If no exact match, but AI extracted a reasonable name, accept it with lower confidence
    if (this.isReasonableName(aiExtracted)) {
      return {
        matched: true,
        confidence: 60, // Lower confidence but still accept
        originalMatch: aiExtracted,
        correctedValue: aiExtracted,
        reason: "AI extracted name accepted (fuzzy validation relaxed)",
      };
    }

    return {
      matched: false,
      confidence: 0,
      reason: "Name not found in CV text",
    };
  }

  /**
   * Validate email extraction
   */
  static validateEmail(
    aiExtracted: string,
    originalText: string,
  ): FuzzyMatchResult {
    if (!aiExtracted || !originalText) {
      return { matched: false, confidence: 0, reason: "Missing input" };
    }

    // Email regex (comprehensive)
    const emailRegex = /[\p{L}0-9._%+-]+@[\p{L}0-9.-]+\.[\p{L}]{2,}/gu;
    const foundEmails = originalText.match(emailRegex) || [];

    // Direct match
    if (foundEmails.includes(aiExtracted)) {
      return { matched: true, confidence: 100, originalMatch: aiExtracted };
    }

    // Check if AI extracted email is substring of actual email
    for (const email of foundEmails) {
      if (email.toLowerCase().includes(aiExtracted.toLowerCase())) {
        return {
          matched: true,
          confidence: 90,
          originalMatch: email,
          correctedValue: email,
          reason: "AI truncated email - corrected",
        };
      }

      // Check reverse: AI extracted longer email than actual
      if (aiExtracted.toLowerCase().includes(email.toLowerCase())) {
        return {
          matched: true,
          confidence: 85,
          originalMatch: email,
          correctedValue: email,
          reason: "AI added extra characters - corrected",
        };
      }
    }

    // Check if any email in CV matches pattern
    if (foundEmails.length > 0) {
      return {
        matched: false,
        confidence: 0,
        reason: `Found ${foundEmails.length} email(s) in CV but none match: ${foundEmails.join(", ")}`,
        correctedValue: foundEmails[0], // Suggest first email found
      };
    }

    return {
      matched: false,
      confidence: 0,
      reason: "No email found in CV text",
    };
  }

  /**
   * Validate phone extraction
   */
  static validatePhone(
    aiExtracted: string,
    originalText: string,
  ): FuzzyMatchResult {
    if (!aiExtracted || !originalText) {
      return { matched: false, confidence: 0, reason: "Missing input" };
    }

    // Normalize phone (remove spaces, dots, dashes)
    const normalizedAI = aiExtracted.replace(/[\s\-\.()]/g, "");

    // Phone regex (Vietnamese format)
    const phoneRegex =
      /(?:\+84|0)[\s\-\.]?[0-9]{1,3}[\s\-\.]?[0-9]{3}[\s\-\.]?[0-9]{3,4}/g;
    const foundPhones = originalText.match(phoneRegex) || [];

    for (const phone of foundPhones) {
      const normalizedPhone = phone.replace(/[\s\-\.()]/g, "");

      if (normalizedPhone === normalizedAI) {
        return { matched: true, confidence: 100, originalMatch: phone };
      }

      // Partial match
      if (
        normalizedPhone.includes(normalizedAI) ||
        normalizedAI.includes(normalizedPhone)
      ) {
        return {
          matched: true,
          confidence: 90,
          originalMatch: phone,
          correctedValue: phone,
          reason: "Phone number format corrected",
        };
      }
    }

    if (foundPhones.length > 0) {
      return {
        matched: false,
        confidence: 0,
        reason: `Found ${foundPhones.length} phone(s) but none match: ${foundPhones.join(", ")}`,
        correctedValue: foundPhones[0],
      };
    }

    return {
      matched: false,
      confidence: 0,
      reason: "No phone number found in CV text",
    };
  }

  /**
   * Normalize Vietnamese name for comparison
   */
  private static normalizeVietnameseName(name: string): string {
    return name
      .trim()
      .replace(/\s+/g, " ") // Normalize spaces
      .toLowerCase();
  }

  /**
   * Normalize text for comparison
   */
  private static normalizeText(text: string): string {
    return text
      .replace(/\s+/g, " ") // Normalize spaces
      .trim();
  }

  /**
   * Remove diacritics for fuzzy matching
   */
  private static removeDiacritics(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /**
   * Escape regex special characters
   */
  private static escapeRegex(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /**
   * Extract original case version from text
   */
  private static extractOriginalCase(searchTerm: string, text: string): string {
    const normalized = this.normalizeVietnameseName(searchTerm);
    const words = normalized.split(" ");

    // Build regex pattern to find the name with original case
    const pattern = words.map((w) => this.escapeRegex(w)).join("\\s+");
    const regex = new RegExp(`\\b(${pattern})\\b`, "i");

    const match = text.match(regex);
    if (match) {
      return match[1].trim();
    }

    // Fallback: Return as Title Case
    return searchTerm
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  /**
   * Find best fuzzy match using Levenshtein distance
   */
  private static findBestFuzzyMatch(
    searchTerm: string,
    text: string,
  ): {
    match: string;
    similarity: number;
  } {
    const words = text.split(/\s+/);
    let bestMatch = "";
    let bestSimilarity = 0;

    // Generate n-grams (2-5 words)
    for (let n = 2; n <= 5; n++) {
      for (let i = 0; i <= words.length - n; i++) {
        const candidate = words.slice(i, i + n).join(" ");
        const similarity = this.calculateSimilarity(searchTerm, candidate);

        if (similarity > bestSimilarity) {
          bestSimilarity = similarity;
          bestMatch = candidate;
        }
      }
    }

    return { match: bestMatch, similarity: bestSimilarity };
  }

  /**
   * Calculate similarity using Levenshtein distance (0-1 scale)
   */
  private static calculateSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();

    const distance = this.levenshteinDistance(s1, s2);
    const maxLength = Math.max(s1.length, s2.length);

    return 1 - distance / maxLength;
  }

  /**
   * Levenshtein distance algorithm
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const m = str1.length;
    const n = str2.length;
    const dp: number[][] = [];

    for (let i = 0; i <= m; i++) {
      dp[i] = [i];
    }

    for (let j = 0; j <= n; j++) {
      dp[0][j] = j;
    }

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j] + 1, // deletion
            dp[i][j - 1] + 1, // insertion
            dp[i - 1][j - 1] + 1, // substitution
          );
        }
      }
    }

    return dp[m][n];
  }

  /**
   * Check if extracted name is reasonable (basic validation)
   */
  private static isReasonableName(name: string): boolean {
    if (!name || typeof name !== "string") return false;

    const trimmed = name.trim();

    // Basic checks
    if (trimmed.length < 2 || trimmed.length > 50) return false;

    // Should contain at least one letter
    if (!/[a-zA-ZÀ-ÿ\u00C0-\u017F\u1EA0-\u1EF9]/.test(trimmed)) return false;

    // Should not be all numbers
    if (/^\d+$/.test(trimmed)) return false;

    // Should not contain too many special characters
    const specialCharCount = (
      trimmed.match(/[^a-zA-ZÀ-ÿ\u00C0-\u017F\u1EA0-\u1EF9\s]/g) || []
    ).length;
    if (specialCharCount > 2) return false;

    // Should not be common non-name words
    const commonNonNames = [
      "email",
      "phone",
      "address",
      "cv",
      "resume",
      "curriculum",
      "vitae",
      "document",
    ];
    if (commonNonNames.some((word) => trimmed.toLowerCase().includes(word)))
      return false;

    return true;
  }
}
