/**
 * Language Detection and Configuration Service
 *
 * Handles automatic language detection for CVs and provides configuration
 * options for Vietnamese and English CV processing
 */

export enum CVLanguage {
  VIETNAMESE = "vi",
  ENGLISH = "en",
  AUTO = "auto",
}

export interface LanguageConfig {
  preferredLanguage: CVLanguage;
  fallbackLanguage: CVLanguage;
  autoDetectionEnabled: boolean;
  batchProcessingLanguage: CVLanguage;
}

export interface LanguageDetectionResult {
  detectedLanguage: CVLanguage;
  confidence: number;
  vietnameseCharCount: number;
  englishWordCount: number;
  textSample: string;
}

class LanguageDetectionService {
  private static readonly VIETNAMESE_CHARS_REGEX =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi;

  private static readonly ENGLISH_CV_KEYWORDS = [
    "experience",
    "education",
    "skills",
    "objective",
    "summary",
    "employment",
    "qualification",
    "achievement",
    "responsibility",
    "university",
    "college",
    "degree",
    "certificate",
    "award",
    "developer",
    "engineer",
    "manager",
    "analyst",
    "specialist",
    "technical",
    "programming",
    "software",
    "project",
    "team",
    "backend",
    "frontend",
    "fullstack",
    "database",
    "framework",
    "javascript",
    "typescript",
    "php",
    "laravel",
    "nodejs",
    "react",
    "mysql",
    "postgresql",
    "mongodb",
    "docker",
    "aws",
    "github",
    "internship",
    "position",
    "role",
    "company",
    "organization",
    "gpa",
    "major",
    "bachelor",
    "master",
    "diploma",
    "certification",
  ];

  private static readonly VIETNAMESE_CV_KEYWORDS = [
    "kinh nghiệm",
    "học vấn",
    "kỹ năng",
    "mục tiêu",
    "tóm tắt",
    "công việc",
    "trình độ",
    "thành tích",
    "trách nhiệm",
    "đại học",
    "cao đẳng",
    "bằng cấp",
    "chứng chỉ",
    "giải thưởng",
    "phát triển",
    "kỹ sư",
    "quản lý",
    "phân tích",
    "chuyên viên",
    "kỹ thuật",
    "lập trình",
    "phần mềm",
    "dự án",
    "nhóm",
  ];

  /**
   * Detect the primary language of CV content
   */
  static detectLanguage(text: string): LanguageDetectionResult {
    if (!text || text.length < 50) {
      return {
        detectedLanguage: CVLanguage.AUTO,
        confidence: 0,
        vietnameseCharCount: 0,
        englishWordCount: 0,
        textSample: text.substring(0, 100),
      };
    }

    const vietnameseChars = (text.match(this.VIETNAMESE_CHARS_REGEX) || [])
      .length;
    const vietnameseCharRatio = vietnameseChars / text.length;

    // Count English keywords
    const lowerText = text.toLowerCase();
    const englishKeywordCount = this.ENGLISH_CV_KEYWORDS.filter((keyword) =>
      lowerText.includes(keyword),
    ).length;

    // Count Vietnamese keywords
    const vietnameseKeywordCount = this.VIETNAMESE_CV_KEYWORDS.filter(
      (keyword) => lowerText.includes(keyword),
    ).length;

    // Count English words (3+ letter words)
    const englishWords = (text.match(/\b[A-Za-z]{3,}\b/g) || []).length;

    let detectedLanguage: CVLanguage;
    let confidence: number;

    // Decision logic with improved scoring
    if (
      vietnameseChars > 10 ||
      vietnameseKeywordCount > englishKeywordCount + 2
    ) {
      detectedLanguage = CVLanguage.VIETNAMESE;
      confidence = Math.min(
        0.9,
        0.3 + vietnameseCharRatio * 0.4 + vietnameseKeywordCount * 0.1,
      );
    } else if (
      englishKeywordCount > vietnameseKeywordCount + 1 &&
      englishWords > 15
    ) {
      detectedLanguage = CVLanguage.ENGLISH;
      confidence = Math.min(
        0.9,
        0.3 +
          (englishKeywordCount / 20) * 0.5 +
          Math.min(englishWords / 100, 0.4),
      );
    } else if (englishKeywordCount >= 3 && englishWords > 30) {
      // Strong English indicators even if Vietnamese keywords present
      detectedLanguage = CVLanguage.ENGLISH;
      confidence = Math.min(
        0.85,
        0.4 +
          (englishKeywordCount / 20) * 0.3 +
          Math.min(englishWords / 100, 0.3),
      );
    } else if (vietnameseChars > 5) {
      detectedLanguage = CVLanguage.VIETNAMESE;
      confidence = Math.min(
        0.8,
        0.4 + vietnameseCharRatio * 0.3 + vietnameseKeywordCount * 0.1,
      );
    } else {
      // Ambiguous case - use more sophisticated heuristics
      if (englishKeywordCount >= vietnameseKeywordCount && englishWords >= 10) {
        detectedLanguage = CVLanguage.ENGLISH;
        confidence = 0.6;
      } else {
        // Default to Vietnamese for Vietnamese market
        detectedLanguage = CVLanguage.VIETNAMESE;
        confidence = 0.5;
      }
    }

    return {
      detectedLanguage,
      confidence,
      vietnameseCharCount: vietnameseChars,
      englishWordCount: englishWords,
      textSample: text.substring(0, 200),
    };
  }

  /**
   * Get optimized confidence scoring based on detected language
   */
  static getLanguageOptimizedConfidence(
    text: string,
    baseConfidence: number,
  ): number {
    const detection = this.detectLanguage(text);

    // Boost confidence based on language detection
    let optimizedConfidence = baseConfidence;

    if (
      detection.detectedLanguage === CVLanguage.VIETNAMESE &&
      detection.vietnameseCharCount > 0
    ) {
      // Boost for Vietnamese content
      optimizedConfidence += Math.min(detection.confidence * 0.3, 0.3);
    } else if (
      detection.detectedLanguage === CVLanguage.ENGLISH &&
      detection.englishWordCount > 20
    ) {
      // Boost for English content
      optimizedConfidence += Math.min(detection.confidence * 0.3, 0.3);
    }

    return Math.min(1.0, optimizedConfidence);
  }

  /**
   * Get default language configuration
   */
  static getDefaultConfig(): LanguageConfig {
    return {
      preferredLanguage: CVLanguage.AUTO,
      fallbackLanguage: CVLanguage.VIETNAMESE,
      autoDetectionEnabled: true,
      batchProcessingLanguage: CVLanguage.AUTO,
    };
  }

  /**
   * Create optimized extraction strategy based on language
   */
  static getExtractionStrategy(detectedLanguage: CVLanguage) {
    return {
      language: detectedLanguage,
      useVietnamesePatterns:
        detectedLanguage === CVLanguage.VIETNAMESE ||
        detectedLanguage === CVLanguage.AUTO,
      useEnglishPatterns:
        detectedLanguage === CVLanguage.ENGLISH ||
        detectedLanguage === CVLanguage.AUTO,
      phoneValidation:
        detectedLanguage === CVLanguage.VIETNAMESE
          ? "vietnamese"
          : "international",
      nameValidation:
        detectedLanguage === CVLanguage.VIETNAMESE
          ? "vietnamese-strict"
          : "international",
    };
  }
}

export default LanguageDetectionService;
