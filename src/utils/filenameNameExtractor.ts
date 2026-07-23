/**
 * Enhanced filename cleaning for Vietnamese names
 * Handles various common patterns in CV filenames
 */
export class FilenameNameExtractor {
  /**
   * Extract and clean candidate name from filename
   */
  static extractNameFromFilename(filename: string): string | null {
    if (!filename) return null;

    let cleanName = filename;

    // Step 1: Remove file extension
    cleanName = cleanName.replace(/\.[^/.]+$/, "");

    // Step 2: Remove common prefixes (case insensitive)
    const prefixPatterns = [
      /^(CV|Resume|Ho\s*So|Hồ\s*Sơ|CURRICULUM|VITAE)\s*[-_\s]*/i,
      /^(Ung\s*Vien|Ứng\s*Viên|Candidate)\s*[-_\s]*/i,
      /^(PROFILE|BIO)\s*[-_\s]*/i,
    ];

    for (const pattern of prefixPatterns) {
      cleanName = cleanName.replace(pattern, "");
    }

    // Step 3: Remove common suffixes (case insensitive)
    const suffixPatterns = [
      /\s*[-_\s]*(CV|Resume|Ho\s*So|Hồ\s*Sơ|CURRICULUM|VITAE)\s*$/i,
      /\s*[-_\s]*(PROFILE|BIO)\s*$/i,
      /\s*[-_\s]*[A-Z]\d+[A-Z]*\s*$/i, // A24H, B15C, etc.
      /\s*[-_\s]*\d{4}\s*$/i, // Year suffixes like 2024
      /\s*[-_\s]*\d{1,3}\s*$/i, // Small numbers like 01, 123
      /\s*[-_\s]*(FINAL|LATEST|NEW|UPDATE|V\d+)\s*$/i,
      /\s*[-_\s]*(COPY|BACKUP)\s*$/i,
    ];

    for (const pattern of suffixPatterns) {
      cleanName = cleanName.replace(pattern, "");
    }

    // Step 4: Replace separators with spaces
    cleanName = cleanName
      .replace(/[-_]+/g, " ") // Replace dashes and underscores with spaces
      .replace(/\s+/g, " ") // Normalize multiple spaces
      .trim();

    // Step 5: Handle common Vietnamese name formats
    cleanName = this.normalizeVietnameseName(cleanName);

    // Step 6: Validate the extracted name
    if (this.isValidCandidateName(cleanName)) {
      return cleanName;
    }

    return null;
  }

  /**
   * Normalize Vietnamese name format
   */
  private static normalizeVietnameseName(name: string): string {
    if (!name) return "";

    // Convert to proper case (Title Case)
    return name
      .toLowerCase()
      .split(" ")
      .map((word) => {
        if (word.length === 0) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(" ");
  }

  /**
   * Validate if the extracted text looks like a real person name
   */
  private static isValidCandidateName(name: string): boolean {
    if (!name || name.trim().length < 3) return false;

    const trimmedName = name.trim();

    // Should have 2-5 words (typical Vietnamese names)
    const words = trimmedName.split(/\s+/);
    if (words.length < 2 || words.length > 5) return false;

    // Each word should be 2-20 characters
    for (const word of words) {
      if (word.length < 2 || word.length > 20) return false;
    }

    // Should not contain numbers (except roman numerals)
    if (/\d/.test(trimmedName)) return false;

    // Should not contain special characters (except Vietnamese)
    if (!/^[a-zA-ZÀ-ỹĐđ\s]+$/.test(trimmedName)) return false;

    // Should not be obvious non-names
    const nonNamePatterns = [
      /^(template|example|sample|test|demo)/i,
      /^(company|corporation|corp|ltd|inc)/i,
      /^(university|college|school|education)/i,
      /^(software|engineer|developer|manager|director)/i,
      /^(hanoi|ho chi minh|saigon|da nang)/i, // Cities
      /^(vietnam|vietnamese|english|french)/i, // Languages/Countries
    ];

    for (const pattern of nonNamePatterns) {
      if (pattern.test(trimmedName)) return false;
    }

    return true;
  }

  /**
   * Get all possible name variations from filename
   * Returns array sorted by confidence score
   */
  static extractAllNameVariations(
    filename: string,
  ): Array<{ name: string; confidence: number }> {
    const variations: Array<{ name: string; confidence: number }> = [];

    // Variation 1: Full clean (highest confidence)
    const fullClean = this.extractNameFromFilename(filename);
    if (fullClean) {
      variations.push({ name: fullClean, confidence: 0.9 });
    }

    // Variation 2: Minimal clean (medium confidence)
    const minimalClean = filename
      .replace(/\.[^/.]+$/, "") // Remove extension only
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (
      minimalClean &&
      this.isValidCandidateName(minimalClean) &&
      minimalClean !== fullClean
    ) {
      variations.push({
        name: this.normalizeVietnameseName(minimalClean),
        confidence: 0.6,
      });
    }

    // Variation 3: Extract only Vietnamese name patterns (lower confidence)
    const vietnameseNamePattern =
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,4})/;
    const vnMatch = filename.match(vietnameseNamePattern);
    if (vnMatch && vnMatch[1] && this.isValidCandidateName(vnMatch[1])) {
      const vnName = this.normalizeVietnameseName(vnMatch[1]);
      if (!variations.some((v) => v.name === vnName)) {
        variations.push({ name: vnName, confidence: 0.4 });
      }
    }

    // Sort by confidence (highest first)
    return variations.sort((a, b) => b.confidence - a.confidence);
  }
}
