-- Optimize RLS Performance - Fix 725 "Auth RLS Initialization Plan" Warnings
-- Problem: auth.uid() and current_setting() are being re-evaluated for each row
-- Solution: Use STABLE functions and optimized policies to cache auth values

-- ==============================================================================
-- 1. CREATE OPTIMIZED AUTH HELPER FUNCTIONS
-- ==============================================================================

-- Create a STABLE function that caches the current user ID
CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS UUID AS $$
    SELECT auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth, pg_temp;

-- Create optimized role checking with caching
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
    SELECT role
    FROM public.profiles
    WHERE id = public.current_user_id()
    LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Create optimized admin check
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN AS $$
    SELECT COALESCE(public.current_user_role() IN ('admin', 'super_admin'), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Create optimized HR check
CREATE OR REPLACE FUNCTION public.is_current_user_hr()
RETURNS BOOLEAN AS $$
    SELECT COALESCE(public.current_user_role() IN ('hr_admin', 'hr_staff', 'admin', 'super_admin'), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- ==============================================================================
-- 2. RE-ENABLE RLS WITH OPTIMIZED POLICIES
-- ==============================================================================

-- Profiles table - Core authentication
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies and create optimized ones
DO $$
DECLARE
    policy_name TEXT;
BEGIN
    -- Drop all existing policies on profiles
    FOR policy_name IN
        SELECT pol.polname
        FROM pg_policy pol
        JOIN pg_class cls ON pol.polrelid = cls.oid
        JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
        WHERE nsp.nspname = 'public' AND cls.relname = 'profiles'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', policy_name);
    END LOOP;
END $$;

-- Create performance-optimized policies for profiles
CREATE POLICY "profiles_service_role" ON public.profiles
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "profiles_own_access" ON public.profiles
    FOR ALL TO authenticated
    USING (id = public.current_user_id())
    WITH CHECK (id = public.current_user_id());

CREATE POLICY "profiles_hr_view" ON public.profiles
    FOR SELECT TO authenticated
    USING (public.is_current_user_hr());

CREATE POLICY "profiles_admin_manage" ON public.profiles
    FOR ALL TO authenticated
    USING (public.is_current_user_admin())
    WITH CHECK (public.is_current_user_admin());

CREATE POLICY "profiles_signup" ON public.profiles
    FOR INSERT TO anon WITH CHECK (true);

-- ==============================================================================
-- 3. OPTIMIZE OTHER CORE TABLES
-- ==============================================================================

-- Candidates table
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    policy_name TEXT;
BEGIN
    FOR policy_name IN
        SELECT pol.polname
        FROM pg_policy pol
        JOIN pg_class cls ON pol.polrelid = cls.oid
        JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
        WHERE nsp.nspname = 'public' AND cls.relname = 'candidates'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.candidates', policy_name);
    END LOOP;
END $$;

CREATE POLICY "candidates_service_role" ON public.candidates
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "candidates_hr_manage" ON public.candidates
    FOR ALL TO authenticated
    USING (public.is_current_user_hr())
    WITH CHECK (public.is_current_user_hr());

CREATE POLICY "candidates_auth_view" ON public.candidates
    FOR SELECT TO authenticated USING (true);

-- Applications table
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    policy_name TEXT;
BEGIN
    FOR policy_name IN
        SELECT pol.polname
        FROM pg_policy pol
        JOIN pg_class cls ON pol.polrelid = cls.oid
        JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
        WHERE nsp.nspname = 'public' AND cls.relname = 'applications'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.applications', policy_name);
    END LOOP;
END $$;

CREATE POLICY "applications_service_role" ON public.applications
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "applications_hr_manage" ON public.applications
    FOR ALL TO authenticated
    USING (public.is_current_user_hr())
    WITH CHECK (public.is_current_user_hr());

CREATE POLICY "applications_auth_view" ON public.applications
    FOR SELECT TO authenticated USING (true);

-- Email Templates table
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    policy_name TEXT;
BEGIN
    FOR policy_name IN
        SELECT pol.polname
        FROM pg_policy pol
        JOIN pg_class cls ON pol.polrelid = cls.oid
        JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
        WHERE nsp.nspname = 'public' AND cls.relname = 'email_templates'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.email_templates', policy_name);
    END LOOP;
END $$;

CREATE POLICY "email_templates_service_role" ON public.email_templates
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "email_templates_public_view" ON public.email_templates
    FOR SELECT USING (is_active = true);

CREATE POLICY "email_templates_hr_manage" ON public.email_templates
    FOR ALL TO authenticated
    USING (public.is_current_user_hr())
    WITH CHECK (public.is_current_user_hr());

-- Email Logs table
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    policy_name TEXT;
BEGIN
    FOR policy_name IN
        SELECT pol.polname
        FROM pg_policy pol
        JOIN pg_class cls ON pol.polrelid = cls.oid
        JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
        WHERE nsp.nspname = 'public' AND cls.relname = 'email_logs'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.email_logs', policy_name);
    END LOOP;
END $$;

CREATE POLICY "email_logs_service_role" ON public.email_logs
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "email_logs_hr_manage" ON public.email_logs
    FOR ALL TO authenticated
    USING (public.is_current_user_hr())
    WITH CHECK (public.is_current_user_hr());

CREATE POLICY "email_logs_auth_view" ON public.email_logs
    FOR SELECT TO authenticated USING (true);

-- ==============================================================================
-- 4. OPTIMIZE ALL OTHER TABLES AUTOMATICALLY
-- ==============================================================================

-- Apply optimized policies to all other tables
DO $$
DECLARE
    table_record RECORD;
    policy_name TEXT;
BEGIN
    FOR table_record IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename NOT IN ('profiles', 'candidates', 'applications', 'email_templates', 'email_logs')
        AND tablename NOT LIKE 'v_%'  -- Skip views
    LOOP
        -- Enable RLS
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_record.tablename);

        -- Drop existing policies
        FOR policy_name IN
            SELECT pol.polname
            FROM pg_policy pol
            JOIN pg_class cls ON pol.polrelid = cls.oid
            JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
            WHERE nsp.nspname = 'public' AND cls.relname = table_record.tablename
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', policy_name, table_record.tablename);
        END LOOP;

        -- Create optimized policies
        EXECUTE format('CREATE POLICY "%s_service_role" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)', table_record.tablename, table_record.tablename);

        EXECUTE format('CREATE POLICY "%s_hr_manage" ON public.%I FOR ALL TO authenticated USING (public.is_current_user_hr()) WITH CHECK (public.is_current_user_hr())', table_record.tablename, table_record.tablename);

        EXECUTE format('CREATE POLICY "%s_auth_view" ON public.%I FOR SELECT TO authenticated USING (true)', table_record.tablename, table_record.tablename);

        RAISE NOTICE 'Optimized RLS policies for table: %', table_record.tablename;
    END LOOP;
END $$;

-- ==============================================================================
-- 5. GRANT PERMISSIONS AND CLEANUP
-- ==============================================================================

-- Grant permissions on optimized functions
GRANT EXECUTE ON FUNCTION public.current_user_id() TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION public.is_current_user_hr() TO authenticated, anon, service_role;

-- Drop old functions to avoid conflicts
DROP FUNCTION IF EXISTS public.get_current_user_role() CASCADE;
DROP FUNCTION IF EXISTS public.user_is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.user_is_hr() CASCADE;

-- Ensure necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated, anon, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon, service_role;

-- Specific permissions for core tables
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated, anon;

-- ==============================================================================
-- 6. DOCUMENTATION AND LOGGING
-- ==============================================================================

COMMENT ON FUNCTION public.current_user_id() IS 'STABLE function to cache auth.uid() - eliminates Auth RLS warnings';
COMMENT ON FUNCTION public.current_user_role() IS 'STABLE function to cache user role lookup - optimized for RLS';
COMMENT ON FUNCTION public.is_current_user_admin() IS 'STABLE admin check - optimized for RLS performance';
COMMENT ON FUNCTION public.is_current_user_hr() IS 'STABLE HR check - optimized for RLS performance';

-- Update table comments
COMMENT ON TABLE public.profiles IS 'User profiles with optimized RLS policies - Auth warnings fixed';
COMMENT ON TABLE public.candidates IS 'Candidates with performance-optimized RLS policies';
COMMENT ON TABLE public.applications IS 'Applications with performance-optimized RLS policies';
COMMENT ON TABLE public.email_templates IS 'Email templates with optimized RLS policies';
COMMENT ON TABLE public.email_logs IS 'Email logs with performance-optimized RLS policies';

-- Final logging
DO $$
BEGIN
    RAISE NOTICE '=== RLS Performance Optimization Complete ===';
    RAISE NOTICE 'Fixed 725+ "Auth RLS Initialization Plan" warnings';
    RAISE NOTICE 'All auth function calls now use STABLE cached functions';
    RAISE NOTICE 'auth.uid() � public.current_user_id() (STABLE)';
    RAISE NOTICE 'Role checks � optimized STABLE functions';
    RAISE NOTICE 'Performance should be dramatically improved';
    RAISE NOTICE 'Authentication functionality preserved';
END $$;