-- ============================================================================
-- DEPLOYMENT VERIFICATION SCRIPT
-- ============================================================================
-- Run this in Supabase SQL Editor after applying migration
-- ============================================================================

-- ============================================================================
-- TEST 1: Verify New Columns Added (Expected: 5 rows)
-- ============================================================================
SELECT
  '1. Column Check' as test_name,
  table_name,
  column_name,
  data_type,
  is_nullable,
  CASE
    WHEN table_name = 'candidates' AND column_name = 'date_of_birth' THEN '✅'
    WHEN table_name = 'candidate_profiles' AND column_name = 'education_level' THEN '✅'
    WHEN table_name = 'candidate_profiles' AND column_name = 'major' THEN '✅'
    WHEN table_name = 'candidate_profiles' AND column_name = 'portfolio_url' THEN '✅'
    WHEN table_name = 'candidate_profiles' AND column_name = 'notes' THEN '✅'
    ELSE '❌'
  END as status
FROM information_schema.columns
WHERE table_name IN ('candidates', 'candidate_profiles')
  AND column_name IN ('date_of_birth', 'education_level', 'major', 'portfolio_url', 'notes')
ORDER BY table_name, column_name;

-- Expected Output: 5 rows with ✅ status

-- ============================================================================
-- TEST 2: Verify Indexes Created (Expected: 3 rows minimum)
-- ============================================================================
SELECT
  '2. Index Check' as test_name,
  schemaname,
  tablename,
  indexname,
  '✅' as status
FROM pg_indexes
WHERE schemaname = 'public'
  AND (
    indexname LIKE '%date_of_birth%' OR
    indexname LIKE '%education_level%' OR
    indexname LIKE '%major%'
  )
ORDER BY tablename, indexname;

-- Expected Output: 3 rows

-- ============================================================================
-- TEST 3: Verify Constraints Added (Expected: 1 row)
-- ============================================================================
SELECT
  '3. Constraint Check' as test_name,
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as definition,
  '✅' as status
FROM pg_constraint
WHERE conname = 'check_education_level'
  AND conrelid = 'candidate_profiles'::regclass;

-- Expected Output: 1 row with check_education_level constraint

-- ============================================================================
-- TEST 4: Check ai_mapping_config Exists (Expected: 1 row)
-- ============================================================================
SELECT
  '4. Config Check' as test_name,
  config_name,
  enabled,
  total_mappings,
  successful_mappings,
  CASE
    WHEN enabled = true THEN '✅ Enabled'
    ELSE '⚠️ Disabled'
  END as status
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';

-- Expected Output: 1 row with enabled = true

-- ============================================================================
-- TEST 5: Verify Email Templates Exist (Expected: 3 rows)
-- ============================================================================
SELECT
  '5. Email Template Check' as test_name,
  template_name,
  template_code,
  is_active,
  CASE
    WHEN is_active = true THEN '✅ Active'
    ELSE '⚠️ Inactive'
  END as status
FROM email_templates
WHERE template_code IN (
  'TEMPLATE_CV_IMPORT_FAILED',
  'TEMPLATE_CV_QUALITY_IMPROVEMENT',
  'TEMPLATE_CV_IMPORT_SUCCESS'
)
ORDER BY template_code;

-- Expected Output: 3 rows

-- ============================================================================
-- TEST 6: Check All Expected Fields in candidate_profiles
-- ============================================================================
SELECT
  '6. All Fields Check' as test_name,
  column_name,
  data_type,
  CASE
    WHEN column_name IN (
      'experience_years', 'certs', 'language_skills', 'work_history',
      'salary_expectation_low', 'salary_expectation_high',
      'current_position', 'current_company', 'skills', 'cv_summary',
      'availability_date', 'education_level', 'major', 'portfolio_url', 'notes'
    ) THEN '✅'
    ELSE '⚠️'
  END as status
FROM information_schema.columns
WHERE table_name = 'candidate_profiles'
  AND column_name IN (
    'experience_years',        -- mapped from years_of_experience
    'certs',                   -- mapped from certifications
    'language_skills',         -- mapped from languages
    'work_history',            -- mapped from work_experience_json
    'salary_expectation_low',  -- split from expected_salary
    'salary_expectation_high', -- split from expected_salary
    'current_position',
    'current_company',
    'skills',
    'cv_summary',
    'availability_date',
    'education_level',         -- NEW
    'major',                   -- NEW
    'portfolio_url',           -- NEW
    'notes'                    -- NEW
  )
ORDER BY column_name;

-- Expected Output: 15 rows with ✅ status

-- ============================================================================
-- TEST 7: Sample Data Test (After importing a CV)
-- ============================================================================
SELECT
  '7. Sample Data Check' as test_name,
  c.full_name,
  c.email,
  c.date_of_birth,
  p.experience_years,
  p.education_level,
  p.major,
  p.portfolio_url,
  p.notes,
  c.created_at
FROM candidates c
LEFT JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC
LIMIT 1;

-- Expected: Latest candidate with new fields populated

-- ============================================================================
-- TEST 8: Statistics Check
-- ============================================================================
SELECT
  '8. Statistics Check' as test_name,
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  ROUND((successful_mappings::float / NULLIF(total_mappings, 0) * 100)::numeric, 2) as success_rate_pct,
  ROUND(avg_confidence_score::numeric, 4) as avg_confidence,
  last_used_at,
  CASE
    WHEN total_mappings > 0 THEN '✅ Has data'
    ELSE '⚠️ No imports yet'
  END as status
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';

-- Expected: total_mappings > 0 after first import

-- ============================================================================
-- SUMMARY
-- ============================================================================
SELECT
  '✅ DEPLOYMENT VERIFICATION COMPLETE' as message,
  COUNT(*) FILTER (WHERE table_name IN ('candidates', 'candidate_profiles')) as new_columns_count,
  (SELECT COUNT(*) FROM pg_indexes WHERE indexname LIKE '%date_of_birth%' OR indexname LIKE '%education_level%' OR indexname LIKE '%major%') as new_indexes_count,
  (SELECT COUNT(*) FROM ai_mapping_config WHERE config_name = 'default_cv_import_mapping' AND enabled = true) as active_configs_count,
  (SELECT COUNT(*) FROM email_templates WHERE template_code LIKE 'TEMPLATE_CV_%' AND is_active = true) as active_templates_count
FROM information_schema.columns
WHERE table_name IN ('candidates', 'candidate_profiles')
  AND column_name IN ('date_of_birth', 'education_level', 'major', 'portfolio_url', 'notes');

-- Expected Output:
-- new_columns_count: 5
-- new_indexes_count: 3
-- active_configs_count: 1
-- active_templates_count: 3

-- ============================================================================
-- QUICK HEALTH CHECK (Run this periodically)
-- ============================================================================
WITH health_check AS (
  SELECT
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'candidates' AND column_name = 'date_of_birth') as has_date_of_birth,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'candidate_profiles' AND column_name = 'education_level') as has_education_level,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'candidate_profiles' AND column_name = 'major') as has_major,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'candidate_profiles' AND column_name = 'portfolio_url') as has_portfolio_url,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'candidate_profiles' AND column_name = 'notes') as has_notes,
    (SELECT enabled FROM ai_mapping_config WHERE config_name = 'default_cv_import_mapping') as config_enabled,
    (SELECT COUNT(*) FROM email_templates WHERE template_code LIKE 'TEMPLATE_CV_%' AND is_active = true) as active_email_templates
)
SELECT
  'Health Check' as test_name,
  CASE
    WHEN has_date_of_birth = 1 AND
         has_education_level = 1 AND
         has_major = 1 AND
         has_portfolio_url = 1 AND
         has_notes = 1 AND
         config_enabled = true AND
         active_email_templates >= 3
    THEN '✅ ALL SYSTEMS GO!'
    ELSE '⚠️ ISSUES DETECTED - Check individual tests above'
  END as status,
  has_date_of_birth,
  has_education_level,
  has_major,
  has_portfolio_url,
  has_notes,
  config_enabled,
  active_email_templates
FROM health_check;

-- ============================================================================
-- END OF VERIFICATION SCRIPT
-- ============================================================================
-- If all tests pass, deployment is successful!
-- Next: Test CV import via UI
-- ============================================================================
