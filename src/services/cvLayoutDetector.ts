/**
 * 🔍 CV Layout Detector
 *
 * Detects different CV layout types and applies appropriate processing
 * Supports: Simple, 2-column, Table-based, Infographic, Scanned, etc.
 */

export type CVLayoutType =
  | "simple_single_column" // Simple 1-column CV
  | "two_column" // 2-column CV (sidebar + main)
  | "table_based" // CV using tables extensively
  | "infographic" // Creative CV with graphics
  | "image_based" // Scanned/photo CV
  | "multi_column" // 3+ columns
  | "mixed" // Mixed layout
  | "unknown"; // Cannot determine

export interface CVLayoutDetectionResult {
  layoutType: CVLayoutType;
  confidence: number; // 0-1
  indicators: string[]; // Patterns that led to this classification
  recommendations: string[]; // Processing recommendations
}

export class CVLayoutDetector {
  /**
   * Detect CV layout type from extracted text
   */
  static detectLayout(text: string): CVLayoutDetectionResult {
    if (!text || text.length < 100) {
      return {
        layoutType: "unknown",
        confidence: 0,
        indicators: ["Text too short"],
        recommendations: ["Try OCR or check PDF extraction"],
      };
    }

    // Run all detectors
    const detectors = [
      this.detectTableBased(text),
      this.detectTwoColumn(text),
      this.detectImageBased(text),
      this.detectInfographic(text),
      this.detectSimpleSingleColumn(text),
    ];

    // Sort by confidence (highest first)
    detectors.sort((a, b) => b.confidence - a.confidence);

    // Return highest confidence detection
    return detectors[0];
  }

  /**
   * Detect table-based CV
   * Common patterns:
   * - Multiple "│" or "|" characters (table borders)
   * - Label-value pairs with separators
   * - Structured key:value format
   */
  private static detectTableBased(text: string): CVLayoutDetectionResult {
    const indicators: string[] = [];
    let score = 0;

    // Pattern 1: Table borders (│ or |)
    const tableBorders = text.match(/[│|]/g);
    if (tableBorders && tableBorders.length > 10) {
      indicators.push(`Found ${tableBorders.length} table border characters`);
      score += Math.min(tableBorders.length / 20, 0.3); // Max 0.3
    }

    // Pattern 2: Label-value pairs with colons
    const labelValuePairs = text.match(
      /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+\s*:\s*.+$/gm,
    );
    if (labelValuePairs && labelValuePairs.length > 5) {
      indicators.push(`Found ${labelValuePairs.length} label:value patterns`);
      score += 0.2;
    }

    // Pattern 3: Table-like structure (repeated label words)
    const tableLabels = [
      "HỌ TÊN",
      "EMAIL",
      "ĐIỆN THOẠI",
      "ĐỊA CHỈ",
      "NGÀY SINH",
    ];
    const foundLabels = tableLabels.filter((label) =>
      text.toUpperCase().includes(label),
    );
    if (foundLabels.length >= 3) {
      indicators.push(`Found ${foundLabels.length} table-like labels`);
      score += 0.2;
    }

    // Pattern 4: Structured sections with separators
    const sectionSeparators = text.match(/^[─═-]{5,}$/gm);
    if (sectionSeparators && sectionSeparators.length >= 2) {
      indicators.push(`Found ${sectionSeparators.length} section separators`);
      score += 0.15;
    }

    // Pattern 5: Cell-like text (short lines with consistent spacing)
    const lines = text.split("\n");
    const shortLines = lines.filter(
      (line) => line.trim().length > 0 && line.trim().length < 50,
    );
    if (shortLines.length > lines.length * 0.6) {
      indicators.push("High ratio of short lines (cell-like structure)");
      score += 0.15;
    }

    const confidence = Math.min(score, 1.0);

    return {
      layoutType: "table_based",
      confidence,
      indicators,
      recommendations:
        confidence > 0.5
          ? [
              "Parse table structure to extract label-value pairs",
              "Reformat to key-value format before AI extraction",
              "Use table-aware AI prompts",
            ]
          : [],
    };
  }

  /**
   * Detect 2-column CV
   * Already implemented in PDFImportFixService.detectMultiColumnLayout
   * This is a wrapper for consistency
   */
  private static detectTwoColumn(text: string): CVLayoutDetectionResult {
    const indicators: string[] = [];
    let score = 0;

    // Check for common patterns in 2-column CVs
    const hasContactInfo = /\b(email|phone|điện thoại|số điện thoại)\b/i.test(
      text,
    );
    const hasSkillSection = /\b(kỹ năng|skills|chứng chỉ|certificates)\b/i.test(
      text,
    );
    const hasWorkExp =
      /\b(kinh nghiệm|công ty|experience|work history)\b/i.test(text);

    if (!hasContactInfo || !hasSkillSection || !hasWorkExp) {
      return {
        layoutType: "two_column",
        confidence: 0,
        indicators: ["Missing key sections"],
        recommendations: [],
      };
    }

    // Find positions of major sections
    const contactIndex = text.search(/\b(email|phone|điện thoại)\b/i);
    const skillIndex = text.search(/\b(kỹ năng|skills|chứng chỉ)\b/i);
    const workIndex = text.search(/\b(kinh nghiệm|experience)\b/i);
    const educationIndex = text.search(/\b(học vấn|education|đại học)\b/i);

    // Pattern 1: Skills before work (unusual order → likely 2-column)
    if (skillIndex > 0 && workIndex > 0 && skillIndex < workIndex) {
      const distance = workIndex - skillIndex;
      if (distance < 500) {
        indicators.push(`Skills appear before Work (distance: ${distance})`);
        score += 0.4;
      }
    }

    // Pattern 2: Education before work
    if (educationIndex > 0 && workIndex > 0 && educationIndex < workIndex) {
      const distance = workIndex - educationIndex;
      if (distance < 800) {
        indicators.push(
          `Education appears before Work (distance: ${distance})`,
        );
        score += 0.3;
      }
    }

    // Pattern 3: Contact info in middle
    const textLength = text.length;
    if (contactIndex > textLength * 0.2 && contactIndex < textLength * 0.8) {
      indicators.push("Contact info appears in middle of text");
      score += 0.3;
    }

    const confidence = Math.min(score, 1.0);

    return {
      layoutType: "two_column",
      confidence,
      indicators,
      recommendations:
        confidence > 0.5
          ? [
              "Apply multi-column text reordering",
              "Add line breaks before sections",
              "Use anti-confusion AI prompts",
            ]
          : [],
    };
  }

  /**
   * Detect image-based/scanned CV
   * Indicators:
   * - Very low text extraction
   * - Garbled characters
   * - Missing standard sections
   */
  private static detectImageBased(text: string): CVLayoutDetectionResult {
    const indicators: string[] = [];
    let score = 0;

    // Pattern 1: Very short text (likely failed extraction)
    if (text.length < 500) {
      indicators.push(`Text too short (${text.length} chars) - likely scanned`);
      score += 0.5;
    }

    // Pattern 2: High ratio of garbled/random characters
    const garbledChars = text.match(
      /[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ.,!?@#$%&*()[\]{}<>:;'"\/\\-]/g,
    );
    if (garbledChars && garbledChars.length > text.length * 0.1) {
      indicators.push(
        `High ratio of garbled characters (${garbledChars.length}/${text.length})`,
      );
      score += 0.3;
    }

    // Pattern 3: Missing essential sections
    const hasEmail = /@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
    const hasPhone = /0\d{9,10}/.test(text);
    const hasName =
      /[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{2,}/.test(
        text,
      );

    const missingSections = [!hasEmail, !hasPhone, !hasName].filter(
      Boolean,
    ).length;
    if (missingSections >= 2) {
      indicators.push(`Missing ${missingSections}/3 essential sections`);
      score += 0.2 * missingSections;
    }

    const confidence = Math.min(score, 1.0);

    return {
      layoutType: "image_based",
      confidence,
      indicators,
      recommendations:
        confidence > 0.5
          ? [
              "Use OCR processing instead of text extraction",
              "Apply image preprocessing for better OCR results",
              "Consider asking user to provide text-based CV",
            ]
          : [],
    };
  }

  /**
   * Detect infographic/creative CV
   * Indicators:
   * - Icons/symbols (✉, ☎, █, ●, ■)
   * - Progress bars or percentage indicators
   * - Timeline graphics
   */
  private static detectInfographic(text: string): CVLayoutDetectionResult {
    const indicators: string[] = [];
    let score = 0;

    // Pattern 1: Icons and symbols
    const icons = text.match(/[✉📧☎📱●○■□▪▫◆◇★☆♦♥♠♣]/gu);
    if (icons && icons.length > 5) {
      indicators.push(`Found ${icons.length} icons/symbols`);
      score += 0.3;
    }

    // Pattern 2: Progress bars (█ characters)
    const progressBars = text.match(/[█▓▒░]{3,}/g);
    if (progressBars && progressBars.length > 0) {
      indicators.push(`Found ${progressBars.length} progress bars`);
      score += 0.4;
    }

    // Pattern 3: Percentage indicators
    const percentages = text.match(/\d{1,3}%/g);
    if (percentages && percentages.length > 3) {
      indicators.push(`Found ${percentages.length} percentage indicators`);
      score += 0.2;
    }

    // Pattern 4: Timeline indicators (──, │)
    const timelineChars = text.match(/[─│┌┐└┘├┤┬┴┼]/g);
    if (timelineChars && timelineChars.length > 10) {
      indicators.push("Timeline graphic characters detected");
      score += 0.2;
    }

    const confidence = Math.min(score, 1.0);

    return {
      layoutType: "infographic",
      confidence,
      indicators,
      recommendations:
        confidence > 0.5
          ? [
              "Use OCR for better graphics capture",
              "Extract data from icon patterns",
              "Use flexible AI prompts (handle missing labels)",
              "Consider requesting simpler CV version",
            ]
          : [],
    };
  }

  /**
   * Detect simple single-column CV
   * This is the default/fallback
   */
  private static detectSimpleSingleColumn(
    text: string,
  ): CVLayoutDetectionResult {
    // Simple CV if no other patterns match strongly
    // Just check if it has basic structure

    const hasBasicStructure =
      text.length > 500 &&
      /\b(email|phone|điện thoại)\b/i.test(text) &&
      /\b(kinh nghiệm|experience|công ty)\b/i.test(text);

    if (!hasBasicStructure) {
      return {
        layoutType: "unknown",
        confidence: 0,
        indicators: ["Does not match any known pattern"],
        recommendations: ["Manual review recommended"],
      };
    }

    return {
      layoutType: "simple_single_column",
      confidence: 0.6, // Moderate confidence as fallback
      indicators: ["Has basic CV structure", "No special layout detected"],
      recommendations: [
        "Use standard text extraction",
        "Apply basic AI prompts",
      ],
    };
  }

  /**
   * Get processing strategy based on layout type
   */
  static getProcessingStrategy(layoutType: CVLayoutType): {
    useOCR: boolean;
    useTableParser: boolean;
    useMultiColumnReorder: boolean;
    useEnhancedPrompts: boolean;
    priority: "high" | "medium" | "low";
  } {
    switch (layoutType) {
      case "table_based":
        return {
          useOCR: false,
          useTableParser: true,
          useMultiColumnReorder: false,
          useEnhancedPrompts: true,
          priority: "high",
        };

      case "two_column":
        return {
          useOCR: false,
          useTableParser: false,
          useMultiColumnReorder: true,
          useEnhancedPrompts: true,
          priority: "high",
        };

      case "image_based":
        return {
          useOCR: true,
          useTableParser: false,
          useMultiColumnReorder: false,
          useEnhancedPrompts: true,
          priority: "high",
        };

      case "infographic":
        return {
          useOCR: true,
          useTableParser: false,
          useMultiColumnReorder: false,
          useEnhancedPrompts: true,
          priority: "medium",
        };

      case "simple_single_column":
        return {
          useOCR: false,
          useTableParser: false,
          useMultiColumnReorder: false,
          useEnhancedPrompts: false,
          priority: "low",
        };

      default:
        return {
          useOCR: false,
          useTableParser: false,
          useMultiColumnReorder: false,
          useEnhancedPrompts: false,
          priority: "low",
        };
    }
  }
}
