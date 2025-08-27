-- CRITICAL SECURITY FIX: Enable RLS on profiles table
-- This table contains sensitive user data and must be protected

-- Enable Row Level Security on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create secure policies for profiles table
-- Policy 1: Users can view and update their own profile
CREATE POLICY "profiles_own_access_only"
ON public.profiles FOR ALL
USING (auth.uid() IS NOT NULL AND id = auth.uid())
WITH CHECK (auth.uid() IS NOT NULL AND id = auth.uid());

-- Policy 2: HR Admin and Super Admin can view all profiles
CREATE POLICY "profiles_admin_view_all"
ON public.profiles FOR SELECT
USING (
  auth.uid() IS NOT NULL AND 
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role_code IN ('hr_admin', 'super_admin')
    AND p.is_active = true
  )
);

-- Policy 3: HR Admin and Super Admin can update all profiles
CREATE POLICY "profiles_admin_update_all"
ON public.profiles FOR UPDATE
USING (
  auth.uid() IS NOT NULL AND 
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role_code IN ('hr_admin', 'super_admin')
    AND p.is_active = true
  )
)
WITH CHECK (
  auth.uid() IS NOT NULL AND 
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = auth.uid() 
    AND p.role_code IN ('hr_admin', 'super_admin')
    AND p.is_active = true
  )
);

-- Policy 4: Service role access for system operations
CREATE POLICY "profiles_service_role_access"
ON public.profiles FOR ALL
USING ((auth.jwt() ->> 'role') = 'service_role')
WITH CHECK ((auth.jwt() ->> 'role') = 'service_role');

-- Security audit log
INSERT INTO public.security_audit_logs (
  event_type,
  user_id,
  details,
  severity,
  table_affected
) VALUES (
  'RLS_ENABLED_PROFILES_TABLE',
  auth.uid(),
  'Enabled Row Level Security on profiles table with secure access policies',
  'CRITICAL',
  'profiles'
);