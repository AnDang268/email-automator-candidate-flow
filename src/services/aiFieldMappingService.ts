/**
 * 🤖 AI-Powered Field Mapping Service
 * Maps raw CV text to structured database fields with confidence scores
 */

import { AIConfigService } from "./aiConfigService";

export interface RawCVDocument {
  raw_text: string;
  filename: string;
  extraction_method: string;
  confidence: number;
}

export interface MappedCVData {
  // Basic Info
  full_name: string;
  email: string;
  phone: string;

  // Additional Info
  address?: string;
  linkedin_url?: string;
  gender?: string;

  // Extended Profile
  birthday?: string;
  nationality?: string;
  marital_status?: string;

  // Professional Info
  skills?: string;
  experience?: string;
  education?: string;
  career_objectives?: string;
  experience_years?: number;

  // Salary & Preferences
  salary_expectation_low?: number;
  salary_expectation_high?: number;
  preferred_location?: string;
  job_type?: string;

  // Metadata
  confidence_scores: Record<string, number>;
  mapping_method: "ai" | "regex" | "hybrid";
  timestamp: string;
}

export class AIFieldMappingService {
  /**
   * 🎯 Main Entry: Map raw text to structured fields using AI
   */
  static async mapFieldsFromRawText(
    rawDocument: RawCVDocument,
  ): Promise<MappedCVData> {
    console.log("🤖 Starting AI field mapping...");
    console.log(`📄 Raw text length: ${rawDocument.raw_text.length} chars`);

    // Check if AI provider is available with auto-migration
    let activeProvider = await AIConfigService.getActiveProvider();

    // If no active provider, try auto-migration from legacy configs
    if (!activeProvider) {
      console.warn(
        "⚠️ No active provider found, attempting legacy config migration...",
      );

      try {
        const { LegacyConfigConsolidation } = await import(
          "@/utils/legacyConfigConsolidation"
        );
        const migrationResult =
          await LegacyConfigConsolidation.autoConsolidateIfNeeded();

        if (migrationResult) {
          activeProvider = await AIConfigService.getActiveProvider();
        }
      } catch (migrationError) {
        console.warn("⚠️ Legacy config migration failed:", migrationError);
      }
    }

    if (activeProvider && activeProvider.enabled && activeProvider.apiKey) {
      console.log(
        `✅ AI available - using smart mapping with ${activeProvider.name}`,
      );
      return await this.aiSmartMapping(rawDocument);
    } else {
      console.log("⚠️ AI not available - using regex fallback");
      return await this.regexFallbackMapping(rawDocument);
    }
  }

  /**
   * 🧠 AI-Powered Smart Mapping (Primary Method)
   */
  private static async aiSmartMapping(
    rawDocument: RawCVDocument,
  ): Promise<MappedCVData> {
    const prompt = this.buildAIMappingPrompt(rawDocument.raw_text);

    try {
      // Get active provider (should be available since we checked earlier)
      const activeProvider = await AIConfigService.getActiveProvider();

      if (!activeProvider) {
        throw new Error("No active AI provider found");
      }

      console.log(
        `🤖 Using AI provider: ${activeProvider.provider} (${activeProvider.name})`,
      );

      // Build the AI request
      const aiResponse = await this.callAIProvider(activeProvider, prompt);

      // Parse AI response to structured data
      const mappedData = this.parseAIResponse(aiResponse);

      console.log("✅ AI mapping completed:", {
        name: mappedData.full_name,
        email: mappedData.email,
        avgConfidence: this.calculateAverageConfidence(
          mappedData.confidence_scores,
        ),
      });

      return mappedData;
    } catch (error) {
      console.error("❌ AI mapping failed:", error);
      console.log("🔄 Falling back to regex mapping");
      return await this.regexFallbackMapping(rawDocument);
    }
  }

  /**
   * 📝 Build AI Prompt for Field Extraction
   */
  private static buildAIMappingPrompt(rawText: string): string {
    return `You are a professional CV/Resume parser. Extract the following information from the CV text below.
Return the data in JSON format with confidence scores (0-1) for each field.

REQUIRED FIELDS:
- full_name: Full name of the candidate
- email: Email address
- phone: Phone number (Vietnamese format preferred: 0XXXXXXXXX)

OPTIONAL FIELDS:
- address: Full address
- linkedin_url: LinkedIn profile URL
- gender: Gender (Male/Female/Other)
- birthday: Date of birth (YYYY-MM-DD format)
- nationality: Nationality
- marital_status: Marital status
- skills: List of skills (comma-separated)
- experience: Work experience summary
- education: Education background
- career_objectives: Career goals/objectives
- experience_years: Years of experience (number)
- salary_expectation_low: Minimum salary expectation (number)
- salary_expectation_high: Maximum salary expectation (number)
- preferred_location: Preferred work location
- job_type: Job type preference (Full-time/Part-time/Contract/Freelance)

RULES:
1. If a field is not found in the text, return null for that field with confidence 0
2. For each field, provide a confidence score between 0 and 1
3. Be careful with Vietnamese diacritics (ă, â, đ, ê, ô, ơ, ư, etc.)
4. Extract email from personal info section, NOT from work history
5. Format phone numbers to Vietnamese standard (remove +84, use 0)
6. Parse dates to YYYY-MM-DD format
7. Extract salary as numbers only (remove currency symbols, commas)

RESPONSE FORMAT:
{
  "full_name": {"value": "string", "confidence": 0.95},
  "email": {"value": "string", "confidence": 0.90},
  "phone": {"value": "string", "confidence": 0.85},
  ... (all other fields)
}

CV TEXT:
${rawText.substring(0, 8000)}

${rawText.length > 8000 ? "\n\n[Text truncated for token limit. Focus on personal info section at the beginning.]" : ""}

Return only the JSON object, no additional text.`;
  }

  /**
   * 🔌 Call AI Provider API
   */
  private static async callAIProvider(
    provider: any,
    prompt: string,
  ): Promise<string> {
    console.log(
      `📡 Calling AI provider: ${provider.provider} (${provider.name})`,
    );

    try {
      // Route to appropriate AI provider
      switch (provider.provider) {
        case "google":
          return await this.callGeminiAPI(provider, prompt);

        case "openai":
          return await this.callOpenAIAPI(provider, prompt);

        case "anthropic":
          return await this.callClaudeAPI(provider, prompt);

        default:
          throw new Error(`Unsupported AI provider: ${provider.provider}`);
      }
    } catch (error) {
      console.error(`❌ AI provider ${provider.provider} failed:`, error);
      throw error;
    }
  }

  /**
   * 🤖 Call Google Gemini API
   */
  private static async callGeminiAPI(
    provider: any,
    prompt: string,
  ): Promise<string> {
    const apiKey = provider.apiKey;
    const model = provider.model || "gemini-2.5-flash";

    if (!apiKey) {
      throw new Error("Gemini API key not configured");
    }

    console.log(`🤖 Calling Gemini API with model: ${model}`);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1, // Low temperature for consistent extraction
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 4096, // Increased to handle full CV responses
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Gemini API error: ${error.error?.message || response.statusText}`,
      );
    }

    const data = await response.json();

    if (!data.candidates || !data.candidates[0]?.content?.parts[0]?.text) {
      throw new Error("Invalid response from Gemini API");
    }

    const generatedText = data.candidates[0].content.parts[0].text;
    console.log(
      `✅ Gemini response received (${data.usageMetadata?.totalTokenCount || 0} tokens)`,
    );

    return generatedText;
  }

  /**
   * 🤖 Call OpenAI API (TODO)
   */
  private static async callOpenAIAPI(
    _provider: any,
    _prompt: string,
  ): Promise<string> {
    // TODO: Implement OpenAI API call
    // import OpenAI from 'openai';
    // const openai = new OpenAI({ apiKey: provider.apiKey });
    // const response = await openai.chat.completions.create({...});

    throw new Error("OpenAI integration not yet implemented");
  }

  /**
   * 🤖 Call Anthropic Claude API (TODO)
   */
  private static async callClaudeAPI(
    _provider: any,
    _prompt: string,
  ): Promise<string> {
    // TODO: Implement Claude API call
    // import Anthropic from '@anthropic-ai/sdk';
    // const anthropic = new Anthropic({ apiKey: provider.apiKey });
    // const response = await anthropic.messages.create({...});

    throw new Error("Claude integration not yet implemented");
  }

  /**
   * 📊 Parse AI Response to Structured Data
   */
  private static parseAIResponse(aiResponse: string): MappedCVData {
    try {
      const parsed = JSON.parse(aiResponse);

      // Extract values and confidence scores
      const data: Partial<MappedCVData> = {};
      const confidenceScores: Record<string, number> = {};

      for (const [key, fieldData] of Object.entries(parsed)) {
        const field = fieldData as { value: any; confidence: number };
        if (field && typeof field === "object" && "value" in field) {
          data[key as keyof MappedCVData] = field.value;
          confidenceScores[key] = field.confidence || 0;
        }
      }

      return {
        ...data,
        confidence_scores: confidenceScores,
        mapping_method: "ai",
        timestamp: new Date().toISOString(),
      } as MappedCVData;
    } catch (error) {
      console.error("❌ Failed to parse AI response:", error);
      throw error;
    }
  }

  /**
   * 🔧 Regex Fallback Mapping (When AI Not Available)
   */
  private static async regexFallbackMapping(
    rawDocument: RawCVDocument,
  ): Promise<MappedCVData> {
    console.log("📝 Using regex-based extraction...");

    const text = rawDocument.raw_text;

    // Use existing extractors
    const { VietnameseCVExtractor } = await import("./vietnameseCVExtractor");

    const extracted = VietnameseCVExtractor.extractCandidateInfo(
      text,
      rawDocument.filename,
    );

    if (!extracted) {
      throw new Error("Failed to extract candidate info with regex");
    }

    // Convert to MappedCVData format with confidence scores
    return {
      full_name: extracted.full_name,
      email: extracted.email,
      phone: extracted.phone,
      address: extracted.address,
      linkedin_url: extracted.linkedin_url,
      gender: extracted.gender,
      skills: extracted.skills,
      experience: extracted.experience,
      education: extracted.education,

      // Confidence scores for regex-based extraction
      confidence_scores: {
        full_name:
          extracted.full_name && extracted.full_name !== "Unknown Candidate"
            ? 0.7
            : 0.1,
        email: this.validateEmail(extracted.email) ? 0.9 : 0.1,
        phone: extracted.phone ? 0.7 : 0.1,
        address: extracted.address ? 0.5 : 0,
        linkedin_url: extracted.linkedin_url ? 0.8 : 0,
        gender: extracted.gender ? 0.6 : 0,
        skills: extracted.skills ? 0.5 : 0,
        experience: extracted.experience ? 0.5 : 0,
        education: extracted.education ? 0.5 : 0,
      },

      mapping_method: "regex",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 🔄 Hybrid Mapping (AI + Regex Validation)
   */
  static async hybridMapping(
    rawDocument: RawCVDocument,
  ): Promise<MappedCVData> {
    console.log("🔄 Using hybrid mapping (AI + Regex validation)...");

    try {
      // First try AI mapping
      const aiResult = await this.aiSmartMapping(rawDocument);

      // Then validate critical fields with regex
      const regexResult = await this.regexFallbackMapping(rawDocument);

      // Merge results, preferring higher confidence scores
      return this.mergeResults(aiResult, regexResult);
    } catch (error) {
      console.error("❌ Hybrid mapping failed:", error);
      // Fall back to regex only
      return await this.regexFallbackMapping(rawDocument);
    }
  }

  /**
   * 🔗 Merge AI and Regex Results
   */
  private static mergeResults(
    aiResult: MappedCVData,
    regexResult: MappedCVData,
  ): MappedCVData {
    const merged: Partial<MappedCVData> = {};
    const confidenceScores: Record<string, number> = {};

    // List of fields to merge
    const fields: Array<keyof MappedCVData> = [
      "full_name",
      "email",
      "phone",
      "address",
      "linkedin_url",
      "gender",
      "birthday",
      "nationality",
      "marital_status",
      "skills",
      "experience",
      "education",
      "career_objectives",
      "experience_years",
      "salary_expectation_low",
      "salary_expectation_high",
      "preferred_location",
      "job_type",
    ];

    for (const field of fields) {
      const aiConfidence = aiResult.confidence_scores[field] || 0;
      const regexConfidence = regexResult.confidence_scores[field] || 0;

      // Use the result with higher confidence
      if (aiConfidence >= regexConfidence) {
        merged[field] = aiResult[field] as any;
        confidenceScores[field] = aiConfidence;
      } else {
        merged[field] = regexResult[field] as any;
        confidenceScores[field] = regexConfidence;
      }
    }

    return {
      ...merged,
      confidence_scores: confidenceScores,
      mapping_method: "hybrid",
      timestamp: new Date().toISOString(),
    } as MappedCVData;
  }

  /**
   * 📊 Calculate Average Confidence
   */
  private static calculateAverageConfidence(
    scores: Record<string, number>,
  ): number {
    const values = Object.values(scores).filter((v) => v > 0);
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  /**
   * ✅ Validate Email Format
   */
  private static validateEmail(email: string): boolean {
    if (!email) return false;
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  }

  /**
   * 🔄 Re-map Existing Candidates (Batch Processing)
   */
  static async remapExistingCandidates(_candidateIds?: string[]): Promise<{
    success: number;
    failed: number;
    results: Array<{
      id: string;
      status: "success" | "failed";
      error?: string;
    }>;
  }> {
    console.log("🔄 Starting batch re-mapping of candidates...");

    // TODO: Implement batch processing
    // 1. Fetch candidates with raw_text from database
    // 2. Re-map each candidate using AI
    // 3. Update database with new mapped data
    // 4. Keep audit trail of changes

    throw new Error("Batch re-mapping not yet implemented");
  }
}
