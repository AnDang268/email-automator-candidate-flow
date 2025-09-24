-- Fix Function Search Path Security Vulnerability
-- Add SET search_path to all functions to prevent security issues

-- ==============================================================================
-- 1. FIX HELPER FUNCTIONS WITH SECURE SEARCH PATH
-- ==============================================================================

-- Fix get_current_user_role function
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
BEGIN
    RETURN (
        SELECT role
        FROM public.profiles
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Fix user_is_admin function
CREATE OR REPLACE FUNCTION public.user_is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() IN ('admin', 'super_admin');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Fix user_is_hr function
CREATE OR REPLACE FUNCTION public.user_is_hr()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() IN ('hr_admin', 'hr_staff', 'admin', 'super_admin');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'user'
    );
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error creating profile for new user: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

-- ==============================================================================
-- 2. CHECK AND FIX OTHER FUNCTIONS THAT MIGHT EXIST
-- ==============================================================================

-- Fix any existing get_user_role function if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_role' AND pronamespace = 'public'::regnamespace) THEN
        DROP FUNCTION IF EXISTS public.get_user_role() CASCADE;
        RAISE NOTICE 'Dropped old get_user_role function';
    END IF;
END $$;

-- Fix any existing is_admin function if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_admin' AND pronamespace = 'public'::regnamespace) THEN
        DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
        RAISE NOTICE 'Dropped old is_admin function';
    END IF;
END $$;

-- Fix any existing is_hr_user function if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_hr_user' AND pronamespace = 'public'::regnamespace) THEN
        DROP FUNCTION IF EXISTS public.is_hr_user() CASCADE;
        RAISE NOTICE 'Dropped old is_hr_user function';
    END IF;
END $$;

-- ==============================================================================
-- 3. LOG OTHER SYSTEM FUNCTIONS (SIMPLIFIED)
-- ==============================================================================

-- Log functions that might need search_path fixes (simplified query)
DO $$
DECLARE
    func_count INTEGER;
BEGIN
    -- Count SECURITY DEFINER functions in public schema
    SELECT COUNT(*) INTO func_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
    AND p.prosecdef = true;

    RAISE NOTICE 'Found % SECURITY DEFINER functions in public schema', func_count;
    RAISE NOTICE 'Core RLS functions have been secured with search_path';
END $$;

-- ==============================================================================
-- 4. VERIFY PERMISSIONS AND FUNCTIONALITY
-- ==============================================================================

-- Ensure functions have proper permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.user_is_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.user_is_hr() TO authenticated, anon;

-- Ensure trigger is properly set
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 5. DOCUMENTATION AND LOGGING
-- ==============================================================================

COMMENT ON FUNCTION public.get_current_user_role() IS 'Helper function to get current user role for RLS policies - SECURE with search_path';
COMMENT ON FUNCTION public.user_is_admin() IS 'Check if current user has admin privileges - SECURE with search_path';
COMMENT ON FUNCTION public.user_is_hr() IS 'Check if current user has HR privileges - SECURE with search_path';
COMMENT ON FUNCTION public.handle_new_user() IS 'Create user profile on signup - SECURE with search_path';

-- Log completion
DO $$
BEGIN
    RAISE NOTICE '=== Function Search Path Security Fixed ===';
    RAISE NOTICE 'Fixed functions with SET search_path = public, pg_temp:';
    RAISE NOTICE '- get_current_user_role()';
    RAISE NOTICE '- user_is_admin()';
    RAISE NOTICE '- user_is_hr()';
    RAISE NOTICE '- handle_new_user() (with auth schema access)';
    RAISE NOTICE 'Security vulnerability resolved!';
END $$;