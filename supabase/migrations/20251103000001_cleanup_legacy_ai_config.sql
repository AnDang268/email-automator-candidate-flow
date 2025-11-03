-- Cleanup Legacy AI Configuration from app_config
--
-- Problem: AI providers have been migrated to dedicated ai_providers table
-- but old config still exists in app_config table causing confusion
--
-- Solution: Remove all legacy AI config keys from app_config

-- Step 1: Show what will be deleted (for logging)
DO $$
DECLARE
  config_row RECORD;
BEGIN
  RAISE NOTICE '🔍 Finding legacy AI config in app_config...';

  FOR config_row IN
    SELECT key, category, data_type
    FROM app_config
    WHERE key LIKE '%ai%' OR key LIKE '%provider%'
    ORDER BY key
  LOOP
    RAISE NOTICE '  - Found: % (category: %, type: %)',
      config_row.key,
      config_row.category,
      config_row.data_type;
  END LOOP;
END $$;

-- Step 2: Delete legacy AI config keys
-- These should all be in ai_providers table now
DELETE FROM app_config
WHERE key IN (
  'ai.provider',
  'ai.active_provider',
  'ai_active_provider',
  'ai.provider.active',
  'activeProvider',
  'ai_providers_list',
  'ai.providers_list',
  'ai.provider.list',
  'aiProvidersList',
  'ai_config',
  'ai.config',
  'gemini_api_key',
  'openai_api_key',
  'anthropic_api_key'
);

-- Step 3: Log result
DO $$
DECLARE
  remaining_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO remaining_count
  FROM app_config
  WHERE key LIKE '%ai%' OR key LIKE '%provider%';

  RAISE NOTICE '✅ Cleanup complete. Remaining AI-related keys: %', remaining_count;

  IF remaining_count > 0 THEN
    RAISE NOTICE '⚠️ Some AI-related keys still exist. Review them manually.';
  END IF;
END $$;

-- Step 4: Verify ai_providers table has data
DO $$
DECLARE
  providers_count INTEGER;
  enabled_count INTEGER;
BEGIN
  SELECT COUNT(*), COUNT(*) FILTER (WHERE enabled = true)
  INTO providers_count, enabled_count
  FROM ai_providers;

  RAISE NOTICE '📊 ai_providers table status:';
  RAISE NOTICE '  - Total providers: %', providers_count;
  RAISE NOTICE '  - Enabled providers: %', enabled_count;

  IF providers_count = 0 THEN
    RAISE WARNING '⚠️ ai_providers table is empty! Please configure AI providers via System Admin → AI/ML tab';
  END IF;
END $$;
