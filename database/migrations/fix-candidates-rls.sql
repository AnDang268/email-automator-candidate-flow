-- Fix candidates RLS policies - Clean up duplicates and conflicts
-- Run this in Supabase SQL Editor

-- 1. DROP ALL existing candidates policies to clean up the mess
DROP POLICY IF EXISTS "candidates_own_profile" ON public.candidates;
DROP POLICY IF EXISTS "candidates_authenticated_select" ON public.candidates;
DROP POLICY IF EXISTS "service_role_candidates" ON public.candidates;
DROP POLICY IF EXISTS "hr_admin_candidates" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_insert_only" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_update_only" ON public.candidates;
DROP POLICY IF EXISTS "candidates_modify_consolidated" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_delete_only" ON public.candidates;
DROP POLICY IF EXISTS "candidates_view_policy" ON public.candidates;
DROP POLICY IF EXISTS "System admin candidates access" ON public.candidates;
DROP POLICY IF EXISTS "Secure candidates access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_insert_policy" ON public.candidates;
DROP POLICY IF EXISTS "candidates_update_policy" ON public.candidates;
DROP POLICY IF EXISTS "candidates_delete_policy" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_staff_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_own_data_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_modify" ON public.candidates;

-- 2. Create clean, simple policies
-- Service role has full access
CREATE POLICY "candidates_service_role_access"
ON public.candidates FOR ALL
USING ((auth.jwt() ->> 'role')::text = 'service_role'::text)
WITH CHECK ((auth.jwt() ->> 'role')::text = 'service_role'::text);

-- Admin emails have full access
CREATE POLICY "candidates_admin_emails_access"
ON public.candidates FOR ALL
USING ((auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']))
WITH CHECK ((auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']));

-- HR users can read all candidates
CREATE POLICY "candidates_hr_read"
ON public.candidates FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.role::text = ANY(ARRAY['hr_admin', 'hr_staff'])
    AND p.is_active = true
  )
);

-- HR users can insert candidates (for import)
CREATE POLICY "candidates_hr_insert"
ON public.candidates FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.role::text = ANY(ARRAY['hr_admin', 'hr_staff'])
    AND p.is_active = true
  ) OR
  (auth.jwt() ->> 'role')::text = 'service_role'::text
);

-- HR users can update candidates
CREATE POLICY "candidates_hr_update"
ON public.candidates FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.role::text = ANY(ARRAY['hr_admin', 'hr_staff'])
    AND p.is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.role::text = ANY(ARRAY['hr_admin', 'hr_staff'])
    AND p.is_active = true
  )
);

-- Only admins can delete
CREATE POLICY "candidates_admin_delete"
ON public.candidates FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND p.role::text = ANY(ARRAY['hr_admin', 'admin'])
    AND p.is_active = true
  ) OR
  (auth.jwt() ->> 'role')::text = 'service_role'::text
);

-- Verify clean policies
SELECT 'clean_policies' as check_type, COUNT(*) as policy_count
FROM pg_policies
WHERE tablename = 'candidates' AND schemaname = 'public';