/**
 * 🤖 AI Prompt-Based Extraction Service
 * 
 * Sử dụng prompts từ database để extract thông tin từ CV
 * Tránh AI hallucination bằng cách có prompts chi tiết và validation
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIPromptService } from './aiPromptService';
import type { AIExtractionPrompt, AIExtractionResult } from '@/types/aiPrompt';
import { AIConfigService } from './aiConfigService';

export interface PromptBasedExtractionResult {
  [fieldName: string]: AIExtractionResult;
}

export class AIPromptBasedExtractor {
  private genAI: GoogleGenerativeAI | null = null;
  private prompts: AIExtractionPrompt[] = [];
  private lastExtractionResults: PromptBasedExtractionResult | null = null; // ← CACHE

  /**
   * Initialize với API key từ config
   */
  async initialize(): Promise<void> {
    // Get API key from config
    const config = await AIConfigService.getConfig();
    const apiKey = config.apiKey; // Fix: use correct property name
    
    if (!apiKey) {
      throw new Error('Gemini API key not configured');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    
    // Load active prompts
    this.prompts = await AIPromptService.getActivePrompts();
    
    if (this.prompts.length === 0) {
      console.warn('No active prompts found. Using default extraction.');
    }
  }

  /**
   * Extract tất cả fields từ CV text dựa trên prompts
   */
  async extractFromCV(cvText: string): Promise<PromptBasedExtractionResult> {
    if (!this.genAI) {
      await this.initialize();
    }

    if (!this.genAI) {
      throw new Error('AI service not initialized');
    }

    const results: PromptBasedExtractionResult = {};

    // Extract từng field theo priority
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

    const model = this.genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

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
