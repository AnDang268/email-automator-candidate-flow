-- Migration: Allow BOD role and Managers to manage all quarterly reports
-- Date: 2026-10-23

DROP POLICY IF EXISTS "Managers view/manage own reports" ON public.bod_quarterly_reports;
DROP POLICY IF EXISTS "Managers and BOD manage reports" ON public.bod_quarterly_reports;

CREATE POLICY "Managers and BOD manage reports" ON public.bod_quarterly_reports
    FOR ALL TO authenticated
    USING (
      manager_id = auth.uid() 
      OR public.is_bod_or_admin_secure() 
      OR public.is_admin_secure()
      OR manager_id IS NULL
    )
    WITH CHECK (
      manager_id = auth.uid() 
      OR public.is_bod_or_admin_secure() 
      OR public.is_admin_secure()
      OR manager_id IS NULL
    );
