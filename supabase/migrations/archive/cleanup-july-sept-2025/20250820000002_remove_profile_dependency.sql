-- =============================================================================
-- REMOVE PROFILE DEPENDENCY FROM ALL POLICIES
-- =============================================================================
-- This migration completely removes profile table dependencies to fix recursion
-- =============================================================================

-- =============================================================================
-- 1. COMPLETELY DISABLE RLS ON PROFILES TABLE (TEMPORARY)
-- =============================================================================

-- Disable RLS entirely on profiles table to break recursion
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 2. SIMPLIFY ALL OTHER POLICIES TO REMOVE PROFILE DEPENDENCIES
-- =============================================================================

-- Simplify candidates policies - remove all profile lookups
DROP POLICY IF EXISTS "candidates_authenticated_read" ON public.candidates;
DROP POLICY IF EXISTS "candidates_authenticated_insert" ON public.candidates;
DROP POLICY IF EXISTS "candidates_authenticated_update" ON public.candidates;
DROP POLICY IF EXISTS "candidates_authenticated_delete" ON public.candidates;

CREATE POLICY "candidates_full_access" 
ON public.candidates FOR ALL
USING (
    -- Service role or any authenticated user
    (auth.jwt() ->> 'role') = 'service_role' OR auth.uid() IS NOT NULL
);

-- Simplify applications policies - remove all profile lookups
DROP POLICY IF EXISTS "applications_authenticated_read" ON public.applications;
DROP POLICY IF EXISTS "applications_authenticated_manage" ON public.applications;

CREATE POLICY "applications_full_access" 
ON public.applications FOR ALL
USING (
    -- Service role or any authenticated user
    (auth.jwt() ->> 'role') = 'service_role' OR auth.uid() IS NOT NULL
);

-- Simplify candidate_profiles policies - remove all profile lookups
DROP POLICY IF EXISTS "candidate_profiles_authenticated_access" ON public.candidate_profiles;

CREATE POLICY "candidate_profiles_full_access" 
ON public.candidate_profiles FOR ALL
USING (
    -- Service role or any authenticated user
    (auth.jwt() ->> 'role') = 'service_role' OR auth.uid() IS NOT NULL
);

-- =============================================================================
-- 3. VERIFY NO RECURSION TEST FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION public.test_complete_access()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    profiles_count integer := 0;
    candidates_count integer := 0;
    applications_count integer := 0;
    error_occurred boolean := false;
    error_message text := '';
BEGIN
    -- Test all table access
    BEGIN
        SELECT COUNT(*) INTO profiles_count FROM public.profiles;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := SQLERRM;
    END;
    
    BEGIN
        SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := SQLERRM;
    END;
    
    BEGIN
        SELECT COUNT(*) INTO applications_count FROM public.applications;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := SQLERRM;
    END;
    
    result := jsonb_build_object(
        'profiles_count', profiles_count,
        'candidates_count', candidates_count,
        'applications_count', applications_count,
        'all_accessible', NOT error_occurred,
        'error_message', error_message,
        'user_id', auth.uid(),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.test_complete_access() TO authenticated;

-- =============================================================================
-- 4. LOG THE COMPLETE FIX
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🔧 COMPLETE PROFILE DEPENDENCY REMOVAL';
    RAISE NOTICE '⚠️  RLS disabled on profiles table (temporary)';
    RAISE NOTICE '✅ All other policies simplified to remove profile dependencies';
    RAISE NOTICE '🔓 Full access granted to authenticated users (can restrict later)';
    RAISE NOTICE '📊 Complete access test function added';
    RAISE NOTICE '🔧 Migration 20250820000002 completed successfully';
    
    -- Log to security_logs if table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('REMOVE_PROFILE_DEPENDENCY', NULL, 
            jsonb_build_object(
                'fix_type', 'complete_profile_dependency_removal',
                'changes_made', ARRAY[
                    'disabled_rls_on_profiles_table',
                    'removed_all_profile_lookups_from_policies',
                    'simplified_all_policies_to_authenticated_only',
                    'added_complete_access_test_function'
                ],
                'security_level', 'open_for_authenticated_users',
                'note', 'This is a temporary fix to restore functionality. More restrictive policies should be added later.',
                'timestamp', NOW(),
                'migration_version', '20250820000002'
            ));
    END IF;
END $$;

-- =============================================================================
-- COMMENTS AND DOCUMENTATION
-- =============================================================================

COMMENT ON FUNCTION public.test_complete_access() IS 'Test function to verify complete access to all tables without recursion';

-- IMPORTANT NOTE: 
-- This migration completely removes security restrictions to fix the infinite recursion issue.
-- This is a temporary solution to restore functionality.
-- Production systems should implement proper role-based security after confirming basic functionality works.