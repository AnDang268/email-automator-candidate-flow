-- Insert missing app_config records
-- Purpose: Add performance and storage configs that don't exist yet

-- Insert AI extraction performance configs
INSERT INTO app_config (key, value, description, category, is_active, created_at, updated_at)
VALUES 
-- AI Performance configs
('ai.extraction.fuzzy_validation_enabled', 'true', 'Enable/disable fuzzy validation for AI extraction (set to false for faster imports)', 'ai.extraction', true, NOW(), NOW()),
('ai.extraction.timeout_seconds', '30', 'Timeout for AI extraction requests in seconds', 'ai.extraction', true, NOW(), NOW()),
('ai.extraction.batch_mode', 'true', 'Use batch extraction mode for better performance', 'ai.extraction', true, NOW(), NOW()),

-- CV Storage configs  
('cv_storage.mode', 'SUPABASE_STORAGE', 'CV storage mode: EXTERNAL_URL or SUPABASE_STORAGE', 'cv_storage', true, NOW(), NOW()),
('cv_storage.bucket_name', 'candidate-files', 'Supabase Storage bucket name for CV files', 'cv_storage', true, NOW(), NOW()),
('cv_storage.max_file_size_mb', '10', 'Maximum CV file size in MB', 'cv_storage', true, NOW(), NOW()),
('cv_storage.allowed_extensions', '.pdf,.doc,.docx', 'Allowed CV file extensions (comma-separated)', 'cv_storage', true, NOW(), NOW()),
('cv_storage.generate_friendly_names', 'true', 'Generate friendly file names based on candidate name', 'cv_storage', true, NOW(), NOW())

ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  updated_at = NOW();

-- Verify insertion
SELECT 
  key, 
  value, 
  description, 
  category, 
  is_active,
  created_at
FROM app_config 
WHERE key LIKE 'ai.extraction%' OR key LIKE 'cv_storage%'
ORDER BY category, key;