/**
 * 🏢 COMPANY INFO MIGRATION UTILITY
 * Tạo table company_info riêng và migrate data từ company_contacts
 */

import { supabase } from "@/integrations/supabase/client";

export async function migrateCompanyInfo() {
  console.log("🔧 Starting company info migration...");

  try {
    // 1. Lấy company data từ company_contacts (first active record)
    const { data: companyData, error: fetchError } = await supabase
      .from("company_contacts")
      .select(
        "company_name, company_full_name, company_address, company_branch_address, company_tax_code, company_phone, company_email, company_website, company_logo_url",
      )
      .eq("is_active", true)
      .limit(1);

    if (fetchError || !companyData || companyData.length === 0) {
      throw new Error("Không tìm thấy company data trong company_contacts");
    }

    const company = companyData[0];
    console.log("📊 Found company data:", company);

    // 2. Tạo record trong company_info table
    const companyInfoData = {
      company_name: company.company_name,
      company_full_name: company.company_full_name,
      address: company.company_address,
      branch_address: company.company_branch_address,
      tax_code: company.company_tax_code,
      phone: company.company_phone,
      email: company.company_email,
      website: company.company_website,
      logo_url: company.company_logo_url,
      is_active: true,
    };

    const { error: insertError } = await supabase
      .from("company_info")
      .upsert(companyInfoData, { onConflict: "company_name" });

    if (insertError) {
      console.warn(
        "⚠️ Insert warning (table might not exist yet):",
        insertError.message,
      );

      // Fallback: Try to create via direct SQL if possible
      console.log(
        "💾 Company info data ready for manual creation:",
        companyInfoData,
      );

      return {
        success: false,
        needsTableCreation: true,
        data: companyInfoData,
        error: "company_info table chưa tồn tại. Cần tạo table trước.",
      };
    }

    console.log("✅ Company info migrated successfully");

    // 3. Verify migration
    const { data: verifyData, error: verifyError } = await supabase
      .from("company_info")
      .select("*")
      .eq("is_active", true);

    if (verifyError) {
      throw new Error(`Verification failed: ${verifyError.message}`);
    }

    return {
      success: true,
      migrated: true,
      companyInfo: verifyData?.[0] || null,
      message: "Company info migration completed successfully",
    };
  } catch (error) {
    console.error("❌ Error in company info migration:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function verifyCompanyInfoSeparation() {
  console.log("🔍 Verifying company info separation...");

  try {
    // Check if company_info table exists and has data
    const { data: companyInfo, error: companyError } = await supabase
      .from("company_info")
      .select("*")
      .eq("is_active", true)
      .limit(1);

    // Check company_contacts for employee data only
    const { data: employees, error: employeeError } = await supabase
      .from("company_contacts")
      .select(
        "full_name, position_title, email, phone, can_be_hr_contact, can_be_interviewer",
      )
      .eq("is_active", true);

    const result = {
      companyInfoExists: !companyError && companyInfo && companyInfo.length > 0,
      employeesCount: employees?.length || 0,
      companyData: companyInfo?.[0] || null,
      employees: employees || [],
      errors: {
        companyError: companyError?.message,
        employeeError: employeeError?.message,
      },
    };

    console.log("📊 Verification result:", result);

    return {
      success: true,
      ...result,
    };
  } catch (error) {
    console.error("❌ Error verifying separation:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
