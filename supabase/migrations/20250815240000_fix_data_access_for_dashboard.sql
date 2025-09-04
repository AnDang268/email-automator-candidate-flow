-- =============================================================================
-- FIX DATA ACCESS FOR DASHBOARD
-- =============================================================================
-- This migration ensures admin account can properly access dashboard data
-- =============================================================================

-- =============================================================================
-- Ensure applications table has proper RLS policies for dashboard access
-- =============================================================================

-- Make sure applications table has RLS enabled
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "applications_select_policy" ON public.applications;

-- Create policy that allows admin to see ALL applications for dashboard stats
CREATE POLICY "applications_select_policy" 
ON public.applications FOR SELECT 
USING (
  -- HR staff and admins can view all applications (needed for dashboard)
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND (
      p.role IN ('admin', 'hr_admin', 'hr_staff') OR
      p.role_code IN ('admin', 'hr_admin', 'hr_staff')
    )
    AND p.is_active = true
  ) OR
  
  -- Candidates can see their own applications
  candidate_id IN (
    SELECT c.id FROM public.candidates c
    INNER JOIN public.profiles p ON p.email = c.email
    WHERE p.id = auth.uid()
  ) OR
  
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- Ensure candidates table policies allow admin access for dashboard
-- =============================================================================

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "candidates_select_policy" ON public.candidates;

-- Create policy that allows admin to see ALL candidates for dashboard stats
CREATE POLICY "candidates_select_policy" 
ON public.candidates FOR SELECT 
USING (
  -- HR staff and admins can view all candidates (needed for dashboard)
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND (
      p.role IN ('admin', 'hr_admin', 'hr_staff') OR
      p.role_code IN ('admin', 'hr_admin', 'hr_staff')
    )
    AND p.is_active = true
  ) OR
  
  -- Candidates can see their own data only
  email = (
    SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()
  ) OR
  
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- Create a debug function to test data access
-- =============================================================================

CREATE OR REPLACE FUNCTION public.test_data_access()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_info jsonb;
    candidates_count integer;
    applications_count integer;
    result jsonb;
BEGIN
    -- Get current user info
    SELECT jsonb_build_object(
        'user_id', auth.uid(),
        'email', p.email,
        'role', p.role,
        'role_code', p.role_code,
        'is_active', p.is_active
    ) INTO user_info
    FROM public.profiles p 
    WHERE p.id = auth.uid();
    
    -- Test candidates access
    SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    
    -- Test applications access
    SELECT COUNT(*) INTO applications_count FROM public.applications;
    
    result := jsonb_build_object(
        'user_info', user_info,
        'data_access', jsonb_build_object(
            'candidates_count', candidates_count,
            'applications_count', applications_count
        ),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users for testing
GRANT EXECUTE ON FUNCTION public.test_data_access() TO authenticated;

-- =============================================================================
-- Ensure the admin account has proper permissions
-- =============================================================================

-- Double-check admin account exists and has proper role
DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    -- Get admin user ID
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
            'admin',
            true,
            NOW(),
            NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
            role = 'admin',
            role_code = 'admin',
            is_active = true,
            full_name = 'System Administrator',
            updated_at = NOW();
            
        RAISE NOTICE 'Admin account ensured: %', admin_user_id;
    ELSE
        RAISE NOTICE 'Admin user not found in auth.users';
    END IF;
END $$;

-- =============================================================================
-- Test the data access immediately
-- =============================================================================

-- Run a test query to see current state
DO $$
DECLARE
    test_result jsonb;
BEGIN
    SELECT jsonb_build_object(
        'total_candidates', (SELECT COUNT(*) FROM public.candidates),
        'total_applications', (SELECT COUNT(*) FROM public.applications),
        'total_profiles', (SELECT COUNT(*) FROM public.profiles),
        'admin_profile_exists', EXISTS(
            SELECT 1 FROM public.profiles 
            WHERE email = 'andang0376435133@gmail.com' 
            AND role IN ('admin', 'hr_admin')
        )
    ) INTO test_result;
    
    RAISE NOTICE 'Data access test result: %', test_result;
END $$;

-- =============================================================================
-- Comments
-- =============================================================================

COMMENT ON FUNCTION public.test_data_access() IS 'Debug function to test user data access for dashboard';

-- Log the fix
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('DASHBOARD_DATA_ACCESS_FIXED', NULL, 
            jsonb_build_object(
                'fixes_applied', ARRAY[
                    'applications_rls_policy_updated',
                    'candidates_rls_policy_updated',
                    'admin_account_verified',
                    'debug_function_created'
                ],
                'timestamp', NOW(),
                'migration_version', '20250815240000'
            ));
    END IF;
END $$;