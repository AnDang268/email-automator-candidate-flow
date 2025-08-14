import { supabase } from "@/integrations/supabase/client";

export interface DashboardStats {
  candidates: number;
  applications: number;
  voting: number;
}

export class DashboardStatsService {
  /**
   * Fetch real-time dashboard statistics from database
   */
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      // Fetch candidates count
      const { count: candidatesCount, error: candidatesError } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true });

      if (candidatesError) {
        console.error('Error fetching candidates count:', candidatesError);
      }

      // Fetch applications count (assuming this refers to some application table)
      // If you don't have an applications table, we can count candidate statuses
      const { count: applicationsCount, error: applicationsError } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true })
        .not('status', 'is', null);

      if (applicationsError) {
        console.error('Error fetching applications count:', applicationsError);
      }

      // Fetch voting related count
      // This could be from vote_shows, acts, or judges table depending on your schema
      let votingCount = 0;
      
      // Try to get vote shows count first
      const { count: voteShowsCount, error: voteShowsError } = await supabase
        .from('vote_shows')
        .select('*', { count: 'exact', head: true });

      if (!voteShowsError && voteShowsCount !== null) {
        votingCount = voteShowsCount;
      } else {
        // Fallback to acts count if vote_shows doesn't exist
        const { count: actsCount, error: actsError } = await supabase
          .from('acts')
          .select('*', { count: 'exact', head: true });

        if (!actsError && actsCount !== null) {
          votingCount = actsCount;
        }
      }

      return {
        candidates: candidatesCount || 0,
        applications: applicationsCount || 0,
        voting: votingCount
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      
      // Return default values in case of error
      return {
        candidates: 0,
        applications: 0,
        voting: 0
      };
    }
  }

  /**
   * Subscribe to real-time updates for dashboard stats
   */
  static subscribeToStatsUpdates(callback: (stats: DashboardStats) => void) {
    const channel = supabase
      .channel('dashboard_stats')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'candidates' },
        () => {
          // Refetch stats when candidates table changes
          this.getDashboardStats().then(callback);
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'vote_shows' },
        () => {
          // Refetch stats when vote_shows table changes
          this.getDashboardStats().then(callback);
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'acts' },
        () => {
          // Refetch stats when acts table changes
          this.getDashboardStats().then(callback);
        }
      );

    channel.subscribe();

    // Return unsubscribe function
    return () => {
      supabase.removeChannel(channel);
    };
  }
}