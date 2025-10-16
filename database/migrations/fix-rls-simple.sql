-- =====================================================
-- Quick RLS Fix for Missing Tables
-- Run this in Supabase SQL Editor
-- =====================================================
-- This adds RLS policies for tables that were missing:
--  • app_config
--  • candidates
--  • contract_notifications
-- =====================================================

-- 1. APP_CONFIG TABLE
ALTER TABLE IF EXISTS app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;

CREATE POLICY "app_config_all_authenticated"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 2. CANDIDATES TABLE
ALTER TABLE IF EXISTS candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "candidates_all_authenticated" ON candidates;

CREATE POLICY "candidates_all_authenticated"
  ON candidates
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 3. CONTRACT_NOTIFICATIONS TABLE
ALTER TABLE IF EXISTS contract_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contract_notifications_all_authenticated" ON contract_notifications;

CREATE POLICY "contract_notifications_all_authenticated"
  ON contract_notifications
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Verify policies
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('app_config', 'candidates', 'contract_notifications')
ORDER BY tablename;
