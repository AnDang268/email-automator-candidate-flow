-- Fix duplicate AI configuration sources
-- Run this in Supabase SQL Editor

BEGIN;

-- 1. Check if ai_providers_config is a VIEW or TABLE
DO $$
DECLARE
  obj_type TEXT;
BEGIN
  SELECT
    CASE
      WHEN c.relkind = 'r' THEN 'TABLE'
      WHEN c.relkind = 'v' THEN 'VIEW'
      WHEN c.relkind = 'm' THEN 'MATERIALIZED VIEW'
      ELSE 'UNKNOWN'
    END INTO obj_type
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'ai_providers_config';

  RAISE NOTICE 'ai_providers_config is a: %', obj_type;

  -- If it's a VIEW, show definition
  IF obj_type = 'VIEW' THEN
    RAISE NOTICE 'This is a VIEW - it''s OK to keep as read-only view of app_config';
    RAISE NOTICE 'View definition can be checked via: \d+ ai_providers_config';
  END IF;

  -- If it's a TABLE, it's redundant
  IF obj_type = 'TABLE' THEN
    RAISE WARNING 'This is a TABLE - it''s redundant! Should drop it.';
    RAISE NOTICE 'All data exists in app_config already.';
    RAISE NOTICE 'To drop: DROP TABLE ai_providers_config CASCADE;';
  END IF;
END $$;

-- 2. If you want to drop the TABLE (ONLY if it's confirmed as TABLE, not VIEW):
-- Uncomment below ONLY after confirming it's a redundant TABLE:

/*
-- DANGER: Only run this if ai_providers_config is a TABLE and you confirmed it's redundant!
DROP TABLE IF EXISTS ai_providers_config CASCADE;

-- Verify
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public' AND tablename = 'ai_providers_config'
  ) AND NOT EXISTS (
    SELECT FROM pg_views
    WHERE schemaname = 'public' AND viewname = 'ai_providers_config'
  ) THEN
    RAISE NOTICE '✅ ai_providers_config has been removed';
  ELSE
    RAISE NOTICE '⚠️ ai_providers_config still exists';
  END IF;
END $$;
*/

-- 3. Alternative: If it's a VIEW with wrong definition, recreate it
-- Uncomment below to create correct VIEW:

/*
-- Drop existing view
DROP VIEW IF EXISTS ai_providers_config CASCADE;

-- Recreate view with correct mapping
CREATE OR REPLACE VIEW ai_providers_config AS
SELECT
  split_part(key, '.', 3) AS provider_id,
  split_part(key, '.', 4) AS setting,
  value,
  data_type,
  is_active
FROM app_config
WHERE key LIKE 'ai.providers.%.%'
  AND is_active = true
ORDER BY provider_id, setting;

-- Grant permissions
GRANT SELECT ON ai_providers_config TO authenticated;
GRANT SELECT ON ai_providers_config TO anon;

COMMENT ON VIEW ai_providers_config IS 'Read-only view of AI provider configurations from app_config';

-- Verify
SELECT COUNT(*) as total_settings FROM ai_providers_config;
*/

COMMIT;

-- 4. Show current status
SELECT
  'app_config' as source,
  COUNT(*) as total_rows,
  COUNT(DISTINCT split_part(key, '.', 3)) as providers
FROM app_config
WHERE key LIKE 'ai.providers.%'

UNION ALL

SELECT
  'ai_providers_config' as source,
  COUNT(*) as total_rows,
  COUNT(DISTINCT provider_id) as providers
FROM ai_providers_config;

-- 5. Recommendation
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '📋 RECOMMENDATION';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE 'Primary source: app_config (pattern: ai.providers.{id}.{setting})';
  RAISE NOTICE 'All services use: app_config';
  RAISE NOTICE '';
  RAISE NOTICE 'If ai_providers_config is:';
  RAISE NOTICE '  - VIEW: Keep it (convenient read-only view)';
  RAISE NOTICE '  - TABLE: Drop it (redundant, causes confusion)';
  RAISE NOTICE '';
  RAISE NOTICE 'Action: Check output above to see what it is.';
  RAISE NOTICE '';
END $$;
