-- =====================================================
-- SIMPLE FIX: Merge 5 RLS policies into 1 for authenticated users
-- =====================================================

BEGIN;

-- =====================================================
-- 1. DROP ALL EXISTING POLICIES
-- =====================================================
DROP POLICY IF EXISTS "app_config_delete_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_insert_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_select_anon_public" ON app_config;
DROP POLICY IF EXISTS "app_config_select_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_update_authenticated" ON app_config;

-- =====================================================
-- 2. CREATE SINGLE POLICY FOR AUTHENTICATED USERS
-- =====================================================
CREATE POLICY "app_config_authenticated_all"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 3. CREATE POLICY FOR ANONYMOUS USERS
-- =====================================================
CREATE POLICY "app_config_anon_select"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_public = true);

-- =====================================================
-- 4. VERIFY POLICIES
-- =====================================================
SELECT
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

COMMIT;

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '✅ RLS POLICIES SIMPLIFIED!';
    RAISE NOTICE '';
    RAISE NOTICE 'Before: 5 separate policies (SELECT/INSERT/UPDATE/DELETE/ANON)';
    RAISE NOTICE 'After: 2 simple policies';
    RAISE NOTICE '  • app_config_authenticated_all: Full access for logged-in users';
    RAISE NOTICE '  • app_config_anon_select: Read-only for anonymous';
    RAISE NOTICE '';
    RAISE NOTICE 'Next: Hard refresh browser (Ctrl+Shift+R) and check Network tab';
END $$;
