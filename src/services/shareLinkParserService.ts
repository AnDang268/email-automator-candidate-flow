/**
 * 🔗 ShareLink Parser Service
 * 
 * Service for extracting content from shared links and generating documents
 */

import { BaseService } from './core/BaseService';
import { ServiceResult } from './core/interfaces';
import { GeminiAIService } from './geminiAIService';
import { logger } from '@/utils/logger';

export enum SupportedPlatform {
  CHATGPT = 'chatgpt',
  GOOGLE_DOCS = 'google_docs',
  NOTION = 'notion',
  GITHUB_GIST = 'github_gist',
  PASTEBIN = 'pastebin',
  HACKMD = 'hackmd'
}

export enum DocumentFormat {
  MARKDOWN = 'markdown',
  DOCX = 'docx',
  PDF = 'pdf'
}

export interface PlatformInfo {
  platform: SupportedPlatform;
  shareId: string;
  isValid: boolean;
  requiresAuth: boolean;
}

export interface RawContent {
  platform: SupportedPlatform;
  rawText: string;
  structure?: Record<string, unknown>;
  metadata: {
    title: string;
    extractedAt: string;
    [key: string]: unknown;
  };
}

export interface StructuredContent {
  title: string;
  summary: string;
  sections: ContentSection[];
  keyPoints: string[];
  tags: string[];
  metadata: {
    originalPlatform: SupportedPlatform;
    wordCount: number;
    processingDate: string;
    aiConfidence: number;
  };
}

export interface ContentSection {
  heading: string;
  content: string;
  type: 'introduction' | 'main' | 'conclusion' | 'appendix';
}

export interface GeneratedDocument {
  format: DocumentFormat;
  filename: string;
  blob: Blob;
  url: string;
  size: number;
}

export interface DocumentResult {
  url: string;
  platform: SupportedPlatform;
  content: StructuredContent;
  documents: GeneratedDocument[];
  metadata: {
    extractedAt: string;
    wordCount: number;
    processingTime: number;
  };
}

export interface ParseOptions {
  formats: DocumentFormat[];
  onProgress?: (progress: number) => void;
  customPrompt?: string;
  includeMetadata?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatGPTContent {
  title: string;
  text: string;
  messages: ChatMessage[];
}

/**
 * Platform Detection Utility
 */
export class PlatformDetector {
  private static readonly PLATFORM_PATTERNS: Record<SupportedPlatform, RegExp> = {
    [SupportedPlatform.CHATGPT]: /chatgpt\.com\/share\/([a-f0-9-]+)/i,
    [SupportedPlatform.GOOGLE_DOCS]: /docs\.google\.com\/document\/d\/([a-zA-Z0-9-_]+)/i,
    [SupportedPlatform.NOTION]: /notion\.so\/([a-zA-Z0-9-]+)/i,
    [SupportedPlatform.GITHUB_GIST]: /gist\.github\.com\/([a-f0-9]+)/i,
    [SupportedPlatform.PASTEBIN]: /pastebin\.com\/([a-zA-Z0-9]+)/i,
    [SupportedPlatform.HACKMD]: /hackmd\.io\/([a-zA-Z0-9-_]+)/i
  };

  static detectPlatform(url: string): PlatformInfo {
    for (const [platform, pattern] of Object.entries(this.PLATFORM_PATTERNS)) {
      const match = url.match(pattern);
      if (match) {
        return {
          platform: platform as SupportedPlatform,
          shareId: match[1],
          isValid: true,
          requiresAuth: this.requiresAuthentication(platform as SupportedPlatform)
        };
      }
    }
    
    return {
      platform: SupportedPlatform.CHATGPT,
      shareId: '',
      isValid: false,
      requiresAuth: false
    };
  }

  private static requiresAuthentication(platform: SupportedPlatform): boolean {
    return [SupportedPlatform.NOTION].includes(platform);
  }
}

/**
 * Content Extraction Base Class
 */
export abstract class ContentExtractor {
  abstract extractContent(url: string, shareId: string): Promise<RawContent>;
  
  protected async fetchWithRetry(url: string, options: RequestInit = {}, retries = 3): Promise<Response> {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, {
          ...options,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; ContentBot/1.0)',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            ...options.headers
          }
        });
        
        if (response.ok) {
          return response;
        }
        
        if (i === retries - 1) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
    
    throw new Error('Max retries exceeded');
  }
}

/**
 * ChatGPT Share Link Extractor
 */
export class ChatGPTExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    try {
      const response = await this.fetchWithRetry(url);
      const html = await response.text();
      
      const content = this.parseChatGPTHTML(html);
      
      return {
        platform: SupportedPlatform.CHATGPT,
        rawText: content.text,
        structure: content.messages,
        metadata: {
          title: content.title,
          messageCount: content.messages.length,
          extractedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      throw new Error(`ChatGPT extraction failed: ${error.message}`);
    }
  }

  private parseChatGPTHTML(html: string): ChatGPTContent {
    // Basic HTML parsing for ChatGPT share links
    // In real implementation, we'd use a proper HTML parser
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(' - ChatGPT', '') : 'ChatGPT Conversation';
    
    // Extract conversation content
    // This is a simplified version - actual implementation would need more robust parsing
    const messages: ChatMessage[] = [];
    
    // Look for conversation patterns in the HTML
    const messagePattern = /<div[^>]*data-message[^>]*>(.*?)<\/div>/gs;
    const messageMatches = html.match(messagePattern) || [];
    
    messageMatches.forEach((match, index) => {
      // Simple content extraction
      const content = match.replace(/<[^>]*>/g, '').trim();
      if (content.length > 10) {
        messages.push({
          role: index % 2 === 0 ? 'user' : 'assistant',
          content,
          timestamp: new Date().toISOString()
        });
      }
    });
    
    // Fallback: extract all text content
    const textContent = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                            .replace(/<[^>]*>/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim();
    
    if (messages.length === 0 && textContent) {
      // If no structured messages found, create a single message
      messages.push({
        role: 'assistant',
        content: textContent.substring(0, 10000), // Limit to prevent huge content
        timestamp: new Date().toISOString()
      });
    }

    return {
      title,
      text: messages.map(m => `**${m.role}**: ${m.content}`).join('\n\n'),
      messages
    };
  }
}

/**
 * Google Docs Extractor
 */
export class GoogleDocsExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    try {
      // Try export URL first
      const exportUrl = `https://docs.google.com/document/d/${shareId}/export?format=txt`;
      
      let response = await this.fetchWithRetry(exportUrl);
      let text: string;
      
      if (response.ok) {
        text = await response.text();
      } else {
        // Fallback: try to get the document directly
        response = await this.fetchWithRetry(url);
        const html = await response.text();
        text = this.extractTextFromGoogleDocsHTML(html);
      }
      
      return {
        platform: SupportedPlatform.GOOGLE_DOCS,
        rawText: text,
        structure: this.parseGoogleDocStructure(text),
        metadata: {
          title: this.extractTitle(text),
          extractedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      throw new Error(`Google Docs extraction failed: ${error.message}`);
    }
  }

  private extractTextFromGoogleDocsHTML(html: string): string {
    // Remove scripts and styles
    const cleanHtml = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    
    // Extract text content
    return cleanHtml.replace(/<[^>]*>/g, ' ')
                   .replace(/\s+/g, ' ')
                   .trim();
  }

  private parseGoogleDocStructure(text: string): Record<string, unknown> {
    // Basic structure parsing for Google Docs
    const lines = text.split('\n').filter(line => line.trim());
    const sections = [];
    let currentSection = { heading: '', content: '' };
    
    for (const line of lines) {
      if (line.length < 100 && !line.includes('.') && line === line.toUpperCase()) {
        // Likely a heading
        if (currentSection.heading) {
          sections.push(currentSection);
        }
        currentSection = { heading: line, content: '' };
      } else {
        currentSection.content += line + '\n';
      }
    }
    
    if (currentSection.heading || currentSection.content) {
      sections.push(currentSection);
    }
    
    return { sections };
  }

  private extractTitle(text: string): string {
    const lines = text.split('\n').filter(line => line.trim());
    return lines[0]?.substring(0, 100) || 'Google Document';
  }
}

/**
 * Content Structuring Service
 */
export class ContentStructuringService extends BaseService {
  constructor() {
    super('ContentStructuringService');
  }

  async structureContent(rawContent: RawContent): Promise<ServiceResult<StructuredContent>> {
    return this.execute(
      async () => {
        const prompt = this.buildStructuringPrompt(rawContent);
        
        const aiResult = await this.geminiAIService.processText(prompt);
        
        if (!aiResult.success) {
          throw new Error('AI processing failed: ' + aiResult.error);
        }

        const structured = this.parseAIResponse(aiResult.data);
        
        return {
          title: structured.title,
          summary: structured.summary,
          sections: structured.sections,
          keyPoints: structured.keyPoints,
          tags: structured.tags || [],
          metadata: {
            originalPlatform: rawContent.platform,
            wordCount: this.countWords(rawContent.rawText),
            processingDate: new Date().toISOString(),
            aiConfidence: structured.confidence || 0.8
          }
        };
      },
      'structureContent',
      { platform: rawContent.platform }
    );
  }

  private buildStructuringPrompt(content: RawContent): string {
    return `
Analyze and structure the following content from ${content.platform}:

${content.rawText}

Please provide a structured analysis in JSON format:
{
  "title": "Main title or topic",
  "summary": "Brief 2-3 sentence summary",
  "sections": [
    {
      "heading": "Section title",
      "content": "Section content",
      "type": "introduction|main|conclusion|appendix"
    }
  ],
  "keyPoints": [
    "Important point 1",
    "Important point 2"
  ],
  "tags": ["relevant", "tags"],
  "confidence": 0.95
}

Focus on:
1. Clear hierarchical structure
2. Main ideas and supporting details
3. Actionable insights
4. Logical flow and organization

Return ONLY the JSON, no additional text.
    `;
  }

  private parseAIResponse(response: string): Record<string, unknown> {
    try {
      // Clean the response
      let cleanResponse = response.trim();
      
      // Remove markdown code blocks if present
      if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      }
      
      const parsed = JSON.parse(cleanResponse);
      
      // Validate required fields
      if (!parsed.title || !parsed.summary || !parsed.sections) {
        throw new Error('Invalid AI response format');
      }
      
      return parsed;
    } catch (error) {
      // Fallback parsing if JSON parsing fails
      logger.error('Failed to parse AI response, using fallback', 'ContentStructuringService', { error: error.message });
      
      return {
        title: 'Document Analysis',
        summary: 'Content extracted from shared link',
        sections: [
          {
            heading: 'Content',
            content: response,
            type: 'main'
          }
        ],
        keyPoints: ['Content extracted from shared link'],
        tags: ['imported'],
        confidence: 0.5
      };
    }
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).length;
  }
}

/**
 * Main ShareLink Parser Service
 */
export class ShareLinkParserService extends BaseService {
  private contentExtractors: Map<SupportedPlatform, ContentExtractor>;
  private contentStructuringService: ContentStructuringService;
  private geminiAIService: GeminiAIService;

  constructor() {
    super('ShareLinkParserService');
    
    // Initialize extractors
    this.contentExtractors = new Map([
      [SupportedPlatform.CHATGPT, new ChatGPTExtractor()],
      [SupportedPlatform.GOOGLE_DOCS, new GoogleDocsExtractor()]
    ]);
    
    this.contentStructuringService = new ContentStructuringService();
    this.geminiAIService = new GeminiAIService();
  }

  async processShareLink(url: string, options: ParseOptions): Promise<ServiceResult<DocumentResult>> {
    const startTime = Date.now();
    
    return this.execute(
      async () => {
        options.onProgress?.(10);
        
        // 1. Detect platform
        const platformInfo = PlatformDetector.detectPlatform(url);
        
        if (!platformInfo.isValid) {
          throw new Error('Unsupported or invalid share link');
        }
        
        options.onProgress?.(25);
        
        // 2. Extract content
        const extractor = this.contentExtractors.get(platformInfo.platform);
        if (!extractor) {
          throw new Error(`No extractor available for platform: ${platformInfo.platform}`);
        }
        
        const rawContent = await extractor.extractContent(url, platformInfo.shareId);
        options.onProgress?.(50);
        
        // 3. Structure content with AI
        const structuredResult = await this.contentStructuringService.structureContent(rawContent);
        
        if (!structuredResult.success) {
          throw new Error('Failed to structure content: ' + structuredResult.error);
        }
        
        const structuredContent = structuredResult.data!;
        options.onProgress?.(75);
        
        // 4. Generate documents
        const documents = await this.generateDocuments(structuredContent, options.formats);
        options.onProgress?.(100);
        
        return {
          url,
          platform: platformInfo.platform,
          content: structuredContent,
          documents,
          metadata: {
            extractedAt: new Date().toISOString(),
            wordCount: structuredContent.metadata.wordCount,
            processingTime: Date.now() - startTime
          }
        };
      },
      'processShareLink',
      { url, platform: PlatformDetector.detectPlatform(url).platform }
    );
  }

  private async generateDocuments(content: StructuredContent, formats: DocumentFormat[]): Promise<GeneratedDocument[]> {
    const documents: GeneratedDocument[] = [];
    
    for (const format of formats) {
      switch (format) {
        case DocumentFormat.MARKDOWN:
          documents.push(await this.generateMarkdown(content));
          break;
        case DocumentFormat.DOCX:
          documents.push(await this.generateDOCX(content));
          break;
        case DocumentFormat.PDF:
          documents.push(await this.generatePDF(content));
          break;
      }
    }
    
    return documents;
  }

  private async generateMarkdown(content: StructuredContent): Promise<GeneratedDocument> {
    const markdown = `# ${content.title}

## Summary
${content.summary}

${content.sections.map(section => `
## ${section.heading}
${section.content}
`).join('')}

## Key Points
${content.keyPoints.map(point => `- ${point}`).join('\n')}

${content.tags.length > 0 ? `
## Tags
${content.tags.map(tag => `\`${tag}\``).join(' ')}
` : ''}

---
*Generated from ${content.metadata.originalPlatform} on ${new Date(content.metadata.processingDate).toLocaleString()}*
*Word count: ${content.metadata.wordCount} | AI Confidence: ${(content.metadata.aiConfidence * 100).toFixed(1)}%*
`;

    const blob = new Blob([markdown], { type: 'text/markdown' });
    
    return {
      format: DocumentFormat.MARKDOWN,
      filename: this.generateFilename(content.title, 'md'),
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size
    };
  }

  private async generateDOCX(content: StructuredContent): Promise<GeneratedDocument> {
    // For now, generate as text - would need docx library for proper DOCX
    const docContent = `${content.title}\n\nSummary:\n${content.summary}\n\n${content.sections.map(section => `${section.heading}\n${section.content}\n`).join('\n')}`;
    
    const blob = new Blob([docContent], { type: 'text/plain' });
    
    return {
      format: DocumentFormat.DOCX,
      filename: this.generateFilename(content.title, 'txt'), // temporary
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size
    };
  }

  private async generatePDF(content: StructuredContent): Promise<GeneratedDocument> {
    // For now, generate as text - would need PDF library for proper PDF
    const pdfContent = `${content.title}\n\nSummary:\n${content.summary}\n\n${content.sections.map(section => `${section.heading}\n${section.content}\n`).join('\n')}`;
    
    const blob = new Blob([pdfContent], { type: 'text/plain' });
    
    return {
      format: DocumentFormat.PDF,
      filename: this.generateFilename(content.title, 'txt'), // temporary
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size
    };
  }

  private generateFilename(title: string, extension: string): string {
    const cleanTitle = title
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 50);
    
    const timestamp = new Date().toISOString().split('T')[0];
    
    return `${cleanTitle}-${timestamp}.${extension}`;
  }
}

// Export singleton instance
export const shareLinkParserService = new ShareLinkParserService();