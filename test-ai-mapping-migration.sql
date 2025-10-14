-- ================================================================
-- TEST SCRIPT FOR AI MAPPING MIGRATION
-- ================================================================
-- Purpose: Verify migration was successful and test functions
-- Run this AFTER running the main migration file
-- ================================================================

-- 1. Check if table exists
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'ai_mapping_config';

-- Expected: 1 row with table_name = 'ai_mapping_config'

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'ai_mapping_config'
ORDER BY ordinal_position;

-- Expected: ~20 columns including id, config_name, enabled, field_mappings, etc.

-- 3. Check indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'ai_mapping_config'
  AND schemaname = 'public';

-- Expected: 3 indexes (primary key + 2 custom indexes)

-- 4. Check RLS is enabled
SELECT 
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'ai_mapping_config'
  AND schemaname = 'public';

-- Expected: rowsecurity = true

-- 5. Check RLS policies
SELECT 
  policyname,
  cmd,
  roles,
  qual
FROM pg_policies
WHERE tablename = 'ai_mapping_config'
  AND schemaname = 'public';

-- Expected: 2 policies (admin full access + authenticated read)

-- 6. Check functions exist
SELECT 
  routine_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN (
    'update_ai_mapping_stats',
    'get_active_ai_mapping_config',
    'update_ai_mapping_config_updated_at'
  );

-- Expected: 3 functions

-- 7. Check default configuration inserted
SELECT 
  config_name,
  enabled,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score,
  created_at
FROM public.ai_mapping_config;

-- Expected: 1 row with config_name = 'default_cv_import_mapping', enabled = true

-- 8. Check field_mappings structure
SELECT 
  config_name,
  jsonb_object_keys(field_mappings) as table_name
FROM public.ai_mapping_config;

-- Expected: 2 rows (candidates, candidate_profiles)

-- 9. Check candidates fields (should be 6)
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidates') as field_name
FROM public.ai_mapping_config;

-- Expected: 6 fields (email, phone, full_name, date_of_birth, address, gender)

-- 10. Check candidate_profiles fields (should be 14)
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidate_profiles') as field_name
FROM public.ai_mapping_config;

-- Expected: 14 fields (current_position, current_company, etc.)

-- 11. Test get_active_ai_mapping_config function
SELECT 
  id,
  config_name,
  enabled,
  jsonb_object_keys(field_mappings) as table_mappings
FROM get_active_ai_mapping_config();

-- Expected: Returns the enabled configuration

-- 12. Test update_ai_mapping_stats function
-- This will update statistics for testing
SELECT update_ai_mapping_stats(
  'default_cv_import_mapping', 
  true,  -- success
  0.95,  -- confidence
  5000   -- processing_time (ms)
);

-- Check updated statistics
SELECT 
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score,
  last_used_at
FROM public.ai_mapping_config;

-- Expected: total_mappings = 1, successful_mappings = 1, avg_confidence_score = 0.9500

-- 13. Test another update (failure case)
SELECT update_ai_mapping_stats(
  'default_cv_import_mapping',
  false, -- failure
  NULL,  -- no confidence
  NULL   -- no processing time
);

-- Check updated statistics
SELECT 
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score
FROM public.ai_mapping_config;

-- Expected: total_mappings = 2, successful_mappings = 1, failed_mappings = 1

-- 14. Check trigger_conditions
SELECT 
  config_name,
  trigger_conditions->>'min_ocr_confidence' as min_confidence,
  trigger_conditions->>'auto_trigger' as auto_trigger,
  trigger_conditions->>'trigger_on_import' as trigger_on_import
FROM public.ai_mapping_config;

-- Expected: min_confidence = 0.7, auto_trigger = true, trigger_on_import = true

-- 15. Check validation_rules
SELECT 
  config_name,
  jsonb_object_keys(validation_rules) as validated_field
FROM public.ai_mapping_config;

-- Expected: 5 fields (email, phone, date_of_birth, years_of_experience, expected_salary)

-- 16. Check ai_provider_preference
SELECT 
  config_name,
  ai_provider_preference->'primary'->>'provider' as primary_provider,
  ai_provider_preference->'primary'->>'model' as primary_model,
  ai_provider_preference->'fallback'->>'provider' as fallback_provider,
  ai_provider_preference->'alternative'->>'provider' as alternative_provider
FROM public.ai_mapping_config;

-- Expected: primary = openai, fallback = anthropic, alternative = gemini

-- 17. Check comments
SELECT 
  obj_description('public.ai_mapping_config'::regclass) as table_comment;

-- Expected: Description about AI mapping configuration

-- 18. Summary report
SELECT 
  '✅ Migration successful!' as status,
  (SELECT count(*) FROM public.ai_mapping_config) as config_count,
  (SELECT count(*) FROM information_schema.columns WHERE table_name = 'ai_mapping_config') as column_count,
  (SELECT count(*) FROM pg_indexes WHERE tablename = 'ai_mapping_config') as index_count,
  (SELECT count(*) FROM information_schema.routines WHERE routine_name LIKE '%ai_mapping%') as function_count,
  (SELECT count(*) FROM pg_policies WHERE tablename = 'ai_mapping_config') as policy_count;

-- Expected: All counts > 0

-- ================================================================
-- END OF TEST SCRIPT
-- ================================================================
