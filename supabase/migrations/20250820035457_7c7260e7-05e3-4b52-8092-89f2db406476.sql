-- PHASE 1: URGENT SECURITY FIXES

-- 1. Enable RLS on profiles table (CRITICAL - currently disabled despite having policies)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Drop dangerous public access policies on candidates table
DROP POLICY IF EXISTS "frontend_candidates_read" ON public.candidates;
DROP POLICY IF EXISTS "frontend_candidates_insert" ON public.candidates; 
DROP POLICY IF EXISTS "frontend_candidates_update" ON public.candidates;
DROP POLICY IF EXISTS "Debug: Allow all operations for authenticated users" ON public.candidates;
DROP POLICY IF EXISTS "Allow full access to authenticated users" ON public.candidates;

-- 3. Drop public access to employee contact information
DROP POLICY IF EXISTS "frontend_interviewers_read" ON public.interviewers;

-- 4. Create secure, role-based access policies for candidates
CREATE POLICY "candidates_hr_staff_access" ON public.candidates
  FOR ALL
  USING (
    auth.uid() IS NOT NULL AND 
    get_user_role_secure(auth.uid()) = ANY(ARRAY['admin', 'hr_admin', 'hr_staff'])
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    get_user_role_secure(auth.uid()) = ANY(ARRAY['admin', 'hr_admin', 'hr_staff'])
  );

-- 5. Create secure access for candidates to view their own data only
CREATE POLICY "candidates_own_data_access" ON public.candidates
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND 
    email = (SELECT email FROM public.profiles WHERE id = auth.uid())
  );

-- 6. Create secure access policy for interviewers (HR staff only)
CREATE POLICY "interviewers_hr_access" ON public.interviewers
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND 
    get_user_role_secure(auth.uid()) = ANY(ARRAY['admin', 'hr_admin', 'hr_staff'])
  );

-- 7. Fix database function security - Add search_path to critical functions
CREATE OR REPLACE FUNCTION public.get_user_role_secure(check_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role 
    FROM public.profiles 
    WHERE id = check_user_id AND is_active = true;
    
    RETURN COALESCE(user_role, 'user');
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_user_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    RETURN get_user_role_secure(check_user_id) = 'admin';
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role = 'admin' 
    AND is_active = true
  );
$function$;

-- 8. Add system admin detection function for enhanced security
CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'super_admin',
    false
  );
$function$;