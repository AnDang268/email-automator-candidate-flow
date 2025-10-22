-- =====================================================
-- EMERGENCY FIX: app_config 406 Not Acceptable Errors
-- =====================================================
-- Run this in Supabase SQL Editor to fix RLS policies
-- https://supabase.com/dashboard/project/YOUR_PROJECT/sql
-- =====================================================

BEGIN;

-- =====================================================
-- 1. CHECK CURRENT RLS STATUS
-- =====================================================
SELECT
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'app_config';

-- =====================================================
-- 2. CHECK CURRENT POLICIES
-- =====================================================
SELECT
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

-- =====================================================
-- 3. DROP ALL EXISTING POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Users can view public app config" ON app_config;
DROP POLICY IF EXISTS "Authenticated users can manage app config" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_read" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_write" ON app_config;
DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_all" ON app_config;
DROP POLICY IF EXISTS "app_config_public_read" ON app_config;

-- =====================================================
-- 4. CREATE NEW PERMISSIVE POLICIES
-- =====================================================

-- ✅ Allow authenticated users FULL ACCESS to all configs
CREATE POLICY "app_config_authenticated_all"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ✅ Allow anonymous users to read public configs only
CREATE POLICY "app_config_public_read"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_public = true);

-- =====================================================
-- 5. ENSURE RLS IS ENABLED
-- =====================================================
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 6. VERIFY NEW POLICIES
-- =====================================================
SELECT
  '✅ NEW POLICIES' as status,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

-- =====================================================
-- 7. TEST ACCESS (as system/postgres user)
-- =====================================================
SELECT
  '✅ DATA ACCESS TEST' as test,
  COUNT(*) as total_configs,
  COUNT(*) FILTER (WHERE is_public = true) as public_configs
FROM app_config;

COMMIT;

-- =====================================================
-- 8. RESULT MESSAGE
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '✅ ================================';
    RAISE NOTICE '✅ app_config RLS POLICIES FIXED!';
    RAISE NOTICE '✅ ================================';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Policy Summary:';
    RAISE NOTICE '   • Authenticated users: FULL ACCESS (SELECT, INSERT, UPDATE, DELETE)';
    RAISE NOTICE '   • Anonymous users: Read public configs only';
    RAISE NOTICE '';
    RAISE NOTICE '🔄 Next Steps:';
    RAISE NOTICE '   1. Refresh your browser (Ctrl+Shift+R)';
    RAISE NOTICE '   2. Open system-admin page';
    RAISE NOTICE '   3. Check console - should show "No Issues"';
    RAISE NOTICE '';
END $$;
