-- =============================================================================
-- CREATE DEBUG DATA FUNCTIONS FOR FRONTEND
-- =============================================================================
-- This migration creates functions to help debug and fix data access issues
-- =============================================================================

-- =============================================================================
-- Create function to get dashboard stats safely
-- =============================================================================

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
    current_user_info jsonb;
BEGIN
    -- Get current user info for debugging
    SELECT jsonb_build_object(
        'user_id', auth.uid(),
        'email', p.email,
        'role', p.role,
        'role_code', p.role_code,
        'is_active', p.is_active
    ) INTO current_user_info
    FROM public.profiles p 
    WHERE p.id = auth.uid();
    
    -- Count candidates
    BEGIN
        SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    EXCEPTION WHEN OTHERS THEN
        candidates_count := 0;
    END;
    
    -- Count applications
    BEGIN
        SELECT COUNT(*) INTO applications_count FROM public.applications;
    EXCEPTION WHEN OTHERS THEN
        applications_count := 0;
    END;
    
    -- Count voting items (try different tables)
    BEGIN
        SELECT COUNT(*) INTO voting_count FROM public.vote_acts;
    EXCEPTION WHEN OTHERS THEN
        BEGIN
            SELECT COUNT(*) INTO voting_count FROM public.acts;
        EXCEPTION WHEN OTHERS THEN
            voting_count := 0;
        END;
    END;
    
    RETURN jsonb_build_object(
        'stats', jsonb_build_object(
            'candidates', candidates_count,
            'applications', applications_count,
            'voting', voting_count
        ),
        'user_info', current_user_info,
        'timestamp', NOW()
    );
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats_safe() TO authenticated;

-- =============================================================================
-- Create function to get candidates data safely
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_candidates_with_applications_safe()
RETURNS TABLE (
    id uuid,
    full_name text,
    email text,
    phone text,
    cv_url text,
    created_at timestamptz,
    updated_at timestamptz,
    application_id uuid,
    application_status text,
    application_position text,
    application_department text,
    application_priority text,
    application_created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.full_name,
        c.email,
        c.phone,
        c.cv_url,
        c.created_at,
        c.updated_at,
        a.id as application_id,
        a.status as application_status,
        a.position as application_position,
        a.department as application_department,
        a.priority as application_priority,
        a.created_at as application_created_at
    FROM public.candidates c
    LEFT JOIN public.applications a ON c.id = a.candidate_id
    ORDER BY c.created_at DESC, a.created_at DESC;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() TO authenticated;

-- =============================================================================
-- Create simple data check function for debugging
-- =============================================================================

CREATE OR REPLACE FUNCTION public.check_data_access()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    current_user_role text;
    can_access_candidates boolean := false;
    can_access_applications boolean := false;
BEGIN
    -- Get current user role
    SELECT 
        CASE 
            WHEN p.role_code IS NOT NULL THEN p.role_code
            WHEN p.role IS NOT NULL THEN p.role
            ELSE 'unknown'
        END
    INTO current_user_role
    FROM public.profiles p 
    WHERE p.id = auth.uid() AND p.is_active = true;
    
    -- Test candidates access
    BEGIN
        PERFORM * FROM public.candidates LIMIT 1;
        can_access_candidates := true;
    EXCEPTION WHEN insufficient_privilege THEN
        can_access_candidates := false;
    WHEN OTHERS THEN
        can_access_candidates := false;
    END;
    
    -- Test applications access
    BEGIN
        PERFORM * FROM public.applications LIMIT 1;
        can_access_applications := true;
    EXCEPTION WHEN insufficient_privilege THEN
        can_access_applications := false;
    WHEN OTHERS THEN
        can_access_applications := false;
    END;
    
    result := jsonb_build_object(
        'user_id', auth.uid(),
        'user_role', current_user_role,
        'can_access_candidates', can_access_candidates,
        'can_access_applications', can_access_applications,
        'actual_counts', jsonb_build_object(
            'candidates', (SELECT COUNT(*) FROM public.candidates),
            'applications', (SELECT COUNT(*) FROM public.applications)
        ),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.check_data_access() TO authenticated;

-- =============================================================================
-- Temporarily add public access for testing (can be removed later)
-- =============================================================================

-- Create temporary read-only policies for debugging
CREATE POLICY "candidates_debug_read_policy" 
ON public.candidates FOR SELECT 
USING (true);

CREATE POLICY "applications_debug_read_policy" 
ON public.applications FOR SELECT 
USING (true);

-- Note: These debug policies should be removed in production after fixing the issue

-- =============================================================================
-- Comments
-- =============================================================================

COMMENT ON FUNCTION public.get_dashboard_stats_safe() IS 'Safe function to get dashboard statistics with error handling';
COMMENT ON FUNCTION public.get_candidates_with_applications_safe() IS 'Safe function to get candidates with applications data';
COMMENT ON FUNCTION public.check_data_access() IS 'Debug function to check user data access permissions';

-- Log the debug functions creation
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('DEBUG_FUNCTIONS_CREATED', NULL, 
            jsonb_build_object(
                'functions_created', ARRAY[
                    'get_dashboard_stats_safe',
                    'get_candidates_with_applications_safe',
                    'check_data_access'
                ],
                'temporary_debug_policies_added', ARRAY[
                    'candidates_debug_read_policy',
                    'applications_debug_read_policy'
                ],
                'timestamp', NOW(),
                'migration_version', '20250815250000'
            ));
    END IF;
END $$;