import { companyInfoService } from "./companyInfoService";
/**
 * 👥 INTERVIEWERS SERVICE - Kết hợp cả 2 nguồn interviewers và company_contacts
 *
 * Tuân thủ BaseService pattern và code conventions
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";
import { COMPANY_INFO } from "@/constants/companyInfo";

// Types cho interviewer từ các nguồn khác nhau
export interface InterviewerOption {
  id: string;
  interviewer_code: string;
  full_name: string;
  position_title: string;
  email: string;
  phone?: string;
  extension?: string;
  department_id?: number;
  department_name?: string;
  department_code?: string;
  source_table: "interviewers" | "company_contacts";
  can_send_emails?: boolean;
  can_be_hr_contact?: boolean;
  company_name?: string;
  company_logo_url?: string;
  signature_html_template?: string;
  signature_text_template?: string;
}

export interface InterviewerEmailData {
  full_name: string;
  position_title: string;
  email: string;
  phone?: string;
  extension?: string;
  department_name?: string;
  company_name: string;
  company_logo_url: string;
  signature_html_template?: string;
  signature_text_template?: string;
  can_send_emails: boolean;
  source_table: "interviewers" | "company_contacts";
}

/**
 * Interviewers Service - Kết hợp cả 2 nguồn
 */
export class InterviewersService extends BaseService {
  constructor() {
    super("InterviewersService");
  }

  /**
   * Helper method để map role_code to position title
   */
  private getRoleTitle(roleCode: string): string {
    const roleTitleMap: Record<string, string> = {
      hr_admin: "Quản lý Nhân sự",
      hr_staff: "Nhân viên Nhân sự",
      super_admin: "Quản trị viên hệ thống",
      admin: "Quản trị viên",
      user: "Nhân viên",
    };
    return roleTitleMap[roleCode] || "Nhân viên";
  }

  /**
   * Lấy tất cả interviewers từ company_contacts table
   */
  async getAllInterviewers(
    departmentId?: number,
  ): Promise<ServiceResult<InterviewerOption[]>> {
    return this.execute(
      async () => {
        // Get dynamic company variables
        const companyResult = await companyInfoService.getEmailVariables();
        const companyVars =
          companyResult.success && companyResult.data
            ? companyResult.data
            : {
                companyName: "",
                companyEmail: "nhansu@kienthanhtin.com",
                contactPhone: "0919 534 349",
              };

        // Try company_contacts first (primary source)
        try {
          console.log("👥 Loading interviewers from company_contacts table");

          // First try with can_be_interviewer filter (if column exists)
          let contactsData = null;
          let contactsError = null;

          try {
            let query = supabase
              .from("company_contacts")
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
              .eq("can_be_interviewer", true)
              .eq("is_active", true);

            if (departmentId) {
              query = query.eq("department_id", departmentId);
            }

            query = query.order("sort_order").order("full_name");

            const result = await query;
            contactsData = result.data;
            contactsError = result.error;
          } catch (filterError) {
            // can_be_interviewer column might not exist yet
            console.warn(
              "⚠️ Filter by can_be_interviewer failed, trying without filter:",
              filterError,
            );
          }

          // If filtering failed (400 error), try fetching all and filtering in JS
          if (contactsError || !contactsData) {
            console.log(
              "🔄 Fallback: Loading all contacts and filtering in JS",
            );

            // Query without ordering by sort_order (might not exist)
            let query = supabase.from("company_contacts").select(`
                *,
                departments (
                  id,
                  code,
                  name
                )
              `);

            if (departmentId) {
              query = query.eq("department_id", departmentId);
            }

            // Try to order, but don't fail if columns don't exist
            try {
              query = query.order("sort_order").order("full_name");
            } catch {
              query = query.order("full_name");
            }

            const { data: allContacts, error: allError } = await query;

            if (allError) {
              // If even basic query fails, try minimal query
              console.warn(
                "⚠️ Full query failed, trying minimal query:",
                allError,
              );
              const { data: minimalContacts, error: minimalError } =
                await supabase
                  .from("company_contacts")
                  .select("*")
                  .order("full_name");

              if (minimalError) throw minimalError;

              // Use minimal data
              if (minimalContacts && minimalContacts.length > 0) {
                const hasCanBeInterviewer =
                  "can_be_interviewer" in minimalContacts[0];
                const hasIsInterviewer = "is_interviewer" in minimalContacts[0];
                const hasIsActive = "is_active" in minimalContacts[0];

                if (hasCanBeInterviewer && hasIsActive) {
                  contactsData = minimalContacts.filter(
                    (c) =>
                      c.can_be_interviewer === true && c.is_active !== false,
                  );
                } else if (hasIsInterviewer && hasIsActive) {
                  // Use old column name
                  contactsData = minimalContacts.filter(
                    (c) => c.is_interviewer === true && c.is_active !== false,
                  );
                } else if (hasIsActive) {
                  contactsData = minimalContacts.filter(
                    (c) => c.is_active !== false,
                  );
                } else {
                  contactsData = minimalContacts;
                }
              } else {
                contactsData = [];
              }
            } else {
              // Filter in JS - check if columns exist
              if (allContacts && allContacts.length > 0) {
                const hasCanBeInterviewer =
                  "can_be_interviewer" in allContacts[0];
                const hasIsInterviewer = "is_interviewer" in allContacts[0];
                const hasIsActive = "is_active" in allContacts[0];

                if (hasCanBeInterviewer && hasIsActive) {
                  contactsData = allContacts.filter(
                    (c) =>
                      c.can_be_interviewer === true && c.is_active !== false,
                  );
                } else if (hasIsInterviewer && hasIsActive) {
                  // Use old column name
                  contactsData = allContacts.filter(
                    (c) => c.is_interviewer === true && c.is_active !== false,
                  );
                } else if (hasIsActive) {
                  contactsData = allContacts.filter(
                    (c) => c.is_active !== false,
                  );
                } else {
                  contactsData = allContacts;
                }
              } else {
                contactsData = [];
              }
            }
          }

          if (contactsData && contactsData.length > 0) {
            const contactInterviewers = contactsData.map((contact) => ({
              // Handle both old and new schema
              id: `CC_${contact.employee_code || contact.position_code || contact.id}`,
              interviewer_code:
                contact.employee_code ||
                contact.position_code ||
                String(contact.id).substring(0, 8),
              full_name: contact.full_name,
              position_title: contact.position_title || "",
              email: contact.email,
              phone: contact.phone,
              extension: contact.extension,
              department_id: contact.department_id,
              department_name: contact.departments?.name || contact.department,
              department_code: contact.departments?.code,
              source_table: "company_contacts" as const,
              can_send_emails: contact.can_send_emails ?? false,
              can_be_hr_contact: contact.can_be_hr_contact ?? false,
              company_name: contact.company_name,
              company_logo_url: contact.company_logo_url,
              signature_html_template: contact.signature_html_template,
              signature_text_template: contact.signature_text_template,
            }));

            console.log(
              `✅ Loaded ${contactInterviewers.length} interviewers from company_contacts`,
            );
            return contactInterviewers;
          }

          console.warn(
            "⚠️ No data in company_contacts, trying profiles fallback",
          );
        } catch (contactsError) {
          console.error(
            "❌ Error loading from company_contacts:",
            contactsError,
          );
        }

        // Fallback to profiles table if company_contacts is empty or has errors
        try {
          console.log("🔄 Fallback: Using profiles table for interviewers");

          const { data: profilesData, error: profilesError } = await supabase
            .from("profiles")
            .select("*")
            .eq("is_active", true)
            .in("role_code", ["hr_admin", "hr_staff", "super_admin"])
            .order("full_name");

          if (profilesError) throw profilesError;

          const profileInterviewers = (profilesData || []).map((profile) => ({
            id: `PROFILE_${profile.id}`,
            interviewer_code: profile.role_code || "USER",
            full_name: profile.full_name,
            position_title: this.getRoleTitle(profile.role_code),
            email: profile.email,
            phone: undefined,
            extension: undefined,
            department_id: 2, // Default to HR department
            department_name: "Nhân sự",
            department_code: "HR",
            source_table: "company_contacts" as const,
            can_send_emails: ["hr_admin", "hr_staff"].includes(
              profile.role_code,
            ),
            can_be_hr_contact: ["hr_admin", "hr_staff"].includes(
              profile.role_code,
            ),
            company_name: companyVars.companyName,
            company_logo_url: "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
            signature_html_template: undefined,
            signature_text_template: undefined,
          }));

          console.log(
            `✅ Fallback: Loaded ${profileInterviewers.length} interviewers from profiles`,
          );
          return profileInterviewers;
        } catch (profilesError) {
          console.error("❌ Profiles fallback also failed:", profilesError);

          // Last resort fallback - return default HR contact
          return [
            {
              id: "FALLBACK_HR",
              interviewer_code: "HR_DEFAULT",
              full_name: "Trần Thùy Ngọc",
              position_title: "Nhân viên Nhân sự hành chính",
              email: companyVars.companyEmail,
              phone: companyVars.contactPhone,
              extension: undefined,
              department_id: 2,
              department_name: "Nhân sự",
              department_code: "HR",
              source_table: "company_contacts" as const,
              can_send_emails: true,
              can_be_hr_contact: true,
              company_name: companyVars.companyName,
              company_logo_url: "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
              signature_html_template: undefined,
              signature_text_template: undefined,
            },
          ];
        }
      },
      "getAllInterviewers",
      { departmentId },
    );
  }

  /**
   * Lấy từ bảng interviewers
   */
  private async getFromInterviewersTable(
    departmentId?: number,
  ): Promise<ServiceResult<InterviewerOption[]>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("interviewers")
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
          .eq("is_active", true);

        if (departmentId) {
          query = query.eq("department_id", departmentId);
        }

        query = query.order("sort_order").order("name");

        const { data, error } = await query;

        if (error) throw error;

        // Transform to common format
        return (data || []).map((item) => ({
          id: `INT_${item.code}`,
          interviewer_code: item.code,
          full_name: item.name,
          position_title: item.title || "",
          email: item.email || "",
          phone: undefined,
          extension: undefined,
          department_id: item.department_id,
          department_name: item.departments?.name,
          department_code: item.departments?.code,
          source_table: "interviewers" as const,
          can_send_emails: false,
          can_be_hr_contact: false,
          company_name: COMPANY_INFO.name,
          company_logo_url: COMPANY_INFO.logoUrl,
        }));
      },
      "getFromInterviewersTable",
      { departmentId },
    );
  }

  /**
   * Lấy từ bảng company_contacts
   */
  private async getFromCompanyContacts(
    departmentId?: number,
  ): Promise<ServiceResult<InterviewerOption[]>> {
    return this.execute(
      async () => {
        // Try with can_be_interviewer filter first
        let data = null;
        let error = null;

        try {
          let query = supabase
            .from("company_contacts")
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
            .eq("can_be_interviewer", true)
            .eq("is_active", true);

          if (departmentId) {
            query = query.eq("department_id", departmentId);
          }

          query = query.order("sort_order").order("full_name");

          const result = await query;
          data = result.data;
          error = result.error;
        } catch (filterError) {
          console.warn("⚠️ Filter by can_be_interviewer failed:", filterError);
        }

        // Fallback: fetch all and filter in JS if columns don't exist
        if (error || !data) {
          let query = supabase.from("company_contacts").select(`
              *,
              departments (
                id,
                code,
                name
              )
            `);

          if (departmentId) {
            query = query.eq("department_id", departmentId);
          }

          query = query.order("sort_order").order("full_name");

          const { data: allData, error: allError } = await query;

          if (allError) throw allError;

          // Filter in JS
          if (allData && allData.length > 0) {
            const hasCanBeInterviewer = "can_be_interviewer" in allData[0];
            const hasIsActive = "is_active" in allData[0];

            if (hasCanBeInterviewer && hasIsActive) {
              data = allData.filter(
                (c) => c.can_be_interviewer === true && c.is_active !== false,
              );
            } else if (hasIsActive) {
              data = allData.filter((c) => c.is_active !== false);
            } else {
              data = allData;
            }
          } else {
            data = [];
          }
        }

        // Transform to common format
        return (data || []).map((contact) => ({
          id: `CC_${contact.employee_code}`,
          interviewer_code: contact.employee_code,
          full_name: contact.full_name,
          position_title: contact.position_title,
          email: contact.email,
          phone: contact.phone,
          extension: contact.extension,
          department_id: contact.department_id,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code,
          source_table: "company_contacts" as const,
          can_send_emails: contact.can_send_emails,
          can_be_hr_contact: contact.can_be_hr_contact,
          company_name: contact.company_name,
          company_logo_url: contact.company_logo_url,
          signature_html_template: contact.signature_html_template,
          signature_text_template: contact.signature_text_template,
        }));
      },
      "getFromCompanyContacts",
      { departmentId },
    );
  }

  /**
   * Lấy chi tiết interviewer cho email template
   */
  async getInterviewerEmailData(
    interviewerIdentifier: string,
  ): Promise<ServiceResult<InterviewerEmailData | null>> {
    this.validateRequired({ interviewerIdentifier }, ["interviewerIdentifier"]);

    return this.execute(
      async () => {
        // Try to use the function first
        try {
          const { data, error } = await supabase.rpc(
            "get_interviewer_email_data",
            { interviewer_identifier: interviewerIdentifier },
          );

          if (error) throw error;

          if (data && data.length > 0) {
            return data[0];
          }

          return null;
        } catch (rpcError) {
          console.log("RPC function not available, trying direct queries...");

          // Fallback: Try company_contacts first
          const contactResult = await this.getContactByCode(
            interviewerIdentifier,
          );
          if (contactResult.success && contactResult.data) {
            return {
              full_name: contactResult.data.full_name,
              position_title: contactResult.data.position_title,
              email: contactResult.data.email,
              phone: contactResult.data.phone,
              extension: contactResult.data.extension,
              department_name: contactResult.data.department_name,
              company_name:
                contactResult.data.company_name ||
                "CÔNG TY TNHH KIÊN THÀNH TÍN",
              company_logo_url:
                contactResult.data.company_logo_url ||
                "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
              signature_html_template:
                contactResult.data.signature_html_template,
              signature_text_template:
                contactResult.data.signature_text_template,
              can_send_emails: contactResult.data.can_send_emails || false,
              source_table: "company_contacts",
            };
          }

          // Try interviewers table
          const interviewerResult = await this.getInterviewerByCode(
            interviewerIdentifier,
          );
          if (interviewerResult.success && interviewerResult.data) {
            return {
              full_name: interviewerResult.data.name,
              position_title: interviewerResult.data.title || "",
              email: interviewerResult.data.email || "",
              department_name: interviewerResult.data.department_name,
              company_name: COMPANY_INFO.name,
              company_logo_url: COMPANY_INFO.logoUrl,
              can_send_emails: false,
              source_table: "interviewers",
            };
          }

          return null;
        }
      },
      "getInterviewerEmailData",
      { interviewerIdentifier },
    );
  }

  /**
   * Lấy company contact theo code
   */
  private async getContactByCode(
    employeeCode: string,
  ): Promise<ServiceResult<any>> {
    return this.execute(
      async () => {
        // Try with filters first
        let data = null;
        let error = null;

        try {
          const result = await supabase
            .from("company_contacts")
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
            .eq("employee_code", employeeCode)
            .eq("can_be_interviewer", true)
            .eq("is_active", true)
            .maybeSingle();

          data = result.data;
          error = result.error;
        } catch (filterError) {
          console.warn(
            "⚠️ Filter by can_be_interviewer failed in getContactByCode:",
            filterError,
          );
        }

        // Fallback: query without filters if columns don't exist
        if (error || data === undefined) {
          const { data: fallbackData, error: fallbackError } = await supabase
            .from("company_contacts")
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
            .eq("employee_code", employeeCode)
            .maybeSingle();

          if (fallbackError) throw fallbackError;
          data = fallbackData;
        }

        if (!data) return null;

        return {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code,
        };
      },
      "getContactByCode",
      { employeeCode },
    );
  }

  /**
   * Lấy interviewer theo code
   */
  private async getInterviewerByCode(
    code: string,
  ): Promise<ServiceResult<any>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("interviewers")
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
          .eq("code", code)
          .eq("is_active", true)
          .maybeSingle();

        if (error) throw error;

        if (!data) return null;

        return {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code,
        };
      },
      "getInterviewerByCode",
      { code },
    );
  }

  /**
   * Tìm kiếm interviewers
   */
  async searchInterviewers(
    query: string,
  ): Promise<ServiceResult<InterviewerOption[]>> {
    this.validateRequired({ query }, ["query"]);

    return this.execute(
      async () => {
        const allInterviewersResult = await this.getAllInterviewers();

        if (!allInterviewersResult.success) {
          return [];
        }

        // Filter by search query
        const searchTerm = query.toLowerCase();
        return allInterviewersResult.data.filter(
          (interviewer) =>
            interviewer.full_name.toLowerCase().includes(searchTerm) ||
            interviewer.interviewer_code.toLowerCase().includes(searchTerm) ||
            interviewer.position_title.toLowerCase().includes(searchTerm) ||
            interviewer.email.toLowerCase().includes(searchTerm),
        );
      },
      "searchInterviewers",
      { query },
    );
  }
}

// Export singleton instance following project pattern
export const interviewersService = new InterviewersService();
export default interviewersService;
