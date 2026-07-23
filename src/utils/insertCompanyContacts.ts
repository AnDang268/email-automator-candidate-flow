/**
 * Insert Company Contacts Data
 * Based on SQL provided by user
 */

import { supabase } from "@/integrations/supabase/client";

export async function insertCompanyContactsData() {
  console.log("🔧 Starting company contacts data insertion...");

  try {
    // Data from user's SQL INSERT statement
    const contactsData = [
      {
        id: "47842080-4d78-4a03-8cee-da156e9ec977",
        employee_code: "HR001",
        full_name: "Trần Thúy Ngọc",
        position_title: "Bộ phận Hành chính - Nhân sự",
        email: "nhansu@kienthanhtin.com",
        phone: "0919 534 349",
        extension: null,
        department_id: 2, // HR Department
        can_be_hr_contact: true,
        can_be_interviewer: true,
        can_send_emails: true,
        email_signature_template: null,
        is_active: true,
        sort_order: 1,
        created_at: "2025-09-19T12:21:44.410659+00:00",
        updated_at: "2025-09-19T12:21:44.410659+00:00",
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
      },
      {
        id: "f92781a9-81b8-4162-b479-649eac8a4d12",
        employee_code: "IT001",
        full_name: "Đặng Hoàng Ân",
        position_title: "Phòng IT",
        email: "it@kienthanhtin.com",
        phone: "0376 435 133",
        extension: null,
        department_id: 1, // IT Department
        can_be_hr_contact: false,
        can_be_interviewer: true,
        can_send_emails: true,
        email_signature_template: null,
        is_active: true,
        sort_order: 2,
        created_at: "2025-09-19T12:21:44.410659+00:00",
        updated_at: "2025-09-19T12:21:44.410659+00:00",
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
      },
    ];

    console.log("📝 Inserting company contacts data...");

    // Insert contacts using upsert
    const { data, error } = await supabase
      .from("company_contacts")
      .upsert(contactsData, { onConflict: "id" })
      .select();

    if (error) {
      console.error("❌ Error inserting company contacts:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Company contacts inserted successfully:", data);

    // Verify the inserted data
    const { data: verifyData, error: verifyError } = await supabase
      .from("company_contacts")
      .select(
        "id, full_name, position_title, department_id, can_be_interviewer, is_active",
      )
      .eq("can_be_interviewer", true)
      .eq("is_active", true)
      .order("sort_order");

    if (verifyError) {
      console.error("❌ Error verifying company contacts:", verifyError);
      return { success: false, error: verifyError.message };
    }

    console.log("🔍 Verified interviewers in database:", verifyData);

    return {
      success: true,
      inserted: data?.length || 0,
      contacts: verifyData || [],
    };
  } catch (error) {
    console.error("❌ Error in company contacts insertion:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
