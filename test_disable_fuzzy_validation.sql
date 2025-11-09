-- Quick test: Disable fuzzy validation to speed up CV import
-- Run this in Supabase SQL Editor to test performance

-- Disable fuzzy validation temporarily
UPDATE app_config 
SET value = 'false' 
WHERE key = 'ai.extraction.fuzzy_validation_enabled';

-- Check current settings
SELECT key, value, description, is_active 
FROM app_config 
WHERE key LIKE 'ai.extraction%' OR key LIKE 'cv_storage%'
ORDER BY key;

-- Revert back to enable fuzzy validation (run later if needed)
-- UPDATE app_config SET value = 'true' WHERE key = 'ai.extraction.fuzzy_validation_enabled';