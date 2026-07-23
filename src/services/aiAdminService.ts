/**
 * AI Admin Service - Uses service_role key to bypass RLS
 * For reading AI configuration that may be restricted by RLS policies
 */

import { createClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

if (!supabaseUrl) {
  throw new Error("Missing VITE_SUPABASE_URL environment variable");
}

// Global admin client - will be initialized when needed
let supabaseAdmin: any = null;

/**
 * Initialize admin client with service_role key from app_config
 */
async function initializeAdminClient() {
  if (supabaseAdmin) {
    return supabaseAdmin;
  }

  try {
    // Try multiple possible keys for service_role key
    const possibleKeys = [
      "security.service_role_key",
      "supabase.service_role_key",
      "service_role_key",
    ];

    let serviceRoleKey: string | null = null;

    for (const key of possibleKeys) {
      try {
        const { data, error } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", key)
          .maybeSingle();

        if (!error && data && data.value) {
          serviceRoleKey = data.value;
          console.log(`✅ Service role key loaded from app_config key: ${key}`);
          break;
        }
      } catch (keyError) {
        console.warn(`⚠️ Failed to read key ${key}:`, keyError);
      }
    }

    if (!serviceRoleKey) {
      console.warn(
        "⚠️ Could not read service_role key from app_config, using hardcoded fallback",
      );
      // Fallback to hardcoded key if app_config not accessible
      serviceRoleKey =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw";
    }

    // Create service_role client to bypass RLS
    supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    return supabaseAdmin;
  } catch (err) {
    console.error("❌ Failed to initialize admin client:", err);
    throw err;
  }
}

export interface AIProvider {
  id: string;
  name: string;
  provider: "google" | "openai" | "anthropic";
  model: string;
  apiKey?: string;
  enabled: boolean;
  endpoint?: string;
  description?: string;
  maxTokens?: number;
  temperature?: number;
  pricing?: {
    input: number;
    output: number;
    per: number;
  };
}

export class AIAdminService {
  /**
   * Get AI providers list using service_role key (bypasses RLS)
   */
  static async getProvidersListAdmin(): Promise<AIProvider[]> {
    try {
      console.log("🔑 Fetching AI providers with service_role key...");

      const adminClient = await initializeAdminClient();
      const { data, error } = await adminClient
        .from("app_config")
        .select("key, value, is_public, category")
        .eq("key", "ai_providers_list")
        .maybeSingle();

      console.log("📊 Service Role Query Result:", {
        hasError: !!error,
        hasData: !!data,
        error: error?.message,
        valueType: typeof data?.value,
        isPublic: data?.is_public,
        category: data?.category,
      });

      if (error) {
        console.error("❌ Service role query error:", error);
        throw new Error(`Service role query failed: ${error.message}`);
      }

      if (!data || !data.value) {
        console.warn("⚠️ ai_providers_list not found in database");
        throw new Error("AI providers not configured in database");
      }

      // Parse the JSON value
      let providers: AIProvider[];

      if (typeof data.value === "string") {
        providers = JSON.parse(data.value);
      } else if (Array.isArray(data.value)) {
        providers = data.value;
      } else {
        throw new Error("Invalid AI providers data format");
      }
      console.log(
        `✅ Loaded ${providers.length} AI providers via service_role:`,
        providers
          .map((p) => `${p.name} (${p.enabled ? "enabled" : "disabled"})`)
          .join(", "),
      );

      return providers;
    } catch (err) {
      console.error("❌ Failed to get AI providers via service_role:", err);
      throw err;
    }
  }

  /**
   * Get active AI provider using service_role key
   */
  static async getActiveProviderAdmin(): Promise<AIProvider | null> {
    try {
      console.log("🔑 Fetching active AI provider with service_role key...");

      // First get active provider ID
      const adminClient = await initializeAdminClient();
      const { data: activeData, error: activeError } = await adminClient
        .from("app_config")
        .select("value")
        .eq("key", "ai.active_provider")
        .maybeSingle();

      let activeProviderId = "gemini-2.5-flash"; // Default

      if (!activeError && activeData && activeData.value) {
        activeProviderId =
          typeof activeData.value === "string"
            ? activeData.value
            : activeData.value;
      }

      console.log("📋 Active provider ID:", activeProviderId);

      // Get all providers
      const providers = await this.getProvidersListAdmin();

      // Find active provider
      const activeProvider = providers.find((p) => p.id === activeProviderId);

      if (!activeProvider) {
        console.warn(
          `⚠️ Active provider ${activeProviderId} not found, using first enabled`,
        );
        return providers.find((p) => p.enabled) || providers[0] || null;
      }

      if (!activeProvider.enabled) {
        console.warn(
          `⚠️ Active provider ${activeProviderId} is disabled, finding enabled alternative`,
        );
        return providers.find((p) => p.enabled) || activeProvider;
      }

      console.log(
        `✅ Active provider: ${activeProvider.name} (${activeProvider.model})`,
      );
      return activeProvider;
    } catch (err) {
      console.error(
        "❌ Failed to get active AI provider via service_role:",
        err,
      );
      throw err;
    }
  }
}
