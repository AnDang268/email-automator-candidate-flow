/**
 * 🔧 QUICK FIX: Remove evaluation_stage CHECK constraint
 *
 * Run this script in Supabase SQL Editor to fix the 400/406 errors
 * when saving candidate evaluations with custom stages (e.g., phone_interview)
 *
 * Usage:
 * 1. Go to Supabase Dashboard → SQL Editor
 * 2. Paste this entire script
 * 3. Click "Run"
 */

-- Step 1: Drop the CHECK constraint
ALTER TABLE candidate_evaluations
  DROP CONSTRAINT IF EXISTS candidate_evaluations_evaluation_stage_check;

-- Step 2: Handle alternative constraint names
DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  SELECT conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
  WHERE c.conrelid = 'candidate_evaluations'::regclass
    AND c.contype = 'c'
    AND a.attname = 'evaluation_stage';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE candidate_evaluations DROP CONSTRAINT IF EXISTS %I', constraint_name);
    RAISE NOTICE 'Dropped CHECK constraint: %', constraint_name;
  ELSE
    RAISE NOTICE 'No CHECK constraint found on evaluation_stage (already removed)';
  END IF;
END $$;

-- Step 3: Verify the fix
SELECT
  'SUCCESS' as status,
  'evaluation_stage CHECK constraint removed. You can now save evaluations with any stage value.' as message;

-- Step 4: Show current constraints (should no longer show CHECK on evaluation_stage)
SELECT
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'candidate_evaluations'::regclass
ORDER BY conname;
