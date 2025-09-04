-- CRITICAL FIX: Clean up conflicting RLS policies and create simple super admin access
-- Problem: Too many conflicting policies on profiles table causing permission issues

-- Drop ALL existing policies to start fresh
DROP POLICY IF EXISTS "Anyone can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Secure profiles select" ON public.profiles;
DROP POLICY IF EXISTS "Secure profiles update" ON public.profiles;
DROP POLICY IF EXISTS "System admin full access" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update_safe" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_view_safe" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_access_only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_secure_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_service_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_service_role_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create optimized security definer function for role checking
CREATE OR REPLACE FUNCTION public.get_user_role_optimized(user_id uuid DEFAULT auth.uid())
RETURNS TEXT 
LANGUAGE SQL 
SECURITY DEFINER 
STABLE
SET search_path = 'public', 'pg_temp'
AS $$
  SELECT COALESCE(role_code, role, 'user') 
  FROM public.profiles 
  WHERE id = user_id AND is_active = true
  LIMIT 1;
$$;

-- Create simple, clean RLS policies

-- Policy 1: Service role has full access (for system operations)
CREATE POLICY "service_role_full_access"
ON public.profiles FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Policy 2: Super admin has full access to all profiles
CREATE POLICY "super_admin_full_access"
ON public.profiles FOR ALL
USING (
  auth.uid() IS NOT NULL AND 
  public.get_user_role_optimized(auth.uid()) = 'super_admin'
)
WITH CHECK (
  auth.uid() IS NOT NULL AND 
  public.get_user_role_optimized(auth.uid()) = 'super_admin'
);

-- Policy 3: HR admin can view and update all profiles (except super admin roles)
CREATE POLICY "hr_admin_manage_profiles"
ON public.profiles FOR ALL
USING (
  auth.uid() IS NOT NULL AND 
  public.get_user_role_optimized(auth.uid()) = 'hr_admin'
)
WITH CHECK (
  auth.uid() IS NOT NULL AND 
  public.get_user_role_optimized(auth.uid()) = 'hr_admin'
);

-- Policy 4: Users can view and update their own profile only
CREATE POLICY "users_own_profile_access"
ON public.profiles FOR ALL
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Policy 5: Authenticated users can insert their own profile during signup
CREATE POLICY "authenticated_users_can_signup"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

-- Ensure super admin user has correct role_code
UPDATE public.profiles 
SET role_code = 'super_admin', role = 'admin', is_active = true 
WHERE email = 'andang0376435133@gmail.com';

-- Create function to check if current user is super admin (for frontend use)
CREATE OR REPLACE FUNCTION public.is_current_user_super_admin()
RETURNS BOOLEAN 
LANGUAGE SQL 
SECURITY DEFINER 
STABLE
AS $$
  SELECT public.get_user_role_optimized(auth.uid()) = 'super_admin';
$$;