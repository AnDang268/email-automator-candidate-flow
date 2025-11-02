--- CLEANUP: Delete old AI provider configs from app_config
-- Run this in Supabase SQL Editor AFTER verifying ai_providers table works correctly

-- =====================================================
-- BACKUP FIRST (Optional - for safety)
-- =====================================================

-- Create backup of AI configs before deletion
-- CREATE TABLE app_config_ai_backup AS
-- SELECT * FROM app_config WHERE key LIKE 'ai.providers.%';

-- =====================================================
-- DELETE AI PROVIDER CONFIGS
-- =====================================================

-- Delete all individual AI provider configuration rows
-- Pattern: ai.providers.{provider_id}.{field}
DELETE FROM app_config 
WHERE key LIKE 'ai.providers.%.%'
  AND key NOT LIKE 'ai.active_provider';

-- Keep ai.active_provider for backward compatibility (can delete later if not needed)
-- DELETE FROM app_config WHERE key = 'ai.active_provider';

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Check remaining AI configs (should only show ai.active_provider if kept)
SELECT key, value, encrypted_value 
FROM app_config 
WHERE key LIKE 'ai.%'
ORDER BY key;

-- Count deleted rows
-- Should show 0 or just 1 (ai.active_provider)
SELECT COUNT(*) as remaining_ai_configs
FROM app_config 
WHERE key LIKE 'ai.providers.%';

-- =====================================================
-- SUMMARY
-- =====================================================

-- This cleanup removes scattered AI provider configs like:
-- - ai.providers.gemini.api_key
-- - ai.providers.gemini.enabled
-- - ai.providers.gemini.model
-- - ai.providers.gemini.endpoint
-- - ai.providers.gemini.temperature
-- - ai.providers.gemini.max_tokens
-- - ai.providers.openai.* (all fields)
-- - ai.providers.claude.* (all fields)
-- 
-- All data now lives in ai_providers table with proper structure
