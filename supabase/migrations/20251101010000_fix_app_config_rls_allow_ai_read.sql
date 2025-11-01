-- Fix RLS policy for app_config to allow ANON users to read AI provider configs
-- Issue: ANON users cannot read category='ai' configs, blocking AI Provider UI
-- Solution: Allow ANON to SELECT ai configs, but NOT insert/update (only authenticated can modify)

-- Drop the restrictive anon read policy
DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;

-- Create new policy allowing anon to read public, system, ai, AND ocr configs
-- This allows the AI Provider Status UI and OCR Config UI to load provider configs
-- Security: ANON can only SELECT, not INSERT/UPDATE/DELETE
CREATE POLICY "Allow anon users to read public and ai configs"
  ON app_config
  FOR SELECT
  TO anon
  USING (
    category IN ('public', 'system', 'ai', 'ocr')
    AND is_active = true
  );

-- Verify the policy
DO $$
DECLARE
  policy_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'app_config'
    AND policyname = 'Allow anon users to read public and ai configs'
  ) INTO policy_exists;

  IF policy_exists THEN
    RAISE NOTICE '✅ RLS policy updated: ANON can now read AI provider configs';
  ELSE
    RAISE WARNING '❌ Failed to create RLS policy';
  END IF;
END $$;

-- Show all current policies for app_config
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📋 Current RLS policies for app_config:';
  RAISE NOTICE '================================================';

  FOR policy_record IN
    SELECT policyname, roles::text, cmd
    FROM pg_policies
    WHERE tablename = 'app_config'
    ORDER BY policyname
  LOOP
    RAISE NOTICE '  - % (%) for %',
      policy_record.policyname,
      policy_record.cmd,
      policy_record.roles;
  END LOOP;

  RAISE NOTICE '================================================';
END $$;
