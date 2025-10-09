-- =====================================================
-- FIX: candidates table RLS Policies
-- =====================================================
-- Simple permissive policy for all authenticated users
-- =====================================================

BEGIN;

-- =====================================================
-- 1. ENSURE RLS IS ENABLED
-- =====================================================
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 2. DROP ALL EXISTING POLICIES
-- =====================================================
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
DROP POLICY IF EXISTS "candidates_service_role_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_emails_access" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_read" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_insert" ON public.candidates;
DROP POLICY IF EXISTS "candidates_hr_update" ON public.candidates;
DROP POLICY IF EXISTS "candidates_admin_delete" ON public.candidates;
DROP POLICY IF EXISTS "Users can view candidates" ON candidates;
DROP POLICY IF EXISTS "Users can create candidates" ON candidates;
DROP POLICY IF EXISTS "Users can update candidates" ON candidates;
DROP POLICY IF EXISTS "Users can delete candidates" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_all" ON candidates;
DROP POLICY IF EXISTS "candidates_all_authenticated" ON candidates;

-- =====================================================
-- 3. CREATE SIMPLE PERMISSIVE POLICY
-- =====================================================

-- Allow all authenticated users full access
CREATE POLICY "candidates_all_authenticated"
  ON candidates
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

COMMIT;

-- =====================================================
-- 4. VERIFY POLICIES
-- =====================================================
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'candidates'
ORDER BY policyname;

-- =====================================================
-- 5. TEST ACCESS
-- =====================================================
SELECT
  'candidates access test' as test,
  COUNT(*) as total_candidates
FROM candidates;

DO $$ BEGIN
    RAISE NOTICE '✅ candidates RLS policies fixed!';
    RAISE NOTICE '   • Authenticated users: Full access (SELECT, INSERT, UPDATE, DELETE)';
END $$;