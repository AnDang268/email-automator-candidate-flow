/**
 * 🤖 AI Document Processing Service
 *
 * Advanced AI-powered document processing with classification and auto-population
 * Enhanced with CORS-free proxy support
 */

import { supabase } from "@/integrations/supabase/client";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { proxiedAIService } from "./proxiedAIService";
import { AIConfigService } from "./aiConfigService";

export interface DocumentClassificationResult {
  category:
    | "resume"
    | "cover_letter"
    | "certificate"
    | "contract"
    | "invoice"
    | "manual"
    | "other";
  confidence: number;
  suggestedTags: string[];
  relatedAssets?: string[];
  relatedCandidates?: string[];
}

export interface CandidateExtractionResult {
  fullName?: string;
  email?: string;
  phone?: string;
  experience?: number;
  education?: string;
  skills?: string[];
  position?: string;
  salary?: number;
  location?: string;
  summary?: string;
}

export interface AssetExtractionResult {
  assetName?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  specifications?: Record<string, unknown>;
  warrantyInfo?: {
    startDate?: string;
    endDate?: string;
    provider?: string;
  };
  maintenanceSchedule?: string[];
}

export class AIDocumentService {
  private genAI: GoogleGenerativeAI | null = null;
  private activeProvider: any = null;

  constructor() {
    // Initialize will be called when needed
  }

  /**
   * Initialize AI service with provider from app_config
   */
  private async initialize(): Promise<void> {
    if (this.genAI) return; // Already initialized

    const activeProvider = await AIConfigService.getActiveProvider();
    if (!activeProvider || activeProvider.provider !== "google") {
      throw new Error(
        "No Google AI provider configured. Please configure in System Admin.",
      );
    }

    if (!activeProvider.apiKey) {
      throw new Error("Google AI API key not configured in active provider");
    }

    this.activeProvider = activeProvider;
    this.genAI = new GoogleGenerativeAI(activeProvider.apiKey);
  }

  /**
   * Classify document type and extract metadata
   */
  async classifyDocument(
    content: string,
    filename?: string,
  ): Promise<DocumentClassificationResult> {
    await this.initialize();

    try {
      if (!this.genAI) {
        throw new Error("AI service initialization failed");
      }

      // Use model from active provider
      const modelName = this.activeProvider?.model || "gemini-1.5-flash-latest";
      const model = this.genAI.getGenerativeModel({ model: modelName });

      const prompt = `
Analyze this document content and classify it. Return a JSON response with:
- category: one of [resume, cover_letter, certificate, contract, invoice, manual, other]
- confidence: number between 0-1
- suggestedTags: array of relevant tags
- summary: brief description

Document filename: ${filename || "unknown"}
Content preview: ${content.substring(0, 2000)}

Response format:
{
  "category": "resume",
  "confidence": 0.95,
  "suggestedTags": ["cv", "candidate", "experience"],
  "summary": "Resume for software developer position"
}
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      try {
        const parsed = JSON.parse(text);
        return {
          category: parsed.category || "other",
          confidence: parsed.confidence || 0.5,
          suggestedTags: parsed.suggestedTags || [],
          relatedAssets: [],
          relatedCandidates: [],
        };
      } catch {
        // Fallback classification based on content keywords
        return this.fallbackClassification(content, filename);
      }
    } catch (error) {
      console.error("AI document classification failed:", error);
      return this.fallbackClassification(content, filename);
    }
  }

  /**
   * Extract candidate information from resume/CV
   * ENHANCED: Uses CORS-free proxy first, fallback to direct API
   */
  async extractCandidateData(
    content: string,
  ): Promise<CandidateExtractionResult> {
    await this.initialize();

    try {
      // PRIORITY 1: Try CORS-free proxied AI service
      console.log("🔄 Attempting CORS-free candidate extraction...");

      const extractionPrompt = `
You are a professional Vietnamese CV parser. Extract ONLY the actual information from this resume/CV.
Return ONLY valid JSON with these fields (use null if not found):

{
  "fullName": "FULL candidate name in UPPERCASE exactly as written after 'Họ và tên:' or 'Full Name:' label",
  "email": "actual email from CV or null",
  "phone": "actual phone from CV or null",
  "experience": number of years (extract number only, e.g. 3, 5, 7),
  "education": "actual education degree from CV or null",
  "skills": ["list", "of", "actual", "skills"],
  "position": "actual desired/current position or null",
  "salary": actual salary number only (e.g. 25000000) or null,
  "location": "actual location/address or null",
  "summary": "actual professional summary or null"
}

CRITICAL EXTRACTION RULES FOR VIETNAMESE CVs:
1. FULL NAME EXTRACTION (MOST IMPORTANT):
   - Look for section "2. THÔNG TIN CÁ NHÂN" or "Họ và tên:" or "2.1 Họ và tên:"
   - Extract the COMPLETE name exactly as written (usually in UPPERCASE)
   - Keep ALL parts of the name (surname + middle names + given name)
   - Preserve Vietnamese diacritics (À, Á, Ạ, Ả, Ã, Â, Ầ, Ấ, Ậ, Ẩ, Ẫ, Ă, Ằ, Ắ, Ặ, Ẳ, Ẵ, etc.)
   - Example: "Họ và tên: TRẦN LÂM MINH QUYÊN" → extract "TRẦN LÂM MINH QUYÊN" (NOT "Minh Quyê" or partial names)

2. DO NOT:
   - Extract headers like "HỒ SƠ ỨNG VIÊN" or "CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM" as name
   - Use placeholders like "Full name of candidate" or "Candidate Name"
   - Truncate or shorten the name
   - Skip middle names

3. OTHER FIELDS:
   - Email: Look for "Email:" label
   - Phone: Look for "ĐT di động:" or "ĐT bàn:" or "Phone:"
   - Experience: Calculate from work history dates (e.g., "Từ: 06/2020 Đến: 03/2024" = 4 years)
   - Position: Look for "vị trí" or "Tên công việc:" in section 4 or job applications

4. FORMAT:
   - Return ONLY the JSON object, no markdown, no code blocks, no explanations

Resume/CV content to extract from:
${content.substring(0, 3000)}
`;

      try {
        const proxiedResult = await proxiedAIService.processShareLinkContent(
          extractionPrompt,
          "gemini",
        );

        if (proxiedResult.success && proxiedResult.data) {
          console.log("✅ Proxied candidate extraction successful!");

          // Parse the AI response
          let cleanedText = proxiedResult.data.content.trim();
          if (cleanedText.startsWith("```json")) {
            cleanedText = cleanedText
              .replace(/^```json\s*/, "")
              .replace(/```\s*$/, "");
          } else if (cleanedText.startsWith("```")) {
            cleanedText = cleanedText
              .replace(/^```\s*/, "")
              .replace(/```\s*$/, "");
          }

          const parsed = JSON.parse(cleanedText);

          // CRITICAL: Reject if AI returned placeholder/example data
          if (
            parsed.fullName?.toLowerCase().includes("full name") ||
            parsed.fullName?.toLowerCase().includes("candidate name") ||
            parsed.email?.includes("example.com") ||
            parsed.email?.includes("@email.com")
          ) {
            console.warn(
              "⚠️ Proxied AI returned placeholder data, trying fallback",
            );
            throw new Error("Placeholder data returned");
          }

          return {
            fullName: parsed.fullName,
            email: parsed.email,
            phone: parsed.phone,
            experience:
              typeof parsed.experience === "number"
                ? parsed.experience
                : parseInt(parsed.experience) || 0,
            education: parsed.education,
            skills: Array.isArray(parsed.skills) ? parsed.skills : [],
            position: parsed.position,
            salary:
              typeof parsed.salary === "number"
                ? parsed.salary
                : parseInt(parsed.salary) || undefined,
            location: parsed.location,
            summary: parsed.summary,
          };
        }
      } catch (proxiedError) {
        console.warn(
          "⚠️ Proxied AI service failed, falling back to direct API:",
          proxiedError,
        );
      }

      // PRIORITY 2: Fallback to direct API calls (may have CORS issues)
      if (!this.genAI) {
        throw new Error("AI service not configured and proxy failed");
      }

      console.log("🔄 Falling back to direct Gemini API...");
      // Use model from active provider
      const modelName = this.activeProvider?.model || "gemini-1.5-flash-latest";
      const model = this.genAI.getGenerativeModel({ model: modelName });

      const prompt = `
You are a professional CV parser. Extract ONLY the actual information from this resume/CV.
Return ONLY valid JSON with these fields (use null if not found):

{
  "fullName": "actual candidate name from CV",
  "email": "actual email from CV or null",
  "phone": "actual phone from CV or null",
  "experience": number of years (extract number only, e.g. 3, 5, 7),
  "education": "actual education degree from CV or null",
  "skills": ["list", "of", "actual", "skills"],
  "position": "actual desired/current position or null",
  "salary": actual salary number only (e.g. 25000000) or null,
  "location": "actual location/address or null",
  "summary": "actual professional summary or null"
}

IMPORTANT RULES:
- Extract ONLY information that exists in the CV text below
- DO NOT use placeholder values like "Full name of candidate" or "email@example.com"
- If information is not found, use null
- For experience: extract the number of years only (e.g., "3 năm kinh nghiệm" → 3)
- For salary: extract number only (e.g., "25 triệu/tháng" → 25000000)
- Return ONLY the JSON object, no explanations

Resume/CV content to extract from:
${content.substring(0, 3000)}
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      console.log("🤖 AI Raw Response:", text.substring(0, 500));

      try {
        // Remove markdown code blocks if present
        let cleanedText = text.trim();
        if (cleanedText.startsWith("```json")) {
          cleanedText = cleanedText
            .replace(/^```json\s*/, "")
            .replace(/```\s*$/, "");
        } else if (cleanedText.startsWith("```")) {
          cleanedText = cleanedText
            .replace(/^```\s*/, "")
            .replace(/```\s*$/, "");
        }

        const parsed = JSON.parse(cleanedText);

        console.log("✅ AI Parsed Data:", {
          fullName: parsed.fullName,
          email: parsed.email,
          experience: parsed.experience,
          hasPlaceholder:
            parsed.fullName?.includes("candidate") ||
            parsed.email?.includes("example.com"),
        });

        // CRITICAL: Reject if AI returned placeholder/example data
        if (
          parsed.fullName?.toLowerCase().includes("full name") ||
          parsed.fullName?.toLowerCase().includes("candidate name") ||
          parsed.email?.includes("example.com") ||
          parsed.email?.includes("@email.com")
        ) {
          console.warn("⚠️ AI returned placeholder data, using fallback");
          return this.fallbackCandidateExtraction(content);
        }

        return {
          fullName: parsed.fullName,
          email: parsed.email,
          phone: parsed.phone,
          experience:
            typeof parsed.experience === "number"
              ? parsed.experience
              : parseInt(parsed.experience) || 0,
          education: parsed.education,
          skills: Array.isArray(parsed.skills) ? parsed.skills : [],
          position: parsed.position,
          salary:
            typeof parsed.salary === "number"
              ? parsed.salary
              : parseInt(parsed.salary) || undefined,
          location: parsed.location,
          summary: parsed.summary,
        };
      } catch (parseError) {
        console.error("❌ Failed to parse AI response:", parseError);
        console.error("Raw text:", text);
        return this.fallbackCandidateExtraction(content);
      }
    } catch (error) {
      console.error("AI candidate extraction failed:", error);
      return this.fallbackCandidateExtraction(content);
    }
  }

  /**
   * Extract asset information from manuals/specifications
   */
  async extractAssetData(content: string): Promise<AssetExtractionResult> {
    await this.initialize();

    if (!this.genAI) {
      throw new Error("AI service initialization failed");
    }

    try {
      // Use model from active provider
      const modelName = this.activeProvider?.model || "gemini-1.5-flash-latest";
      const model = this.genAI.getGenerativeModel({ model: modelName });

      const prompt = `
Extract asset/equipment information from this document. Return JSON format:

{
  "assetName": "Product/asset name",
  "manufacturer": "Manufacturer/brand", 
  "model": "Model number/name",
  "serialNumber": "Serial number if found",
  "specifications": {
    "key": "value pairs of technical specs"
  },
  "warrantyInfo": {
    "startDate": "warranty start date",
    "endDate": "warranty end date", 
    "provider": "warranty provider"
  },
  "maintenanceSchedule": ["maintenance task 1", "maintenance task 2"]
}

Document content:
${content.substring(0, 3000)}
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      try {
        const parsed = JSON.parse(text);
        return {
          assetName: parsed.assetName,
          manufacturer: parsed.manufacturer,
          model: parsed.model,
          serialNumber: parsed.serialNumber,
          specifications: parsed.specifications || {},
          warrantyInfo: parsed.warrantyInfo || {},
          maintenanceSchedule: Array.isArray(parsed.maintenanceSchedule)
            ? parsed.maintenanceSchedule
            : [],
        };
      } catch {
        return this.fallbackAssetExtraction(content);
      }
    } catch (error) {
      console.error("AI asset extraction failed:", error);
      return this.fallbackAssetExtraction(content);
    }
  }

  /**
   * Generate smart suggestions for document linking
   */
  async suggestDocumentLinks(
    classification: DocumentClassificationResult,
    content: string,
  ): Promise<{
    candidates: { id: string; name: string; similarity: number }[];
    assets: { id: string; name: string; similarity: number }[];
  }> {
    try {
      const suggestions: {
        candidates: { id: string; name: string; similarity: number }[];
        assets: { id: string; name: string; similarity: number }[];
      } = { candidates: [], assets: [] };

      // For resumes, suggest candidate matches
      if (classification.category === "resume") {
        const { data: candidates } = await supabase
          .from("candidates")
          .select("id, full_name, email, position")
          .limit(10);

        if (candidates) {
          // Simple similarity matching based on keywords
          suggestions.candidates = candidates
            .map((c) => ({
              id: c.id,
              name: c.full_name,
              similarity: this.calculateTextSimilarity(
                content.toLowerCase(),
                `${c.full_name} ${c.email} ${c.position}`.toLowerCase(),
              ),
            }))
            .filter((c) => c.similarity > 0.2)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 5);
        }
      }

      // For manuals/specs, suggest asset matches
      if (classification.category === "manual") {
        const { data: assets } = await supabase
          .from("assets")
          .select("id, asset_name, category")
          .limit(10);

        if (assets) {
          suggestions.assets = assets
            .map((a) => ({
              id: a.id,
              name: a.asset_name,
              similarity: this.calculateTextSimilarity(
                content.toLowerCase(),
                `${a.asset_name} ${a.category}`.toLowerCase(),
              ),
            }))
            .filter((a) => a.similarity > 0.2)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 5);
        }
      }

      return suggestions;
    } catch (error) {
      console.error("Error generating document suggestions:", error);
      return { candidates: [], assets: [] };
    }
  }

  /**
   * Auto-populate form fields from extracted data
   */
  async autoPopulateForm(
    formType: "candidate" | "asset",
    extractedData: CandidateExtractionResult | AssetExtractionResult,
  ): Promise<Record<string, any>> {
    if (formType === "candidate") {
      const candidateData = extractedData as CandidateExtractionResult;
      return {
        full_name: candidateData.fullName,
        email: candidateData.email,
        phone: candidateData.phone,
        position_applied: candidateData.position,
        experience_years: candidateData.experience,
        education_level: candidateData.education,
        location: candidateData.location,
        salary_expectation: candidateData.salary,
        skills: candidateData.skills,
        notes: candidateData.summary,
      };
    }

    if (formType === "asset") {
      const assetData = extractedData as AssetExtractionResult;
      return {
        asset_name: assetData.assetName,
        // manufacturer: assetData.manufacturer,
        // model: assetData.model,
        // serial_number: assetData.serialNumber,
        notes: `Auto-extracted: ${JSON.stringify(assetData.specifications, null, 2)}`,
      };
    }

    return {};
  }

  // Private helper methods

  private fallbackClassification(
    content: string,
    filename?: string,
  ): DocumentClassificationResult {
    const lower = content.toLowerCase();
    const file = filename?.toLowerCase() || "";

    if (
      lower.includes("resume") ||
      lower.includes("cv") ||
      lower.includes("experience") ||
      file.includes("cv") ||
      file.includes("resume")
    ) {
      return {
        category: "resume",
        confidence: 0.7,
        suggestedTags: ["resume", "cv", "candidate"],
      };
    }

    if (lower.includes("cover letter") || lower.includes("application")) {
      return {
        category: "cover_letter",
        confidence: 0.6,
        suggestedTags: ["cover letter", "application"],
      };
    }

    if (
      lower.includes("manual") ||
      lower.includes("specification") ||
      lower.includes("user guide")
    ) {
      return {
        category: "manual",
        confidence: 0.6,
        suggestedTags: ["manual", "documentation"],
      };
    }

    if (lower.includes("certificate") || lower.includes("certification")) {
      return {
        category: "certificate",
        confidence: 0.6,
        suggestedTags: ["certificate", "qualification"],
      };
    }

    return { category: "other", confidence: 0.3, suggestedTags: ["document"] };
  }

  private fallbackCandidateExtraction(
    content: string,
  ): CandidateExtractionResult {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const phoneRegex =
      /(?:\+\d{1,3}\s?)?(?:\(\d{1,4}\)|\d{1,4})[\s.-]?\d{1,4}[\s.-]?\d{1,9}/;

    const email = content.match(emailRegex)?.[0];
    const phone = content.match(phoneRegex)?.[0];

    return {
      email,
      phone,
      skills: this.extractSkillsFromText(content),
    };
  }

  private fallbackAssetExtraction(content: string): AssetExtractionResult {
    const serialRegex = /(?:serial|s\/n|sn)[\s:]+([A-Z0-9-]+)/i;
    const modelRegex = /(?:model|part)[\s:]+([A-Z0-9-]+)/i;

    const serialNumber = content.match(serialRegex)?.[1];
    const model = content.match(modelRegex)?.[1];

    return {
      serialNumber,
      model,
    };
  }

  private extractSkillsFromText(text: string): string[] {
    const commonSkills = [
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "React",
      "Node.js",
      "SQL",
      "HTML",
      "CSS",
      "Git",
      "Docker",
      "AWS",
      "Azure",
      "MongoDB",
      "PostgreSQL",
    ];

    return commonSkills.filter((skill) =>
      text.toLowerCase().includes(skill.toLowerCase()),
    );
  }

  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.split(/\s+/));
    const words2 = new Set(text2.split(/\s+/));

    const intersection = new Set([...words1].filter((x) => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }
}

// Export singleton instance
export const aiDocumentService = new AIDocumentService();
