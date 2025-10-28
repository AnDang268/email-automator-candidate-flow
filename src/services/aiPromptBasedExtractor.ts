/**
 * 🤖 AI Prompt-Based Extraction Service
 * 
 * Sử dụng prompts từ database để extract thông tin từ CV
 * Tránh AI hallucination bằng cách có prompts chi tiết và validation
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIPromptService } from './aiPromptService';
import { FuzzyValidator } from './fuzzyValidator';
import type { AIExtractionPrompt, AIExtractionResult } from '@/types/aiPrompt';
import { reliableAIConfigService } from './reliableAIConfigService';
import { AIErrorHandler } from './aiErrorHandler';

export interface PromptBasedExtractionResult {
  [fieldName: string]: AIExtractionResult;
}

export class AIPromptBasedExtractor {
  private genAI: GoogleGenerativeAI | null = null;
  private prompts: AIExtractionPrompt[] = [];
  private lastExtractionResults: PromptBasedExtractionResult | null = null; // ← CACHE
  private activeProvider: any = null; // Store active provider config

  /**
   * Initialize với API key từ config
   */
  async initialize(): Promise<void> {
    try {
      // Check AI configuration first
      const configCheck = await AIErrorHandler.checkAIConfiguration();
      if (!configCheck.isConfigured) {
        console.warn('⚠️ AI not properly configured, logging guidance...');
        AIErrorHandler.logConfigurationWarning();
      }

      // Get active provider configuration with reliable error handling
      const activeProviderResult = await reliableAIConfigService.getActiveProvider();
      let activeProvider = activeProviderResult.success ? activeProviderResult.data : null;

      // If no active provider, try auto-migration from legacy configs
      if (!activeProvider) {
        console.warn('⚠️ No active provider found, attempting legacy config migration...');
        
        try {
          const { LegacyConfigConsolidation } = await import('@/utils/legacyConfigConsolidation');
          const migrationResult = await LegacyConfigConsolidation.autoConsolidateIfNeeded();
          
          if (migrationResult) {
            const retryResult = await reliableAIConfigService.getActiveProvider();
            activeProvider = retryResult.success ? retryResult.data : null;
          }
        } catch (migrationError) {
          console.warn('⚠️ Legacy config migration failed:', migrationError);
          const errorInfo = AIErrorHandler.analyzeError(migrationError, 'gemini');
          console.error('Migration error details:', errorInfo);
        }
      }

      // FALLBACK: Use environment variables if no database config
      if (!activeProvider) {
        console.warn('⚠️ No AI provider in database, checking environment variables...');
        
        const envApiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GOOGLE_AI_API_KEY;
        
        if (envApiKey && !envApiKey.includes('example') && !envApiKey.includes('replace-this')) {
          console.log('✅ Using Gemini API key from environment variables');
          activeProvider = {
            id: 'gemini-env-fallback',
            name: 'Gemini (Environment Fallback)',
            provider: 'google',
            model: 'gemini-1.5-flash-latest',
            apiKey: envApiKey,
            enabled: true,
            temperature: 0.7,
            maxTokens: 8192,
            description: 'Fallback to environment variables'
          };
        } else {
          const error = new Error('No AI provider configured. Please configure AI providers in System Admin or set VITE_GEMINI_API_KEY.');
          const errorInfo = AIErrorHandler.analyzeError(error, 'gemini');
          console.error('Provider configuration error:', errorInfo);
          throw error;
        }
      }

      if (activeProvider.provider !== 'google') {
        throw new Error(`AI Prompt Extractor requires Google provider, but found: ${activeProvider.provider}`);
      }

      if (!activeProvider.apiKey || activeProvider.apiKey.includes('example') || activeProvider.apiKey.includes('replace-this')) {
        const error = new Error('Gemini API key not configured or using placeholder value');
        const errorInfo = AIErrorHandler.analyzeError(error, 'gemini');
        console.error('API key configuration error:', errorInfo);
        throw error;
      }

      // Store active provider for later use
      this.activeProvider = activeProvider;
      this.genAI = new GoogleGenerativeAI(activeProvider.apiKey);
      
      // Load active prompts
      this.prompts = await AIPromptService.getActivePrompts();
      
      if (this.prompts.length === 0) {
        console.warn('No active prompts found. Using default extraction.');
      }
    } catch (initError) {
      const errorInfo = AIErrorHandler.analyzeError(initError, 'gemini');
      console.error('AI initialization failed:', errorInfo);
      throw initError;
    }
  }

  /**
   * ✅ BATCH EXTRACTION - Extract tất cả fields trong 1 API call
   * Giảm từ 8 calls → 1 call (8x faster, 8x cheaper)
   */
  async extractFromCV(cvText: string): Promise<PromptBasedExtractionResult> {
    if (!this.genAI) {
      await this.initialize();
    }

    if (!this.genAI) {
      throw new Error('AI service not initialized');
    }

    // 🚀 NEW: Try batch extraction first (1 API call for all fields)
    try {
      console.log('🚀 Attempting BATCH AI extraction (1 call for all fields)...');
      const batchResults = await this.extractAllFieldsBatch(cvText);

      // Cache results
      this.lastExtractionResults = batchResults;

      console.log('✅ BATCH extraction successful!');
      return batchResults;
    } catch (batchError) {
      console.warn('⚠️ Batch extraction failed, falling back to individual calls:', batchError);

      // FALLBACK: Extract từng field riêng lẻ (old method)
      const results: PromptBasedExtractionResult = {};

      for (const prompt of this.prompts) {
        try {
          const value = await this.extractSingleField(cvText, prompt);
          const validatedResult = AIPromptService.validateResult(value, prompt);
          results[prompt.field_name] = validatedResult;
        } catch (error) {
          console.error(`Error extracting ${prompt.field_name}:`, error);
          results[prompt.field_name] = {
            field_name: prompt.field_name,
            value: null,
            validated: false,
            validation_error: `Lỗi extraction: ${error instanceof Error ? error.message : 'Unknown error'}`,
          };
        }
      }

      // 🎯 CACHE results to avoid double extraction
      this.lastExtractionResults = results;

      return results;
    }
  }

  /**
   * 🆕 BATCH EXTRACTION - Extract ALL fields in ONE API call
   * This is 8x faster and 8x cheaper than individual calls
   */
  private async extractAllFieldsBatch(cvText: string): Promise<PromptBasedExtractionResult> {
    if (!this.genAI) {
      throw new Error('AI service not initialized');
    }

    // Build combined prompt for ALL fields
    const fieldInstructions = this.prompts
      .sort((a, b) => a.priority - b.priority)
      .map(prompt => `
📌 **${prompt.priority}. ${prompt.display_name}** (field: "${prompt.field_name}")
Type: ${prompt.field_type}
Required: ${prompt.is_required ? 'YES' : 'NO'}

Instructions:
${prompt.prompt_template}

${prompt.example_input ? `Example Input:\n${prompt.example_input}\n` : ''}
${prompt.example_output ? `Example Output:\n${prompt.example_output}\n` : ''}
---
`).join('\n');

    const combinedPrompt = `
🤖 **CV DATA EXTRACTION - ALL FIELDS IN ONE RESPONSE**

Extract ALL the following fields from the CV and return as a SINGLE JSON object.

⚠️ CRITICAL RULES:
1. Return ONLY valid JSON (no markdown, no \`\`\`json blocks)
2. Use exact field names as specified
3. If field not found → use "NOT_FOUND" as value
4. Follow type requirements for each field
5. DO NOT invent or guess information

---

${fieldInstructions}

---

📄 **CV CONTENT TO EXTRACT:**
${cvText.substring(0, 15000)}
${cvText.length > 15000 ? `\n⚠️ [CV truncated. Total length: ${cvText.length} chars]` : ''}

---

🎯 **OUTPUT FORMAT:**
Return a single JSON object with these exact keys:
{
  "full_name": "...",
  "email": "...",
  "phone": "...",
  "dob": "...",
  "address": "...",
  "experience_years": ...,
  "education": "...",
  "skills": "..."
}

Remember: Return ONLY the JSON object, nothing else!
`;

    // Use model from active provider instead of hardcoding
    const modelName = this.activeProvider?.model || "gemini-1.5-flash-latest";
    const model = this.genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.1, // Low temperature for consistent extraction
        topP: 0.8,
        topK: 40,
      }
    });

    const result = await model.generateContent(combinedPrompt);
    const response = await result.response;
    let text = response.text().trim();

    // Clean up response
    text = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '');
    text = text.replace(/^["']|["']$/g, '');

    // Parse JSON
    const jsonData = JSON.parse(text);

    // Validate and structure results
    const results: PromptBasedExtractionResult = {};

    for (const prompt of this.prompts) {
      const rawValue = jsonData[prompt.field_name];

      // Handle NOT_FOUND
      let value = rawValue;
      if (rawValue === 'NOT_FOUND' || rawValue === 'null' || rawValue === 'undefined' || rawValue === null) {
        value = null;
      }

      // Type conversion
      if (value !== null && prompt.field_type === 'number') {
        const num = parseFloat(value);
        value = isNaN(num) ? null : num;
      }

      // ⭐ NEW: Fuzzy validation against original CV text
      let fuzzyValidated = value;
      let fuzzyWarning: string | undefined;

      if (value && typeof value === 'string') {
        switch (prompt.field_name) {
          case 'full_name': {
            const fuzzyResult = FuzzyValidator.validateFullName(value, cvText);
            if (fuzzyResult.matched && fuzzyResult.correctedValue && fuzzyResult.correctedValue !== value) {
              console.warn(`🔧 AI extracted name corrected: "${value}" → "${fuzzyResult.correctedValue}" (${fuzzyResult.confidence}% confidence)`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI corrected by fuzzy match: ${fuzzyResult.reason}`;
            } else if (!fuzzyResult.matched) {
              console.error(`❌ Fuzzy validation failed for full_name: ${fuzzyResult.reason}`);
              fuzzyWarning = `Fuzzy validation failed: ${fuzzyResult.reason}`;
            } else {
              console.log(`✅ Fuzzy validation passed for full_name (${fuzzyResult.confidence}% confidence)`);
            }
            break;
          }

          case 'email': {
            const fuzzyResult = FuzzyValidator.validateEmail(value, cvText);
            if (fuzzyResult.matched && fuzzyResult.correctedValue && fuzzyResult.correctedValue !== value) {
              console.warn(`🔧 AI extracted email corrected: "${value}" → "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI corrected: ${fuzzyResult.reason}`;
            } else if (!fuzzyResult.matched && fuzzyResult.correctedValue) {
              // AI completely wrong, use corrected value
              console.error(`❌ AI email wrong: "${value}" → Using found email: "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI replaced with found email: ${fuzzyResult.reason}`;
            }
            break;
          }

          case 'phone': {
            const fuzzyResult = FuzzyValidator.validatePhone(value, cvText);
            if (fuzzyResult.matched && fuzzyResult.correctedValue && fuzzyResult.correctedValue !== value) {
              console.warn(`🔧 AI extracted phone corrected: "${value}" → "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI corrected: ${fuzzyResult.reason}`;
            } else if (!fuzzyResult.matched && fuzzyResult.correctedValue) {
              console.error(`❌ AI phone wrong: "${value}" → Using found phone: "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI replaced with found phone: ${fuzzyResult.reason}`;
            }
            break;
          }
        }
      }

      // Handle case where AI returned null but fuzzy validator found value
      if (!value) {
        switch (prompt.field_name) {
          case 'email': {
            const fuzzyResult = FuzzyValidator.validateEmail('', cvText);
            if (fuzzyResult.correctedValue) {
              console.warn(`🔧 AI missed email, fuzzy validator found: "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI missed, fuzzy found: ${fuzzyResult.reason}`;
            }
            break;
          }

          case 'phone': {
            const fuzzyResult = FuzzyValidator.validatePhone('', cvText);
            if (fuzzyResult.correctedValue) {
              console.warn(`🔧 AI missed phone, fuzzy validator found: "${fuzzyResult.correctedValue}"`);
              fuzzyValidated = fuzzyResult.correctedValue;
              fuzzyWarning = `AI missed, fuzzy found: ${fuzzyResult.reason}`;
            }
            break;
          }
        }
      }

      // Validate with corrected value
      const validatedResult = AIPromptService.validateResult(fuzzyValidated, prompt);

      // Add fuzzy warning to validation result
      if (fuzzyWarning) {
        validatedResult.validation_error = fuzzyWarning;
      }

      results[prompt.field_name] = validatedResult;
    }

    return results;
  }

  /**
   * Extract 1 field duy nhất với prompt cụ thể
   */
  private async extractSingleField(
    cvText: string, 
    prompt: AIExtractionPrompt
  ): Promise<any> {
    if (!this.genAI) {
      throw new Error('AI not initialized');
    }

    // Use model from active provider instead of hardcoding
    const modelName = this.activeProvider?.model || "gemini-1.5-flash-latest";
    const model = this.genAI.getGenerativeModel({ model: modelName });

    // Build prompt với template từ database
    const fullPrompt = `
${prompt.prompt_template}

QUAN TRỌNG:
- Chỉ trả về GIÁ TRỊ thuần túy, KHÔNG có JSON, KHÔNG có markdown
- Nếu là ${prompt.field_type} thì trả về đúng định dạng
- Nếu KHÔNG TÌM THẤY trong CV, trả về chữ: "NOT_FOUND"
- TUYỆT ĐỐI KHÔNG TỰ TẠO hoặc ĐOÁN thông tin

${prompt.example_input ? `\nVÍ DỤ INPUT:\n${prompt.example_input}` : ''}
${prompt.example_output ? `\nVÍ DỤ OUTPUT:\n${prompt.example_output}` : ''}

---

NỘI DUNG CV CẦN EXTRACT:
${cvText.substring(0, 15000)}

---

Trả về CHÍNH XÁC giá trị của "${prompt.display_name}" (${prompt.field_name}):
`;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    let text = response.text().trim();

    // Cleanup response
    text = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '');
    text = text.replace(/^["']|["']$/g, ''); // Remove quotes if any

    // Handle NOT_FOUND
    if (text === 'NOT_FOUND' || text === 'null' || text === 'undefined') {
      return prompt.is_required ? null : undefined;
    }

    // Convert to correct type
    switch (prompt.field_type) {
      case 'number':
        const num = parseFloat(text);
        return isNaN(num) ? null : num;
      
      case 'email':
      case 'phone':
      case 'string':
      default:
        return text;
    }
  }

  /**
   * Extract candidate data với format tương thích với code cũ
   * Để không phải sửa toàn bộ ImportCandidatesDialog
   */
  async extractCandidateDataCompat(cvText: string): Promise<{
    fullName?: string;
    email?: string;
    phone?: string;
    experience?: number;
    education?: string;
    position?: string;
    salary?: number;
    location?: string;
    summary?: string;
    skills?: string[];
  }> {
    const results = await this.extractFromCV(cvText);

    return {
      fullName: results.full_name?.value,
      email: results.email?.value,
      phone: results.phone?.value,
      experience: results.experience_years?.value,
      education: results.education?.value,
      position: results.position?.value,
      salary: results.salary_expectation?.value,
      location: results.location?.value,
      summary: results.career_objectives?.value,
      skills: results.skills?.value ? (
        Array.isArray(results.skills.value) 
          ? results.skills.value 
          : String(results.skills.value).split(',').map(s => s.trim())
      ) : undefined,
    };
  }

  /**
   * Get validation report
   */
  getValidationReport(results?: PromptBasedExtractionResult): {
    totalFields: number;
    validFields: number;
    invalidFields: number;
    errors: Array<{ field: string; error: string }>;
  } {
    // 🎯 Use cached results if no parameter provided
    const dataToValidate = results || this.lastExtractionResults;
    
    if (!dataToValidate) {
      return {
        totalFields: 0,
        validFields: 0,
        invalidFields: 0,
        errors: [],
      };
    }

    const entries = Object.values(dataToValidate);
    const validFields = entries.filter(r => r.validated).length;
    const invalidFields = entries.filter(r => !r.validated).length;
    const errors = entries
      .filter(r => !r.validated && r.validation_error)
      .map(r => ({ field: r.field_name, error: r.validation_error! }));

    return {
      totalFields: entries.length,
      validFields,
      invalidFields,
      errors,
    };
  }
}

// Singleton instance
let extractorInstance: AIPromptBasedExtractor | null = null;

export function getAIPromptExtractor(): AIPromptBasedExtractor {
  if (!extractorInstance) {
    extractorInstance = new AIPromptBasedExtractor();
  }
  return extractorInstance;
}
