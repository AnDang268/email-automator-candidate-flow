/**
 * 🔍 Supabase Debug Utilities
 *
 * Helper functions to debug Supabase configuration issues
 */

import { DynamicSupabaseClient } from "@/integrations/supabase/dynamicClient";

export const debugSupabaseConfig = () => {
  console.group('🔍 SUPABASE DEBUG INFO');

  // Environment variables
  console.log('📱 Environment Variables:');
  console.log('  VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL ? '✅ Present' : '❌ Missing');
  console.log('  VITE_SUPABASE_ANON_KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Present' : '❌ Missing');
  console.log('  VITE_SUPABASE_PROJECT_ID:', import.meta.env.VITE_SUPABASE_PROJECT_ID ? '✅ Present' : '❌ Missing');

  // Dynamic client config
  const configInfo = DynamicSupabaseClient.getConfigInfo();
  console.log('🔄 Dynamic Client Status:');
  console.log('  Config Source:', configInfo.source);
  console.log('  Has Client:', configInfo.hasClient ? '✅' : '❌');
  console.log('  Config Loaded:', configInfo.configLoaded ? '✅' : '❌');
  console.log('  URL:', configInfo.url || 'Not available');

  console.groupEnd();
  return configInfo;
};

export const testSupabaseConnection = async () => {
  console.group('🧪 SUPABASE CONNECTION TEST');

  try {
    const client = DynamicSupabaseClient.getClient();
    console.log('📡 Testing basic connection...');

    // Test basic query
    const { data, error } = await client
      .from('app_config')
      .select('key')
      .limit(1);

    if (error) {
      console.error('❌ Connection failed:', error);
      return { success: false, error };
    } else {
      console.log('✅ Connection successful!');
      return { success: true, data };
    }
  } catch (error) {
    console.error('💥 Exception during connection test:', error);
    return { success: false, error };
  } finally {
    console.groupEnd();
  }
};

// Auto-run debug on load in development
if (import.meta.env.DEV) {
  setTimeout(() => {
    debugSupabaseConfig();
    testSupabaseConnection();
  }, 1000);
}

// Make available globally for manual testing
if (typeof window !== 'undefined') {
  (window as any).debugSupabase = debugSupabaseConfig;
  (window as any).testSupabaseConnection = testSupabaseConnection;
}