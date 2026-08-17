/**
 * Scheduled Email Worker Service
 *
 * Background worker that processes scheduled emails from notification_queue
 * and sends them when their scheduled time has arrived.
 */

import { supabase } from "@/integrations/supabase/client";
import { UnifiedEmailService } from "./unifiedEmailService";
import { ScheduledEmail } from "./scheduledEmailService";
import { EmailFormatConverter } from "@/utils/emailFormatConverter";

export interface WorkerConfig {
  enabled: boolean;
  checkIntervalMinutes: number;
  batchSize: number;
  maxRetriesPerEmail: number;
  retryDelayMinutes: number;
}

export interface WorkerStats {
  isRunning: boolean;
  lastRunTime: string | null;
  nextRunTime: string | null;
  emailsProcessedToday: number;
  emailsSentToday: number;
  emailsFailedToday: number;
  totalEmailsInQueue: number;
  pendingEmails: number;
}

export interface WorkerLog {
  timestamp: string;
  level: "info" | "success" | "error" | "warning";
  message: string;
  details?: any;
}

class ScheduledEmailWorkerService {
  private intervalId: NodeJS.Timeout | null = null;
  private isProcessing = false;
  private logs: WorkerLog[] = [];
  private realtimeChannel: any = null;
  private scheduledTimeouts: Map<string, NodeJS.Timeout> = new Map(); // Track individual email timeouts

  private config: WorkerConfig = {
    enabled: true, // Enable by default for automatic email sending
    checkIntervalMinutes: 5, // Backup polling every 5 minutes (event-driven is primary)
    batchSize: 10,
    maxRetriesPerEmail: 3,
    retryDelayMinutes: 30,
  };

  private stats: WorkerStats = {
    isRunning: false,
    lastRunTime: null,
    nextRunTime: null,
    emailsProcessedToday: 0,
    emailsSentToday: 0,
    emailsFailedToday: 0,
    totalEmailsInQueue: 0,
    pendingEmails: 0,
  };

  /**
   * Initialize worker with config from localStorage
   */
  constructor() {
    this.loadConfig();
    this.loadStats();
  }

  /**
   * Load configuration from localStorage
   */
  private loadConfig(): void {
    try {
      const savedConfig = localStorage.getItem("scheduledEmailWorkerConfig");
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
        this.log("info", "Worker config loaded", this.config);
      }
    } catch (error) {
      this.log("error", "Failed to load worker config", error);
    }
  }

  /**
   * Save configuration to localStorage
   */
  private saveConfig(): void {
    try {
      localStorage.setItem(
        "scheduledEmailWorkerConfig",
        JSON.stringify(this.config),
      );
      this.log("info", "Worker config saved", this.config);
    } catch (error) {
      this.log("error", "Failed to save worker config", error);
    }
  }

  /**
   * Load stats from localStorage
   */
  private loadStats(): void {
    try {
      const savedStats = localStorage.getItem("scheduledEmailWorkerStats");
      if (savedStats) {
        this.stats = { ...this.stats, ...JSON.parse(savedStats) };
      }
    } catch (error) {
      this.log("error", "Failed to load worker stats", error);
    }
  }

  /**
   * Save stats to localStorage
   */
  private saveStats(): void {
    try {
      localStorage.setItem(
        "scheduledEmailWorkerStats",
        JSON.stringify(this.stats),
      );
    } catch (error) {
      this.log("error", "Failed to save worker stats", error);
    }
  }

  /**
   * Add log entry
   */
  private log(
    level: "info" | "success" | "error" | "warning",
    message: string,
    details?: any,
  ): void {
    const logEntry: WorkerLog = {
      timestamp: new Date().toISOString(),
      level,
      message,
      details,
    };
    this.logs.unshift(logEntry); // Add to beginning

    // Keep only last 100 logs
    if (this.logs.length > 100) {
      this.logs = this.logs.slice(0, 100);
    }

    // Console log for debugging
    const logMethod =
      level === "error"
        ? console.error
        : level === "warning"
          ? console.warn
          : console.log;
    logMethod(`[ScheduledEmailWorker] ${message}`, details || "");
  }

  /**
   * Get current configuration
   */
  getConfig(): WorkerConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<WorkerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.saveConfig();
    this.log("info", "Worker config updated", newConfig);

    // Restart worker if enabled status changed
    if (newConfig.enabled !== undefined) {
      if (newConfig.enabled) {
        this.start();
      } else {
        this.stop();
      }
    } else if (
      this.config.enabled &&
      newConfig.checkIntervalMinutes !== undefined
    ) {
      // Restart with new interval if running
      this.stop();
      this.start();
    }
  }

  /**
   * Get current stats
   */
  async getStats(): Promise<WorkerStats> {
    // Update queue stats
    await this.updateQueueStats();
    return { ...this.stats };
  }

  /**
   * Update queue statistics
   */
  private async updateQueueStats(): Promise<void> {
    try {
      const [totalResult, pendingResult] = await Promise.allSettled([
        supabase
          .from("notification_queue")
          .select("*", { count: "exact", head: true })
          .or("notification_type.eq.SCHEDULED_CANDIDATE_EMAIL,entity_type.eq.calendar_event"),
        supabase
          .from("notification_queue")
          .select("*", { count: "exact", head: true })
          .eq("status", "PENDING")
          .or("notification_type.eq.SCHEDULED_CANDIDATE_EMAIL,entity_type.eq.calendar_event"),
      ]);

      const total =
        totalResult.status === "fulfilled" ? totalResult.value.count : 0;
      const pending =
        pendingResult.status === "fulfilled" ? pendingResult.value.count : 0;

      this.stats.totalEmailsInQueue = total || 0;
      this.stats.pendingEmails = pending || 0;
      this.saveStats();
    } catch (error) {
      this.log("error", "Failed to update queue stats", error);
    }
  }

  /**
   * Get recent logs
   */
  getLogs(limit: number = 50): WorkerLog[] {
    return this.logs.slice(0, limit);
  }

  /**
   * Clear all logs
   */
  clearLogs(): void {
    this.logs = [];
    this.log("info", "Logs cleared");
  }

  /**
   * Start the worker with event-driven + polling hybrid
   */
  start(): void {
    if (this.intervalId) {
      this.log("warning", "Worker already running");
      return;
    }

    if (!this.config.enabled) {
      this.log("warning", "Worker is disabled in config");
      return;
    }

    this.stats.isRunning = true;
    this.log(
      "info",
      "🚀 Starting hybrid worker: Event-driven + Backup polling",
    );

    // 1. Subscribe to realtime changes for instant scheduling
    this.subscribeToRealtimeChanges();

    // 2. Schedule all existing pending emails with precise setTimeout
    this.scheduleExistingEmails();

    // 3. Run immediate check
    this.processScheduledEmails();

    // 4. Backup polling (every 5 min) - only catches missed emails
    this.intervalId = setInterval(
      () => {
        this.log("info", "Running backup polling check...");
        this.processScheduledEmails();
      },
      this.config.checkIntervalMinutes * 60 * 1000,
    );

    this.updateNextRunTime();
    this.saveStats();
  }

  /**
   * Subscribe to realtime database changes for instant email scheduling
   */
  private subscribeToRealtimeChanges(): void {
    try {
      this.log("info", "📡 Subscribing to realtime email notifications...");

      // Subscribe to INSERT events on notification_queue
      this.realtimeChannel = supabase
        .channel("scheduled-emails")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notification_queue",
          },
          (payload) => {
            const newItem = payload.new as any;
            if (
              newItem.notification_type === "SCHEDULED_CANDIDATE_EMAIL" ||
              newItem.entity_type === "calendar_event"
            ) {
              this.log(
                "success",
                "📨 New email detected via realtime!",
                payload.new,
              );
              this.scheduleEmailWithTimeout(payload.new as any);
            }
          },
        )
        .subscribe((status, err) => {
          if (status === "SUBSCRIBED") {
            this.log("success", "✅ Realtime subscription active");
          } else if (status === "CHANNEL_ERROR") {
            this.log(
              "warning",
              "❌ Realtime subscription failed - using polling fallback",
              err,
            );
            this.log(
              "info",
              "💡 To enable Realtime: Check Supabase Dashboard > Database > Replication",
            );
          } else if (status === "TIMED_OUT") {
            this.log(
              "warning",
              "⏱️ Realtime subscription timed out - using polling fallback",
            );
          } else if (status === "CLOSED") {
            this.log("info", "Realtime channel closed");
          }
        });
    } catch (error) {
      this.log(
        "warning",
        "Failed to subscribe to realtime - using polling fallback",
        error,
      );
    }
  }

  /**
   * Schedule existing pending emails with precise setTimeout
   */
  private async scheduleExistingEmails(): Promise<void> {
    try {
      const { data: pendingEmails } = await supabase
          .from("notification_queue")
          .select("*")
          .eq("status", "PENDING")
          .or("notification_type.eq.SCHEDULED_CANDIDATE_EMAIL,entity_type.eq.calendar_event")
          .order("scheduled_send_time", { ascending: true });

      if (pendingEmails && pendingEmails.length > 0) {
        this.log(
          "info",
          `📋 Scheduling ${pendingEmails.length} existing emails with precise timing`,
        );

        for (const email of pendingEmails) {
          this.scheduleEmailWithTimeout(email as any);
        }
      }
    } catch (error) {
      this.log("error", "Failed to schedule existing emails", error);
    }
  }

  /**
   * Schedule a single email with precise setTimeout
   */
  private scheduleEmailWithTimeout(email: ScheduledEmail): void {
    try {
      const scheduledTime = new Date(email.scheduled_send_time).getTime();
      const now = Date.now();
      const delay = scheduledTime - now;

      // Clear existing timeout if any
      if (this.scheduledTimeouts.has(email.id)) {
        clearTimeout(this.scheduledTimeouts.get(email.id)!);
      }

      if (delay <= 0) {
        // Email is overdue, send immediately
        this.log(
          "info",
          `⚡ Email ${email.id} is overdue, sending immediately`,
        );
        this.sendScheduledEmail(email);
      } else if (delay > 2147483647) {
        // setTimeout max is ~24.8 days, skip if too far in future
        this.log(
          "warning",
          `⏰ Email ${email.id} scheduled too far in future, will be caught by polling`,
        );
      } else {
        // Schedule with precise setTimeout
        this.log(
          "success",
          `⏰ Email ${email.id} scheduled to send in ${Math.round(delay / 1000)}s at ${email.scheduled_send_time}`,
        );

        const timeoutId = setTimeout(() => {
          this.log("info", `📧 Sending email ${email.id} at scheduled time!`);
          this.sendScheduledEmail(email);
          this.scheduledTimeouts.delete(email.id);
        }, delay);

        this.scheduledTimeouts.set(email.id, timeoutId);
      }
    } catch (error) {
      this.log(
        "error",
        `Failed to schedule timeout for email ${email.id}`,
        error,
      );
    }
  }

  /**
   * Stop the worker
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Unsubscribe from realtime
    if (this.realtimeChannel) {
      supabase.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
      this.log("info", "📡 Realtime subscription removed");
    }

    // Clear all scheduled timeouts
    for (const [emailId, timeoutId] of this.scheduledTimeouts.entries()) {
      clearTimeout(timeoutId);
      this.log("info", `⏰ Cleared timeout for email ${emailId}`);
    }
    this.scheduledTimeouts.clear();

    this.stats.isRunning = false;
    this.stats.nextRunTime = null;
    this.log(
      "info",
      "⏹️ Worker stopped (polling + realtime + timeouts cleared)",
    );
    this.saveStats();
  }

  /**
   * Update next run time
   */
  private updateNextRunTime(): void {
    if (this.intervalId) {
      const nextRun = new Date();
      nextRun.setMinutes(
        nextRun.getMinutes() + this.config.checkIntervalMinutes,
      );
      this.stats.nextRunTime = nextRun.toISOString();
    }
  }

  /**
   * Process scheduled emails (main worker logic)
   */
  async processScheduledEmails(): Promise<void> {
    if (this.isProcessing) {
      this.log(
        "warning",
        "Previous processing still running, skipping this cycle",
      );
      return;
    }

    this.isProcessing = true;
    this.stats.lastRunTime = new Date().toISOString();
    this.updateNextRunTime();
    this.log("info", "Starting scheduled email processing...");

    try {
      // Get emails that are due to be sent with error handling
      const result = await supabase
        .from("notification_queue")
        .select("*")
        .eq("status", "PENDING")
        .lte("scheduled_send_time", new Date().toISOString())
        .or("notification_type.eq.SCHEDULED_CANDIDATE_EMAIL,entity_type.eq.calendar_event")
        .order("priority", { ascending: true })
        .order("scheduled_send_time", { ascending: true })
        .limit(this.config.batchSize);

      if (result.error) {
        this.log("error", "Failed to query due emails", result.error);
        throw result.error;
      }

      // Filter by retry count in-memory to prevent duplicate .or() query syntax error
      const dueEmails = (result.data || []).filter((email: any) => 
        email.retry_count === null || 
        email.retry_count === undefined || 
        email.retry_count < this.config.maxRetriesPerEmail
      );

      if (dueEmails.length === 0) {
        this.log("info", "No emails due to be sent");
        this.isProcessing = false;
        return;
      }

      this.log("info", `Found ${dueEmails.length} emails to process`);

      // Process each email
      let successCount = 0;
      let failureCount = 0;

      for (const email of dueEmails as ScheduledEmail[]) {
        try {
          await this.sendScheduledEmail(email);
          successCount++;
          this.stats.emailsSentToday++;
        } catch (error) {
          failureCount++;
          this.stats.emailsFailedToday++;
          this.log(
            "error",
            `Failed to send email to ${email.recipient_email}`,
            error,
          );
        }
        this.stats.emailsProcessedToday++;
      }

      this.log(
        "success",
        `Processed ${dueEmails.length} emails: ${successCount} sent, ${failureCount} failed`,
      );
      this.saveStats();
    } catch (error) {
      this.log("error", "Error processing scheduled emails", error);
    } finally {
      this.isProcessing = false;
      await this.updateQueueStats();
    }
  }

  /**
   * Send a single scheduled email
   */
  private async sendScheduledEmail(
    scheduledEmail: ScheduledEmail,
  ): Promise<void> {
    try {
      this.log("info", `Sending email to ${scheduledEmail.recipient_email}`, {
        template: scheduledEmail.template_code,
        subject: scheduledEmail.subject,
        scheduled_time: scheduledEmail.scheduled_send_time,
      });

      // Generate iCalendar invitation if it is a calendar event
      let attachments = undefined;
      if (scheduledEmail.entity_type === "calendar_event" && scheduledEmail.entity_id) {
        try {
          const { data: event } = await supabase
            .from("calendar_events")
            .select("*")
            .eq("id", scheduledEmail.entity_id)
            .single();

          if (event) {
            const formatIcsDate = (dateStr: string, timeStr?: string) => {
              const cleanDate = dateStr.replace(/-/g, "");
              if (timeStr) {
                const cleanTime = timeStr.replace(/:/g, "") + "00";
                return `${cleanDate}T${cleanTime}`;
              }
              return cleanDate;
            };

            const dtstart = formatIcsDate(event.start_date, event.start_time);
            const dtend = formatIcsDate(event.end_date || event.start_date, event.end_time || event.start_time);
            const dtstamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
            
            const icsLines = [
              "BEGIN:VCALENDAR",
              "VERSION:2.0",
              "PRODID:-//Kien Thanh Tin//Calendar Invites//EN",
              "CALSCALE:GREGORIAN",
              "METHOD:REQUEST",
              "BEGIN:VEVENT",
              `UID:${event.id}`,
              `DTSTAMP:${dtstamp}`,
              `DTSTART:${dtstart}`,
              `DTEND:${dtend}`,
              `SUMMARY:${event.title || "Sự kiện"}`,
              `DESCRIPTION:${(event.description || "").replace(/\n/g, "\\n")}`,
            ];

            if (event.location) {
              icsLines.push(`LOCATION:${event.location}`);
            }

            if (event.meeting_link) {
              icsLines.push(`URL:${event.meeting_link}`);
            }

            icsLines.push("END:VEVENT");
            icsLines.push("END:VCALENDAR");

            const icsContent = icsLines.join("\r\n");
            const base64Content = btoa(unescape(encodeURIComponent(icsContent)));
            
            attachments = [
              {
                filename: "invite.ics",
                content: base64Content,
                contentType: "text/calendar; method=REQUEST; name=\"invite.ics\"",
              },
            ];
            
            this.log("info", "Created .ics iCalendar attachment for invite");
          }
        } catch (icsError) {
          console.error("❌ Failed to generate iCalendar invitation:", icsError);
        }
      }

      // Send email using UnifiedEmailService (templated or raw)
      let result;
      if (scheduledEmail.entity_type === "calendar_event") {
        // Calendar events always send the pre-generated direct HTML body without signatures or template wrapping
        this.log("info", "Sending calendar event directly as rich HTML...");
        result = await UnifiedEmailService.sendEmail({
          to: scheduledEmail.recipient_email,
          subject: scheduledEmail.subject || "Thông báo sự kiện",
          htmlContent: scheduledEmail.body_html || "",
          textContent: scheduledEmail.body_text || scheduledEmail.subject || "Thông báo sự kiện",
          senderEmail: scheduledEmail.sender_email || undefined,
          attachments,
        });
      } else if (scheduledEmail.template_code) {
        result = await UnifiedEmailService.sendUnifiedEmail({
          to: scheduledEmail.recipient_email,
          candidateName: scheduledEmail.recipient_name,
          templateCode: scheduledEmail.template_code,
          senderEmail: scheduledEmail.sender_email || undefined,
          attachments,
          variables: scheduledEmail.template_variables || {},
        });
      } else {
        try {
          const plaintext = EmailFormatConverter.htmlToPlaintext(scheduledEmail.body_html || "");
          result = await UnifiedEmailService.sendUnifiedEmail({
            to: scheduledEmail.recipient_email,
            candidateName: scheduledEmail.recipient_name || "Nhân viên",
            templateCode: "TEMPLATE_CUSTOM_NOTIFICATION",
            senderEmail: scheduledEmail.sender_email || undefined,
            attachments,
            variables: {
              subject: scheduledEmail.subject || "Thông báo sự kiện",
              content: plaintext || scheduledEmail.subject || "Thông báo sự kiện",
              ...(scheduledEmail.template_variables || {})
            }
          });

          if (!result.success) {
            console.warn("⚠️ Custom template send failed, falling back to raw email...");
            throw new Error(result.message || "Template processing failed");
          }
        } catch (templateError) {
          result = await UnifiedEmailService.sendEmail({
            to: scheduledEmail.recipient_email,
            subject: scheduledEmail.subject || "Thông báo sự kiện",
            htmlContent: scheduledEmail.body_html || "",
            textContent: scheduledEmail.body_text || scheduledEmail.subject || "Thông báo sự kiện",
            senderEmail: scheduledEmail.sender_email || undefined,
            attachments,
          });
        }
      }

      if (result.success) {
        // Mark as sent
        await supabase
          .from("notification_queue")
          .update({
            status: "SENT",
            sent_at: new Date().toISOString(),
          })
          .eq("id", scheduledEmail.id);

        this.log(
          "success",
          `Email sent successfully to ${scheduledEmail.recipient_email}`,
        );
      } else {
        throw new Error(result.message || "Unknown error sending email");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Increment retry count
      const newRetryCount = (scheduledEmail.retry_count || 0) + 1;
      const updateData: any = {
        retry_count: newRetryCount,
        error_message: errorMessage,
      };

      // If max retries reached, mark as failed
      if (newRetryCount >= this.config.maxRetriesPerEmail) {
        updateData.status = "FAILED";
        this.log(
          "error",
          `Email failed after ${newRetryCount} retries: ${scheduledEmail.recipient_email}`,
        );
      } else {
        // Schedule retry
        const retryTime = new Date();
        retryTime.setMinutes(
          retryTime.getMinutes() + this.config.retryDelayMinutes,
        );
        updateData.scheduled_send_time = retryTime.toISOString();
        this.log(
          "warning",
          `Email retry scheduled for ${scheduledEmail.recipient_email} (attempt ${newRetryCount + 1})`,
        );
      }

      await supabase
        .from("notification_queue")
        .update(updateData)
        .eq("id", scheduledEmail.id);

      throw error;
    }
  }

  /**
   * Manually trigger processing (for testing)
   */
  async runManually(): Promise<void> {
    this.log("info", "Manual processing triggered");
    await this.processScheduledEmails();
  }

  /**
   * Reset today's stats
   */
  resetDailyStats(): void {
    this.stats.emailsProcessedToday = 0;
    this.stats.emailsSentToday = 0;
    this.stats.emailsFailedToday = 0;
    this.saveStats();
    this.log("info", "Daily stats reset");
  }
}

// Export singleton instance
export const scheduledEmailWorker = new ScheduledEmailWorkerService();
