-- =====================================================
-- FIX CANDIDATE STATUS MIGRATION
-- Run this script to fix the policy creation error
-- =====================================================

-- 1. DROP THE POLICY IF IT EXISTS (this will work even if it doesn't exist)
DROP POLICY IF EXISTS candidates_update_status_policy ON public.candidates;

-- 2. CREATE THE POLICY WITH CORRECT SYNTAX
CREATE POLICY candidates_update_status_policy
  ON public.candidates
  FOR UPDATE
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 3. VERIFY THE POLICY WAS CREATED
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'candidates'
  AND policyname = 'candidates_update_status_policy';

-- Expected output: 1 row showing the policy details
