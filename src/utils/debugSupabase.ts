import { supabase } from "@/integrations/supabase/client";

export class SupabaseDebug {
  // Test Supabase connection and authentication
  static async testConnection(): Promise<void> {
    console.log('🔧 Testing Supabase connection...');
    
    try {
      // Test basic connection
      const { data, error } = await supabase.from('candidates').select('count').limit(1);
      if (error) {
        console.error('❌ Connection test failed:', error);
        return;
      }
      console.log('✅ Supabase connection successful');

      // Test authentication status
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('❌ Auth check failed:', authError);
        return;
      }

      if (user) {
        console.log('✅ User authenticated:', user.email);
        console.log('📊 User ID:', user.id);
        console.log('📊 User created:', user.created_at);
      } else {
        console.log('❌ No authenticated user');
      }

      // Test RLS policies
      await this.testRLSPolicies();

    } catch (error) {
      console.error('❌ Connection test error:', error);
    }
  }

  // Test RLS policies for each table
  static async testRLSPolicies(): Promise<void> {
    console.log('🔧 Testing RLS policies...');

    const tables = ['candidates', 'applications', 'email_logs', 'email_templates'];
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase.from(table).select('count').limit(1);
        if (error) {
          console.error(`❌ RLS test failed for ${table}:`, error);
        } else {
          console.log(`✅ RLS policy working for ${table}`);
        }
      } catch (error) {
        console.error(`❌ RLS test error for ${table}:`, error);
      }
    }
  }

  // Debug database query with detailed logging
  static async debugQuery(
    table: string, 
    operation: 'select' | 'insert' | 'update' | 'delete',
    details: Record<string, unknown> = {}
  ): Promise<void> {
    console.log(`🔧 Debug query - Table: ${table}, Operation: ${operation}`);
    console.log('📊 Query details:', details);

    try {
      // Check auth first
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        console.error('❌ Auth check failed before query:', authError);
        return;
      }

      console.log('✅ Auth verified for debug query, User:', user.email);

      // Perform a simple select to test access
      const { data, error } = await supabase.from(table).select('count').limit(1);
      
      if (error) {
        console.error(`❌ Debug query failed for ${table}:`, error);
        console.error('📊 Error details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
      } else {
        console.log(`✅ Debug query successful for ${table}`);
      }

    } catch (error) {
      console.error(`❌ Debug query error for ${table}:`, error);
    }
  }

  // Log current authentication state
  static async logAuthState(): Promise<void> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('❌ Error getting session:', error);
        return;
      }

      if (session) {
        console.log('✅ Session active:', {
          user: session.user.email,
          expires: session.expires_at,
          tokenType: session.token_type
        });
      } else {
        console.log('❌ No active session');
      }
    } catch (error) {
      console.error('❌ Error logging auth state:', error);
    }
  }
}