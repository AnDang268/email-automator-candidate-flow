-- =====================================================
-- FIX: app_config table - Add is_public column if missing
-- =====================================================
-- Run this in Supabase SQL Editor
-- =====================================================

BEGIN;

-- =====================================================
-- 1. CHECK CURRENT SCHEMA
-- =====================================================
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'app_config'
ORDER BY ordinal_position;

-- =====================================================
-- 2. ADD is_public COLUMN IF NOT EXISTS
-- =====================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_config' AND column_name = 'is_public'
  ) THEN
    ALTER TABLE app_config ADD COLUMN is_public BOOLEAN DEFAULT false;
    RAISE NOTICE '✅ Added is_public column';
  ELSE
    RAISE NOTICE '✅ is_public column already exists';
  END IF;
END $$;

-- =====================================================
-- 3. UPDATE NULL VALUES TO false
-- =====================================================
UPDATE app_config
SET is_public = false
WHERE is_public IS NULL;

-- =====================================================
-- 4. SET DEFAULT FOR FUTURE INSERTS
-- =====================================================
ALTER TABLE app_config
ALTER COLUMN is_public SET DEFAULT false;

ALTER TABLE app_config
ALTER COLUMN is_public SET NOT NULL;

-- =====================================================
-- 5. SIMPLIFY RLS POLICIES - ALLOW ALL FOR AUTHENTICATED
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "app_config_delete_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_insert_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_select_anon_public" ON app_config;
DROP POLICY IF EXISTS "app_config_select_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_update_authenticated" ON app_config;

-- Create simplified policies
CREATE POLICY "app_config_all_authenticated"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "app_config_select_anon"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_public = true);

-- =====================================================
-- 6. VERIFY SCHEMA
-- =====================================================
SELECT
  '✅ FINAL SCHEMA' as status,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'app_config'
ORDER BY ordinal_position;

-- =====================================================
-- 7. VERIFY POLICIES
-- =====================================================
SELECT
  '✅ FINAL POLICIES' as status,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;

-- =====================================================
-- 8. VERIFY DATA
-- =====================================================
SELECT
  '✅ DATA CHECK' as status,
  COUNT(*) as total_rows,
  COUNT(*) FILTER (WHERE is_public = true) as public_rows,
  COUNT(*) FILTER (WHERE is_public = false) as private_rows,
  COUNT(*) FILTER (WHERE is_public IS NULL) as null_rows
FROM app_config;

COMMIT;

-- =====================================================
-- 9. RESULT MESSAGE
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '✅ ========================================';
    RAISE NOTICE '✅ app_config TABLE SCHEMA & RLS FIXED!';
    RAISE NOTICE '✅ ========================================';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Changes:';
    RAISE NOTICE '   • is_public column: Ensured (DEFAULT false, NOT NULL)';
    RAISE NOTICE '   • RLS Policy: Simplified to 2 policies';
    RAISE NOTICE '   • Authenticated: Full access (ALL operations)';
    RAISE NOTICE '   • Anonymous: Read public configs only';
    RAISE NOTICE '';
    RAISE NOTICE '🔄 Next Steps:';
    RAISE NOTICE '   1. Hard refresh browser (Ctrl+Shift+R)';
    RAISE NOTICE '   2. Open system-admin page';
    RAISE NOTICE '   3. Check Network tab - should be all 200 OK';
    RAISE NOTICE '';
END $$;
