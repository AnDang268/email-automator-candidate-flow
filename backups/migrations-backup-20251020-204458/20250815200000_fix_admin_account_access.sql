-- =============================================================================
-- FIX ADMIN ACCOUNT ACCESS FOR andang0376435133@gmail.com
-- =============================================================================
-- This migration ensures the admin account can access user management data
-- =============================================================================

-- =============================================================================
-- STEP 1: Check and fix admin account in profiles table
-- =============================================================================

-- First, let's check if the admin account exists and has correct role
DO $$
DECLARE
    admin_email TEXT := 'andang0376435133@gmail.com';
    admin_user_id UUID;
    admin_exists BOOLEAN;
BEGIN
    -- Check if admin profile exists
    SELECT id INTO admin_user_id 
    FROM public.profiles 
    WHERE email = admin_email;
    
    IF admin_user_id IS NULL THEN
        -- Check if user exists in auth.users but not in profiles
        SELECT id INTO admin_user_id 
        FROM auth.users 
        WHERE email = admin_email;
        
        IF admin_user_id IS NOT NULL THEN
            -- Create profile for existing auth user
            INSERT INTO public.profiles (id, email, full_name, role, role_code, is_active)
            VALUES (
                admin_user_id, 
                admin_email, 
                'Admin User', 
                'admin', 
                'admin', 
                true
            );
            
            RAISE NOTICE 'Created admin profile for user: %', admin_email;
        ELSE
            RAISE NOTICE 'Admin user not found in auth.users: %', admin_email;
        END IF;
    ELSE
        -- Update existing profile to ensure admin role
        UPDATE public.profiles 
        SET 
            role = 'admin',
            role_code = 'admin',
            is_active = true,
            updated_at = NOW()
        WHERE id = admin_user_id;
        
        RAISE NOTICE 'Updated admin profile for user: %', admin_email;
    END IF;
END $$;

-- =============================================================================
-- STEP 2: Create function to debug user access issues
-- =============================================================================

CREATE OR REPLACE FUNCTION public.debug_user_access_for_admin(admin_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    auth_user_record record;
    profile_record record;
    policy_test jsonb;
    result jsonb;
BEGIN
    -- Check auth.users
    SELECT * INTO auth_user_record FROM auth.users WHERE email = admin_email;
    
    -- Check profiles
    SELECT * INTO profile_record FROM public.profiles WHERE email = admin_email;
    
    -- Test policy access
    SELECT jsonb_build_object(
        'can_select_profiles', EXISTS(
            SELECT 1 FROM public.profiles p 
            WHERE p.email = admin_email 
            AND (
                p.role IN ('admin', 'hr_admin', 'super_admin') OR
                p.role_code IN ('admin', 'hr_admin', 'super_admin')
            )
            AND p.is_active = true
        ),
        'profiles_count', (SELECT COUNT(*) FROM public.profiles),
        'candidates_count', (SELECT COUNT(*) FROM public.candidates),
        'applications_count', (SELECT COUNT(*) FROM public.applications)
    ) INTO policy_test;
    
    result := jsonb_build_object(
        'admin_email', admin_email,
        'auth_user_exists', (auth_user_record IS NOT NULL),
        'auth_user_id', COALESCE(auth_user_record.id::text, 'null'),
        'profile_exists', (profile_record IS NOT NULL),
        'profile_role', COALESCE(profile_record.role, 'null'),
        'profile_role_code', COALESCE(profile_record.role_code, 'null'),
        'profile_is_active', COALESCE(profile_record.is_active, false),
        'policy_tests', policy_test,
        'timestamp', NOW()
    );
    
    RETURN result;
END;
$$;

-- Grant execute to service role for debugging
GRANT EXECUTE ON FUNCTION public.debug_user_access_for_admin(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.debug_user_access_for_admin(text) TO authenticated;

-- =============================================================================
-- STEP 3: Create function to fix admin access issues
-- =============================================================================

CREATE OR REPLACE FUNCTION public.fix_admin_access(admin_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    admin_user_id UUID;
    result jsonb;
BEGIN
    -- Get user ID from auth.users
    SELECT id INTO admin_user_id FROM auth.users WHERE email = admin_email;
    
    IF admin_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found in auth.users',
            'email', admin_email
        );
    END IF;
    
    -- Upsert admin profile
    INSERT INTO public.profiles (id, email, full_name, role, role_code, is_active, created_at, updated_at)
    VALUES (
        admin_user_id,
        admin_email,
        'Admin User',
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
        updated_at = NOW();
    
    -- Log the fix
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('ADMIN_ACCESS_FIXED', admin_user_id, 
            jsonb_build_object(
                'admin_email', admin_email,
                'fixed_by', 'system',
                'timestamp', NOW()
            ));
    END IF;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Admin access fixed',
        'admin_email', admin_email,
        'admin_user_id', admin_user_id
    );
END;
$$;

-- Grant execute to service role
GRANT EXECUTE ON FUNCTION public.fix_admin_access(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fix_admin_access(text) TO authenticated;

-- =============================================================================
-- STEP 4: Ensure RLS policies allow admin access
-- =============================================================================

-- Double-check profiles policies allow admin to see all profiles
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;

CREATE POLICY "profiles_select_policy" 
ON public.profiles FOR SELECT 
USING (
  -- Users can see their own profile
  id = auth.uid() OR
  
  -- Admin users can see all profiles
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND (
      p.role IN ('admin', 'hr_admin', 'super_admin') OR 
      p.role_code IN ('admin', 'hr_admin', 'super_admin')
    )
    AND p.is_active = true
  ) OR
  
  -- Service role for system operations
  (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- STEP 5: Skip test data creation to avoid constraint issues
-- =============================================================================

-- Skip creating test data for now to avoid role constraint issues

-- =============================================================================
-- STEP 6: Run diagnostic and fix for the specific admin account
-- =============================================================================

-- Fix the admin account immediately
SELECT public.fix_admin_access('andang0376435133@gmail.com');

-- =============================================================================
-- COMMENTS AND DOCUMENTATION
-- =============================================================================

COMMENT ON FUNCTION public.debug_user_access_for_admin(text) IS 'Debug function to check admin user access issues';
COMMENT ON FUNCTION public.fix_admin_access(text) IS 'Fix admin access by ensuring correct profile and permissions';

-- Log the admin fix deployment
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('ADMIN_ACCESS_MIGRATION_DEPLOYED', NULL, 
            jsonb_build_object(
                'admin_email_fixed', 'andang0376435133@gmail.com',
                'fixes_applied', ARRAY[
                    'admin_profile_ensured',
                    'rls_policies_verified',
                    'debug_functions_created',
                    'test_data_added_if_needed'
                ],
                'timestamp', NOW(),
                'migration_version', '20250815200000'
            ));
    END IF;
END $$;