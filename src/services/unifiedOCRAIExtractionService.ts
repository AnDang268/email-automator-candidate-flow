/**
 * 🎯 Unified OCR + AI CV Extraction Service
 *
 * Combines OCR text extraction with AI prompt-based analysis
 * Single workflow: File → OCR → AI Analysis → Structured Data
 */

import {
  EnhancedDynamicOCRService,
  type EnhancedOCRResult,
} from "./enhancedDynamicOCRService";
import { getAIPromptExtractor } from "./aiPromptBasedExtractor";

interface CVExtractionResult {
  success: boolean;
  data?: {
    // Basic info
    fullName: string;
    email: string;
    phone: string;
    address: string;
    dateOfBirth?: string;

    // Professional info
    position: string;
    experience: string;
    education: string;
    skills: string[];
    languages: string[];

    // Additional
    summary: string;
    certifications: string[];
    projects: string[];

    // Metadata
    extractionMethod: "ocr+ai" | "ai-only" | "fallback";
    confidence: number;
    processingTime: number;
    ocrProvider: string;
    aiProvider: string;
  };
  error?: string;
  warnings?: string[];
  rawText?: string;
  ocrMetadata?: {
    provider: string;
    confidence: number;
    processingTime: number;
    fileSize: number;
  };
}

export class UnifiedOCRAIExtractionService {
  /**
   * Extract CV data from file using OCR + AI analysis
   */
  static async extractCVFromFile(
    file: File,
    options: {
      useAI?: boolean;
      aiProvider?: string;
      aiModel?: string;
      ocrProvider?: string;
      language?: "en" | "vi" | "auto";
    } = {},
  ): Promise<CVExtractionResult> {
    const startTime = Date.now();

    try {
      console.log("🎯 Starting Unified OCR + AI CV Extraction...");
      console.log(
        `📄 File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`,
      );

      // Step 1: OCR Text Extraction
      console.log("🔍 Step 1: OCR Text Extraction...");

      const ocrResult = await EnhancedDynamicOCRService.performOCR(file, false); // No AI in OCR yet

      if (!ocrResult.text || ocrResult.text.trim().length < 50) {
        return {
          success: false,
          error: "OCR failed to extract sufficient text from document",
          ocrMetadata: {
            provider: ocrResult.providerName,
            confidence: ocrResult.confidence,
            processingTime: ocrResult.processingTime,
            fileSize: file.size,
          },
        };
      }

      console.log(
        `✅ OCR completed: ${ocrResult.text.length} characters extracted`,
      );
      console.log(
        `📊 OCR Provider: ${ocrResult.providerName}, Confidence: ${ocrResult.confidence}`,
      );

      // Step 2: AI-Powered CV Analysis (if enabled)
      if (options.useAI !== false) {
        console.log("🤖 Step 2: AI-Powered CV Analysis...");

        const aiResult = await this.performAIAnalysis(
          ocrResult.text,
          file.name,
          options.aiProvider,
          options.aiModel,
          options.language,
        );

        if (aiResult.success && aiResult.data) {
          const totalTime = Date.now() - startTime;

          return {
            success: true,
            data: {
              ...aiResult.data,
              extractionMethod: "ocr+ai" as const,
              processingTime: totalTime,
              ocrProvider: ocrResult.providerName,
              aiProvider: aiResult.aiProvider || "unknown",
            },
            rawText: ocrResult.text,
            ocrMetadata: {
              provider: ocrResult.providerName,
              confidence: ocrResult.confidence,
              processingTime: ocrResult.processingTime,
              fileSize: file.size,
            },
          };
        } else {
          console.warn("⚠️ AI analysis failed, using basic extraction");
          // Fall through to basic extraction
        }
      }

      // Step 3: Basic Extraction (fallback)
      console.log("🔧 Step 3: Basic Pattern-Based Extraction...");

      const basicResult = await this.performBasicExtraction(
        ocrResult.text,
        file.name,
      );
      const totalTime = Date.now() - startTime;

      return {
        success: true,
        data: {
          ...basicResult,
          extractionMethod: "fallback" as const,
          processingTime: totalTime,
          ocrProvider: ocrResult.providerName,
          aiProvider: "none",
        },
        rawText: ocrResult.text,
        warnings: ["AI analysis not available, used basic pattern matching"],
        ocrMetadata: {
          provider: ocrResult.providerName,
          confidence: ocrResult.confidence,
          processingTime: ocrResult.processingTime,
          fileSize: file.size,
        },
      };
    } catch (error: any) {
      console.error("❌ Unified CV extraction failed:", error);

      return {
        success: false,
        error: error?.message || "Unknown extraction error",
        ocrMetadata: {
          provider: "unknown",
          confidence: 0,
          processingTime: Date.now() - startTime,
          fileSize: file.size,
        },
      };
    }
  }

  /**
   * Perform AI analysis of extracted text using database-driven prompts
   */
  private static async performAIAnalysis(
    text: string,
    fileName: string,
    aiProvider?: string,
    aiModel?: string,
    language: "en" | "vi" | "auto" = "auto",
  ): Promise<{
    success: boolean;
    data?: any;
    aiProvider?: string;
    error?: string;
  }> {
    try {
      console.log(`🧠 Running AI analysis with database-driven prompts...`);

      // 🎯 Use AI Prompt-Based Extractor (database-driven prompts)
      const extractor = getAIPromptExtractor();
      await extractor.initialize();

      // Extract data using prompts from ai_extraction_prompts table
      const extractionResults = await extractor.extractFromCV(text);

      // Convert to compatible format
      const parsedData = {
        fullName: extractionResults.full_name?.value || "",
        email: extractionResults.email?.value || "",
        phone: extractionResults.phone?.value || "",
        address: extractionResults.address?.value || "",
        dateOfBirth: extractionResults.date_of_birth?.value || "",
        position: extractionResults.position?.value || "",
        experience: extractionResults.experience_years?.value
          ? `${extractionResults.experience_years.value} năm`
          : "",
        education: extractionResults.education?.value || "",
        skills: extractionResults.skills?.value
          ? Array.isArray(extractionResults.skills.value)
            ? extractionResults.skills.value
            : String(extractionResults.skills.value)
                .split(",")
                .map((s) => s.trim())
          : [],
        languages: [], // TODO: Add languages if needed in prompts
        summary: extractionResults.career_objectives?.value || "",
        certifications: [], // TODO: Add certifications if needed
        projects: [], // TODO: Add projects if needed
        confidence: 0.9, // High confidence from validated database prompts
      };

      return {
        success: true,
        data: parsedData,
        aiProvider: "google", // From aiPromptBasedExtractor
      };
    } catch (error: any) {
      console.error("AI analysis error:", error);
      return {
        success: false,
        error: error?.message || "AI analysis failed",
      };
    }
  }

  /**
   * Perform basic pattern-based extraction (fallback)
   */
  private static async performBasicExtraction(
    text: string,
    fileName: string,
  ): Promise<any> {
    console.log("🔧 Using basic pattern-based extraction...");

    const extracted = {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      dateOfBirth: "",
      position: "",
      experience: "",
      education: "",
      skills: [] as string[],
      languages: [] as string[],
      summary: "",
      certifications: [] as string[],
      projects: [] as string[],
      confidence: 0.4, // Lower confidence for basic extraction
    };

    // Email extraction
    const emailMatch = text.match(
      /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
    );
    if (emailMatch) extracted.email = emailMatch[1];

    // Phone extraction (Vietnamese and international formats)
    const phoneMatch = text.match(/(\+84|0)[0-9\s\-\.]{8,}/);
    if (phoneMatch) extracted.phone = phoneMatch[0].replace(/\s+/g, "");

    // Name extraction (first meaningful line)
    const lines = text.split("\n").filter((line) => line.trim());
    for (const line of lines.slice(0, 5)) {
      const cleanLine = line.trim();
      if (cleanLine.length > 2 && cleanLine.length < 50) {
        if (/^[A-Za-zÀ-ỹ\s\.]+$/.test(cleanLine) && !/@/.test(cleanLine)) {
          extracted.fullName = cleanLine;
          break;
        }
      }
    }

    // Basic skills extraction
    const skillKeywords = [
      "javascript",
      "python",
      "java",
      "react",
      "vue",
      "angular",
      "node",
      "sql",
      "html",
      "css",
    ];
    const foundSkills = skillKeywords.filter((skill) =>
      text.toLowerCase().includes(skill),
    );
    extracted.skills = foundSkills;

    // Basic language extraction
    const langKeywords = ["english", "vietnamese", "tiếng anh", "tiếng việt"];
    const foundLangs = langKeywords.filter((lang) =>
      text.toLowerCase().includes(lang),
    );
    extracted.languages = foundLangs;

    return extracted;
  }

  /**
   * Detect language of text
   */
  private static detectLanguage(text: string): "en" | "vi" {
    const vietnameseChars = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
      ) || []
    ).length;
    const totalChars = text.replace(/\s/g, "").length;

    return vietnameseChars / totalChars > 0.02 ? "vi" : "en";
  }

  /**
   * Clean and normalize string
   */
  private static cleanString(str: string): string {
    return str?.toString().trim().replace(/\s+/g, " ") || "";
  }

  /**
   * Get extraction statistics
   */
  static async getExtractionStats(): Promise<{
    totalExtractions: number;
    successRate: number;
    averageProcessingTime: number;
    methodBreakdown: {
      ocrAI: number;
      aiOnly: number;
      fallback: number;
    };
    providerBreakdown: Record<string, number>;
  }> {
    // This would typically query a database for statistics
    // For now, return mock data
    return {
      totalExtractions: 0,
      successRate: 0,
      averageProcessingTime: 0,
      methodBreakdown: {
        ocrAI: 0,
        aiOnly: 0,
        fallback: 0,
      },
      providerBreakdown: {},
    };
  }
}
