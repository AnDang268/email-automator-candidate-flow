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
      console.log("🔍 Fetching dashboard stats...");

      // First, try using the improved safe function
      try {
        const { data: safeFunctionResult, error: safeFunctionError } =
          await supabase.rpc("get_dashboard_stats_safe");

        if (!safeFunctionError && safeFunctionResult?.stats) {
          console.log("✅ Got stats from safe function:", safeFunctionResult);
          return {
            candidates: safeFunctionResult.stats.candidates || 0,
            applications: safeFunctionResult.stats.applications || 0,
            voting: safeFunctionResult.stats.voting || 0,
          };
        } else {
          console.error("❌ Safe function error:", safeFunctionError);
          console.log("🔍 Safe function result:", safeFunctionResult);
        }
      } catch (functionError) {
        console.warn(
          "⚠️ Safe function failed, falling back to direct queries:",
          functionError,
        );
      }

      // Fallback to direct queries
      console.log("🔄 Fallback: Fetching candidates count...");
      const { count: candidatesCount, error: candidatesError } = await supabase
        .from("candidates")
        .select("id", { count: "exact" });

      if (candidatesError) {
        console.error("❌ Error fetching candidates count:", candidatesError);
      } else {
        console.log("✅ Candidates count:", candidatesCount);
      }

      console.log("🔄 Fallback: Fetching applications count...");
      const { count: applicationsCount, error: applicationsError } =
        await supabase.from("applications").select("id", { count: "exact" });

      if (applicationsError) {
        console.error(
          "❌ Error fetching applications count:",
          applicationsError,
        );
      } else {
        console.log("✅ Applications count:", applicationsCount);
      }

      // Fetch voting related count
      // This could be from vote_shows, acts, or judges table depending on your schema
      let votingCount = 0;

      try {
        // Try to get vote acts count first
        const { count: voteActsCount, error: voteActsError } = await supabase
          .from("vote_acts")
          .select("*", { count: "exact" });

        if (!voteActsError && voteActsCount !== null) {
          votingCount = voteActsCount;
        } else {
          // Fallback to older acts table if vote_acts doesn't exist
          const { count: actsCount, error: actsError } = await supabase
            .from("acts")
            .select("*", { count: "exact", head: true });

          if (!actsError && actsCount !== null) {
            votingCount = actsCount;
          }
        }
      } catch (votingError) {
        console.warn("Could not fetch voting count:", votingError);
        votingCount = 0;
      }

      return {
        candidates: candidatesCount || 0,
        applications: applicationsCount || 0,
        voting: votingCount || 0,
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);

      // Return default values in case of error
      return {
        candidates: 0,
        applications: 0,
        voting: 0,
      };
    }
  }

  /**
   * Subscribe to real-time updates for dashboard stats
   */
  static subscribeToStatsUpdates(callback: (stats: DashboardStats) => void) {
    const channel = supabase
      .channel("dashboard_stats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "candidates" },
        () => {
          // Refetch stats when candidates table changes
          this.getDashboardStats().then(callback);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vote_shows" },
        () => {
          // Refetch stats when vote_shows table changes
          this.getDashboardStats().then(callback);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "acts" },
        () => {
          // Refetch stats when acts table changes
          this.getDashboardStats().then(callback);
        },
      );

    channel.subscribe();

    // Return unsubscribe function
    return () => {
      supabase.removeChannel(channel);
    };
  }

  /**
   * Test user permissions for debugging dashboard issues
   */
  static async testUserPermissions() {
    try {
      console.log("🔍 Testing user permissions...");

      // Check if we have an authenticated session first
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) {
        console.log("⏭️ Skipping permission test - no authenticated session");
        return null;
      }

      const { data: result, error } = await supabase.rpc(
        "test_user_permissions",
      );

      if (error) {
        console.error("❌ Error testing permissions:", error);
        return null;
      }

      console.log("✅ Permission test result:", result);
      return result;
    } catch (error) {
      console.error("❌ Exception testing permissions:", error);
      return null;
    }
  }
}
