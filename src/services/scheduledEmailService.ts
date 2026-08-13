/**
 * Scheduled Email Service
 *
 * Manages scheduled email notifications in the notification_queue table
 * Features:
 * - Schedule emails for candidates
 * - Edit/cancel scheduled emails
 * - Get scheduled emails list
 * - Get email sending statistics
 */

import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/integrations/supabase/types";
import { EmailTemplateService } from "./emailTemplateService";

type NotificationQueue =
  Database["public"]["Tables"]["notification_queue"]["Row"];
type NotificationQueueInsert =
  Database["public"]["Tables"]["notification_queue"]["Insert"];
type NotificationQueueUpdate =
  Database["public"]["Tables"]["notification_queue"]["Update"];

export interface ScheduledEmail {
  id: string;
  recipient_email: string;
  recipient_name: string;
  template_code?: string | null;
  template_variables?: Record<string, any> | null;
  subject?: string | null;
  body_html?: string | null;
  body_text?: string | null;
  scheduled_send_time: string;
  status: "PENDING" | "SENT" | "FAILED" | "CANCELLED";
  priority: number;
  candidate_id?: string;
  created_at: string;
  sent_at?: string;
  error_message?: string;
  retry_count?: number;
}

export interface ScheduledEmailInput {
  recipient_email: string;
  recipient_name: string;
  template_code: string;
  template_variables: Record<string, any>;
  scheduled_send_time: Date | string;
  priority?: number;
  candidate_id?: string;
  related_entity_type?: string;
  related_entity_id?: string;
}

export interface EmailStatistics {
  total_scheduled: number;
  total_sent: number;
  total_failed: number;
  total_pending: number;
  total_cancelled: number;
  success_rate: number;
  last_24h_sent: number;
  last_7d_sent: number;
  last_30d_sent: number;
}

export class ScheduledEmailService {
  /**
   * Schedule a new email
   */
  static async scheduleEmail(input: ScheduledEmailInput): Promise<{
    success: boolean;
    data?: ScheduledEmail;
    error?: string;
  }> {
    try {
      console.log("📅 Scheduling email:", input);

      // Validate recipient email
      if (!input.recipient_email || !input.recipient_email.trim()) {
        return {
          success: false,
          error: "recipient_email is required and cannot be empty",
        };
      }

      // Determine entity_id (required field)
      const entityId = input.related_entity_id || input.candidate_id;
      if (!entityId) {
        return {
          success: false,
          error:
            "entity_id is required (provide either related_entity_id or candidate_id)",
        };
      }

      // Fetch and render email template
      const template = await EmailTemplateService.getTemplate(
        input.template_code,
      );
      if (!template) {
        return {
          success: false,
          error: `Email template '${input.template_code}' not found`,
        };
      }

      // Render subject and content with variables
      const renderedSubject = EmailTemplateService.renderTemplate(
        template.subject,
        input.template_variables,
      );
      const renderedContent = EmailTemplateService.renderTemplate(
        template.content,
        input.template_variables,
      );

      // Prepare insert data matching actual notification_queue table structure
      const insertData: Partial<NotificationQueue> = {
        notification_type: "SCHEDULED_CANDIDATE_EMAIL", // Required by RLS policy
        entity_type: input.related_entity_type || "candidate",
        entity_id: entityId,
        email_template_id: template.id,
        scheduled_send_time:
          typeof input.scheduled_send_time === "string"
            ? input.scheduled_send_time
            : input.scheduled_send_time.toISOString(),
        priority: input.priority || 5,
        // Array of email addresses - validated to not be empty
        recipients: [input.recipient_email.trim()],
        // Single recipient fields for UI display compatibility
        recipient_email: input.recipient_email.trim(),
        recipient_name: input.recipient_name,
        template_code: input.template_code,
        candidate_id: input.candidate_id,
        // Pre-rendered email content
        subject: renderedSubject,
        body_html: renderedContent,
        body_text: renderedContent.replace(/<[^>]*>/g, ""), // Strip HTML tags for plain text
        // Status tracking
        status: "PENDING",
        retry_count: 0,
        max_retries: 3,
        // Template variables for reference
        template_variables: input.template_variables as any,
      };

      const { data, error } = await supabase
        .from("notification_queue")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error("❌ Error scheduling email:", error);
        return { success: false, error: error.message };
      }

      console.log("✅ Email scheduled successfully:", data);
      return { success: true, data: data as ScheduledEmail };
    } catch (error) {
      console.error("❌ Exception scheduling email:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Update a scheduled email (only if status is PENDING)
   */
  static async updateScheduledEmail(
    id: string,
    updates: Partial<ScheduledEmailInput>,
  ): Promise<{
    success: boolean;
    data?: ScheduledEmail;
    error?: string;
  }> {
    try {
      console.log("📝 Updating scheduled email:", id, updates);

      // First check if email is still pending
      const { data: existing, error: fetchError } = await supabase
        .from("notification_queue")
        .select("status")
        .eq("id", id)
        .single();

      if (fetchError) {
        return { success: false, error: "Email không tồn tại" };
      }

      if (existing.status !== "PENDING") {
        return {
          success: false,
          error: `Không thể chỉnh sửa email đã ${existing.status}`,
        };
      }

      const updateData: NotificationQueueUpdate = {};

      if (updates.recipient_email)
        updateData.recipient_email = updates.recipient_email;
      if (updates.recipient_name)
        updateData.recipient_name = updates.recipient_name;
      if (updates.template_code)
        updateData.template_code = updates.template_code;
      if (updates.template_variables)
        updateData.template_variables = updates.template_variables as any;
      if (updates.scheduled_send_time) {
        updateData.scheduled_send_time =
          typeof updates.scheduled_send_time === "string"
            ? updates.scheduled_send_time
            : updates.scheduled_send_time.toISOString();
      }
      if (updates.priority !== undefined)
        updateData.priority = updates.priority;

      const { data, error } = await supabase
        .from("notification_queue")
        .update(updateData)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        console.error("❌ Error updating scheduled email:", error);
        return { success: false, error: error.message };
      }

      console.log("✅ Scheduled email updated:", data);
      return { success: true, data: data as ScheduledEmail };
    } catch (error) {
      console.error("❌ Exception updating scheduled email:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Cancel a scheduled email
   */
  static async cancelScheduledEmail(id: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log("❌ Cancelling scheduled email:", id);

      const { data, error } = await supabase
        .from("notification_queue")
        .update({ status: "CANCELLED" })
        .eq("id", id)
        .eq("status", "PENDING") // Only cancel if still pending
        .select()
        .single();

      if (error) {
        console.error("❌ Error cancelling email:", error);
        return { success: false, error: error.message };
      }

      if (!data) {
        return {
          success: false,
          error: "Email không thể hủy (đã gửi hoặc không tồn tại)",
        };
      }

      console.log("✅ Email cancelled:", data);
      return { success: true };
    } catch (error) {
      console.error("❌ Exception cancelling email:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Delete a scheduled email (hard delete - use with caution)
   */
  static async deleteScheduledEmail(id: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log("🗑️ Deleting scheduled email:", id);

      const { error } = await supabase
        .from("notification_queue")
        .delete()
        .eq("id", id);
      // RLS policy will handle permission check for deleting emails by status

      if (error) {
        console.error("❌ Error deleting email:", error);
        return { success: false, error: error.message };
      }

      console.log("✅ Email deleted");
      return { success: true };
    } catch (error) {
      console.error("❌ Exception deleting email:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get all scheduled emails with filters
   */
  static async getScheduledEmails(filters?: {
    status?: string;
    candidate_id?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    success: boolean;
    data?: ScheduledEmail[];
    total?: number;
    error?: string;
  }> {
    try {
      console.log("📋 Getting scheduled emails:", filters);

      let query = supabase
        .from("notification_queue")
        .select("*", { count: "exact" })
        .eq("notification_type", "SCHEDULED_CANDIDATE_EMAIL")
        .order("scheduled_send_time", { ascending: true });

      if (filters?.status) {
        query = query.eq("status", filters.status);
      }

      if (filters?.candidate_id) {
        query = query.eq("candidate_id", filters.candidate_id);
      }

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      if (filters?.offset) {
        query = query.range(
          filters.offset,
          filters.offset + (filters.limit || 50) - 1,
        );
      }

      const { data, error, count } = await query;

      if (error) {
        console.error("❌ Error getting scheduled emails:", error);
        return { success: false, error: error.message };
      }

      console.log(`✅ Found ${count} scheduled emails`);
      return {
        success: true,
        data: data as ScheduledEmail[],
        total: count || 0,
      };
    } catch (error) {
      console.error("❌ Exception getting scheduled emails:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get scheduled emails for a specific candidate
   */
  static async getCandidateScheduledEmails(candidateId: string): Promise<{
    success: boolean;
    data?: ScheduledEmail[];
    error?: string;
  }> {
    return this.getScheduledEmails({ candidate_id: candidateId });
  }

  /**
   * Get email sending statistics
   */
  static async getEmailStatistics(): Promise<{
    success: boolean;
    data?: EmailStatistics;
    error?: string;
  }> {
    try {
      console.log("📊 Getting email statistics...");

      // Get all scheduled candidate emails
      const { data: allEmails, error } = await supabase
        .from("notification_queue")
        .select("*")
        .eq("notification_type", "SCHEDULED_CANDIDATE_EMAIL");

      if (error) {
        console.error("❌ Error getting statistics:", error);
        return { success: false, error: error.message };
      }

      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const total_scheduled = allEmails.length;
      const total_sent = allEmails.filter((e) => e.status === "SENT").length;
      const total_failed = allEmails.filter(
        (e) => e.status === "FAILED",
      ).length;
      const total_pending = allEmails.filter(
        (e) => e.status === "PENDING",
      ).length;
      const total_cancelled = allEmails.filter(
        (e) => e.status === "CANCELLED",
      ).length;

      const success_rate =
        total_scheduled > 0
          ? Math.round((total_sent / total_scheduled) * 100)
          : 0;

      const last_24h_sent = allEmails.filter(
        (e) =>
          e.status === "SENT" && e.sent_at && new Date(e.sent_at) >= yesterday,
      ).length;

      const last_7d_sent = allEmails.filter(
        (e) =>
          e.status === "SENT" && e.sent_at && new Date(e.sent_at) >= lastWeek,
      ).length;

      const last_30d_sent = allEmails.filter(
        (e) =>
          e.status === "SENT" && e.sent_at && new Date(e.sent_at) >= lastMonth,
      ).length;

      const statistics: EmailStatistics = {
        total_scheduled,
        total_sent,
        total_failed,
        total_pending,
        total_cancelled,
        success_rate,
        last_24h_sent,
        last_7d_sent,
        last_30d_sent,
      };

      console.log("✅ Statistics:", statistics);
      return { success: true, data: statistics };
    } catch (error) {
      console.error("❌ Exception getting statistics:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get a single scheduled email by ID
   */
  static async getScheduledEmailById(id: string): Promise<{
    success: boolean;
    data?: ScheduledEmail;
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from("notification_queue")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data as ScheduledEmail };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Manually trigger sending of a scheduled email immediately
   */
  static async triggerSend(id: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log("🚀 Manually triggering email send:", id);

      // Get the scheduled email details
      const { data: email, error: fetchError } = await supabase
        .from("notification_queue")
        .select("*")
        .eq("id", id)
        .eq("status", "PENDING")
        .single();

      if (fetchError || !email) {
        return {
          success: false,
          error: "Email không tồn tại hoặc đã được gửi",
        };
      }

      // Import UnifiedEmailService dynamically
      const { UnifiedEmailService } = await import("./unifiedEmailService");

      // Send email immediately
      console.log(`📧 Sending email to ${email.recipient_email}...`);
      const result = await UnifiedEmailService.sendUnifiedEmail({
        to: email.recipient_email,
        candidateName: email.recipient_name,
        templateCode: email.template_code,
        variables: email.template_variables || {},
      });

      if (result.success) {
        // Mark as sent
        await supabase
          .from("notification_queue")
          .update({
            status: "SENT",
            sent_at: new Date().toISOString(),
          })
          .eq("id", id);

        console.log("✅ Email sent successfully");
        return { success: true };
      } else {
        // Mark as failed
        await supabase
          .from("notification_queue")
          .update({
            status: "FAILED",
            error_message: result.message || "Unknown error",
            retry_count: (email.retry_count || 0) + 1,
          })
          .eq("id", id);

        return {
          success: false,
          error: result.message || "Failed to send email",
        };
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("❌ Error triggering send:", errorMessage);

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Bulk delete emails by date range
   * Filters by scheduled_send_time (not sent_at) to include all emails regardless of status
   * Only deletes emails with status SENT, FAILED, or CANCELLED
   */
  static async bulkDeleteByDateRange(params: {
    fromDate: Date | string;
    toDate: Date | string;
    status?: ("SENT" | "FAILED" | "CANCELLED")[];
  }): Promise<{
    success: boolean;
    deletedCount?: number;
    error?: string;
  }> {
    try {
      console.log("🗑️ Bulk deleting emails by date range:", params);

      const fromDateStr =
        typeof params.fromDate === "string"
          ? params.fromDate
          : params.fromDate.toISOString();

      const toDateStr =
        typeof params.toDate === "string"
          ? params.toDate
          : params.toDate.toISOString();

      // Filter by status (default: only SENT, FAILED, CANCELLED - not PENDING)
      const statusFilter = params.status || ["SENT", "FAILED", "CANCELLED"];

      // Count before delete (using scheduled_send_time)
      const { count: beforeCount } = await supabase
        .from("notification_queue")
        .select("*", { count: "exact", head: true })
        .eq("notification_type", "SCHEDULED_CANDIDATE_EMAIL")
        .gte("scheduled_send_time", fromDateStr)
        .lte("scheduled_send_time", toDateStr)
        .in("status", statusFilter);

      console.log(`📊 Found ${beforeCount || 0} emails to delete`);

      // Build delete query (using scheduled_send_time)
      const { error } = await supabase
        .from("notification_queue")
        .delete()
        .eq("notification_type", "SCHEDULED_CANDIDATE_EMAIL")
        .gte("scheduled_send_time", fromDateStr)
        .lte("scheduled_send_time", toDateStr)
        .in("status", statusFilter);

      if (error) {
        console.error("❌ Error bulk deleting emails:", error);
        return { success: false, error: error.message };
      }

      console.log(`✅ Bulk deleted ${beforeCount || 0} emails`);
      return { success: true, deletedCount: beforeCount || 0 };
    } catch (error) {
      console.error("❌ Exception bulk deleting emails:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}
