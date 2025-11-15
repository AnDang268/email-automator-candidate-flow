-- Migration: Simplify AI Providers Config
-- Purpose: Convert ai_providers_list JSON to individual rows for easier querying
-- Date: 2025-11-01

-- Step 1: Create function to migrate existing ai_providers_list JSON to individual rows
CREATE OR REPLACE FUNCTION migrate_ai_providers_list_to_rows()
RETURNS void AS $$
DECLARE
  providers_json JSONB;
  provider_item JSONB;
  provider_id TEXT;
  normalized_provider_id TEXT;
  existing_api_key TEXT;
  existing_encrypted_key TEXT;
  final_api_key TEXT;
BEGIN
  -- Get existing ai_providers_list JSON
  SELECT value::jsonb INTO providers_json
  FROM app_config
  WHERE key = 'ai_providers_list'
  LIMIT 1;

  -- If no data found, exit
  IF providers_json IS NULL THEN
    RAISE NOTICE 'No ai_providers_list found in app_config, skipping migration';
    RETURN;
  END IF;

  -- Loop through each provider in the JSON array
  FOR provider_item IN SELECT * FROM jsonb_array_elements(providers_json)
  LOOP
    provider_id := provider_item->>'provider';
    
    -- Skip if provider_id is null
    IF provider_id IS NULL THEN
      CONTINUE;
    END IF;

    -- Normalize provider ID: google -> gemini, anthropic -> claude
    normalized_provider_id := CASE
      WHEN provider_id = 'google' THEN 'gemini'
      WHEN provider_id = 'anthropic' THEN 'claude'
      ELSE provider_id
    END;

    -- Check for existing API key from legacy format (ai.{provider}.api_key)
    SELECT value, encrypted_value INTO existing_api_key, existing_encrypted_key
    FROM app_config
    WHERE key = 'ai.' || normalized_provider_id || '.api_key'
    LIMIT 1;

    -- Determine final API key (priority: encrypted > legacy plaintext > JSON plaintext)
    final_api_key := COALESCE(
      existing_encrypted_key,           -- 1st priority: encrypted_value from ai.gemini.api_key
      existing_api_key,                 -- 2nd priority: plaintext value from ai.gemini.api_key
      provider_item->>'apiKey',         -- 3rd priority: apiKey from ai_providers_list JSON
      ''                                 -- default: empty string
    );

    -- Insert or update individual config rows
    -- Pattern: ai.providers.{provider_id}.{setting}
    
    -- 1. enabled
    INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
    VALUES (
      'ai.providers.' || normalized_provider_id || '.enabled',
      COALESCE(provider_item->>'enabled', 'false'),
      'ai',
      'boolean',
      false,
      true,
      'Enable/disable ' || normalized_provider_id || ' AI provider'
    )
    ON CONFLICT (key) DO UPDATE SET
      value = EXCLUDED.value,
      updated_at = now();

    -- 2. api_key (with smart merging from multiple sources)
    INSERT INTO app_config (key, value, encrypted_value, category, data_type, is_public, is_active, is_encrypted, description)
    VALUES (
      'ai.providers.' || normalized_provider_id || '.api_key',
      CASE WHEN final_api_key = '' THEN '' ELSE NULL END,  -- NULL if encrypted
      CASE WHEN final_api_key != '' THEN final_api_key ELSE NULL END,  -- Use encrypted_value if available
      'ai',
      'string',
      false,
      true,
      CASE WHEN final_api_key != '' THEN true ELSE false END,
      'API key for ' || normalized_provider_id || ' provider'
    )
    ON CONFLICT (key) DO UPDATE SET
      value = CASE WHEN EXCLUDED.encrypted_value IS NOT NULL THEN NULL ELSE EXCLUDED.value END,
      encrypted_value = EXCLUDED.encrypted_value,
      is_encrypted = EXCLUDED.is_encrypted,
      updated_at = now();

    -- 3. model
    INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
    VALUES (
      'ai.providers.' || normalized_provider_id || '.model',
      COALESCE(provider_item->>'model', ''),
      'ai',
      'string',
      false,
      true,
      'Default model for ' || normalized_provider_id || ' provider'
    )
    ON CONFLICT (key) DO UPDATE SET
      value = EXCLUDED.value,
      updated_at = now();

    -- 4. endpoint (optional)
    IF provider_item->>'endpoint' IS NOT NULL THEN
      INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
      VALUES (
        'ai.providers.' || normalized_provider_id || '.endpoint',
        provider_item->>'endpoint',
        'ai',
        'string',
        false,
        true,
        'Custom endpoint for ' || normalized_provider_id || ' provider'
      )
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        updated_at = now();
    END IF;

    -- 5. temperature (optional)
    IF provider_item->>'temperature' IS NOT NULL THEN
      INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
      VALUES (
        'ai.providers.' || normalized_provider_id || '.temperature',
        provider_item->>'temperature',
        'ai',
        'number',
        false,
        true,
        'Temperature setting for ' || normalized_provider_id || ' provider'
      )
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        updated_at = now();
    END IF;

    -- 6. maxTokens (optional)
    IF provider_item->>'maxTokens' IS NOT NULL THEN
      INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
      VALUES (
        'ai.providers.' || normalized_provider_id || '.max_tokens',
        provider_item->>'maxTokens',
        'ai',
        'number',
        false,
        true,
        'Max tokens for ' || normalized_provider_id || ' provider'
      )
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        updated_at = now();
    END IF;

    RAISE NOTICE 'Migrated provider: % -> % (API key: %)', 
      provider_id, 
      normalized_provider_id,
      CASE WHEN final_api_key != '' THEN 'configured' ELSE 'empty' END;
  END LOOP;

  -- Mark old ai_providers_list as inactive (but keep for rollback)
  UPDATE app_config
  SET is_active = false,
      description = 'DEPRECATED: Migrated to individual rows (ai.providers.*.{setting})'
  WHERE key = 'ai_providers_list';

  -- Also mark legacy format as inactive (ai.gemini.api_key -> ai.providers.gemini.api_key)
  UPDATE app_config
  SET is_active = false,
      description = 'DEPRECATED: Migrated to ai.providers.gemini.api_key'
  WHERE key LIKE 'ai.gemini.%' 
    OR key LIKE 'ai.openai.%' 
    OR key LIKE 'ai.claude.%';

  RAISE NOTICE 'Migration completed successfully';
END;
$$ LANGUAGE plpgsql;

-- Step 2: Execute migration
SELECT migrate_ai_providers_list_to_rows();

-- Step 3: Ensure default providers exist with correct structure
-- API keys should be configured via System Admin UI, not hardcoded in migrations
INSERT INTO app_config (key, value, encrypted_value, category, data_type, is_public, is_active, is_encrypted, description)
VALUES
  -- Gemini (default enabled, API key must be set via UI)
  ('ai.providers.gemini.enabled', 'true', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable Gemini AI provider'),
  ('ai.providers.gemini.api_key', '', NULL, 'ai', 'string', false, true, true, 'API key for Gemini provider - SET VIA SYSTEM ADMIN'),
  ('ai.providers.gemini.model', 'gemini-2.5-flash', NULL, 'ai', 'string', false, true, false, 'Default model for Gemini provider'),
  ('ai.providers.gemini.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for Gemini provider'),
  ('ai.providers.gemini.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for Gemini provider'),

  -- OpenAI (default disabled)
  ('ai.providers.openai.enabled', 'false', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable OpenAI provider'),
  ('ai.providers.openai.api_key', '', NULL, 'ai', 'string', false, true, true, 'API key for OpenAI provider - SET VIA SYSTEM ADMIN'),
  ('ai.providers.openai.model', 'gpt-4o-mini', NULL, 'ai', 'string', false, true, false, 'Default model for OpenAI provider'),
  ('ai.providers.openai.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for OpenAI provider'),
  ('ai.providers.openai.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for OpenAI provider'),

  -- Claude (default disabled)
  ('ai.providers.claude.enabled', 'false', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable Claude provider'),
  ('ai.providers.claude.api_key', '', NULL, 'ai', 'string', false, true, true, 'API key for Claude provider - SET VIA SYSTEM ADMIN'),
  ('ai.providers.claude.model', 'claude-3-5-sonnet-20241022', NULL, 'ai', 'string', false, true, false, 'Default model for Claude provider'),
  ('ai.providers.claude.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for Claude provider'),
  ('ai.providers.claude.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for Claude provider')
ON CONFLICT (key) DO UPDATE SET
  -- Preserve existing API keys, only update structure fields
  value = CASE 
    WHEN app_config.key LIKE '%.api_key' THEN app_config.value  -- Keep existing API key
    WHEN EXCLUDED.value IS NOT NULL AND EXCLUDED.value != '' THEN EXCLUDED.value 
    ELSE app_config.value 
  END,
  encrypted_value = CASE
    WHEN app_config.key LIKE '%.api_key' THEN app_config.encrypted_value  -- Keep existing encrypted key
    WHEN EXCLUDED.encrypted_value IS NOT NULL AND EXCLUDED.encrypted_value != '' THEN EXCLUDED.encrypted_value
    ELSE app_config.encrypted_value
  END,
  is_encrypted = CASE
    WHEN app_config.key LIKE '%.api_key' THEN app_config.is_encrypted  -- Keep existing encryption status
    WHEN EXCLUDED.encrypted_value IS NOT NULL AND EXCLUDED.encrypted_value != '' THEN true
    ELSE app_config.is_encrypted
  END,
  description = EXCLUDED.description,  -- Always update description
  updated_at = now();

-- Step 4: Create view for easy querying (optional but helpful)
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
CREATE OR REPLACE VIEW ai_providers_config
WITH (security_invoker=true) AS
SELECT
  SPLIT_PART(key, '.', 3) AS provider_id,
  SPLIT_PART(key, '.', 4) AS setting,
  value,
  data_type,
  is_active
FROM app_config
WHERE key LIKE 'ai.providers.%.%'
  AND is_active = true
ORDER BY provider_id, setting;

COMMENT ON VIEW ai_providers_config IS 'Easy view of AI provider configurations - query by provider_id to get all settings';

-- Step 5: Grant permissions
GRANT SELECT ON ai_providers_config TO authenticated;
GRANT SELECT ON ai_providers_config TO anon;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ AI Providers config simplified successfully!';
  RAISE NOTICE '   - Old format: ai_providers_list (JSON array) - marked inactive';
  RAISE NOTICE '   - New format: ai.providers.{provider}.{setting} (individual rows)';
  RAISE NOTICE '   - Created view: ai_providers_config for easy querying';
  RAISE NOTICE '   - Query example: SELECT * FROM ai_providers_config WHERE provider_id = ''gemini''';
END $$;
