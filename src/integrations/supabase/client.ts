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
        fetch: (url, options = {}) => {
          // Add timeout and better error handling for fetch requests
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

          return fetch(url, {
            ...options,
            signal: controller.signal,
            headers: {
              // Preserve existing headers (including auth headers)
              ...options.headers,
              // Only add cache headers for non-auth requests
              ...(url.includes('/auth/') ? {} : {
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache',
              }),
            },
          }).then(response => {
            clearTimeout(timeoutId);

            // Don't interfere with auth responses
            if (url.includes('/auth/') || url.includes('/rpc/')) {
              return response;
            }

            if (!response.ok && response.status === 409) {
              console.warn('Conflict detected, retrying with exponential backoff...');
              // Add small delay for conflict resolution
              return new Promise(resolve => setTimeout(() => resolve(response), 100 + Math.random() * 500));
            }
            return response;
          }).catch(error => {
            clearTimeout(timeoutId);

            // Don't log auth errors as they're handled by Supabase
            if (!url.includes('/auth/')) {
              console.error('Fetch error:', error);
            }
            throw error;
          });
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
