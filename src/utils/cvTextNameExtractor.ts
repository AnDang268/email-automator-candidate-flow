/**
 * Advanced Vietnamese name extraction from CV text content
 * Handles various CV formats and layouts
 */
export class CVTextNameExtractor {
  /**
   * Extract candidate name from CV text using multiple strategies
   */
  static extractNameFromText(cvText: string): string | null {
    if (!cvText || cvText.trim().length < 10) return null;

    // Try different extraction strategies in order of confidence
    const strategies = [
      this.extractFromStructuredFields.bind(this),
      this.extractFromHeaderPosition.bind(this),
      this.extractFromContactSection.bind(this),
      this.extractFromFirstLines.bind(this),
      this.extractFromNamePatterns.bind(this),
    ];

    for (const strategy of strategies) {
      const name = strategy(cvText);
      if (name && this.isValidVietnameseName(name)) {
        console.log(`✅ Name extracted via ${strategy.name}: "${name}"`);
        return name;
      }
    }

    return null;
  }

  /**
   * Strategy 1: Extract from structured fields (highest confidence)
   */
  private static extractFromStructuredFields(text: string): string | null {
    const patterns = [
      // Vietnamese patterns
      /(?:Họ\s+(?:và\s+)?tên|Tên\s+đầy\s+đủ|Tên\s+ứng\s+viên):\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]{5,50})/i,

      // English patterns
      /(?:Full\s+Name|Name|Candidate\s+Name):\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]{5,50})/i,

      // Table format patterns
      /(?:Họ tên|Tên|Name)\s*\|\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]{5,50})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    return null;
  }

  /**
   * Strategy 2: Extract from header position (first few lines)
   */
  private static extractFromHeaderPosition(text: string): string | null {
    const lines = text.split(/\n/).slice(0, 10); // First 10 lines

    for (const line of lines) {
      const cleanLine = line.trim();
      if (cleanLine.length >= 5 && cleanLine.length <= 50) {
        // Check if line looks like a name (no numbers, no special chars except Vietnamese)
        if (
          /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+$/.test(
            cleanLine,
          )
        ) {
          const words = cleanLine.split(/\s+/);
          if (words.length >= 2 && words.length <= 5) {
            return cleanLine;
          }
        }
      }
    }

    return null;
  }

  /**
   * Strategy 3: Extract from contact section
   */
  private static extractFromContactSection(text: string): string | null {
    // Find contact section
    const contactSectionPattern =
      /(?:THÔNG\s+TIN\s+LIÊN\s+HỆ|CONTACT\s+INFORMATION|PERSONAL\s+INFORMATION|THÔNG\s+TIN\s+CÁ\s+NHÂN)([\s\S]{0,500})/i;
    const contactMatch = text.match(contactSectionPattern);

    if (contactMatch) {
      const contactText = contactMatch[1];

      // Look for name patterns in contact section
      const namePattern =
        /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)/g;

      const matches = [...contactText.matchAll(namePattern)];
      for (const match of matches) {
        const candidate = match[1].trim();
        if (this.isValidVietnameseName(candidate)) {
          return candidate;
        }
      }
    }

    return null;
  }

  /**
   * Strategy 4: Extract from first significant lines
   */
  private static extractFromFirstLines(text: string): string | null {
    const lines = text.split(/\n/).slice(0, 5);

    for (const line of lines) {
      const trimmed = line.trim();

      // Skip obviously non-name lines
      if (
        trimmed.includes("@") ||
        trimmed.includes("http") ||
        trimmed.includes("Phone") ||
        trimmed.includes("Email") ||
        /\d{3,}/.test(trimmed)
      ) {
        continue;
      }

      // Check if looks like name
      const namePattern =
        /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)$/;
      const match = trimmed.match(namePattern);

      if (match && this.isValidVietnameseName(match[1])) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * Strategy 5: Extract using general name patterns
   */
  private static extractFromNamePatterns(text: string): string | null {
    // Multiple Vietnamese name patterns
    const patterns = [
      // Standard Vietnamese name pattern (2-4 words, proper case)
      /\b([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)*)\b/g,

      // All caps Vietnamese name pattern
      /\b([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+)*)\b/g,
    ];

    for (const pattern of patterns) {
      const matches = [...text.matchAll(pattern)];

      // Score each match
      const candidates = matches
        .map((m) => ({
          name: m[1].trim(),
          score: this.scoreName(m[1].trim(), text),
        }))
        .filter((c) => this.isValidVietnameseName(c.name))
        .sort((a, b) => b.score - a.score);

      if (candidates.length > 0) {
        return candidates[0].name;
      }
    }

    return null;
  }

  /**
   * Score a potential name based on context and characteristics
   */
  private static scoreName(name: string, fullText: string): number {
    let score = 0;

    // Base score for valid Vietnamese name structure
    const words = name.split(/\s+/);
    if (words.length >= 2 && words.length <= 4) score += 10;

    // Bonus for common Vietnamese family names
    const commonFamilyNames = [
      "NGUYEN",
      "TRAN",
      "LE",
      "PHAM",
      "HOANG",
      "PHAN",
      "VU",
      "VO",
      "DANG",
      "BUI",
    ];
    if (commonFamilyNames.includes(words[0].toUpperCase())) score += 5;

    // Bonus for appearing in first 200 characters (likely header)
    if (fullText.indexOf(name) < 200) score += 3;

    // Penalty for containing common non-name words
    const nonNameWords = [
      "UNIVERSITY",
      "COLLEGE",
      "COMPANY",
      "CORPORATION",
      "SOFTWARE",
      "ENGINEER",
    ];
    if (nonNameWords.some((word) => name.toUpperCase().includes(word)))
      score -= 5;

    // Bonus for proper capitalization
    if (
      /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
        name,
      )
    ) {
      score += 2;
    }

    return score;
  }

  /**
   * Validate if a string looks like a valid Vietnamese name
   */
  private static isValidVietnameseName(name: string): boolean {
    if (!name || name.trim().length < 5 || name.trim().length > 50)
      return false;

    const words = name.trim().split(/\s+/);

    // Vietnamese names typically have 2-4 words
    if (words.length < 2 || words.length > 4) return false;

    // Each word should be reasonable length
    if (words.some((word) => word.length < 2 || word.length > 15)) return false;

    // Should only contain letters and Vietnamese characters
    if (!/^[a-zA-ZÀ-ỹĐđ\s]+$/.test(name)) return false;

    // Should not be obvious non-names
    const nonNamePattern =
      /(EMAIL|PHONE|ADDRESS|CV|RESUME|TEMPLATE|UNIVERSITY|COLLEGE|COMPANY|SOFTWARE|ENGINEER|MANAGER|DIRECTOR|HANOI|SAIGON|VIETNAM)/i;
    if (nonNamePattern.test(name)) return false;

    return true;
  }
}
