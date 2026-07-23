/**
 * Create Company Info table and migrate interviewers data
 * Based on user-provided data
 */

import { supabase } from "@/integrations/supabase/client";

// User provided interviewer data
const interviewersData = [
  {
    id: 1,
    code: "CEO",
    name: "Ban Giám đốc",
    title: "Giám đốc điều hành",
    department_id: 1,
    email: "it@kienthanhtin.com",
    is_active: true,
    sort_order: 1,
    created_at: "2025-07-23T05:49:08.191664+00:00",
  },
  {
    id: 2,
    code: "IT_MANAGER",
    name: "Trưởng phòng IT",
    title: "Trưởng phòng IT",
    department_id: 1,
    email: "it@kienthanhtin.com",
    is_active: true,
    sort_order: 2,
    created_at: "2025-07-23T05:49:08.191664+00:00",
  },
  {
    id: 3,
    code: "HR_MANAGER",
    name: "Trưởng phòng Nhân sự",
    title: "Trưởng phòng HR",
    department_id: 2,
    email: "it@kienthanhtin.com",
    is_active: true,
    sort_order: 3,
    created_at: "2025-07-23T05:49:08.191664+00:00",
  },
  {
    id: 4,
    code: "TECH_LEAD",
    name: "Tech Lead",
    title: "Trưởng nhóm phát triển",
    department_id: 1,
    email: "it@kienthanhtin.com",
    is_active: true,
    sort_order: 4,
    created_at: "2025-07-23T05:49:08.191664+00:00",
  },
  {
    id: 5,
    code: "PROJECT_MANAGER",
    name: "Project Manager",
    title: "Quản lý dự án",
    department_id: 1,
    email: "it@kienthanhtin.com",
    is_active: true,
    sort_order: 5,
    created_at: "2025-07-23T05:49:08.191664+00:00",
  },
];

export async function createCompanyInfoTable() {
  console.log("🏢 Creating company_info table...");

  try {
    console.log(
      "📝 Attempting to create company_info table via direct insert...",
    );
    console.log("⚠️  Note: If table does not exist, this will fail gracefully");

    // Insert default company info
    const companyInfo = {
      id: "company-default-001",
      company_name: "CÔNG TY TNHH KIÊN THÀNH TÍN",
      company_full_name: "CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN",
      company_address: "30 Đường số 5, Phường Bình Phú, TP.HCM",
      company_branch_address: "66 An Dương Vương, Phường An Lạc, TP.HCM",
      company_tax_code: "0311814107",
      company_phone: "(028) 3751 9135",
      company_email: "nhansu@kienthanhtin.com",
      company_website: "kienthanhtin.com",
      company_logo_url: "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
      hr_manager_name: "Trần Thúy Ngọc",
      hr_manager_title: "Trưởng bộ phận Hành chính - Nhân sự",
      hr_manager_email: "nhansu@kienthanhtin.com",
      hr_manager_phone: "0919 534 349",
      is_active: true,
    };

    const { error: insertError } = await supabase
      .from("company_info")
      .upsert(companyInfo, { onConflict: "id" });

    if (insertError) {
      console.error("❌ Error inserting company info:", insertError);
      return { success: false, error: insertError.message };
    }

    console.log("✅ Company info inserted/updated");

    return {
      success: true,
      message: "Company info table created and populated",
    };
  } catch (error) {
    console.error("❌ Error in createCompanyInfoTable:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function migrateInterviewersToCompanyContacts() {
  console.log("👥 Migrating interviewers to company_contacts...");

  try {
    // Convert interviewer data to company_contacts format
    const companyContactsData = interviewersData.map((interviewer) => ({
      id: `interviewer-${interviewer.code.toLowerCase()}`,
      employee_code: interviewer.code,
      full_name: interviewer.name,
      position_title: interviewer.title,
      email: interviewer.email,
      phone: null,
      extension: null,
      department_id: interviewer.department_id,
      can_be_hr_contact: interviewer.code === "HR_MANAGER",
      can_be_interviewer: true,
      can_send_emails: true,
      email_signature_template: null,
      is_active: interviewer.is_active,
      sort_order: interviewer.sort_order,
      created_at: interviewer.created_at,
      updated_at: new Date().toISOString(),
      // Company info (will be moved to company_info table)
      company_name: "CÔNG TY TNHH KIÊN THÀNH TÍN",
      company_full_name: "CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN",
      company_address: "30 Đường số 5, Phường Bình Phú, TP.HCM",
      company_branch_address: "66 An Dương Vương, Phường An Lạc, TP.HCM",
      company_tax_code: "0311814107",
      company_phone: "(028) 3751 9135",
      company_email: "nhansu@kienthanhtin.com",
      company_website: "kienthanhtin.com",
      company_logo_url: "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
      signature_html_template: null,
      signature_text_template: null,
    }));

    console.log("📝 Inserting company contacts...");

    const { data, error } = await supabase
      .from("company_contacts")
      .upsert(companyContactsData, { onConflict: "id" })
      .select();

    if (error) {
      console.error("❌ Error inserting company contacts:", error);
      return { success: false, error: error.message };
    }

    console.log(`✅ Inserted ${data?.length || 0} company contacts`);

    // Verify the data
    const { data: verifyData, error: verifyError } = await supabase
      .from("company_contacts")
      .select(
        "id, full_name, position_title, department_id, can_be_interviewer, is_active",
      )
      .eq("can_be_interviewer", true)
      .eq("is_active", true)
      .order("sort_order");

    if (verifyError) {
      console.error("❌ Error verifying data:", verifyError);
      return { success: false, error: verifyError.message };
    }

    console.log("🔍 Verified interviewers:", verifyData);

    return {
      success: true,
      inserted: data?.length || 0,
      interviewers: verifyData || [],
    };
  } catch (error) {
    console.error("❌ Error in migrateInterviewersToCompanyContacts:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function fullMigration() {
  console.log("🚀 Starting full migration...");

  try {
    // Step 1: Create company_info table
    const companyResult = await createCompanyInfoTable();
    if (!companyResult.success) {
      console.error("❌ Company info creation failed:", companyResult.error);
      return companyResult;
    }

    // Step 2: Migrate interviewers
    const interviewersResult = await migrateInterviewersToCompanyContacts();
    if (!interviewersResult.success) {
      console.error(
        "❌ Interviewers migration failed:",
        interviewersResult.error,
      );
      return interviewersResult;
    }

    console.log("✅ Full migration completed successfully!");

    return {
      success: true,
      company: companyResult,
      interviewers: interviewersResult,
    };
  } catch (error) {
    console.error("❌ Error in fullMigration:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
