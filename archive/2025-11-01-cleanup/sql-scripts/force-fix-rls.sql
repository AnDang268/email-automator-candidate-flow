-- Force fix RLS policy for app_config
-- Run this via Supabase SQL Editor

BEGIN;

-- 1. Drop ALL existing ANON policies on app_config
DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;
DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config;
DROP POLICY IF EXISTS "Anon read public configs" ON app_config;
DROP POLICY IF EXISTS "anon_read_public" ON app_config;

-- 2. Create comprehensive ANON SELECT policy
CREATE POLICY "anon_can_read_public_system_ai_ocr"
  ON app_config
  FOR SELECT
  TO anon
  USING (
    is_active = true
    AND category IN ('public', 'system', 'ai', 'ocr')
  );

-- 3. Verify policy created
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename = 'app_config'
    AND policyname = 'anon_can_read_public_system_ai_ocr';

  IF policy_count > 0 THEN
    RAISE NOTICE '✅ Policy created successfully';
  ELSE
    RAISE WARNING '❌ Policy creation failed';
  END IF;
END $$;

COMMIT;

-- Test query (run as ANON role to verify)
-- SELECT count(*) FROM app_config WHERE category = 'ai';
-- Should return > 0
