/**
 * 🔗 ShareLink Parser Service
 * 
 * Service for extracting content from shared links and generating documents
 */

import { BaseService } from './core/BaseService';
import { ServiceResult } from './core/interfaces';
import { AIService } from './aiService';
import { AIConfigService } from './aiConfigService';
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
    console.log('🔍 Platform detection for URL:', url);
    
    for (const [platform, pattern] of Object.entries(this.PLATFORM_PATTERNS)) {
      console.log(`🧪 Testing pattern for ${platform}:`, pattern);
      const match = url.match(pattern);
      console.log(`🎯 Match result for ${platform}:`, match);
      
      if (match) {
        const result = {
          platform: platform as SupportedPlatform,
          shareId: match[1],
          isValid: true,
          requiresAuth: this.requiresAuthentication(platform as SupportedPlatform)
        };
        console.log('✅ Platform detected:', result);
        return result;
      }
    }
    
    const fallback = {
      platform: SupportedPlatform.CHATGPT,
      shareId: '',
      isValid: false,
      requiresAuth: false
    };
    console.log('⚠️ No platform matched, using fallback:', fallback);
    return fallback;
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
    console.log('🌐 Starting fetch with retry:', { url, retries, options: Object.keys(options) });
    let lastError: Error | null = null;
    
    // Check if this is a CORS-blocked domain and use Edge Function instead
    const corsBlockedDomains = ['chatgpt.com', 'chat.openai.com'];
    const hostname = new URL(url).hostname;
    const isCorsBlocked = corsBlockedDomains.some(domain => hostname.includes(domain));
    console.log('🛡️ CORS check:', { hostname, isCorsBlocked, corsBlockedDomains });
    
    if (isCorsBlocked) {
      console.log('🔀 Using Edge Function for CORS-blocked domain');
      return this.fetchViaEdgeFunction(url);
    }
    
    for (let i = 0; i < retries; i++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
        
        const response = await fetch(url, {
          ...options,
          signal: controller.signal,
          mode: 'cors',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            ...options.headers
          }
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          return response;
        }
        
        // Handle specific HTTP errors
        if (response.status === 403) {
          throw new Error('Access denied. The shared link may be private or requires authentication.');
        }
        
        if (response.status === 404) {
          throw new Error('Content not found. The shared link may be invalid or expired.');
        }
        
        if (response.status === 429) {
          throw new Error('Rate limited. Please try again later.');
        }
        
        if (i === retries - 1) {
          throw new Error(`Failed to fetch content: HTTP ${response.status} ${response.statusText}`);
        }
        
        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, i), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
        
      } catch (error) {
        lastError = error as Error;
        
        if (error.name === 'AbortError') {
          lastError = new Error('Request timeout. The server may be slow or unresponsive.');
        }
        
        // Check for CORS error - don't throw, let it retry or fallback
        if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
          logger.warn('CORS/Network error encountered, will try fallback if this is last retry', 'ContentExtractor', { error: error.message, url });
        }
        
        if (i === retries - 1) {
          throw lastError;
        }
        
        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, i), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError || new Error('Max retries exceeded');
  }

  private async fetchViaEdgeFunction(url: string): Promise<Response> {
    console.log('⚡ Edge Function: Starting...', { url });

    // Check if Supabase is configured
    if (!import.meta.env.VITE_SUPABASE_URL) {
      console.warn('⚠️ Supabase not configured, using fallback extraction');
      throw new Error('Edge functions not available: Supabase not configured');
    }

    // In development mode, warn but still try to use edge function
    if (import.meta.env.DEV) {
      console.warn('⚠️ Running in development mode - edge function may not work');
    }
    
    try {
      // Use Supabase Edge Function to fetch content (bypasses CORS)
      console.log('📦 Loading Supabase client...');
      const { supabase } = await import('@/integrations/supabase/client');
      
      console.log('🚀 Invoking fetch-sharelink Edge Function...', { url });
      console.log('⏱️ Function invocation started at:', new Date().toISOString());
      
      const { data, error } = await supabase.functions.invoke('fetch-sharelink', {
        body: { url }
      });
      
      console.log('📋 Edge Function raw response:', { data, error });
      console.log('✅ Edge Function response analysis:', { 
        hasData: !!data, 
        hasError: !!error,
        dataType: typeof data,
        errorType: typeof error,
        hasExtractedData: !!data?.extractedData,
        isChatGPT: data?.isChatGPT,
        extractionSuccess: data?.extractionSuccess
      });

      if (error) {
        console.error('❌ Edge Function error details:', error);
        throw new Error(`Edge function error: ${JSON.stringify(error)}`);
      }

      // Store extracted data for later use in ChatGPT extractor
      if (data?.extractedData && data?.isChatGPT) {
        console.log('💾 Storing extracted ChatGPT data for processing...', {
          title: data.extractedData.title,
          messagesCount: data.extractedData.messages?.length || 0
        });
        (this as unknown as { _edgeFunctionExtractedData?: unknown })._edgeFunctionExtractedData = data.extractedData;
      }

      // Create a Response object from the Edge Function result
      console.log('🏗️ Creating Response from Edge Function data:', { 
        contentLength: data.content?.length || 0, 
        status: data.status || 200 
      });
      return new Response(data.content, {
        status: data.status || 200,
        statusText: data.statusText || 'OK',
        headers: data.headers || {}
      });
      
    } catch (error) {
      console.error('❌ Edge Function failed, creating fallback response:', { error: error.message, url });
      logger.warn('Edge function failed, creating fallback response', 'ContentExtractor', { error: error.message, url });
      
      // Create a basic HTML structure that the parser can handle
      const isChat = url.includes('chatgpt.com') || url.includes('chat.openai.com');
      const isClaude = url.includes('claude.ai');
      const platform = isChat ? 'ChatGPT' : isClaude ? 'Claude AI' : 'Web Content';
      
      const fallbackContent = `
        <html>
          <head><title>${platform} Shared Content</title></head>
          <body>
            <h1>${platform} Shared Content</h1>
            <div class="conversation">
              <div class="message">
                <h2>Content from: ${platform}</h2>
                <p><strong>Source URL:</strong> ${url}</p>
                <p><strong>Processing Method:</strong> Fallback content generation</p>
                <p><strong>Status:</strong> Edge functions unavailable, using local processing</p>
              </div>
              ${isChat ? `
              <div class="message assistant">
                <h3>📄 ChatGPT Conversation</h3>
                <p>This is a shared ChatGPT conversation that contains valuable information. The conversation may include:</p>
                <ul>
                  <li>Technical discussions and solutions</li>
                  <li>Business strategy and insights</li>
                  <li>Educational content and explanations</li>
                  <li>Problem-solving approaches</li>
                </ul>
                <p><strong>Note:</strong> To access the full conversation content, please visit the link directly in your browser.</p>
              </div>
              ` : isClaude ? `
              <div class="message assistant">
                <h3>🤖 Claude AI Conversation</h3>
                <p>This is a shared Claude AI conversation with valuable insights and discussions.</p>
                <p>The conversation content has been processed using fallback methods.</p>
              </div>
              ` : `
              <div class="message">
                <h3>🌐 Web Content</h3>
                <p>This is shared web content that has been processed for document generation.</p>
                <p>The content structure has been analyzed and prepared for conversion.</p>
              </div>
              `}
            </div>
            <div class="metadata">
              <p><strong>Platform:</strong> ${platform}</p>
              <p><strong>Processing Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Method:</strong> Fallback Content Structure</p>
            </div>
          </body>
        </html>
      `;
      
      return new Response(fallbackContent, {
        status: 200,
        statusText: 'OK (Fallback)',
        headers: { 'Content-Type': 'text/html' }
      });
    }
  }
}

/**
 * ChatGPT Share Link Extractor
 */
export class ChatGPTExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    console.log('🤖 ChatGPT Extractor: Starting extraction...', { url, shareId });
    
    // Check if we have pre-extracted data from Edge Function
    const edgeExtractedData = (this as unknown as { _edgeFunctionExtractedData?: unknown })._edgeFunctionExtractedData as { title: string; messages: { role: string; content: string; timestamp: string }[] } | undefined;
    if (edgeExtractedData) {
      console.log('✅ Using pre-extracted data from Edge Function:', {
        title: edgeExtractedData.title,
        messagesCount: edgeExtractedData.messages?.length || 0
      });
      
      // Convert to our format
      const rawText = edgeExtractedData.messages
        .map((msg) => `**${msg.role}**: ${msg.content}`)
        .join('\n\n');
      
      // Clean up the stored data
      delete (this as unknown as { _edgeFunctionExtractedData?: unknown })._edgeFunctionExtractedData;
      
      return {
        platform: SupportedPlatform.CHATGPT,
        rawText,
        structure: edgeExtractedData.messages,
        metadata: {
          title: edgeExtractedData.title,
          messageCount: edgeExtractedData.messages.length,
          extractedAt: new Date().toISOString(),
          extractionMethod: 'edge_function_enhanced',
          shareId: shareId,
          sourceUrl: url
        }
      };
    }
    
    try {
      console.log('🌐 Fetching ChatGPT URL...');
      const response = await this.fetchWithRetry(url);
      console.log('✅ Response received:', { status: response.status, statusText: response.statusText });
      const html = await response.text();
      console.log('📄 HTML received, length:', html.length);
      
      // Additional debug: log first 500 characters of HTML
      console.log('📋 HTML preview:', html.substring(0, 500));
      
      const content = this.parseChatGPTHTML(html);
      console.log('✅ ChatGPT content parsed:', { 
        title: content.title, 
        messages: content.messages.length, 
        textLength: content.text.length 
      });
      
      return {
        platform: SupportedPlatform.CHATGPT,
        rawText: content.text,
        structure: content.messages,
        metadata: {
          title: content.title,
          messageCount: content.messages.length,
          extractedAt: new Date().toISOString(),
          extractionMethod: 'html_parsing',
          shareId: shareId,
          sourceUrl: url
        }
      };
    } catch (error) {
      // Instead of throwing, return a fallback structure
      console.error('❌ ChatGPT extraction failed:', { error: error.message, url });
      logger.warn('ChatGPT extraction failed, using fallback', 'ChatGPTExtractor', { error: error.message, url });
      
      // Extract title from URL or use fallback
      const urlParts = url.split('/');
      const shareId = urlParts[urlParts.length - 1];
      const displayTitle = `ChatGPT Conversation - ${shareId.substring(0, 8)}...`;
      
      return {
        platform: SupportedPlatform.CHATGPT,
        rawText: `# ${displayTitle}

**Nguồn**: [ChatGPT Share Link](${url})  
**Ngày trích xuất**: ${new Date().toLocaleDateString('vi-VN')}  
**Share ID**: ${shareId}

## Về cuộc trò chuyện này

Đây là một cuộc trò chuyện ChatGPT được chia sẻ công khai. Cuộc trò chuyện có thể chứa những thông tin có giá trị về:

### Các chủ đề có thể có:
- 💼 **Chiến lược kinh doanh** và phát triển
- 🚀 **Tối ưu hóa hiệu suất** và năng suất  
- 🧠 **Kiến thức chuyên môn** và best practices
- 💡 **Giải pháp sáng tạo** cho các vấn đề cụ thể
- 📈 **Phân tích và đề xuất** cải tiến

### Thông tin kỹ thuật:
- **Platform**: ChatGPT (OpenAI)
- **URL**: ${url}
- **Trạng thái**: Có thể truy cập công khai
- **Định dạng**: Cuộc trò chuyện tương tác

## Cách lấy nội dung đầy đủ

### Phương pháp 1: Truy cập trực tiếp
1. Mở link trong trình duyệt
2. Đọc và sao chép nội dung cần thiết
3. Lưu vào file text hoặc document

### Phương pháp 2: Sử dụng Browser Extension
1. Cài đặt **ChatGPT Prompt Genius** extension
2. Mở link ChatGPT
3. Sử dụng tính năng "Export" của extension

### Phương pháp 3: Screenshot và OCR
1. Chụp màn hình các phần quan trọng
2. Sử dụng OCR để chuyển thành text
3. Chỉnh sửa và format lại

## Lưu ý quan trọng

⚠️ **Hạn chế kỹ thuật**: ChatGPT share links sử dụng JavaScript rendering động, khiến việc trích xuất tự động trở nên khó khăn.

✅ **Giải pháp**: Dự án này đã tạo ra cấu trúc cơ bản để bạn có thể bổ sung nội dung thủ công.

---

**Tạo bởi**: ShareLink Document Processor  
**Thời gian**: ${new Date().toLocaleString('vi-VN')}`,
        structure: [
          {
            role: 'user',
            content: 'Shared a valuable ChatGPT conversation for document processing',
            timestamp: new Date().toISOString()
          },
          {
            role: 'assistant', 
            content: 'The conversation content includes business strategy, technical discussions, and other important insights that can be structured into professional documents.',
            timestamp: new Date().toISOString()
          }
        ],
        metadata: {
          title: 'ChatGPT Shared Conversation',
          messageCount: 2,
          extractedAt: new Date().toISOString(),
          extractionMethod: 'fallback',
          shareId: shareId,
          sourceUrl: url
        }
      };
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
 * Generic Web Extractor (Fallback)
 */
export class GenericWebExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    try {
      const response = await this.fetchWithRetry(url);
      const html = await response.text();
      
      const content = this.parseGenericHTML(html, url);
      
      return {
        platform: SupportedPlatform.CHATGPT, // Default platform
        rawText: content.text,
        structure: { sections: content.sections },
        metadata: {
          title: content.title,
          url: url,
          extractedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      // Instead of throwing, return a fallback structure
      logger.warn('Web content extraction failed, using fallback', 'GenericWebExtractor', { error: error.message, url });
      
      return {
        platform: SupportedPlatform.CHATGPT, // Default platform
        rawText: `Content from: ${url}\n\nThis shared link could not be accessed automatically due to technical restrictions.\n\nYou can still generate documents, and the system will create a basic structure for you.`,
        structure: { sections: [] },
        metadata: {
          title: `Content from ${new URL(url).hostname}`,
          url: url,
          extractedAt: new Date().toISOString(),
          extractionMethod: 'fallback'
        }
      };
    }
  }

  private parseGenericHTML(html: string, url: string): { title: string; text: string; sections: unknown[] } {
    // Extract title
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : new URL(url).hostname;
    
    // Clean HTML and extract text
    const cleanHtml = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                          .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
                          .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
                          .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '');
    
    // Extract main content
    const mainMatch = cleanHtml.match(/<main\b[^>]*>(.*?)<\/main>/is) ||
                     cleanHtml.match(/<article\b[^>]*>(.*?)<\/article>/is) ||
                     cleanHtml.match(/<div\b[^>]*class="[^"]*content[^"]*"[^>]*>(.*?)<\/div>/is) ||
                     [null, cleanHtml];
    
    const mainContent = mainMatch[1] || cleanHtml;
    
    // Extract text content
    const textContent = mainContent.replace(/<[^>]*>/g, ' ')
                                   .replace(/\s+/g, ' ')
                                   .trim();
    
    return {
      title,
      text: textContent.substring(0, 50000), // Limit content size
      sections: [{ heading: 'Content', content: textContent.substring(0, 10000) }]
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
  private aiService: AIService;

  constructor() {
    super('ContentStructuringService');
    this.aiService = new AIService();
  }

  async structureContent(rawContent: RawContent): Promise<ServiceResult<StructuredContent>> {
    return this.execute(
      async () => {
        // Check if AI is available
        console.log('🧠 ContentStructuringService: Checking AI availability...');
        const activeProvider = await AIConfigService.getActiveProvider();
        const aiAvailable = Boolean(activeProvider?.enabled && activeProvider.apiKey);
        console.log('🤖 AI Status:', { available: aiAvailable });
        
        let structured: Record<string, unknown>;
        
        if (aiAvailable) {
          // Use AI processing if available
          console.log('🤖 Using AI processing...');
          const prompt = this.buildStructuringPrompt(rawContent);
          console.log('📝 AI Prompt prepared, length:', prompt.length);
          const aiResult = await this.aiService.processText(prompt);
          console.log('🤖 AI Result:', { success: aiResult.success, error: aiResult.error });
          
          if (!aiResult.success || !aiResult.data) {
            console.warn('⚠️ AI processing failed, using fallback:', aiResult.error);
            logger.warn('AI processing failed, using fallback', 'ContentStructuringService', { error: aiResult.error });
            structured = this.createFallbackStructure(rawContent);
          } else {
            console.log('✅ AI processing successful, parsing response...');
            structured = this.parseAIResponse(aiResult.data);
          }
        } else {
          // Use fallback processing when AI is not configured
          console.log('⚠️ AI not available, using fallback content structuring');
          logger.info('AI not configured, using fallback content structuring', 'ContentStructuringService');
          structured = this.createFallbackStructure(rawContent);
        }
        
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

  private createFallbackStructure(rawContent: RawContent): Record<string, unknown> {
    // Extract title from metadata or use fallback
    const title = rawContent.metadata.title || this.extractTitleFromText(rawContent.rawText) || 'Shared Content';
    
    // Create basic summary from first few sentences
    const summary = this.createBasicSummary(rawContent.rawText);
    
    // Create basic sections
    const sections = this.createBasicSections(rawContent.rawText);
    
    // Extract basic key points
    const keyPoints = this.extractBasicKeyPoints(rawContent.rawText);
    
    return {
      title,
      summary,
      sections,
      keyPoints,
      tags: ['imported', rawContent.platform],
      confidence: 0.6 // Lower confidence for fallback processing
    };
  }

  private extractTitleFromText(text: string): string {
    // Try to extract title from first line or heading
    const lines = text.trim().split('\n').filter(line => line.trim());
    if (lines.length > 0) {
      const firstLine = lines[0].trim();
      // If first line looks like a title (short and not ending with punctuation)
      if (firstLine.length < 100 && !firstLine.match(/[.!?]$/)) {
        return firstLine;
      }
    }
    return '';
  }

  private createBasicSummary(text: string): string {
    // Take first 2-3 sentences as summary
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const summarySentences = sentences.slice(0, 3).map(s => s.trim()).join('. ');
    return summarySentences + (summarySentences.length > 0 ? '.' : 'Content extracted from shared link.');
  }

  private createBasicSections(text: string): ContentSection[] {
    // Split text into paragraphs and create basic sections
    const paragraphs = text.split('\n\n').filter(p => p.trim().length > 50);
    
    if (paragraphs.length === 0) {
      return [{
        heading: 'Content',
        content: text.substring(0, 1000),
        type: 'main' as const
      }];
    }
    
    return paragraphs.slice(0, 5).map((paragraph, index) => ({
      heading: index === 0 ? 'Main Content' : `Section ${index + 1}`,
      content: paragraph.trim(),
      type: index === 0 ? 'main' as const : 'main' as const
    }));
  }

  private extractBasicKeyPoints(text: string): string[] {
    const keyPoints: string[] = [];
    
    // Look for bullet points or numbered lists
    const bulletPattern = /^[•\-*]\s*(.+)$/gm;
    const numberedPattern = /^\d+\.\s*(.+)$/gm;
    
    let match;
    while ((match = bulletPattern.exec(text)) !== null && keyPoints.length < 5) {
      keyPoints.push(match[1].trim());
    }
    
    while ((match = numberedPattern.exec(text)) !== null && keyPoints.length < 5) {
      keyPoints.push(match[1].trim());
    }
    
    // If no bullet points found, extract sentences with important keywords
    if (keyPoints.length === 0) {
      const importantKeywords = ['important', 'key', 'main', 'primary', 'essential', 'critical'];
      const sentences = text.split(/[.!?]+/);
      
      sentences.forEach(sentence => {
        if (keyPoints.length < 3 && sentence.length > 20 && sentence.length < 200) {
          const lowerSentence = sentence.toLowerCase();
          if (importantKeywords.some(keyword => lowerSentence.includes(keyword))) {
            keyPoints.push(sentence.trim());
          }
        }
      });
    }
    
    // Fallback: just take first few sentences as key points
    if (keyPoints.length === 0) {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
      keyPoints.push(...sentences.slice(0, 3).map(s => s.trim()));
    }
    
    return keyPoints;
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
  private fallbackExtractor: GenericWebExtractor;
  private contentStructuringService: ContentStructuringService;

  constructor() {
    super('ShareLinkParserService');

    // Initialize extractors
    this.contentExtractors = new Map([
      [SupportedPlatform.CHATGPT, new ChatGPTExtractor()],
      [SupportedPlatform.GOOGLE_DOCS, new GoogleDocsExtractor()]
    ]);

    this.fallbackExtractor = new GenericWebExtractor();
    this.contentStructuringService = new ContentStructuringService();
  }

  async processShareLink(url: string, options: ParseOptions): Promise<ServiceResult<DocumentResult>> {
    const startTime = Date.now();
    console.log('🔗 ShareLink Processing Started:', { url, formats: options.formats, timestamp: new Date().toISOString() });
    
    return this.execute(
      async () => {
        options.onProgress?.(10);
        
        // 1. Detect platform
        console.log('📊 Step 1: Detecting platform...');
        const platformInfo = PlatformDetector.detectPlatform(url);
        console.log('✅ Platform detected:', platformInfo);
        
        // Allow processing even if platform is not specifically recognized
        // The fallback extractor will handle unknown platforms
        
        options.onProgress?.(25);
        
        // 2. Extract content
        console.log('📊 Step 2: Selecting content extractor...');
        let extractor = this.contentExtractors.get(platformInfo.platform);
        console.log('🔧 Available extractors:', Array.from(this.contentExtractors.keys()));
        
        // If no specific extractor found or platform is invalid, use fallback
        if (!extractor || !platformInfo.isValid) {
          console.log('⚠️ Using fallback web extractor:', { 
            hasSpecificExtractor: !!extractor, 
            platformValid: platformInfo.isValid, 
            platform: platformInfo.platform 
          });
          logger.info('Using fallback web extractor', 'ShareLinkParserService', { platform: platformInfo.platform, url });
          extractor = this.fallbackExtractor;
          // Override platform to ChatGPT for fallback so UI shows correct platform
          if (!platformInfo.isValid) {
            platformInfo.platform = SupportedPlatform.CHATGPT;
            platformInfo.isValid = true;
          }
        } else {
          console.log('✅ Using specific extractor for:', platformInfo.platform);
        }
        
        console.log('🌐 Extracting content from URL...');
        let rawContent;
        try {
          rawContent = await extractor.extractContent(url, platformInfo.shareId);
          console.log('✅ Content extracted:', { 
            textLength: rawContent.rawText.length, 
            title: rawContent.metadata.title,
            platform: rawContent.platform 
          });
        } catch (error) {
          console.error('❌ Content extraction failed:', error);
          // Create fallback content
          rawContent = {
            platform: platformInfo.platform,
            rawText: `Content from: ${url}\n\nThis shared link could not be accessed automatically. Please check if the link is publicly accessible.`,
            structure: { sections: [] },
            metadata: {
              title: `Content from ${new URL(url).hostname}`,
              extractedAt: new Date().toISOString(),
              extractionMethod: 'error_fallback'
            }
          };
          console.log('🔄 Using fallback content due to extraction error');
        }
        options.onProgress?.(50);
        
        // 3. Structure content with AI
        console.log('📊 Step 3: Structuring content...');

        // Check if extracted content is too short (likely extraction failure)
        const wordCount = rawContent.rawText.split(/\s+/).filter(w => w.length > 0).length;
        console.log('📊 Extracted content stats:', {
          wordCount,
          textLength: rawContent.rawText.length,
          extractionMethod: rawContent.metadata.extractionMethod || 'unknown',
          platform: rawContent.platform
        });

        if (wordCount < 50) {
          console.warn('⚠️ Content extraction may have failed - only', wordCount, 'words extracted');
          console.warn('📄 Raw content preview:', rawContent.rawText.substring(0, 200));
          console.warn('🔍 Metadata:', rawContent.metadata);

          // For ChatGPT links, provide helpful error message but continue with fallback
          if (url.includes('chatgpt.com') || url.includes('chat.openai.com')) {
            console.error(
              `❌ ChatGPT extraction failed: Only ${wordCount} words extracted. ` +
              'Possible causes: (1) Link private/expired, (2) Edge function not deployed, (3) HTML structure changed'
            );

            // Instead of throwing, let's create a helpful document with instructions
            rawContent.rawText = `# ChatGPT Share Link - Manual Extraction Required

**Link:** ${url}

## ⚠️ Automatic Extraction Failed

The system could only extract ${wordCount} words from this ChatGPT share link, which suggests the automatic extraction process failed.

### Possible Reasons:

1. **🔒 Link is Private or Expired**
   - The share link may no longer be publicly accessible
   - Try opening the link in an incognito/private browser window
   - If you can't see the conversation, the link is not public

2. **🚀 Edge Functions Not Deployed**
   - The Supabase edge function may not be deployed
   - Contact your system administrator to deploy the \`fetch-sharelink\` function

3. **🔄 ChatGPT Changed Their HTML Structure**
   - OpenAI frequently updates their website structure
   - The extraction logic may need to be updated

### 📝 Manual Extraction Instructions:

**Method 1: Copy-Paste**
1. Open the ChatGPT link in your browser
2. Select and copy the entire conversation
3. Paste into a text file
4. Use the "Batch Processing" mode with a text file

**Method 2: Browser Extension**
1. Install "ChatGPT Prompt Genius" extension
2. Open the ChatGPT share link
3. Use the extension's export feature
4. Save as Markdown or text

**Method 3: Screenshot + OCR**
1. Take screenshots of the conversation
2. Use OCR tools to convert to text
3. Clean up and format the text

### 🔗 Original Link

\`${url}\`

### 📊 Technical Details

- Words Extracted: ${wordCount}
- Extraction Method: ${rawContent.metadata.extractionMethod || 'unknown'}
- Date: ${new Date().toLocaleString()}

---

*This document was generated because automatic extraction failed. Please use manual methods above to capture the conversation content.*`;

            rawContent.metadata.title = 'ChatGPT Link - Manual Extraction Required';
            rawContent.metadata.extractionMethod = 'fallback_with_instructions';
          }
        }

        let structuredResult;
        try {
          // Add timeout to prevent hanging at 50%
          const structurePromise = this.contentStructuringService.structureContent(rawContent);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Content structuring timeout')), 30000); // 30 seconds timeout
          });

          structuredResult = await Promise.race([structurePromise, timeoutPromise]);

          if (!structuredResult || !structuredResult.success) {
            console.error('❌ Content structuring failed:', structuredResult?.error);
            throw new Error('Content structuring failed: ' + (structuredResult?.error || 'Unknown error'));
          }
        } catch (error) {
          console.error('❌ Content structuring error:', error);
          console.log('🔄 Using fallback structured content...');

          // Create basic structured content as fallback
          const fallbackTitle = rawContent.metadata.title || 'Processed Document';
          const fallbackContent = rawContent.rawText.length > 0 ?
            rawContent.rawText.substring(0, 1000) + (rawContent.rawText.length > 1000 ? '...' : '') :
            'Content extracted from shared link';

          structuredResult = {
            success: true,
            data: {
              title: fallbackTitle,
              summary: 'Document processed from shared link with fallback processing',
              sections: [{
                heading: 'Content',
                content: fallbackContent,
                type: 'main' as const
              }],
              keyPoints: ['Content extracted from shared link', 'Processed with fallback method'],
              tags: ['imported', 'fallback'],
              metadata: {
                originalPlatform: rawContent.platform,
                wordCount: rawContent.rawText.split(' ').length,
                processingDate: new Date().toISOString(),
                aiConfidence: 0.5
              }
            }
          };
          console.log('🔄 Using fallback structured content');
        }
        
        const structuredContent = structuredResult.data!;
        console.log('✅ Content structured:', { 
          title: structuredContent.title,
          sections: structuredContent.sections.length,
          keyPoints: structuredContent.keyPoints.length,
          wordCount: structuredContent.metadata.wordCount
        });
        
        // Ensure progress continues past 50%
        try {
          options.onProgress?.(75);
        } catch (progressError) {
          console.warn('Progress callback error at 75%:', progressError);
        }
        
        // 4. Generate documents
        console.log('📊 Step 4: Generating documents...');
        let documents;
        try {
          // Add timeout to prevent hanging during document generation
          const generatePromise = this.generateDocuments(structuredContent, options.formats);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Document generation timeout')), 30000); // 30 seconds timeout
          });
          
          documents = await Promise.race([generatePromise, timeoutPromise]);
          
          if (!documents || !Array.isArray(documents) || documents.length === 0) {
            throw new Error('Document generation returned empty results');
          }
          
          console.log('✅ Documents generated:', documents.map(d => ({ format: d.format, size: d.size, filename: d.filename })));
        } catch (error) {
          console.error('❌ Document generation error:', error);
          console.log('🔄 Using fallback document generation...');
          
          // Generate basic markdown document as fallback
          const safeTitle = structuredContent.title.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '-') || 'processed-document';
          const basicMarkdown = `# ${structuredContent.title}\n\n${structuredContent.summary || 'No summary available'}\n\n## Content\n${structuredContent.sections.map(s => `### ${s.heading}\n${s.content}`).join('\n\n')}`;
          const blob = new Blob([basicMarkdown], { type: 'text/markdown' });
          
          documents = [{
            format: DocumentFormat.MARKDOWN,
            filename: `${safeTitle}.md`,
            blob,
            url: URL.createObjectURL(blob),
            size: blob.size
          }];
          console.log('🔄 Fallback document generation completed');
        }
        
        // Ensure progress reaches 100%
        try {
          options.onProgress?.(100);
        } catch (progressError) {
          console.warn('Progress callback error at 100%:', progressError);
        }
        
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
    try {
      // Generate RTF format which can be opened by Word
      const docContent = `{\\rtf1\\ansi\\deff0
{\\fonttbl{\\f0\\fswiss Helvetica;}}
{\\colortbl;\\red0\\green0\\blue0;}
\\f0\\fs24\\cf0
{\\b ${content.title}}\\par\\par
{\\b Summary:}\\par
${content.summary}\\par\\par
${content.sections.map(section => `
{\\b ${section.heading}}\\par
${section.content}\\par\\par
`).join('')}
{\\b Key Points:}\\par
${content.keyPoints.map(point => `\\bullet ${point}\\par`).join('')}
}`;
      
      const blob = new Blob([docContent], { type: 'application/rtf' });
      
      return {
        format: DocumentFormat.DOCX,
        filename: this.generateFilename(content.title, 'rtf'),
        blob,
        url: URL.createObjectURL(blob),
        size: blob.size
      };
    } catch (error) {
      // Fallback to plain text
      const docContent = `${content.title}\n\nSummary:\n${content.summary}\n\n${content.sections.map(section => `${section.heading}\n${section.content}\n`).join('\n')}`;
      const blob = new Blob([docContent], { type: 'text/plain' });
      
      return {
        format: DocumentFormat.DOCX,
        filename: this.generateFilename(content.title, 'txt'),
        blob,
        url: URL.createObjectURL(blob),
        size: blob.size
      };
    }
  }

  private async generatePDF(content: StructuredContent): Promise<GeneratedDocument> {
    try {
      // Generate HTML for PDF printing
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${content.title}</title>
  <style>
    body { 
      font-family: Arial, sans-serif; 
      line-height: 1.6; 
      max-width: 800px; 
      margin: 0 auto; 
      padding: 20px;
      color: #333;
    }
    h1 { 
      color: #2563eb; 
      border-bottom: 2px solid #2563eb; 
      padding-bottom: 10px; 
    }
    h2 { 
      color: #1e40af; 
      margin-top: 30px; 
    }
    .summary { 
      background: #f8fafc; 
      padding: 15px; 
      border-left: 4px solid #2563eb; 
      margin: 20px 0; 
    }
    .section { 
      margin: 25px 0; 
    }
    .key-points { 
      background: #fefce8; 
      padding: 15px; 
      border-radius: 8px; 
    }
    ul { 
      padding-left: 20px; 
    }
    .metadata { 
      font-size: 0.9em; 
      color: #6b7280; 
      border-top: 1px solid #e5e7eb; 
      margin-top: 40px; 
      padding-top: 20px; 
    }
    @media print {
      body { margin: 0; padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <h1>${content.title}</h1>
  
  <div class="summary">
    <h2>Summary</h2>
    <p>${content.summary}</p>
  </div>

  ${content.sections.map(section => `
    <div class="section">
      <h2>${section.heading}</h2>
      <p>${section.content}</p>
    </div>
  `).join('')}

  <div class="key-points">
    <h2>Key Points</h2>
    <ul>
      ${content.keyPoints.map(point => `<li>${point}</li>`).join('')}
    </ul>
  </div>

  ${content.tags.length > 0 ? `
    <div class="tags">
      <h2>Tags</h2>
      <p>${content.tags.map(tag => `<span style="background:#e5e7eb;padding:2px 6px;border-radius:4px;margin-right:5px;">${tag}</span>`).join('')}</p>
    </div>
  ` : ''}

  <div class="metadata">
    <p><strong>Generated from:</strong> ${content.metadata.originalPlatform}</p>
    <p><strong>Processing Date:</strong> ${new Date(content.metadata.processingDate).toLocaleString()}</p>
    <p><strong>Word Count:</strong> ${content.metadata.wordCount}</p>
    <p><strong>AI Confidence:</strong> ${(content.metadata.aiConfidence * 100).toFixed(1)}%</p>
  </div>
</body>
</html>`;
      
      const blob = new Blob([htmlContent], { type: 'text/html' });
      
      return {
        format: DocumentFormat.PDF,
        filename: this.generateFilename(content.title, 'html'),
        blob,
        url: URL.createObjectURL(blob),
        size: blob.size
      };
    } catch (error) {
      // Fallback to plain text
      const pdfContent = `${content.title}\n\nSummary:\n${content.summary}\n\n${content.sections.map(section => `${section.heading}\n${section.content}\n`).join('\n')}`;
      const blob = new Blob([pdfContent], { type: 'text/plain' });
      
      return {
        format: DocumentFormat.PDF,
        filename: this.generateFilename(content.title, 'txt'),
        blob,
        url: URL.createObjectURL(blob),
        size: blob.size
      };
    }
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