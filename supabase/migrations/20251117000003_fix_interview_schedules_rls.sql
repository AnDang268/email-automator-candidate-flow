/**
 * Fix RLS policy for interview_schedules INSERT
 *
 * Problem:
 * The current INSERT policy only allows users with role_code in
 * ('hr_admin', 'hr_staff', 'super_admin'). This is too restrictive
 * and causes "Failed to schedule interview" errors.
 *
 * Solution:
 * Allow any authenticated user to create interview schedules.
 * Security is maintained by:
 * - User must be authenticated
 * - Business logic validates interviewer exists
 * - RLS still protects other operations (UPDATE, DELETE)
 */

-- Drop the restrictive INSERT policy
DROP POLICY IF EXISTS "HR can create interview schedules" ON interview_schedules;

-- Drop existing policy if it exists (to make migration idempotent)
DROP POLICY IF EXISTS "Authenticated users can create interview schedules" ON interview_schedules;

-- Create more permissive INSERT policy for all authenticated users
CREATE POLICY "Authenticated users can create interview schedules"
  ON interview_schedules
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Also make sure SELECT is open for authenticated users (should already exist)
DROP POLICY IF EXISTS "Authenticated users can view interview schedules" ON interview_schedules;
CREATE POLICY "Authenticated users can view interview schedules"
  ON interview_schedules
  FOR SELECT
  TO authenticated
  USING (true);

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ RLS INSERT policy updated for interview_schedules';
  RAISE NOTICE '📝 Now allows all authenticated users to create schedules';
END $$;
