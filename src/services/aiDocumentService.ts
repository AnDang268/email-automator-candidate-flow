/**
 * 🤖 AI Document Processing Service
 * 
 * Advanced AI-powered document processing with classification and auto-population
 */

import { supabase } from '@/integrations/supabase/client';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface DocumentClassificationResult {
  category: 'resume' | 'cover_letter' | 'certificate' | 'contract' | 'invoice' | 'manual' | 'other';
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
  
  constructor() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
    }
  }

  /**
   * Classify document type and extract metadata
   */
  async classifyDocument(
    content: string, 
    filename?: string
  ): Promise<DocumentClassificationResult> {
    if (!this.genAI) {
      throw new Error('AI service not configured');
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
      
      const prompt = `
Analyze this document content and classify it. Return a JSON response with:
- category: one of [resume, cover_letter, certificate, contract, invoice, manual, other]
- confidence: number between 0-1
- suggestedTags: array of relevant tags
- summary: brief description

Document filename: ${filename || 'unknown'}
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
          category: parsed.category || 'other',
          confidence: parsed.confidence || 0.5,
          suggestedTags: parsed.suggestedTags || [],
          relatedAssets: [],
          relatedCandidates: []
        };
      } catch {
        // Fallback classification based on content keywords
        return this.fallbackClassification(content, filename);
      }
    } catch (error) {
      console.error('AI document classification failed:', error);
      return this.fallbackClassification(content, filename);
    }
  }

  /**
   * Extract candidate information from resume/CV
   */
  async extractCandidateData(content: string): Promise<CandidateExtractionResult> {
    if (!this.genAI) {
      throw new Error('AI service not configured');
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
      
      const prompt = `
Extract candidate information from this resume/CV content. Return JSON format:

{
  "fullName": "Full name of candidate",
  "email": "email@example.com", 
  "phone": "phone number",
  "experience": "years of experience as number",
  "education": "highest education level",
  "skills": ["skill1", "skill2"],
  "position": "desired or current position",
  "salary": "salary expectation as number",
  "location": "location/address",
  "summary": "brief professional summary"
}

Resume content:
${content.substring(0, 3000)}
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      try {
        const parsed = JSON.parse(text);
        return {
          fullName: parsed.fullName,
          email: parsed.email,
          phone: parsed.phone,
          experience: typeof parsed.experience === 'number' ? parsed.experience : 0,
          education: parsed.education,
          skills: Array.isArray(parsed.skills) ? parsed.skills : [],
          position: parsed.position,
          salary: typeof parsed.salary === 'number' ? parsed.salary : undefined,
          location: parsed.location,
          summary: parsed.summary
        };
      } catch {
        return this.fallbackCandidateExtraction(content);
      }
    } catch (error) {
      console.error('AI candidate extraction failed:', error);
      return this.fallbackCandidateExtraction(content);
    }
  }

  /**
   * Extract asset information from manuals/specifications
   */
  async extractAssetData(content: string): Promise<AssetExtractionResult> {
    if (!this.genAI) {
      throw new Error('AI service not configured');
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
      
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
          maintenanceSchedule: Array.isArray(parsed.maintenanceSchedule) ? parsed.maintenanceSchedule : []
        };
      } catch {
        return this.fallbackAssetExtraction(content);
      }
    } catch (error) {
      console.error('AI asset extraction failed:', error);
      return this.fallbackAssetExtraction(content);
    }
  }

  /**
   * Generate smart suggestions for document linking
   */
  async suggestDocumentLinks(
    classification: DocumentClassificationResult,
    content: string
  ): Promise<{
    candidates: { id: string; name: string; similarity: number }[];
    assets: { id: string; name: string; similarity: number }[];
  }> {
    try {
      const suggestions = { candidates: [], assets: [] };

      // For resumes, suggest candidate matches
      if (classification.category === 'resume') {
        const { data: candidates } = await supabase
          .from('candidates')
          .select('id, full_name, email, position_applied')
          .limit(10);

        if (candidates) {
          // Simple similarity matching based on keywords
          suggestions.candidates = candidates
            .map(c => ({
              id: c.id,
              name: c.full_name,
              similarity: this.calculateTextSimilarity(
                content.toLowerCase(),
                `${c.full_name} ${c.email} ${c.position_applied}`.toLowerCase()
              )
            }))
            .filter(c => c.similarity > 0.2)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 5);
        }
      }

      // For manuals/specs, suggest asset matches
      if (classification.category === 'manual') {
        const { data: assets } = await supabase
          .from('basic_assets')
          .select('id, asset_name, category')
          .limit(10);

        if (assets) {
          suggestions.assets = assets
            .map(a => ({
              id: a.id,
              name: a.asset_name,
              similarity: this.calculateTextSimilarity(
                content.toLowerCase(),
                `${a.asset_name} ${a.category}`.toLowerCase()
              )
            }))
            .filter(a => a.similarity > 0.2)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 5);
        }
      }

      return suggestions;
    } catch (error) {
      console.error('Error generating document suggestions:', error);
      return { candidates: [], assets: [] };
    }
  }

  /**
   * Auto-populate form fields from extracted data
   */
  async autoPopulateForm<T>(
    formType: 'candidate' | 'asset',
    extractedData: CandidateExtractionResult | AssetExtractionResult
  ): Promise<Partial<T>> {
    if (formType === 'candidate') {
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
        notes: candidateData.summary
      } as Partial<T>;
    }

    if (formType === 'asset') {
      const assetData = extractedData as AssetExtractionResult;
      return {
        asset_name: assetData.assetName,
        // manufacturer: assetData.manufacturer,
        // model: assetData.model,
        // serial_number: assetData.serialNumber,
        notes: `Auto-extracted: ${JSON.stringify(assetData.specifications, null, 2)}`
      } as Partial<T>;
    }

    return {};
  }

  // Private helper methods

  private fallbackClassification(content: string, filename?: string): DocumentClassificationResult {
    const lower = content.toLowerCase();
    const file = filename?.toLowerCase() || '';
    
    if (lower.includes('resume') || lower.includes('cv') || lower.includes('experience') || file.includes('cv') || file.includes('resume')) {
      return { category: 'resume', confidence: 0.7, suggestedTags: ['resume', 'cv', 'candidate'] };
    }
    
    if (lower.includes('cover letter') || lower.includes('application')) {
      return { category: 'cover_letter', confidence: 0.6, suggestedTags: ['cover letter', 'application'] };
    }
    
    if (lower.includes('manual') || lower.includes('specification') || lower.includes('user guide')) {
      return { category: 'manual', confidence: 0.6, suggestedTags: ['manual', 'documentation'] };
    }
    
    if (lower.includes('certificate') || lower.includes('certification')) {
      return { category: 'certificate', confidence: 0.6, suggestedTags: ['certificate', 'qualification'] };
    }
    
    return { category: 'other', confidence: 0.3, suggestedTags: ['document'] };
  }

  private fallbackCandidateExtraction(content: string): CandidateExtractionResult {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const phoneRegex = /(?:\+\d{1,3}\s?)?(?:\(\d{1,4}\)|\d{1,4})[\s.-]?\d{1,4}[\s.-]?\d{1,9}/;
    
    const email = content.match(emailRegex)?.[0];
    const phone = content.match(phoneRegex)?.[0];
    
    return {
      email,
      phone,
      skills: this.extractSkillsFromText(content)
    };
  }

  private fallbackAssetExtraction(content: string): AssetExtractionResult {
    const serialRegex = /(?:serial|s\/n|sn)[\s:]+([A-Z0-9-]+)/i;
    const modelRegex = /(?:model|part)[\s:]+([A-Z0-9-]+)/i;
    
    const serialNumber = content.match(serialRegex)?.[1];
    const model = content.match(modelRegex)?.[1];
    
    return {
      serialNumber,
      model
    };
  }

  private extractSkillsFromText(text: string): string[] {
    const commonSkills = [
      'JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Node.js', 'SQL', 
      'HTML', 'CSS', 'Git', 'Docker', 'AWS', 'Azure', 'MongoDB', 'PostgreSQL'
    ];
    
    return commonSkills.filter(skill => 
      text.toLowerCase().includes(skill.toLowerCase())
    );
  }

  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.split(/\s+/));
    const words2 = new Set(text2.split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }
}

// Export singleton instance
export const aiDocumentService = new AIDocumentService();