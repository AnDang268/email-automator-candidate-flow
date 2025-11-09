-- Migration: Add CV storage bucket configuration
-- Purpose: Make bucket name configurable instead of hardcoded
-- Tables affected: app_config

-- Add cv_storage bucket configuration
INSERT INTO app_config (key, value, description, category, is_active) VALUES
('cv_storage.bucket_name', 'candidate-files', 'Supabase Storage bucket name for CV files', 'cv_storage', true),
('cv_storage.max_file_size_mb', '10', 'Maximum CV file size in MB', 'cv_storage', true),
('cv_storage.allowed_extensions', '.pdf,.doc,.docx', 'Allowed CV file extensions (comma-separated)', 'cv_storage', true),
('cv_storage.generate_friendly_names', 'true', 'Generate friendly file names based on candidate name', 'cv_storage', true)
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Add performance configs that were missing
INSERT INTO app_config (key, value, description, category, is_active) VALUES
('ai.extraction.fuzzy_validation_enabled', 'true', 'Enable fuzzy validation for AI extracted data', 'ai.extraction', true),
('ai.extraction.timeout_seconds', '30', 'AI extraction timeout in seconds', 'ai.extraction', true),
('ai.extraction.batch_mode', 'true', 'Enable batch extraction mode (all fields in one call)', 'ai.extraction', true)
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

COMMIT;