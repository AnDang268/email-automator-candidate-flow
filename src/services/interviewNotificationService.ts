/**
 * Interview Notification Service
 *
 * Handles email notifications for interview scheduling workflow:
 * - Send notification when interviewer is assigned
 * - Send reminder 24h before interview
 * - Notify HR when evaluation is completed
 * - Handle interview rescheduling notifications
 */

import { supabase } from "@/integrations/supabase/client";
import { UnifiedEmailService } from "./unifiedEmailService";
import { InterviewSchedulingService } from "./interviewSchedulingService";

export interface InterviewSchedule {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email?: string;
  candidate_phone?: string;
  application_id?: string;
  position: string;
  interview_round: string;
  interview_stage: string;
  interviewer_id: string;
  interviewer_name: string;
  interviewer_email: string;
  interview_date: string;
  interview_time: string;
  interview_location: string;
  meeting_link?: string;
  duration_minutes: number;
  notes?: string;
  reminder_sent_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface NotificationResult {
  success: boolean;
  message: string;
  emailSent?: boolean;
  error?: any;
}

export class InterviewNotificationService {
  /**
   * Send assignment notification to interviewer when interview is scheduled
   */
  static async sendInterviewerAssignment(
    schedule: InterviewSchedule,
  ): Promise<NotificationResult> {
    try {
      console.log("📧 Sending interviewer assignment email:", {
        interviewer: schedule.interviewer_name,
        candidate: schedule.candidate_name,
        date: schedule.interview_date,
      });

      // Get current user profile for HR contact info
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: hrProfile } = await supabase
        .from("profiles")
        .select("full_name, email, phone")
        .eq("id", user?.id)
        .single();

      // Build email variables
      const variables = {
        // Interviewer info
        interviewerName: schedule.interviewer_name,
        interviewerTitle: "Anh/Chị",

        // Candidate info
        candidateName: schedule.candidate_name,
        candidateEmail: schedule.candidate_email || "N/A",
        candidatePhone: schedule.candidate_phone || "N/A",
        position: schedule.position,

        // Interview details
        interviewRound: await this.formatInterviewRound(
          schedule.interview_round,
        ),
        interviewDate: this.formatDate(schedule.interview_date),
        interviewTime: schedule.interview_time,
        interviewLocation: schedule.interview_location,
        duration: schedule.duration_minutes.toString(),
        meetingLink: schedule.meeting_link
          ? `🔗 Link meeting: ${schedule.meeting_link}`
          : "",

        // Links
        candidateProfileLink: `${window.location.origin}/?candidate=${schedule.candidate_id}`,
        evaluationFormLink: `${window.location.origin}/?action=evaluate&candidate=${schedule.candidate_id}&stage=${schedule.interview_stage}`,

        // HR contact
        hrContactPerson: hrProfile?.full_name || "Phòng Nhân sự",
        hrContactPhone: hrProfile?.phone || "0919 534 349",
        hrContactEmail: hrProfile?.email || "nhansu@kienthanhtin.com",

        // Sender info (người gửi email - dùng cho chữ ký)
        senderName: hrProfile?.full_name || "Phòng Nhân sự",
        senderEmail: hrProfile?.email || "nhansu@kienthanhtin.com",
        senderPhone: hrProfile?.phone || "0919 534 349",
        senderTitle: "Nhân viên Nhân sự",

        // Notes
        notes: schedule.notes
          ? `\n📝 GHI CHÚ:\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n${schedule.notes}\n`
          : "",
      };

      // Send email using UnifiedEmailService
      const result = await UnifiedEmailService.sendStatusEmail({
        to: schedule.interviewer_email,
        candidateName: schedule.candidate_name,
        templateCode: "TEMPLATE_INTERVIEWER_ASSIGNMENT",
        variables,
      });

      if (result.success) {
        console.log("✅ Interviewer assignment email sent successfully");

        // Update interview schedule to mark notification sent
        await supabase
          .from("interview_schedules")
          .update({ notification_sent_at: new Date().toISOString() })
          .eq("id", schedule.id);

        return {
          success: true,
          message: "Email thông báo đã được gửi đến người phỏng vấn",
          emailSent: true,
        };
      } else {
        console.error(
          "❌ Failed to send interviewer assignment email:",
          result.message,
        );
        return {
          success: false,
          message: `Lỗi gửi email: ${result.message}`,
          emailSent: false,
        };
      }
    } catch (error) {
      console.error("❌ Error sending interviewer assignment:", error);
      return {
        success: false,
        message: "Lỗi khi gửi email thông báo",
        emailSent: false,
        error,
      };
    }
  }

  /**
   * Send reminder to interviewer 24 hours before interview
   */
  static async sendInterviewReminder(
    schedule: InterviewSchedule,
  ): Promise<NotificationResult> {
    try {
      console.log("⏰ Sending interview reminder:", {
        interviewer: schedule.interviewer_name,
        candidate: schedule.candidate_name,
        date: schedule.interview_date,
      });

      // Check if reminder already sent
      if (schedule.reminder_sent_at) {
        console.log("⚠️ Reminder already sent at:", schedule.reminder_sent_at);
        return {
          success: false,
          message: "Email nhắc nhở đã được gửi trước đó",
        };
      }

      // Build email variables
      const variables = {
        interviewerName: schedule.interviewer_name,
        interviewerTitle: "Anh/Chị",
        candidateName: schedule.candidate_name,
        position: schedule.position,
        interviewRound: await this.formatInterviewRound(
          schedule.interview_round,
        ),
        interviewDate: this.formatDate(schedule.interview_date),
        interviewTime: schedule.interview_time,
        interviewLocation: schedule.interview_location,
        duration: schedule.duration_minutes.toString(),
        meetingLink: schedule.meeting_link
          ? `🔗 Link meeting: ${schedule.meeting_link}`
          : "",
        candidateProfileLink: `${window.location.origin}/?candidate=${schedule.candidate_id}`,
        evaluationFormLink: `${window.location.origin}/?action=evaluate&candidate=${schedule.candidate_id}&stage=${schedule.interview_stage}`,
      };

      // Send reminder email
      const result = await UnifiedEmailService.sendStatusEmail({
        to: schedule.interviewer_email,
        candidateName: schedule.candidate_name,
        templateCode: "TEMPLATE_INTERVIEWER_REMINDER",
        variables,
      });

      if (result.success) {
        console.log("✅ Interview reminder sent successfully");

        // Mark reminder as sent
        await supabase
          .from("interview_schedules")
          .update({ reminder_sent_at: new Date().toISOString() })
          .eq("id", schedule.id);

        return {
          success: true,
          message: "Email nhắc nhở đã được gửi",
          emailSent: true,
        };
      } else {
        console.error("❌ Failed to send reminder:", result.message);
        return {
          success: false,
          message: `Lỗi gửi email nhắc nhở: ${result.message}`,
          emailSent: false,
        };
      }
    } catch (error) {
      console.error("❌ Error sending interview reminder:", error);
      return {
        success: false,
        message: "Lỗi khi gửi email nhắc nhở",
        emailSent: false,
        error,
      };
    }
  }

  /**
   * Notify HR when interviewer completes evaluation
   */
  static async notifyEvaluationCompleted(
    evaluationId: string,
  ): Promise<NotificationResult> {
    try {
      console.log("📊 Notifying HR of completed evaluation:", evaluationId);

      // Get evaluation details
      const { data: evaluation, error: evalError } = await supabase
        .from("candidate_evaluations")
        .select(
          `
          *,
          candidates (
            full_name,
            email
          ),
          applications (
            position
          )
        `,
        )
        .eq("id", evaluationId)
        .single();

      if (evalError || !evaluation) {
        throw new Error("Không tìm thấy đánh giá");
      }

      // Get HR email (all users with role 'admin' or 'hr')
      const { data: hrProfiles } = await supabase
        .from("profiles")
        .select("email, full_name")
        .in("role", ["admin", "hr"])
        .limit(5);

      if (!hrProfiles || hrProfiles.length === 0) {
        console.warn("⚠️ No HR profiles found to notify");
        return {
          success: false,
          message: "Không tìm thấy HR để thông báo",
        };
      }

      // Build email variables
      const variables = {
        candidateName: evaluation.candidates?.full_name || "N/A",
        position:
          evaluation.applications?.position || evaluation.position || "N/A",
        interviewRound: await this.formatInterviewRound(
          evaluation.evaluation_stage,
        ),
        interviewerName: evaluation.evaluator_name || "N/A",
        interviewerRole: evaluation.evaluator_role || "N/A",
        evaluatedAt: this.formatDateTime(evaluation.evaluated_at),
        evaluationType: this.formatEvaluationType(evaluation.evaluation_type),
        overallRating: evaluation.overall_rating?.toString() || "N/A",
        technicalRating: evaluation.technical_rating?.toString() || "N/A",
        culturalRating: evaluation.cultural_fit_rating?.toString() || "N/A",
        communicationRating:
          evaluation.communication_rating?.toString() || "N/A",
        decisionReason: evaluation.decision_reason
          ? `\n💬 LÝ DO:\n${evaluation.decision_reason}\n`
          : "",
        nextAction: this.getNextAction(
          evaluation.evaluation_type,
          evaluation.next_interview_date,
        ),
        evaluationDetailLink: `${window.location.origin}/?candidate=${evaluation.candidate_id}`,
      };

      // Send to all HR emails
      const emailPromises = hrProfiles.map((hr) =>
        UnifiedEmailService.sendStatusEmail({
          to: hr.email,
          candidateName: evaluation.candidates?.full_name || "Candidate",
          templateCode: "TEMPLATE_EVALUATION_COMPLETED_NOTIFY",
          variables,
        }),
      );

      const results = await Promise.allSettled(emailPromises);
      const successCount = results.filter(
        (r) => r.status === "fulfilled" && r.value.success,
      ).length;

      console.log(
        `✅ Sent evaluation notification to ${successCount}/${hrProfiles.length} HR recipients`,
      );

      return {
        success: successCount > 0,
        message: `Đã gửi thông báo đến ${successCount} HR`,
        emailSent: successCount > 0,
      };
    } catch (error) {
      console.error("❌ Error notifying HR of evaluation:", error);
      return {
        success: false,
        message: "Lỗi khi gửi thông báo đánh giá hoàn thành",
        emailSent: false,
        error,
      };
    }
  }

  /**
   * Get pending reminders (interviews happening in next 24 hours that haven't sent reminders)
   */
  static async getPendingReminders(): Promise<InterviewSchedule[]> {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const { data: schedules, error } = await supabase
        .from("interview_schedules")
        .select("*")
        .gte("interview_date", now.toISOString())
        .lte("interview_date", tomorrow.toISOString())
        .is("reminder_sent_at", null)
        .is("completed_at", null);

      if (error) throw error;

      console.log(`Found ${schedules?.length || 0} pending reminders`);
      return schedules || [];
    } catch (error) {
      console.error("❌ Error getting pending reminders:", error);
      return [];
    }
  }

  /**
   * Mark interview as completed
   */
  static async markInterviewCompleted(
    scheduleId: string,
  ): Promise<NotificationResult> {
    try {
      const { error } = await supabase
        .from("interview_schedules")
        .update({ completed_at: new Date().toISOString() })
        .eq("id", scheduleId);

      if (error) throw error;

      return {
        success: true,
        message: "Đã đánh dấu phỏng vấn hoàn thành",
      };
    } catch (error) {
      console.error("❌ Error marking interview completed:", error);
      return {
        success: false,
        message: "Lỗi khi đánh dấu hoàn thành",
        error,
      };
    }
  }

  // Helper functions
  private static async formatInterviewRound(stage: string): Promise<string> {
    // Try to get dynamic stage name from routing_templates database
    const stageName = await InterviewSchedulingService.getStageName(stage);

    // If we got a different value (from database), return it
    if (stageName !== stage) {
      return stageName;
    }

    // Otherwise fallback to hardcoded map (for backward compatibility)
    const stageMap: Record<string, string> = {
      screening: "Sàng lọc CV",
      interview_r1: "Phỏng vấn vòng 1",
      interview_r2: "Phỏng vấn vòng 2",
      interview_r3: "Phỏng vấn vòng 3",
      final_decision: "Quyết định cuối cùng",
    };
    return stageMap[stage] || stage;
  }

  private static formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  private static formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  private static formatEvaluationType(type: string): string {
    const typeMap: Record<string, string> = {
      accept: "✅ Chấp nhận",
      reject: "❌ Từ chối",
      hold: "⏸️ Giữ lại",
      forward: "➡️ Chuyển tiếp",
    };
    return typeMap[type] || type;
  }

  private static getNextAction(
    evaluationType: string,
    nextInterviewDate?: string,
  ): string {
    if (evaluationType === "accept" && nextInterviewDate) {
      return `\n✅ HÀNH ĐỘNG TIẾP THEO:\nLên lịch phỏng vấn vòng tiếp theo: ${this.formatDate(nextInterviewDate)}\n`;
    } else if (evaluationType === "accept") {
      return "\n✅ HÀNH ĐỘNG TIẾP THEO:\nCân nhắc gửi offer hoặc phỏng vấn vòng cuối\n";
    } else if (evaluationType === "reject") {
      return '\n❌ HÀNH ĐỘNG TIẾP THEO:\nCập nhật trạng thái ứng viên thành "Rejected"\n';
    } else if (evaluationType === "hold") {
      return "\n⏸️ HÀNH ĐỘNG TIẾP THEO:\nỨng viên đang được giữ lại, cần xem xét thêm\n";
    }
    return "";
  }
}
