-- Migration: Fix Supabase Security Vulnerability (RLS references user_metadata) in BOD Reports
-- Created: 2026-05-20
-- Description: Drops and recreates RLS policies on bod_quarterly_reports and bod_report_feedback
-- to use public.is_admin_secure() and secure database checks instead of auth.jwt() -> 'user_metadata'

-- 1. Create helper function for checking BOD/Admin secure role if not exists
CREATE OR REPLACE FUNCTION public.is_bod_or_admin_secure()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
      AND ur.role_code IN ('SUPER_ADMIN', 'ADMIN', 'bod')
  );
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.is_bod_or_admin_secure() TO authenticated;

-- 2. Drop insecure policies
DROP POLICY IF EXISTS "BOD/Admin view all reports" ON public.bod_quarterly_reports;
DROP POLICY IF EXISTS "Managers view/manage own reports" ON public.bod_quarterly_reports;
DROP POLICY IF EXISTS "BOD/Admin manage feedback" ON public.bod_report_feedback;
DROP POLICY IF EXISTS "Managers read feedback" ON public.bod_report_feedback;

-- 3. Recreate policies with secure checks
CREATE POLICY "BOD/Admin view all reports" ON public.bod_quarterly_reports 
    FOR SELECT TO authenticated 
    USING (public.is_bod_or_admin_secure());

CREATE POLICY "Managers view/manage own reports" ON public.bod_quarterly_reports
    FOR ALL TO authenticated
    USING (manager_id = auth.uid() OR public.is_admin_secure());

CREATE POLICY "BOD/Admin manage feedback" ON public.bod_report_feedback
    FOR ALL TO authenticated
    USING (public.is_bod_or_admin_secure());

CREATE POLICY "Managers read feedback" ON public.bod_report_feedback
    FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.bod_quarterly_reports r 
        WHERE r.id = report_id 
          AND (r.manager_id = auth.uid() OR public.is_admin_secure())
    ));
