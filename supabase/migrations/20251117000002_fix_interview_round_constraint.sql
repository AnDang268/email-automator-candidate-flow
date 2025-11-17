/**
 * Fix interview_round CHECK constraints
 *
 * Problem:
 * 1. The interview_schedules table has a CHECK constraint that only allows:
 *    'interview_r1' or 'interview_r2'
 * 2. The candidate_evaluations.next_interview_round also has a CHECK constraint
 *    that only allows: 'screening', 'interview_r1', 'interview_r2', 'final_decision'
 *
 * BUT the routing templates system can define ANY custom stage (e.g., 'phone_interview')
 * This causes 400 Bad Request errors when scheduling interviews with custom stages.
 *
 * Solution:
 * Remove the CHECK constraints to allow dynamic stages from routing templates.
 */

-- ============================================================================
-- 1. Fix interview_schedules.interview_round constraint
-- ============================================================================

-- Drop the existing CHECK constraint on interview_round
ALTER TABLE interview_schedules
  DROP CONSTRAINT IF EXISTS interview_schedules_interview_round_check;

-- Also handle case where constraint has different name pattern
DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  -- Find any check constraint on interview_round
  SELECT conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
  WHERE c.conrelid = 'interview_schedules'::regclass
    AND c.contype = 'c' -- CHECK constraint
    AND a.attname = 'interview_round';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE interview_schedules DROP CONSTRAINT IF EXISTS %I', constraint_name);
    RAISE NOTICE 'Dropped CHECK constraint on interview_schedules.interview_round: %', constraint_name;
  END IF;
END $$;

-- Add a comment to document that interview_round is now dynamic
COMMENT ON COLUMN interview_schedules.interview_round IS
  'Interview round - now supports dynamic stages from routing templates (e.g., screening, phone_interview, interview_r1, interview_r2, technical_test, final_decision, etc.)';

-- ============================================================================
-- 2. Fix candidate_evaluations.next_interview_round constraint
-- ============================================================================

-- Drop the existing CHECK constraint on next_interview_round
ALTER TABLE candidate_evaluations
  DROP CONSTRAINT IF EXISTS candidate_evaluations_next_interview_round_check;

-- Also handle case where constraint has different name pattern
DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  -- Find any check constraint on next_interview_round
  SELECT conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
  WHERE c.conrelid = 'candidate_evaluations'::regclass
    AND c.contype = 'c' -- CHECK constraint
    AND a.attname = 'next_interview_round';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE candidate_evaluations DROP CONSTRAINT IF EXISTS %I', constraint_name);
    RAISE NOTICE 'Dropped CHECK constraint on candidate_evaluations.next_interview_round: %', constraint_name;
  END IF;
END $$;

-- Add a comment to document that next_interview_round is now dynamic
COMMENT ON COLUMN candidate_evaluations.next_interview_round IS
  'Next interview round - now supports dynamic stages from routing templates';

-- Log the changes
DO $$
BEGIN
  RAISE NOTICE '✅ CHECK constraints removed from:';
  RAISE NOTICE '   - interview_schedules.interview_round';
  RAISE NOTICE '   - candidate_evaluations.next_interview_round';
  RAISE NOTICE '📝 Both columns now accept any TEXT value from routing templates';
END $$;
