-- INSERT Gemini AI Configuration into app_config
-- Run this if the config doesn't exist yet

-- 1. Insert Gemini API Key
INSERT INTO app_config (key, value, description, category, data_type, is_public)
VALUES (
  'ai.gemini.api_key',
  '"AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg"',
  'Gemini API Key for AI features',
  'ai',
  'string',
  false
)
ON CONFLICT (key) 
DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 2. Insert Gemini Model Name
INSERT INTO app_config (key, value, description, category, data_type, is_public)
VALUES (
  'ai.gemini.model',
  '"gemini-2.5-flash"',
  'Gemini model name to use',
  'ai',
  'string',
  true
)
ON CONFLICT (key) 
DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 3. Insert Gemini Enabled Status
INSERT INTO app_config (key, value, description, category, data_type, is_public)
VALUES (
  'ai.gemini.enabled',
  '"true"',
  'Enable/disable Gemini AI provider',
  'ai',
  'boolean',
  true
)
ON CONFLICT (key) 
DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 4. Set Active Provider
INSERT INTO app_config (key, value, description, category, data_type, is_public)
VALUES (
  'ai.active_provider',
  '"gemini"',
  'Currently active AI provider',
  'ai',
  'string',
  true
)
ON CONFLICT (key) 
DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 5. Verify the insert
SELECT 
  key,
  value,
  description,
  updated_at
FROM app_config 
WHERE key LIKE 'ai.gemini%' 
   OR key = 'ai.active_provider'
ORDER BY key;
