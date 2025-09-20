/**
 * 👥 COMPANY CONTACTS SERVICE - Quản lý liên hệ công ty
 *
 * Tuân thủ BaseService pattern và code conventions
 */

import { BaseService } from './core/BaseService';
import { supabase } from '@/integrations/supabase/client';
import type { ServiceResult } from './core/interfaces';
import type { Database } from '@/types/database';

// Types từ database schema
type CompanyContact = Database['public']['Tables']['company_contacts']['Row'];
type CompanyContactInsert = Database['public']['Tables']['company_contacts']['Insert'];
type CompanyContactUpdate = Database['public']['Tables']['company_contacts']['Update'];

export interface ContactWithDepartment extends CompanyContact {
  department_name?: string;
  department_code?: string;
}

/**
 * Company Contacts Service - Extends BaseService
 */
export class CompanyContactsService extends BaseService {
  constructor() {
    super('CompanyContactsService');
  }

  /**
   * Lấy danh sách HR contacts
   */
  async getHRContacts(): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(
      async () => {
        // Try to use the view first, fallback to direct query
        try {
          const { data, error } = await supabase
            .from('v_hr_contacts')
            .select('*')
            .order('full_name');

          if (error) throw error;
          return data || [];
        } catch (viewError) {
          console.log('HR contacts view not available, trying direct query...');

          // Fallback: Direct query from company_contacts table
          const { data, error } = await supabase
            .from('company_contacts')
            .select(`
              *,
              departments (
                id,
                code,
                name
              )
            `)
            .eq('can_be_hr_contact', true)
            .eq('is_active', true)
            .order('full_name');

          if (error) throw error;

          // Transform data to include department info
          const transformedData = data?.map(contact => ({
            ...contact,
            department_name: contact.departments?.name,
            department_code: contact.departments?.code
          })) || [];

          return transformedData;
        }
      },
      'getHRContacts'
    );
  }

  /**
   * Lấy danh sách interviewers - kết hợp cả interviewer table và company_contacts table
   */
  async getInterviewers(departmentId?: number): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(
      async () => {
        try {
          // Try to use the v_all_interviewers view which combines both tables
          let query = supabase
            .from('v_all_interviewers')
            .select('*');

          if (departmentId) {
            query = query.eq('department_id', departmentId);
          }

          query = query.order('full_name');

          const { data, error } = await query;

          if (error) throw error;

          // Transform to match ContactWithDepartment interface
          const transformedData = data?.map(interviewer => ({
            id: interviewer.id,
            full_name: interviewer.full_name,
            email: interviewer.email,
            position_title: interviewer.position_title || interviewer.title,
            department_id: interviewer.department_id,
            department_name: interviewer.department_name,
            department_code: interviewer.department_code,
            phone: interviewer.phone,
            is_active: interviewer.is_active,
            can_be_interviewer: true,
            can_be_hr_contact: false,
            can_send_emails: false,
            employee_code: interviewer.interviewer_code || null,
            created_at: interviewer.created_at || new Date().toISOString(),
            updated_at: interviewer.updated_at || new Date().toISOString(),
            sort_order: interviewer.sort_order || 1000
          })) || [];

          return transformedData;
        } catch (viewError) {
          console.log('v_all_interviewers view not available, falling back to company_contacts only...');

          // Fallback: Direct query from company_contacts table only
          let query = supabase
            .from('company_contacts')
            .select(`
              *,
              departments (
                id,
                code,
                name
              )
            `)
            .eq('can_be_interviewer', true)
            .eq('is_active', true);

          if (departmentId) {
            query = query.eq('department_id', departmentId);
          }

          query = query.order('full_name');

          const { data, error } = await query;

          if (error) throw error;

          // Transform data to include department info
          const transformedData = data?.map(contact => ({
            ...contact,
            department_name: contact.departments?.name,
            department_code: contact.departments?.code
          })) || [];

          return transformedData;
        }
      },
      'getInterviewers',
      { departmentId }
    );
  }

  /**
   * Lấy contacts theo department
   */
  async getContactsByDepartment(departmentId: number): Promise<ServiceResult<ContactWithDepartment[]>> {
    this.validateRequired({ departmentId }, ['departmentId']);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `)
          .eq('department_id', departmentId)
          .eq('is_active', true)
          .order('full_name');

        if (error) throw error;

        // Transform data to include department info
        const transformedData = data?.map(contact => ({
          ...contact,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code
        })) || [];

        return transformedData;
      },
      'getContactsByDepartment',
      { departmentId }
    );
  }

  /**
   * Lấy contact theo ID
   */
  async getContactById(contactId: string): Promise<ServiceResult<ContactWithDepartment | null>> {
    this.validateRequired({ contactId }, ['contactId']);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `)
          .eq('id', contactId)
          .maybeSingle();

        if (error) throw error;

        if (!data) return null;

        // Transform data to include department info
        const transformedData: ContactWithDepartment = {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code
        };

        return transformedData;
      },
      'getContactById',
      { contactId }
    );
  }

  /**
   * Lấy contact theo employee code
   */
  async getContactByCode(employeeCode: string): Promise<ServiceResult<ContactWithDepartment | null>> {
    this.validateRequired({ employeeCode }, ['employeeCode']);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `)
          .eq('employee_code', employeeCode)
          .maybeSingle();

        if (error) throw error;

        if (!data) return null;

        // Transform data to include department info
        const transformedData: ContactWithDepartment = {
          ...data,
          department_name: data.departments?.name,
          department_code: data.departments?.code
        };

        return transformedData;
      },
      'getContactByCode',
      { employeeCode }
    );
  }

  /**
   * Lấy những người có thể gửi email
   */
  async getEmailSenders(): Promise<ServiceResult<ContactWithDepartment[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `)
          .eq('can_send_emails', true)
          .eq('is_active', true)
          .order('full_name');

        if (error) throw error;

        // Transform data to include department info
        const transformedData = data?.map(contact => ({
          ...contact,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code
        })) || [];

        return transformedData;
      },
      'getEmailSenders'
    );
  }

  /**
   * Tạo contact mới
   */
  async createContact(contactData: CompanyContactInsert): Promise<ServiceResult<CompanyContact>> {
    this.validateRequired(
      contactData,
      ['full_name', 'email', 'position_title', 'department_id']
    );

    const sanitizedData = this.sanitizeInput(contactData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .insert([sanitizedData])
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'createContact',
      { employee_code: sanitizedData.employee_code }
    );
  }

  /**
   * Cập nhật contact
   */
  async updateContact(
    contactId: string,
    contactData: CompanyContactUpdate
  ): Promise<ServiceResult<CompanyContact>> {
    this.validateRequired({ contactId }, ['contactId']);

    const sanitizedData = this.sanitizeInput(contactData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .update(sanitizedData)
          .eq('id', contactId)
          .select()
          .single();

        if (error) throw error;

        return data;
      },
      'updateContact',
      { contactId }
    );
  }

  /**
   * Xóa contact (soft delete)
   */
  async deleteContact(contactId: string): Promise<ServiceResult<boolean>> {
    this.validateRequired({ contactId }, ['contactId']);

    return this.execute(
      async () => {
        const { error } = await supabase
          .from('company_contacts')
          .update({ is_active: false })
          .eq('id', contactId);

        if (error) throw error;

        return true;
      },
      'deleteContact',
      { contactId }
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
  }): Promise<ServiceResult<{
    data: ContactWithDepartment[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>> {
    const pagination = this.normalizePagination(params);

    return this.execute(
      async () => {
        let query = supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `, { count: 'exact' });

        // Filters
        if (params?.department_id !== undefined) {
          query = query.eq('department_id', params.department_id);
        }
        if (params?.is_active !== undefined) {
          query = query.eq('is_active', params.is_active);
        }

        // Pagination and sorting
        query = query
          .order('sort_order', { ascending: true })
          .order('full_name', { ascending: true })
          .range(pagination.offset, pagination.offset + pagination.limit - 1);

        const { data, error, count } = await query;

        if (error) throw error;

        // Transform data to include department info
        const transformedData = data?.map(contact => ({
          ...contact,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code
        })) || [];

        return {
          data: transformedData,
          pagination: {
            page: pagination.page,
            limit: pagination.limit,
            total: count || 0,
            pages: Math.ceil((count || 0) / pagination.limit)
          }
        };
      },
      'getAllContacts',
      params
    );
  }

  /**
   * Tìm kiếm contacts
   */
  async searchContacts(query: string): Promise<ServiceResult<ContactWithDepartment[]>> {
    this.validateRequired({ query }, ['query']);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('company_contacts')
          .select(`
            *,
            departments (
              id,
              code,
              name
            )
          `)
          .or(`full_name.ilike.%${query}%, employee_code.ilike.%${query}%, position_title.ilike.%${query}%`)
          .eq('is_active', true)
          .order('full_name')
          .limit(20);

        if (error) throw error;

        // Transform data to include department info
        const transformedData = data?.map(contact => ({
          ...contact,
          department_name: contact.departments?.name,
          department_code: contact.departments?.code
        })) || [];

        return transformedData;
      },
      'searchContacts',
      { query }
    );
  }
}

// Export singleton instance following project pattern
export const companyContactsService = new CompanyContactsService();
export default companyContactsService;