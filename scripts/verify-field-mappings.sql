-- ================================================================
-- Verify field_mappings structure in ai_mapping_config
-- Run this in Supabase SQL Editor to check the data
-- ================================================================

-- 1. Check if column exists and has data
SELECT 
  config_name,
  field_mappings IS NOT NULL as has_field_mappings,
  jsonb_typeof(field_mappings) as data_type,
  jsonb_object_keys(field_mappings) as table_keys
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';

-- 2. Count mappings per table
SELECT 
  config_name,
  (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidates')) as candidates_count,
  (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles')) as profiles_count,
  (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidates')) + 
  (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles')) as total_count
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';

-- 3. List all candidates table mappings
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidates') as field_name,
  (field_mappings->'candidates'->jsonb_object_keys(field_mappings->'candidates'))->>'source_field' as source,
  (field_mappings->'candidates'->jsonb_object_keys(field_mappings->'candidates'))->>'required' as required,
  (field_mappings->'candidates'->jsonb_object_keys(field_mappings->'candidates'))->>'priority' as priority
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping'
ORDER BY priority::int, field_name;

-- 4. List all candidate_profiles table mappings
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidate_profiles') as field_name,
  (field_mappings->'candidate_profiles'->jsonb_object_keys(field_mappings->'candidate_profiles'))->>'source_field' as source,
  (field_mappings->'candidate_profiles'->jsonb_object_keys(field_mappings->'candidate_profiles'))->>'required' as required,
  (field_mappings->'candidate_profiles'->jsonb_object_keys(field_mappings->'candidate_profiles'))->>'priority' as priority
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping'
ORDER BY priority::int, field_name;

-- 5. Check for missing critical fields (should map to 34 AI extraction prompts)
WITH ai_prompts AS (
  SELECT DISTINCT field_name 
  FROM ai_extraction_prompts 
  WHERE is_active = true
),
mapped_fields AS (
  SELECT jsonb_object_keys(field_mappings->'candidates') as field_name
  FROM ai_mapping_config
  WHERE config_name = 'default_cv_import_mapping'
  UNION
  SELECT jsonb_object_keys(field_mappings->'candidate_profiles') as field_name
  FROM ai_mapping_config
  WHERE config_name = 'default_cv_import_mapping'
)
SELECT 
  ap.field_name,
  CASE WHEN mf.field_name IS NOT NULL THEN '✅ Mapped' ELSE '❌ Missing' END as status
FROM ai_prompts ap
LEFT JOIN mapped_fields mf ON ap.field_name = mf.field_name
ORDER BY status, ap.field_name;

-- 6. Summary statistics
SELECT 
  '✅ field_mappings configured' as status,
  (SELECT COUNT(*) FROM ai_extraction_prompts WHERE is_active = true) as total_ai_prompts,
  (
    SELECT 
      (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidates')) + 
      (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles'))
    FROM ai_mapping_config
    WHERE config_name = 'default_cv_import_mapping'
  ) as total_mapped_fields,
  (
    SELECT COUNT(DISTINCT field_name)
    FROM (
      SELECT jsonb_object_keys(field_mappings->'candidates') as field_name
      FROM ai_mapping_config
      WHERE config_name = 'default_cv_import_mapping'
      UNION
      SELECT jsonb_object_keys(field_mappings->'candidate_profiles') as field_name
      FROM ai_mapping_config
      WHERE config_name = 'default_cv_import_mapping'
    ) all_fields
  ) as unique_mapped_fields;
