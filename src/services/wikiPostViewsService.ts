/**
 * Wiki Post Views Service
 * 
 * Track which posts user has viewed
 * - Mark post as viewed when user opens detail page
 * - Check if post is new (not viewed yet)
 * - Clear view history
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/interfaces';
import { detectDevice, getClientIP, getOrCreateSessionId } from '@/utils/deviceDetection';

export interface WikiPostView {
  id: string;
  post_id: string;
  user_id: string | null;
  viewed_at: string;
  ip_address?: string;
  user_agent?: string;
  device_type?: 'mobile' | 'tablet' | 'desktop' | 'unknown';
  browser?: string;
  os?: string;
  session_id?: string;
}

export interface WikiPostAnalytics {
  post_id: string;
  title: string;
  category: string;
  total_views: number;
  unique_users: number;
  unique_ips: number;
  authenticated_views: number;
  anonymous_views: number;
  mobile_views: number;
  desktop_views: number;
  tablet_views: number;
  last_viewed_at: string;
  acknowledgment_count: number;
  acknowledgment_rate: number | null;
}

export interface WikiPostViewDetail {
  view_id: string;
  post_id: string;
  post_title: string;
  user_id: string | null;
  user_email: string | null;
  user_name: string | null;
  viewed_at: string;
  ip_address: string | null;
  user_agent: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  session_id: string | null;
  viewer_type: 'Authenticated' | 'Anonymous';
}

export class WikiPostViewsService extends BaseService {
  private static instance: WikiPostViewsService;

  constructor() {
    super('WikiPostViewsService');
  }

  static getInstance(): WikiPostViewsService {
    if (!WikiPostViewsService.instance) {
      WikiPostViewsService.instance = new WikiPostViewsService();
    }
    return WikiPostViewsService.instance;
  }

  /**
   * Mark post as viewed with device tracking
   */
  async markAsViewed(postId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        // Detect device info
        const deviceInfo = detectDevice();
        
        // Get IP address (async, best effort)
        const ipAddress = await getClientIP().catch(() => null);
        
        // For anonymous users, use session ID
        const sessionId = !user ? getOrCreateSessionId() : null;

        // Prepare view record with tracking data
        const viewRecord: any = {
          post_id: postId,
          user_id: user?.id || null,
          session_id: sessionId,
          viewed_at: new Date().toISOString(),
          ip_address: ipAddress,
          user_agent: deviceInfo.userAgent,
          device_type: deviceInfo.deviceType,
          browser: deviceInfo.browser,
          os: deviceInfo.os
        };

        // Insert or update view record (upsert)
        const { error } = await supabase
          .from('wiki_post_views')
          .upsert(viewRecord, {
            onConflict: 'unique_user_post_view',
            ignoreDuplicates: false // Update viewed_at and tracking data if already exists
          });

        if (error) throw error;
      },
      'markAsViewed',
      { postId }
    );
  }

  /**
   * Get all viewed post IDs for current user or session
   */
  async getViewedPostIds(): Promise<ServiceResult<string[]>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        let query = supabase
          .from('wiki_post_views')
          .select('post_id');
        
        if (user) {
          query = query.eq('user_id', user.id);
        } else {
          // For anonymous users, use session ID
          const sessionId = getOrCreateSessionId();
          query = query.eq('session_id', sessionId);
        }

        const { data, error } = await query;

        if (error) throw error;

        return data.map(v => v.post_id);
      },
      'getViewedPostIds'
    );
  }

  /**
   * Check if specific post is viewed
   */
  async isPostViewed(postId: string): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          return false; // Anonymous = always "new"
        }

        const { data, error } = await supabase
          .from('wiki_post_views')
          .select('id')
          .eq('post_id', postId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        return !!data;
      },
      'isPostViewed',
      { postId }
    );
  }

  /**
   * Clear all view history for current user
   */
  async clearViewHistory(): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          throw new Error('Must be logged in to clear history');
        }

        const { error } = await supabase
          .from('wiki_post_views')
          .delete()
          .eq('user_id', user.id);

        if (error) throw error;
      },
      'clearViewHistory'
    );
  }

  /**
   * Get view count for a post (all users)
   */
  async getPostViewCount(postId: string): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const { count, error } = await supabase
          .from('wiki_post_views')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', postId);

        if (error) throw error;

        return count || 0;
      },
      'getPostViewCount',
      { postId }
    );
  }

  /**
   * Get list of users who viewed a post
   */
  async getPostViewers(postId: string): Promise<ServiceResult<Array<{
    user_id: string;
    viewed_at: string;
    email?: string;
    full_name?: string;
  }>>> {
    return this.execute(
      async () => {
        // Get view records
        const { data: views, error: viewsError } = await supabase
          .from('wiki_post_views')
          .select('user_id, viewed_at')
          .eq('post_id', postId)
          .order('viewed_at', { ascending: false });

        if (viewsError) throw viewsError;
        if (!views || views.length === 0) return [];

        // Get unique user IDs
        const userIds = [...new Set(views.map(v => v.user_id).filter(Boolean))];
        
        if (userIds.length === 0) return [];

        // Fetch user profiles separately
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, full_name')
          .in('id', userIds);

        if (profilesError) {
          // If profiles fetch fails, return views without profile data
          console.warn('Failed to fetch profiles:', profilesError);
          return views.map(view => ({
            user_id: view.user_id,
            viewed_at: view.viewed_at,
            email: undefined,
            full_name: undefined
          }));
        }

        // Create profile lookup map
        const profileMap = new Map(
          (profiles || []).map(p => [p.id, p])
        );

        // Merge view data with profile data
        return views.map(view => {
          const profile = view.user_id ? profileMap.get(view.user_id) : null;
          return {
            user_id: view.user_id,
            viewed_at: view.viewed_at,
            email: profile?.email,
            full_name: profile?.full_name
          };
        });
      },
      'getPostViewers',
      { postId }
    );
  }

  /**
   * Get analytics for a specific post (admin only)
   */
  async getPostAnalytics(postId: string): Promise<ServiceResult<WikiPostAnalytics>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('wiki_post_analytics')
          .select('*')
          .eq('post_id', postId)
          .single();

        if (error) throw error;

        return data as WikiPostAnalytics;
      },
      'getPostAnalytics',
      { postId }
    );
  }

  /**
   * Get analytics for all posts (admin only)
   */
  async getAllPostsAnalytics(): Promise<ServiceResult<WikiPostAnalytics[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('wiki_post_analytics')
          .select('*')
          .order('total_views', { ascending: false });

        if (error) throw error;

        return data as WikiPostAnalytics[];
      },
      'getAllPostsAnalytics'
    );
  }

  /**
   * Get detailed view logs for a post (admin only)
   */
  async getPostViewDetails(postId: string, limit: number = 100): Promise<ServiceResult<WikiPostViewDetail[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('wiki_post_view_details')
          .select('*')
          .eq('post_id', postId)
          .limit(limit);

        if (error) throw error;

        return data as WikiPostViewDetail[];
      },
      'getPostViewDetails',
      { postId, limit }
    );
  }

  /**
   * Get all view details (admin only)
   */
  async getAllViewDetails(limit: number = 500): Promise<ServiceResult<WikiPostViewDetail[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('wiki_post_view_details')
          .select('*')
          .limit(limit);

        if (error) throw error;

        return data as WikiPostViewDetail[];
      },
      'getAllViewDetails',
      { limit }
    );
  }
}

export const wikiPostViewsService = WikiPostViewsService.getInstance();
