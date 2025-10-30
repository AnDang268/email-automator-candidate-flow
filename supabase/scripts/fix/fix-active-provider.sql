-- Fix AI Active Provider - Should be provider name, not model ID
-- Current: ai.active_provider = 'gemini-2.5-flash' (WRONG - this is model ID)  
-- Should be: ai.active_provider = 'gemini' (CORRECT - this is provider name)

UPDATE app_config 
SET value = 'gemini'
WHERE key = 'ai.active_provider';

-- Verify the fix
SELECT 
  key,
  value,
  'Active provider should be provider name (gemini/openai/claude), not model ID' as note
FROM app_config 
WHERE key = 'ai.active_provider';

-- Also check if fallback logic works correctly:
SELECT 
  key, 
  value,
  CASE 
    WHEN key = 'ai.active_provider' THEN 'Main active provider setting'
    WHEN key LIKE 'ai.%.enabled' AND value = 'true' THEN 'Enabled provider'
    ELSE 'Other config'
  END as type
FROM app_config 
WHERE key = 'ai.active_provider' 
   OR (key LIKE 'ai.%.enabled' AND value = 'true')
ORDER BY key;