/**
 * 📧 Enhanced Email Template Service
 *
 * Độc lập hoàn toàn với n8n workflow
 * Hỗ trợ AI content generation từ shared links
 * Template system với variable substitution
 */

import { BaseService } from "./core/BaseService";
import { ServiceResult } from "./core/interfaces";
import { AIService } from "./aiService";
import {
  shareLinkParserService,
  DocumentFormat,
} from "./shareLinkParserService";
import { EmailConfigService } from "./emailConfigService";
import { UnifiedEmailService } from "./unifiedEmailService";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

export interface EmailTemplateVariable {
  key: string;
  label: string;
  description?: string;
  required: boolean;
  defaultValue?: string;
  type: "text" | "date" | "email" | "url" | "number";
}

export interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  htmlContent: string; // Database field name
  textContent: string; // Database field name
  variables: EmailTemplateVariable[];
  category: "recruitment" | "hr" | "system" | "custom";
  isActive: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplateInsert {
  name: string;
  code: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: EmailTemplateVariable[];
  category: "recruitment" | "hr" | "system" | "custom";
  isActive?: boolean;
}

export interface EmailContent {
  subject: string;
  htmlBody: string;
  textBody: string;
  variables: Record<string, string>;
}

export interface AIContentRequest {
  shareLink?: string;
  customPrompt?: string;
  candidateInfo?: {
    name: string;
    position: string;
    email: string;
    phone?: string;
  };
  templateType: "interview" | "offer" | "rejection" | "custom";
  tone: "formal" | "friendly" | "professional" | "casual";
  language: "vi" | "en";
}

export interface EmailSendRequest {
  templateId: string;
  variables: Record<string, string>;
  recipients: string[];
  aiContent?: AIContentRequest;
  scheduledAt?: string;
  priority: "low" | "normal" | "high";
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  recipients: {
    email: string;
    status: "sent" | "failed" | "scheduled";
    error?: string;
  }[];
}

/**
 * Enhanced Email Template Service
 */
export class EnhancedEmailTemplateService extends BaseService {
  private aiService: AIService;

  constructor() {
    super("EnhancedEmailTemplateService");
    this.aiService = new AIService();
  }
  private defaultTemplates: Partial<EmailTemplateInsert>[] = [
    {
      name: "Thư mời phỏng vấn",
      code: "INTERVIEW_INVITATION",
      category: "recruitment",
      subject:
        "Thư mời phỏng vấn - {{candidateName}} | {{position}} - {{companyName}}",
      variables: [
        {
          key: "candidateName",
          label: "Tên ứng viên",
          required: true,
          type: "text",
        },
        {
          key: "candidateTitle",
          label: "Xưng hô (Anh/Chị)",
          required: true,
          type: "text",
          defaultValue: "Anh/Chị",
        },
        {
          key: "position",
          label: "Vị trí ứng tuyển",
          required: true,
          type: "text",
        },
        {
          key: "interviewDate",
          label: "Ngày phỏng vấn",
          required: true,
          type: "date",
        },
        {
          key: "interviewTime",
          label: "Giờ phỏng vấn",
          required: true,
          type: "text",
        },
        {
          key: "interviewLocation",
          label: "Địa điểm phỏng vấn",
          required: true,
          type: "text",
        },
        {
          key: "interviewer",
          label: "Người phỏng vấn",
          required: false,
          type: "text",
        },
        {
          key: "contactPerson",
          label: "Người liên hệ",
          required: false,
          type: "text",
        },
        {
          key: "contactPhone",
          label: "Số điện thoại liên hệ",
          required: false,
          type: "text",
        },
        {
          key: "companyName",
          label: "Tên công ty",
          required: true,
          type: "text",
          defaultValue: "",
        },
        {
          key: "companyEmail",
          label: "Email công ty",
          required: false,
          type: "email",
        },
        {
          key: "companyWebsite",
          label: "Website công ty",
          required: false,
          type: "url",
        },
      ],
      textContent: `THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty {{companyName}} trân trọng gửi lời chào đến {{candidateTitle}}.
Chúng tôi gửi lời cảm ơn đến {{candidateTitle}} vì sự quan tâm và thời gian {{candidateTitle}} đã dành cho việc ứng tuyển vào vị trí {{position}} tại công ty chúng tôi.

THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: {{position}}
• Thời gian: {{interviewTime}}, ngày {{interviewDate}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}

VUI LÒNG XÁC NHẬN THAM DỰ
{{candidateTitle}} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu {{candidateTitle}} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với {{contactPerson}} theo số điện thoại {{contactPhone}}

CHÚNG TÔI CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG

Trân trọng,

Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}`,
      htmlContent: `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời phỏng vấn</title>
    <style>
        body { font-family: 'Times New Roman', serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #e3f2fd; padding: 10px; border: 2px solid #2196f3; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .section-title { font-weight: bold; font-size: 16px; margin: 25px 0 15px 0; color: #000; }
        .info-item { margin: 8px 0; padding-left: 20px; }
        .info-item strong { color: #000; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>

    <div class="salutation">
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được chọn để tham gia phỏng vấn cho vị trí công việc.</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item"><strong>• Thời gian:</strong> {{interviewTime}}, {{interviewDate}}</div>
    <div class="info-item"><strong>• Địa điểm:</strong> {{interviewLocation}}</div>
    <div class="info-item"><strong>• Người phỏng vấn:</strong> {{interviewer}}</div>
    <div class="info-item"><strong>• Liên hệ:</strong> {{contactPerson}} – {{contactPhone}}</div>

    <p>Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.</p>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>`,
    },
    {
      name: "Thư mời nhận việc",
      code: "JOB_OFFER",
      category: "recruitment",
      subject:
        "Thư mời nhận việc - {{candidateName}} | {{position}} - {{companyName}}",
      variables: [
        {
          key: "candidateName",
          label: "Tên ứng viên",
          required: true,
          type: "text",
        },
        {
          key: "candidateTitle",
          label: "Xưng hô (Anh/Chị)",
          required: true,
          type: "text",
          defaultValue: "Anh/Chị",
        },
        {
          key: "position",
          label: "Vị trí công việc",
          required: true,
          type: "text",
        },
        {
          key: "startDate",
          label: "Ngày bắt đầu làm việc",
          required: true,
          type: "date",
        },
        { key: "salary", label: "Mức lương", required: false, type: "text" },
        {
          key: "workLocation",
          label: "Địa điểm làm việc",
          required: true,
          type: "text",
        },
        {
          key: "contactPerson",
          label: "Người liên hệ",
          required: false,
          type: "text",
        },
        {
          key: "contactPhone",
          label: "Số điện thoại liên hệ",
          required: false,
          type: "text",
        },
        {
          key: "companyName",
          label: "Tên công ty",
          required: true,
          type: "text",
          defaultValue: "",
        },
        {
          key: "companyEmail",
          label: "Email công ty",
          required: false,
          type: "email",
        },
        {
          key: "companyWebsite",
          label: "Website công ty",
          required: false,
          type: "url",
        },
      ],
      textContent: `THƯ MỜI NHẬN VIỆC
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

CHÚC MỪNG {{candidateTitle}} {{candidateName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự thay mặt {{companyName}} trân trọng gửi lời "Chúc mừng" đến {{candidateTitle}} vì đã được Ban Phỏng vấn đánh giá cao về kỹ năng, thái độ và sự phù hợp với tiêu chí tuyển dụng cho vị trí:

>>> {{position}} <<<

Thông qua thư mời này, Công ty kính mời {{candidateTitle}} {{candidateName}} gia nhập đội ngũ nhân sự của {{companyName}}, cùng đồng hành và phát triển bền vững.

THÔNG TIN NHẬN VIỆC CỤ THỂ:
════════════════════════════════════════════════════════════════════════════════
• Thời gian nhận việc: {{startDate}}
• Địa điểm: {{workLocation}}
• Người liên hệ: {{contactPerson}} – {{contactPhone}}
• Mức lương: {{salary}}

CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateTitle}} {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}`,
      htmlContent: `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời nhận việc</title>
    <style>
        body { font-family: 'Times New Roman', serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #ffffcc; padding: 10px; border: 2px solid #ffcc00; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .welcome-message { background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; margin: 20px 0; text-align: center; font-weight: bold; color: #155724; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời nhận việc</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>
    
    <div class="salutation">
        Chúc mừng {{candidateName}}<br>
        Kính gửi: {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được đánh giá cao về kỹ năng, thái độ và sự phù hợp với vị trí công việc.</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="welcome-message">CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!</div>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>`,
    },
  ];

  /**
   * Initialize default templates in database
   */
  async initializeDefaultTemplates(): Promise<ServiceResult<void>> {
    return this.execute(async () => {
      for (const template of this.defaultTemplates) {
        const { data: existing } = await supabase
          .from("email_templates")
          .select("id")
          .eq("code", template.code)
          .single();

        if (!existing) {
          await supabase.from("email_templates").insert({
            name: template.name,
            code: template.code,
            subject: template.subject,
            htmlContent: template.htmlContent,
            textContent: template.textContent,
            variables: template.variables,
            category: template.category,
            isActive: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      }
    }, "initializeDefaultTemplates");
  }

  /**
   * Get all email templates (only CANDIDATE templates for dropdown)
   */
  async getAllTemplates(): Promise<ServiceResult<EmailTemplate[]>> {
    return this.execute(async () => {
      // VERBOSE DEBUG LOGGING
      console.group("🔍 VERBOSE DEBUG: getAllTemplates()");
      console.log("💡 Step 1: Starting getAllTemplates execution...");

      // First try to get all templates without filtering by code to debug
      console.log("💡 Step 2: Fetching all email templates from database...");

      const { data: allData, error: allError } = await supabase
        .from("email_templates")
        .select("*")
        .order("template_name", { ascending: true });

      console.log("💡 Step 3: Raw Supabase response received");
      console.log("allError:", allError);
      console.log("allData type:", typeof allData);
      console.log("allData:", allData);

      if (allError) {
        console.error("❌ ERROR in Step 3: Supabase query failed:", allError);
        console.groupEnd();
        throw allError;
      }

      console.log("✅ Step 3 SUCCESS: Raw database query completed");
      console.log("📊 All templates in database:");
      console.log("Count:", allData?.length || 0);
      console.log(
        "Template codes:",
        allData?.map((t) => t.template_code) || [],
      );
      console.log(
        "Active status:",
        allData?.map((t) => ({ code: t.template_code, active: t.is_active })) ||
          [],
      );

      console.log("💡 Step 4: Starting candidate template filtering...");

      // Only get CANDIDATE templates (not USER system templates)
      const candidateTemplateCodes = [
        "TEMPLATE_POLITE_REJECTION",
        "TEMPLATE_INTERVIEW_INVITATION",
        "TEMPLATE_JOB_OFFER",
        "TEMPLATE_WELCOME",
        "TEMPLATE_THANKS_AFTER_INTERVIEW",
        "TEMPLATE_THANKS_INTERN_APPLICANT",
        "TEMPLATE_THANKS_APPLICATION",
      ];

      console.log(
        "💡 Step 4a: Target candidate codes:",
        candidateTemplateCodes,
      );

      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .in("template_code", candidateTemplateCodes)
        .eq("is_active", true)
        .order("template_name", { ascending: true });

      console.log("💡 Step 5: Candidate template filtering completed");
      console.log("Filtering error:", error);
      console.log("Filtered data:", data);
      console.log("Filtered data length:", data?.length || 0);

      if (error) {
        console.error(
          "❌ ERROR in Step 5: Candidate template filtering failed:",
          error,
        );
        console.groupEnd();
        throw error;
      }

      console.log("✅ Step 5 SUCCESS: Candidate template filtering completed");
      console.log("📋 Filtered candidate templates:");
      console.log("Count:", data?.length || 0);
      console.log("Templates found:", data?.map((t) => t.template_code) || []);

      console.log("💡 Step 6: Starting data mapping...");

      // Map database fields to frontend interface
      const mappedData = (data || []).map((template) => {
        console.log("💡 Step 6a: Mapping template:", template.template_code);
        const mapped = {
          id: template.id,
          name: template.template_name,
          code: template.template_code,
          subject: template.subject_template,
          htmlContent: template.body_template, // Map body_template to htmlContent
          textContent: template.body_template, // Use same content for text (will be converted)
          variables: this.parseVariables(template.variables), // Parse variables correctly
          category: "recruitment" as const, // Default category for HR templates
          isActive: template.is_active === true, // Map is_active to isActive
          created_at: template.created_at,
          updated_at: template.updated_at,
        };
        console.log("💡 Step 6b: Mapped template result:", mapped);
        return mapped;
      });

      console.log("✅ Step 6 SUCCESS: Data mapping completed");
      console.log(
        `✅ EnhancedEmailTemplateService: Successfully loaded ${mappedData.length} candidate templates`,
      );
      console.log(
        "Final mapped template codes:",
        mappedData.map((t) => t.code),
      );

      console.log("💡 Step 7: Returning final result...");
      console.log("Final result:", mappedData);
      console.groupEnd();

      return mappedData;
    }, "getAllTemplates");
  }

  /**
   * Get template by ID
   */
  async getTemplateById(
    id: string,
  ): Promise<ServiceResult<EmailTemplate | null>> {
    return this.execute(
      async () => {
        console.log(`🔍 Getting template by ID: ${id}`);

        const { data, error } = await supabase
          .from("email_templates")
          .select("*")
          .eq("id", id)
          .single();

        if (error && error.code !== "PGRST116") {
          console.error(`❌ Error fetching template ${id}:`, error);
          throw error;
        }

        if (!data) {
          console.log(`⚠️ Template ${id} not found`);
          return null;
        }

        console.log(`✅ Found template ${id}:`, data.template_name);

        // Map database fields to frontend interface
        return {
          id: data.id,
          name: data.template_name,
          code: data.template_code,
          subject: data.subject_template,
          htmlContent: data.body_template,
          textContent: data.body_template,
          variables: this.parseVariables(data.variables),
          category: "recruitment" as const,
          isActive: data.is_active === true,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };
      },
      "getTemplateById",
      { id },
    );
  }

  /**
   * Get template by code
   */
  async getTemplateByCode(
    code: string,
  ): Promise<ServiceResult<EmailTemplate | null>> {
    return this.execute(
      async () => {
        console.log(`🔍 Getting template by code: ${code}`);

        const { data, error } = await supabase
          .from("email_templates")
          .select("*")
          .eq("template_code", code) // Using snake_case field name
          .eq("is_active", true) // Using snake_case field name
          .single();

        if (error && error.code !== "PGRST116") {
          console.error(`❌ Error fetching template ${code}:`, error);
          throw error;
        }

        if (!data) {
          console.log(`⚠️ Template ${code} not found`);
          return null;
        }

        console.log(`✅ Found template ${code}:`, data.template_name);

        // Map database fields to frontend interface
        return {
          id: data.id,
          name: data.template_name,
          code: data.template_code,
          subject: data.subject_template,
          htmlContent: data.body_template,
          textContent: data.body_template,
          variables: this.parseVariables(data.variables),
          category: "recruitment" as const,
          isActive: data.is_active === true,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };
      },
      "getTemplateByCode",
      { code },
    );
  }

  /**
   * Create new template
   */
  async createTemplate(
    template: EmailTemplateInsert,
  ): Promise<ServiceResult<EmailTemplate>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("email_templates")
          .insert({
            name: template.name,
            code: template.code,
            subject: template.subject,
            htmlContent: template.htmlContent,
            textContent: template.textContent,
            variables: template.variables,
            category: template.category,
            isActive: template.isActive ?? true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      "createTemplate",
      { templateCode: template.code },
    );
  }

  /**
   * Update template
   */
  async updateTemplate(
    id: string,
    updates: Partial<EmailTemplateInsert>,
  ): Promise<ServiceResult<EmailTemplate>> {
    return this.execute(
      async () => {
        const updateData: any = {
          updated_at: new Date().toISOString(),
        };

        if (updates.name) updateData.name = updates.name;
        if (updates.code) updateData.code = updates.code;
        if (updates.subject) updateData.subject = updates.subject;
        if (updates.htmlContent) updateData.htmlContent = updates.htmlContent;
        if (updates.textContent) updateData.textContent = updates.textContent;
        if (updates.variables) updateData.variables = updates.variables;
        if (updates.category) updateData.category = updates.category;
        if (updates.isActive !== undefined)
          updateData.isActive = updates.isActive;

        const { data, error } = await supabase
          .from("email_templates")
          .update(updateData)
          .eq("id", id)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      "updateTemplate",
      { id },
    );
  }

  /**
   * Delete template
   */
  async deleteTemplate(id: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("email_templates")
          .delete()
          .eq("id", id);

        if (error) throw error;
      },
      "deleteTemplate",
      { id },
    );
  }

  /**
   * Generate email content with AI from share link
   */
  async generateAIContent(
    request: AIContentRequest,
  ): Promise<ServiceResult<EmailContent>> {
    return this.execute(
      async () => {
        let contentData = "";

        // Extract content from share link if provided
        if (request.shareLink) {
          const parseResult = await shareLinkParserService.processShareLink(
            request.shareLink,
            {
              formats: [DocumentFormat.MARKDOWN],
              onProgress: undefined,
            },
          );

          if (!parseResult.success) {
            throw new Error(`Failed to parse share link: ${parseResult.error}`);
          }

          const structured = parseResult.data!;
          contentData = `Title: ${structured.content.title}\n\nSummary: ${structured.content.summary}\n\nKey Points:\n${structured.content.keyPoints.join("\n- ")}\n\nContent:\n${structured.content.sections.map((s) => `## ${s.heading}\n${s.content}`).join("\n\n")}`;
        }

        // Build AI prompt
        const prompt = this.buildAIEmailPrompt(request, contentData);

        // Generate content with AI
        const aiResult = await this.aiService.processText(prompt);

        if (!aiResult.success || !aiResult.data) {
          throw new Error(
            `AI content generation failed: ${aiResult.error || "No data returned"}`,
          );
        }

        return this.parseAIEmailResponse(aiResult.data);
      },
      "generateAIContent",
      { templateType: request.templateType, hasShareLink: !!request.shareLink },
    );
  }

  /**
   * Process email template with variables and generate final content
   */
  async processTemplate(
    templateId: string,
    variables: Record<string, string>,
    aiContent?: AIContentRequest,
  ): Promise<ServiceResult<EmailContent>> {
    return this.execute(
      async () => {
        const templateResult = await this.getTemplateById(templateId);

        if (!templateResult.success || !templateResult.data) {
          throw new Error("Template not found");
        }

        const template = templateResult.data;
        let finalContent: EmailContent;

        // Generate AI content if requested
        if (aiContent) {
          const aiResult = await this.generateAIContent(aiContent);

          if (!aiResult.success) {
            throw new Error(`AI content generation failed: ${aiResult.error}`);
          }

          finalContent = aiResult.data!;

          // Merge template variables with AI content
          finalContent.variables = { ...variables, ...finalContent.variables };
        } else {
          // Use template content directly
          finalContent = {
            subject: this.substituteVariables(template.subject, variables),
            htmlBody: this.substituteVariables(template.htmlContent, variables),
            textBody: this.substituteVariables(template.textContent, variables),
            variables,
          };
        }

        return finalContent;
      },
      "processTemplate",
      { templateId, hasAIContent: !!aiContent },
    );
  }

  /**
   * Send email directly using template
   */
  async sendTemplateEmail(
    request: EmailSendRequest,
  ): Promise<ServiceResult<EmailSendResult>> {
    return this.execute(
      async () => {
        // Process template to get final content
        const contentResult = await this.processTemplate(
          request.templateId,
          request.variables,
          request.aiContent,
        );

        if (!contentResult.success) {
          throw new Error(`Template processing failed: ${contentResult.error}`);
        }

        const content = contentResult.data!;

        // Get active email configuration
        const activeConfig = await EmailConfigService.getActiveConfig();

        if (!activeConfig) {
          throw new Error("No active email configuration found");
        }

        // Send emails to all recipients
        const results: EmailSendResult["recipients"] = [];

        for (const recipient of request.recipients) {
          try {
            if (request.scheduledAt) {
              // Schedule email for later
              await this.scheduleEmail({
                recipient,
                subject: content.subject,
                htmlBody: content.htmlBody,
                textBody: content.textBody,
                scheduledAt: request.scheduledAt,
                priority: request.priority,
                configId: activeConfig.id,
              });

              results.push({ email: recipient, status: "scheduled" });
            } else {
              // Send immediately using unified service
              const sendResult = await UnifiedEmailService.sendEmail({
                to: recipient,
                subject: content.subject,
                htmlContent: content.htmlBody,
                textContent: content.textBody,
                templateCode: request.templateId,
              });

              if (sendResult.success) {
                results.push({ email: recipient, status: "sent" });
              } else {
                results.push({
                  email: recipient,
                  status: "failed",
                  error: sendResult.message,
                });
              }
            }
          } catch (error) {
            results.push({
              email: recipient,
              status: "failed",
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }

        const allSuccessful = results.every(
          (r) => r.status === "sent" || r.status === "scheduled",
        );

        return {
          success: allSuccessful,
          messageId: `batch_${Date.now()}`,
          recipients: results,
        };
      },
      "sendTemplateEmail",
      {
        templateId: request.templateId,
        recipientCount: request.recipients.length,
      },
    );
  }

  /**
   * Parse variables from database format to frontend format
   */
  private parseVariables(variables: any): EmailTemplateVariable[] {
    try {
      let parsedVariables: string[] = [];

      if (Array.isArray(variables)) {
        parsedVariables = variables;
      } else if (typeof variables === "string") {
        parsedVariables = JSON.parse(variables);
      } else if (variables === null || variables === undefined) {
        return [];
      }

      // Convert string array to EmailTemplateVariable format
      return parsedVariables.map((varName) => ({
        key: varName,
        label: this.getVariableLabel(varName),
        required: true,
        type: this.getVariableType(varName),
      }));
    } catch (error) {
      console.warn("Failed to parse template variables:", error);
      return [];
    }
  }

  /**
   * Get human-readable label for variable
   */
  private getVariableLabel(varName: string): string {
    const labelMap: Record<string, string> = {
      candidateName: "Tên ứng viên",
      position: "Vị trí",
      interviewDate: "Ngày phỏng vấn",
      interviewLocation: "Địa điểm phỏng vấn",
      interviewer: "Người phỏng vấn",
      startDate: "Ngày bắt đầu làm việc",
      department: "Phòng ban",
      manager: "Quản lý trực tiếp",
    };
    return labelMap[varName] || varName;
  }

  /**
   * Get variable type for UI
   */
  private getVariableType(
    varName: string,
  ): "text" | "date" | "email" | "url" | "number" {
    const typeMap: Record<
      string,
      "text" | "date" | "email" | "url" | "number"
    > = {
      interviewDate: "date",
      startDate: "date",
    };
    return typeMap[varName] || "text";
  }

  /**
   * Substitute variables in content
   */
  private substituteVariables(
    content: string,
    variables: Record<string, string>,
  ): string {
    let result = content;

    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, "g");
      result = result.replace(regex, value || "");
    }

    return result;
  }

  /**
   * Build AI prompt for email generation
   */
  private buildAIEmailPrompt(
    request: AIContentRequest,
    contentData: string,
  ): string {
    const typeMapping = {
      interview: "thư mời phỏng vấn",
      offer: "thư mời nhận việc",
      rejection: "thư từ chối lịch sự",
      custom: "email tùy chỉnh",
    };

    const toneMapping = {
      formal: "trang trọng, chính thức",
      friendly: "thân thiện, gần gũi",
      professional: "chuyên nghiệp",
      casual: "thân mật, thoải mái",
    };

    return `
Tạo một email ${typeMapping[request.templateType]} với tone ${toneMapping[request.tone]} bằng tiếng ${request.language === "vi" ? "Việt" : "Anh"}.

${
  request.candidateInfo
    ? `
Thông tin ứng viên:
- Tên: ${request.candidateInfo.name}
- Vị trí: ${request.candidateInfo.position}  
- Email: ${request.candidateInfo.email}
${request.candidateInfo.phone ? `- Điện thoại: ${request.candidateInfo.phone}` : ""}
`
    : ""
}

${
  contentData
    ? `
Nội dung từ shared link để tham khảo:
${contentData}
`
    : ""
}

${
  request.customPrompt
    ? `
Yêu cầu đặc biệt: ${request.customPrompt}
`
    : ""
}

Tạo email bao gồm:
1. Subject line phù hợp
2. HTML content với styling đẹp
3. Text content (plain text version)

Trả về kết quả dưới dạng JSON:
{
  "subject": "Subject line",
  "htmlBody": "HTML content with inline CSS",
  "textBody": "Plain text version",
  "variables": {
    "detectedVariable1": "value1",
    "detectedVariable2": "value2"
  }
}

Chỉ trả về JSON, không thêm text giải thích.
`;
  }

  /**
   * Parse AI email response
   */
  private parseAIEmailResponse(response: string): EmailContent {
    try {
      let cleanResponse = response.trim();

      // Remove markdown code blocks if present
      if (cleanResponse.startsWith("```")) {
        cleanResponse = cleanResponse
          .replace(/```json\n?/g, "")
          .replace(/```\n?/g, "");
      }

      const parsed = JSON.parse(cleanResponse);

      return {
        subject: parsed.subject || "Email Subject",
        htmlBody: parsed.htmlBody || parsed.textBody || "Email content",
        textBody:
          parsed.textBody ||
          parsed.htmlBody?.replace(/<[^>]*>/g, "") ||
          "Email content",
        variables: parsed.variables || {},
      };
    } catch (error) {
      logger.error(
        "Failed to parse AI email response",
        "EnhancedEmailTemplateService",
        { error: error.message },
      );

      // Fallback
      return {
        subject: "AI Generated Email",
        htmlBody: response,
        textBody: response.replace(/<[^>]*>/g, ""),
        variables: {},
      };
    }
  }

  /**
   * Schedule email for later delivery
   */
  private async scheduleEmail(params: {
    recipient: string;
    subject: string;
    htmlBody: string;
    textBody: string;
    scheduledAt: string;
    priority: string;
    configId: string;
  }): Promise<void> {
    const { error } = await supabase.from("scheduled_emails").insert({
      recipient: params.recipient,
      subject: params.subject,
      html_body: params.htmlBody,
      text_body: params.textBody,
      scheduled_at: params.scheduledAt,
      priority: params.priority,
      config_id: params.configId,
      status: "scheduled",
      created_at: new Date().toISOString(),
    });

    if (error) throw error;
  }

  /**
   * Get template statistics
   */
  async getTemplateStats(templateId: string): Promise<
    ServiceResult<{
      totalSent: number;
      successRate: number;
      lastUsed: string | null;
    }>
  > {
    return this.execute(
      async () => {
        // This would query email logs for statistics
        // For now, return mock data
        return {
          totalSent: 0,
          successRate: 0,
          lastUsed: null,
        };
      },
      "getTemplateStats",
      { templateId },
    );
  }
}

// Export singleton instance
export const enhancedEmailTemplateService = new EnhancedEmailTemplateService();
