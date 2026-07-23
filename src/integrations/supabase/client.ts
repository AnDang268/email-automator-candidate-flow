// Simplified Supabase client configuration to fix 401 errors
import { createClient } from "@supabase/supabase-js";

// Get environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing required environment variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY",
  );
}

console.log("✅ Initializing Supabase client with simplified configuration");

// Create client with minimal, stable configuration
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    headers: {
      // Force JSON responses from PostgREST to avoid 406
      Accept: "application/json",
      // Send apikey explicitly (Supabase also adds this internally)
      apikey: supabaseAnonKey,
      "X-Client-Info": "email-automator-candidate-flow",
    },
  },
  db: {
    schema: "public",
  },
});

// Disable realtime to prevent WebSocket errors
try {
  supabase.realtime.disconnect();
} catch (error) {
  console.warn("Realtime disconnect error (safe to ignore):", error);
}
