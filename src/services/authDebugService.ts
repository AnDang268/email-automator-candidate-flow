/**
 * 🔧 Auth Debug Service
 * 
 * Diagnostics và fix các lỗi authentication phổ biến
 */

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AuthDiagnostics {
  supabaseConnection: boolean;
  sessionValid: boolean;
  profileAccess: boolean;
  rpcFunctionsWorking: boolean;
  corsIssues: string[];
  errors: string[];
  suggestions: string[];
}

export class AuthDebugService {
  
  /**
   * Chạy full diagnostics cho auth system
   */
  static async runDiagnostics(): Promise<AuthDiagnostics> {
    const result: AuthDiagnostics = {
      supabaseConnection: false,
      sessionValid: false,
      profileAccess: false,
      rpcFunctionsWorking: false,
      corsIssues: [],
      errors: [],
      suggestions: []
    };

    console.log('🔍 Starting Auth Diagnostics...');

    // Test 1: Supabase Connection
    try {
      const { data, error } = await supabase.from('profiles').select('count').limit(1);
      if (!error) {
        result.supabaseConnection = true;
        console.log('✅ Supabase connection: OK');
      } else {
        result.errors.push(`Supabase connection failed: ${error.message}`);
        console.log('❌ Supabase connection: FAILED', error);
      }
    } catch (error) {
      result.errors.push(`Supabase connection error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.log('❌ Supabase connection exception:', error);
    }

    // Test 2: Current Session
    try {
      const { data: session, error } = await supabase.auth.getSession();
      if (!error && session?.session) {
        result.sessionValid = true;
        console.log('✅ Session valid:', session.session.user?.email);
      } else {
        result.errors.push(error?.message || 'No active session');
        console.log('❌ Session invalid:', error);
      }
    } catch (error) {
      result.errors.push(`Session check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 3: Profile Access
    if (result.sessionValid) {
      try {
        const { data, error } = await supabase.from('profiles').select('*').limit(1);
        if (!error) {
          result.profileAccess = true;
          console.log('✅ Profile access: OK');
        } else {
          result.errors.push(`Profile access failed: ${error.message}`);
          console.log('❌ Profile access failed:', error);
        }
      } catch (error) {
        result.errors.push(`Profile access error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Test 4: RPC Functions (skip if no session to avoid 401 errors)
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      try {
        const { data, error } = await supabase.rpc('test_user_permissions');
        if (!error) {
          result.rpcFunctionsWorking = true;
          console.log('✅ RPC functions: OK');
        } else {
          result.errors.push(`RPC function failed: ${error.message}`);
          console.log('❌ RPC functions failed:', error);
        }
      } catch (error) {
        result.errors.push(`RPC function error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } else {
      console.log('⏭️ Skipping RPC test - no authenticated session');
      result.rpcFunctionsWorking = false;
    }

    // Test 5: Check for common CORS patterns
    const userAgent = navigator.userAgent;
    const origin = window.location.origin;
    
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      result.corsIssues.push('Running on localhost - potential CORS issues');
    }
    
    if (!result.supabaseConnection && result.errors.some(e => e.includes('CORS'))) {
      result.corsIssues.push('CORS policy blocking requests');
    }

    // Generate suggestions
    this.generateSuggestions(result);

    console.log('🔍 Auth Diagnostics Complete:', result);
    return result;
  }

  /**
   * Generate fix suggestions based on diagnostics
   */
  private static generateSuggestions(result: AuthDiagnostics) {
    if (!result.supabaseConnection) {
      result.suggestions.push('Check Supabase URL and API key configuration');
      result.suggestions.push('Verify network connection and firewall settings');
    }

    if (!result.sessionValid && result.supabaseConnection) {
      result.suggestions.push('Try signing out and signing in again');
      result.suggestions.push('Clear browser storage and cookies');
    }

    if (!result.profileAccess && result.sessionValid) {
      result.suggestions.push('Check RLS policies on profiles table');
      result.suggestions.push('Verify user permissions in database');
    }

    if (!result.rpcFunctionsWorking) {
      result.suggestions.push('Check if RPC functions exist in database');
      result.suggestions.push('Verify function permissions and security definer');
    }

    if (result.corsIssues.length > 0) {
      result.suggestions.push('Check CORS configuration in Supabase dashboard');
      result.suggestions.push('Try using production URL instead of localhost');
    }

    if (result.errors.length === 0) {
      result.suggestions.push('All auth systems appear to be working correctly');
    }
  }

  /**
   * Auto-fix common auth issues
   */
  static async autoFix(): Promise<{ fixed: boolean; message: string }> {
    console.log('🔧 Starting auto-fix...');
    
    try {
      // Fix 1: Clear potentially corrupted session
      await supabase.auth.signOut();
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Fix 2: Try to refresh session
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        console.log('Auto-fix: Session refresh failed, clearing storage');
        
        // Fix 3: Clear all auth-related localStorage
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('supabase') || key.startsWith('sb-')) {
            localStorage.removeItem(key);
          }
        });
        
        // Clear sessionStorage too
        sessionStorage.clear();
        
        return { 
          fixed: true, 
          message: 'Đã xóa session cũ. Vui lòng đăng nhập lại.' 
        };
      }

      return { 
        fixed: true, 
        message: 'Session đã được làm mới thành công.' 
      };
      
    } catch (error) {
      console.error('Auto-fix failed:', error);
      return { 
        fixed: false, 
        message: `Auto-fix thất bại: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  /**
   * Enhanced login with better error handling
   */
  static async enhancedSignIn(email: string, password: string): Promise<{ 
    success: boolean; 
    error?: string; 
    diagnostics?: AuthDiagnostics 
  }> {
    try {
      // Run diagnostics first
      const diagnostics = await this.runDiagnostics();
      
      if (!diagnostics.supabaseConnection) {
        return {
          success: false,
          error: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.',
          diagnostics
        };
      }

      // Try sign in
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        let userFriendlyError = 'Đã xảy ra lỗi khi đăng nhập';
        
        switch (error.message) {
          case 'Invalid login credentials':
            userFriendlyError = 'Email hoặc mật khẩu không đúng';
            break;
          case 'Email not confirmed':
            userFriendlyError = 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư';
            break;
          case 'Too many requests':
            userFriendlyError = 'Quá nhiều lần thử. Vui lòng đợi một chút';
            break;
          case 'User not found':
            userFriendlyError = 'Tài khoản không tồn tại';
            break;
          default:
            if (error.message.includes('network')) {
              userFriendlyError = 'Lỗi kết nối mạng. Vui lòng thử lại';
            } else if (error.message.includes('timeout')) {
              userFriendlyError = 'Kết nối quá chậm. Vui lòng thử lại';
            }
            break;
        }

        return {
          success: false,
          error: userFriendlyError,
          diagnostics
        };
      }

      if (data.user) {
        // Wait for profile to be loaded
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        return {
          success: true,
          diagnostics
        };
      }

      return {
        success: false,
        error: 'Đăng nhập không thành công',
        diagnostics
      };

    } catch (error) {
      console.error('Enhanced sign in error:', error);
      return {
        success: false,
        error: `Lỗi hệ thống: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Test authentication flow end-to-end
   */
  static async testAuthFlow(email?: string, password?: string): Promise<{
    success: boolean;
    steps: Array<{ step: string; success: boolean; error?: string }>;
    overall: string;
  }> {
    const steps: Array<{ step: string; success: boolean; error?: string }> = [];
    
    // Step 1: Connection test
    try {
      await supabase.from('profiles').select('count').limit(1);
      steps.push({ step: 'Database Connection', success: true });
    } catch (error) {
      steps.push({ 
        step: 'Database Connection', 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Step 2: Auth service test
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error && !error.message.includes('not authenticated')) {
        throw error;
      }
      steps.push({ step: 'Auth Service', success: true });
    } catch (error) {
      steps.push({ 
        step: 'Auth Service', 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Step 3: Login test (if credentials provided)
    if (email && password) {
      try {
        const result = await this.enhancedSignIn(email, password);
        steps.push({ 
          step: 'Login Test', 
          success: result.success,
          error: result.error 
        });
      } catch (error) {
        steps.push({ 
          step: 'Login Test', 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    const successCount = steps.filter(s => s.success).length;
    const totalSteps = steps.length;
    
    let overall = '';
    if (successCount === totalSteps) {
      overall = 'All authentication systems working correctly';
    } else if (successCount > totalSteps / 2) {
      overall = 'Some authentication issues detected';
    } else {
      overall = 'Major authentication problems detected';
    }

    return {
      success: successCount === totalSteps,
      steps,
      overall
    };
  }
}