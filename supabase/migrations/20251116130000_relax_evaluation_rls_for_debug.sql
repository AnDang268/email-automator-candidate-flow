/**
 * 🔓 Temporarily relax RLS policies for debugging 400 error
 *
 * This migration makes INSERT policy more permissive to debug the issue.
 */

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Users can create evaluations" ON candidate_evaluations;

-- Create more permissive INSERT policy (for debugging)
-- Any authenticated user can create evaluations
CREATE POLICY "Users can create evaluations"
  ON candidate_evaluations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow insert if user is authenticated
    auth.uid() IS NOT NULL
  );

-- Also drop and recreate SELECT policy to be safe
DROP POLICY IF EXISTS "Users can view all evaluations" ON candidate_evaluations;

CREATE POLICY "Users can view all evaluations"
  ON candidate_evaluations
  FOR SELECT
  TO authenticated
  USING (true);

-- Check if RLS is enabled
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE tablename = 'candidate_evaluations'
      AND rowsecurity = true
  ) THEN
    ALTER TABLE candidate_evaluations ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Log for debugging
DO $$
BEGIN
  RAISE NOTICE '✅ RLS policies updated for candidate_evaluations';
  RAISE NOTICE '📝 INSERT policy: Any authenticated user can insert';
  RAISE NOTICE '📝 SELECT policy: Any authenticated user can view';
END $$;
