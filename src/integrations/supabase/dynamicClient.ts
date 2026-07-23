/**
 * 🔄 Dynamic Supabase Client
 *
 * Giải quyết circular dependency giữa env vars và app config
 * Có thể load config từ database hoặc fallback về environment variables
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/utils/logger";

interface SupabaseConfig {
  url: string;
  anonKey: string;
  projectRef?: string;
}

export class DynamicSupabaseClient {
  private static instance: SupabaseClient | null = null;
  private static configLoaded = false;
  private static initialConfig: SupabaseConfig | null = null;

  /**
   * 🚀 Get Supabase client (auto-initialize if needed)
   */
  static getClient(): SupabaseClient {
    if (!this.instance) {
      this.instance = this.createInitialClient();
    }
    return this.instance;
  }

  /**
   * 🔧 Create initial client using environment variables
   */
  private static createInitialClient(): SupabaseClient {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error(
        "Missing required Supabase environment variables. Please check your .env file or production environment config.",
      );
    }

    this.initialConfig = {
      url: supabaseUrl,
      anonKey: supabaseAnonKey,
      projectRef:
        import.meta.env.VITE_SUPABASE_PROJECT_ID || "gfsokdunlgahmjdarwaf",
    };

    logger.info(
      "Supabase client initialized with environment variables",
      "DynamicSupabaseClient",
    );

    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: localStorage,
        persistSession: true,
        autoRefreshToken: true,
      },
      global: {
        headers: {
          // Ensure PostgREST returns JSON to avoid 406
          Accept: "application/json",
          // Provide apikey explicitly (library also sets it)
          apikey: supabaseAnonKey,
          "X-Client-Info": "email-automator-candidate-flow",
          "X-Config-Source": "environment",
        },
      },
    });

    // Disable realtime to prevent WebSocket errors
    if (client.realtime) {
      client.realtime.disconnect();
    }

    return client;
  }

  /**
   * 🔄 Reload client with database config (after initial bootstrap)
   */
  static async reloadWithDatabaseConfig(): Promise<boolean> {
    if (this.configLoaded) {
      return true; // Already loaded
    }

    try {
      // Use current client to fetch config from database
      const currentClient = this.getClient();

      const { data, error } = await currentClient
        .from("app_config")
        .select("key, value, encrypted_value")
        .in("key", [
          "supabase.url",
          "supabase.anon_key",
          "supabase.project_ref",
        ]);

      if (error) {
        logger.warn(
          "Failed to load Supabase config from database, using environment variables",
          error,
        );
        return false;
      }

      if (!data || data.length === 0) {
        logger.info(
          "No Supabase config found in database, using environment variables",
        );
        return false;
      }

      // Parse database config
      const dbConfig: Partial<SupabaseConfig> = {};
      for (const row of data) {
        const value = row.encrypted_value || row.value;
        switch (row.key) {
          case "supabase.url":
            dbConfig.url = value;
            break;
          case "supabase.anon_key":
            dbConfig.anonKey = value;
            break;
          case "supabase.project_ref":
            dbConfig.projectRef = value;
            break;
        }
      }

      // Check if we have enough config to recreate client
      if (dbConfig.url && dbConfig.anonKey) {
        // Recreate client with database config
        this.instance = createClient(dbConfig.url, dbConfig.anonKey, {
          auth: {
            storage: localStorage,
            persistSession: true,
            autoRefreshToken: true,
          },
          global: {
            headers: {
              // Ensure PostgREST returns JSON to avoid 406
              Accept: "application/json",
              // Provide apikey explicitly
              apikey: dbConfig.anonKey as string,
              "X-Client-Info": "email-automator-candidate-flow",
              "X-Config-Source": "database",
            },
          },
        });

        // Disable realtime
        if (this.instance.realtime) {
          this.instance.realtime.disconnect();
        }

        this.configLoaded = true;
        logger.info(
          "Supabase client reloaded with database configuration",
          "DynamicSupabaseClient",
        );
        return true;
      } else {
        logger.warn(
          "Incomplete Supabase config in database, using environment variables",
        );
        return false;
      }
    } catch (error) {
      logger.error("Error reloading Supabase config from database:", error);
      return false;
    }
  }

  /**
   * 📊 Get current configuration info
   */
  static getConfigInfo(): {
    source: "environment" | "database" | "unknown";
    url: string | null;
    hasClient: boolean;
    configLoaded: boolean;
  } {
    return {
      source: this.configLoaded
        ? "database"
        : this.initialConfig
          ? "environment"
          : "unknown",
      url: this.initialConfig?.url || null,
      hasClient: this.instance !== null,
      configLoaded: this.configLoaded,
    };
  }

  /**
   * 🔄 Reset client (for testing)
   */
  static reset(): void {
    this.instance = null;
    this.configLoaded = false;
    this.initialConfig = null;
  }
}

// Export the client getter for easy import
export const getDynamicSupabaseClient = () => DynamicSupabaseClient.getClient();

// Auto-try to reload with database config after initial load
if (typeof window !== "undefined") {
  window.addEventListener("load", () => {
    setTimeout(() => {
      DynamicSupabaseClient.reloadWithDatabaseConfig().then((reloaded) => {
        if (reloaded) {
          logger.info("Supabase client upgraded to database configuration");
        }
      });
    }, 2000); // Wait 2 seconds for app to stabilize
  });
}

// Make available for manual testing
if (typeof window !== "undefined") {
  (window as any).reloadSupabaseConfig = () =>
    DynamicSupabaseClient.reloadWithDatabaseConfig();
  (window as any).getSupabaseConfigInfo = () =>
    DynamicSupabaseClient.getConfigInfo();
}
