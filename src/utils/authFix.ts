/**
 * 🔧 Auth Fix Utility
 * 
 * Client-side auth debugging and fixing utilities
 */

import { supabase } from '@/integrations/supabase/client';

export class AuthFixUtility {
  /**
   * Diagnose auth issues
   */
  static async diagnose(): Promise<{
    supabaseConnection: boolean;
    userSession: any;
    userProfile: any;
    errors: string[];
    recommendations: string[];
  }> {
    const errors: string[] = [];
    const recommendations: string[] = [];
    let supabaseConnection = false;
    let userSession = null;
    let userProfile = null;

    try {
      // Test Supabase connection
      const { data: healthData, error: healthError } = await supabase
        .from('profiles')
        .select('count')
        .limit(1);
      
      if (healthError) {
        errors.push(`Supabase connection error: ${healthError.message}`);
        recommendations.push('Check Supabase URL and API keys in .env file');
      } else {
        supabaseConnection = true;
      }

      // Check current session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        errors.push(`Session error: ${sessionError.message}`);
        recommendations.push('Try signing out and signing in again');
      } else {
        userSession = sessionData.session;
        
        if (!userSession) {
          errors.push('No active user session found');
          recommendations.push('User needs to sign in');
        }
      }

      // Check user profile if session exists
      if (userSession?.user) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userSession.user.id)
          .single();

        if (profileError) {
          errors.push(`Profile fetch error: ${profileError.message}`);
          recommendations.push('Profile may not exist - try creating one');
        } else {
          userProfile = profileData;
        }
      }

      return {
        supabaseConnection,
        userSession,
        userProfile,
        errors,
        recommendations
      };

    } catch (error) {
      errors.push(`Diagnostic error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return {
        supabaseConnection: false,
        userSession: null,
        userProfile: null,
        errors,
        recommendations: ['Check console for detailed error information']
      };
    }
  }

  /**
   * Attempt to fix common auth issues
   */
  static async autoFix(): Promise<{ success: boolean; message: string; actions: string[] }> {
    const actions: string[] = [];

    try {
      // 1. Clear any stale auth data
      await supabase.auth.signOut();
      actions.push('Cleared existing auth session');

      // 2. Check if we can create a health check
      const { data, error } = await supabase.rpc('auth_health_check').single();
      
      if (error) {
        actions.push(`Health check failed: ${error.message}`);
        return {
          success: false,
          message: 'Could not run auth health check - database may need migration',
          actions
        };
      }

      actions.push(`Health check passed: ${JSON.stringify(data)}`);

      return {
        success: true,
        message: 'Auth system appears to be working. User may need to sign in.',
        actions
      };

    } catch (error) {
      actions.push(`Auto-fix error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return {
        success: false,
        message: 'Auto-fix failed - manual intervention needed',
        actions
      };
    }
  }

  /**
   * Test RLS policies
   */
  static async testRLS(): Promise<{ success: boolean; results: any[] }> {
    const results: any[] = [];

    try {
      // Test public read access
      const { data: publicData, error: publicError } = await supabase
        .from('app_config')
        .select('key, value')
        .eq('is_public', true)
        .limit(5);

      results.push({
        test: 'Public app_config read',
        success: !publicError,
        error: publicError?.message,
        count: publicData?.length || 0
      });

      // Test profiles access (if authenticated)
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, email')
          .limit(5);

        results.push({
          test: 'Profiles read (authenticated)',
          success: !profileError,
          error: profileError?.message,
          count: profileData?.length || 0
        });
      } else {
        results.push({
          test: 'Profiles read (authenticated)',
          success: false,
          error: 'No authenticated session',
          count: 0
        });
      }

      return {
        success: results.every(r => r.success),
        results
      };

    } catch (error) {
      results.push({
        test: 'RLS test framework',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        count: 0
      });

      return { success: false, results };
    }
  }

  /**
   * Create a test user profile (for development)
   */
  static async createTestProfile(userId: string, email: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          email: email,
          full_name: `Test User (${email.split('@')[0]})`,
          role: 'user',
          role_code: 'user',
          is_active: true
        })
        .select()
        .single();

      if (error) {
        return {
          success: false,
          message: `Failed to create profile: ${error.message}`
        };
      }

      return {
        success: true,
        message: `Profile created successfully for ${email}`
      };

    } catch (error) {
      return {
        success: false,
        message: `Error creating profile: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get comprehensive auth status
   */
  static async getAuthStatus(): Promise<any> {
    const diagnosis = await this.diagnose();
    const rlsTest = await this.testRLS();
    
    return {
      timestamp: new Date().toISOString(),
      diagnosis,
      rlsTest,
      environment: {
        supabaseUrl: import.meta.env.VITE_SUPABASE_URL?.substring(0, 30) + '...',
        hasAnonKey: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
        nodeEnv: import.meta.env.NODE_ENV
      }
    };
  }
}