/**
 * 🔔 Wiki Notification Service
 *
 * Manages in-app notifications for wiki posts
 * - Auto-create notifications when post published
 * - Mark as read/unread
 * - Get notification count
 * - Email integration (via existing email service)
 */

import { BaseService, ServiceResult } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

// Types
export interface WikiNotification {
  id: string;
  user_id: string;
  post_id: string;
  title: string;
  message: string | null;
  notification_type: "new_post" | "updated_post" | "important_announcement";
  is_read: boolean;
  read_at: string | null;
  email_sent: boolean;
  email_sent_at: string | null;
  email_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface WikiNotificationWithPost extends WikiNotification {
  post: {
    slug: string;
    category: string;
    icon_emoji: string;
  };
}

export class WikiNotificationService extends BaseService {
  private static instance: WikiNotificationService;

  constructor() {
    super("WikiNotificationService");
  }

  static getInstance(): WikiNotificationService {
    if (!WikiNotificationService.instance) {
      WikiNotificationService.instance = new WikiNotificationService();
    }
    return WikiNotificationService.instance;
  }

  /**
   * Get all notifications for current user
   */
  async getUserNotifications(
    limit = 50,
    includeRead = true,
  ): Promise<ServiceResult<WikiNotificationWithPost[]>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("wiki_notifications")
          .select(
            `
            *,
            post:company_wiki_posts!wiki_notifications_post_id_fkey (
              slug,
              category,
              icon_emoji
            )
          `,
          )
          .order("created_at", { ascending: false })
          .limit(limit);

        if (!includeRead) {
          query = query.eq("is_read", false);
        }

        const { data, error } = await query;

        if (error) throw error;

        return data as WikiNotificationWithPost[];
      },
      "getUserNotifications",
      { limit, includeRead },
    );
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(): Promise<ServiceResult<number>> {
    return this.execute(async () => {
      const { data, error } = await supabase.rpc(
        "fn_get_unread_wiki_notification_count",
      );

      if (error) throw error;

      return data as number;
    }, "getUnreadCount");
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase.rpc(
          "fn_mark_wiki_notification_read",
          {
            p_notification_id: notificationId,
          },
        );

        if (error) throw error;

        logger.info("Notification marked as read", "WikiNotificationService", {
          notificationId,
        });

        return data as boolean;
      },
      "markAsRead",
      { notificationId },
    );
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<ServiceResult<number>> {
    return this.execute(async () => {
      const { data, error } = await supabase.rpc(
        "fn_mark_all_wiki_notifications_read",
      );

      if (error) throw error;

      logger.info(
        "All notifications marked as read",
        "WikiNotificationService",
        {
          count: data,
        },
      );

      return data as number;
    }, "markAllAsRead");
  }

  /**
   * Delete notification (admin only or own notification)
   */
  async deleteNotification(
    notificationId: string,
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("wiki_notifications")
          .delete()
          .eq("id", notificationId);

        if (error) throw error;

        logger.info("Notification deleted", "WikiNotificationService", {
          notificationId,
        });
      },
      "deleteNotification",
      { notificationId },
    );
  }

  /**
   * Create manual notification (admin only)
   * Used for custom announcements not tied to wiki posts
   */
  async createManualNotification(input: {
    userId?: string; // Omit for broadcast to all users
    postId?: string;
    title: string;
    message?: string;
    type?: "new_post" | "updated_post" | "important_announcement";
  }): Promise<ServiceResult<WikiNotification>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("wiki_notifications")
          .insert({
            user_id: input.userId || null,
            post_id: input.postId || null,
            title: input.title,
            message: input.message || null,
            notification_type: input.type || "new_post",
          })
          .select()
          .single();

        if (error) throw error;

        logger.info("Manual notification created", "WikiNotificationService", {
          title: input.title,
          userId: input.userId || "all",
        });

        return data;
      },
      "createManualNotification",
      { title: input.title },
    );
  }

  /**
   * Send email notifications for wiki post
   * Integrates with existing email service
   */
  async sendEmailNotifications(
    postId: string,
    options?: {
      onlyImportant?: boolean;
      customSubject?: string;
      customBody?: string;
    },
  ): Promise<ServiceResult<{ sent: number; failed: number }>> {
    return this.execute(
      async () => {
        // Get post details
        const { data: post, error: postError } = await supabase
          .from("company_wiki_posts")
          .select("title, summary, slug, is_important")
          .eq("id", postId)
          .single();

        if (postError) throw postError;

        // Get unsent notifications for this post
        const { data: notifications, error: notifError } = await supabase
          .from("wiki_notifications")
          .select("id, user_id")
          .eq("post_id", postId)
          .eq("email_sent", false)
          .not("user_id", "is", null);

        if (notifError) throw notifError;

        if (!notifications || notifications.length === 0) {
          return { sent: 0, failed: 0 };
        }

        // Get user emails
        const userIds = notifications.map(
          (n: { user_id: string }) => n.user_id,
        );
        const { data: users, error: userError } = await supabase
          .from("auth.users")
          .select("id, email")
          .in("id", userIds);

        if (userError) throw userError;

        let sent = 0;
        let failed = 0;

        // Send emails (using existing email infrastructure)
        for (const user of users as { id: string; email: string }[]) {
          try {
            // Import email service dynamically to avoid circular dependency
            const { emailService } = await import("./emailService");

            const subject =
              options?.customSubject ||
              `📢 ${post.is_important ? "[QUAN TRỌNG] " : ""}${post.title}`;

            const body =
              options?.customBody ||
              `
                <h2>${post.title}</h2>
                <p>${post.summary || "Có tài liệu mới trong Wiki công ty"}</p>
                <p>
                  <a href="${window.location.origin}/wiki/${post.slug}" 
                     style="background: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
                    Xem tài liệu
                  </a>
                </p>
              `;

            // Send email via existing email service
            const result = await emailService.sendEmail({
              to: user.email,
              subject,
              html: body,
            });

            if (result.success) {
              // Mark notification as sent
              await supabase
                .from("wiki_notifications")
                .update({
                  email_sent: true,
                  email_sent_at: new Date().toISOString(),
                })
                .eq("post_id", postId)
                .eq("user_id", user.id);

              sent++;
            } else {
              // Log error
              await supabase
                .from("wiki_notifications")
                .update({
                  email_error: result.error || "Unknown error",
                })
                .eq("post_id", postId)
                .eq("user_id", user.id);

              failed++;
            }
          } catch (error) {
            logger.error(
              "Failed to send email notification",
              "WikiNotificationService",
              {
                userId: user.id,
                error,
              },
            );
            failed++;
          }
        }

        logger.info("Email notifications sent", "WikiNotificationService", {
          postId,
          sent,
          failed,
        });

        return { sent, failed };
      },
      "sendEmailNotifications",
      { postId },
    );
  }

  /**
   * Get notification statistics
   */
  async getNotificationStats(): Promise<
    ServiceResult<{
      total: number;
      unread: number;
      readToday: number;
      emailsSent: number;
    }>
  > {
    return this.execute(async () => {
      const userId = (await supabase.auth.getUser()).data.user?.id;

      if (!userId) {
        throw new Error("User not authenticated");
      }

      // Get all stats in parallel
      const [totalResult, unreadResult, readTodayResult, emailsResult] =
        await Promise.all([
          supabase
            .from("wiki_notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId),

          supabase
            .from("wiki_notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("is_read", false),

          supabase
            .from("wiki_notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("is_read", true)
            .gte(
              "read_at",
              new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
            ),

          supabase
            .from("wiki_notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("email_sent", true),
        ]);

      return {
        total: totalResult.count || 0,
        unread: unreadResult.count || 0,
        readToday: readTodayResult.count || 0,
        emailsSent: emailsResult.count || 0,
      };
    }, "getNotificationStats");
  }
}

// Export singleton instance
export const wikiNotificationService = WikiNotificationService.getInstance();
