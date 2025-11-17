/**
 * 🔧 Fix evaluation_stage CHECK constraint
 *
 * Problem:
 * The candidate_evaluations table has a CHECK constraint that only allows:
 * 'screening', 'interview_r1', 'interview_r2', 'final_decision'
 *
 * BUT the routing templates system can define ANY custom stage (e.g., 'phone_interview')
 * This causes 400 errors when inserting evaluations with custom stages.
 *
 * Solution:
 * Remove the CHECK constraint on evaluation_stage to allow dynamic stages
 * from routing templates.
 */

-- Drop the existing CHECK constraint on evaluation_stage
ALTER TABLE candidate_evaluations
  DROP CONSTRAINT IF EXISTS candidate_evaluations_evaluation_stage_check;

-- Also handle case where constraint has different name pattern
DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  -- Find any check constraint on evaluation_stage
  SELECT conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
  WHERE c.conrelid = 'candidate_evaluations'::regclass
    AND c.contype = 'c' -- CHECK constraint
    AND a.attname = 'evaluation_stage';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE candidate_evaluations DROP CONSTRAINT IF EXISTS %I', constraint_name);
    RAISE NOTICE 'Dropped CHECK constraint: %', constraint_name;
  END IF;
END $$;

-- Add a comment to document that evaluation_stage is now dynamic
COMMENT ON COLUMN candidate_evaluations.evaluation_stage IS
  'Stage of recruitment - now supports dynamic stages from routing templates (e.g., screening, phone_interview, interview_r1, interview_r2, final_decision, etc.)';

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ CHECK constraint removed from evaluation_stage';
  RAISE NOTICE '📝 evaluation_stage now accepts any TEXT value from routing templates';
END $$;
