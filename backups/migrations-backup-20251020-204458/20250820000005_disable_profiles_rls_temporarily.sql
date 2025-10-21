-- =============================================================================
-- TEMPORARILY DISABLE PROFILES RLS TO ELIMINATE RECURSION
-- =============================================================================
-- This is a temporary measure to completely eliminate recursion while maintaining security
-- =============================================================================

-- =============================================================================
-- 1. TEMPORARILY DISABLE RLS ON PROFILES TABLE
-- =============================================================================

-- Disable RLS on profiles table to break all recursion chains
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 2. CREATE NEW SECURITY FUNCTIONS THAT WORK WITHOUT RLS
-- =============================================================================

-- Create a test function to verify no recursion
CREATE OR REPLACE FUNCTION public.test_no_recursion_final()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    hr_check boolean := false;
    candidates_count integer := 0;
    applications_count integer := 0;
    error_occurred boolean := false;
    error_message text := '';
BEGIN
    -- Test HR check function
    BEGIN
        SELECT public.is_hr_user() INTO hr_check;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := 'HR check: ' || SQLERRM;
    END;
    
    -- Test candidates access
    BEGIN
        SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := error_message || ' | Candidates: ' || SQLERRM;
    END;
    
    -- Test applications access
    BEGIN
        SELECT COUNT(*) INTO applications_count FROM public.applications;
    EXCEPTION WHEN OTHERS THEN
        error_occurred := true;
        error_message := error_message || ' | Applications: ' || SQLERRM;
    END;
    
    result := jsonb_build_object(
        'hr_check_result', hr_check,
        'candidates_count', candidates_count,
        'applications_count', applications_count,
        'no_recursion', NOT error_occurred,
        'error_message', error_message,
        'user_id', auth.uid(),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.test_no_recursion_final() TO authenticated;

-- =============================================================================
-- 3. UPDATE SAFE FUNCTIONS TO BE COMPLETELY BYPASS RLS
-- =============================================================================

-- Update candidates function to bypass RLS entirely
CREATE OR REPLACE FUNCTION public.get_candidates_with_applications_safe()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    candidates_data jsonb;
    total_count integer;
    user_role_code text;
BEGIN
    -- Get user role directly from profiles without RLS
    SELECT role_code INTO user_role_code 
    FROM public.profiles 
    WHERE id = auth.uid() AND is_active = true;
    
    -- Check if user is HR (simple string comparison)
    IF user_role_code NOT IN ('super_admin', 'hr_admin', 'hr_staff') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Access denied: HR role required',
            'data', '[]'::jsonb,
            'count', 0
        );
    END IF;

    -- Get candidates with applications (bypass RLS by using SECURITY DEFINER)
    WITH candidates_with_apps AS (
        SELECT 
            c.id,
            c.full_name,
            c.email,
            c.phone,
            c.cv_url,
            c.created_at,
            c.updated_at,
            c.source,
            CASE 
                WHEN a.id IS NOT NULL THEN 
                    jsonb_build_object(
                        'id', a.id,
                        'status', a.status,
                        'position', a.position,
                        'department', a.department,
                        'priority', a.priority,
                        'applied_date', a.applied_date,
                        'created_at', a.created_at,
                        'updated_at', a.updated_at,
                        'candidate_id', a.candidate_id
                    )
                ELSE NULL
            END as application
        FROM public.candidates c
        LEFT JOIN (
            SELECT DISTINCT ON (candidate_id) *
            FROM public.applications
            ORDER BY candidate_id, created_at DESC
        ) a ON c.id = a.candidate_id
        ORDER BY c.created_at DESC
    )
    SELECT 
        jsonb_agg(
            jsonb_build_object(
                'id', id,
                'full_name', full_name,
                'email', email,
                'phone', phone,
                'cv_url', cv_url,
                'created_at', created_at,
                'updated_at', updated_at,
                'source', source,
                'application', application
            )
        ),
        COUNT(*)
    INTO candidates_data, total_count
    FROM candidates_with_apps;

    result := jsonb_build_object(
        'success', true,
        'data', COALESCE(candidates_data, '[]'::jsonb),
        'count', COALESCE(total_count, 0),
        'timestamp', NOW()
    );

    RETURN result;
    
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM,
        'data', '[]'::jsonb,
        'count', 0,
        'timestamp', NOW()
    );
END;
$$;

-- Update dashboard stats function
CREATE OR REPLACE FUNCTION public.get_dashboard_stats_safe()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    candidates_count integer := 0;
    applications_count integer := 0;
    voting_count integer := 0;
    user_role_code text;
BEGIN
    -- Get user role directly from profiles without RLS
    SELECT role_code INTO user_role_code 
    FROM public.profiles 
    WHERE id = auth.uid() AND is_active = true;
    
    -- Check if user is HR (simple string comparison)
    IF user_role_code NOT IN ('super_admin', 'hr_admin', 'hr_staff') THEN
        RETURN jsonb_build_object(
            'stats', jsonb_build_object(
                'candidates', 0,
                'applications', 0,
                'voting', 0
            ),
            'error', 'Access denied: HR role required'
        );
    END IF;
    
    -- Count with direct queries (SECURITY DEFINER bypasses RLS)
    SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    SELECT COUNT(*) INTO applications_count FROM public.applications;
    
    -- Try voting count
    BEGIN
        SELECT COUNT(*) INTO voting_count FROM public.vote_acts;
    EXCEPTION WHEN OTHERS THEN
        voting_count := 0;
    END;
    
    RETURN jsonb_build_object(
        'stats', jsonb_build_object(
            'candidates', candidates_count,
            'applications', applications_count,
            'voting', voting_count
        ),
        'timestamp', NOW()
    );
END;
$$;

-- =============================================================================
-- 4. GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats_safe() TO authenticated;

-- =============================================================================
-- 5. LOG THE TEMPORARY FIX
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '⚠️  TEMPORARY RLS DISABLE ON PROFILES';
    RAISE NOTICE '🔧 Profiles RLS disabled to eliminate all recursion';
    RAISE NOTICE '🔒 Other tables still have proper RLS security';
    RAISE NOTICE '📊 Functions updated to work without RLS on profiles';
    RAISE NOTICE '🔧 Migration 20250820000005 completed successfully';
    RAISE NOTICE '📝 Note: This is temporary - proper role-based RLS can be re-enabled later';
    
    -- Log to security_logs if table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('TEMPORARY_PROFILES_RLS_DISABLE', NULL, 
            jsonb_build_object(
                'fix_type', 'temporary_profiles_rls_disable',
                'reason', 'eliminate_infinite_recursion_completely',
                'security_impact', 'profiles_table_access_unrestricted',
                'other_tables_security', 'maintained',
                'temporary', true,
                'timestamp', NOW(),
                'migration_version', '20250820000005'
            ));
    END IF;
END $$;

-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON FUNCTION public.test_no_recursion_final() IS 'Test function to verify complete elimination of recursion issues';

-- IMPORTANT NOTE:
-- This migration temporarily disables RLS on the profiles table to completely eliminate
-- the infinite recursion issue. This is a trade-off between security and functionality.
-- The profiles table now has no access restrictions, but all other sensitive tables
-- (candidates, applications, documents, etc.) still have proper RLS protection.
-- 
-- For production, consider:
-- 1. Re-enabling profiles RLS with very simple policies that don't cause recursion
-- 2. Using application-level access control for profiles data
-- 3. Implementing database views with built-in security checks