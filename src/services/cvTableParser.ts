/**
 * 📊 CV Table Parser
 *
 * Parses table-based CVs and converts them to structured key-value format
 * Handles:
 * - Label│Value patterns
 * - Label: Value patterns
 * - Nested tables (experience, education)
 */

export interface TableEntry {
  label: string;
  value: string;
  confidence: number;
}

export interface ParsedTableCV {
  entries: TableEntry[];
  rawText: string;
  structuredText: string; // Reformatted for AI
}

export class CVTableParser {
  /**
   * Parse table-based CV and extract structured data
   */
  static parse(text: string): ParsedTableCV {
    console.log("📊 Parsing table-based CV...");

    const entries: TableEntry[] = [];

    // Pattern 1: Label│Value or Label|Value
    const tableBorderPattern = /^(.+?)\s*[│|]\s*(.+)$/gm;
    let match;

    while ((match = tableBorderPattern.exec(text)) !== null) {
      const label = match[1].trim();
      const value = match[2].trim();

      // Skip if label or value is empty or too long (likely not a label)
      if (!label || !value || label.length > 50) continue;

      // Skip table headers and decorative lines
      if (this.isTableHeader(label) || this.isDecorative(label)) continue;

      entries.push({
        label: this.normalizeLabel(label),
        value: this.normalizeValue(value),
        confidence: 0.9, // High confidence for table border patterns
      });
    }

    // Pattern 2: Label: Value (without borders)
    const colonPattern =
      /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+)\s*:\s*(.+)$/gm;

    while ((match = colonPattern.exec(text)) !== null) {
      const label = match[1].trim();
      const value = match[2].trim();

      // Skip if already captured by table border pattern
      if (entries.some((e) => e.label === this.normalizeLabel(label))) continue;

      // Skip if not a valid label
      if (!this.isValidLabel(label) || !value) continue;

      entries.push({
        label: this.normalizeLabel(label),
        value: this.normalizeValue(value),
        confidence: 0.7, // Medium confidence for colon patterns
      });
    }

    // Pattern 3: Structured sections (e.g., KINH NGHIỆM followed by table)
    const sectionEntries = this.parseStructuredSections(text);
    entries.push(...sectionEntries);

    console.log(`✅ Parsed ${entries.length} table entries`);

    // Generate structured text for AI
    const structuredText = this.generateStructuredText(entries, text);

    return {
      entries,
      rawText: text,
      structuredText,
    };
  }

  /**
   * Check if this is a table header (skip it)
   */
  private static isTableHeader(text: string): boolean {
    const headers = [
      "THÔNG TIN",
      "INFORMATION",
      "LABEL",
      "VALUE",
      "NỘI DUNG",
      "CHI TIẾT",
    ];

    return headers.some((h) => text.toUpperCase().includes(h));
  }

  /**
   * Check if this is decorative line (e.g., ───, ═══)
   */
  private static isDecorative(text: string): boolean {
    return /^[─═-]{3,}$/.test(text.trim());
  }

  /**
   * Check if this is a valid label
   */
  private static isValidLabel(label: string): boolean {
    // Label should be:
    // - All caps or title case
    // - 2-50 characters
    // - Contains at least 50% Vietnamese or English letters

    if (label.length < 2 || label.length > 50) return false;

    const letterCount = (label.match(/[A-ZÀ-Ỹa-zà-ỹ]/g) || []).length;
    const letterRatio = letterCount / label.length;

    return letterRatio >= 0.5;
  }

  /**
   * Normalize label (uppercase, trim, standardize)
   */
  private static normalizeLabel(label: string): string {
    return (
      label
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ")
        // Standardize common labels
        .replace(/^HỌ VÀ TÊN$/, "HỌ TÊN")
        .replace(/^FULL NAME$/, "HỌ TÊN")
        .replace(/^EMAIL ADDRESS$/, "EMAIL")
        .replace(/^SỐ ĐIỆN THOẠI$/, "ĐIỆN THOẠI")
        .replace(/^PHONE NUMBER$/, "ĐIỆN THOẠI")
        .replace(/^ĐỊA CHỈ LIÊN HỆ$/, "ĐỊA CHỈ")
        .replace(/^ADDRESS$/, "ĐỊA CHỈ")
        .replace(/^NGÀY THÁNG NĂM SINH$/, "NGÀY SINH")
        .replace(/^DATE OF BIRTH$/, "NGÀY SINH")
    );
  }

  /**
   * Normalize value (trim, clean up)
   */
  private static normalizeValue(value: string): string {
    return value
      .trim()
      .replace(/\s+/g, " ")
      .replace(/^[│|]\s*/, "") // Remove leading border chars
      .replace(/\s*[│|]$/, ""); // Remove trailing border chars
  }

  /**
   * Parse structured sections (e.g., KINH NGHIỆM with nested table)
   */
  private static parseStructuredSections(text: string): TableEntry[] {
    const entries: TableEntry[] = [];

    // Find KINH NGHIỆM section
    const experienceMatch = text.match(
      /KINH NGHIỆM(?:\s+LÀM VIỆC)?(.+?)(?=\n\n[A-Z]|$)/s,
    );
    if (experienceMatch) {
      const expText = experienceMatch[1];

      // Extract company, year, description from table
      const companyPattern = /Công ty\s*[│:]\s*(.+)/gi;
      const yearPattern = /Năm\s*[│:]\s*(.+)/gi;
      const descPattern = /Mô tả\s*[│:]\s*(.+)/gi;

      let companyMatch, yearMatch, descMatch;
      const companies = [];
      const years = [];
      const descriptions = [];

      while ((companyMatch = companyPattern.exec(expText)) !== null) {
        companies.push(companyMatch[1].trim());
      }
      while ((yearMatch = yearPattern.exec(expText)) !== null) {
        years.push(yearMatch[1].trim());
      }
      while ((descMatch = descPattern.exec(expText)) !== null) {
        descriptions.push(descMatch[1].trim());
      }

      // Combine into structured entries
      for (let i = 0; i < companies.length; i++) {
        const company = companies[i] || "";
        const year = years[i] || "";
        const desc = descriptions[i] || "";

        if (company) {
          entries.push({
            label: `KINH NGHIỆM ${i + 1}`,
            value: `${company} (${year}) - ${desc}`,
            confidence: 0.8,
          });
        }
      }
    }

    return entries;
  }

  /**
   * Generate structured text for AI (key-value format)
   */
  private static generateStructuredText(
    entries: TableEntry[],
    originalText: string,
  ): string {
    console.log("📝 Generating structured text for AI...");

    // Group entries by category
    const personalInfo: TableEntry[] = [];
    const experience: TableEntry[] = [];
    const education: TableEntry[] = [];
    const skills: TableEntry[] = [];
    const other: TableEntry[] = [];

    entries.forEach((entry) => {
      const label = entry.label.toUpperCase();

      if (
        label.includes("HỌ TÊN") ||
        label.includes("EMAIL") ||
        label.includes("ĐIỆN THOẠI") ||
        label.includes("ĐỊA CHỈ") ||
        label.includes("NGÀY SINH") ||
        label.includes("GIỚI TÍNH")
      ) {
        personalInfo.push(entry);
      } else if (label.includes("KINH NGHIỆM")) {
        experience.push(entry);
      } else if (label.includes("HỌC VẤN") || label.includes("EDUCATION")) {
        education.push(entry);
      } else if (
        label.includes("KỸ NĂNG") ||
        label.includes("SKILL") ||
        label.includes("CHỨNG CHỈ")
      ) {
        skills.push(entry);
      } else {
        other.push(entry);
      }
    });

    // Build structured text
    let structured = "";

    // Personal Info section
    if (personalInfo.length > 0) {
      structured += "=== THÔNG TIN CÁ NHÂN ===\n\n";
      personalInfo.forEach((entry) => {
        structured += `${entry.label}: ${entry.value}\n`;
      });
      structured += "\n";
    }

    // Experience section
    if (experience.length > 0) {
      structured += "=== KINH NGHIỆM LÀM VIỆC ===\n\n";
      experience.forEach((entry) => {
        structured += `${entry.value}\n\n`;
      });
    }

    // Education section
    if (education.length > 0) {
      structured += "=== HỌC VẤN ===\n\n";
      education.forEach((entry) => {
        structured += `${entry.label}: ${entry.value}\n`;
      });
      structured += "\n";
    }

    // Skills section
    if (skills.length > 0) {
      structured += "=== KỸ NĂNG & CHỨNG CHỈ ===\n\n";
      skills.forEach((entry) => {
        structured += `${entry.label}: ${entry.value}\n`;
      });
      structured += "\n";
    }

    // Other entries
    if (other.length > 0) {
      structured += "=== THÔNG TIN KHÁC ===\n\n";
      other.forEach((entry) => {
        structured += `${entry.label}: ${entry.value}\n`;
      });
    }

    console.log(
      `✅ Generated structured text: ${originalText.length} → ${structured.length} chars`,
    );

    return structured;
  }

  /**
   * Extract specific field from parsed entries
   */
  static extractField(entries: TableEntry[], fieldName: string): string | null {
    const normalizedFieldName = fieldName.toUpperCase();

    // Try exact match first
    let entry = entries.find((e) => e.label === normalizedFieldName);

    // Try partial match
    if (!entry) {
      entry = entries.find((e) => e.label.includes(normalizedFieldName));
    }

    // Try alternative names
    if (!entry) {
      const alternatives = this.getFieldAlternatives(fieldName);
      for (const alt of alternatives) {
        entry = entries.find((e) => e.label.includes(alt.toUpperCase()));
        if (entry) break;
      }
    }

    return entry ? entry.value : null;
  }

  /**
   * Get alternative field names
   */
  private static getFieldAlternatives(fieldName: string): string[] {
    const mapping: Record<string, string[]> = {
      "HỌ TÊN": ["FULL NAME", "NAME", "TÊN"],
      EMAIL: ["EMAIL ADDRESS", "E-MAIL"],
      "ĐIỆN THOẠI": ["PHONE", "PHONE NUMBER", "SỐ ĐIỆN THOẠI", "DI ĐỘNG"],
      "ĐỊA CHỈ": ["ADDRESS", "LOCATION", "NƠI Ở"],
      "NGÀY SINH": ["BIRTHDAY", "DATE OF BIRTH", "DOB", "SINH NHẬT"],
    };

    return mapping[fieldName.toUpperCase()] || [];
  }
}
