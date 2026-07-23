/**
 * 👥 COMPANY CONTACTS SERVICE - Quản lý liên hệ công ty
 *
 * Tuân thủ BaseService pattern và code conventions
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";

// Define CompanyContact type directly
export interface CompanyContact {
  id: string;
  employee_code?: string;
  full_name: string;
  position_title?: string;
  email?: string;
  phone?: string;
  department_id?: number;
  can_be_hr_contact?: boolean;
  can_be_interviewer?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ContactWithDepartment extends CompanyContact {
  department_name?: string;
  department_code?: string;
}

// Helper types for CRUD operations
export type CompanyContactInsert = Omit<
  CompanyContact,
  "id" | "created_at" | "updated_at"
>;
export type CompanyContactUpdate = Partial<CompanyContactInsert>;

/**
 * Company Contacts Service - Extends BaseService
 */
export class CompanyContactsService extends BaseService {
  constructor() {
    super("CompanyContactsService");
  }

  /**
   * Lấy danh sách HR contacts - query trực tiếp từ company_contacts table
   */
  async getHRContacts(): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(async () => {
      // Query directly from company_contacts table instead of view
      const { data, error } = await supabase
        .from("company_contacts")
        .select(
          "id, employee_code, full_name, position_title, email, phone, department_id, can_be_hr_contact, can_be_interviewer, is_active",
        )
        .eq("can_be_hr_contact", true)
        .eq("is_active", true)
        .order("full_name");

      if (error) throw error;

      // Map to ContactWithDepartment format
      const mappedData: ContactWithDepartment[] = (data || []).map(
        (contact) => ({
          id: contact.id,
          employee_code: contact.employee_code || undefined,
          full_name: contact.full_name,
          position_title: contact.position_title || undefined,
          email: contact.email || undefined,
          phone: contact.phone || undefined,
          department_id: contact.department_id || undefined,
          can_be_hr_contact: contact.can_be_hr_contact || false,
          can_be_interviewer: contact.can_be_interviewer || false,
          is_active: contact.is_active || false,
        }),
      );

      return mappedData;
    }, "getHRContacts");
  }

  /**
   * Lấy danh sách interviewers - use company_contacts table directly (FIX: bypass v_interviewers view)
   */
  async getInterviewers(
    departmentId?: number,
  ): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(
      async () => {
        console.log(
          "🔍 getInterviewers: Querying company_contacts directly...",
          { departmentId },
        );

        // Use company_contacts table directly instead of v_interviewers view
        let query = supabase
          .from("company_contacts")
          .select(
            "id, employee_code, full_name, position_title, email, phone, department_id, can_be_interviewer, is_active",
          )
          .eq("can_be_interviewer", true)
          .eq("is_active", true);

        if (departmentId) {
          // Include both:
          // 1. People from the specific department
          // 2. BOD/Management who can interview across all departments
          query = query.or(
            `department_id.eq.${departmentId},position_title.ilike.%giám đốc%,position_title.ilike.%BOD%,position_title.ilike.%ban giám đốc%,position_title.ilike.%ceo%,position_title.ilike.%director%,position_title.ilike.%trưởng%`,
          );
        }

        query = query.order("full_name");

        const { data, error } = await query;

        if (error) {
          console.error("❌ getInterviewers query error:", error);
          throw error;
        }

        console.log("✅ getInterviewers success:", {
          count: data?.length || 0,
          departmentId,
          sample: data?.[0],
        });

        // Data from company_contacts already has the correct structure
        return data || [];
      },
      "getInterviewers",
      { departmentId },
    );
  }

  /**
   * Lấy contacts theo department
   */
  async getContactsByDepartment(
    departmentId: number,
  ): Promise<ServiceResult<ContactWithDepartment[]>> {
    this.validateRequired({ departmentId }, ["departmentId"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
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
          .eq("department_id", departmentId)
          .eq("is_active", true)
          .order("full_name");

        if (error) throw error;

        // Transform data to include department info
        const transformedData =
          data?.map((contact) => ({
            ...contact,
            department_name: contact.departments?.name,
            department_code: contact.departments?.code,
          })) || [];

        return transformedData;
      },
      "getContactsByDepartment",
      { departmentId },
    );
  }

  /**
   * Lấy contact theo ID
   */
  async getContactById(
    contactId: string,
  ): Promise<ServiceResult<ContactWithDepartment | null>> {
    this.validateRequired({ contactId }, ["contactId"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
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
          .eq("id", contactId)
          .maybeSingle();

        if (error) throw error;

        if (!data) return null;

        // Transform data to include department info
        const transformedData: ContactWithDepartment = {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code,
        };

        return transformedData;
      },
      "getContactById",
      { contactId },
    );
  }

  /**
   * Lấy contact theo employee code
   */
  async getContactByCode(
    employeeCode: string,
  ): Promise<ServiceResult<ContactWithDepartment | null>> {
    this.validateRequired({ employeeCode }, ["employeeCode"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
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

        if (error) throw error;

        if (!data) return null;

        // Transform data to include department info
        const transformedData: ContactWithDepartment = {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code,
        };

        return transformedData;
      },
      "getContactByCode",
      { employeeCode },
    );
  }

  /**
   * Lấy những người có thể gửi email
   */
  async getEmailSenders(): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(async () => {
      const { data, error } = await supabase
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
        .eq("can_send_emails", true)
        .eq("is_active", true)
        .order("full_name");

      if (error) throw error;

      // Transform data to include department info
      const transformedData =
        data?.map((contact) => ({
          ...contact,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code,
        })) || [];

      return transformedData;
    }, "getEmailSenders");
  }

  /**
   * Tạo contact mới
   */
  async createContact(
    contactData: CompanyContactInsert,
  ): Promise<ServiceResult<CompanyContact>> {
    this.validateRequired(contactData, [
      "full_name",
      "email",
      "position_title",
      "department_id",
    ]);

    const sanitizedData = this.sanitizeInput(contactData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("company_contacts")
          .insert([sanitizedData])
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      "createContact",
      { employee_code: sanitizedData.employee_code },
    );
  }

  /**
   * Cập nhật contact
   */
  async updateContact(
    contactId: string,
    contactData: CompanyContactUpdate,
  ): Promise<ServiceResult<CompanyContact>> {
    this.validateRequired({ contactId }, ["contactId"]);

    const sanitizedData = this.sanitizeInput(contactData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("company_contacts")
          .update(sanitizedData)
          .eq("id", contactId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      "updateContact",
      { contactId },
    );
  }

  /**
   * Xóa contact (soft delete)
   */
  async deleteContact(contactId: string): Promise<ServiceResult<boolean>> {
    this.validateRequired({ contactId }, ["contactId"]);

    return this.execute(
      async () => {
        const { error } = await supabase
          .from("company_contacts")
          .update({ is_active: false })
          .eq("id", contactId);

        if (error) throw error;

        return true;
      },
      "deleteContact",
      { contactId },
    );
  }

  /**
   * Lấy tất cả contacts với pagination (Admin)
   */
  async getAllContacts(params?: {
    page?: number;
    limit?: number;
    department_id?: number;
    is_active?: boolean;
  }): Promise<
    ServiceResult<{
      data: ContactWithDepartment[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>
  > {
    const pagination = this.normalizePagination(params);

    return this.execute(
      async () => {
        let query = supabase.from("company_contacts").select(
          `
            *,
            departments (
              id,
              code,
              name
            )
          `,
          { count: "exact" },
        );

        // Filters
        if (params?.department_id !== undefined) {
          query = query.eq("department_id", params.department_id);
        }
        if (params?.is_active !== undefined) {
          query = query.eq("is_active", params.is_active);
        }

        // Pagination and sorting
        query = query
          .order("sort_order", { ascending: true })
          .order("full_name", { ascending: true })
          .range(pagination.offset, pagination.offset + pagination.limit - 1);

        const { data, error, count } = await query;

        if (error) throw error;

        // Transform data to include department info
        const transformedData =
          data?.map((contact) => ({
            ...contact,
            department_name: contact.departments?.name,
            department_code: contact.departments?.code,
          })) || [];

        return {
          data: transformedData,
          pagination: {
            page: pagination.page,
            limit: pagination.limit,
            total: count || 0,
            pages: Math.ceil((count || 0) / pagination.limit),
          },
        };
      },
      "getAllContacts",
      params,
    );
  }

  /**
   * Tìm kiếm contacts
   */
  async searchContacts(
    query: string,
  ): Promise<ServiceResult<ContactWithDepartment[]>> {
    this.validateRequired({ query }, ["query"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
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
          .or(
            `full_name.ilike.%${query}%, employee_code.ilike.%${query}%, position_title.ilike.%${query}%`,
          )
          .eq("is_active", true)
          .order("full_name")
          .limit(20);

        if (error) throw error;

        // Transform data to include department info
        const transformedData =
          data?.map((contact) => ({
            ...contact,
            department_name: contact.departments?.name,
            department_code: contact.departments?.code,
          })) || [];

        return transformedData;
      },
      "searchContacts",
      { query },
    );
  }
}

// Export singleton instance following project pattern
export const companyContactsService = new CompanyContactsService();
export default companyContactsService;
