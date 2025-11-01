-- Direct RLS Policy Fix for app_config
-- Run this in Supabase Dashboard → SQL Editor

BEGIN;

-- Step 1: Drop ALL existing anon policies
DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;
DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config;
DROP POLICY IF EXISTS "anon_can_read_public_system_ai_ocr" ON app_config;
DROP POLICY IF EXISTS "Anon read public configs" ON app_config;
DROP POLICY IF EXISTS "anon_read_public" ON app_config;

-- Step 2: Create new comprehensive policy
CREATE POLICY "anon_read_all_active_configs"
  ON app_config
  FOR SELECT
  TO anon
  USING (
    is_active = true
    AND category IN ('public', 'system', 'ai', 'ocr')
  );

-- Step 3: Verify policy
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename = 'app_config'
    AND policyname = 'anon_read_all_active_configs'
    AND roles::text LIKE '%anon%';

  IF policy_count > 0 THEN
    RAISE NOTICE '✅ Policy created: anon_read_all_active_configs';
  ELSE
    RAISE WARNING '❌ Policy NOT created';
  END IF;
END $$;

-- Step 4: Show all policies for app_config
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles::text as roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

-- Step 5: Test data visibility
SELECT
  'Test: AI configs' as test,
  COUNT(*) as count,
  STRING_AGG(DISTINCT split_part(key, '.', 3), ', ') as providers
FROM app_config
WHERE key LIKE 'ai.providers.%'
  AND is_active = true
  AND category = 'ai';

COMMIT;

-- Expected output:
-- ✅ Policy created: anon_read_all_active_configs
-- Test should show: gemini, openai, claude
