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

export interface WikiPostView {
  id: string;
  post_id: string;
  user_id: string | null;
  viewed_at: string;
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
   * Mark post as viewed
   */
  async markAsViewed(postId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          // Anonymous users - no tracking
          return;
        }

        // Insert or update view record (upsert)
        // Use constraint name instead of column names
        const { error } = await supabase
          .from('wiki_post_views')
          .upsert({
            post_id: postId,
            user_id: user.id,
            viewed_at: new Date().toISOString()
          }, {
            onConflict: 'unique_user_post_view',
            ignoreDuplicates: false // Update viewed_at if already exists
          });

        if (error) throw error;
      },
      'markAsViewed',
      { postId }
    );
  }

  /**
   * Get all viewed post IDs for current user
   */
  async getViewedPostIds(): Promise<ServiceResult<string[]>> {
    return this.execute(
      async () => {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          return []; // Anonymous users have no history
        }

        const { data, error } = await supabase
          .from('wiki_post_views')
          .select('post_id')
          .eq('user_id', user.id);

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
}

export const wikiPostViewsService = WikiPostViewsService.getInstance();
