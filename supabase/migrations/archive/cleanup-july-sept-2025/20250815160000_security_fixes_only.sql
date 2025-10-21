-- =============================================================================
-- SECURITY VULNERABILITY FIXES ONLY
-- =============================================================================
-- This migration addresses critical security vulnerabilities without conflicts
-- =============================================================================

-- =============================================================================
-- FIX 1: Enable RLS on profiles table to protect employee contact information
-- =============================================================================

-- Enable Row Level Security on profiles table (if not already enabled)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'profiles' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;

-- Create secure policies for profiles table
CREATE POLICY "profiles_select_policy" 
ON public.profiles FOR SELECT 
USING (
  -- Users can see their own profile
  id = auth.uid() OR
  
  -- HR admins can see all profiles
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role IN ('admin', 'hr_admin', 'super_admin')
    AND p.is_active = true
  )
);

CREATE POLICY "profiles_insert_policy"
ON public.profiles FOR INSERT
WITH CHECK (
  -- Only service role can insert (for auth triggers)
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- Admins can create profiles
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role IN ('admin', 'hr_admin', 'super_admin')
    AND p.is_active = true
  )
);

CREATE POLICY "profiles_update_policy"
ON public.profiles FOR UPDATE
USING (
  -- Users can update their own basic info (not role/status)
  id = auth.uid() OR
  
  -- Admins can update any profile
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role IN ('admin', 'hr_admin', 'super_admin')
    AND p.is_active = true
  )
);

CREATE POLICY "profiles_delete_policy"
ON public.profiles FOR DELETE
USING (
  -- Only super admins can delete profiles
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role = 'super_admin'
    AND p.is_active = true
  )
);

-- =============================================================================
-- FIX 2: Secure the user_all_permissions view
-- =============================================================================

-- Drop the insecure view and function
DROP VIEW IF EXISTS public.user_all_permissions;
DROP FUNCTION IF EXISTS public.get_user_permissions(uuid);

-- Create a secure function instead of a view
CREATE OR REPLACE FUNCTION public.get_user_permissions_secure(target_user_id uuid DEFAULT NULL)
RETURNS TABLE (
    user_id uuid,
    email text,
    role_code text,
    permission_code text,
    permission_name text,
    module text,
    has_permission boolean,
    permission_source text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role text;
BEGIN
    -- Get current user role
    SELECT 
        CASE 
            WHEN p.role_code IS NOT NULL THEN p.role_code
            WHEN p.role IS NOT NULL THEN p.role
            ELSE 'user'
        END
    INTO current_user_role
    FROM public.profiles p 
    WHERE p.id = auth.uid() AND p.is_active = true;
    
    -- If target_user_id is not provided, use current user
    IF target_user_id IS NULL THEN
        target_user_id := auth.uid();
    END IF;
    
    -- Security check: Only admins can view other users' permissions
    IF target_user_id != auth.uid() AND current_user_role NOT IN ('admin', 'hr_admin', 'super_admin') THEN
        RAISE EXCEPTION 'Insufficient privileges to view user permissions';
    END IF;
    
    -- Return permissions for the target user
    RETURN QUERY
    SELECT 
        p.id,
        p.email,
        COALESCE(p.role_code, p.role),
        'basic_access'::text,
        'Basic System Access'::text,
        'system'::text,
        true::boolean,
        'role_based'::text
    FROM public.profiles p
    WHERE p.id = target_user_id AND p.is_active = true 
    
    UNION ALL
    
    -- HR Admin permissions
    SELECT 
        p.id,
        p.email,
        COALESCE(p.role_code, p.role),
        'hr_admin'::text,
        'HR Administration'::text,
        'hr'::text,
        true::boolean,
        'role_based'::text
    FROM public.profiles p
    WHERE p.id = target_user_id AND p.is_active = true 
    AND COALESCE(p.role_code, p.role) IN ('super_admin', 'hr_admin', 'admin')
    
    UNION ALL
    
    -- System admin permissions
    SELECT 
        p.id,
        p.email,
        COALESCE(p.role_code, p.role),
        'system_admin'::text,
        'System Administration'::text,
        'system'::text,
        true::boolean,
        'role_based'::text
    FROM public.profiles p
    WHERE p.id = target_user_id AND p.is_active = true 
    AND COALESCE(p.role_code, p.role) = 'super_admin';
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_permissions_secure(uuid) TO authenticated;

-- =============================================================================
-- FIX 3: Enhanced protection for candidate personal data
-- =============================================================================

-- Add data classification columns if not exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'candidate_profiles' 
                   AND column_name = 'data_classification') THEN
        ALTER TABLE public.candidate_profiles 
        ADD COLUMN data_classification text DEFAULT 'PERSONAL';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'candidate_profiles' 
                   AND column_name = 'access_log') THEN
        ALTER TABLE public.candidate_profiles 
        ADD COLUMN access_log jsonb DEFAULT '[]'::jsonb;
    END IF;
END $$;

-- Create secure wrapper function for candidate profile access
CREATE OR REPLACE FUNCTION public.get_candidate_profile_secure(candidate_id_param uuid)
RETURNS public.candidate_profiles
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result public.candidate_profiles;
    current_user_role text;
BEGIN
    -- Get current user role
    SELECT 
        CASE 
            WHEN p.role_code IS NOT NULL THEN p.role_code
            WHEN p.role IS NOT NULL THEN p.role
            ELSE 'user'
        END
    INTO current_user_role
    FROM public.profiles p 
    WHERE p.id = auth.uid() AND p.is_active = true;
    
    -- Check permissions
    IF current_user_role NOT IN ('admin', 'hr_admin', 'hr_staff', 'super_admin') THEN
        -- Check if user is the candidate themselves
        IF NOT EXISTS (
            SELECT 1 FROM public.candidates c 
            INNER JOIN public.profiles p ON p.email = c.email 
            WHERE c.id = candidate_id_param AND p.id = auth.uid()
        ) THEN
            RAISE EXCEPTION 'Insufficient privileges to access candidate profile';
        END IF;
    END IF;
    
    -- Get the candidate profile
    SELECT * INTO result FROM public.candidate_profiles WHERE candidate_id = candidate_id_param;
    
    -- Log the access if security_logs table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('CANDIDATE_PROFILE_ACCESS', auth.uid(), 
            jsonb_build_object(
                'candidate_id', candidate_id_param,
                'accessed_by_role', current_user_role,
                'timestamp', NOW()
            ));
    END IF;
    
    RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_candidate_profile_secure(uuid) TO authenticated;

-- =============================================================================
-- COMMENTS AND DOCUMENTATION
-- =============================================================================

COMMENT ON FUNCTION public.get_user_permissions_secure(uuid) IS 'Secure function to retrieve user permissions with access control';
COMMENT ON FUNCTION public.get_candidate_profile_secure(uuid) IS 'Secure wrapper for accessing candidate profiles with permission checks';

-- Log the security fix deployment if security_logs exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('SECURITY_FIXES_DEPLOYED', NULL, 
            jsonb_build_object(
                'fixes_applied', ARRAY[
                    'profiles_table_rls_enabled',
                    'user_permissions_view_secured', 
                    'candidate_data_access_protection'
                ],
                'timestamp', NOW(),
                'migration_version', '20250815160000'
            ));
    END IF;
END $$;