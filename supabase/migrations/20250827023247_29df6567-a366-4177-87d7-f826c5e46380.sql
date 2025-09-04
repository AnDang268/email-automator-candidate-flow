-- CRITICAL FIX: Remove infinite recursion in profiles RLS policies
-- The current policies query profiles table from within profiles policies, causing infinite recursion

-- Drop the problematic policies that cause infinite recursion
DROP POLICY IF EXISTS "profiles_admin_view_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update_all" ON public.profiles;

-- Create a security definer function to safely get user role (prevents recursion)
CREATE OR REPLACE FUNCTION public.get_current_user_role_safe()
RETURNS TEXT 
LANGUAGE SQL 
SECURITY DEFINER 
STABLE
SET search_path = 'public', 'pg_temp'
AS $$
  SELECT COALESCE(role_code, role) 
  FROM public.profiles 
  WHERE id = auth.uid() AND is_active = true
  LIMIT 1;
$$;

-- Create new safe policies using the security definer function
-- Policy 2: HR Admin and Super Admin can view all profiles (safe version)
CREATE POLICY "profiles_admin_view_safe"
ON public.profiles FOR SELECT
USING (
  auth.uid() IS NOT NULL AND 
  public.get_current_user_role_safe() IN ('hr_admin', 'super_admin')
);

-- Policy 3: HR Admin and Super Admin can update all profiles (safe version)
CREATE POLICY "profiles_admin_update_safe"
ON public.profiles FOR UPDATE
USING (
  auth.uid() IS NOT NULL AND 
  public.get_current_user_role_safe() IN ('hr_admin', 'super_admin')
)
WITH CHECK (
  auth.uid() IS NOT NULL AND 
  public.get_current_user_role_safe() IN ('hr_admin', 'super_admin')
);