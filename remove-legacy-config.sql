-- Remove Legacy AI Config Keys
-- Execute this SQL to completely remove all legacy AI configurations

-- 1. Remove legacy ai.legacy.* keys
DELETE FROM app_config 
WHERE key LIKE 'ai.legacy.%';

-- 2. Remove individual provider keys (ai.gemini.*, ai.openai.*, ai.claude.*)
DELETE FROM app_config 
WHERE key LIKE 'ai.gemini.%' 
   OR key LIKE 'ai.openai.%' 
   OR key LIKE 'ai.claude.%';

-- 3. Verify modern system only
SELECT key, value, created_at 
FROM app_config 
WHERE key IN ('ai_providers_list', 'ai.active_provider')
ORDER BY key;

-- Expected result: Only 2 rows with modern config keys