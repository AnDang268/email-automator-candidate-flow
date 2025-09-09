// Dynamic Supabase client that can load config from database or environment
import { DynamicSupabaseClient } from "./dynamicClient";

// Re-export the dynamic client as the default supabase client
// This resolves the circular dependency between env vars and app config
export const supabase = DynamicSupabaseClient.getClient();

// Legacy exports for compatibility
export { getDynamicSupabaseClient } from "./dynamicClient";
export { DynamicSupabaseClient };
