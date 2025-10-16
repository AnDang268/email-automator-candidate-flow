/**
 * 🚨 Emergency Auth Debug Hook
 * 
 * Temporarily bypass authentication for debugging
 * ONLY for development/debugging - NOT for production
 */

import { useState, useEffect, useMemo } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  role_code?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthDebugContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  debugMode: boolean;
  authError: string | null;
  signOut: () => Promise<void>;
}

const DEBUG_PROFILE: Profile = {
  id: "debug-user-emergency",
  email: "debug@kienthanhtin.com",
  full_name: "Debug User (Emergency)",
  role: "admin", 
  role_code: "super_admin",
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export const useAuthDebug = (): AuthDebugContextType => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [debugMode, setDebugMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setDebugMode(false);
  };

  useEffect(() => {
    let isMounted = true;
    let retryCount = 0;
    const maxRetries = 3;

    const checkAuth = async () => {
      try {
        console.log('🔍 Auth Debug: Checking authentication...');
        
        // Try to get session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw sessionError;
        }

        if (session?.user) {
          console.log('✅ Auth Debug: Session found', session.user.email);
          
          if (!isMounted) return;
          setSession(session);
          setUser(session.user);

          // Try to fetch profile
          try {
            console.log('🔍 Auth Debug: Fetching profile...');
            
            // Skip RPC health check to avoid 401 errors on login page
            console.log('⏭️ Auth Debug: Skipping health check RPC to avoid 401 errors');

            // Try to get profile
            const { data: profileData, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            if (profileError) {
              console.warn('⚠️ Auth Debug: Profile fetch failed:', profileError);
              
              // Set a minimal profile from user data
              const minimalProfile: Profile = {
                id: session.user.id,
                email: session.user.email || 'no-email',
                full_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
                role: 'user',
                role_code: 'user',
                is_active: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              };
              
              if (!isMounted) return;
              setProfile(minimalProfile);
              setAuthError(`Profile fetch failed: ${profileError.message}`);
            } else {
              console.log('✅ Auth Debug: Profile loaded', profileData.email);
              if (!isMounted) return;
              setProfile(profileData);
              setAuthError(null);
            }
          } catch (profileError) {
            console.error('❌ Auth Debug: Profile error:', profileError);
            if (!isMounted) return;
            setAuthError(`Profile error: ${profileError}`);
          }
        } else {
          console.log('❌ Auth Debug: No session found');
          
          // Check if we should enable debug mode
          const shouldDebug = 
            window.location.hostname === 'localhost' ||
            window.location.search.includes('debug=true') ||
            window.location.hash.includes('debug') ||
            localStorage.getItem('auth_debug_mode') === 'true';

          if (shouldDebug) {
            console.log('🚨 Auth Debug: Enabling emergency debug mode');
            if (!isMounted) return;
            
            setDebugMode(true);
            setProfile(DEBUG_PROFILE);
            setAuthError('Debug mode enabled - no real authentication');
          } else {
            if (!isMounted) return;
            setAuthError('No session found and debug mode not enabled');
          }
        }
      } catch (error) {
        console.error('❌ Auth Debug: Auth check failed:', error);
        
        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`🔄 Auth Debug: Retrying (${retryCount}/${maxRetries})...`);
          setTimeout(() => checkAuth(), 1000 * retryCount);
          return;
        }

        if (!isMounted) return;
        
        // Enable debug mode on auth failure
        console.log('🚨 Auth Debug: Auth failed, enabling emergency mode');
        setDebugMode(true);
        setProfile(DEBUG_PROFILE);
        setAuthError(`Authentication failed after ${maxRetries} retries: ${error}`);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 Auth Debug: Auth state change:', event);
      
      if (!isMounted) return;
      
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setProfile(null);
        setDebugMode(false);
        setAuthError(null);
      } else if (session) {
        setSession(session);
        setUser(session.user);
        // Profile will be fetched by checkAuth
      }
    });

    checkAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    user,
    session,
    profile,
    loading,
    debugMode,
    authError,
    signOut
  }), [user, session, profile, loading, debugMode, authError]);

  return value;
};

// Make debug functions available globally
if (typeof window !== 'undefined') {
  (window as any).enableAuthDebug = () => {
    localStorage.setItem('auth_debug_mode', 'true');
    window.location.reload();
  };
  
  (window as any).disableAuthDebug = () => {
    localStorage.removeItem('auth_debug_mode');
    window.location.reload();
  };
  
  (window as any).checkAuthStatus = async () => {
    // Check if user is authenticated before calling RPC
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      console.log('⏭️ Skipping auth health check - no authenticated session');
      return { data: null, error: null };
    }

    const { data, error } = await supabase.rpc('auth_health_check');
    console.log('Auth Health Check:', { data, error });
    return { data, error };
  };
}