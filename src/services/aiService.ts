import { AIConfigService } from "./aiConfigService";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { proxiedAIService } from "./proxiedAIService";

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface AICandidateData {
  email: string;
  full_name: string;
  phone: string;
  linkedin_url?: string;
  gender?: string;
  address?: string;
  cv_url?: string;
  source?: string;
}

export interface AIProfileData {
  birthday?: string;
  marital_status?: string;
  nationality?: string;
  salary_expectation_low?: number;
  salary_expectation_high?: number;
  experience_years?: number;
  career_level?: string;
  job_type?: string;
  preferred_location?: string;
  preferred_industries?: string;
  career_objectives?: string;
  language_skills?: Record<string, unknown>;
  certs?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
}

export interface AIExtractionResult {
  candidates: AICandidateData;
  candidate_profiles: AIProfileData;
  ai_confidence: number;
  extractedText: string;
  processingMethod?: string;
}

// ============================================
// BACKWARD COMPATIBILITY - Legacy Type Aliases
// ============================================

/** @deprecated Use AICandidateData instead */
export type GeminiCandidateData = AICandidateData;

/** @deprecated Use AIProfileData instead */
export type GeminiProfileData = AIProfileData;

/** @deprecated Use AIExtractionResult instead */
export type GeminiExtractionResult = AIExtractionResult;

// ============================================
// AI SERVICE - Multi-Provider Support
// ============================================

/**
 * AI Service for CV Data Extraction
 * Supports multiple AI providers: Gemini (default), OpenAI, Claude
 * Based on successful N8N workflow approach
 * Separate from client-side parser for optional AI processing
 */
export class AIService {
  /**
   * Extract structured data using configured AI provider
   * Supports: Gemini (default), OpenAI, Claude
   */
  static async extractStructuredData(
    extractedText: string,
  ): Promise<AIExtractionResult> {
    try {
      console.log("🚀 Starting AI extraction process...");

      // PRIORITY 1: Try proxied AI service (CORS-free)
      try {
        console.log("🔄 Attempting CORS-free proxied AI extraction...");
        const proxiedResult = await proxiedAIService.extractCVData(
          extractedText,
          "gemini",
        );

        if (proxiedResult.success && proxiedResult.data) {
          console.log("✅ Proxied AI extraction successful!");
          return proxiedResult.data;
        }
      } catch (proxiedError) {
        console.warn(
          "⚠️ Proxied AI service failed, falling back to direct API:",
          proxiedError,
        );
      }

      // PRIORITY 2: Fallback to direct API calls (may have CORS issues)
      console.log("🔄 Falling back to direct AI provider calls...");

      // Get active AI provider from configuration
      const provider = await AIConfigService.getActiveProvider();

      if (provider) {
        console.log(
          `🤖 Using AI provider: ${provider.provider} (${provider.model})`,
        );

        switch (provider.provider) {
          case "google":
            return this.extractWithGemini(extractedText);
          case "openai":
            return this.extractWithOpenAI(extractedText);
          case "anthropic":
            return this.extractWithClaude(extractedText);
          default:
            console.warn(
              `⚠️ Unknown provider: ${provider.provider}, falling back to Gemini`,
            );
            return this.extractWithGemini(extractedText);
        }
      }

      // Fallback to Gemini if no provider configured
      console.log("🤖 No active provider found, using default Gemini");
      return this.extractWithGemini(extractedText);
    } catch (error) {
      console.error("AI extraction failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(`AI processing failed: ${errorMessage}`);
    }
  }

  /**
   * Extract data using Gemini AI (Google)
   */
  private static async extractWithGemini(
    extractedText: string,
  ): Promise<AIExtractionResult> {
    try {
      console.log(`🤖 Calling Gemini AI for structured extraction...`);

      // Get active provider configuration with auto-migration
      let activeProvider = await AIConfigService.getActiveProvider();
      let config;

      // If no active provider, try auto-migration from legacy configs
      if (!activeProvider) {
        console.warn(
          "⚠️ No active provider found, attempting legacy config migration...",
        );

        try {
          // Import migration utility dynamically to avoid circular dependencies
          const { LegacyConfigConsolidation } = await import(
            "@/utils/legacyConfigConsolidation"
          );
          const migrationResult =
            await LegacyConfigConsolidation.autoConsolidateIfNeeded();

          if (migrationResult) {
            // Retry getting active provider after migration
            activeProvider = await AIConfigService.getActiveProvider();
            if (activeProvider) {
              console.log(
                "✅ Successfully migrated legacy config to modern provider",
              );
            }
          }
        } catch (migrationError) {
          console.warn("⚠️ Legacy config migration failed:", migrationError);
        }
      }

      if (!activeProvider) {
        throw new Error(
          "No AI provider configured. Please configure AI providers in System Admin → AI/ML Configuration.",
        );
      }

      // Use active provider
      if (!activeProvider.apiKey) {
        throw new Error(
          "AI provider API key not configured. Please add API key in AI Provider Management.",
        );
      }

      console.log(
        `✅ Using active provider: ${activeProvider.name} (${activeProvider.model})`,
      );

      // Build config from active provider
      let providerEndpoint = (activeProvider as any).endpoint;

      // Fix: Remove duplicate /v1 or /v1beta if exists
      if (providerEndpoint && typeof providerEndpoint === "string") {
        // Clean up any duplicate paths like /v1/v1beta
        providerEndpoint = providerEndpoint
          .replace(/\/v1\/v1beta/, "/v1beta")
          .replace(/\/v1beta\/v1beta/, "/v1beta")
          .trim();
      }

      // Validate endpoint has model and :generateContent
      let finalEndpoint: string;
      if (providerEndpoint && providerEndpoint !== "") {
        // Check if endpoint already has model name and :generateContent
        const hasModelName = providerEndpoint.includes(activeProvider.model);
        const hasGenerateContent =
          providerEndpoint.includes(":generateContent");

        if (!hasModelName || !hasGenerateContent) {
          // Endpoint is incomplete, rebuild it
          console.warn(
            `⚠️ Endpoint incomplete (hasModel: ${hasModelName}, hasGenerate: ${hasGenerateContent}), rebuilding...`,
          );
          finalEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${activeProvider.model}:generateContent`;
        } else {
          finalEndpoint = providerEndpoint;
        }
      } else {
        // No endpoint provided, use default template
        finalEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${activeProvider.model}:generateContent`;
      }

      console.log(
        `🔧 Provider endpoint (raw): ${(activeProvider as any).endpoint}`,
      );
      console.log(`🔧 Provider endpoint (cleaned): ${providerEndpoint}`);
      console.log(`🔧 Final endpoint: ${finalEndpoint}`);

      config = {
        enabled: true,
        apiKey: activeProvider.apiKey,
        endpoint: finalEndpoint,
        model: activeProvider.model,
        temperature: (activeProvider as any).temperature || 0.7,
        maxTokens: (activeProvider as any).maxTokens || 8192,
        timeout: 30000,
      };

      // Clean text like N8N workflow with Unicode sanitization
      const cleanedText = UnicodeSanitizer.sanitizeForJSON(extractedText)
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .replace(/\s{3,}/g, " ")
        .trim();

      console.log(`📊 Cleaned text length: ${cleanedText.length}`);
      console.log(
        `📝 Cleaned text preview: ${cleanedText.substring(0, 200)}...`,
      );

      if (cleanedText.length < 30) {
        throw new Error(
          `Extracted text too short: ${cleanedText.length} chars (minimum 30)`,
        );
      }

      const geminiPayload = {
        contents: [
          {
            parts: [
              {
                text: `🤖 EXTRACT CV DATA - STRICT RULES

⚠️ CRITICAL RULES - READ CAREFULLY:

1. **CANDIDATE NAME (full_name):**
   - ✅ Extract: Name in HEADER (first 3-5 lines)
   - ✅ After labels: "Họ tên:", "Full Name:", "Name:"
   - ❌ SKIP these keywords (JOB TITLES & POSITIONS):
     * Vietnamese: CT., GĐ., TGĐ., Chủ tịch, Giám đốc, Trưởng phòng, TP., Phó, Kế toán, Kiểm toán, Kế Toán Kiểm Toán, Chuyên viên, Nhân viên
     * English: CEO, CFO, CTO, COO, Director, Manager, Chairman, VP, President, Accountant, Auditor, Staff, Employee, Officer, Specialist, Coordinator
     * Positions: "Ứng tuyển vị trí:", "Position:", "Applying for:", "Chức danh:", "Title:", "Role:"
     * Educational: "Chuyên ngành:", "Major:", "Ngành:", "Degree:", "Cử nhân", "Thạc sĩ", "Bachelor", "Master"
   - ❌ DO NOT extract names from:
     * "Contact Information" section (may be HR/Manager)
     * "References" section
     * "Work History" (previous boss names)

   ✅ EXAMPLE 1 (CORRECT):
   CV: "CHÂU VĂN LÊN\\nEmail: cv@mail.com\\nLiên hệ: CT. Nguyễn Văn Anh"
   → Extract: "Châu Văn Lên" (NOT "Nguyễn Văn Anh" - has CT.)

   ✅ EXAMPLE 2 (CORRECT):
   CV: "GĐ. Trần Văn B\\n---\\nỨng viên: Nguyễn Thị C"
   → Extract: "Nguyễn Thị C" (NOT "Trần Văn B" - has GĐ.)

2. **EMAIL & PHONE:**
   - Must be valid format
   - Phone: Vietnamese format (+84 or 0)
   - Email: valid @ domain

3. **WORK EXPERIENCE & SKILLS:**
   - current_position: Latest job title from work history
   - current_company: Latest employer from work history
   - experience_years: Calculate from work history dates
   - skills: Extract ALL skills mentioned (technical + soft skills combined as comma-separated string)
   - technical_skills: Group by category (e.g., {"Programming": ["Python", "Java"], "Tools": ["Git", "Docker"]})
   - soft_skills: Extract soft skills (e.g., ["teamwork", "communication", "leadership"])
   - work_history: All previous jobs with company, position, dates, description
   - achievements: Notable accomplishments, awards, projects

4. **EDUCATION & CERTIFICATIONS:**
   - education: All degrees with degree, major, school, graduation year
   - certs: All certifications with name, issuer, year

5. **CAREER INFORMATION:**
   - suggested_position: Position candidate is applying for (from "Ứng tuyển vị trí:", "Position:", "Applying for:")
   - department: Department if mentioned
   - career_objectives: Career goals/objectives section
   - availability_date: When candidate can start (from "Ngày có thể bắt đầu:", "Available from:")

6. **DO NOT INVENT DATA:**
   - If field not found → use null
   - Do not guess or create fake information
   - Only extract what is EXPLICITLY in CV

7. **RETURN FORMAT:**
   Return ONLY valid JSON object (no markdown, no \`\`\`json blocks):

{
  "candidates": {
    "email": "string",
    "full_name": "string",
    "phone": "string",
    "linkedin_url": "string or null",
    "gender": "male or female",
    "address": "string",
    "suggested_position": "string or null",
    "department": "string or null"
  },
  "candidate_profiles": {
    "birthday": "YYYY-MM-DD format or null",
    "marital_status": "string or null",
    "nationality": "string (default: Vietnamese)",
    "salary_expectation_low": "number or null",
    "salary_expectation_high": "number or null",
    "experience_years": "number or null",
    "career_level": "entry_level/junior/mid_level/senior/manager/director/executive or null",
    "job_type": "full_time/part_time/contract/freelance or null",
    "preferred_location": "string or null",
    "preferred_industries": "string or null",
    "career_objectives": "string or null",
    "skills": "string (comma-separated skills) or null",
    "cv_summary": "string (brief summary of candidate background) or null",
    "current_position": "string (current job title) or null",
    "current_company": "string (current employer) or null",
    "availability_date": "YYYY-MM-DD format or null",
    "achievements": "string (notable achievements) or null",
    "language_skills": {"language": "level"} or {},
    "certs": [{"name": "cert name", "issuer": "org", "year": 2024}] or [],
    "education": [{"degree": "Bachelor", "major": "CS", "school": "University", "year": 2020}] or [],
    "work_history": [{"company": "ABC", "position": "Developer", "from": "2020-01", "to": "2023-12", "description": "..."}] or [],
    "technical_skills": {"category": ["skill1", "skill2"]} or {},
    "soft_skills": ["skill1", "skill2"] or [],
    "professional_references": [{"name": "...", "position": "...", "company": "...", "phone": "..."}] or []
  }
}

---

📄 CV TEXT:
${cleanedText.substring(0, 15000)}
${cleanedText.length > 15000 ? `\n⚠️ [CV truncated. Total: ${cleanedText.length} chars]` : ""}

Remember: Extract ONLY what exists in CV. DO NOT invent data!`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: config.temperature,
          maxOutputTokens: config.maxTokens,
        },
      };

      console.log("✅ Gemini payload prepared successfully");

      // Make API call to Gemini using user configuration
      const response = await fetch(`${config.endpoint}?key=${config.apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(geminiPayload),
        signal: AbortSignal.timeout(config.timeout),
      });

      if (!response.ok) {
        throw new Error(
          `Gemini API error: ${response.status} ${response.statusText}`,
        );
      }

      const data = await response.json();

      if (!data.candidates || !data.candidates[0]) {
        throw new Error("Invalid Gemini response structure");
      }

      // Process response like N8N workflow with Unicode handling
      const aiText = data.candidates[0].content.parts[0].text;

      let cleanedResponse = UnicodeSanitizer.sanitizeForJSON(aiText)
        .replace(/```json\n?/gi, "")
        .replace(/```\n?/gi, "")
        .trim();

      const firstBrace = cleanedResponse.indexOf("{");
      const lastBrace = cleanedResponse.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("No valid JSON found in AI response");
      }

      cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);

      // Sanitize JSON before parsing to prevent Unicode errors
      const safeCleaned = UnicodeSanitizer.sanitizeForJSON(cleanedResponse);
      const parsedData = JSON.parse(safeCleaned);

      if (!parsedData.candidates || !parsedData.candidate_profiles) {
        throw new Error("Missing required sections in parsed data");
      }

      // Process and clean data like N8N workflow with Unicode sanitization
      const extractedName = UnicodeSanitizer.sanitizeForJSON(
        parsedData.candidates.full_name || "",
      ).trim();

      // ⭐ CRITICAL VALIDATION: Reject job titles extracted as names
      const nameValidation = this.validateCandidateName(extractedName);
      if (!nameValidation.isValid) {
        console.error(`❌ AI extracted invalid name: "${extractedName}"`);
        console.error(`❌ Validation errors:`, nameValidation.errors);
        throw new Error(
          `Invalid name extracted by AI: "${extractedName}". ${nameValidation.errors.join(", ")}`,
        );
      }

      console.log(`✅ AI name validation passed: "${extractedName}"`);

      const candidatesData: AICandidateData = {
        email: UnicodeSanitizer.sanitizeForJSON(
          parsedData.candidates.email || "",
        )
          .toLowerCase()
          .trim(),
        full_name: extractedName,
        phone: (parsedData.candidates.phone || "").replace(/[^\d+\-\s()]/g, ""),
        gender: ["female", "nữ"].includes(
          (parsedData.candidates.gender || "").toLowerCase(),
        )
          ? "female"
          : "male",
        linkedin_url: parsedData.candidates.linkedin_url || null,
        address:
          UnicodeSanitizer.sanitizeForJSON(
            parsedData.candidates.address || "",
          ).trim() || undefined,
      };

      const profileData: AIProfileData = {
        birthday: parsedData.candidate_profiles.birthday || null,
        marital_status:
          UnicodeSanitizer.sanitizeForJSON(
            parsedData.candidate_profiles.marital_status || "",
          ).trim() || undefined,
        nationality: UnicodeSanitizer.sanitizeForJSON(
          parsedData.candidate_profiles.nationality || "Vietnamese",
        ),
        salary_expectation_low:
          parseInt(parsedData.candidate_profiles.salary_expectation_low) ||
          undefined,
        salary_expectation_high:
          parseInt(parsedData.candidate_profiles.salary_expectation_high) ||
          undefined,
        experience_years:
          parseInt(parsedData.candidate_profiles.experience_years) || 0,
        career_level: parsedData.candidate_profiles.career_level || "mid_level",
        job_type: parsedData.candidate_profiles.job_type || "full_time",
        preferred_location:
          UnicodeSanitizer.sanitizeForJSON(
            parsedData.candidate_profiles.preferred_location || "",
          ).trim() || undefined,
        preferred_industries:
          UnicodeSanitizer.sanitizeForJSON(
            parsedData.candidate_profiles.preferred_industries || "",
          ).trim() || undefined,
        career_objectives:
          UnicodeSanitizer.sanitizeForJSON(
            parsedData.candidate_profiles.career_objectives || "",
          ).trim() || undefined,
        language_skills: parsedData.candidate_profiles.language_skills || {},
        certs: parsedData.candidate_profiles.certs || [],
        education: parsedData.candidate_profiles.education || [],
      };

      // Calculate confidence like N8N workflow
      let confidence = 0.4;
      if (candidatesData.email && candidatesData.email.includes("@"))
        confidence += 0.25;
      if (candidatesData.full_name && candidatesData.full_name.length > 3)
        confidence += 0.2;
      if (candidatesData.phone && candidatesData.phone.length >= 10)
        confidence += 0.15;
      confidence = Math.min(1.0, confidence);

      console.log(
        `✅ Gemini AI extraction successful with confidence: ${Math.round(confidence * 100)}%`,
      );
      console.log("📋 Extracted data:", {
        name: candidatesData.full_name,
        email: candidatesData.email,
        phone: candidatesData.phone,
        experience: profileData.experience_years,
        career_level: profileData.career_level,
      });

      return {
        candidates: candidatesData,
        candidate_profiles: profileData,
        ai_confidence: confidence,
        extractedText: UnicodeSanitizer.sanitizeExtractedText(cleanedText),
      };
    } catch (error) {
      console.error("Gemini AI extraction failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Gemini AI processing failed: ${errorMessage}`);
    }
  }

  /**
   * Extract data using OpenAI (TODO: Implement)
   */
  private static async extractWithOpenAI(
    _extractedText: string,
  ): Promise<AIExtractionResult> {
    // TODO: Implement OpenAI extraction
    console.error("⚠️ OpenAI provider not yet implemented");
    throw new Error(
      "OpenAI provider not yet implemented. Please use Gemini or Claude.",
    );
  }

  /**
   * Extract data using Claude/Anthropic (TODO: Implement)
   */
  private static async extractWithClaude(
    _extractedText: string,
  ): Promise<AIExtractionResult> {
    // TODO: Implement Claude extraction
    console.error("⚠️ Anthropic (Claude) provider not yet implemented");
    throw new Error(
      "Anthropic (Claude) provider not yet implemented. Please use Gemini.",
    );
  }

  /**
   * Process PDF file with AI extraction and OCR progress callbacks
   */
  static async processPDFWithAI(
    file: File,
    options?: {
      onOCRProgress?: (
        progress: number,
        stage: string,
        confidence?: number,
      ) => void;
      enhancedText?: string; // Pre-extracted text from enhanced extraction
    },
  ): Promise<AIExtractionResult> {
    try {
      console.log(`🤖 AI PDF processing: ${file.name}`);

      // Create OCR progress handler
      const handleOCRProgress = (
        progress: number,
        stage: string,
        confidence?: number,
      ) => {
        console.log(
          `📊 OCR Progress: ${progress}% - ${stage}${confidence ? ` (confidence: ${Math.round(confidence * 100)}%)` : ""}`,
        );
        options?.onOCRProgress?.(progress, stage, confidence);
      };

      // First extract text using enhanced client-side parser with OCR support
      const { ClientSidePDFParser } = await import("./clientSidePDFParser");

      // Check if enhanced text is provided
      let extractedText: string;
      let processingMethod = "text-based";

      if (options?.enhancedText && options.enhancedText.length > 50) {
        console.log(
          "🚀 Using pre-extracted enhanced text from enhanced PDF extraction",
        );
        extractedText = options.enhancedText;
        processingMethod = "enhanced-extraction";

        if (options?.onOCRProgress) {
          handleOCRProgress(40, "Using enhanced extracted text");
        }
      } else {
        // Fallback to standard extraction
        try {
          // Try enhanced processing first (includes automatic OCR detection)
          if (options?.onOCRProgress) {
            handleOCRProgress(5, "Starting text extraction...");
          }

          const candidateData =
            await ClientSidePDFParser.processEnhancedPDFFile(file);
          extractedText = candidateData.extractedText;

          // Check if OCR was used based on the extracted text
          if (extractedText.includes("[Processing Method: OCR]")) {
            processingMethod = "OCR";
            if (options?.onOCRProgress) {
              handleOCRProgress(60, "OCR processing completed");
            }
          } else {
            if (options?.onOCRProgress) {
              handleOCRProgress(30, "Text extraction completed");
            }
          }
        } catch (enhancedError) {
          console.warn(
            "⚠️ Enhanced processing failed, falling back to basic extraction:",
            enhancedError,
          );

          if (options?.onOCRProgress) {
            handleOCRProgress(15, "Enhanced processing failed, using fallback");
          }

          extractedText = await ClientSidePDFParser.extractTextFromPDF(file);
        }
      }

      if (!extractedText || extractedText.length < 30) {
        throw new Error(
          "Could not extract meaningful text from PDF for AI processing",
        );
      }

      if (options?.onOCRProgress) {
        handleOCRProgress(70, "Starting AI processing...");
      }

      // Then process with AI (provider-agnostic)
      const aiResult = await this.extractStructuredData(extractedText);

      if (options?.onOCRProgress) {
        handleOCRProgress(100, `AI processing completed (${processingMethod})`);
      }

      // Add processing method information to the result
      const enhancedResult = {
        ...aiResult,
        extractedText: extractedText,
        processingMethod,
      };

      console.log(
        `✅ AI PDF processing completed using ${processingMethod} method`,
      );
      return enhancedResult;
    } catch (error) {
      console.error("AI PDF processing failed:", error);

      if (options?.onOCRProgress) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        options.onOCRProgress(0, `Processing failed: ${errorMessage}`);
      }

      throw error;
    }
  }

  /**
   * Process general text with AI for ShareLink content structuring
   */
  async processText(
    prompt: string,
  ): Promise<{ success: boolean; data?: string; error?: string }> {
    try {
      console.log(`🤖 Processing text with AI...`);

      // Get active provider configuration with auto-migration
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

      if (!activeProvider) {
        throw new Error(
          "No AI provider configured. Please configure AI providers in System Admin → AI/ML Configuration.",
        );
      }

      if (!activeProvider.apiKey) {
        throw new Error(
          "AI provider API key not configured. Please add API key in AI Provider Management.",
        );
      }

      // Build config from active provider
      const config = {
        enabled: activeProvider.enabled,
        apiKey: activeProvider.apiKey,
        endpoint:
          activeProvider.endpoint ||
          "https://generativelanguage.googleapis.com/v1beta/models",
        model: activeProvider.model,
        temperature: activeProvider.temperature || 0.1,
        maxTokens: activeProvider.maxTokens || 2048,
        timeout: 30000,
      };

      // Clean prompt
      const cleanedPrompt = UnicodeSanitizer.sanitizeForJSON(prompt)
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .replace(/\s{3,}/g, " ")
        .trim();

      console.log(`📊 Prompt length: ${cleanedPrompt.length}`);

      if (cleanedPrompt.length < 10) {
        throw new Error(
          `Prompt too short: ${cleanedPrompt.length} chars (minimum 10)`,
        );
      }

      const geminiPayload = {
        contents: [
          {
            parts: [
              {
                text: cleanedPrompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 2048,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      };

      console.log("📤 Sending request to AI provider...");
      console.log(`🔗 Endpoint: ${config.endpoint}`);
      console.log(`🤖 Model: ${config.model}`);

      const response = await fetch(`${config.endpoint}?key=${config.apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(geminiPayload),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error("AI API Error:", {
          status: response.status,
          statusText: response.statusText,
          body: errorBody.substring(0, 500),
        });
        throw new Error(
          `AI API error ${response.status}: ${response.statusText}`,
        );
      }

      const data = await response.json();
      console.log("📥 Received response from AI provider");

      if (!data.candidates || data.candidates.length === 0) {
        console.error("No candidates in AI response:", data);
        throw new Error("No response generated by AI");
      }

      const candidate = data.candidates[0];
      if (
        !candidate.content ||
        !candidate.content.parts ||
        candidate.content.parts.length === 0
      ) {
        console.error("Invalid candidate structure:", candidate);
        throw new Error("Invalid response structure from AI");
      }

      const responseText = candidate.content.parts[0].text;
      console.log("✅ Text processing completed successfully");

      return {
        success: true,
        data: responseText,
      };
    } catch (error) {
      console.error("AI text processing failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * 🆕 VALIDATE CANDIDATE NAME - Check for role keywords and invalid patterns
   */
  private static validateCandidateName(name: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!name || name.length < 3) {
      errors.push("Name is too short (minimum 3 characters)");
      return { isValid: false, errors };
    }

    // ✅ Check for role keywords (Vietnamese + English)
    const roleKeywords = [
      "CT.",
      "GĐ.",
      "TGĐ",
      "TP.",
      "Phó",
      "Chủ tịch",
      "Chủ Tịch",
      "Giám đốc",
      "Giám Đốc",
      "Tổng Giám đốc",
      "Trưởng phòng",
      "Trưởng Phòng",
      "Phó Giám đốc",
      "Kế toán",
      "Kế Toán",
      "Kiểm toán",
      "Kiểm Toán",
      "Kế toán trưởng",
      "Kế Toán Trưởng",
      "Kế Toán Kiểm Toán",
      "Kế toán kiểm toán",
      "Nhân viên",
      "Chuyên viên",
      "Trợ lý",
      "Thư ký",
      "Giám sát",
      "Quản lý",
      "CEO",
      "CFO",
      "CTO",
      "COO",
      "CMO",
      "Director",
      "Manager",
      "Chairman",
      "President",
      "Vice President",
      "VP",
      "Head of",
      "Lead",
      "Senior Manager",
      "Accountant",
      "Auditor",
      "Account Manager",
      "HR Manager",
      "Recruiter",
      "Assistant",
      "Secretary",
      "Supervisor",
    ];

    for (const keyword of roleKeywords) {
      if (name.includes(keyword)) {
        errors.push(
          `🚨 Name contains role keyword: "${keyword}" - This is NOT the candidate name!`,
        );
        return { isValid: false, errors };
      }
    }

    // ✅ Check for invalid characters (numbers, special chars)
    if (/[\d@#$%^&*()_+=[\]{};:"\\|<>?/]/.test(name)) {
      errors.push(
        "Name contains invalid characters (numbers or special symbols)",
      );
      return { isValid: false, errors };
    }

    // ✅ Check word count (Vietnamese names: 2-5 words)
    const words = name.trim().split(/\s+/);
    if (words.length < 2) {
      errors.push("Name must have at least 2 words (e.g., 'Nguyễn Văn A')");
      return { isValid: false, errors };
    }
    if (words.length > 5) {
      errors.push(
        `Name has too many words (${words.length}). Expected 2-5 words.`,
      );
      return { isValid: false, errors };
    }

    // ✅ Check for common garbage patterns
    const garbagePatterns = [
      /^(CV|CURRICULUM|RESUME|APPLICATION)/i,
      /^(ỨNG TUYỂN|HỒ SƠ)/i,
      /^(CONTACT|LIÊN HỆ|THÔNG TIN)/i,
    ];

    for (const pattern of garbagePatterns) {
      if (pattern.test(name)) {
        errors.push(`Name contains garbage pattern: "${name}"`);
        return { isValid: false, errors };
      }
    }

    return { isValid: true, errors: [] };
  }

  /**
   * 🆕 VALIDATE EMAIL FORMAT
   */
  private static validateEmail(email: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!email || !email.includes("@")) {
      errors.push("Email is missing or invalid format");
      return { isValid: false, errors };
    }

    // Basic email validation
    const emailRegex = /^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      errors.push(`Email format is invalid: "${email}"`);
      return { isValid: false, errors };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * 🆕 VALIDATE PHONE NUMBER
   */
  private static validatePhone(phone: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!phone || phone.length < 8) {
      errors.push("Phone number is too short (minimum 8 digits)");
      return { isValid: false, errors };
    }

    // Remove formatting
    const digitsOnly = phone.replace(/[^\d]/g, "");
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      errors.push(`Phone has invalid length: ${digitsOnly.length} digits`);
      return { isValid: false, errors };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * ✅ ENHANCED: Validate AI extraction quality with role keyword check
   */
  static validateAIExtraction(result: AIExtractionResult): {
    isValid: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    // ✅ NEW: Validate name with role keyword check
    const nameValidation = this.validateCandidateName(
      result.candidates.full_name,
    );
    if (!nameValidation.isValid) {
      issues.push(...nameValidation.errors);
    }

    // ✅ NEW: Validate email with proper format check
    const emailValidation = this.validateEmail(result.candidates.email);
    if (!emailValidation.isValid) {
      issues.push(...emailValidation.errors);
    }

    // ✅ NEW: Validate phone with proper format check
    const phoneValidation = this.validatePhone(result.candidates.phone);
    if (!phoneValidation.isValid) {
      issues.push(...phoneValidation.errors);
    }

    if (result.ai_confidence < 0.6) {
      issues.push(
        `Low AI confidence: ${Math.round(result.ai_confidence * 100)}%`,
      );
    }

    return {
      isValid: issues.length === 0 && result.ai_confidence >= 0.8,
      issues,
    };
  }
}

// ============================================
// LEGACY EXPORT - Backward Compatibility
// ============================================

/**
 * @deprecated Use AIService instead
 * Wrapper for backward compatibility - allows `new GeminiAIService()`
 */
export class GeminiAIService extends AIService {
  // Empty class body - just extends AIService for backward compatibility
  // This allows old code using `new GeminiAIService()` to continue working
}
