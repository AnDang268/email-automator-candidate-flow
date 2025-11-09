-- Check if candidate_evaluations table exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'candidate_evaluations'
  ) THEN
    RAISE NOTICE '⚠️ Table candidate_evaluations does NOT exist. Please run migration manually.';
    RAISE NOTICE '📄 Migration file: supabase/migrations/20251109000001_create_candidate_evaluations_table.sql';
    RAISE NOTICE '🔧 You can run it via Supabase SQL Editor or psql';
  ELSE
    RAISE NOTICE '✅ Table candidate_evaluations already exists!';

    -- Show table info
    RAISE NOTICE '📊 Table structure:';
  END IF;
END $$;

-- Show table structure if exists
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'candidate_evaluations'
ORDER BY ordinal_position;

-- Check RLS status
SELECT
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'candidate_evaluations';

-- Check policies
SELECT
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'candidate_evaluations';
