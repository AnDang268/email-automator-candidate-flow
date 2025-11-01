-- Migration: Cleanup and Initialize AI Providers (Individual Rows Format)
-- Date: 2025-11-01
-- Purpose: Remove obsolete ai_providers_list and ensure individual row configs exist

BEGIN;

-- =====================================================
-- 1. CLEANUP: Mark old JSON format as inactive
-- =====================================================
UPDATE app_config
SET 
  is_active = false,
  description = COALESCE(description, '') || ' [DEPRECATED - Migrated to individual rows on 2025-11-01]'
WHERE key = 'ai_providers_list'
  AND is_active = true;

RAISE NOTICE '✅ Marked ai_providers_list as inactive';

-- =====================================================
-- 2. DROP ai_providers_config VIEW (if exists)
-- =====================================================
DROP VIEW IF EXISTS ai_providers_config CASCADE;

RAISE NOTICE '✅ Dropped ai_providers_config view';

-- =====================================================
-- 3. ENSURE INDIVIDUAL ROW CONFIGS EXIST
-- =====================================================
-- Insert default configurations if they don't exist

-- Gemini (Google)
INSERT INTO app_config (key, value, encrypted_value, category, data_type, is_public, is_active, is_encrypted, description)
VALUES
  ('ai.providers.gemini.enabled', 'true', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable Gemini AI provider'),
  ('ai.providers.gemini.api_key', NULL, NULL, 'ai', 'string', false, true, true, 'API key for Gemini provider - SET VIA SYSTEM ADMIN UI'),
  ('ai.providers.gemini.model', 'gemini-1.5-flash-latest', NULL, 'ai', 'string', false, true, false, 'Default model for Gemini provider'),
  ('ai.providers.gemini.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for Gemini provider'),
  ('ai.providers.gemini.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for Gemini provider'),
  ('ai.providers.gemini.timeout_ms', '30000', NULL, 'ai', 'number', false, true, false, 'Timeout in milliseconds for Gemini provider')
ON CONFLICT (key) DO UPDATE SET
  is_active = true,
  updated_at = now();

-- OpenAI
INSERT INTO app_config (key, value, encrypted_value, category, data_type, is_public, is_active, is_encrypted, description)
VALUES
  ('ai.providers.openai.enabled', 'false', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable OpenAI provider'),
  ('ai.providers.openai.api_key', NULL, NULL, 'ai', 'string', false, true, true, 'API key for OpenAI provider - SET VIA SYSTEM ADMIN UI'),
  ('ai.providers.openai.model', 'gpt-4o-mini', NULL, 'ai', 'string', false, true, false, 'Default model for OpenAI provider'),
  ('ai.providers.openai.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for OpenAI provider'),
  ('ai.providers.openai.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for OpenAI provider'),
  ('ai.providers.openai.timeout_ms', '30000', NULL, 'ai', 'number', false, true, false, 'Timeout in milliseconds for OpenAI provider')
ON CONFLICT (key) DO UPDATE SET
  is_active = true,
  updated_at = now();

-- Claude (Anthropic)
INSERT INTO app_config (key, value, encrypted_value, category, data_type, is_public, is_active, is_encrypted, description)
VALUES
  ('ai.providers.claude.enabled', 'false', NULL, 'ai', 'boolean', false, true, false, 'Enable/disable Claude provider'),
  ('ai.providers.claude.api_key', NULL, NULL, 'ai', 'string', false, true, true, 'API key for Claude provider - SET VIA SYSTEM ADMIN UI'),
  ('ai.providers.claude.model', 'claude-3-5-sonnet-20241022', NULL, 'ai', 'string', false, true, false, 'Default model for Claude provider'),
  ('ai.providers.claude.temperature', '0.7', NULL, 'ai', 'number', false, true, false, 'Temperature setting for Claude provider'),
  ('ai.providers.claude.max_tokens', '4096', NULL, 'ai', 'number', false, true, false, 'Max tokens for Claude provider'),
  ('ai.providers.claude.timeout_ms', '30000', NULL, 'ai', 'number', false, true, false, 'Timeout in milliseconds for Claude provider')
ON CONFLICT (key) DO UPDATE SET
  is_active = true,
  updated_at = now();

RAISE NOTICE '✅ Ensured individual row configs exist for all providers';

-- =====================================================
-- 4. SET ACTIVE PROVIDER (if not set)
-- =====================================================
INSERT INTO app_config (key, value, category, data_type, is_public, is_active, description)
VALUES ('ai.active_provider', 'gemini', 'ai', 'string', false, true, 'Currently active AI provider')
ON CONFLICT (key) DO UPDATE SET
  value = CASE 
    WHEN app_config.value IS NULL OR app_config.value = '' THEN 'gemini'
    ELSE app_config.value
  END,
  is_active = true,
  updated_at = now();

RAISE NOTICE '✅ Active provider set/verified';

-- =====================================================
-- 5. VERIFICATION QUERY
-- =====================================================
DO $$
DECLARE
  provider_count INT;
  active_provider TEXT;
  enabled_count INT;
BEGIN
  -- Count provider configs
  SELECT COUNT(DISTINCT split_part(key, '.', 3))
  INTO provider_count
  FROM app_config
  WHERE key LIKE 'ai.providers.%'
    AND is_active = true;

  -- Get active provider
  SELECT value
  INTO active_provider
  FROM app_config
  WHERE key = 'ai.active_provider';

  -- Count enabled providers
  SELECT COUNT(*)
  INTO enabled_count
  FROM app_config
  WHERE key LIKE 'ai.providers.%.enabled'
    AND value = 'true'
    AND is_active = true;

  RAISE NOTICE '==========================================';
  RAISE NOTICE 'AI PROVIDERS CLEANUP & INIT COMPLETE';
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'Total providers configured: %', provider_count;
  RAISE NOTICE 'Enabled providers: %', enabled_count;
  RAISE NOTICE 'Active provider: %', COALESCE(active_provider, 'NOT SET');
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Navigate to System Admin → AI/ML Configuration';
  RAISE NOTICE '2. Configure API keys for desired providers';
  RAISE NOTICE '3. Enable/disable providers as needed';
  RAISE NOTICE '==========================================';
END $$;

COMMIT;
