import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  role_code?: string; // Added for permission system
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      console.log('🔍 Fetching profile for user:', userId);
      
      // First try using the test permissions function to get user info
      try {
        const { data: permissionData, error: permissionError } = await supabase
          .rpc('test_user_permissions');
        
        if (!permissionError && permissionData?.user_profile) {
          console.log('✅ Got profile from test_user_permissions:', permissionData.user_profile);
          setProfile(permissionData.user_profile);
          return;
        } else {
          console.warn('⚠️ test_user_permissions failed:', permissionError);
        }
      } catch (functionError) {
        console.warn('⚠️ test_user_permissions function failed:', functionError);
      }
      
      // Fallback to direct query
      console.log('🔄 Fallback: Direct profile query');
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        console.error("❌ Error fetching profile:", error);
        return;
      }

      console.log('✅ Got profile from direct query:', data);
      setProfile(data);
    } catch (error) {
      console.error("❌ Error in fetchProfile:", error);
    }
  };

  // Auto logout after 5 minutes of inactivity
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const resetTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(
        () => {
          // Use session parameter instead of closure to avoid stale reference
          const currentSession = session;
          if (currentSession) {
            signOut();
            toast.info("Phiên đăng nhập đã hết hạn do không hoạt động");
          }
        },
        5 * 60 * 1000,
      ); // 5 minutes
    };

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
    ];

    if (session) {
      events.forEach((event) => {
        document.addEventListener(event, resetTimeout, true);
      });
      resetTimeout();
    }

    return () => {
      clearTimeout(timeoutId);
      events.forEach((event) => {
        document.removeEventListener(event, resetTimeout, true);
      });
    };
  }, [session, signOut]); // Added signOut to dependencies to ensure fresh closure

  useEffect(() => {
    let isMounted = true;

    // Set up auth state listener FIRST
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      
      console.log('Auth state change:', event, !!session);
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        // Fetch user profile after authentication
        setTimeout(() => {
          if (isMounted) {
            fetchProfile(session.user.id);
          }
        }, 0);
      } else {
        setProfile(null);
      }
    });

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      
      console.log('Initial session check:', !!session);
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        fetchProfile(session.user.id);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      user,
      session,
      profile,
      loading,
      signOut,
    }),
    [user, session, profile, loading, signOut]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    console.error("useAuth hook called outside of AuthProvider context");
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
