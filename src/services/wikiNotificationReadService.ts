/**
 * 🔔 Wiki Notification Read Tracking Service
 * 
 * Tracks which notifications users have clicked/read on a per-device basis
 * - Supports both authenticated and anonymous users
 * - Uses device fingerprint for anonymous tracking
 * - Separate from post views (which track full content reads)
 */

import { BaseService, ServiceResult } from './core/BaseService';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { generateDeviceFingerprint } from '@/utils/deviceDetection';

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
    super('WikiNotificationReadService');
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
   * Fallback: Uses localStorage if database not available
   */
  async markAsRead(
    postId: string,
    deviceFingerprint?: string
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        try {
          // Try direct table insert (no RPC needed)
          const { error } = await supabase
            .from('wiki_notification_reads')
            .insert({
              post_id: postId,
              user_id: user?.user?.id || null,
              device_fingerprint: user?.user ? null : fingerprint,
              ip_address: null
            });

          if (error && !error.message.includes('duplicate key')) {
            throw error;
          }

          logger.info('Notification marked as read', 'WikiNotificationReadService', {
            postId,
            fingerprint,
            method: 'direct_insert'
          });
        } catch (dbError) {
          // FALLBACK: Save to localStorage if database not ready
          logger.warn('Database insert failed, using localStorage fallback', 'WikiNotificationReadService', {
            error: dbError
          });
          
          const key = `wiki_notif_read_${fingerprint}`;
          const existing = JSON.parse(localStorage.getItem(key) || '[]');
          if (!existing.includes(postId)) {
            existing.push(postId);
            localStorage.setItem(key, JSON.stringify(existing));
          }
        }

        return true;
      },
      'markAsRead',
      { postId }
    );
  }

  /**
   * Mark multiple notifications as read
   */
  async markMultipleAsRead(
    postIds: string[],
    deviceFingerprint?: string
  ): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        let successCount = 0;

        for (const postId of postIds) {
          try {
            const { error } = await supabase.rpc('mark_notification_read', {
              p_post_id: postId,
              p_device_fingerprint: fingerprint
            });

            if (!error) successCount++;
          } catch (err) {
            logger.error('Failed to mark notification as read', 'WikiNotificationReadService', {
              postId,
              error: err
            });
          }
        }

        logger.info('Multiple notifications marked as read', 'WikiNotificationReadService', {
          total: postIds.length,
          success: successCount
        });

        return successCount;
      },
      'markMultipleAsRead',
      { count: postIds.length }
    );
  }

  /**
   * Get list of unread notification post IDs for current device
   * Fallback: Uses localStorage if database not available
   */
  async getUnreadPostIds(
    deviceFingerprint?: string
  ): Promise<ServiceResult<string[]>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        try {
          // Get all public posts
          const { data: posts, error: postsError } = await supabase
            .from('company_wiki_posts')
            .select('id')
            .eq('is_public', true)
            .not('published_at', 'is', null)
            .or('expiry_date.is.null,expiry_date.gt.' + new Date().toISOString())
            .order('published_at', { ascending: false });

          if (postsError) throw postsError;

          const allPostIds = posts?.map(p => p.id) || [];

          // Try to get read post IDs from database
          let readPostIds: string[] = [];
          try {
            const readQuery = supabase
              .from('wiki_notification_reads')
              .select('post_id');

            if (user?.user) {
              readQuery.eq('user_id', user.user.id);
            } else {
              readQuery.eq('device_fingerprint', fingerprint).is('user_id', null);
            }

            const { data: readData, error: readError } = await readQuery;
            
            if (!readError && readData) {
              readPostIds = readData.map(r => r.post_id);
            }
          } catch (dbError) {
            // FALLBACK: Get from localStorage if table doesn't exist
            logger.warn('Database query failed, using localStorage', 'WikiNotificationReadService', {
              error: dbError
            });
            const key = `wiki_notif_read_${fingerprint}`;
            readPostIds = JSON.parse(localStorage.getItem(key) || '[]');
          }

          // Return posts NOT in read list
          return allPostIds.filter(id => !readPostIds.includes(id));
        } catch (error) {
          // Complete fallback - return empty if posts query fails
          logger.error('Failed to get unread post IDs', 'WikiNotificationReadService', {
            error
          });
          return [];
        }
      },
      'getUnreadPostIds'
    );
  }

  /**
   * Get count of unread notifications for current device
   */
  async getUnreadCount(
    deviceFingerprint?: string
  ): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const unreadIdsResult = await this.getUnreadPostIds(deviceFingerprint);
        
        if (!unreadIdsResult.success) {
          throw new Error(unreadIdsResult.error || 'Failed to get unread IDs');
        }

        return unreadIdsResult.data?.length || 0;
      },
      'getUnreadCount'
    );
  }

  /**
   * Clear all notification reads for current device
   * Used by "Xóa lịch sử" button
   */
  async clearAllReads(
    deviceFingerprint?: string
  ): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        let query = supabase
          .from('wiki_notification_reads')
          .delete();

        if (user?.user) {
          // Authenticated user: delete by user_id
          query = query.eq('user_id', user.user.id);
        } else {
          // Anonymous: delete by device fingerprint
          query = query
            .eq('device_fingerprint', fingerprint)
            .is('user_id', null);
        }

        const { error, count } = await query;

        if (error) throw error;

        logger.info('All notification reads cleared', 'WikiNotificationReadService', {
          fingerprint,
          count: count || 0
        });

        return count || 0;
      },
      'clearAllReads'
    );
  }

  /**
   * Check if specific post notification has been read on this device
   */
  async isNotificationRead(
    postId: string,
    deviceFingerprint?: string
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        let query = supabase
          .from('wiki_notification_reads')
          .select('id', { count: 'exact', head: true })
          .eq('post_id', postId);

        if (user?.user) {
          query = query.eq('user_id', user.user.id);
        } else {
          query = query
            .eq('device_fingerprint', fingerprint)
            .is('user_id', null);
        }

        const { count, error } = await query;

        if (error) throw error;

        return (count || 0) > 0;
      },
      'isNotificationRead',
      { postId }
    );
  }

  /**
   * Get all read post IDs for current device (for filtering)
   */
  async getReadPostIds(
    deviceFingerprint?: string
  ): Promise<ServiceResult<string[]>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        let query = supabase
          .from('wiki_notification_reads')
          .select('post_id');

        if (user?.user) {
          query = query.eq('user_id', user.user.id);
        } else {
          query = query
            .eq('device_fingerprint', fingerprint)
            .is('user_id', null);
        }

        const { data, error } = await query;

        if (error) throw error;

        return data?.map((r: { post_id: string }) => r.post_id) || [];
      },
      'getReadPostIds'
    );
  }

  /**
   * Get read statistics for analytics
   */
  async getReadStats(
    deviceFingerprint?: string
  ): Promise<ServiceResult<{
    totalReads: number;
    readsToday: number;
    readsThisWeek: number;
  }>> {
    return this.execute(
      async () => {
        const fingerprint = deviceFingerprint || generateDeviceFingerprint();
        const { data: user } = await supabase.auth.getUser();

        const now = new Date();
        const todayStart = new Date(now.setHours(0, 0, 0, 0)).toISOString();
        const weekStart = new Date(now.setDate(now.getDate() - 7)).toISOString();

        let baseQuery = supabase.from('wiki_notification_reads');

        if (user?.user) {
          baseQuery = baseQuery.eq('user_id', user.user.id);
        } else {
          baseQuery = baseQuery
            .eq('device_fingerprint', fingerprint)
            .is('user_id', null);
        }

        const [totalResult, todayResult, weekResult] = await Promise.all([
          baseQuery.select('id', { count: 'exact', head: true }),
          baseQuery.select('id', { count: 'exact', head: true }).gte('read_at', todayStart),
          baseQuery.select('id', { count: 'exact', head: true }).gte('read_at', weekStart)
        ]);

        return {
          totalReads: totalResult.count || 0,
          readsToday: todayResult.count || 0,
          readsThisWeek: weekResult.count || 0
        };
      },
      'getReadStats'
    );
  }
}

// Export singleton instance
export const wikiNotificationReadService = WikiNotificationReadService.getInstance();
