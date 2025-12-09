/**
 * Scheduled Email Worker Service
 *
 * Background worker that processes scheduled emails from notification_queue
 * and sends them when their scheduled time has arrived.
 */

import { supabase } from "@/integrations/supabase/client";
import { UnifiedEmailService } from "./unifiedEmailService";
import { ScheduledEmail } from "./scheduledEmailService";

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
  level: 'info' | 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

class ScheduledEmailWorkerService {
  private intervalId: NodeJS.Timeout | null = null;
  private isProcessing = false;
  private logs: WorkerLog[] = [];
  private config: WorkerConfig = {
    enabled: true, // Enable by default for automatic email sending
    checkIntervalMinutes: 1, // Check every 1 minute for better precision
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
      const savedConfig = localStorage.getItem('scheduledEmailWorkerConfig');
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
        this.log('info', 'Worker config loaded', this.config);
      }
    } catch (error) {
      this.log('error', 'Failed to load worker config', error);
    }
  }

  /**
   * Save configuration to localStorage
   */
  private saveConfig(): void {
    try {
      localStorage.setItem('scheduledEmailWorkerConfig', JSON.stringify(this.config));
      this.log('info', 'Worker config saved', this.config);
    } catch (error) {
      this.log('error', 'Failed to save worker config', error);
    }
  }

  /**
   * Load stats from localStorage
   */
  private loadStats(): void {
    try {
      const savedStats = localStorage.getItem('scheduledEmailWorkerStats');
      if (savedStats) {
        this.stats = { ...this.stats, ...JSON.parse(savedStats) };
      }
    } catch (error) {
      this.log('error', 'Failed to load worker stats', error);
    }
  }

  /**
   * Save stats to localStorage
   */
  private saveStats(): void {
    try {
      localStorage.setItem('scheduledEmailWorkerStats', JSON.stringify(this.stats));
    } catch (error) {
      this.log('error', 'Failed to save worker stats', error);
    }
  }

  /**
   * Add log entry
   */
  private log(level: 'info' | 'success' | 'error' | 'warning', message: string, details?: any): void {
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
    const logMethod = level === 'error' ? console.error : level === 'warning' ? console.warn : console.log;
    logMethod(`[ScheduledEmailWorker] ${message}`, details || '');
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
    this.log('info', 'Worker config updated', newConfig);

    // Restart worker if enabled status changed
    if (newConfig.enabled !== undefined) {
      if (newConfig.enabled) {
        this.start();
      } else {
        this.stop();
      }
    } else if (this.config.enabled && newConfig.checkIntervalMinutes !== undefined) {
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
          .from('notification_queue')
          .select('*', { count: 'exact', head: true })
          .eq('notification_type', 'SCHEDULED_CANDIDATE_EMAIL'),
        supabase
          .from('notification_queue')
          .select('*', { count: 'exact', head: true })
          .eq('notification_type', 'SCHEDULED_CANDIDATE_EMAIL')
          .eq('status', 'PENDING')
      ]);

      const total = totalResult.status === 'fulfilled' ? totalResult.value.count : 0;
      const pending = pendingResult.status === 'fulfilled' ? pendingResult.value.count : 0;

      this.stats.totalEmailsInQueue = total || 0;
      this.stats.pendingEmails = pending || 0;
      this.saveStats();
    } catch (error) {
      this.log('error', 'Failed to update queue stats', error);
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
    this.log('info', 'Logs cleared');
  }

  /**
   * Start the worker
   */
  start(): void {
    if (this.intervalId) {
      this.log('warning', 'Worker already running');
      return;
    }

    if (!this.config.enabled) {
      this.log('warning', 'Worker is disabled in config');
      return;
    }

    this.stats.isRunning = true;
    this.log('info', `Worker started with ${this.config.checkIntervalMinutes} minute interval`);

    // Run immediately on start
    this.processScheduledEmails();

    // Then run at intervals
    this.intervalId = setInterval(() => {
      this.processScheduledEmails();
    }, this.config.checkIntervalMinutes * 60 * 1000);

    this.updateNextRunTime();
    this.saveStats();
  }

  /**
   * Stop the worker
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.stats.isRunning = false;
      this.stats.nextRunTime = null;
      this.log('info', 'Worker stopped');
      this.saveStats();
    }
  }

  /**
   * Update next run time
   */
  private updateNextRunTime(): void {
    if (this.intervalId) {
      const nextRun = new Date();
      nextRun.setMinutes(nextRun.getMinutes() + this.config.checkIntervalMinutes);
      this.stats.nextRunTime = nextRun.toISOString();
    }
  }

  /**
   * Process scheduled emails (main worker logic)
   */
  async processScheduledEmails(): Promise<void> {
    if (this.isProcessing) {
      this.log('warning', 'Previous processing still running, skipping this cycle');
      return;
    }

    this.isProcessing = true;
    this.stats.lastRunTime = new Date().toISOString();
    this.updateNextRunTime();
    this.log('info', 'Starting scheduled email processing...');

    try {
      // Get emails that are due to be sent with error handling
      const result = await supabase
        .from('notification_queue')
        .select('*')
        .eq('notification_type', 'SCHEDULED_CANDIDATE_EMAIL')
        .eq('status', 'PENDING')
        .lte('scheduled_send_time', new Date().toISOString())
        .or(`retry_count.is.null,retry_count.lt.${this.config.maxRetriesPerEmail}`)
        .order('priority', { ascending: true })
        .order('scheduled_send_time', { ascending: true })
        .limit(this.config.batchSize);

      if (result.error) {
        this.log('error', 'Failed to query due emails', result.error);
        throw result.error;
      }

      const dueEmails = result.data || [];

      if (dueEmails.length === 0) {
        this.log('info', 'No emails due to be sent');
        this.isProcessing = false;
        return;
      }

      this.log('info', `Found ${dueEmails.length} emails to process`);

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
          this.log('error', `Failed to send email to ${email.recipient_email}`, error);
        }
        this.stats.emailsProcessedToday++;
      }

      this.log('success', `Processed ${dueEmails.length} emails: ${successCount} sent, ${failureCount} failed`);
      this.saveStats();
    } catch (error) {
      this.log('error', 'Error processing scheduled emails', error);
    } finally {
      this.isProcessing = false;
      await this.updateQueueStats();
    }
  }

  /**
   * Send a single scheduled email
   */
  private async sendScheduledEmail(scheduledEmail: ScheduledEmail): Promise<void> {
    try {
      this.log('info', `Sending email to ${scheduledEmail.recipient_email}`, {
        template: scheduledEmail.template_code,
        scheduled_time: scheduledEmail.scheduled_send_time,
      });

      // Send email using UnifiedEmailService
      const result = await UnifiedEmailService.sendUnifiedEmail({
        to: scheduledEmail.recipient_email,
        candidateName: scheduledEmail.recipient_name,
        templateCode: scheduledEmail.template_code,
        variables: scheduledEmail.template_variables || {},
      });

      if (result.success) {
        // Mark as sent
        await supabase
          .from('notification_queue')
          .update({
            status: 'SENT',
            sent_at: new Date().toISOString(),
          })
          .eq('id', scheduledEmail.id);

        this.log('success', `Email sent successfully to ${scheduledEmail.recipient_email}`);
      } else {
        throw new Error(result.message || 'Unknown error sending email');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Increment retry count
      const newRetryCount = (scheduledEmail.retry_count || 0) + 1;
      const updateData: any = {
        retry_count: newRetryCount,
        error_message: errorMessage,
      };

      // If max retries reached, mark as failed
      if (newRetryCount >= this.config.maxRetriesPerEmail) {
        updateData.status = 'FAILED';
        this.log('error', `Email failed after ${newRetryCount} retries: ${scheduledEmail.recipient_email}`);
      } else {
        // Schedule retry
        const retryTime = new Date();
        retryTime.setMinutes(retryTime.getMinutes() + this.config.retryDelayMinutes);
        updateData.scheduled_send_time = retryTime.toISOString();
        this.log('warning', `Email retry scheduled for ${scheduledEmail.recipient_email} (attempt ${newRetryCount + 1})`);
      }

      await supabase
        .from('notification_queue')
        .update(updateData)
        .eq('id', scheduledEmail.id);

      throw error;
    }
  }

  /**
   * Manually trigger processing (for testing)
   */
  async runManually(): Promise<void> {
    this.log('info', 'Manual processing triggered');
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
    this.log('info', 'Daily stats reset');
  }
}

// Export singleton instance
export const scheduledEmailWorker = new ScheduledEmailWorkerService();
