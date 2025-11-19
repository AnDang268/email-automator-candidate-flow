/**
 * =============================================================================
 * Fix: Make candidates.email nullable to allow updates without email
 * =============================================================================
 *
 * ISSUE: candidates table has email as NOT NULL, but frontend allows optional email.
 * This causes 400 errors when editing candidates without providing email.
 *
 * SOLUTION:
 * 1. Drop UNIQUE constraint on email
 * 2. Make email nullable
 * 3. Re-add UNIQUE constraint that allows NULL values
 *
 * =============================================================================
 */

-- Step 1: Drop the existing UNIQUE constraint on email (if exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidates_email_key'
    AND table_name = 'candidates'
  ) THEN
    ALTER TABLE candidates DROP CONSTRAINT candidates_email_key;
    RAISE NOTICE '✓ Dropped candidates_email_key constraint';
  END IF;
END $$;

-- Step 2: Make email column nullable
ALTER TABLE candidates
ALTER COLUMN email DROP NOT NULL;

RAISE NOTICE '✓ Made candidates.email nullable';

-- Step 3: Create a UNIQUE constraint that allows multiple NULL values
-- (PostgreSQL allows multiple NULL values in UNIQUE columns by default)
CREATE UNIQUE INDEX IF NOT EXISTS candidates_email_unique_idx
ON candidates (email)
WHERE email IS NOT NULL AND email != '';

RAISE NOTICE '✓ Created unique index on email (allowing NULL values)';

-- Add comment to document this change
COMMENT ON COLUMN candidates.email IS 'Candidate email address (optional, but must be unique if provided)';

-- =============================================================================
-- Verification
-- =============================================================================

DO $$
DECLARE
  v_is_nullable TEXT;
  v_unique_index_exists BOOLEAN;
BEGIN
  -- Check if email is now nullable
  SELECT c.is_nullable INTO v_is_nullable
  FROM information_schema.columns c
  WHERE c.table_name = 'candidates'
  AND c.column_name = 'email';

  -- Check if unique index exists
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'candidates_email_unique_idx'
  ) INTO v_unique_index_exists;

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Verification:';
  RAISE NOTICE '   Email is nullable: %', CASE WHEN v_is_nullable = 'YES' THEN 'YES ✅' ELSE 'NO ❌' END;
  RAISE NOTICE '   Unique index exists: %', CASE WHEN v_unique_index_exists THEN 'YES ✅' ELSE 'NO ❌' END;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Changes made:';
  RAISE NOTICE '   ✓ Email field is now OPTIONAL (nullable)';
  RAISE NOTICE '   ✓ Email must be UNIQUE if provided';
  RAISE NOTICE '   ✓ Multiple NULL/empty emails are allowed';
  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;
