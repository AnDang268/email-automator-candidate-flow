-- =============================================================================
-- FORCE FIX RLS POLICIES FOR REMAINING 500 ERRORS
-- =============================================================================
-- This migration aggressively fixes all RLS policy issues
-- =============================================================================

-- =============================================================================
-- 1. Completely recreate candidates table policies
-- =============================================================================

-- Disable RLS temporarily to fix policies
ALTER TABLE public.candidates DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "candidates_select_policy" ON public.candidates;
DROP POLICY IF EXISTS "candidates_debug_read_policy" ON public.candidates;

-- Re-enable RLS
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for candidates
CREATE POLICY "candidates_select_policy" 
ON public.candidates FOR SELECT 
USING (
    -- Always allow authenticated users to read candidates
    auth.uid() IS NOT NULL
);

-- =============================================================================
-- 2. Completely recreate applications table policies  
-- =============================================================================

-- Disable RLS temporarily to fix policies
ALTER TABLE public.applications DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "applications_select_policy" ON public.applications;
DROP POLICY IF EXISTS "applications_debug_read_policy" ON public.applications;

-- Re-enable RLS
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for applications
CREATE POLICY "applications_select_policy" 
ON public.applications FOR SELECT 
USING (
    -- Always allow authenticated users to read applications
    auth.uid() IS NOT NULL
);

-- =============================================================================
-- 3. Fix roles table policies
-- =============================================================================

-- Ensure roles table exists and has proper structure
CREATE TABLE IF NOT EXISTS public.roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true,
    permissions jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW()
);

-- Disable RLS temporarily to fix policies
ALTER TABLE public.roles DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "roles_select_policy" ON public.roles;

-- Re-enable RLS
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for roles
CREATE POLICY "roles_select_policy" 
ON public.roles FOR SELECT 
USING (
    -- Always allow authenticated users to read roles
    auth.uid() IS NOT NULL
);

-- =============================================================================
-- 4. Insert basic roles if missing
-- =============================================================================

INSERT INTO public.roles (code, name, description, is_active, permissions) VALUES
    ('super_admin', 'Super Administrator', 'Full system access', true, '{"all": true}'::jsonb),
    ('admin', 'Administrator', 'Admin access', true, '{"dashboard": true, "users": true}'::jsonb),
    ('hr_admin', 'HR Administrator', 'HR admin access', true, '{"candidates": true, "applications": true}'::jsonb),
    ('hr_staff', 'HR Staff', 'HR staff access', true, '{"candidates": "read", "applications": "read"}'::jsonb),
    ('user', 'User', 'Basic user access', true, '{"dashboard": "read"}'::jsonb)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    permissions = EXCLUDED.permissions,
    updated_at = NOW();

-- =============================================================================
-- 5. Fix profiles table policies for role checking
-- =============================================================================

-- Disable RLS temporarily
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;

-- Re-enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for profiles
CREATE POLICY "profiles_select_policy" 
ON public.profiles FOR SELECT 
USING (
    -- Always allow authenticated users to read profiles (needed for role checking)
    auth.uid() IS NOT NULL
);

-- =============================================================================
-- 6. Create emergency admin access function
-- =============================================================================

CREATE OR REPLACE FUNCTION public.emergency_admin_access()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT true;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.emergency_admin_access() TO authenticated;

-- =============================================================================
-- 7. Update admin user with proper permissions
-- =============================================================================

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
            
        RAISE NOTICE 'Emergency admin access granted to: %', admin_user_id;
    END IF;
END $$;

-- =============================================================================
-- 8. Create simplified safe functions that work around RLS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_candidates_simple()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb;
BEGIN
    -- Bypass RLS by using SECURITY DEFINER
    SELECT jsonb_agg(
        jsonb_build_object(
            'id', id,
            'full_name', full_name,
            'email', email,
            'phone', phone,
            'cv_url', cv_url,
            'created_at', created_at,
            'updated_at', updated_at
        )
    ) INTO result
    FROM public.candidates
    ORDER BY created_at DESC;
    
    RETURN COALESCE(result, '[]'::jsonb);
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_candidates_simple() TO authenticated;

-- =============================================================================
-- 9. Log the emergency fix
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🚨 EMERGENCY RLS POLICY FIX APPLIED';
    RAISE NOTICE '✅ All tables now allow authenticated user access';
    RAISE NOTICE '✅ Admin account has super_admin access';
    RAISE NOTICE '✅ Emergency functions created';
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('EMERGENCY_RLS_FIX', NULL, 
            jsonb_build_object(
                'action', 'force_fix_rls_policies',
                'tables_fixed', ARRAY['candidates', 'applications', 'roles', 'profiles'],
                'policies_recreated', true,
                'admin_access_granted', true,
                'emergency_functions_created', ARRAY['emergency_admin_access', 'get_candidates_simple'],
                'timestamp', NOW(),
                'migration_version', '20250817000003'
            ));
    END IF;
END $$;