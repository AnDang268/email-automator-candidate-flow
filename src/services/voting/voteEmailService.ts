import { supabase } from "@/integrations/supabase/client";
import { VoteJudge } from "@/types/voting";

export class VoteEmailService {
  /**
   * Send judge invitation email with secure scoring link
   */
  static async sendJudgeInvitation(
    judge: VoteJudge,
    contestName: string,
    contestDescription?: string,
    deadline?: string,
  ): Promise<void> {
    if (!judge.email || !judge.genlink) {
      throw new Error("Judge email and genlink are required");
    }

    const scoringUrl = `${window.location.origin}/voting/judge/${judge.genlink}`;

    // Create email content
    const subject = `[${contestName}] Lời mời làm giám khảo - Chấm điểm tiết mục`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🏆 Lời mời làm giám khảo</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">${contestName}</p>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; color: #334155; margin-bottom: 20px;">
            Kính chào <strong>${judge.name}</strong>,
          </p>
          
          <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 20px;">
            Chúng tôi rất vinh dự mời bạn tham gia với tư cách <strong>giám khảo</strong> cho cuộc thi <strong>${contestName}</strong>.
          </p>
          
          ${
            contestDescription
              ? `
            <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6;">
              <h3 style="margin: 0 0 10px 0; color: #1e40af;">📝 Thông tin cuộc thi</h3>
              <p style="margin: 0; color: #475569; line-height: 1.5;">${contestDescription}</p>
            </div>
          `
              : ""
          }
          
          ${
            deadline
              ? `
            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <p style="margin: 0; color: #92400e;">
                <strong>⏰ Hạn chót chấm điểm:</strong> ${deadline}
              </p>
            </div>
          `
              : ""
          }
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${scoringUrl}" 
               style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
              🎯 Bắt đầu chấm điểm
            </a>
          </div>
          
          <div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 15px 0; color: #475569; font-size: 16px;">📋 Hướng dẫn chấm điểm:</h3>
            <ul style="margin: 0; padding-left: 20px; color: #64748b;">
              <li style="margin-bottom: 8px;">Nhấp vào link "Bắt đầu chấm điểm" bên trên</li>
              <li style="margin-bottom: 8px;">Chọn tiết mục cần chấm từ danh sách</li>
              <li style="margin-bottom: 8px;">Chấm điểm theo các tiêu chí đã định</li>
              <li style="margin-bottom: 8px;">Có thể thêm ghi chú cho từng tiêu chí</li>
              <li style="margin-bottom: 8px;">Lưu điểm và tiếp tục với tiết mục khác</li>
            </ul>
          </div>
          
          <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #64748b; font-size: 14px; margin: 0;">
              🔒 Link này chỉ dành riêng cho bạn và có hiệu lực trong 7 ngày
            </p>
            <p style="color: #64748b; font-size: 12px; margin: 10px 0 0 0;">
              Nếu có thắc mắc, vui lòng liên hệ ban tổ chức
            </p>
          </div>
        </div>
      </div>
    `;

    const textContent = `
Lời mời làm giám khảo - ${contestName}

Kính chào ${judge.name},

Chúng tôi rất vinh dự mời bạn tham gia với tư cách giám khảo cho cuộc thi ${contestName}.

${contestDescription ? `Thông tin cuộc thi: ${contestDescription}` : ""}

${deadline ? `Hạn chót chấm điểm: ${deadline}` : ""}

Link chấm điểm: ${scoringUrl}

Hướng dẫn:
1. Nhấp vào link chấm điểm
2. Chọn tiết mục cần chấm
3. Chấm điểm theo các tiêu chí
4. Lưu điểm và tiếp tục

Link này chỉ dành riêng cho bạn và có hiệu lực trong 7 ngày.

Trân trọng,
Ban tổ chức
    `;

    // TODO: Integrate with actual email service
    // For now, we'll simulate sending the email
    // Email would be sent to judge with specified subject and content

    // Simulate async email sending
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Log the email send
    await supabase.from("email_logs").insert({
      recipient_email: judge.email,
      recipient_name: judge.name,
      subject,
      template_used: "judge_invitation",
      status: "sent",
      email_type: "voting_system",
      metadata: {
        judge_id: judge.id,
        contest_name: contestName,
        genlink_sent: true,
      },
    });
  }

  /**
   * Send reminder email to judges who haven't completed scoring
   */
  static async sendJudgeReminder(
    judge: VoteJudge,
    contestName: string,
    pendingCount: number,
    totalCount: number,
    deadline?: string,
  ): Promise<void> {
    if (!judge.email || !judge.genlink) {
      throw new Error("Judge email and genlink are required");
    }

    const scoringUrl = `${window.location.origin}/voting/judge/${judge.genlink}`;
    const completionRate = Math.round(
      ((totalCount - pendingCount) / totalCount) * 100,
    );

    const subject = `[${contestName}] Nhắc nhở chấm điểm - Còn ${pendingCount} tiết mục`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">⏰ Nhắc nhở chấm điểm</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">${contestName}</p>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; color: #334155;">
            Kính chào <strong>${judge.name}</strong>,
          </p>
          
          <p style="font-size: 16px; color: #334155; line-height: 1.6; margin: 20px 0;">
            Cảm ơn bạn đã tham gia chấm điểm cho cuộc thi <strong>${contestName}</strong>.
          </p>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
            <h3 style="margin: 0 0 10px 0; color: #92400e;">📊 Tiến độ của bạn</h3>
            <div style="font-size: 24px; font-weight: bold; color: #92400e; margin: 10px 0;">
              ${completionRate}% hoàn thành
            </div>
            <p style="margin: 0; color: #92400e;">
              Đã chấm: <strong>${totalCount - pendingCount}/${totalCount}</strong> tiết mục
            </p>
          </div>
          
          ${
            deadline
              ? `
            <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
              <p style="margin: 0; color: #dc2626;">
                <strong>⚠️ Hạn chót:</strong> ${deadline}
              </p>
            </div>
          `
              : ""
          }
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${scoringUrl}" 
               style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
              🎯 Tiếp tục chấm điểm
            </a>
          </div>
          
          <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #64748b; font-size: 14px; margin: 0;">
              Cảm ơn bạn đã dành thời gian cho cuộc thi này! 🙏
            </p>
          </div>
        </div>
      </div>
    `;

    // TODO: Integrate with actual email service
    // Reminder email would be sent to judge with specified subject
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Log the email
    await supabase.from("email_logs").insert({
      recipient_email: judge.email,
      recipient_name: judge.name,
      subject,
      template_used: "judge_reminder",
      status: "sent",
      email_type: "voting_system",
      metadata: {
        judge_id: judge.id,
        reminder_type: "scoring_incomplete",
        pending_count: pendingCount,
        completion_rate: completionRate,
      },
    });
  }

  /**
   * Send contest completion notification to admin
   */
  static async sendContestCompletionNotification(
    adminEmail: string,
    contestName: string,
    results: {
      total_acts: number;
      total_judges: number;
      completion_rate: number;
      winner?: string;
    },
  ): Promise<void> {
    const subject = `[${contestName}] Cuộc thi hoàn thành - Kết quả chính thức`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Cuộc thi hoàn thành!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">${contestName}</p>
        </div>
        
        <div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; color: #334155; line-height: 1.6;">
            Chúc mừng! Cuộc thi <strong>${contestName}</strong> đã hoàn thành với kết quả tuyệt vời.
          </p>
          
          <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 15px 0; color: #166534;">📈 Thống kê tổng quan</h3>
            <ul style="list-style: none; padding: 0; margin: 0;">
              <li style="padding: 8px 0; color: #374151;">
                🎭 <strong>Tổng tiết mục:</strong> ${results.total_acts}
              </li>
              <li style="padding: 8px 0; color: #374151;">
                👨‍⚖️ <strong>Tổng giám khảo:</strong> ${results.total_judges}
              </li>
              <li style="padding: 8px 0; color: #374151;">
                ✅ <strong>Tỉ lệ hoàn thành:</strong> ${results.completion_rate}%
              </li>
              ${
                results.winner
                  ? `
                <li style="padding: 8px 0; color: #374151;">
                  🏆 <strong>Người chiến thắng:</strong> ${results.winner}
                </li>
              `
                  : ""
              }
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${window.location.origin}/voting/results" 
               style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; margin-right: 10px;">
              📊 Xem kết quả chi tiết
            </a>
            <a href="${window.location.origin}/voting/admin" 
               style="display: inline-block; background: #6b7280; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
              ⚙️ Quản lý hệ thống
            </a>
          </div>
          
          <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #64748b; font-size: 14px; margin: 0;">
              Hệ thống Voting - HR Management System
            </p>
          </div>
        </div>
      </div>
    `;

    // TODO: Integrate with actual email service
    // Completion email would be sent to admin with specified subject
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  /**
   * Send bulk judge invitations
   */
  static async sendBulkJudgeInvitations(
    judges: VoteJudge[],
    contestName: string,
    contestDescription?: string,
    deadline?: string,
    onProgress?: (current: number, total: number) => void,
  ): Promise<{
    success: VoteJudge[];
    failed: { judge: VoteJudge; error: string }[];
  }> {
    const success: VoteJudge[] = [];
    const failed: { judge: VoteJudge; error: string }[] = [];

    for (let i = 0; i < judges.length; i++) {
      const judge = judges[i];
      onProgress?.(i + 1, judges.length);

      try {
        await this.sendJudgeInvitation(
          judge,
          contestName,
          contestDescription,
          deadline,
        );
        success.push(judge);
        // Add small delay to avoid overwhelming email service
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        failed.push({
          judge,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return { success, failed };
  }
}
