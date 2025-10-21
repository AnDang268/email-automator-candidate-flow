-- =============================================================================
-- FIX DASHBOARD DATA ACCESS ISSUES
-- =============================================================================
-- This migration fixes RLS policies that are preventing dashboard data access
-- =============================================================================

-- =============================================================================
-- Clean up conflicting debug policies first
-- =============================================================================

DROP POLICY IF EXISTS "candidates_debug_read_policy" ON public.candidates;
DROP POLICY IF EXISTS "applications_debug_read_policy" ON public.applications;

-- =============================================================================
-- Fix candidates table policies
-- =============================================================================

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "candidates_select_policy" ON public.candidates;

-- Create comprehensive policy for candidates table
CREATE POLICY "candidates_select_policy" 
ON public.candidates FOR SELECT 
USING (
  -- Service role can access everything
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- Admin users can view all candidates
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND (
      p.role IN ('admin', 'hr_admin', 'hr_staff') OR
      p.role_code IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
    )
    AND p.is_active = true
  ) OR
  
  -- Candidates can see their own data
  email = (
    SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()
  )
);

-- =============================================================================
-- Fix applications table policies  
-- =============================================================================

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "applications_select_policy" ON public.applications;

-- Create comprehensive policy for applications table
CREATE POLICY "applications_select_policy" 
ON public.applications FOR SELECT 
USING (
  -- Service role can access everything
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- Admin users can view all applications
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND (
      p.role IN ('admin', 'hr_admin', 'hr_staff') OR
      p.role_code IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
    )
    AND p.is_active = true
  ) OR
  
  -- Candidates can see applications for their email
  candidate_id IN (
    SELECT c.id FROM public.candidates c
    INNER JOIN public.profiles p ON p.email = c.email
    WHERE p.id = auth.uid()
  )
);

-- =============================================================================
-- Ensure admin account has proper access
-- =============================================================================

-- Update admin profile to ensure proper role
DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    -- Find admin user
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'andang0376435133@gmail.com';
    
    IF admin_user_id IS NOT NULL THEN
        -- Ensure profile exists with proper admin role
        INSERT INTO public.profiles (id, email, full_name, role, role_code, is_active, created_at, updated_at)
        VALUES (
            admin_user_id,
            'andang0376435133@gmail.com',
            'System Administrator',
            'admin',
            'super_admin',
            true,
            NOW(),
            NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
            role = 'admin',
            role_code = 'super_admin',
            is_active = true,
            full_name = 'System Administrator',
            updated_at = NOW();
            
        RAISE NOTICE 'Admin account updated with super_admin role: %', admin_user_id;
    ELSE
        RAISE NOTICE 'Admin user not found in auth.users table';
    END IF;
END $$;

-- =============================================================================
-- Create improved safe dashboard stats function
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
    has_admin_access boolean := false;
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
    
    -- Check if user has admin access
    SELECT EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND (
            p.role IN ('admin', 'hr_admin', 'hr_staff') OR
            p.role_code IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        )
        AND p.is_active = true
    ) INTO has_admin_access;
    
    -- If admin access, count all records directly
    IF has_admin_access THEN
        -- Count candidates (admin access)
        SELECT COUNT(*) INTO candidates_count FROM public.candidates;
        
        -- Count applications (admin access)
        SELECT COUNT(*) INTO applications_count FROM public.applications;
        
        -- Count voting items (admin access)
        BEGIN
            SELECT COUNT(*) INTO voting_count FROM public.vote_acts;
        EXCEPTION WHEN OTHERS THEN
            BEGIN
                SELECT COUNT(*) INTO voting_count FROM public.acts;
            EXCEPTION WHEN OTHERS THEN
                voting_count := 0;
            END;
        END;
    ELSE
        -- Non-admin users get limited stats
        candidates_count := 0;
        applications_count := 0;
        voting_count := 0;
    END IF;
    
    RETURN jsonb_build_object(
        'stats', jsonb_build_object(
            'candidates', candidates_count,
            'applications', applications_count,
            'voting', voting_count
        ),
        'user_info', current_user_info,
        'has_admin_access', has_admin_access,
        'timestamp', NOW()
    );
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats_safe() TO authenticated;

-- =============================================================================
-- Create function to test current user permissions
-- =============================================================================

CREATE OR REPLACE FUNCTION public.test_user_permissions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
    user_profile record;
    can_access_candidates boolean := false;
    can_access_applications boolean := false;
    candidate_count integer := 0;
    application_count integer := 0;
BEGIN
    -- Get user profile
    SELECT * INTO user_profile
    FROM public.profiles 
    WHERE id = auth.uid();
    
    -- Test candidates access
    BEGIN
        SELECT COUNT(*) INTO candidate_count FROM public.candidates LIMIT 1;
        can_access_candidates := true;
    EXCEPTION WHEN OTHERS THEN
        can_access_candidates := false;
        candidate_count := 0;
    END;
    
    -- Test applications access
    BEGIN
        SELECT COUNT(*) INTO application_count FROM public.applications LIMIT 1;
        can_access_applications := true;
    EXCEPTION WHEN OTHERS THEN
        can_access_applications := false;
        application_count := 0;
    END;
    
    result := jsonb_build_object(
        'user_id', auth.uid(),
        'user_profile', to_jsonb(user_profile),
        'permissions', jsonb_build_object(
            'can_access_candidates', can_access_candidates,
            'can_access_applications', can_access_applications
        ),
        'counts', jsonb_build_object(
            'candidates', candidate_count,
            'applications', application_count
        ),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.test_user_permissions() TO authenticated;

-- =============================================================================
-- Add some test data if tables are empty
-- =============================================================================

DO $$
DECLARE
    candidate_count integer;
    application_count integer;
    test_candidate_id uuid;
BEGIN
    -- Check if we have any candidates
    SELECT COUNT(*) INTO candidate_count FROM public.candidates;
    
    IF candidate_count = 0 THEN
        -- Add a test candidate
        INSERT INTO public.candidates (id, full_name, email, phone, created_at, updated_at)
        VALUES (
            uuid_generate_v4(),
            'Nguyễn Văn Test',
            'test.candidate@example.com',
            '0123456789',
            NOW(),
            NOW()
        ) RETURNING id INTO test_candidate_id;
        
        -- Add a test application
        INSERT INTO public.applications (candidate_id, position, status, department, created_at, updated_at)
        VALUES (
            test_candidate_id,
            'Software Developer',
            'PENDING',
            'IT',
            NOW(),
            NOW()
        );
        
        RAISE NOTICE 'Added test candidate and application';
    END IF;
END $$;

-- =============================================================================
-- Log the fix
-- =============================================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('DASHBOARD_ACCESS_FIXED', NULL, 
            jsonb_build_object(
                'fixes_applied', ARRAY[
                    'cleaned_debug_policies',
                    'recreated_rls_policies',
                    'updated_admin_account',
                    'improved_safe_functions',
                    'added_test_data'
                ],
                'timestamp', NOW(),
                'migration_version', '20250816000000'
            ));
    END IF;
END $$;

-- =============================================================================
-- Comments
-- =============================================================================

COMMENT ON FUNCTION public.get_dashboard_stats_safe() IS 'Improved safe function to get dashboard statistics with proper admin access checking';
COMMENT ON FUNCTION public.test_user_permissions() IS 'Function to test current user permissions for debugging';