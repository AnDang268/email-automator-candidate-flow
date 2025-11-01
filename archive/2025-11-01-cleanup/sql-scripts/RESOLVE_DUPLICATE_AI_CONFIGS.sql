-- ═══════════════════════════════════════════════════════════════════════════
-- RESOLVE DUPLICATE AI CONFIGURATION SOURCES
-- ═══════════════════════════════════════════════════════════════════════════
--
-- PROBLEM: Both app_config and ai_providers_config contain AI settings (21 rows each)
-- SOLUTION: Determine object type, then consolidate to single source (app_config)
--
-- Run this in: Supabase Dashboard → SQL Editor
-- Date: 2025-11-01
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

-- ───────────────────────────────────────────────────────────────────────────
-- STEP 1: Identify object type (TABLE vs VIEW)
-- ───────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  obj_type TEXT;
  obj_exists BOOLEAN;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'STEP 1: Checking ai_providers_config type';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';

  -- Check if object exists and get its type
  SELECT
    CASE c.relkind
      WHEN 'r' THEN 'TABLE'
      WHEN 'v' THEN 'VIEW'
      WHEN 'm' THEN 'MATERIALIZED VIEW'
      ELSE 'UNKNOWN'
    END INTO obj_type
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'ai_providers_config';

  obj_exists := FOUND;

  IF NOT obj_exists THEN
    RAISE NOTICE '❌ ai_providers_config does NOT exist';
    RAISE NOTICE '✅ No action needed - already cleaned up';
    RETURN;
  END IF;

  RAISE NOTICE '✅ Found: ai_providers_config is a %', obj_type;
  RAISE NOTICE '';

  -- Provide recommendation based on type
  IF obj_type = 'VIEW' THEN
    RAISE NOTICE '📋 ANALYSIS: This is a VIEW';
    RAISE NOTICE '   ✅ Views are READ-ONLY - no data duplication';
    RAISE NOTICE '   ✅ Queries app_config dynamically';
    RAISE NOTICE '   ✅ Provides convenient structured access';
    RAISE NOTICE '';
    RAISE NOTICE '📌 RECOMMENDATION: KEEP IT (Views are acceptable)';
    RAISE NOTICE '';
    RAISE NOTICE '   However, check if the VIEW definition is correct:';
    RAISE NOTICE '   It should map to: app_config WHERE key LIKE ''ai.providers.%%''';
    RAISE NOTICE '';
    RAISE NOTICE '   To verify VIEW definition, run:';
    RAISE NOTICE '   SELECT pg_get_viewdef(''ai_providers_config''::regclass, true);';

  ELSIF obj_type = 'TABLE' THEN
    RAISE NOTICE '📋 ANALYSIS: This is a TABLE';
    RAISE NOTICE '   ❌ REDUNDANT - Duplicates data from app_config';
    RAISE NOTICE '   ❌ Causes confusion about source of truth';
    RAISE NOTICE '   ❌ Services use app_config, NOT this table';
    RAISE NOTICE '   ❌ Requires manual sync (error-prone)';
    RAISE NOTICE '';
    RAISE NOTICE '📌 RECOMMENDATION: DROP IT';
    RAISE NOTICE '';
    RAISE NOTICE '   ⚠️  This script will DROP the table in Step 3';
    RAISE NOTICE '   ⚠️  Review the comparison data in Step 2 first';

  ELSE
    RAISE NOTICE '⚠️  UNKNOWN object type: %', obj_type;
    RAISE NOTICE '📌 Manual investigation required';
  END IF;

  RAISE NOTICE '';
END $$;

-- ───────────────────────────────────────────────────────────────────────────
-- STEP 2: Compare data between both sources
-- ───────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'STEP 2: Data comparison';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Show row counts
SELECT
  'app_config' as source,
  COUNT(*) as total_rows,
  COUNT(DISTINCT split_part(key, '.', 3)) as unique_providers,
  STRING_AGG(DISTINCT split_part(key, '.', 3), ', ' ORDER BY split_part(key, '.', 3)) as provider_list
FROM app_config
WHERE key LIKE 'ai.providers.%'

UNION ALL

SELECT
  'ai_providers_config' as source,
  COUNT(*) as total_rows,
  COUNT(DISTINCT provider_id) as unique_providers,
  STRING_AGG(DISTINCT provider_id, ', ' ORDER BY provider_id) as provider_list
FROM ai_providers_config;

-- Show which services use which source
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📊 SERVICE USAGE:';
  RAISE NOTICE '   ✅ simpleAIProviderService → app_config (PRIMARY)';
  RAISE NOTICE '   ✅ AIConfigService → app_config';
  RAISE NOTICE '   ✅ unifiedAIExtractionService → app_config';
  RAISE NOTICE '   ❌ No services use ai_providers_config';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 SOURCE OF TRUTH: app_config';
  RAISE NOTICE '   Pattern: ai.providers.{id}.{setting}';
  RAISE NOTICE '';
END $$;

-- ───────────────────────────────────────────────────────────────────────────
-- STEP 3: Resolution (ONLY if ai_providers_config is a TABLE)
-- ───────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  obj_type TEXT;
BEGIN
  -- Re-check type
  SELECT
    CASE c.relkind
      WHEN 'r' THEN 'TABLE'
      WHEN 'v' THEN 'VIEW'
      ELSE 'OTHER'
    END INTO obj_type
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'ai_providers_config';

  IF obj_type != 'TABLE' THEN
    RAISE NOTICE '';
    RAISE NOTICE '═══════════════════════════════════════════════════════════';
    RAISE NOTICE 'STEP 3: No action needed';
    RAISE NOTICE '═══════════════════════════════════════════════════════════';
    RAISE NOTICE '';
    RAISE NOTICE '✅ ai_providers_config is a % - no cleanup needed', obj_type;
    RETURN;
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'STEP 3: Dropping redundant TABLE';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  WARNING: About to DROP ai_providers_config TABLE';
  RAISE NOTICE '   This action will:';
  RAISE NOTICE '   1. Create backup table (ai_providers_config_backup_20251101)';
  RAISE NOTICE '   2. Drop ai_providers_config CASCADE';
  RAISE NOTICE '   3. Verify removal';
  RAISE NOTICE '';

  -- Create backup
  EXECUTE 'CREATE TABLE IF NOT EXISTS ai_providers_config_backup_20251101 AS SELECT * FROM ai_providers_config';
  RAISE NOTICE '✅ Created backup: ai_providers_config_backup_20251101';

  -- Drop the redundant table
  EXECUTE 'DROP TABLE IF EXISTS ai_providers_config CASCADE';
  RAISE NOTICE '✅ Dropped table: ai_providers_config';

  -- Verify removal
  IF NOT EXISTS (
    SELECT FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ai_providers_config'
  ) THEN
    RAISE NOTICE '✅ Verified: ai_providers_config has been removed';
  ELSE
    RAISE WARNING '⚠️  ai_providers_config still exists (unexpected)';
  END IF;

  RAISE NOTICE '';
END $$;

-- ───────────────────────────────────────────────────────────────────────────
-- STEP 4: Verification
-- ───────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'STEP 4: Final verification';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Check app_config has all AI provider data
SELECT
  'app_config AI providers' as check_name,
  COUNT(*) as row_count,
  CASE
    WHEN COUNT(*) >= 19 THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status
FROM app_config
WHERE key LIKE 'ai.providers.%'
  AND is_active = true;

-- Check ai_providers_config status
SELECT
  'ai_providers_config exists' as check_name,
  CASE
    WHEN EXISTS (
      SELECT FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = 'ai_providers_config'
    ) THEN 'YES (VIEW or leftover)'
    ELSE 'NO (cleaned up)'
  END as status,
  CASE
    WHEN EXISTS (
      SELECT FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = 'ai_providers_config'
    ) THEN '⚠️  Still exists'
    ELSE '✅ PASS'
  END as result;

-- ───────────────────────────────────────────────────────────────────────────
-- SUMMARY & RECOMMENDATIONS
-- ───────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'SUMMARY';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📌 SINGLE SOURCE OF TRUTH: app_config';
  RAISE NOTICE '   Key pattern: ai.providers.{id}.{setting}';
  RAISE NOTICE '   Examples:';
  RAISE NOTICE '   - ai.providers.gemini.api_key';
  RAISE NOTICE '   - ai.providers.gemini.provider_type = "google"';
  RAISE NOTICE '   - ai.providers.gemini.enabled = "true"';
  RAISE NOTICE '';
  RAISE NOTICE '📌 SERVICES USING app_config:';
  RAISE NOTICE '   - simpleAIProviderService.ts';
  RAISE NOTICE '   - AIConfigService.ts';
  RAISE NOTICE '   - unifiedAIExtractionService.ts';
  RAISE NOTICE '   - aiPromptBasedExtractor.ts';
  RAISE NOTICE '';
  RAISE NOTICE '📌 FRONTEND COMPONENTS:';
  RAISE NOTICE '   - AIProviderStatusInline.tsx (uses simpleAIProviderService)';
  RAISE NOTICE '   - AIProviderConfigModal.tsx';
  RAISE NOTICE '';
  RAISE NOTICE '📌 NEXT STEPS:';
  RAISE NOTICE '   1. ✅ Run this script to resolve duplicates';
  RAISE NOTICE '   2. ⏳ Fix RLS policy (force-fix-rls.sql)';
  RAISE NOTICE '   3. ⏳ Test frontend: Settings → AI Configuration';
  RAISE NOTICE '   4. ⏳ Verify providers load correctly';
  RAISE NOTICE '';
END $$;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════════
-- END OF SCRIPT
-- ═══════════════════════════════════════════════════════════════════════════
