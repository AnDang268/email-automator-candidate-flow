// Secure Supabase client configuration
import { createClient } from "@supabase/supabase-js";

// SECURITY: Environment variables must be provided - no fallbacks for production
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate required environment variables
if (!supabaseUrl) {
  throw new Error('VITE_SUPABASE_URL environment variable is required');
}
if (!supabaseAnonKey) {
  throw new Error('VITE_SUPABASE_ANON_KEY environment variable is required');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
