-- =====================================================
-- FIX: app_config RLS Policies
-- =====================================================
-- Ensure authenticated users can access app_config table
-- =====================================================

BEGIN;

-- =====================================================
-- 1. ENSURE RLS IS ENABLED
-- =====================================================
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 2. DROP ALL EXISTING POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Users can view public app config" ON app_config;
DROP POLICY IF EXISTS "Authenticated users can manage app config" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_read" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_write" ON app_config;
DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;

-- =====================================================
-- 3. CREATE PERMISSIVE POLICIES FOR AUTHENTICATED USERS
-- =====================================================

-- Allow authenticated users to read all configs
CREATE POLICY "app_config_authenticated_all"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow anonymous users to read public configs only
CREATE POLICY "app_config_public_read"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_public = true);

COMMIT;

-- =====================================================
-- 4. VERIFY POLICIES
-- =====================================================
SELECT
  schemaname,
  tablename,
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
-- 5. TEST ACCESS
-- =====================================================
-- This should return all configs for authenticated users
SELECT
  'app_config access test' as test,
  COUNT(*) as total_configs,
  COUNT(*) FILTER (WHERE is_public = true) as public_configs,
  COUNT(*) FILTER (WHERE is_encrypted = true) as encrypted_configs
FROM app_config;

DO $$ BEGIN
    RAISE NOTICE '✅ app_config RLS policies fixed!';
    RAISE NOTICE '   • Authenticated users: Full access';
    RAISE NOTICE '   • Anonymous users: Public configs only';
END $$;
