/**
 * 🎯 Unified OCR + AI CV Extraction Service
 * 
 * Combines OCR text extraction with AI prompt-based analysis
 * Single workflow: File → OCR → AI Analysis → Structured Data
 */

import { EnhancedDynamicOCRService, type EnhancedOCRResult } from './enhancedDynamicOCRService';
import { UniversalAIManager } from './ai/UniversalAIManager';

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
    extractionMethod: 'ocr+ai' | 'ai-only' | 'fallback';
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
      language?: 'en' | 'vi' | 'auto';
    } = {}
  ): Promise<CVExtractionResult> {
    const startTime = Date.now();
    
    try {
      console.log('🎯 Starting Unified OCR + AI CV Extraction...');
      console.log(`📄 File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
      
      // Step 1: OCR Text Extraction
      console.log('🔍 Step 1: OCR Text Extraction...');
      
      const ocrResult = await EnhancedDynamicOCRService.performOCR(file, false); // No AI in OCR yet
      
      if (!ocrResult.text || ocrResult.text.trim().length < 50) {
        return {
          success: false,
          error: 'OCR failed to extract sufficient text from document',
          ocrMetadata: {
            provider: ocrResult.providerName,
            confidence: ocrResult.confidence,
            processingTime: ocrResult.processingTime,
            fileSize: file.size
          }
        };
      }
      
      console.log(`✅ OCR completed: ${ocrResult.text.length} characters extracted`);
      console.log(`📊 OCR Provider: ${ocrResult.providerName}, Confidence: ${ocrResult.confidence}`);
      
      // Step 2: AI-Powered CV Analysis (if enabled)
      if (options.useAI !== false) {
        console.log('🤖 Step 2: AI-Powered CV Analysis...');
        
        const aiResult = await this.performAIAnalysis(
          ocrResult.text,
          file.name,
          options.aiProvider,
          options.aiModel,
          options.language
        );
        
        if (aiResult.success && aiResult.data) {
          const totalTime = Date.now() - startTime;
          
          return {
            success: true,
            data: {
              ...aiResult.data,
              extractionMethod: 'ocr+ai' as const,
              processingTime: totalTime,
              ocrProvider: ocrResult.providerName,
              aiProvider: aiResult.aiProvider || 'unknown'
            },
            rawText: ocrResult.text,
            ocrMetadata: {
              provider: ocrResult.providerName,
              confidence: ocrResult.confidence,
              processingTime: ocrResult.processingTime,
              fileSize: file.size
            }
          };
        } else {
          console.warn('⚠️ AI analysis failed, using basic extraction');
          // Fall through to basic extraction
        }
      }
      
      // Step 3: Basic Extraction (fallback)
      console.log('🔧 Step 3: Basic Pattern-Based Extraction...');
      
      const basicResult = await this.performBasicExtraction(ocrResult.text, file.name);
      const totalTime = Date.now() - startTime;
      
      return {
        success: true,
        data: {
          ...basicResult,
          extractionMethod: 'fallback' as const,
          processingTime: totalTime,
          ocrProvider: ocrResult.providerName,
          aiProvider: 'none'
        },
        rawText: ocrResult.text,
        warnings: ['AI analysis not available, used basic pattern matching'],
        ocrMetadata: {
          provider: ocrResult.providerName,
          confidence: ocrResult.confidence,
          processingTime: ocrResult.processingTime,
          fileSize: file.size
        }
      };
      
    } catch (error: any) {
      console.error('❌ Unified CV extraction failed:', error);
      
      return {
        success: false,
        error: error?.message || 'Unknown extraction error',
        ocrMetadata: {
          provider: 'unknown',
          confidence: 0,
          processingTime: Date.now() - startTime,
          fileSize: file.size
        }
      };
    }
  }
  
  /**
   * Perform AI analysis of extracted text
   */
  private static async performAIAnalysis(
    text: string,
    fileName: string,
    aiProvider?: string,
    aiModel?: string,
    language: 'en' | 'vi' | 'auto' = 'auto'
  ): Promise<{
    success: boolean;
    data?: any;
    aiProvider?: string;
    error?: string;
  }> {
    try {
      // Auto-detect language if needed
      const detectedLanguage = language === 'auto' ? this.detectLanguage(text) : language;
      
      // Create comprehensive CV extraction prompt
      const prompt = this.createCVExtractionPrompt(text, fileName, detectedLanguage);
      
      console.log(`🧠 Running AI analysis (${detectedLanguage} language)...`);

      // Use UniversalAIManager for AI generation
      const aiManager = UniversalAIManager.getInstance();
      await aiManager.initialize();

      const response = await aiManager.generateContent({
        prompt: prompt,
        systemContext: 'CV data extraction from OCR text',
        options: {}
      });

      if (!response.success || !response.data) {
        return {
          success: false,
          error: response.error || 'AI analysis failed'
        };
      }
      
      // Parse AI response
      const parsedData = this.parseAIResponse(response.data);
      
      return {
        success: true,
        data: parsedData,
        aiProvider: response.provider || 'unknown'
      };
      
    } catch (error: any) {
      console.error('AI analysis error:', error);
      return {
        success: false,
        error: error?.message || 'AI analysis failed'
      };
    }
  }
  
  /**
   * Create comprehensive CV extraction prompt
   */
  private static createCVExtractionPrompt(text: string, fileName: string, language: 'en' | 'vi'): string {
    const prompts = {
      vi: `Phân tích CV từ file "${fileName}" và trích xuất thông tin theo format JSON sau:

{
  "fullName": "Họ và tên đầy đủ",
  "email": "địa chỉ email",
  "phone": "số điện thoại",
  "address": "địa chỉ",
  "dateOfBirth": "ngày sinh (format: DD/MM/YYYY)",
  "position": "vị trí/chức danh",
  "experience": "kinh nghiệm làm việc tóm tắt",
  "education": "học vấn",
  "skills": ["kỹ năng 1", "kỹ năng 2"],
  "languages": ["ngôn ngữ 1", "ngôn ngữ 2"],
  "summary": "mô tả bản thân tóm tắt",
  "certifications": ["chứng chỉ 1", "chứng chỉ 2"],
  "projects": ["dự án 1", "dự án 2"],
  "confidence": 0.85
}

Lưu ý:
- Trả về JSON hợp lệ
- Nếu không tìm thấy thông tin, để giá trị ""
- Skills và languages là mảng
- Confidence từ 0.0 đến 1.0
- Ưu tiên thông tin chính xác

TEXT CẦN PHÂN TÍCH:
${text}`,

      en: `Analyze this CV from file "${fileName}" and extract information in this JSON format:

{
  "fullName": "Full name",
  "email": "email address",
  "phone": "phone number",
  "address": "address",
  "dateOfBirth": "date of birth (format: DD/MM/YYYY)",
  "position": "position/title",
  "experience": "work experience summary",
  "education": "education background",
  "skills": ["skill 1", "skill 2"],
  "languages": ["language 1", "language 2"],
  "summary": "personal summary",
  "certifications": ["cert 1", "cert 2"],
  "projects": ["project 1", "project 2"],
  "confidence": 0.85
}

Requirements:
- Return valid JSON only
- Use empty string "" if information not found
- Skills and languages are arrays
- Confidence from 0.0 to 1.0
- Prioritize accuracy

TEXT TO ANALYZE:
${text}`
    };
    
    return prompts[language];
  }
  
  /**
   * Parse AI response into structured data
   */
  private static parseAIResponse(aiResponse: string): any {
    try {
      // Try to extract JSON from response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        // Validate and normalize data
        return {
          fullName: this.cleanString(parsed.fullName || ''),
          email: this.cleanString(parsed.email || ''),
          phone: this.cleanString(parsed.phone || ''),
          address: this.cleanString(parsed.address || ''),
          dateOfBirth: this.cleanString(parsed.dateOfBirth || ''),
          position: this.cleanString(parsed.position || ''),
          experience: this.cleanString(parsed.experience || ''),
          education: this.cleanString(parsed.education || ''),
          skills: Array.isArray(parsed.skills) ? parsed.skills.filter(s => s && s.trim()) : [],
          languages: Array.isArray(parsed.languages) ? parsed.languages.filter(l => l && l.trim()) : [],
          summary: this.cleanString(parsed.summary || ''),
          certifications: Array.isArray(parsed.certifications) ? parsed.certifications.filter(c => c && c.trim()) : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects.filter(p => p && p.trim()) : [],
          confidence: Math.min(Math.max(parsed.confidence || 0.5, 0), 1)
        };
      }
      
      // Fallback: try to extract information from text response
      return this.extractFromTextResponse(aiResponse);
      
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return this.extractFromTextResponse(aiResponse);
    }
  }
  
  /**
   * Extract information from text-based AI response
   */
  private static extractFromTextResponse(text: string): any {
    const extracted = {
      fullName: '',
      email: '',
      phone: '',
      address: '',
      dateOfBirth: '',
      position: '',
      experience: '',
      education: '',
      skills: [] as string[],
      languages: [] as string[],
      summary: '',
      certifications: [] as string[],
      projects: [] as string[],
      confidence: 0.6
    };
    
    // Basic pattern matching as fallback
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) extracted.email = emailMatch[1];
    
    const phoneMatch = text.match(/(\+?[\d\s\-\(\)]{10,})/);
    if (phoneMatch) extracted.phone = phoneMatch[1].trim();
    
    // Extract name from beginning of text
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length > 0) {
      const firstLine = lines[0].trim();
      if (firstLine.length < 50 && /^[A-Za-zÀ-ỹ\s]+$/.test(firstLine)) {
        extracted.fullName = firstLine;
      }
    }
    
    return extracted;
  }
  
  /**
   * Perform basic pattern-based extraction (fallback)
   */
  private static async performBasicExtraction(text: string, fileName: string): Promise<any> {
    console.log('🔧 Using basic pattern-based extraction...');
    
    const extracted = {
      fullName: '',
      email: '',
      phone: '',
      address: '',
      dateOfBirth: '',
      position: '',
      experience: '',
      education: '',
      skills: [] as string[],
      languages: [] as string[],
      summary: '',
      certifications: [] as string[],
      projects: [] as string[],
      confidence: 0.4 // Lower confidence for basic extraction
    };
    
    // Email extraction
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (emailMatch) extracted.email = emailMatch[1];
    
    // Phone extraction (Vietnamese and international formats)
    const phoneMatch = text.match(/(\+84|0)[0-9\s\-\.]{8,}/);
    if (phoneMatch) extracted.phone = phoneMatch[0].replace(/\s+/g, '');
    
    // Name extraction (first meaningful line)
    const lines = text.split('\n').filter(line => line.trim());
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
    const skillKeywords = ['javascript', 'python', 'java', 'react', 'vue', 'angular', 'node', 'sql', 'html', 'css'];
    const foundSkills = skillKeywords.filter(skill => 
      text.toLowerCase().includes(skill)
    );
    extracted.skills = foundSkills;
    
    // Basic language extraction
    const langKeywords = ['english', 'vietnamese', 'tiếng anh', 'tiếng việt'];
    const foundLangs = langKeywords.filter(lang => 
      text.toLowerCase().includes(lang)
    );
    extracted.languages = foundLangs;
    
    return extracted;
  }
  
  /**
   * Detect language of text
   */
  private static detectLanguage(text: string): 'en' | 'vi' {
    const vietnameseChars = (text.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi) || []).length;
    const totalChars = text.replace(/\s/g, '').length;
    
    return vietnameseChars / totalChars > 0.02 ? 'vi' : 'en';
  }
  
  /**
   * Clean and normalize string
   */
  private static cleanString(str: string): string {
    return str?.toString().trim().replace(/\s+/g, ' ') || '';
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
        fallback: 0
      },
      providerBreakdown: {}
    };
  }
}