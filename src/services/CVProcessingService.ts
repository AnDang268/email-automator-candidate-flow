/**
 * Business Logic Services - Không bị ảnh hưởng khi đổi AI providers
 * Sử dụng Universal AI Manager để abstract away provider details
 */

import { universalAI } from "./ai/UniversalAIManager";
import { BaseService } from "./core/BaseService";

/**
 * CV Processing Service - Business logic thuần túy
 */
export class CVProcessingService extends BaseService {
  constructor() {
    super("CVProcessingService");
  }

  /**
   * Extract CV data - Không quan tâm AI provider nào
   */
  async extractCVData(cvText: string, preferredProvider?: string) {
    return this.execute(
      async () => {
        // Chuẩn bị prompt cho CV extraction
        const prompt = this.buildCVExtractionPrompt(cvText);

        // Gọi AI thông qua Universal Manager
        const result = await universalAI.generateContent(
          {
            prompt,
            format: "json",
            context: "cv_extraction",
          },
          preferredProvider,
        );

        if (!result.success || !result.data) {
          throw new Error(result.error || "AI extraction failed");
        }

        // Parse và validate response
        const parsedData = this.parseAndValidateCVData(result.data.text);

        return {
          candidates: parsedData.candidates || {},
          candidate_profiles: parsedData.candidate_profiles || {},
          metadata: {
            provider: result.provider,
            model: result.model,
            tokens_used: result.data.usage,
            confidence: this.calculateConfidence(parsedData),
          },
        };
      },
      "extractCVData",
      { textLength: cvText.length, preferredProvider },
    );
  }

  /**
   * Generate email content - Business logic không đổi
   */
  async generateEmailContent(
    template: string,
    candidateData: any,
    context: any,
  ) {
    return this.execute(
      async () => {
        const prompt = this.buildEmailPrompt(template, candidateData, context);

        const result = await universalAI.generateContent({
          prompt,
          format: "json",
          context: "email_generation",
        });

        if (!result.success || !result.data) {
          throw new Error(result.error || "Email generation failed");
        }

        return {
          subject: this.extractEmailSubject(result.data.text),
          content: this.extractEmailContent(result.data.text),
          metadata: {
            provider: result.provider,
            model: result.model,
          },
        };
      },
      "generateEmailContent",
      { template, candidateData },
    );
  }

  /**
   * Analyze resume quality - Provider-agnostic
   */
  async analyzeResumeQuality(cvText: string) {
    return this.execute(
      async () => {
        const prompt = this.buildQualityAnalysisPrompt(cvText);

        const result = await universalAI.generateContent({
          prompt,
          format: "json",
          context: "quality_analysis",
        });

        if (!result.success || !result.data) {
          throw new Error(result.error || "Quality analysis failed");
        }

        return this.parseQualityReport(result.data.text);
      },
      "analyzeResumeQuality",
      { textLength: cvText.length },
    );
  }

  // Private helper methods - Business logic
  private buildCVExtractionPrompt(cvText: string): string {
    return `
🤖 EXTRACT CV DATA - STRICT RULES

Extract structured data from this CV. Return ONLY valid JSON:

{
  "candidates": {
    "email": "string",
    "full_name": "string", 
    "phone": "string",
    "linkedin_url": "string or null",
    "gender": "male or female or null",
    "address": "string or null"
  },
  "candidate_profiles": {
    "birthday": "YYYY-MM-DD or null",
    "experience_years": number or null,
    "skills": "comma-separated skills",
    "education": [{"degree": "...", "school": "...", "year": 2020}],
    "work_history": [{"company": "...", "position": "...", "from": "YYYY-MM", "to": "YYYY-MM"}]
  }
}

CV TEXT:
${cvText.substring(0, 10000)}
`;
  }

  private buildEmailPrompt(
    template: string,
    candidateData: any,
    context: any,
  ): string {
    return `
Generate professional email based on:

TEMPLATE: ${template}
CANDIDATE: ${JSON.stringify(candidateData)}
CONTEXT: ${JSON.stringify(context)}

Return JSON:
{
  "subject": "email subject",
  "content": "email body"
}
`;
  }

  private buildQualityAnalysisPrompt(cvText: string): string {
    return `
Analyze resume quality and provide scores (0-100):

{
  "overall_score": number,
  "completeness": number,
  "clarity": number, 
  "experience_relevance": number,
  "recommendations": ["suggestion1", "suggestion2"]
}

CV: ${cvText.substring(0, 5000)}
`;
  }

  private parseAndValidateCVData(jsonText: string): any {
    try {
      const cleaned = jsonText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      return JSON.parse(cleaned);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Invalid JSON response: ${errorMessage}`);
    }
  }

  private calculateConfidence(data: any): number {
    let score = 0;
    if (data.candidates?.email) score += 20;
    if (data.candidates?.full_name) score += 20;
    if (data.candidates?.phone) score += 15;
    if (data.candidate_profiles?.skills) score += 25;
    if (data.candidate_profiles?.work_history?.length > 0) score += 20;
    return Math.min(score, 100);
  }

  private extractEmailSubject(text: string): string {
    const parsed = JSON.parse(text);
    return parsed.subject || "Generated Email";
  }

  private extractEmailContent(text: string): string {
    const parsed = JSON.parse(text);
    return parsed.content || "Generated content";
  }

  private parseQualityReport(text: string): any {
    try {
      return JSON.parse(text);
    } catch {
      return {
        overall_score: 0,
        completeness: 0,
        clarity: 0,
        experience_relevance: 0,
        recommendations: ["Unable to analyze"],
      };
    }
  }
}

// Export singleton
export const cvProcessingService = new CVProcessingService();
