// Simple Supabase client - emergency fallback to working state
import { createClient } from "@supabase/supabase-js";

// Use environment variables directly - no dynamic loading for now
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    headers: {
      'X-Client-Info': 'email-automator-candidate-flow-emergency',
    },
  },
});

// Disable realtime to prevent WebSocket errors
if (supabase.realtime) {
  supabase.realtime.disconnect();
}
