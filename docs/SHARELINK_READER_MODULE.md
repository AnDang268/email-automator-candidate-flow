# 🔗 ShareLink Reader Module - Design Specification

## 🎯 Overview

The ShareLink Reader Module là một tính năng mở rộng cho phép đọc nội dung từ các shared links (ChatGPT, Google Docs, Notion, v.v.) và tự động tạo ra các tài liệu có cấu trúc (.md, .docx, .pdf). Module này tích hợp với hệ thống AI parsing hiện có và mở rộng khả năng xử lý nội dung của ứng dụng.

## 🏗️ Architecture Overview

```mermaid
graph TD
    A[ShareLink Input] --> B[ShareLinkParserService]
    B --> C[Content Extraction]
    C --> D[AI Processing & Structure]
    D --> E[Document Generation]
    E --> F[File Output]
    
    B --> G[URL Validator]
    G --> H[Platform Detector]
    H --> I[Platform-Specific Parser]
    
    D --> J[GeminiAI Service]
    J --> K[Content Structuring]
    K --> L[Metadata Extraction]
    
    E --> M[Markdown Generator]
    E --> N[DOCX Generator] 
    E --> O[PDF Generator]
```

## 🔧 Module Components

### 1. ShareLinkParserService (Core Service)

```typescript
export class ShareLinkParserService extends BaseService {
  constructor() {
    super('ShareLinkParserService');
  }

  /**
   * Main entry point for processing share links
   */
  async processShareLink(url: string, options: ParseOptions): Promise<ServiceResult<DocumentResult>> {
    return this.execute(
      async () => {
        // 1. Validate and detect platform
        const platformInfo = await this.detectPlatform(url);
        
        // 2. Extract content using appropriate parser
        const rawContent = await this.extractContent(url, platformInfo);
        
        // 3. Process content with AI
        const structuredContent = await this.processWithAI(rawContent);
        
        // 4. Generate documents in requested formats
        const documents = await this.generateDocuments(structuredContent, options.formats);
        
        return {
          url,
          platform: platformInfo.platform,
          content: structuredContent,
          documents,
          metadata: {
            extractedAt: new Date().toISOString(),
            wordCount: structuredContent.wordCount,
            processingTime: Date.now() - startTime
          }
        };
      },
      'processShareLink',
      { url, formats: options.formats }
    );
  }
}
```

### 2. Platform Detection & Validation

```typescript
export interface PlatformInfo {
  platform: SupportedPlatform;
  shareId: string;
  isValid: boolean;
  requiresAuth: boolean;
}

export enum SupportedPlatform {
  CHATGPT = 'chatgpt',
  GOOGLE_DOCS = 'google_docs',
  NOTION = 'notion',
  GITHUB_GIST = 'github_gist',
  PASTEBIN = 'pastebin',
  HACKMD = 'hackmd'
}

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
      platform: SupportedPlatform.CHATGPT, // fallback
      shareId: '',
      isValid: false,
      requiresAuth: false
    };
  }
}
```

### 3. Content Extraction Strategies

```typescript
export abstract class ContentExtractor {
  abstract extractContent(url: string, shareId: string): Promise<RawContent>;
}

// ChatGPT Share Link Extractor
export class ChatGPTExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    try {
      // Sử dụng fetch với headers phù hợp
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ContentBot/1.0)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ChatGPT share: ${response.status}`);
      }

      const html = await response.text();
      
      // Parse HTML để lấy nội dung conversation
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

  private parseChat GPTHTML(html: string): ChatGPTContent {
    // Parse HTML structure to extract conversation
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const messages: ChatMessage[] = [];
    const messageElements = doc.querySelectorAll('[data-message-id]');
    
    messageElements.forEach(element => {
      const role = element.getAttribute('data-message-author-role');
      const content = element.querySelector('.markdown')?.textContent || '';
      
      messages.push({
        role: role as 'user' | 'assistant',
        content: content.trim(),
        timestamp: new Date().toISOString()
      });
    });

    return {
      title: doc.querySelector('title')?.textContent || 'ChatGPT Conversation',
      text: messages.map(m => `**${m.role}**: ${m.content}`).join('\n\n'),
      messages
    };
  }
}

// Google Docs Extractor
export class GoogleDocsExtractor extends ContentExtractor {
  async extractContent(url: string, shareId: string): Promise<RawContent> {
    try {
      // Chuyển đổi sang export URL
      const exportUrl = `https://docs.google.com/document/d/${shareId}/export?format=txt`;
      
      const response = await fetch(exportUrl);
      if (!response.ok) {
        throw new Error(`Failed to export Google Doc: ${response.status}`);
      }

      const text = await response.text();
      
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
}
```

### 4. AI Content Processing

```typescript
export class ContentStructuringService extends BaseService {
  constructor(
    private geminiService: GeminiAIService
  ) {
    super('ContentStructuringService');
  }

  async structureContent(rawContent: RawContent): Promise<StructuredContent> {
    return this.execute(
      async () => {
        const prompt = this.buildStructuringPrompt(rawContent);
        
        const aiResult = await this.geminiService.processText(prompt);
        
        if (!aiResult.success) {
          throw new Error('AI processing failed');
        }

        const structured = this.parseAIResponse(aiResult.data);
        
        return {
          title: structured.title,
          summary: structured.summary,
          sections: structured.sections,
          keyPoints: structured.keyPoints,
          metadata: {
            originalPlatform: rawContent.platform,
            wordCount: this.countWords(rawContent.rawText),
            processingDate: new Date().toISOString(),
            aiConfidence: structured.confidence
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
    `;
  }
}
```

### 5. Document Generation

```typescript
export class DocumentGeneratorService extends BaseService {
  constructor() {
    super('DocumentGeneratorService');
  }

  async generateDocuments(
    content: StructuredContent, 
    formats: DocumentFormat[]
  ): Promise<GeneratedDocument[]> {
    return this.execute(
      async () => {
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
      },
      'generateDocuments',
      { formats }
    );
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

---
*Generated from ${content.metadata.originalPlatform} on ${content.metadata.processingDate}*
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
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
    
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            text: content.title,
            heading: HeadingLevel.TITLE
          }),
          new Paragraph({
            text: "Summary",
            heading: HeadingLevel.HEADING_1
          }),
          new Paragraph({
            children: [new TextRun(content.summary)]
          }),
          ...content.sections.flatMap(section => [
            new Paragraph({
              text: section.heading,
              heading: HeadingLevel.HEADING_1
            }),
            new Paragraph({
              children: [new TextRun(section.content)]
            })
          ]),
          new Paragraph({
            text: "Key Points",
            heading: HeadingLevel.HEADING_1
          }),
          ...content.keyPoints.map(point => 
            new Paragraph({
              children: [new TextRun(`• ${point}`)]
            })
          )
        ]
      }]
    });

    const buffer = await Packer.toBuffer(doc);
    const blob = new Blob([buffer], { 
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
    });
    
    return {
      format: DocumentFormat.DOCX,
      filename: this.generateFilename(content.title, 'docx'),
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size
    };
  }

  private async generatePDF(content: StructuredContent): Promise<GeneratedDocument> {
    const { jsPDF } = await import('jspdf');
    
    const pdf = new jsPDF();
    
    // Title
    pdf.setFontSize(20);
    pdf.text(content.title, 20, 30);
    
    // Summary
    pdf.setFontSize(16);
    pdf.text('Summary', 20, 50);
    pdf.setFontSize(12);
    const summaryLines = pdf.splitTextToSize(content.summary, 170);
    pdf.text(summaryLines, 20, 65);
    
    let yPosition = 65 + (summaryLines.length * 7) + 10;
    
    // Sections
    content.sections.forEach(section => {
      if (yPosition > 250) {
        pdf.addPage();
        yPosition = 30;
      }
      
      pdf.setFontSize(16);
      pdf.text(section.heading, 20, yPosition);
      yPosition += 10;
      
      pdf.setFontSize(12);
      const contentLines = pdf.splitTextToSize(section.content, 170);
      pdf.text(contentLines, 20, yPosition);
      yPosition += contentLines.length * 7 + 10;
    });
    
    // Key Points
    if (yPosition > 220) {
      pdf.addPage();
      yPosition = 30;
    }
    
    pdf.setFontSize(16);
    pdf.text('Key Points', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(12);
    content.keyPoints.forEach(point => {
      const pointLines = pdf.splitTextToSize(`• ${point}`, 170);
      pdf.text(pointLines, 20, yPosition);
      yPosition += pointLines.length * 7 + 5;
    });
    
    const pdfBlob = pdf.output('blob');
    
    return {
      format: DocumentFormat.PDF,
      filename: this.generateFilename(content.title, 'pdf'),
      blob: pdfBlob,
      url: URL.createObjectURL(pdfBlob),
      size: pdfBlob.size
    };
  }
}
```

## 🎨 User Interface Components

### 1. ShareLink Input Component

```typescript
export interface ShareLinkInputProps {
  onProcess: (result: DocumentResult) => void;
  supportedFormats?: DocumentFormat[];
  maxFileSize?: number;
}

export default function ShareLinkInput({ 
  onProcess, 
  supportedFormats = [DocumentFormat.MARKDOWN, DocumentFormat.PDF],
  maxFileSize = 50 * 1024 * 1024 // 50MB
}: ShareLinkInputProps) {
  const [url, setUrl] = useState('');
  const [selectedFormats, setSelectedFormats] = useState<DocumentFormat[]>([DocumentFormat.MARKDOWN]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const { shareListService, isLoading, executeWithToast } = useShareLinkService();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid share link",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    const result = await executeWithToast(
      () => shareListService.processShareLink(url, {
        formats: selectedFormats,
        onProgress: setProgress
      }),
      "ShareLink processed successfully"
    );

    if (result) {
      onProcess(result);
    }
    
    setIsProcessing(false);
    setProgress(0);
  };

  return (
    <Card className="p-6">
      <CardHeader>
        <CardTitle>📄 ShareLink Document Generator</CardTitle>
        <CardDescription>
          Import content from shared links and generate structured documents
        </CardDescription>
      </CardHeader>
      
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {/* URL Input */}
          <FormField>
            <FormLabel>Share Link URL</FormLabel>
            <FormControl>
              <Input
                type="url"
                placeholder="https://chatgpt.com/share/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={isProcessing}
              />
            </FormControl>
            <FormDescription>
              Supported platforms: ChatGPT, Google Docs, Notion, GitHub Gist
            </FormDescription>
          </FormField>

          {/* Format Selection */}
          <FormField>
            <FormLabel>Output Formats</FormLabel>
            <FormControl>
              <div className="flex flex-wrap gap-2">
                {supportedFormats.map(format => (
                  <div key={format} className="flex items-center space-x-2">
                    <Checkbox
                      id={format}
                      checked={selectedFormats.includes(format)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedFormats([...selectedFormats, format]);
                        } else {
                          setSelectedFormats(selectedFormats.filter(f => f !== format));
                        }
                      }}
                    />
                    <Label htmlFor={format} className="text-sm">
                      {format.toUpperCase()}
                    </Label>
                  </div>
                ))}
              </div>
            </FormControl>
          </FormField>

          {/* Progress Bar */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Processing...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            type="submit"
            disabled={isProcessing || !url.trim() || selectedFormats.length === 0}
            className="w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing ShareLink...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Generate Documents
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
```

### 2. Document Results Component

```typescript
interface DocumentResultsProps {
  result: DocumentResult;
  onDownload: (document: GeneratedDocument) => void;
  onSave?: (document: GeneratedDocument) => void;
}

export default function DocumentResults({ result, onDownload, onSave }: DocumentResultsProps) {
  const formatInfo = {
    [DocumentFormat.MARKDOWN]: { icon: FileText, color: 'text-blue-600', label: 'Markdown' },
    [DocumentFormat.DOCX]: { icon: FileSpreadsheet, color: 'text-green-600', label: 'Word Document' },
    [DocumentFormat.PDF]: { icon: File, color: 'text-red-600', label: 'PDF Document' }
  };

  return (
    <Card className="p-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-600" />
          Documents Generated Successfully
        </CardTitle>
        <CardDescription>
          Processed from {result.platform} • {result.metadata.wordCount} words
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Content Preview */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">{result.content.title}</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {result.content.summary}
          </p>
          
          <div className="flex flex-wrap gap-2 mb-4">
            {result.content.keyPoints.slice(0, 3).map((point, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {point.substring(0, 50)}...
              </Badge>
            ))}
          </div>
        </div>

        {/* Generated Documents */}
        <div className="space-y-3">
          <h4 className="font-medium">Generated Documents</h4>
          {result.documents.map((doc, index) => {
            const info = formatInfo[doc.format];
            const Icon = info.icon;
            
            return (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Icon className={cn("h-5 w-5", info.color)} />
                  <div>
                    <p className="font-medium">{doc.filename}</p>
                    <p className="text-sm text-muted-foreground">
                      {info.label} • {(doc.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onDownload(doc)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Download
                  </Button>
                  
                  {onSave && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onSave(doc)}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
```

## 🔄 Integration Flow

```mermaid
graph TD
    A[User inputs ShareLink] --> B[Validate URL]
    B -->|Valid| C[Detect Platform]
    B -->|Invalid| D[Show Error]
    
    C --> E[Extract Content]
    E --> F[Process with AI]
    F --> G[Structure Content]
    G --> H[Generate Documents]
    
    H --> I[Markdown Generator]
    H --> J[DOCX Generator]
    H --> K[PDF Generator]
    
    I --> L[Display Results]
    J --> L
    K --> L
    
    L --> M[User Downloads]
    L --> N[Save to Library]
    
    N --> O[Store in Database]
    O --> P[File Storage]
```

## 📊 Database Schema Extensions

```sql
-- ShareLink processing history
CREATE TABLE public.sharelink_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    source_url TEXT NOT NULL,
    source_platform TEXT NOT NULL,
    title TEXT,
    content_summary TEXT,
    word_count INTEGER,
    generated_formats TEXT[], -- ['markdown', 'pdf', 'docx']
    file_urls JSONB, -- {markdown: 'url', pdf: 'url'}
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Content extraction cache
CREATE TABLE public.sharelink_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_hash TEXT UNIQUE NOT NULL,
    source_url TEXT NOT NULL,
    extracted_content JSONB,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_sharelink_documents_user_id ON sharelink_documents(user_id);
CREATE INDEX idx_sharelink_documents_platform ON sharelink_documents(source_platform);
CREATE INDEX idx_sharelink_cache_hash ON sharelink_cache(url_hash);
CREATE INDEX idx_sharelink_cache_expires ON sharelink_cache(expires_at);
```

## 🚀 Implementation Roadmap

### Phase 1: Core Infrastructure (Week 1)
- [ ] BaseService extension for ShareLink processing
- [ ] Platform detection and validation
- [ ] Content extraction framework
- [ ] Basic UI components

### Phase 2: Content Processing (Week 2)
- [ ] ChatGPT parser implementation
- [ ] Google Docs parser implementation
- [ ] AI content structuring integration
- [ ] Document generation services

### Phase 3: Document Generation (Week 3)
- [ ] Markdown generator
- [ ] DOCX generator with proper formatting
- [ ] PDF generator with layouts
- [ ] File storage integration

### Phase 4: Advanced Features (Week 4)
- [ ] Batch processing multiple links
- [ ] Content templates and customization
- [ ] Document versioning
- [ ] Export to existing candidate profiles

---

**📝 Last Updated**: August 27, 2025  
**📋 Status**: Design Complete  
**🎯 Next Steps**: Implementation Phase 1