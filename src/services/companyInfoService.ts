/**
 * 🏢 Company Info Service - Dynamic company information
 *
 * Lấy thông tin công ty và HR contact từ database thay vì hardcode
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/interfaces';

export interface CompanyInfo {
  name: string;
  fullName: string;
  address: string;
  branchAddress: string;
  taxCode: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
}

export interface HRContact {
  full_name: string;
  position_title: string;
  email: string;
  phone?: string;
  extension?: string;
  can_send_emails: boolean;
}

export class CompanyInfoService extends BaseService {
  constructor() {
    super('CompanyInfoService');
  }

  /**
   * Lấy thông tin công ty từ company_info table (DEDICATED TABLE)
   */
  async getCompanyInfo(): Promise<ServiceResult<CompanyInfo>> {
    return this.execute(
      async () => {
        try {
          // 🎯 TRY: Lấy company info từ company_info table (dedicated table)
          const { data: companyData, error: companyError } = await supabase
            .from('company_info')
            .select('company_name, company_full_name, company_address, company_branch_address, company_tax_code, company_phone, company_email, company_website, company_logo_url')
            .eq('is_active', true)
            .limit(1);

          if (!companyError && companyData && companyData.length > 0) {
            const company = companyData[0];
            console.log('📍 Loading company info from dedicated company_info table');

            return {
              name: company.company_name,
              fullName: company.company_full_name,
              address: company.company_address,
              branchAddress: company.company_branch_address,
              taxCode: company.company_tax_code,
              phone: company.company_phone,
              email: company.company_email,
              website: company.company_website,
              logoUrl: company.company_logo_url
            };
          }

          console.log('⚠️ No data in company_info table, falling back to company_contacts...');

          // 🔄 FALLBACK: Lấy company info từ company_contacts table (old method)
          const { data: contacts, error } = await supabase
            .from('company_contacts')
            .select('company_name, company_full_name, company_address, company_branch_address, company_tax_code, company_phone, company_email, company_website, company_logo_url')
            .eq('is_active', true)
            .limit(1);

          if (!error && contacts && contacts.length > 0) {
            const company = contacts[0];
            console.log('📍 Loading company info from company_contacts table');

            // ✅ PURE DATABASE DATA - No defaults
            return {
              name: company.company_name,
              fullName: company.company_full_name,
              address: company.company_address,
              branchAddress: company.company_branch_address,
              taxCode: company.company_tax_code,
              phone: company.company_phone,
              email: company.company_email,
              website: company.company_website,
              logoUrl: company.company_logo_url
            };
          }
        } catch (dbError) {
          console.error('❌ Failed to load company info from database:', dbError);
          throw new Error('Company information not available in database');
        }

        // ❌ KHÔNG CÓ DATA TRONG DATABASE
        throw new Error('No company information found in company_contacts table');
      },
      'getCompanyInfo'
    );
  }

  /**
   * Lấy HR contact từ company_contacts table (dynamic)
   */
  async getHRContact(): Promise<ServiceResult<HRContact>> {
    return this.execute(
      async () => {
        // Try to get HR contact from database first
        const { data: hrContacts, error } = await supabase
          .from('company_contacts')
          .select('*')
          .eq('can_be_hr_contact', true)
          .eq('is_active', true)
          .order('sort_order')
          .limit(1);

        if (!error && hrContacts && hrContacts.length > 0) {
          const contact = hrContacts[0];
          return {
            full_name: contact.full_name,
            position_title: contact.position_title,
            email: contact.email,
            phone: contact.phone,
            extension: contact.extension,
            can_send_emails: contact.can_send_emails
          };
        }

        // ❌ KHÔNG CÓ HR CONTACT TRONG DATABASE
        throw new Error('No HR contact found in company_contacts table');
      },
      'getHRContact'
    );
  }

  /**
   * Lấy email variables cho template (kết hợp company + HR info)
   */
  async getEmailVariables(): Promise<ServiceResult<Record<string, string>>> {
    return this.execute(
      async () => {
        const [companyResult, hrResult] = await Promise.all([
          this.getCompanyInfo(),
          this.getHRContact()
        ]);

        if (!companyResult.success || !hrResult.success) {
          throw new Error('Failed to load company or HR information');
        }

        const company = companyResult.data!;
        const hr = hrResult.data!;

        // 🎯 Return EXACT variables theo template requirements từ database
        return {
          // Core template variables (required by all templates)
          companyName: company.name,
          companyEmail: company.email,
          companyPhone: company.phone,
          companyWebsite: company.website,

          // HR Manager info (for signature)
          hrManagerName: hr.full_name,
          hrManagerTitle: hr.position_title,

          // Contact person (for interview/job offer templates)
          contactPerson: hr.full_name,
          contactPhone: hr.phone,

          // Location variables (for templates)
          interviewLocation: company.branchAddress,
          workLocation: company.address,

          // Time variables (would need to be set by calling code)
          // interviewTime: '', // Set by component
          // startTime: '',    // Set by component
          // startDate: '',    // Set by component
          // interviewDate: '', // Set by component

          // Salary variable
          // salaryOffer: '',  // Set by component from application data

          // Signature from company_contacts (nếu có)
          emailSignature: hr.email_signature_template || '',
          signatureHtml: hr.signature_html_template || '',
          signatureText: hr.signature_text_template || '',

          // Backwards compatibility
          companyFullName: company.fullName,
          companyAddress: company.address,
          companyBranchAddress: company.branchAddress,
          companyTaxCode: company.taxCode,
          companyLogoUrl: company.logoUrl
        };
      },
      'getEmailVariables'
    );
  }
}

// Export singleton instance
export const companyInfoService = new CompanyInfoService();
export default companyInfoService;