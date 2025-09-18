-- Fix RLS policies - More permissive for authenticated users
-- Run this in Supabase SQL Editor

-- 1. DROP current restrictive policies
DROP POLICY IF EXISTS "candidates_service_role_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_emails_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_read" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_insert" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_update" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_delete" ON public.candidates;

-- 2. Create more permissive policies for authenticated users

-- Service role has full access (always needed)
CREATE POLICY "candidates_service_role_all"
ON public.candidates FOR ALL
USING ((auth.jwt() ->> 'role')::text = 'service_role'::text)
WITH CHECK ((auth.jwt() ->> 'role')::text = 'service_role'::text);

-- All authenticated users can read candidates (for now)
CREATE POLICY "candidates_authenticated_read"
ON public.candidates FOR SELECT
USING (auth.uid() IS NOT NULL);

-- All authenticated users can insert candidates (for import)
CREATE POLICY "candidates_authenticated_insert"
ON public.candidates FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- All authenticated users can update candidates
CREATE POLICY "candidates_authenticated_update"
ON public.candidates FOR UPDATE
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- All authenticated users can delete (for now)
CREATE POLICY "candidates_authenticated_delete"
ON public.candidates FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Verify new policies
SELECT 'permissive_policies' as check_type, COUNT(*) as policy_count
FROM pg_policies
WHERE tablename = 'candidates' AND schemaname = 'public';