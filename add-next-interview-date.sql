-- ============================================================================
-- AUTO-RUN: Add next_interview_date to candidate_evaluations
-- ============================================================================
--
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
--
-- ============================================================================

-- Step 1: Check if column already exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'candidate_evaluations'
    AND column_name = 'next_interview_date'
  ) THEN
    RAISE NOTICE '✅ Column next_interview_date already exists - skipping';
  ELSE
    RAISE NOTICE '⚠️ Column next_interview_date does NOT exist - adding now...';
  END IF;
END $$;

-- Step 2: Add next_interview_date column (with IF NOT EXISTS safety)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'candidate_evaluations'
    AND column_name = 'next_interview_date'
  ) THEN
    ALTER TABLE candidate_evaluations
    ADD COLUMN next_interview_date TIMESTAMPTZ;

    RAISE NOTICE '✅ Added column: next_interview_date';
  END IF;
END $$;

-- Step 3: Add index for querying upcoming interviews
CREATE INDEX IF NOT EXISTS idx_evaluations_next_interview
ON candidate_evaluations(next_interview_date)
WHERE next_interview_date IS NOT NULL;

-- Step 4: Add comment
COMMENT ON COLUMN candidate_evaluations.next_interview_date IS 'Scheduled date for next interview round (if applicable)';

-- Step 5: Verify success
DO $$
DECLARE
  column_exists BOOLEAN;
  index_exists BOOLEAN;
BEGIN
  -- Check column
  SELECT EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'candidate_evaluations'
    AND column_name = 'next_interview_date'
  ) INTO column_exists;

  -- Check index
  SELECT EXISTS (
    SELECT FROM pg_indexes
    WHERE tablename = 'candidate_evaluations'
    AND indexname = 'idx_evaluations_next_interview'
  ) INTO index_exists;

  -- Report
  RAISE NOTICE '';
  RAISE NOTICE '====================================';
  RAISE NOTICE '✅ MIGRATION COMPLETE!';
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Column exists: %', column_exists;
  RAISE NOTICE 'Index exists: %', index_exists;
  RAISE NOTICE '';

  IF NOT column_exists THEN
    RAISE EXCEPTION 'Migration failed: Column was not created';
  END IF;

  RAISE NOTICE '🎉 next_interview_date column is ready!';
  RAISE NOTICE '';
END $$;
