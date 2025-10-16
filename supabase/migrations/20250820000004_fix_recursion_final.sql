-- =============================================================================
-- FIX INFINITE RECURSION ISSUE FINAL
-- =============================================================================
-- This migration completely fixes the recursion issue by using direct role checks
-- =============================================================================

-- =============================================================================
-- 1. CREATE A SIMPLE ROLE CHECK WITHOUT RECURSION
-- =============================================================================

-- Create a simple role check that doesn't use RLS policies
CREATE OR REPLACE FUNCTION public.is_hr_user(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = user_id 
    AND role_code IN ('super_admin', 'hr_admin', 'hr_staff')
    AND is_active = true
  );
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.is_hr_user(uuid) TO authenticated;

-- =============================================================================
-- 2. COMPLETELY REBUILD POLICIES WITHOUT RECURSION
-- =============================================================================

-- Drop ALL existing policies
DROP POLICY IF EXISTS "profiles_own_data_only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_update_only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_service_insert_only" ON public.profiles;
DROP POLICY IF EXISTS "candidates_hr_and_owner_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_insert" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_update" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_delete" ON public.candidates;
DROP POLICY IF EXISTS "applications_hr_access_only" ON public.applications;
DROP POLICY IF EXISTS "applications_hr_manage" ON public.applications;
DROP POLICY IF EXISTS "applications_hr_update" ON public.applications;
DROP POLICY IF EXISTS "applications_hr_delete" ON public.applications;
DROP POLICY IF EXISTS "candidate_profiles_restricted_access" ON public.candidate_profiles;
DROP POLICY IF EXISTS "candidate_profiles_hr_manage" ON public.candidate_profiles;
DROP POLICY IF EXISTS "email_logs_hr_only" ON public.email_logs;
DROP POLICY IF EXISTS "email_logs_hr_manage" ON public.email_logs;
DROP POLICY IF EXISTS "documents_restricted_access" ON public.documents;
DROP POLICY IF EXISTS "documents_hr_manage" ON public.documents;
DROP POLICY IF EXISTS "hr_actions_admin_only" ON public.hr_actions;
DROP POLICY IF EXISTS "hr_actions_admin_manage" ON public.hr_actions;

-- =============================================================================
-- 3. SECURE PROFILES TABLE WITHOUT RECURSION
-- =============================================================================

CREATE POLICY "profiles_secure_access"
ON public.profiles FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can see their own profile
    id = auth.uid()
);

CREATE POLICY "profiles_own_update"
ON public.profiles FOR UPDATE
USING (
    -- Service role can update everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can update their own profile
    id = auth.uid()
);

CREATE POLICY "profiles_service_insert"
ON public.profiles FOR INSERT
WITH CHECK (
    -- Only service role can insert (for auth triggers)
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 4. SECURE OTHER TABLES WITH SIMPLE CHECKS
-- =============================================================================

-- Candidates table - secure but functional
CREATE POLICY "candidates_hr_access"
ON public.candidates FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can access (using function to avoid recursion)
    public.is_hr_user()
);

CREATE POLICY "candidates_hr_modify"
ON public.candidates FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can modify
    public.is_hr_user()
);

-- Applications table - secure but functional
CREATE POLICY "applications_hr_access"
ON public.applications FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can access
    public.is_hr_user()
);

CREATE POLICY "applications_hr_modify"
ON public.applications FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can modify
    public.is_hr_user()
);

-- Candidate profiles table - secure but functional
CREATE POLICY "candidate_profiles_hr_access"
ON public.candidate_profiles FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can access
    public.is_hr_user()
);

CREATE POLICY "candidate_profiles_hr_modify"
ON public.candidate_profiles FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can modify
    public.is_hr_user()
);

-- Email logs table - highly restricted
CREATE POLICY "email_logs_hr_only_access"
ON public.email_logs FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Only HR users can access email logs
    public.is_hr_user()
);

CREATE POLICY "email_logs_hr_only_modify"
ON public.email_logs FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Only HR users can modify email logs
    public.is_hr_user()
);

-- Documents table - secure access
CREATE POLICY "documents_hr_access"
ON public.documents FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can access documents
    public.is_hr_user()
);

CREATE POLICY "documents_hr_modify"
ON public.documents FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- HR users can modify documents
    public.is_hr_user()
);

-- HR actions table - admin only
CREATE POLICY "hr_actions_admin_access"
ON public.hr_actions FOR SELECT
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Only admin HR users can access HR actions
    EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role_code IN ('super_admin', 'hr_admin')
        AND is_active = true
    )
);

CREATE POLICY "hr_actions_admin_modify"
ON public.hr_actions FOR ALL
USING (
    -- Service role can do everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Only admin HR users can modify HR actions
    EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role_code IN ('super_admin', 'hr_admin')
        AND is_active = true
    )
);

-- =============================================================================
-- 5. UPDATE FUNCTIONS TO USE NEW ROLE CHECK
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
BEGIN
    -- Check if user is HR
    IF NOT public.is_hr_user() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Access denied: HR role required',
            'data', '[]'::jsonb,
            'count', 0
        );
    END IF;

    -- Get candidates with applications (direct query without RLS issues)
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
BEGIN
    -- Check if user is HR
    IF NOT public.is_hr_user() THEN
        RETURN jsonb_build_object(
            'stats', jsonb_build_object(
                'candidates', 0,
                'applications', 0,
                'voting', 0
            ),
            'error', 'Access denied: HR role required'
        );
    END IF;
    
    -- Count with direct queries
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

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_candidates_with_applications_safe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats_safe() TO authenticated;

-- =============================================================================
-- 6. LOG THE FINAL FIX
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🔧 FINAL RECURSION FIX APPLIED';
    RAISE NOTICE '✅ Infinite recursion completely eliminated';
    RAISE NOTICE '🔒 Security policies rebuilt without recursion';
    RAISE NOTICE '👮 Role-based access using simple function checks';
    RAISE NOTICE '📊 All functions updated to work without RLS conflicts';
    RAISE NOTICE '🔧 Migration 20250820000004 completed successfully';
    
    -- Log to security_logs if table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('FINAL_RECURSION_FIX', NULL, 
            jsonb_build_object(
                'fix_type', 'eliminate_infinite_recursion_completely',
                'approach', 'simple_role_function_without_rls_dependency',
                'security_maintained', true,
                'functionality_restored', true,
                'timestamp', NOW(),
                'migration_version', '20250820000004'
            ));
    END IF;
END $$;

-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON FUNCTION public.is_hr_user(uuid) IS 'Simple HR role check without RLS recursion, used by all security policies';

-- This migration completely eliminates the infinite recursion issue while maintaining security
-- by using a simple role check function that doesn't depend on RLS policies