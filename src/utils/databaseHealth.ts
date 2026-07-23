import { supabase } from "@/integrations/supabase/client";

export interface DatabaseHealthResult {
  connected: boolean;
  error?: Error | unknown;
  tables?: {
    [tableName: string]: {
      exists: boolean;
      count?: number;
      error?: Error | unknown;
    };
  };
  user?: {
    id: string;
    email?: string;
    role?: string;
  };
}

export class DatabaseHealth {
  private static readonly REQUIRED_TABLES = [
    "profiles",
    "candidates",
    "applications",
    "candidate_sources",
    "gender_options",
    "location_options",
    "roles",
    "user_permissions",
    "vote_acts",
    "vote_judges",
    "vote_scores",
    "vote_detailed_scores",
    "vote_scoring_criteria",
  ];

  static async checkHealth(): Promise<DatabaseHealthResult> {
    const result: DatabaseHealthResult = {
      connected: false,
      tables: {},
    };

    try {
      // Check connection and user
      const { data: user, error: userError } = await supabase.auth.getUser();

      if (userError) {
        result.error = userError;
        return result;
      }

      result.connected = true;
      result.user = {
        id: user.user?.id || "unknown",
        email: user.user?.email,
      };

      // Check each required table
      for (const tableName of this.REQUIRED_TABLES) {
        try {
          const { data, error, count } = await supabase
            .from(tableName)
            .select("*", { count: "exact", head: true });

          if (error) {
            result.tables![tableName] = {
              exists: false,
              error: error,
            };
          } else {
            result.tables![tableName] = {
              exists: true,
              count: count || 0,
            };
          }
        } catch (tableError) {
          result.tables![tableName] = {
            exists: false,
            error: tableError,
          };
        }
      }
    } catch (error) {
      result.error = error;
      result.connected = false;
    }

    return result;
  }

  static async checkSpecificTable(tableName: string): Promise<{
    exists: boolean;
    count: number;
    error?: Error | unknown;
    sampleData?: Record<string, unknown>[];
  }> {
    try {
      // First try to count records
      const {
        data: countData,
        error: countError,
        count,
      } = await supabase
        .from(tableName)
        .select("*", { count: "exact", head: true });

      if (countError) {
        return {
          exists: false,
          count: 0,
          error: countError,
        };
      }

      // If count succeeded, try to get sample data
      const { data: sampleData, error: sampleError } = await supabase
        .from(tableName)
        .select("*")
        .limit(3);

      return {
        exists: true,
        count: count || 0,
        sampleData: sampleData || [],
        error: sampleError || undefined,
      };
    } catch (error) {
      return {
        exists: false,
        count: 0,
        error,
      };
    }
  }

  static formatHealthReport(health: DatabaseHealthResult): string {
    let report = `Database Health Report\n`;
    report += `=====================\n`;
    report += `Connected: ${health.connected}\n`;

    if (health.user) {
      report += `User: ${health.user.email || health.user.id}\n`;
    }

    if (health.error) {
      report += `Connection Error: ${JSON.stringify(health.error, null, 2)}\n`;
    }

    if (health.tables) {
      report += `\nTable Status:\n`;
      for (const [tableName, tableInfo] of Object.entries(health.tables)) {
        report += `  ${tableName}: ${tableInfo.exists ? "EXISTS" : "MISSING"}`;
        if (tableInfo.exists && typeof tableInfo.count === "number") {
          report += ` (${tableInfo.count} records)`;
        }
        if (tableInfo.error) {
          report += ` - Error: ${tableInfo.error.message || tableInfo.error.code}`;
        }
        report += `\n`;
      }
    }

    return report;
  }
}
