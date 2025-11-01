-- ═══════════════════════════════════════════════════════════════════════════
-- FINAL RLS FIX FOR app_config
-- ═══════════════════════════════════════════════════════════════════════════
--
-- COPY THIS ENTIRE FILE AND RUN IN: Supabase Dashboard → SQL Editor
--
-- Problem: ANON users cannot read category='ai' configs
-- Solution: Create policy allowing ANON to SELECT ai/ocr categories
--
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

-- Step 1: Drop ALL existing policies on app_config
DO $$
DECLARE
  pol RECORD;
BEGIN
  RAISE NOTICE 'Dropping all existing policies on app_config...';
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'app_config'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON app_config', pol.policyname);
    RAISE NOTICE '  Dropped: %', pol.policyname;
  END LOOP;
END $$;

-- Step 2: Create clean ANON SELECT policy
CREATE POLICY "anon_select_active"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_active = true AND category IN ('public', 'system', 'ai', 'ocr', 'excel', 'ui', 'supabase', 'security', 'email', 'webhook', 'database', 'backup'));

-- Step 3: Create AUTHENTICATED policies
CREATE POLICY "authenticated_select"
  ON app_config
  FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "authenticated_insert"
  ON app_config
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "authenticated_update"
  ON app_config
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "authenticated_delete"
  ON app_config
  FOR DELETE
  TO authenticated
  USING (true);

-- Step 4: Verify policies created
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename = 'app_config'
    AND policyname IN ('anon_select_active', 'authenticated_select', 'authenticated_insert', 'authenticated_update', 'authenticated_delete');

  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'VERIFICATION';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE 'Policies created: % / 5', policy_count;

  IF policy_count = 5 THEN
    RAISE NOTICE '✅ All policies created successfully';
  ELSE
    RAISE WARNING '❌ Some policies failed to create';
  END IF;
END $$;

-- Step 5: Test data visibility (with SERVICE ROLE)
SELECT
  'AI configs test' as test_name,
  COUNT(*) as total_count,
  STRING_AGG(DISTINCT split_part(key, '.', 3), ', ') as providers
FROM app_config
WHERE key LIKE 'ai.providers.%' AND is_active = true;

-- Step 6: Show all policies
SELECT
  policyname,
  cmd,
  roles::text as roles_allowed
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════════
-- EXPECTED RESULT
-- ═══════════════════════════════════════════════════════════════════════════
--
-- After running this:
-- 1. You should see: "✅ All policies created successfully"
-- 2. AI configs test should show: 28 rows with providers: claude, gemini, openai
-- 3. Policies list should show 5 policies
--
-- Then test in your app:
-- - Refresh browser
-- - Go to Settings → AI Configuration
-- - Should see: Gemini, OpenAI, Claude providers
--
-- ═══════════════════════════════════════════════════════════════════════════
