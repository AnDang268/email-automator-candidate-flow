/**
 * 🤖 AI-Powered Email Content Generator
 *
 * Tạo nội dung email thông minh từ:
 * - ChatGPT share links
 * - Google Docs links
 * - Custom prompts
 * - Candidate profiles
 */

import { BaseService } from "./core/BaseService";
import { ServiceResult } from "./core/interfaces";
import { AIService } from "./aiService";
import {
  shareLinkParserService,
  DocumentFormat,
  SupportedPlatform,
  ContentSection,
} from "@/services/shareLinkParserService";
import { logger } from "@/utils/logger";

export interface EmailGenerationContext {
  // Source content
  shareLinks?: string[];
  customContext?: string;

  // Candidate information
  candidateInfo?: {
    name: string;
    position: string;
    email: string;
    phone?: string;
    experience?: string;
    skills?: string[];
    education?: string;
  };

  // Company information
  companyInfo?: {
    name: string;
    position: string;
    department?: string;
    hrManager?: string;
    contactInfo?: {
      email?: string;
      phone?: string;
      address?: string;
      website?: string;
    };
  };

  // Email specifications
  emailType: "interview" | "offer" | "rejection" | "follow_up" | "custom";
  tone: "formal" | "friendly" | "professional" | "casual";
  language: "vi" | "en";
  length: "short" | "medium" | "long";

  // Additional requirements
  customInstructions?: string;
  includeAttachments?: boolean;
  schedulingInfo?: {
    date?: string;
    time?: string;
    location?: string;
    duration?: string;
  };
}

export interface GeneratedEmailContent {
  subject: string;
  htmlBody: string;
  textBody: string;
  suggestedVariables: Record<string, string>;
  metadata: {
    generatedAt: string;
    sourceLinks: string[];
    aiConfidence: number;
    wordCount: number;
    estimatedReadTime: number;
  };
  suggestions: {
    alternativeSubjects: string[];
    improvements: string[];
    followUpActions: string[];
  };
}

export interface ContentExtractionResult {
  platform: SupportedPlatform;
  title: string;
  content: string;
  keyPoints: string[];
  extractedData: Record<string, string>;
  confidence: number;
}

/**
 * AI Email Content Generator Service
 */
export class AIEmailContentGenerator extends BaseService {
  constructor() {
    super("AIEmailContentGenerator");
  }

  private readonly EMAIL_TEMPLATES = {
    interview: {
      vi: {
        systemPrompt: `Bạn là chuyên gia HR viết email thư mời phỏng vấn chuyên nghiệp. 
        Tạo email thư mời phỏng vấn bằng tiếng Việt với tone trang trọng nhưng thân thiện.
        Đảm bảo email có đầy đủ thông tin cần thiết và tạo cảm giác tích cực cho ứng viên.`,
        structure: [
          "Chào hỏi lịch sự",
          "Cảm ơn sự quan tâm của ứng viên",
          "Thông báo được mời phỏng vấn",
          "Chi tiết thời gian, địa điểm",
          "Hướng dẫn chuẩn bị",
          "Thông tin liên hệ",
          "Lời chúc và kết thúc",
        ],
      },
      en: {
        systemPrompt: `You are a professional HR specialist writing interview invitation emails.
        Create a professional yet warm interview invitation email in English.
        Ensure the email contains all necessary information and creates a positive impression.`,
        structure: [
          "Professional greeting",
          "Thank candidate for interest",
          "Interview invitation announcement",
          "Date, time, location details",
          "Preparation instructions",
          "Contact information",
          "Closing remarks",
        ],
      },
    },
    offer: {
      vi: {
        systemPrompt: `Bạn là chuyên gia HR viết email thư mời nhận việc.
        Tạo email chúc mừng và mời nhận việc bằng tiếng Việt với tone vui mừng và chuyên nghiệp.
        Thể hiện sự hào hứng của công ty khi chào đón ứng viên.`,
        structure: [
          "Chúc mừng ứng viên",
          "Thông báo quyết định tuyển dụng",
          "Chi tiết vị trí và điều kiện",
          "Thông tin onboarding",
          "Tài liệu cần chuẩn bị",
          "Thông tin liên hệ",
          "Lời chào đón",
        ],
      },
      en: {
        systemPrompt: `You are an HR specialist writing job offer emails.
        Create a congratulatory and welcoming job offer email in English.
        Express the company's excitement about welcoming the candidate.`,
        structure: [
          "Congratulations message",
          "Job offer announcement",
          "Position and terms details",
          "Onboarding information",
          "Required documents",
          "Contact information",
          "Welcome message",
        ],
      },
    },
  };

  /**
   * Generate complete email content from context
   */
  async generateEmailContent(
    context: EmailGenerationContext,
  ): Promise<ServiceResult<GeneratedEmailContent>> {
    return this.execute(
      async () => {
        const startTime = Date.now();

        // 1. Extract and process content from share links
        const extractedContent = await this.extractContentFromLinks(
          context.shareLinks || [],
        );

        // 2. Build comprehensive context for AI
        const aiContext = await this.buildAIContext(context, extractedContent);

        // 3. Generate email content with AI
        const generatedContent = await this.generateWithAI(aiContext);

        // 4. Post-process and enhance content
        const finalContent = await this.enhanceContent(
          generatedContent,
          context,
        );

        // 5. Add metadata and suggestions
        const result: GeneratedEmailContent = {
          ...finalContent,
          metadata: {
            generatedAt: new Date().toISOString(),
            sourceLinks: context.shareLinks || [],
            aiConfidence: this.calculateConfidence(context, extractedContent),
            wordCount: this.countWords(finalContent.textBody),
            estimatedReadTime: Math.ceil(
              this.countWords(finalContent.textBody) / 200,
            ),
          },
          suggestions: await this.generateSuggestions(finalContent, context),
        };

        logger.info(
          `Generated email content in ${Date.now() - startTime}ms`,
          "AIEmailContentGenerator",
          {
            type: context.emailType,
            language: context.language,
            hasShareLinks: context.shareLinks && context.shareLinks.length > 0,
          },
        );

        return result;
      },
      "generateEmailContent",
      {
        emailType: context.emailType,
        language: context.language,
        hasShareLinks: context.shareLinks && context.shareLinks.length > 0,
      },
    );
  }

  /**
   * Extract content from multiple share links
   */
  private async extractContentFromLinks(
    links: string[],
  ): Promise<ContentExtractionResult[]> {
    const results: ContentExtractionResult[] = [];

    for (const link of links) {
      try {
        const parseResult = await shareLinkParserService.processShareLink(
          link,
          {
            formats: [DocumentFormat.MARKDOWN],
          },
        );

        if (parseResult.success && parseResult.data) {
          const data = parseResult.data;
          results.push({
            platform: data.platform,
            title: data.content.title,
            content: data.content.sections
              .map((s) => `${s.heading}: ${s.content}`)
              .join("\n\n"),
            keyPoints: data.content.keyPoints,
            extractedData: this.extractStructuredData(
              data.content.sections as ContentSection[],
            ),
            confidence: data.content.metadata.aiConfidence,
          });
        }
      } catch (error) {
        logger.warn(
          `Failed to extract content from link: ${link}`,
          "AIEmailContentGenerator",
          { error: (error as Error).message },
        );
      }
    }

    return results;
  }

  /**
   * Extract structured data from content sections
   */
  private extractStructuredData(
    sections: ContentSection[],
  ): Record<string, string> {
    const data: Record<string, string> = {};

    for (const section of sections) {
      const heading = String(section.heading || "").toLowerCase();
      const content = String(section.content || "");

      // Extract common patterns
      if (heading.includes("contact") || heading.includes("liên hệ")) {
        const emailMatch = content.match(
          /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
        );
        const phoneMatch = content.match(/(\+?[\d\s\-()]{10,})/);

        if (emailMatch) data.extractedEmail = emailMatch[1];
        if (phoneMatch) data.extractedPhone = phoneMatch[1];
      }

      if (
        heading.includes("date") ||
        heading.includes("time") ||
        heading.includes("ngày") ||
        heading.includes("thời gian")
      ) {
        data.extractedDateTime = String(content);
      }

      if (
        heading.includes("location") ||
        heading.includes("address") ||
        heading.includes("địa điểm") ||
        heading.includes("địa chỉ")
      ) {
        data.extractedLocation = String(content);
      }

      if (
        heading.includes("position") ||
        heading.includes("job") ||
        heading.includes("vị trí") ||
        heading.includes("công việc")
      ) {
        data.extractedPosition = String(content);
      }
    }

    return data;
  }

  /**
   * Build comprehensive AI context
   */
  private async buildAIContext(
    context: EmailGenerationContext,
    extractedContent: ContentExtractionResult[],
  ): Promise<string> {
    const templates = this.EMAIL_TEMPLATES as Record<
      string,
      Record<string, { systemPrompt: string; structure: string[] }>
    >;
    const template = templates[context.emailType]?.[context.language];

    let aiContext =
      template?.systemPrompt ||
      `Create a professional ${context.emailType} email in ${context.language === "vi" ? "Vietnamese" : "English"}.`;

    aiContext += `\n\n=== EMAIL REQUIREMENTS ===\n`;
    aiContext += `Type: ${context.emailType}\n`;
    aiContext += `Tone: ${context.tone}\n`;
    aiContext += `Language: ${context.language}\n`;
    aiContext += `Length: ${context.length}\n`;

    if (context.candidateInfo) {
      aiContext += `\n=== CANDIDATE INFORMATION ===\n`;
      aiContext += `Name: ${context.candidateInfo.name}\n`;
      aiContext += `Position: ${context.candidateInfo.position}\n`;
      aiContext += `Email: ${context.candidateInfo.email}\n`;
      if (context.candidateInfo.phone)
        aiContext += `Phone: ${context.candidateInfo.phone}\n`;
      if (context.candidateInfo.experience)
        aiContext += `Experience: ${context.candidateInfo.experience}\n`;
      if (context.candidateInfo.skills)
        aiContext += `Skills: ${context.candidateInfo.skills.join(", ")}\n`;
      if (context.candidateInfo.education)
        aiContext += `Education: ${context.candidateInfo.education}\n`;
    }

    if (context.companyInfo) {
      aiContext += `\n=== COMPANY INFORMATION ===\n`;
      aiContext += `Company: ${context.companyInfo.name}\n`;
      aiContext += `Position: ${context.companyInfo.position}\n`;
      if (context.companyInfo.department)
        aiContext += `Department: ${context.companyInfo.department}\n`;
      if (context.companyInfo.hrManager)
        aiContext += `HR Manager: ${context.companyInfo.hrManager}\n`;
      if (context.companyInfo.contactInfo) {
        aiContext += `Contact Info:\n`;
        if (context.companyInfo.contactInfo.email)
          aiContext += `- Email: ${context.companyInfo.contactInfo.email}\n`;
        if (context.companyInfo.contactInfo.phone)
          aiContext += `- Phone: ${context.companyInfo.contactInfo.phone}\n`;
        if (context.companyInfo.contactInfo.address)
          aiContext += `- Address: ${context.companyInfo.contactInfo.address}\n`;
        if (context.companyInfo.contactInfo.website)
          aiContext += `- Website: ${context.companyInfo.contactInfo.website}\n`;
      }
    }

    if (context.schedulingInfo) {
      aiContext += `\n=== SCHEDULING INFORMATION ===\n`;
      if (context.schedulingInfo.date)
        aiContext += `Date: ${context.schedulingInfo.date}\n`;
      if (context.schedulingInfo.time)
        aiContext += `Time: ${context.schedulingInfo.time}\n`;
      if (context.schedulingInfo.location)
        aiContext += `Location: ${context.schedulingInfo.location}\n`;
      if (context.schedulingInfo.duration)
        aiContext += `Duration: ${context.schedulingInfo.duration}\n`;
    }

    if (extractedContent.length > 0) {
      aiContext += `\n=== EXTRACTED CONTENT FROM SHARE LINKS ===\n`;
      extractedContent.forEach((content, index) => {
        aiContext += `\n--- Content ${index + 1} (${content.platform}) ---\n`;
        aiContext += `Title: ${content.title}\n`;
        aiContext += `Key Points: ${content.keyPoints.join(", ")}\n`;
        aiContext += `Content: ${content.content}\n`;

        if (Object.keys(content.extractedData).length > 0) {
          aiContext += `Extracted Data: ${JSON.stringify(content.extractedData, null, 2)}\n`;
        }
      });
    }

    if (context.customContext) {
      aiContext += `\n=== CUSTOM CONTEXT ===\n${context.customContext}\n`;
    }

    if (context.customInstructions) {
      aiContext += `\n=== SPECIAL INSTRUCTIONS ===\n${context.customInstructions}\n`;
    }

    aiContext += `\n=== OUTPUT FORMAT ===\n`;
    aiContext += `Provide the result as JSON with the following structure:\n`;
    aiContext += `{\n`;
    aiContext += `  "subject": "Email subject line",\n`;
    aiContext += `  "htmlBody": "HTML email body with inline CSS styling",\n`;
    aiContext += `  "textBody": "Plain text version of the email",\n`;
    aiContext += `  "suggestedVariables": {\n`;
    aiContext += `    "key1": "value1",\n`;
    aiContext += `    "key2": "value2"\n`;
    aiContext += `  }\n`;
    aiContext += `}\n\n`;

    if (template && template.structure) {
      aiContext += `=== RECOMMENDED EMAIL STRUCTURE ===\n`;
      const structure = template.structure;
      structure.forEach((item: string, index: number) => {
        aiContext += `${index + 1}. ${item}\n`;
      });
    }

    aiContext += `\nIMPORTANT: Return ONLY the JSON response, no additional text or explanations.`;

    return aiContext;
  }

  /**
   * Generate content using AI
   */
  private async generateWithAI(
    context: string,
  ): Promise<Omit<GeneratedEmailContent, "metadata" | "suggestions">> {
    const aiResult = await AIService.extractStructuredData(context);

    try {
      const cleanResponse = JSON.stringify(aiResult);

      // For AI email content generation, we need to return the expected format
      const parsed =
        typeof aiResult === "object" ? aiResult : JSON.parse(cleanResponse);

      return {
        subject: parsed.subject || "Email Subject",
        htmlBody:
          parsed.htmlBody ||
          this.convertTextToHTML(parsed.textBody || "Email content"),
        textBody:
          parsed.textBody || this.stripHTML(parsed.htmlBody || "Email content"),
        suggestedVariables: parsed.suggestedVariables || {},
      };
    } catch (error) {
      logger.error("Failed to parse AI response", "AIEmailContentGenerator", {
        error: (error as Error).message,
      });

      // Fallback to simple email format
      return {
        subject: "AI Generated Email",
        htmlBody: this.convertTextToHTML(String(aiResult)),
        textBody: String(aiResult),
        suggestedVariables: {},
      };
    }
  }

  /**
   * Enhance generated content
   */
  private async enhanceContent(
    content: Omit<GeneratedEmailContent, "metadata" | "suggestions">,
    context: EmailGenerationContext,
  ): Promise<Omit<GeneratedEmailContent, "metadata" | "suggestions">> {
    // Add responsive CSS to HTML if not already present
    if (
      content.htmlBody &&
      !content.htmlBody.includes("<style>") &&
      !content.htmlBody.includes("style=")
    ) {
      content.htmlBody = this.addResponsiveCSS(content.htmlBody);
    }

    // Ensure text version is clean
    content.textBody = this.cleanTextContent(content.textBody);

    // Validate and enhance subject
    content.subject = this.enhanceSubject(content.subject, context);

    return content;
  }

  /**
   * Generate suggestions for improvement
   */
  private async generateSuggestions(
    content: Omit<GeneratedEmailContent, "metadata" | "suggestions">,
    context: EmailGenerationContext,
  ): Promise<GeneratedEmailContent["suggestions"]> {
    // Generate alternative subjects
    const alternativeSubjects = [
      content.subject.replace(/^Re: /, "").replace(/^Fwd: /, ""),
      this.generateAlternativeSubject(content.subject, context, "shorter"),
      this.generateAlternativeSubject(
        content.subject,
        context,
        "more_specific",
      ),
    ].filter(Boolean);

    // General improvements
    const improvements = [];
    if (content.textBody.length < 100)
      improvements.push("Consider adding more detail to the email body");
    if (!content.subject.includes(context.candidateInfo?.name || ""))
      improvements.push("Consider personalizing the subject line");
    if (
      context.emailType === "interview" &&
      !content.textBody.includes("location")
    )
      improvements.push("Make sure to include interview location details");

    // Follow-up actions
    const followUpActions = [];
    if (context.emailType === "interview") {
      followUpActions.push("Send calendar invitation with interview details");
      followUpActions.push("Prepare interview questions and evaluation form");
    } else if (context.emailType === "offer") {
      followUpActions.push("Prepare employment contract");
      followUpActions.push("Set up onboarding process");
    }

    return {
      alternativeSubjects,
      improvements,
      followUpActions,
    };
  }

  /**
   * Calculate AI confidence score
   */
  private calculateConfidence(
    context: EmailGenerationContext,
    extractedContent: ContentExtractionResult[],
  ): number {
    let confidence = 0.7; // Base confidence

    // Boost confidence based on available information
    if (context.candidateInfo) confidence += 0.1;
    if (context.companyInfo) confidence += 0.1;
    if (context.schedulingInfo) confidence += 0.1;
    if (extractedContent.length > 0) {
      confidence += Math.min(0.2, extractedContent.length * 0.05);
    }
    if (context.customInstructions) confidence += 0.05;

    // Average with extracted content confidence
    if (extractedContent.length > 0) {
      const avgExtractedConfidence =
        extractedContent.reduce((sum, c) => sum + c.confidence, 0) /
        extractedContent.length;
      confidence = (confidence + avgExtractedConfidence) / 2;
    }

    return Math.min(0.95, confidence);
  }

  /**
   * Utility methods
   */
  private countWords(text: string): number {
    return text.trim().split(/\s+/).length;
  }

  private convertTextToHTML(text: string): string {
    return text
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>")
      .replace(/^/, "<p>")
      .replace(/$/, "</p>");
  }

  private stripHTML(html: string): string {
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  private addResponsiveCSS(html: string): string {
    const css = `
<style>
  body { font-family: 'Times New Roman', serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
  .header { text-align: center; margin-bottom: 30px; }
  .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
  .highlight { background-color: #f0f8ff; padding: 10px; border-left: 4px solid #0066cc; margin: 15px 0; }
  .signature { margin-top: 30px; }
  .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
  @media (max-width: 600px) { body { padding: 10px; } .title { font-size: 20px; } }
</style>
`;

    if (html.includes("<head>")) {
      return html.replace("</head>", css + "</head>");
    } else {
      return css + html;
    }
  }

  private cleanTextContent(text: string): string {
    return text
      .replace(/\s+/g, " ")
      .replace(/^\s+|\s+$/g, "")
      .trim();
  }

  private enhanceSubject(
    subject: string,
    context: EmailGenerationContext,
  ): string {
    // Add candidate name if not present
    if (
      context.candidateInfo?.name &&
      !subject.includes(context.candidateInfo.name)
    ) {
      subject = subject.replace(/^/, `${context.candidateInfo.name} - `);
    }

    // Add urgency markers for certain types
    if (
      context.emailType === "interview" &&
      !subject.toLowerCase().includes("urgent")
    ) {
      subject = `[Thời gian phỏng vấn] ${subject}`;
    }

    return subject.substring(0, 150); // Limit length
  }

  private generateAlternativeSubject(
    original: string,
    context: EmailGenerationContext,
    variant: "shorter" | "more_specific",
  ): string {
    if (variant === "shorter") {
      return (
        original.split(" ").slice(0, 8).join(" ") +
        (original.split(" ").length > 8 ? "..." : "")
      );
    } else {
      const candidateName = context.candidateInfo?.name || "";
      const position =
        context.candidateInfo?.position || context.companyInfo?.position || "";
      return `${candidateName} - ${context.emailType.toUpperCase()} - ${position}`;
    }
  }
}

// Export singleton instance
export const aiEmailContentGenerator = new AIEmailContentGenerator();
