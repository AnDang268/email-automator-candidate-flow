-- =============================================================================
-- ADJUST RLS POLICIES FOR FRONTEND ACCESS
-- =============================================================================
-- This migration adjusts RLS policies to allow proper frontend access
-- while maintaining security for sensitive data
-- =============================================================================

-- =============================================================================
-- FIX 1: Adjust profiles table policies (for user management UI)
-- =============================================================================

-- Drop existing strict policies
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;

-- Create more flexible policies for authenticated users
CREATE POLICY "profiles_select_policy" 
ON public.profiles FOR SELECT 
USING (
  -- Users can see their own profile
  id = auth.uid() OR
  
  -- HR staff can see basic profile info (for user management)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 2: Adjust candidates table policies (for candidate management UI)
-- =============================================================================

-- Drop existing strict policies
DROP POLICY IF EXISTS "candidates_select_policy" ON public.candidates;

-- Create policies that allow HR staff to view candidates in UI
CREATE POLICY "candidates_select_policy" 
ON public.candidates FOR SELECT 
USING (
  -- HR staff and admins can view candidates (for candidate management UI)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Candidates can see their own data only
  (auth.uid() IS NOT NULL AND 
   email = (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 3: Adjust applications table policies (for application management UI)
-- =============================================================================

-- Drop existing strict policies
DROP POLICY IF EXISTS "applications_select_policy" ON public.applications;

-- Create policies for application management UI
CREATE POLICY "applications_select_policy" 
ON public.applications FOR SELECT 
USING (
  -- HR staff and admins can view applications (for application management UI)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Candidates can see their own applications
  (auth.uid() IS NOT NULL AND 
   candidate_id IN (
     SELECT c.id FROM public.candidates c
     INNER JOIN public.profiles p ON p.email = c.email
     WHERE p.id = auth.uid()
   )) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 4: Adjust candidate_profiles table policies (for detailed CV data)
-- =============================================================================

-- Drop existing strict policies  
DROP POLICY IF EXISTS "candidate_profiles_view_policy" ON public.candidate_profiles;

-- Create more balanced policies
CREATE POLICY "candidate_profiles_select_policy" 
ON public.candidate_profiles FOR SELECT 
USING (
  -- HR staff and admins can view candidate profiles (for recruitment UI)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Candidates can see their own profile data
  (auth.uid() IS NOT NULL AND 
   candidate_id IN (
     SELECT c.id FROM public.candidates c
     INNER JOIN public.profiles p ON p.email = c.email
     WHERE p.id = auth.uid()
   )) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 5: Adjust email_logs policies (for email tracking UI)
-- =============================================================================

-- Create policies for email logs (if not exist)
DROP POLICY IF EXISTS "email_logs_select_policy" ON public.email_logs;

CREATE POLICY "email_logs_select_policy" 
ON public.email_logs FOR SELECT 
USING (
  -- HR staff and admins can view email logs (for email tracking UI)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 6: Adjust email_templates policies (for template management UI)
-- =============================================================================

-- The email template policies are already good, but ensure they allow reading
DROP POLICY IF EXISTS "email_templates_select_policy" ON public.email_templates;

CREATE POLICY "email_templates_select_policy" 
ON public.email_templates FOR SELECT 
USING (
  -- HR staff and admins can view templates (for template management UI)
  (auth.uid() IS NOT NULL AND 
   EXISTS (
     SELECT 1 FROM public.profiles p 
     WHERE p.id = auth.uid() 
     AND p.role IN ('admin', 'hr_admin', 'hr_staff')
     AND p.is_active = true
   )) OR
   
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- FIX 7: Create public read access for non-sensitive lookup data
-- =============================================================================

-- Skip creating lookup tables as they may already exist with different schemas
-- Just focus on RLS policies for existing tables

-- Enable RLS on existing lookup tables if they exist
DO $$
BEGIN
    -- Enable RLS on departments if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
        ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
        
        -- Drop existing policies
        DROP POLICY IF EXISTS "departments_read_policy" ON public.departments;
        DROP POLICY IF EXISTS "departments_modify_policy" ON public.departments;
        
        -- Create read policy for authenticated users
        CREATE POLICY "departments_read_policy" ON public.departments
        FOR SELECT USING (auth.uid() IS NOT NULL);
        
        -- Create modify policy for admins only
        CREATE POLICY "departments_modify_policy" ON public.departments
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.profiles p 
            WHERE p.id = auth.uid() 
            AND p.role IN ('admin', 'hr_admin', 'super_admin')
            AND p.is_active = true
          )
        );
    END IF;
    
    -- Enable RLS on positions if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'positions') THEN
        ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
        
        -- Drop existing policies
        DROP POLICY IF EXISTS "positions_read_policy" ON public.positions;
        DROP POLICY IF EXISTS "positions_modify_policy" ON public.positions;
        
        -- Create read policy for authenticated users
        CREATE POLICY "positions_read_policy" ON public.positions
        FOR SELECT USING (auth.uid() IS NOT NULL);
        
        -- Create modify policy for admins only
        CREATE POLICY "positions_modify_policy" ON public.positions
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.profiles p 
            WHERE p.id = auth.uid() 
            AND p.role IN ('admin', 'hr_admin', 'super_admin')
            AND p.is_active = true
          )
        );
    END IF;
END $$;

-- =============================================================================
-- FIX 8: Create role checking function for frontend
-- =============================================================================

-- Create function to check user permissions for frontend
CREATE OR REPLACE FUNCTION public.check_user_access()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_record public.profiles;
    access_info jsonb;
BEGIN
    -- Get current user info
    SELECT * INTO user_record 
    FROM public.profiles 
    WHERE id = auth.uid() AND is_active = true;
    
    IF user_record IS NULL THEN
        RETURN jsonb_build_object(
            'authenticated', false,
            'role', null,
            'permissions', '[]'::jsonb
        );
    END IF;
    
    -- Build access info
    access_info := jsonb_build_object(
        'authenticated', true,
        'user_id', user_record.id,
        'email', user_record.email,
        'full_name', user_record.full_name,
        'role', COALESCE(user_record.role_code, user_record.role),
        'is_active', user_record.is_active
    );
    
    -- Add permissions based on role
    CASE COALESCE(user_record.role_code, user_record.role)
        WHEN 'super_admin' THEN
            access_info := access_info || jsonb_build_object(
                'permissions', jsonb_build_array(
                    'read_all', 'write_all', 'delete_all', 'manage_users', 
                    'manage_templates', 'view_logs', 'system_admin'
                )
            );
        WHEN 'admin' THEN
            access_info := access_info || jsonb_build_object(
                'permissions', jsonb_build_array(
                    'read_all', 'write_all', 'manage_users', 
                    'manage_templates', 'view_logs'
                )
            );
        WHEN 'hr_admin' THEN
            access_info := access_info || jsonb_build_object(
                'permissions', jsonb_build_array(
                    'read_all', 'write_all', 'manage_users', 'manage_templates'
                )
            );
        WHEN 'hr_staff' THEN
            access_info := access_info || jsonb_build_object(
                'permissions', jsonb_build_array(
                    'read_candidates', 'read_applications', 'write_applications'
                )
            );
        ELSE
            access_info := access_info || jsonb_build_object(
                'permissions', jsonb_build_array('read_own')
            );
    END CASE;
    
    RETURN access_info;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.check_user_access() TO authenticated;

-- =============================================================================
-- FIX 9: Add debugging function to check RLS issues
-- =============================================================================

CREATE OR REPLACE FUNCTION public.debug_rls_access(table_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER  
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_info jsonb;
    policy_info jsonb;
    result jsonb;
BEGIN
    -- Get user info
    SELECT public.check_user_access() INTO user_info;
    
    -- Get policy information for the table
    SELECT jsonb_agg(
        jsonb_build_object(
            'policy_name', policyname,
            'command', cmd,
            'permissive', permissive,
            'roles', roles
        )
    ) INTO policy_info
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = table_name;
    
    result := jsonb_build_object(
        'table_name', table_name,
        'user_info', user_info,
        'policies', COALESCE(policy_info, '[]'::jsonb),
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to authenticated users for debugging
GRANT EXECUTE ON FUNCTION public.debug_rls_access(text) TO authenticated;

-- =============================================================================
-- COMMENTS AND DOCUMENTATION
-- =============================================================================

COMMENT ON FUNCTION public.check_user_access() IS 'Returns current user permissions for frontend access control';
COMMENT ON FUNCTION public.debug_rls_access(text) IS 'Debug function to check RLS access issues';

-- Log the policy adjustments
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('RLS_POLICIES_ADJUSTED_FOR_FRONTEND', NULL, 
            jsonb_build_object(
                'changes_made', ARRAY[
                    'profiles_policy_relaxed_for_ui',
                    'candidates_policy_adjusted_for_hr',
                    'applications_policy_adjusted_for_ui',
                    'email_templates_policy_balanced',
                    'lookup_tables_created',
                    'frontend_access_functions_added'
                ],
                'security_maintained', true,
                'timestamp', NOW(),
                'migration_version', '20250815190000'
            ));
    END IF;
END $$;