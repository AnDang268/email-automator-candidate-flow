import { BaseService } from './core/BaseService';

export interface ProxiedAIResponse {
  text: string;
  usage?: any;
  model: string;
}

export interface ProxiedAIRequest {
  content: string;
  model?: string;
}

/**
 * Proxied AI Service - Uses backend proxy to avoid CORS issues
 * Routes AI requests through our backend instead of direct browser calls
 */
export class ProxiedAIService extends BaseService {
  constructor() {
    super('ProxiedAIService');
  }

  /**
   * Make AI request through universal backend proxy (FLEXIBLE)
   */
  async makeUniversalRequest(request: {
    content: string;
    provider?: string;
    model?: string;
    format?: 'json' | 'text';
    fallback?: boolean;
  }) {
    return this.execute(
      async () => {
        const apiUrl = '/api/ai/universal';
        
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'AI request failed');
        }

        return {
          text: data.data.text,
          usage: data.data.usage,
          model: data.model,
          provider: data.provider,
          fallbackUsed: data.fallbackUsed
        };
      },
      'makeUniversalRequest',
      { request }
    );
  }

  /**
   * Get available providers from backend
   */
  async getAvailableProviders() {
    return this.execute(
      async () => {
        const response = await fetch('/api/ai/providers');
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'Failed to get providers');
        }

        return data.data;
      },
      'getAvailableProviders'
    );
  }

  /**
   * Get AI service status through proxy
   */
  async getStatus() {
    return this.execute(
      async () => {
        const response = await fetch('/api/ai/status');
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'Status check failed');
        }

        return data.data;
      },
      'getStatus'
    );
  }

  /**
   * Extract CV data using universal AI service (FLEXIBLE)
   */
  async extractCVData(extractedText: string, preferredProvider?: string) {
    return this.execute(
      async () => {
        const prompt = this.buildCVExtractionPrompt(extractedText);
        
        const response = await this.makeUniversalRequest({
          content: prompt,
          provider: preferredProvider,
          format: 'json',
          fallback: true
        });

        if (!response.success || !response.data) {
          throw new Error(response.error || 'No response from AI service');
        }

        const aiResponse = response.data;

        // Parse JSON response
        try {
          const cleanedResponse = aiResponse.text
            .replace(/```json\n?/g, '')
            .replace(/```\n?/g, '')
            .trim();

          const parsedData = JSON.parse(cleanedResponse);
          
          return {
            candidates: parsedData.candidates || {},
            candidate_profiles: parsedData.candidate_profiles || {},
            extracted_text: extractedText,
            ai_provider: aiResponse.provider,
            extractedText: extractedText, // For backward compatibility
            ai_confidence: 0.85, // Default confidence score
            metadata: {
              provider: aiResponse.provider,
              model: aiResponse.model,
              fallbackUsed: aiResponse.fallbackUsed,
              usage: aiResponse.usage
            }
          };

        } catch (parseError) {
          console.error('Failed to parse AI response as JSON', { parseError, response: aiResponse.text?.substring(0, 500) });
          throw new Error('Invalid JSON response from AI service');
        }
      },
      'extractCVData',
      { textLength: extractedText.length, preferredProvider }
    );
  }

  /**
   * Build CV extraction prompt
   */
  private buildCVExtractionPrompt(extractedText: string): string {
    const cleanedText = extractedText.substring(0, 15000);
    
    return `🤖 EXTRACT CV DATA - STRICT RULES

⚠️ CRITICAL RULES - READ CAREFULLY:

1. **CANDIDATE NAME (full_name):**
   - ✅ Extract: Name in HEADER (first 3-5 lines)
   - ✅ After labels: "Họ tên:", "Full Name:", "Name:"
   - ❌ SKIP these keywords (JOB TITLES & POSITIONS):
     "Frontend Developer", "Backend Developer", "Full Stack Developer", 
     "Software Engineer", "Data Analyst", "Product Manager", "UI/UX Designer",
     "DevOps Engineer", "Mobile Developer", "QA Engineer", "Project Manager",
     "Business Analyst", "System Administrator", "Network Engineer"

2. **EMAIL (email):**
   - ✅ Extract: Valid email format only
   - ❌ SKIP company domains unless clearly personal

3. **PHONE (phone):**
   - ✅ Extract: Vietnamese formats (+84, 0xx-xxx-xxxx)
   - ✅ Clean format: remove spaces, dashes, brackets

4. **GENDER (gender):**
   - ✅ Extract: "male" or "female" only
   - ✅ Vietnamese: "Nam" → "male", "Nữ" → "female"
   - ❌ Return null if unclear

5. **DATE FORMATS:**
   - ✅ Convert to YYYY-MM-DD format
   - ✅ Handle: "dd/mm/yyyy", "dd-mm-yyyy", "mm/yyyy"

6. **EXTRACTION RULES:**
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
    "nationality": "string or null",
    "marital_status": "string or null",
    "experience_years": number or null,
    "current_salary": "string or null",
    "expected_salary": "string or null",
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
${cleanedText}
${extractedText.length > 15000 ? `\n⚠️ [CV truncated. Total: ${extractedText.length} chars]` : ''}

Remember: Extract ONLY what exists in CV. DO NOT invent data!`;
  }

  /**
   * Process ShareLink content using universal AI (FLEXIBLE)
   */
  async processShareLinkContent(prompt: string, preferredProvider?: string) {
    return this.execute(
      async () => {
        const response = await this.makeUniversalRequest({
          content: prompt,
          provider: preferredProvider,
          format: 'text',
          fallback: true
        });

        if (!response.success || !response.data) {
          throw new Error(response.error || 'ShareLink processing failed');
        }

        return {
          content: response.data.text,
          usage: response.data.usage,
          provider: response.data.provider,
          model: response.data.model,
          fallbackUsed: response.data.fallbackUsed
        };
      },
      'processShareLinkContent',
      { promptLength: prompt.length, preferredProvider }
    );
  }
}

// Export singleton instance
export const proxiedAIService = new ProxiedAIService();