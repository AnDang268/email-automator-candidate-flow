-- Migration: fix_missing_configs_and_functions
-- Purpose: Fix missing configs and database functions causing 404/406 errors
-- Tables affected: app_config, and create missing functions

-- Step 1: Insert missing cv_storage.mode config if not exists
INSERT INTO app_config (key, value, description, type, created_at, updated_at)
VALUES (
  'cv_storage.mode',
  '"SUPABASE_STORAGE"',
  'CV Storage mode - SUPABASE_STORAGE or LOCAL_FILESYSTEM',
  'string',
  NOW(),
  NOW()
)
ON CONFLICT (key) DO NOTHING;

-- Step 2: Insert other CV storage related configs
INSERT INTO app_config (key, value, description, type, created_at, updated_at)
VALUES (
  'cv_storage.bucket_name',
  '"candidate-files"',
  'Supabase storage bucket name for CV files',
  'string',
  NOW(),
  NOW()
)
ON CONFLICT (key) DO NOTHING;

INSERT INTO app_config (key, value, description, type, created_at, updated_at)
VALUES (
  'cv_storage.max_file_size_mb',
  '10',
  'Maximum CV file size in MB',
  'number',
  NOW(),
  NOW()
)
ON CONFLICT (key) DO NOTHING;

INSERT INTO app_config (key, value, description, type, created_at, updated_at)
VALUES (
  'cv_storage.allowed_extensions',
  '[".pdf", ".doc", ".docx"]',
  'Allowed file extensions for CV uploads',
  'array',
  NOW(),
  NOW()
)
ON CONFLICT (key) DO NOTHING;

-- Step 3: Ensure update_ai_mapping_stats function exists (check both signatures)
-- First drop any existing versions to avoid conflicts
DROP FUNCTION IF EXISTS update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER);
DROP FUNCTION IF EXISTS update_ai_mapping_stats(p_candidate_id UUID, p_success BOOLEAN, p_confidence NUMERIC, p_duration_ms INTEGER);

-- Create the function with proper signature
CREATE OR REPLACE FUNCTION update_ai_mapping_stats(
  p_candidate_id UUID,
  p_success BOOLEAN,
  p_confidence NUMERIC DEFAULT NULL,
  p_duration_ms INTEGER DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update ai_mapping_config stats (if table exists)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_mapping_config') THEN
    UPDATE ai_mapping_config 
    SET 
      usage_count = COALESCE(usage_count, 0) + 1,
      success_count = COALESCE(success_count, 0) + CASE WHEN p_success THEN 1 ELSE 0 END,
      failure_count = COALESCE(failure_count, 0) + CASE WHEN p_success THEN 0 ELSE 1 END,
      avg_confidence = CASE 
        WHEN p_confidence IS NOT NULL AND COALESCE(usage_count, 0) > 0 THEN 
          (COALESCE(avg_confidence, 0) * COALESCE(usage_count, 0) + p_confidence) / (COALESCE(usage_count, 0) + 1)
        WHEN p_confidence IS NOT NULL THEN p_confidence
        ELSE COALESCE(avg_confidence, 0)
      END,
      avg_processing_time = CASE 
        WHEN p_duration_ms IS NOT NULL AND COALESCE(usage_count, 0) > 0 THEN 
          (COALESCE(avg_processing_time, 0) * COALESCE(usage_count, 0) + p_duration_ms) / (COALESCE(usage_count, 0) + 1)
        WHEN p_duration_ms IS NOT NULL THEN p_duration_ms
        ELSE COALESCE(avg_processing_time, 0)
      END,
      last_used = NOW(),
      updated_at = NOW()
    WHERE is_active = true;
  END IF;
  
  -- Log the mapping operation (you can extend this to log to a separate table if needed)
  -- For now, we'll just ensure the function doesn't error
  
END;
$$;

-- Step 4: Grant permissions
GRANT EXECUTE ON FUNCTION update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) TO anon;

-- Step 5: Add comment
COMMENT ON FUNCTION update_ai_mapping_stats IS 'Updates AI mapping statistics after each mapping operation. Called by dynamicFieldMapper.ts';

-- Step 6: Verify configs were inserted
DO $$
DECLARE
  config_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO config_count 
  FROM app_config 
  WHERE key LIKE 'cv_storage.%';
  
  IF config_count >= 4 THEN
    RAISE NOTICE 'CV storage configs successfully created/verified (% configs)', config_count;
  ELSE
    RAISE WARNING 'Only % CV storage configs found, expected at least 4', config_count;
  END IF;
END $$;
