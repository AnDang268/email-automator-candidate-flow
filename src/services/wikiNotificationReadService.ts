/**
 * 🔔 Wiki Notification Read Tracking Service
 *
 * Tracks which notifications users have clicked/read on a per-device basis
 * - Supports both authenticated and anonymous users
 * - Uses device fingerprint for anonymous tracking
 * - Separate from post views (which track full content reads)
 */

import { BaseService, ServiceResult } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";
import { generateDeviceFingerprint } from "@/utils/deviceDetection";

export interface NotificationRead {
  id: string;
  post_id: string;
  user_id: string | null;
  device_fingerprint: string;
  ip_address: string | null;
  read_at: string;
}

export class WikiNotificationReadService extends BaseService {
  private static instance: WikiNotificationReadService;

  constructor() {
    super("WikiNotificationReadService");
  }

  static getInstance(): WikiNotificationReadService {
    if (!WikiNotificationReadService.instance) {
      WikiNotificationReadService.instance = new WikiNotificationReadService();
    }
    return WikiNotificationReadService.instance;
  }

  /**
   * Mark a notification as read (clicked from bell dropdown)
   * Supports both authenticated and anonymous users
   * Uses direct database table insert
   */
  async markAsRead(
    postId: string,
    deviceFingerprint?: string,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();

        // Check if already read to avoid 409 Conflict console errors
        const isReadResult = await this.isNotificationRead(postId, fingerprint);
        if (isReadResult.success && isReadResult.data) {
          return true;
        }

        const { data: user } = await supabase.auth.getUser();

        // Direct table insert
        const { error } = await supabase
          .from("wiki_notification_reads")
          .insert({
            post_id: postId,
            user_id: user?.user?.id || null,
            device_fingerprint: user?.user ? null : fingerprint,
            ip_address: null,
          });

        // Ignore duplicate key errors (redundant check but safe)
        if (error) {
          // Check for Postgres unique violation code (23505) or status 409
          if (
            error.code === "23505" ||
            error.message?.includes("duplicate key") ||
            error.code === "409" ||
            (error as any).status === 409
          ) {
            return true;
          }

          logger.error(
            "Failed to mark notification as read",
            "WikiNotificationReadService",
            {
              error: error.message,
              code: error.code,
              postId,
              fingerprint,
            },
          );
          throw error;
        }

        logger.info(
          "Notification marked as read",
          "WikiNotificationReadService",
          {
            postId,
            fingerprint,
            userId: user?.user?.id || "anonymous",
          },
        );

        return true;
      },
      "markAsRead",
      { postId },
    );
  }

  /**
   * Mark multiple notifications as read
   */
  async markMultipleAsRead(
    postIds: string[],
    deviceFingerprint?: string,
  ): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        let successCount = 0;

        for (const postId of postIds) {
          try {
            const { error } = await supabase.rpc("mark_notification_read", {
              p_post_id: postId,
              p_device_fingerprint: fingerprint,
            });

            if (!error) successCount++;
          } catch (err) {
            logger.error(
              "Failed to mark notification as read",
              "WikiNotificationReadService",
              {
                postId,
                error: err,
              },
            );
          }
        }

        logger.info(
          "Multiple notifications marked as read",
          "WikiNotificationReadService",
          {
            total: postIds.length,
            success: successCount,
          },
        );

        return successCount;
      },
      "markMultipleAsRead",
      { count: postIds.length },
    );
  }

  /**
   * Get list of unread notification post IDs for current device
   * Queries database to get all public posts, then filters out read posts
   */
  async getUnreadPostIds(
    deviceFingerprint?: string,
  ): Promise<ServiceResult<string[]>> {
    return this.execute(async () => {
      const fingerprint = deviceFingerprint || generateDeviceFingerprint();
      const { data: user } = await supabase.auth.getUser();

      // Get all public posts
      const { data: posts, error: postsError } = await supabase
        .from("company_wiki_posts")
        .select("id")
        .eq("is_public", true)
        .not("published_at", "is", null)
        .or("expiry_date.is.null,expiry_date.gt." + new Date().toISOString())
        .order("published_at", { ascending: false });

      if (postsError) throw postsError;

      const allPostIds = posts?.map((p) => p.id) || [];

      // Get read post IDs from database
      const readQuery = supabase
        .from("wiki_notification_reads")
        .select("post_id");

      if (user?.user) {
        readQuery.eq("user_id", user.user.id);
      } else {
        readQuery.eq("device_fingerprint", fingerprint).is("user_id", null);
      }

      const { data: readData, error: readError } = await readQuery;

      if (readError) {
        logger.error(
          "Failed to query notification reads",
          "WikiNotificationReadService",
          {
            error: readError.message,
            fingerprint,
          },
        );
        throw readError;
      }

      const readPostIds = readData?.map((r) => r.post_id) || [];

      // Return posts NOT in read list
      const unreadIds = allPostIds.filter((id) => !readPostIds.includes(id));

      logger.info(
        "Fetched unread notification IDs",
        "WikiNotificationReadService",
        {
          total: allPostIds.length,
          unread: unreadIds.length,
          read: readPostIds.length,
        },
      );

      return unreadIds;
    }, "getUnreadPostIds");
  }

  /**
   * Get count of unread notifications for current device
   */
  async getUnreadCount(
    deviceFingerprint?: string,
  ): Promise<ServiceResult<number>> {
    return this.execute(async () => {
      const unreadIdsResult = await this.getUnreadPostIds(deviceFingerprint);

      if (!unreadIdsResult.success) {
        throw new Error(unreadIdsResult.error || "Failed to get unread IDs");
      }

      return unreadIdsResult.data?.length || 0;
    }, "getUnreadCount");
  }

  /**
   * Unmark a notification as read (mark as unread)
   * Allows user to re-add notification to unread list
   */
  async unmarkAsRead(
    postId: string,
    deviceFingerprint?: string,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        let query = supabase
          .from("wiki_notification_reads")
          .delete()
          .eq("post_id", postId);

        if (user?.user) {
          query = query.eq("user_id", user.user.id);
        } else {
          query = query
            .eq("device_fingerprint", fingerprint)
            .is("user_id", null);
        }

        const { error } = await query;

        if (error) {
          logger.error(
            "Failed to unmark notification",
            "WikiNotificationReadService",
            {
              error: error.message,
              postId,
              fingerprint,
            },
          );
          throw error;
        }

        logger.info(
          "Notification unmarked (set as unread)",
          "WikiNotificationReadService",
          {
            postId,
            fingerprint,
            userId: user?.user?.id || "anonymous",
          },
        );

        return true;
      },
      "unmarkAsRead",
      { postId },
    );
  }

  /**
   * Clear all notification reads for current device
   * Used by "Xóa lịch sử" button
   */
  async clearAllReads(
    deviceFingerprint?: string,
  ): Promise<ServiceResult<number>> {
    return this.execute(async () => {
      const fingerprint = deviceFingerprint || generateDeviceFingerprint();
      const { data: user } = await supabase.auth.getUser();

      let query = supabase.from("wiki_notification_reads").delete();

      if (user?.user) {
        // Authenticated user: delete by user_id
        query = query.eq("user_id", user.user.id);
      } else {
        // Anonymous: delete by device fingerprint
        query = query.eq("device_fingerprint", fingerprint).is("user_id", null);
      }

      const { error, count } = await query;

      if (error) throw error;

      logger.info(
        "All notification reads cleared",
        "WikiNotificationReadService",
        {
          fingerprint,
          count: count || 0,
        },
      );

      return count || 0;
    }, "clearAllReads");
  }

  /**
   * Check if specific post notification has been read on this device
   */
  async isNotificationRead(
    postId: string,
    deviceFingerprint?: string,
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        let query = supabase
          .from("wiki_notification_reads")
          .select("id", { count: "exact", head: true })
          .eq("post_id", postId);

        if (user?.user) {
          query = query.eq("user_id", user.user.id);
        } else {
          query = query
            .eq("device_fingerprint", fingerprint)
            .is("user_id", null);
        }

        const { count, error } = await query;

        if (error) throw error;

        return (count || 0) > 0;
      },
      "isNotificationRead",
      { postId },
    );
  }

  /**
   * Get all read post IDs for current device (for filtering)
   */
  async getReadPostIds(
    deviceFingerprint?: string,
  ): Promise<ServiceResult<string[]>> {
    return this.execute(async () => {
      const fingerprint = deviceFingerprint || generateDeviceFingerprint();
      const { data: user } = await supabase.auth.getUser();

      let query = supabase.from("wiki_notification_reads").select("post_id");

      if (user?.user) {
        query = query.eq("user_id", user.user.id);
      } else {
        query = query.eq("device_fingerprint", fingerprint).is("user_id", null);
      }

      const { data, error } = await query;

      if (error) throw error;

      return data?.map((r: { post_id: string }) => r.post_id) || [];
    }, "getReadPostIds");
  }

  /**
   * Get read statistics for analytics
   */
  async getReadStats(deviceFingerprint?: string): Promise<
    ServiceResult<{
      totalReads: number;
      readsToday: number;
      readsThisWeek: number;
    }>
  > {
    return this.execute(async () => {
      const fingerprint = deviceFingerprint || generateDeviceFingerprint();
      const { data: user } = await supabase.auth.getUser();

      const now = new Date();
      const todayStart = new Date(now.setHours(0, 0, 0, 0)).toISOString();
      const weekStart = new Date(now.setDate(now.getDate() - 7)).toISOString();

      let baseQuery = supabase.from("wiki_notification_reads");

      if (user?.user) {
        baseQuery = baseQuery.eq("user_id", user.user.id);
      } else {
        baseQuery = baseQuery
          .eq("device_fingerprint", fingerprint)
          .is("user_id", null);
      }

      const [totalResult, todayResult, weekResult] = await Promise.all([
        baseQuery.select("id", { count: "exact", head: true }),
        baseQuery
          .select("id", { count: "exact", head: true })
          .gte("read_at", todayStart),
        baseQuery
          .select("id", { count: "exact", head: true })
          .gte("read_at", weekStart),
      ]);

      return {
        totalReads: totalResult.count || 0,
        readsToday: todayResult.count || 0,
        readsThisWeek: weekResult.count || 0,
      };
    }, "getReadStats");
  }
}

// Export singleton instance
export const wikiNotificationReadService =
  WikiNotificationReadService.getInstance();
