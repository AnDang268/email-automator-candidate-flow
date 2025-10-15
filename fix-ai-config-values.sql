-- Fix AI Config - Update existing values
-- Problem: encrypted_value column, deprecated model, missing quotes

-- 1. Update model to latest stable version
UPDATE app_config 
SET 
  value = 'gemini-2.5-flash',
  updated_at = NOW()
WHERE key = 'ai.gemini.model';

-- 2. Move API key from encrypted_value to value (if using value column)
-- Option A: If StableAIConfig reads from 'value' column
UPDATE app_config 
SET 
  value = encrypted_value,
  updated_at = NOW()
WHERE key = 'ai.gemini.api_key' AND value IS NULL;

-- 3. Ensure enabled is proper string
UPDATE app_config 
SET 
  value = 'true',
  updated_at = NOW()
WHERE key = 'ai.gemini.enabled';

-- 4. Add active provider if missing
INSERT INTO app_config (key, value, category, data_type, is_public, is_active)
VALUES ('ai.active_provider', 'gemini', 'ai', 'string', false, true)
ON CONFLICT (key) DO UPDATE SET 
  value = 'gemini',
  updated_at = NOW();

-- 5. Update endpoint to use new model
UPDATE app_config 
SET 
  value = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
  updated_at = NOW()
WHERE key = 'ai.gemini.endpoint';

-- 6. Verify all changes
SELECT 
  key,
  CASE 
    WHEN key = 'ai.gemini.api_key' THEN 
      COALESCE(LEFT(value, 20), LEFT(encrypted_value, 20)) || '...'
    ELSE value
  END as display_value,
  is_encrypted,
  updated_at
FROM app_config 
WHERE key LIKE 'ai.gemini%' OR key = 'ai.active_provider'
ORDER BY key;
