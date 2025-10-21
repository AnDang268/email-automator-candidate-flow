-- =============================================================================
-- FIX ANONYMOUS ACCESS TO FUNCTIONS - CRITICAL SECURITY FIX
-- =============================================================================
-- This migration fixes the critical security issue where anonymous users
-- can access sensitive functions
-- =============================================================================

-- =============================================================================
-- 1. FIX AUTHENTICATION CHECK IN SAFE FUNCTIONS
-- =============================================================================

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
    current_user_id uuid;
BEGIN
    -- CRITICAL: Check if user is authenticated first
    SELECT auth.uid() INTO current_user_id;
    
    IF current_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Authentication required',
            'data', '[]'::jsonb,
            'count', 0
        );
    END IF;
    
    -- Get user role directly from profiles
    SELECT role_code INTO user_role_code 
    FROM public.profiles 
    WHERE id = current_user_id AND is_active = true;
    
    -- Check if user is HR (require specific HR role)
    IF user_role_code NOT IN ('super_admin', 'hr_admin', 'hr_staff') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Access denied: HR role required',
            'data', '[]'::jsonb,
            'count', 0
        );
    END IF;

    -- Get candidates with applications (only for authenticated HR users)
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
    current_user_id uuid;
BEGIN
    -- CRITICAL: Check if user is authenticated first
    SELECT auth.uid() INTO current_user_id;
    
    IF current_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'stats', jsonb_build_object(
                'candidates', 0,
                'applications', 0,
                'voting', 0
            ),
            'error', 'Authentication required'
        );
    END IF;
    
    -- Get user role directly from profiles
    SELECT role_code INTO user_role_code 
    FROM public.profiles 
    WHERE id = current_user_id AND is_active = true;
    
    -- Check if user is HR (require specific HR role)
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
    
    -- Count with direct queries (only for authenticated HR users)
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
-- 2. UPDATE OTHER SECURITY FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_hr_user(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT CASE 
    WHEN user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 
      FROM public.profiles 
      WHERE id = user_id 
      AND role_code IN ('super_admin', 'hr_admin', 'hr_staff')
      AND is_active = true
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.test_user_permissions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    user_info jsonb;
    candidates_count integer := 0;
    applications_count integer := 0;
    current_user_id uuid;
BEGIN
    -- Check if user is authenticated
    SELECT auth.uid() INTO current_user_id;
    
    IF current_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'error', 'Authentication required',
            'user_info', null,
            'permissions_test', jsonb_build_object(
                'candidates_count', 0,
                'applications_count', 0,
                'can_access_candidates', false,
                'can_access_applications', false
            )
        );
    END IF;
    
    -- Get current user info
    SELECT jsonb_build_object(
        'user_id', p.id,
        'email', p.email,
        'role', p.role,
        'role_code', p.role_code,
        'is_active', p.is_active
    ) INTO user_info
    FROM public.profiles p 
    WHERE p.id = current_user_id;
    
    -- Test access to candidates and applications (only if HR)
    IF public.is_hr_user() THEN
        BEGIN
            SELECT COUNT(*) INTO candidates_count FROM public.candidates;
        EXCEPTION WHEN OTHERS THEN
            candidates_count := -1; -- Error indicator
        END;
        
        BEGIN
            SELECT COUNT(*) INTO applications_count FROM public.applications;
        EXCEPTION WHEN OTHERS THEN
            applications_count := -1; -- Error indicator
        END;
    END IF;
    
    result := jsonb_build_object(
        'user_info', user_info,
        'permissions_test', jsonb_build_object(
            'candidates_count', candidates_count,
            'applications_count', applications_count,
            'can_access_candidates', candidates_count >= 0,
            'can_access_applications', applications_count >= 0
        ),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- =============================================================================
-- 3. REVOKE PUBLIC ACCESS TO SENSITIVE FUNCTIONS
-- =============================================================================

-- Revoke public access and grant only to authenticated users
REVOKE EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats_safe() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.test_user_permissions() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_hr_user(uuid) FROM PUBLIC;

-- Grant execute only to authenticated users
GRANT EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats_safe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.test_user_permissions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_hr_user(uuid) TO authenticated;

-- =============================================================================
-- 4. LOG THE CRITICAL SECURITY FIX
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🚨 CRITICAL SECURITY FIX APPLIED';
    RAISE NOTICE '🔒 Anonymous access to sensitive functions blocked';
    RAISE NOTICE '✅ Authentication checks added to all functions';
    RAISE NOTICE '👮 HR role verification enhanced';
    RAISE NOTICE '📊 Function permissions restricted to authenticated users only';
    RAISE NOTICE '🔧 Migration 20250820000006 completed successfully';
    
    -- Log to security_logs if table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('CRITICAL_ANONYMOUS_ACCESS_FIX', NULL, 
            jsonb_build_object(
                'fix_type', 'block_anonymous_function_access',
                'security_issue', 'anonymous_users_could_access_sensitive_functions',
                'fixes_applied', ARRAY[
                    'added_authentication_checks_to_all_functions',
                    'enhanced_hr_role_verification',
                    'revoked_public_function_permissions',
                    'restricted_function_access_to_authenticated_only'
                ],
                'severity', 'critical',
                'timestamp', NOW(),
                'migration_version', '20250820000006'
            ));
    END IF;
END $$;

-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON FUNCTION public.get_candidates_with_applications_safe() IS 'Secure function to get candidates data - requires authentication and HR role';
COMMENT ON FUNCTION public.get_dashboard_stats_safe() IS 'Secure function to get dashboard stats - requires authentication and HR role';
COMMENT ON FUNCTION public.test_user_permissions() IS 'Test function for user permissions - requires authentication';
COMMENT ON FUNCTION public.is_hr_user(uuid) IS 'Check if user has HR role - requires authentication';

-- CRITICAL SECURITY FIX:
-- This migration addresses the critical security vulnerability where anonymous users
-- could access sensitive functions and data. All functions now require proper
-- authentication and HR role verification.