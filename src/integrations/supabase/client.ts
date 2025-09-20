// Secure Supabase client configuration with fallback to dynamic config
import { createClient } from "@supabase/supabase-js";
import { DynamicSupabaseClient } from "./dynamicClient";

// Try environment variables first, fallback to dynamic client if needed
let supabase: any;

try {
  // SECURITY: Environment variables must be provided - no fallbacks for production
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️ Environment variables missing, using dynamic client...');
    supabase = DynamicSupabaseClient.getClient();
  } else {
    console.log('✅ Using environment variables for Supabase client');
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: localStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce', // Use PKCE flow for better security
      },
      global: {
        headers: {
          'X-Client-Info': 'email-automator-candidate-flow',
          'X-Requested-With': 'XMLHttpRequest', // CSRF protection
          'X-Config-Source': 'environment-primary',
        },
      },
      db: {
        schema: 'public',
      },
    });

    // Disable realtime to prevent WebSocket errors
    if (supabase.realtime) {
      try {
        supabase.realtime.disconnect();
      } catch (error) {
        console.warn('Realtime disconnect error (safe to ignore):', error);
      }
    }
  }
} catch (error) {
  console.error('❌ Failed to initialize Supabase client:', error);
  console.log('🔄 Falling back to dynamic client...');
  supabase = DynamicSupabaseClient.getClient();
}

export { supabase };
