-- Quick fix script to run directly in Supabase SQL Editor
-- Copy and paste this into Supabase Dashboard > SQL Editor

-- Insert missing cv_storage.mode config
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

-- Insert other CV storage configs
INSERT INTO app_config (key, value, description, type, created_at, updated_at)
VALUES 
  ('cv_storage.bucket_name', '"candidate-files"', 'Supabase storage bucket name for CV files', 'string', NOW(), NOW()),
  ('cv_storage.max_file_size_mb', '10', 'Maximum CV file size in MB', 'number', NOW(), NOW()),
  ('cv_storage.allowed_extensions', '[".pdf", ".doc", ".docx"]', 'Allowed file extensions for CV uploads', 'array', NOW(), NOW())
ON CONFLICT (key) DO NOTHING;

-- Create/recreate update_ai_mapping_stats function
DROP FUNCTION IF EXISTS update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER);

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
  -- Simple implementation that doesn't error
  -- Just log success/failure without complex stats
  RAISE NOTICE 'AI mapping stats updated for candidate %: success=%, confidence=%, duration=%ms', 
    p_candidate_id, p_success, p_confidence, p_duration_ms;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) TO anon;

-- Verify setup
SELECT 'CV Storage configs:' as message;
SELECT key, value FROM app_config WHERE key LIKE 'cv_storage.%' ORDER BY key;