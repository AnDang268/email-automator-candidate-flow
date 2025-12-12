/**
 * Wiki Post Views Tracking Service
 * 
 * Track which posts users have viewed to show "New" badges
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/interfaces';

export class WikiViewTrackingService extends BaseService {
  private static instance: WikiViewTrackingService;
  private readonly SESSION_KEY = 'wiki_session_id';

  constructor() {
    super('WikiViewTrackingService');
  }

  static getInstance(): WikiViewTrackingService {
    if (!WikiViewTrackingService.instance) {
      WikiViewTrackingService.instance = new WikiViewTrackingService();
    }
    return WikiViewTrackingService.instance;
  }

  /**
   * Get or create session ID for anonymous users
   */
  private getSessionId(): string {
    let sessionId = localStorage.getItem(this.SESSION_KEY);
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      localStorage.setItem(this.SESSION_KEY, sessionId);
    }
    return sessionId;
  }

  /**
   * Mark a post as viewed
   */
  async markAsViewed(postId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const sessionId = this.getSessionId();

        const { error } = await supabase
          .from('wiki_post_views')
          .upsert({
            post_id: postId,
            user_id: user?.id || null,
            session_id: !user ? sessionId : null,
            viewed_at: new Date().toISOString()
          }, {
            onConflict: user ? 'post_id,user_id' : 'post_id,session_id',
            ignoreDuplicates: true
          });

        if (error) throw error;
      },
      'markAsViewed',
      { postId }
    );
  }

  /**
   * Get list of viewed post IDs for current user/session
   */
  async getViewedPostIds(): Promise<ServiceResult<string[]>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const sessionId = this.getSessionId();

        let query = supabase
          .from('wiki_post_views')
          .select('post_id');

        if (user) {
          query = query.eq('user_id', user.id);
        } else {
          query = query.eq('session_id', sessionId);
        }

        const { data, error } = await query;
        if (error) throw error;

        return data?.map(v => v.post_id) || [];
      },
      'getViewedPostIds'
    );
  }

  /**
   * Check if a post has been viewed
   */
  async hasViewed(postId: string): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const sessionId = this.getSessionId();

        let query = supabase
          .from('wiki_post_views')
          .select('id')
          .eq('post_id', postId)
          .limit(1);

        if (user) {
          query = query.eq('user_id', user.id);
        } else {
          query = query.eq('session_id', sessionId);
        }

        const { data, error } = await query;
        if (error) throw error;

        return (data?.length || 0) > 0;
      },
      'hasViewed',
      { postId }
    );
  }

  /**
   * Clear all view history for current user/session
   */
  async clearViewHistory(): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const sessionId = this.getSessionId();

        let query = supabase
          .from('wiki_post_views')
          .delete();

        if (user) {
          query = query.eq('user_id', user.id);
        } else {
          query = query.eq('session_id', sessionId);
        }

        const { data, error } = await query;
        if (error) throw error;

        return data?.length || 0;
      },
      'clearViewHistory'
    );
  }

  /**
   * Get view count for a specific post
   */
  async getPostViewCount(postId: string): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const { count, error } = await supabase
          .from('wiki_post_views')
          .select('id', { count: 'exact', head: true })
          .eq('post_id', postId);

        if (error) throw error;

        return count || 0;
      },
      'getPostViewCount',
      { postId }
    );
  }
}

export const wikiViewTrackingService = WikiViewTrackingService.getInstance();
