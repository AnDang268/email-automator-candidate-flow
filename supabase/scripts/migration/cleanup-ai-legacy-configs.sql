-- Clean up unused ai.legacy.* configurations
-- These configs are no longer used after migration to ai_providers_list format

-- First, show what will be deleted
SELECT 
  key,
  value,
  description,
  created_at,
  updated_at
FROM app_config 
WHERE key LIKE 'ai.legacy.%'
ORDER BY key;

-- Count legacy configs
SELECT COUNT(*) as legacy_config_count 
FROM app_config 
WHERE key LIKE 'ai.legacy.%';

-- Delete unused ai.legacy.* configs
-- Uncomment below line to actually delete:
-- DELETE FROM app_config WHERE key LIKE 'ai.legacy.%';

-- Verify deletion (should return 0 if deleted)
-- SELECT COUNT(*) as remaining_legacy_configs FROM app_config WHERE key LIKE 'ai.legacy.%';