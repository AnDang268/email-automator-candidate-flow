// Secure Supabase client with config from database instead of hardcoded values
import { createClient } from "@supabase/supabase-js";

// Use environment variables - no hardcoded fallbacks for security
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate that required environment variables are present
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing required Supabase environment variables. Please check your .env file.');
}

// Note: For enhanced security, these values are also stored in app_config table
// and can be dynamically loaded via configService.getSupabaseConfig()

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    headers: {
      'X-Client-Info': 'email-automator-candidate-flow',
    },
  },
});

// Disable realtime connections completely to prevent WebSocket errors
if (supabase.realtime) {
  supabase.realtime.disconnect();
}
