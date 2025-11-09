-- ============================================================================
-- Add next_interview_date to candidate_evaluations
-- ============================================================================

-- Add next_interview_date column
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS next_interview_date TIMESTAMPTZ;

-- Add index for querying upcoming interviews
CREATE INDEX IF NOT EXISTS idx_evaluations_next_interview
ON candidate_evaluations(next_interview_date)
WHERE next_interview_date IS NOT NULL;

-- Comment
COMMENT ON COLUMN candidate_evaluations.next_interview_date IS 'Scheduled date for next interview round (if applicable)';

-- Verify
DO $$
BEGIN
  RAISE NOTICE '✅ Migration complete: next_interview_date column added';
END $$;
