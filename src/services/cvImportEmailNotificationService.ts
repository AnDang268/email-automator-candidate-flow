/**
 * 📧 CV Import Email Notification Service
 *
 * Handles sending email notifications for CV import results
 * Supports import success, failure, and quality improvement notifications
 */

import { BaseService } from "./core/BaseService";
import { UnifiedEmailService } from "./unifiedEmailService";

import { configService } from "./configService";
import { supabase } from "@/integrations/supabase/client";
import { VietnameseCVData } from "./vietnameseCVExtractor";
import { UploadValidationResult } from "@/components/RealTimeUploadValidator";

export interface CVImportNotificationData {
  candidateName: string;
  candidateEmail: string;
  fileName: string;
  position?: string;
  extractedData?: VietnameseCVData;
  validationResult?: UploadValidationResult;
  qualityScore?: number;
  issues?: string[];
  warnings?: string[];
  suggestions?: string[];
  importSuccess: boolean;
  responseTime?: string;
}

export interface EmailNotificationConfig {
  sendOnFailure: boolean;
  sendOnSuccess: boolean;
  sendQualityFeedback: boolean;
  qualityThreshold: number; // Send feedback if quality below this score
  responseTimeDefault: string;
  guidanceUrl: string;
  resubmitUrl: string;
  companyInfo: {
    name: string;
    email: string;
    phone: string;
  };
}

class CVImportEmailNotificationService extends BaseService {
  constructor() {
    super("CVImportEmailNotificationService");
  }

  /**
   * Send appropriate notification based on import result
   */
  async sendImportNotification(
    data: CVImportNotificationData,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        // Get email notification configuration
        const config = await this.getNotificationConfig();

        if (!data.candidateEmail) {
          console.log(
            "🔇 Skipping email notification - no candidate email provided",
          );
          return true;
        }

        let emailSent = false;

        if (!data.importSuccess && config.sendOnFailure) {
          // Send failure notification
          await this.sendFailureNotification(data, config);
          emailSent = true;
        } else if (data.importSuccess) {
          if (config.sendOnSuccess) {
            // Send success notification
            await this.sendSuccessNotification(data, config);
            emailSent = true;
          }

          // Send quality feedback if score is below threshold
          if (
            config.sendQualityFeedback &&
            data.qualityScore &&
            data.qualityScore < config.qualityThreshold
          ) {
            await this.sendQualityFeedbackNotification(data, config);
            emailSent = true;
          }
        }

        if (emailSent) {
          await this.logNotification(data, "sent");
        }

        return emailSent;
      },
      "sendImportNotification",
      { candidateEmail: data.candidateEmail, fileName: data.fileName },
    );
  }

  /**
   * Send import failure notification
   */
  private async sendFailureNotification(
    data: CVImportNotificationData,
    config: EmailNotificationConfig,
  ): Promise<void> {
    const templateData = {
      candidateName: data.candidateName,
      fileName: data.fileName,
      issues: data.issues || [],
      suggestions: data.suggestions || [],
      guidanceUrl: config.guidanceUrl,
      companyName: config.companyInfo.name,
      contactEmail: config.companyInfo.email,
      contactPhone: config.companyInfo.phone,
    };

    const emailResult = await UnifiedEmailService.sendUnifiedEmail({
      to: data.candidateEmail,
      templateCode: "TEMPLATE_CV_IMPORT_FAILED",
      templateData,
      metadata: {
        type: "cv_import_failure",
        candidateName: data.candidateName,
        fileName: data.fileName,
      },
      useSignature: true,
    });

    if (!emailResult.success) {
      console.error(
        "❌ Failed to send import failure notification:",
        emailResult.error,
      );
    } else {
      console.log(
        "✅ Import failure notification sent to:",
        data.candidateEmail,
      );
    }
  }

  /**
   * Send import success notification
   */
  private async sendSuccessNotification(
    data: CVImportNotificationData,
    config: EmailNotificationConfig,
  ): Promise<void> {
    const extractedData = data.extractedData;

    const templateData = {
      candidateName: data.candidateName,
      position: data.position || "Vị trí ứng tuyển",
      qualityScore: data.qualityScore || 85,
      extractedName: extractedData?.full_name || data.candidateName,
      extractedEmail: extractedData?.email || data.candidateEmail,
      extractedPhone: extractedData?.phone || "Chưa cập nhật",
      extractedExperience: this.summarizeExperience(extractedData?.experience),
      hasWarnings: (data.warnings?.length || 0) > 0,
      warnings: data.warnings || [],
      responseTime: data.responseTime || config.responseTimeDefault,
      companyName: config.companyInfo.name,
      contactEmail: config.companyInfo.email,
      contactPhone: config.companyInfo.phone,
    };

    const emailResult = await UnifiedEmailService.sendUnifiedEmail({
      to: data.candidateEmail,
      templateCode: "TEMPLATE_CV_IMPORT_SUCCESS",
      templateData,
      metadata: {
        type: "cv_import_success",
        candidateName: data.candidateName,
        qualityScore: data.qualityScore,
      },
      useSignature: true,
    });

    if (!emailResult.success) {
      console.error(
        "❌ Failed to send import success notification:",
        emailResult.error,
      );
    } else {
      console.log(
        "✅ Import success notification sent to:",
        data.candidateEmail,
      );
    }
  }

  /**
   * Send quality improvement feedback
   */
  private async sendQualityFeedbackNotification(
    data: CVImportNotificationData,
    config: EmailNotificationConfig,
  ): Promise<void> {
    const qualityAnalysis = this.analyzeQuality(data);

    const templateData = {
      candidateName: data.candidateName,
      position: data.position || "Vị trí ứng tuyển",
      qualityScore: data.qualityScore || 60,
      qualityBadge: this.getQualityBadge(data.qualityScore || 60),
      strengths: qualityAnalysis.strengths,
      improvements: qualityAnalysis.improvements,
      recommendations: qualityAnalysis.recommendations,
      guidanceUrl: config.guidanceUrl,
      resubmitUrl: config.resubmitUrl,
      responseTime: data.responseTime || config.responseTimeDefault,
      companyName: config.companyInfo.name,
      contactEmail: config.companyInfo.email,
      contactPhone: config.companyInfo.phone,
    };

    const emailResult = await UnifiedEmailService.sendUnifiedEmail({
      to: data.candidateEmail,
      templateCode: "TEMPLATE_CV_QUALITY_IMPROVEMENT",
      templateData,
      metadata: {
        type: "cv_quality_feedback",
        candidateName: data.candidateName,
        qualityScore: data.qualityScore,
      },
      useSignature: true,
    });

    if (!emailResult.success) {
      console.error(
        "❌ Failed to send quality feedback notification:",
        emailResult.error,
      );
    } else {
      console.log(
        "✅ Quality feedback notification sent to:",
        data.candidateEmail,
      );
    }
  }

  /**
   * Get notification configuration from app_config
   */
  private async getNotificationConfig(): Promise<EmailNotificationConfig> {
    try {
      const [
        sendOnFailure,
        sendOnSuccess,
        sendQualityFeedback,
        qualityThreshold,
        responseTime,
        guidanceUrl,
        resubmitUrl,
        companyName,
        companyEmail,
        companyPhone,
      ] = await Promise.all([
        configService.getConfig("cv_import.email.send_on_failure", true),
        configService.getConfig("cv_import.email.send_on_success", false),
        configService.getConfig("cv_import.email.send_quality_feedback", true),
        configService.getConfig("cv_import.email.quality_threshold", 70),
        configService.getConfig(
          "cv_import.email.response_time_default",
          "3-5 ngày làm việc",
        ),
        configService.getConfig("cv_import.email.guidance_url", "/cv-guidance"),
        configService.getConfig("cv_import.email.resubmit_url", "/apply"),
        configService.getConfig("company.name", "Công ty TNHH Kiên Thành Tín"),
        configService.getConfig("company.email", "hr@kienthanhtin.com"),
        configService.getConfig("company.phone", "028 1234 5678"),
      ]);

      return {
        sendOnFailure: sendOnFailure as boolean,
        sendOnSuccess: sendOnSuccess as boolean,
        sendQualityFeedback: sendQualityFeedback as boolean,
        qualityThreshold: qualityThreshold as number,
        responseTimeDefault: responseTime as string,
        guidanceUrl: guidanceUrl as string,
        resubmitUrl: resubmitUrl as string,
        companyInfo: {
          name: companyName as string,
          email: companyEmail as string,
          phone: companyPhone as string,
        },
      };
    } catch (error) {
      console.warn(
        "⚠️ Failed to load notification config, using defaults:",
        error,
      );
      return this.getDefaultConfig();
    }
  }

  /**
   * Get default configuration if database config fails
   */
  private getDefaultConfig(): EmailNotificationConfig {
    return {
      sendOnFailure: true,
      sendOnSuccess: false,
      sendQualityFeedback: true,
      qualityThreshold: 70,
      responseTimeDefault: "3-5 ngày làm việc",
      guidanceUrl: "/cv-guidance",
      resubmitUrl: "/apply",
      companyInfo: {
        name: "Công ty TNHH Kiên Thành Tín",
        email: "hr@kienthanhtin.com",
        phone: "028 1234 5678",
      },
    };
  }

  /**
   * Analyze CV quality and generate feedback
   */
  private analyzeQuality(data: CVImportNotificationData): {
    strengths: string[];
    improvements: string[];
    recommendations: string[];
  } {
    const strengths: string[] = [];
    const improvements: string[] = [];
    const recommendations: string[] = [];

    const extractedData = data.extractedData;
    const qualityScore = data.qualityScore || 0;

    // Analyze strengths
    if (extractedData?.full_name && extractedData.full_name.length > 5) {
      strengths.push("Tên được trích xuất rõ ràng và đầy đủ");
    }

    if (extractedData?.email && extractedData.email.includes("@")) {
      strengths.push("Email hợp lệ và dễ liên hệ");
    }

    if (extractedData?.phone && extractedData.phone.length >= 10) {
      strengths.push("Số điện thoại đầy đủ");
    }

    if (extractedData?.experience && extractedData.experience.length > 50) {
      strengths.push("Thông tin kinh nghiệm chi tiết");
    }

    if (extractedData?.skills && extractedData.skills.length > 30) {
      strengths.push("Liệt kê kỹ năng rõ ràng");
    }

    // Analyze improvements needed
    if (!extractedData?.email) {
      improvements.push("Thêm email liên hệ");
    }

    if (!extractedData?.phone) {
      improvements.push("Thêm số điện thoại");
    }

    if (!extractedData?.experience || extractedData.experience.length < 50) {
      improvements.push("Mô tả kinh nghiệm chi tiết hơn");
    }

    if (!extractedData?.skills || extractedData.skills.length < 30) {
      improvements.push("Bổ sung thông tin kỹ năng");
    }

    if (!extractedData?.education || extractedData.education.length < 20) {
      improvements.push("Thêm thông tin học vấn");
    }

    // Generate recommendations based on quality score
    if (qualityScore < 50) {
      recommendations.push("Sử dụng template CV chuẩn từ Word/Google Docs");
      recommendations.push("Đảm bảo PDF là text-based, không phải scan");
      recommendations.push("Kiểm tra lại định dạng và cấu trúc CV");
    } else if (qualityScore < 70) {
      recommendations.push("Cải thiện cấu trúc với các section rõ ràng");
      recommendations.push("Sử dụng font chuẩn như Arial hoặc Times New Roman");
      recommendations.push("Thêm chi tiết cho các phần thiếu");
    } else {
      recommendations.push("CV đã khá tốt, có thể bổ sung thêm dự án cụ thể");
      recommendations.push("Tham khảo thêm tips để tối ưu hơn");
    }

    return { strengths, improvements, recommendations };
  }

  /**
   * Get quality badge configuration for display
   */
  private getQualityBadge(score: number): {
    good: boolean;
    fair: boolean;
    poor: boolean;
  } {
    return {
      good: score >= 80,
      fair: score >= 60 && score < 80,
      poor: score < 60,
    };
  }

  /**
   * Summarize experience for email display
   */
  private summarizeExperience(experience?: string): string {
    if (!experience) return "Chưa cập nhật";

    if (experience.length <= 100) return experience;

    // Extract first meaningful sentence or truncate smartly
    const sentences = experience.split(/[.!?]+/);
    const firstSentence = sentences[0]?.trim();

    if (firstSentence && firstSentence.length <= 100) {
      return firstSentence + "...";
    }

    return experience.substring(0, 97) + "...";
  }

  /**
   * Log notification to database for tracking
   */
  private async logNotification(
    data: CVImportNotificationData,
    status: "sent" | "failed",
  ): Promise<void> {
    try {
      const { error } = await supabase.from("email_logs").insert({
        template_code: data.importSuccess
          ? "TEMPLATE_CV_IMPORT_SUCCESS"
          : "TEMPLATE_CV_IMPORT_FAILED",
        recipient_email: data.candidateEmail,
        subject: `CV Import ${data.importSuccess ? "Success" : "Failed"} - ${data.candidateName}`,
        content: `CV import notification for ${data.candidateName} (${data.fileName})`, // Required field
        status: status.toUpperCase(), // Must be SENT/FAILED/PENDING
        sent_at: status === "sent" ? new Date().toISOString() : null,
        application_id: null, // No application for CV import notifications
      });

      if (error) {
        console.error("❌ Failed to log email notification:", error);
      }
    } catch (error) {
      console.error("❌ Error logging notification:", error);
    }
  }

  /**
   * Update notification configuration
   */
  async updateNotificationConfig(
    config: Partial<EmailNotificationConfig>,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const updates: Array<Promise<any>> = [];

        if (config.sendOnFailure !== undefined) {
          updates.push(
            configService.setConfig(
              "cv_import.email.send_on_failure",
              config.sendOnFailure,
            ),
          );
        }

        if (config.sendOnSuccess !== undefined) {
          updates.push(
            configService.setConfig(
              "cv_import.email.send_on_success",
              config.sendOnSuccess,
            ),
          );
        }

        if (config.sendQualityFeedback !== undefined) {
          updates.push(
            configService.setConfig(
              "cv_import.email.send_quality_feedback",
              config.sendQualityFeedback,
            ),
          );
        }

        if (config.qualityThreshold !== undefined) {
          updates.push(
            configService.setConfig(
              "cv_import.email.quality_threshold",
              config.qualityThreshold,
            ),
          );
        }

        if (config.responseTimeDefault !== undefined) {
          updates.push(
            configService.setConfig(
              "cv_import.email.response_time_default",
              config.responseTimeDefault,
            ),
          );
        }

        await Promise.all(updates);
        return true;
      },
      "updateNotificationConfig",
      { configUpdates: Object.keys(config) },
    );
  }

  /**
   * Test email notification by sending a sample
   */
  async sendTestNotification(
    testEmail: string,
    notificationType: "success" | "failure" | "quality",
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const config = await this.getNotificationConfig();

        const testData: CVImportNotificationData = {
          candidateName: "Nguyễn Văn Test",
          candidateEmail: testEmail,
          fileName: "CV_Test_Sample.pdf",
          position: "Software Developer",
          qualityScore: notificationType === "quality" ? 65 : 85,
          importSuccess: notificationType !== "failure",
          issues:
            notificationType === "failure"
              ? [
                  "File PDF bị lỗi encoding",
                  "Không thể trích xuất thông tin liên hệ",
                ]
              : [],
          warnings: ["Đây là email test"],
          suggestions: ["Đây là thông báo test của hệ thống"],
          responseTime: "1-2 ngày (test)",
        };

        if (notificationType === "failure") {
          await this.sendFailureNotification(testData, config);
        } else if (notificationType === "success") {
          await this.sendSuccessNotification(testData, config);
        } else {
          await this.sendQualityFeedbackNotification(testData, config);
        }

        return true;
      },
      "sendTestNotification",
      { testEmail, notificationType },
    );
  }
}

export const cvImportEmailNotificationService =
  new CVImportEmailNotificationService();
export default cvImportEmailNotificationService;
