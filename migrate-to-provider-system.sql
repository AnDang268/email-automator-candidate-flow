-- Migration: Chuyển từ ai.gemini.* sang AIProvider system
-- Date: 2025-10-15

-- Step 1: Lấy dữ liệu Gemini hiện tại
DO $$
DECLARE
  gemini_api_key TEXT;
  gemini_model TEXT := 'gemini-2.5-flash';
  gemini_enabled TEXT := 'false';
  gemini_endpoint TEXT := 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  gemini_temperature TEXT := '0.1';
  gemini_max_tokens TEXT := '8192';
  providers_json JSONB;
BEGIN
  -- Get API key from encrypted_value
  SELECT encrypted_value INTO gemini_api_key
  FROM app_config
  WHERE key = 'ai.gemini.api_key' AND is_encrypted = true
  LIMIT 1;

  -- Get enabled status
  SELECT value INTO gemini_enabled
  FROM app_config
  WHERE key = 'ai.gemini.enabled'
  LIMIT 1;

  -- Get model
  SELECT value INTO gemini_model
  FROM app_config
  WHERE key = 'ai.gemini.model'
  LIMIT 1;

  -- Get endpoint
  SELECT value INTO gemini_endpoint
  FROM app_config
  WHERE key = 'ai.gemini.endpoint'
  LIMIT 1;

  -- Get temperature
  SELECT value INTO gemini_temperature
  FROM app_config
  WHERE key = 'ai.gemini.temperature'
  LIMIT 1;

  -- Get max_tokens
  SELECT value INTO gemini_max_tokens
  FROM app_config
  WHERE key = 'ai.gemini.max_tokens'
  LIMIT 1;

  -- Build providers JSON array
  providers_json := jsonb_build_array(
    jsonb_build_object(
      'id', 'gemini-2.5-flash',
      'name', 'Gemini 2.5 Flash',
      'provider', 'google',
      'model', COALESCE(gemini_model, 'gemini-2.5-flash'),
      'apiKey', COALESCE(gemini_api_key, ''),
      'enabled', COALESCE(gemini_enabled, 'false') = 'true',
      'config', jsonb_build_object(
        'endpoint', COALESCE(gemini_endpoint, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'),
        'temperature', COALESCE(gemini_temperature, '0.1')::numeric,
        'maxTokens', COALESCE(gemini_max_tokens, '8192')::integer,
        'timeout', 30000
      )
    )
  );

  -- Step 2: Insert vào ai_providers_list
  INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted)
  VALUES (
    'ai_providers_list',
    providers_json::text,
    'ai',
    'json',
    false,
    false
  )
  ON CONFLICT (key) DO UPDATE
  SET 
    value = EXCLUDED.value,
    updated_at = NOW();

  -- Step 3: Set active provider
  INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted)
  VALUES (
    'ai.active_provider',
    'gemini-2.5-flash',
    'ai',
    'string',
    false,
    false
  )
  ON CONFLICT (key) DO UPDATE
  SET 
    value = EXCLUDED.value,
    updated_at = NOW();

  RAISE NOTICE '✅ Migration completed successfully!';
  RAISE NOTICE 'Provider: Gemini 2.5 Flash';
  RAISE NOTICE 'Enabled: %', COALESCE(gemini_enabled, 'false');
  RAISE NOTICE 'Has API Key: %', CASE WHEN gemini_api_key IS NOT NULL AND gemini_api_key != '' THEN 'Yes' ELSE 'No' END;
END $$;

-- Step 4: Verify migration
SELECT 
  key,
  CASE 
    WHEN key = 'ai_providers_list' THEN 
      'Providers: ' || (
        SELECT COUNT(*) 
        FROM jsonb_array_elements(value::jsonb)
      )::text || ' provider(s)'
    ELSE value
  END as value,
  updated_at
FROM app_config
WHERE key IN ('ai_providers_list', 'ai.active_provider')
ORDER BY key;

-- Step 5: Show provider details
SELECT 
  jsonb_pretty(value::jsonb) as "Providers Configuration"
FROM app_config
WHERE key = 'ai_providers_list';

-- Note: ai.gemini.* keys are kept for backward compatibility
-- They will be deprecated in future versions
