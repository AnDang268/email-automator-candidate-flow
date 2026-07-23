/**
 * 📧 EMAIL VARIABLES SERVICE - Xử lý variables cho email templates
 *
 * Service này lấy dữ liệu từ các nguồn khác nhau và format thành variables cho email templates
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";
import {
  interviewersService,
  type InterviewerEmailData,
} from "./interviewersService";
import {
  companyContactsService,
  type ContactWithDepartment,
} from "./companyContactsService";
import {
  COMPANY_INFO,
  generateCompanySignatureHtml,
  generateCompanySignatureText,
  getDefaultCompanySignature,
} from "@/constants/companyInfo";

export interface EmailVariables {
  // Candidate info
  candidateName?: string;
  candidateTitle?: string;
  candidateEmail?: string;
  candidatePhone?: string;

  // Position info
  position?: string;
  positionCode?: string;
  department?: string;
  salaryRangeMin?: string;
  salaryRangeMax?: string;

  // Contact info (for templates)
  contactPerson?: string;
  contactPhone?: string;

  // Company info
  companyName?: string;
  companyFullName?: string;
  companyAddress?: string;
  companyBranchAddress?: string;
  companyTaxCode?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  companyLogoUrl?: string;

  // HR Manager info
  hrManagerName?: string;
  hrManagerTitle?: string;
  hrManagerEmail?: string;
  hrManagerPhone?: string;
  hrManagerExtension?: string;

  // Interviewer info
  interviewer?: string;
  interviewerTitle?: string;
  interviewerEmail?: string;
  interviewerPhone?: string;
  interviewerExtension?: string;
  interviewerDepartment?: string;

  // Interview info
  interviewLocation?: string;
  interviewDuration?: string;
  interviewType?: string;
  interviewDate?: string;
  interviewTime?: string;

  // Email signature
  signatureHtml?: string;
  signatureText?: string;
  senderName?: string;
  senderTitle?: string;
  senderEmail?: string;
}

/**
 * Email Variables Service
 */
export class EmailVariablesService extends BaseService {
  constructor() {
    super("EmailVariablesService");
  }

  /**
   * Lấy tất cả variables cho application email
   */
  async getApplicationEmailVariables(
    applicationId: string,
  ): Promise<ServiceResult<EmailVariables>> {
    this.validateRequired({ applicationId }, ["applicationId"]);

    return this.execute(
      async () => {
        // Lấy application data
        const { data: application, error: appError } = await supabase
          .from("applications")
          .select(
            `
            *,
            candidates (
              full_name,
              email,
              phone,
              gender,
              position
            )
          `,
          )
          .eq("id", applicationId)
          .single();

        if (appError) throw appError;

        // Map gender to Vietnamese title
        const getCandidateTitle = (gender?: string | null): string => {
          if (gender === "male") return "Anh";
          if (gender === "female") return "Chị";
          return "Anh/Chị"; // Default for 'other' or null
        };

        const variables: EmailVariables = {
          // Candidate info
          candidateName: application.candidates?.full_name,
          candidateTitle: getCandidateTitle(application.candidates?.gender),
          candidateEmail: application.candidates?.email,
          candidatePhone: application.candidates?.phone,

          // Position info - prioritize candidates.position over application.position
          position: application.candidates?.position || application.position,
          department: application.department,

          // Default contact info (will be overridden by HR contact if available)
          contactPerson: "Trần Thúy Ngọc",
          contactPhone: "0919 534 349",

          // Interview info defaults
          interviewLocation: "66 An Dương Vương, P. An Lạc, TP. HCM",
        };

        // Lấy HR contact data nếu có
        if (application.hr_handler) {
          const hrResult = await companyContactsService.getContactByCode(
            application.hr_handler,
          );
          if (hrResult.success && hrResult.data) {
            const hr = hrResult.data;
            variables.hrManagerName = hr.full_name;
            variables.hrManagerTitle = hr.position_title;
            variables.hrManagerEmail = hr.email;
            variables.hrManagerPhone = hr.phone;
            variables.hrManagerExtension = hr.extension;
            variables.companyName = hr.company_name;
            variables.companyFullName = hr.company_full_name;
            variables.companyAddress = hr.company_address;
            variables.companyBranchAddress = hr.company_branch_address;
            variables.companyTaxCode = hr.company_tax_code;
            variables.companyPhone = hr.company_phone;
            variables.companyEmail = hr.company_email;
            variables.companyWebsite = hr.company_website;
            variables.companyLogoUrl = hr.company_logo_url;
            variables.signatureHtml = hr.signature_html_template;
            variables.signatureText = hr.signature_text_template;
            variables.senderName = hr.full_name;
            variables.senderTitle = hr.position_title;
            variables.senderEmail = hr.email;

            // Override contact info with HR data
            variables.contactPerson = hr.full_name;
            variables.contactPhone = hr.phone;
          }
        }

        // Lấy interviewer data nếu có
        if (application.interviewer) {
          const interviewerResult =
            await interviewersService.getInterviewerEmailData(
              application.interviewer,
            );
          if (interviewerResult.success && interviewerResult.data) {
            const interviewer = interviewerResult.data;
            variables.interviewer = interviewer.full_name;
            variables.interviewerTitle = interviewer.position_title;
            variables.interviewerEmail = interviewer.email;
            variables.interviewerPhone = interviewer.phone;
            variables.interviewerExtension = interviewer.extension;
            variables.interviewerDepartment = interviewer.department_name;

            // Nếu chưa có company info từ HR, lấy từ interviewer
            if (!variables.companyName && interviewer.company_name) {
              variables.companyName = interviewer.company_name;
              variables.companyLogoUrl = interviewer.company_logo_url;
            }

            // Nếu interviewer có thể gửi email, dùng signature của họ
            if (
              interviewer.can_send_emails &&
              interviewer.signature_html_template
            ) {
              variables.signatureHtml = interviewer.signature_html_template;
              variables.signatureText = interviewer.signature_text_template;
              variables.senderName = interviewer.full_name;
              variables.senderTitle = interviewer.position_title;
              variables.senderEmail = interviewer.email;
            }
          }
        }

        // Interview info
        if (application.interview_date) {
          const interviewDate = new Date(application.interview_date);
          variables.interviewDate = interviewDate.toLocaleDateString("vi-VN");
          variables.interviewTime = interviewDate.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          });
        }
        variables.interviewLocation =
          application.interview_location || variables.interviewLocation;
        variables.interviewType = application.interview_type;

        return variables;
      },
      "getApplicationEmailVariables",
      { applicationId },
    );
  }

  /**
   * Lấy variables cho position-based email
   */
  async getPositionEmailVariables(
    positionCode: string,
    candidateId?: string,
  ): Promise<ServiceResult<EmailVariables>> {
    this.validateRequired({ positionCode }, ["positionCode"]);

    return this.execute(
      async () => {
        // Lấy position data
        const { data: position, error: posError } = await supabase
          .from("positions")
          .select(
            `
            *,
            departments (
              id,
              code,
              name
            )
          `,
          )
          .eq("position_code", positionCode)
          .single();

        if (posError) throw posError;

        const variables: EmailVariables = {
          // Position info
          position: position.position_name,
          positionCode: position.position_code,
          department: position.departments?.name,
          salaryRangeMin: position.salary_range_min?.toLocaleString("vi-VN"),
          salaryRangeMax: position.salary_range_max?.toLocaleString("vi-VN"),

          // Company info from position defaults
          companyName: position.company_name,
          companyFullName: position.company_full_name,
          companyAddress: position.company_address,
          companyBranchAddress: position.company_branch_address,
          companyTaxCode: position.company_tax_code,
          companyPhone: position.company_phone,
          companyEmail: position.company_email,
          companyWebsite: position.company_website,
          companyLogoUrl: position.company_logo_url,

          // HR info from position defaults
          hrManagerName: position.hr_manager_name,
          hrManagerTitle: position.hr_manager_title,
          hrManagerEmail: position.hr_manager_email,
          hrManagerPhone: position.hr_manager_phone,

          // Interview info
          interviewLocation: position.default_interview_location,
          interviewDuration: position.interview_duration_minutes?.toString(),
          interviewType: position.interview_type,
        };

        // Map gender to Vietnamese title
        const getCandidateTitle = (gender?: string | null): string => {
          if (gender === "male") return "Anh";
          if (gender === "female") return "Chị";
          return "Anh/Chị"; // Default for 'other' or null
        };

        // Lấy candidate data nếu có
        if (candidateId) {
          const { data: candidate, error: candError } = await supabase
            .from("candidates")
            .select("full_name, email, phone, gender")
            .eq("id", candidateId)
            .single();

          if (!candError && candidate) {
            variables.candidateName = candidate.full_name;
            variables.candidateTitle = getCandidateTitle(candidate.gender);
            variables.candidateEmail = candidate.email;
            variables.candidatePhone = candidate.phone;
          }
        }

        // Lấy HR contact từ company_contacts nếu có
        if (position.hr_contact_id) {
          const hrResult = await companyContactsService.getContactById(
            position.hr_contact_id,
          );
          if (hrResult.success && hrResult.data) {
            const hr = hrResult.data;
            variables.hrManagerName = hr.full_name;
            variables.hrManagerTitle = hr.position_title;
            variables.hrManagerEmail = hr.email;
            variables.hrManagerPhone = hr.phone;
            variables.hrManagerExtension = hr.extension;

            // Override company info với data từ contact
            if (hr.company_name) {
              variables.companyName = hr.company_name;
              variables.companyFullName = hr.company_full_name;
              variables.companyAddress = hr.company_address;
              variables.companyBranchAddress = hr.company_branch_address;
              variables.companyTaxCode = hr.company_tax_code;
              variables.companyPhone = hr.company_phone;
              variables.companyEmail = hr.company_email;
              variables.companyWebsite = hr.company_website;
              variables.companyLogoUrl = hr.company_logo_url;
              variables.signatureHtml = hr.signature_html_template;
              variables.signatureText = hr.signature_text_template;
              variables.senderName = hr.full_name;
              variables.senderTitle = hr.position_title;
              variables.senderEmail = hr.email;
            }
          }
        }

        // Lấy interviewer từ company_contacts nếu có
        if (position.interviewer_id) {
          const interviewerResult = await companyContactsService.getContactById(
            position.interviewer_id,
          );
          if (interviewerResult.success && interviewerResult.data) {
            const interviewer = interviewerResult.data;
            variables.interviewer = interviewer.full_name;
            variables.interviewerTitle = interviewer.position_title;
            variables.interviewerEmail = interviewer.email;
            variables.interviewerPhone = interviewer.phone;
            variables.interviewerExtension = interviewer.extension;
            variables.interviewerDepartment = interviewer.department_name;
          }
        }

        return variables;
      },
      "getPositionEmailVariables",
      { positionCode, candidateId },
    );
  }

  /**
   * Replace variables trong email template
   */
  async replaceEmailVariables(
    template: string,
    variables: EmailVariables,
  ): Promise<ServiceResult<string>> {
    return this.execute(
      async () => {
        let result = template;

        // Replace tất cả variables
        Object.entries(variables).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            const regex = new RegExp(`{{${key}}}`, "g");
            result = result.replace(regex, String(value));
          }
        });

        // Replace một số variables với tên khác nhau (backward compatibility)
        const aliasMap: Record<string, string> = {
          "{{position}}": variables.position || "",
          "{{candidateName}}": variables.candidateName || "",
          "{{hrManagerName}}": variables.hrManagerName || "",
          "{{interviewer}}": variables.interviewer || "",
          "{{companyName}}": variables.companyName || "",
          "{{companyLogoUrl}}": variables.companyLogoUrl || "",
        };

        Object.entries(aliasMap).forEach(([placeholder, value]) => {
          result = result.replace(
            new RegExp(placeholder.replace(/[{}]/g, "\\$&"), "g"),
            value,
          );
        });

        return result;
      },
      "replaceEmailVariables",
      {
        templateLength: template.length,
        variablesCount: Object.keys(variables).length,
      },
    );
  }

  /**
   * Lấy default signature cho người gửi
   */
  async getDefaultSignature(
    senderIdentifier: string,
  ): Promise<ServiceResult<{ html: string; text: string }>> {
    this.validateRequired({ senderIdentifier }, ["senderIdentifier"]);

    return this.execute(
      async () => {
        // Thử tìm trong company_contacts trước
        const contactResult =
          await companyContactsService.getContactByCode(senderIdentifier);
        if (contactResult.success && contactResult.data) {
          const contact = contactResult.data;
          return {
            html:
              contact.signature_html_template ||
              this.generateDefaultSignatureHtml(contact),
            text:
              contact.signature_text_template ||
              this.generateDefaultSignatureText(contact),
          };
        }

        // Thử tìm trong interviewers
        const interviewerResult =
          await interviewersService.getInterviewerEmailData(senderIdentifier);
        if (interviewerResult.success && interviewerResult.data) {
          const interviewer = interviewerResult.data;
          return {
            html:
              interviewer.signature_html_template ||
              this.generateDefaultSignatureHtml(interviewer),
            text:
              interviewer.signature_text_template ||
              this.generateDefaultSignatureText(interviewer),
          };
        }

        // Default signature
        return {
          html: this.generateDefaultCompanySignature(),
          text: this.generateDefaultCompanySignatureText(),
        };
      },
      "getDefaultSignature",
      { senderIdentifier },
    );
  }

  /**
   * Generate default HTML signature
   */
  private generateDefaultSignatureHtml(person: any): string {
    return generateCompanySignatureHtml({
      senderName: person.full_name,
      senderTitle: person.position_title,
      senderEmail: person.email,
      extension: person.extension,
    });
  }

  /**
   * Generate default text signature
   */
  private generateDefaultSignatureText(person: any): string {
    return generateCompanySignatureText({
      senderName: person.full_name,
      senderTitle: person.position_title,
      senderEmail: person.email,
      extension: person.extension,
    });
  }

  /**
   * Generate default company signature
   */
  private generateDefaultCompanySignature(): string {
    return getDefaultCompanySignature().html;
  }

  /**
   * Generate default company text signature
   */
  private generateDefaultCompanySignatureText(): string {
    return getDefaultCompanySignature().text;
  }
}

// Export singleton instance following project pattern
export const emailVariablesService = new EmailVariablesService();
export default emailVariablesService;
