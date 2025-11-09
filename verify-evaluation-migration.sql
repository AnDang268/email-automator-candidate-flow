-- ============================================================================
-- VERIFY EVALUATION SYSTEM MIGRATION
-- ============================================================================
-- Run this to verify everything is working correctly
-- ============================================================================

-- 1. Check table exists
SELECT
  'Table exists' as check_name,
  CASE
    WHEN EXISTS (
      SELECT FROM pg_tables
      WHERE schemaname = 'public'
      AND tablename = 'candidate_evaluations'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

-- 2. Check RLS is enabled
SELECT
  'RLS enabled' as check_name,
  CASE
    WHEN rowsecurity = true THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status
FROM pg_tables
WHERE tablename = 'candidate_evaluations';

-- 3. Check policies
SELECT
  'RLS Policies' as check_name,
  CASE
    WHEN COUNT(*) >= 3 THEN '✅ PASS (' || COUNT(*) || ' policies)'
    ELSE '❌ FAIL (' || COUNT(*) || ' policies, expected 3+)'
  END as status
FROM pg_policies
WHERE tablename = 'candidate_evaluations';

-- 4. Check indexes
SELECT
  'Indexes' as check_name,
  CASE
    WHEN COUNT(*) >= 7 THEN '✅ PASS (' || COUNT(*) || ' indexes)'
    ELSE '⚠️  WARNING (' || COUNT(*) || ' indexes, expected 7+)'
  END as status
FROM pg_indexes
WHERE tablename = 'candidate_evaluations';

-- 5. Check helper functions
SELECT
  'Helper Functions' as check_name,
  CASE
    WHEN COUNT(*) >= 5 THEN '✅ PASS (' || COUNT(*) || ' functions)'
    ELSE '⚠️  WARNING (' || COUNT(*) || ' functions)'
  END as status
FROM pg_proc
WHERE proname IN (
  'update_candidate_evaluations_updated_at',
  'get_candidate_evaluation_summary',
  'get_evaluator_statistics',
  'get_recruitment_funnel_analytics',
  'compare_evaluator_performance',
  'get_rejection_analysis',
  'get_candidate_quality_by_source'
);

-- 6. Show table structure
SELECT
  '📊 Table Structure' as info,
  COUNT(*) || ' columns' as details
FROM information_schema.columns
WHERE table_name = 'candidate_evaluations';

-- ============================================================================
-- DETAILED VIEW
-- ============================================================================

-- Show all columns
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'candidate_evaluations'
ORDER BY ordinal_position;

-- Show all policies
SELECT
  policyname,
  cmd as command,
  CASE
    WHEN roles = '{authenticated}' THEN '✅ authenticated'
    ELSE roles::text
  END as roles
FROM pg_policies
WHERE tablename = 'candidate_evaluations'
ORDER BY cmd;

-- Show all indexes
SELECT
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'candidate_evaluations'
ORDER BY indexname;

-- ============================================================================
-- TEST QUERY (No actual insert, just verify permissions)
-- ============================================================================

-- This should work (select is allowed for authenticated users)
SELECT COUNT(*) as total_evaluations
FROM candidate_evaluations;

-- ============================================================================
-- SUMMARY
-- ============================================================================

SELECT
  '🎉 MIGRATION VERIFICATION COMPLETE!' as message,
  'Table: candidate_evaluations' as detail1,
  'Status: Ready to use' as detail2,
  'Next: Test in app by clicking "Đánh giá" button' as detail3;
