/**
 * Intelligent Update Service
 * Handles smart updates for applications - only updates when necessary
 * and manages email queue properly
 */

import { supabase } from "@/integrations/supabase/client";
import { ApplicationFormData } from "@/types/database";
import { UserPermissions } from "@/hooks/usePermissions";
import { companyInfoService } from "./companyInfoService";
import { RealEmailService } from "./realEmailService";
// import { UnifiedEmailService } from "./unifiedEmailService"; // Unused import

export interface UpdateResult {
  success: boolean;
  message: string;
  data?: unknown;
  emailQueued?: boolean;
  changes?: string[];
}

export interface ApplicationExisting {
  id: string;
  candidate_id: string;
  status: string;
  position: string;
  department?: string;
  salary_offer?: number;
  start_date?: string;
  interview_date?: string;
  interview_location?: string;
  interviewer?: string;
  interview_type?: string;
  decision_reason?: string;
  notes?: string;
  priority?: string;
  hr_handler?: string;
  created_at: string;
  updated_at: string;
}

export class IntelligentUpdateService {
  /**
   * Get dynamic company variables for email templates
   */
  private static async getCompanyVariables(): Promise<Record<string, string>> {
    const companyResult = await companyInfoService.getEmailVariables();

    if (companyResult.success && companyResult.data) {
      return companyResult.data;
    }

    // Fallback values if service fails (matches HR rules)
    return {
      companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
      contactPerson: "Trần Thúy Ngọc",
      contactPhone: "0919 534 349",
      companyEmail: "nhansu@kienthanhtin.com",
      companyWebsite: "www.kienthanhtin.com",
      interviewLocation: "66 An Dương Vương, P. An Lạc, TP. HCM",
      workLocation: "Văn phòng Kiên Thành Tín, 66 An Dương Vương, P. An Lạc, TP. HCM"
    };
  }
  /**
   * Send email with custom template selection
   */
  static async sendEmailWithTemplate(
    candidateId: string,
    templateCode: string,
    applicationData?: ApplicationFormData
  ): Promise<UpdateResult> {
    try {
      // Get candidate info for email
      const { data: candidateData, error: candidateError } = await supabase
        .from("candidates")
        .select("full_name, email")
        .eq("id", candidateId)
        .single();

      if (candidateError || !candidateData) {
        return {
          success: false,
          message: "Không tìm thấy thông tin ứng viên"
        };
      }

      const { data: templateData, error: templateError } = await supabase
        .from("email_templates")
        .select("*")
        .eq("template_code", templateCode)
        .eq("is_active", true)
        .single();

      if (templateError || !templateData) {
        return {
          success: false,
          message: `Không tìm thấy template ${templateCode}`
        };
      }

      // Get candidate gender for proper title
      const { data: candidateDetails, error: detailsError } = await supabase
        .from("candidates")
        .select("full_name, email, gender")
        .eq("id", candidateId)
        .single();

      const candidateGender = candidateDetails?.gender;
      let candidateTitle = "Anh/Chị";

      if (candidateGender) {
        if (candidateGender.toLowerCase() === 'nam' || candidateGender.toLowerCase() === 'male') {
          candidateTitle = "Anh";
        } else if (candidateGender.toLowerCase() === 'nữ' || candidateGender.toLowerCase() === 'nu' || candidateGender.toLowerCase() === 'female') {
          candidateTitle = "Chị";
        }
      }

      // Get dynamic company variables from database
      const companyVars = await this.getCompanyVariables();

      // Prepare template variables
      const variables: Record<string, string> = {
        candidateName: candidateData.full_name,
        candidateTitle: candidateTitle,
        position: applicationData?.position || "Ứng viên",
        // Use dynamic company info from companyInfoService
        ...companyVars,
        interviewDate: applicationData?.interview_date ?
          new Date(applicationData.interview_date).toLocaleDateString('vi-VN') :
          new Date().toLocaleDateString('vi-VN'),
        interviewTime: "14:00",
        interviewLocation: applicationData?.interview_location || companyVars.interviewLocation,
        interviewer: applicationData?.interviewer || "Bộ phận Nhân sự"
      };

      // Replace variables in template
      let subject = templateData.subject_template || `Email ${templateCode}`;
      let emailContent = templateData.body_template || "Nội dung email";

      Object.entries(variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        // Escape special regex characters in placeholder
        const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        subject = subject.replace(new RegExp(escapedPlaceholder, 'g'), value);
        emailContent = emailContent.replace(new RegExp(escapedPlaceholder, 'g'), value);
      });

      // Send email using RealEmailService
      const emailResult = await RealEmailService.sendCandidateNotificationEmail(
        candidateData.email,
        candidateData.full_name,
        subject,
        emailContent,
        templateCode
      );

      // Log the email attempt
      await supabase.from('email_logs').insert({
        recipient_email: candidateData.email,
        subject: subject,
        email_body: emailContent,
        status: emailResult.success ? 'SENT_REAL' : 'FAILED',
        sent_at: new Date().toISOString(),
        template_used: templateCode,
        template_variables_complete: true,
        error_message: emailResult.success ? null : emailResult.message
      });

      return {
        success: emailResult.success,
        message: emailResult.success
          ? `Email đã được gửi tới ${candidateData.email}`
          : `Email gửi thất bại: ${emailResult.message}`
      };

    } catch (error) {
      console.error("Error sending email with template:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "Lỗi không xác định"
      };
    }
  }

  /**
   * Get all available email templates
   */
  static async getAllEmailTemplates() {
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select("template_code, name, subject_template, body_template, category")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error("Error fetching templates:", error);
      return { success: false, data: [], error: error instanceof Error ? error.message : "Unknown error" };
    }
  }

  /**
   * Send email manually for status update
   */
  static async sendStatusEmail(
    candidateId: string,
    status: string,
    applicationData: ApplicationFormData
  ): Promise<UpdateResult> {
    try {
      // Get candidate info for email
      const { data: candidateData, error: candidateError } = await supabase
        .from("candidates")
        .select("full_name, email")
        .eq("id", candidateId)
        .single();

      if (candidateError || !candidateData) {
        return {
          success: false,
          message: "Không tìm thấy thông tin ứng viên"
        };
      }

      // Get email template based on status
      const statusTemplateMap: Record<string, string> = {
        'INTERVIEW': 'TEMPLATE_INTERVIEW_INVITATION',
        'ACCEPT': 'TEMPLATE_JOB_OFFER',
        'REJECT': 'TEMPLATE_POLITE_REJECTION'
      };

      const templateCode = statusTemplateMap[status];
      if (!templateCode) {
        return {
          success: false,
          message: `Không có template email cho trạng thái ${status}`
        };
      }

      const { data: templateData, error: templateError } = await supabase
        .from("email_templates")
        .select("*")
        .eq("template_code", templateCode)
        .eq("is_active", true)
        .single();

      if (templateError || !templateData) {
        return {
          success: false,
          message: `Không tìm thấy template ${templateCode}`
        };
      }

      // Get candidate gender for proper title
      const { data: candidateDetails, error: detailsError } = await supabase
        .from("candidates")
        .select("full_name, email, gender")
        .eq("id", candidateId)
        .single();

      const candidateGender = candidateDetails?.gender;
      let candidateTitle = "Anh/Chị";

      if (candidateGender) {
        if (candidateGender.toLowerCase() === 'nam' || candidateGender.toLowerCase() === 'male') {
          candidateTitle = "Anh";
        } else if (candidateGender.toLowerCase() === 'nữ' || candidateGender.toLowerCase() === 'nu' || candidateGender.toLowerCase() === 'female') {
          candidateTitle = "Chị";
        }
      }

      // Get dynamic company variables from database
      const companyVars = await this.getCompanyVariables();

      // Prepare template variables
      const variables: Record<string, string> = {
        candidateName: candidateData.full_name,
        candidateTitle: candidateTitle,
        position: applicationData.position || "N/A",
        // Use dynamic company info from companyInfoService
        ...companyVars,
        interviewDate: applicationData.interview_date ?
          new Date(applicationData.interview_date).toLocaleDateString('vi-VN') :
          new Date().toLocaleDateString('vi-VN'),
        interviewTime: "14:00",
        interviewLocation: applicationData.interview_location || companyVars.interviewLocation,
        interviewer: applicationData.interviewer || "Bộ phận Nhân sự"
      };

      // Replace variables in template
      let subject = templateData.subject_template || `Email ${status}`;
      let emailContent = templateData.body_template || "Nội dung email";

      Object.entries(variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        // Escape special regex characters in placeholder
        const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        subject = subject.replace(new RegExp(escapedPlaceholder, 'g'), value);
        emailContent = emailContent.replace(new RegExp(escapedPlaceholder, 'g'), value);
      });

      // Send email using RealEmailService
      const emailResult = await RealEmailService.sendCandidateNotificationEmail(
        candidateData.email,
        candidateData.full_name,
        subject,
        emailContent,
        templateCode
      );

      // Log the email attempt
      await supabase.from('email_logs').insert({
        recipient_email: candidateData.email,
        subject: subject,
        email_body: emailContent,
        status: emailResult.success ? 'SENT_REAL' : 'FAILED',
        sent_at: new Date().toISOString(),
        template_used: templateCode,
        template_variables_complete: true,
        error_message: emailResult.success ? null : emailResult.message
      });

      return {
        success: emailResult.success,
        message: emailResult.success
          ? `Email ${status} đã được gửi tới ${candidateData.email}`
          : `Email gửi thất bại: ${emailResult.message}`
      };

    } catch (error) {
      console.error("Error sending status email:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "Lỗi không xác định"
      };
    }
  }
  /**
   * Check if application exists and get current data
   */
  static async getExistingApplication(
    candidateId: string,
  ): Promise<ApplicationExisting | null> {
    try {
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .eq("candidate_id", candidateId)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows found
        console.error("Error fetching existing application:", error);
        throw error;
      }

      return data || null;
    } catch (error) {
      console.error("Error in getExistingApplication:", error);
      return null;
    }
  }

  /**
   * Compare current data with new data to detect actual changes
   */
  static detectChanges(
    existing: ApplicationExisting,
    newData: ApplicationFormData,
  ): string[] {
    const changes: string[] = [];

    // Status change (most important)
    if (existing.status !== newData.status) {
      changes.push(`status: ${existing.status} → ${newData.status}`);
    }

    // Position change
    if (existing.position !== newData.position) {
      changes.push(`position: ${existing.position} → ${newData.position}`);
    }

    // Department change
    if (existing.department !== newData.department) {
      changes.push(
        `department: ${existing.department || "null"} → ${newData.department || "null"}`,
      );
    }

    // Interview fields (only relevant for INTERVIEW status)
    if (newData.status === "INTERVIEW") {
      const existingDate = existing.interview_date
        ? new Date(existing.interview_date).toISOString()
        : null;
      const newDate = newData.interview_date;

      if (existingDate !== newDate) {
        changes.push(
          `interview_date: ${existingDate || "null"} → ${newDate || "null"}`,
        );
      }

      if (existing.interview_location !== newData.interview_location) {
        changes.push(
          `interview_location: ${existing.interview_location || "null"} → ${newData.interview_location || "null"}`,
        );
      }

      if (existing.interviewer !== newData.interviewer) {
        changes.push(
          `interviewer: ${existing.interviewer || "null"} → ${newData.interviewer || "null"}`,
        );
      }

      if (existing.interview_type !== newData.interview_type) {
        changes.push(
          `interview_type: ${existing.interview_type || "null"} → ${newData.interview_type || "null"}`,
        );
      }
    }

    // Accept fields (only relevant for ACCEPT status)
    if (newData.status === "ACCEPT") {
      if (existing.salary_offer !== newData.salary_offer) {
        changes.push(
          `salary_offer: ${existing.salary_offer || "null"} → ${newData.salary_offer || "null"}`,
        );
      }

      const existingStartDate = existing.start_date
        ? new Date(existing.start_date).toISOString()
        : null;
      const newStartDate = newData.start_date;

      if (existingStartDate !== newStartDate) {
        changes.push(
          `start_date: ${existingStartDate || "null"} → ${newStartDate || "null"}`,
        );
      }
    }

    // Reject fields (only relevant for REJECT status)
    if (newData.status === "REJECT") {
      if (existing.decision_reason !== newData.decision_reason) {
        changes.push(
          `decision_reason: ${existing.decision_reason || "null"} → ${newData.decision_reason || "null"}`,
        );
      }
    }

    // General fields
    if (existing.notes !== newData.notes) {
      changes.push(`notes: changed`);
    }

    if (existing.priority !== newData.priority) {
      changes.push(
        `priority: ${existing.priority || "null"} → ${newData.priority || "null"}`,
      );
    }

    if (existing.hr_handler !== newData.hr_handler) {
      changes.push(
        `hr_handler: ${existing.hr_handler || "null"} → ${newData.hr_handler || "null"}`,
      );
    }

    return changes;
  }

  /**
   * Smart update: only update if there are actual changes
   * and handle email queue intelligently
   */
  static async intelligentUpdate(
    candidateId: string,
    applicationData: ApplicationFormData,
    userPermissions?: UserPermissions,
  ): Promise<UpdateResult> {
    try {
      console.log("🔍 intelligentUpdate called with:", {
        candidateId,
        applicationData,
      });

      // Step 0: Permission checks
      if (userPermissions) {
        // Check general permission to change status
        if (!userPermissions.applications.edit) {
          return {
            success: false,
            message: "Bạn không có quyền thay đổi trạng thái ứng viên",
            changes: [],
          };
        }

        // Special check for ACCEPT status editing
        if (
          applicationData.status === "ACCEPT" &&
          !userPermissions.applications.edit
        ) {
          return {
            success: false,
            message: "Bạn không có quyền thay đổi trạng thái CHẤP NHẬN",
            changes: [],
          };
        }
      }

      // Step 1: Get existing application
      const existing = await this.getExistingApplication(candidateId);

      if (!existing) {
        // No existing application - create new one
        // Only send fields that exist in the database table and are not empty
        const insertData: Record<string, unknown> = {
          candidate_id: candidateId,
          status: applicationData.status,
          position: applicationData.position,
        };

        // Only add non-empty fields
        if (applicationData.department?.trim()) {
          insertData.department = applicationData.department;
        }
        if (applicationData.priority) {
          insertData.priority = applicationData.priority;
        }
        if (applicationData.hr_handler?.trim()) {
          insertData.hr_handler = applicationData.hr_handler;
        }
        if (applicationData.notes?.trim()) {
          insertData.notes = applicationData.notes;
        }
        if (applicationData.interview_date) {
          insertData.interview_date = applicationData.interview_date;
        }
        if (applicationData.interview_location?.trim()) {
          insertData.interview_location = applicationData.interview_location;
        }
        if (applicationData.interviewer?.trim()) {
          insertData.interviewer = applicationData.interviewer;
        }
        if (applicationData.interview_type?.trim()) {
          insertData.interview_type = applicationData.interview_type;
        }
        if (
          applicationData.salary_offer !== undefined &&
          applicationData.salary_offer !== null
        ) {
          insertData.salary_offer = applicationData.salary_offer;
        }
        if (applicationData.start_date) {
          insertData.start_date = applicationData.start_date;
        }
        if (applicationData.decision_reason?.trim()) {
          insertData.decision_reason = applicationData.decision_reason;
        }

        const { data, error } = await supabase
          .from("applications")
          .insert(insertData)
          .select()
          .single();

        if (error) throw error;

        // Email sending is now manual - disabled auto email
        let emailMessage = " - Email sẽ được gửi thủ công";
        if (false && applicationData.status !== "PENDING") { // Disabled auto email
          try {
            // Get candidate info for email
            const { data: candidateData, error: candidateError } = await supabase
              .from("candidates")
              .select("full_name, email")
              .eq("id", candidateId)
              .single();

            if (!candidateError && candidateData) {
              // Get email template based on status
              const statusTemplateMap: Record<string, string> = {
                'PENDING': 'TEMPLATE_APPLICATION_RECEIVED',
                'INTERVIEW': 'TEMPLATE_INTERVIEW_INVITATION',
                'ACCEPT': 'TEMPLATE_JOB_OFFER',
                'REJECT': 'TEMPLATE_POLITE_REJECTION'
              };

              const templateCode = statusTemplateMap[applicationData.status];
              if (templateCode) {
                const { data: templateData, error: templateError } = await supabase
                  .from("email_templates")
                  .select("*")
                  .eq("template_code", templateCode)
                  .eq("is_active", true)
                  .single();

                if (!templateError && templateData) {
                  // Get dynamic company variables from database
                  const companyVars = await this.getCompanyVariables();

                  // Prepare template variables
                  const variables: Record<string, string> = {
                    candidateName: candidateData.full_name,
                    candidateTitle: "Anh/Chị",
                    position: applicationData.position || "N/A",
                    // Use dynamic company info from companyInfoService
                    ...companyVars,
                    interviewDate: applicationData.interview_date ?
                      new Date(applicationData.interview_date).toLocaleDateString('vi-VN') :
                      new Date().toLocaleDateString('vi-VN'),
                    interviewTime: "14:00",
                    interviewLocation: applicationData.interview_location || companyVars.interviewLocation,
                    interviewer: applicationData.interviewer || "Bộ phận Nhân sự"
                  };

                  // Replace variables in subject and textContent
                  let subject = templateData.subject;
                  let emailContent = templateData.textContent;

                  Object.entries(variables).forEach(([key, value]) => {
                    const placeholder = `{{${key}}}`;
                    subject = subject.replace(new RegExp(placeholder, 'g'), value);
                    emailContent = emailContent.replace(new RegExp(placeholder, 'g'), value);
                  });

                  // Send real email using RealEmailService
                  console.log("📧 Sending real email:", {
                    to: candidateData.email,
                    subject,
                    content: emailContent,
                    template: templateCode
                  });

                  const emailResult = await RealEmailService.sendCandidateNotificationEmail(
                    candidateData.email,
                    candidateData.full_name,
                    subject,
                    emailContent,
                    templateCode
                  );

                  if (emailResult.success) {
                    emailMessage = ` - Email ${applicationData.status} đã được gửi tới ${candidateData.email}`;
                  } else {
                    emailMessage = `Email gửi thất bại: ${emailResult.message}`;
                  }

                  // Log the email attempt
                  await supabase.from('email_logs').insert({
                    recipient_email: candidateData.email,
                    subject: subject,
                    email_body: emailContent,
                    status: emailResult.success ? 'SENT_REAL' : 'FAILED',
                    sent_at: new Date().toISOString(),
                    template_used: templateCode,
                    template_variables_complete: true,
                    error_message: emailResult.success ? null : emailResult.message
                  });
                } else {
                  emailMessage = ` - Không tìm thấy template email cho ${applicationData.status}`;
                }
              }
            }
          } catch (emailError) {
            console.error("Error sending status email:", emailError);
            emailMessage = ` - Email gửi thất bại do lỗi hệ thống`;
          }
        }

        return {
          success: true,
          message: `Tạo mới application thành công. ${emailMessage}`,
          data,
          emailQueued: true,
          changes: ["created_new_application"],
        };
      }

      // Step 2: Detect actual changes
      const changes = this.detectChanges(existing, applicationData);

      if (changes.length === 0) {
        // ALLOW updating info fields even if status unchanged
        const departmentChanged = existing.department !== applicationData.department;
        const positionChanged = existing.position !== applicationData.position;
        const notesChanged = existing.notes !== applicationData.notes;
        const hrHandlerChanged = existing.hr_handler !== applicationData.hr_handler;

        if (departmentChanged || positionChanged || notesChanged || hrHandlerChanged) {
          console.log('🔄 Allowing info update without status change');
          // Force update for info changes by adding to changes array
          if (departmentChanged) changes.push(`department: ${existing.department || 'null'} → ${applicationData.department || 'null'}`);
          if (positionChanged) changes.push(`position: ${existing.position || 'null'} → ${applicationData.position || 'null'}`);
          if (notesChanged) changes.push('notes: updated');
          if (hrHandlerChanged) changes.push(`hr_handler: ${existing.hr_handler || 'null'} → ${applicationData.hr_handler || 'null'}`);
        } else {
          return {
            success: true,
            message: "Không có thay đổi nào cần cập nhật.",
            data: existing,
            emailQueued: false,
            changes: [],
          };
        }
      }

      // Step 3: Update only if there are changes
      console.log(
        "🔄 Attempting to update application with data:",
        applicationData,
      );

      // Only send fields that exist in the database table and are not empty
      const updateData: Record<string, unknown> = {
        status: applicationData.status,
        position: applicationData.position,
        updated_at: new Date().toISOString(),
      };

      // Only add non-empty fields
      if (applicationData.department?.trim()) {
        updateData.department = applicationData.department;
      } else if (applicationData.department === "") {
        updateData.department = null; // Explicitly set to null for empty string
      }

      if (applicationData.priority) {
        updateData.priority = applicationData.priority;
      }

      if (applicationData.hr_handler?.trim()) {
        updateData.hr_handler = applicationData.hr_handler;
      } else if (applicationData.hr_handler === "") {
        updateData.hr_handler = null;
      }

      if (applicationData.notes?.trim()) {
        updateData.notes = applicationData.notes;
      } else if (applicationData.notes === "") {
        updateData.notes = null;
      }

      // Handle interview fields based on status
      if (applicationData.status === "INTERVIEW") {
        // Only set interview fields for INTERVIEW status
        if (applicationData.interview_date) {
          updateData.interview_date = applicationData.interview_date;
        }

        if (applicationData.interview_location?.trim()) {
          updateData.interview_location = applicationData.interview_location;
        } else if (applicationData.interview_location === "") {
          updateData.interview_location = null;
        }

        if (applicationData.interviewer?.trim()) {
          updateData.interviewer = applicationData.interviewer;
        } else if (applicationData.interviewer === "") {
          updateData.interviewer = null;
        }

        if (applicationData.interview_type?.trim()) {
          updateData.interview_type = applicationData.interview_type;
        } else if (applicationData.interview_type === "") {
          updateData.interview_type = null;
        }
      } else {
        // Clear interview fields for non-INTERVIEW status
        updateData.interview_date = null;
        updateData.interview_location = null;
        updateData.interviewer = null;
        updateData.interview_type = null;
      }

      // Handle ACCEPT fields
      if (applicationData.status === "ACCEPT") {
        if (
          applicationData.salary_offer !== undefined &&
          applicationData.salary_offer !== null
        ) {
          updateData.salary_offer = applicationData.salary_offer;
        }

        if (applicationData.start_date) {
          updateData.start_date = applicationData.start_date;
        }
      } else {
        // Clear ACCEPT fields for non-ACCEPT status
        updateData.salary_offer = null;
        updateData.start_date = null;
      }

      // Handle REJECT fields
      if (applicationData.status === "REJECT") {
        if (applicationData.decision_reason?.trim()) {
          updateData.decision_reason = applicationData.decision_reason;
        } else if (applicationData.decision_reason === "") {
          updateData.decision_reason = null;
        }
      } else {
        // Clear decision reason for non-REJECT status
        updateData.decision_reason = null;
      }

      console.log("🔄 Final updateData:", updateData);

      const { data, error } = await supabase
        .from("applications")
        .update(updateData)
        .eq("candidate_id", candidateId)
        .select()
        .single();

      if (error) {
        console.error("❌ Supabase update error:", error);
        throw error;
      }

      console.log("✅ Update successful:", data);

      // Step 4: Check if status changed (triggers email)
      const statusChanged = changes.some((change) =>
        change.startsWith("status:"),
      );

      // Step 5: Actually send email if status changed
      let emailResult = null;
      let emailMessage = "Không gửi email do status không đổi.";

      if (statusChanged) {
        try {
          // Get candidate info for email
          const { data: candidateData, error: candidateError } = await supabase
            .from("candidates")
            .select("full_name, email")
            .eq("id", candidateId)
            .single();

          if (candidateError) {
            console.error("Error fetching candidate for email:", candidateError);
            emailMessage = "Email không gửi được - lỗi lấy thông tin ứng viên.";
          } else if (candidateData) {
            // Use template-based approach like new applications
            const statusTemplateMap: Record<string, string> = {
              'PENDING': 'TEMPLATE_APPLICATION_RECEIVED',
              'INTERVIEW': 'TEMPLATE_INTERVIEW_INVITATION',
              'ACCEPT': 'TEMPLATE_JOB_OFFER',
              'REJECT': 'TEMPLATE_POLITE_REJECTION'
            };

            const templateCode = statusTemplateMap[applicationData.status];
            if (templateCode) {
              // Get email template from database
              const { data: templateData, error: templateError } = await supabase
                .from("email_templates")
                .select("*")
                .eq("template_code", templateCode)
                .eq("is_active", true)
                .single();

              if (!templateError && templateData) {
                // Get dynamic company variables from database
                const companyVars = await this.getCompanyVariables();

                // Prepare template variables
                const variables: Record<string, string> = {
                  candidateName: candidateData.full_name,
                  candidateTitle: "Anh/Chị",
                  position: applicationData.position || "N/A",
                  // Use dynamic company info from companyInfoService
                  ...companyVars,
                  interviewDate: applicationData.interview_date ?
                    new Date(applicationData.interview_date).toLocaleDateString('vi-VN') :
                    new Date().toLocaleDateString('vi-VN'),
                  interviewTime: "14:00",
                  interviewLocation: applicationData.interview_location || companyVars.interviewLocation,
                  interviewer: applicationData.interviewer || "Bộ phận Nhân sự",
                  startDate: applicationData.start_date ?
                    new Date(applicationData.start_date).toLocaleDateString('vi-VN') :
                    new Date().toLocaleDateString('vi-VN'),
                  workLocation: companyVars.workLocation,
                  salary: applicationData.salary_offer ?
                    `${applicationData.salary_offer.toLocaleString('vi-VN')} VNĐ` :
                    "Thỏa thuận"
                };

                // Replace variables in subject and body_template
                let subject = templateData.subject_template || 'Email thông báo';
                let emailContent = templateData.body_template || 'Nội dung email';

                Object.entries(variables).forEach(([key, value]) => {
                  const placeholder = `{{${key}}}`;
                  const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  const regex = new RegExp(escapedPlaceholder, 'g');
                  subject = subject.replace(regex, value || '');
                  emailContent = emailContent.replace(regex, value || '');
                });

                // Send the actual email using RealEmailService for consistency
                emailResult = await RealEmailService.sendCandidateNotificationEmail(
                  candidateData.email,
                  candidateData.full_name,
                  subject,
                  emailContent,
                  templateCode
                );
              } else {
                console.warn(`Template not found for ${templateCode}`);
                emailMessage = `Template không tìm thấy cho status ${applicationData.status}`;
                emailResult = { success: false, message: emailMessage };
              }
            } else {
              console.warn(`No template mapping for status: ${applicationData.status}`);
              emailMessage = `Không có template cho status ${applicationData.status}`;
              emailResult = { success: false, message: emailMessage };
            }

            if (emailResult.success) {
              emailMessage = `Email đã được gửi thành công tới ${candidateData.email}`;

              // Log successful email
              await supabase.from('email_logs').insert({
                recipient_email: candidateData.email,
                subject: subject,
                email_body: emailContent,
                status: 'SENT_REAL',
                sent_at: new Date().toISOString(),
                template_used: templateCode,
                template_variables_complete: true
              });
            } else {
              emailMessage = `Email gửi thất bại: ${emailResult.message}`;

              // Log failed email
              await supabase.from('email_logs').insert({
                recipient_email: candidateData.email,
                subject: subject || 'Email thông báo',
                email_body: emailContent || 'Nội dung email',
                status: 'FAILED',
                sent_at: new Date().toISOString(),
                template_used: templateCode,
                template_variables_complete: true,
                error_message: emailResult.message
              });
            }
          }
        } catch (emailError) {
          console.error("Error sending email:", emailError);
          emailMessage = "Email gửi thất bại do lỗi hệ thống.";
        }
      }

      return {
        success: true,
        message: `Cập nhật thành công. ${emailMessage}`,
        data,
        emailQueued: statusChanged,
        changes,
      };
    } catch (error) {
      console.error("Error in intelligentUpdate:", error);

      return {
        success: false,
        message: `Lỗi cập nhật: ${error instanceof Error ? error.message : "Unknown error"}`,
        changes: [],
      };
    }
  }

  /**
   * Force send email for existing application
   */
  static async forceQueueEmail(applicationId: string): Promise<UpdateResult> {
    try {
      const { data, error } = await supabase.rpc("queue_status_email", {
        p_application_id: applicationId,
        p_force_send: true,
      });

      if (error) throw error;

      if (data?.success) {
        return {
          success: true,
          message: `Email đã được thêm vào queue cho ${data.candidate_name}`,
          data,
          emailQueued: true,
          changes: ["manual_email_queue"],
        };
      } else {
        return {
          success: false,
          message: data?.error || "Không thể queue email",
          changes: [],
        };
      }
    } catch (error) {
      console.error("Error in forceQueueEmail:", error);
      return {
        success: false,
        message: `Lỗi queue email: ${error instanceof Error ? error.message : "Unknown error"}`,
        changes: [],
      };
    }
  }

  /**
   * Get email queue status for application
   */
  static async getEmailQueueStatus(applicationId: string) {
    try {
      const { data, error } = await supabase
        .from("email_queue_status")
        .select("*")
        .eq("application_id", applicationId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error("Error getting email queue status:", error);
      return [];
    }
  }

  /**
   * Get pending emails count
   */
  static async getPendingEmailsCount(): Promise<number> {
    try {
      const { data, error } = await supabase.rpc("get_pending_emails_count");

      if (error) throw error;

      return data || 0;
    } catch (error) {
      console.error("Error getting pending emails count:", error);
      return 0;
    }
  }

  /**
   * Validate application data before update
   */
  static validateApplicationData(data: ApplicationFormData): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Required fields
    if (!data.status) {
      errors.push("Status là bắt buộc");
    }

    if (!data.position?.trim()) {
      errors.push("Position là bắt buộc");
    }

    // Status-specific validation
    if (data.status === "INTERVIEW") {
      // Remove overly strict validation - only require interviewer if date is set
      if (data.interview_date && !data.interviewer?.trim()) {
        errors.push("Phải chọn interviewer khi có interview_date");
      }
    }

    if (data.status === "ACCEPT") {
      if (data.start_date) {
        const startDate = new Date(data.start_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day

        // Allow today or future dates (>= getdate())
        if (startDate < today) {
          errors.push("Start date không thể là ngày trong quá khứ");
        }
      }
    }

    if (data.status === "REJECT") {
      if (!data.decision_reason?.trim()) {
        errors.push("Lý do từ chối là bắt buộc khi từ chối ứng viên");
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
