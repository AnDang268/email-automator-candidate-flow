-- =====================================================
-- FIX: All Table RLS Policies
-- =====================================================
-- Fix RLS for all tables to allow authenticated users access
-- =====================================================

BEGIN;

-- =====================================================
-- 1. PROFILES TABLE
-- =====================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_authenticated_read" ON profiles;
DROP POLICY IF EXISTS "profiles_authenticated_update" ON profiles;
DROP POLICY IF EXISTS "profiles_all_authenticated" ON profiles;

-- Create permissive policy
CREATE POLICY "profiles_all_authenticated"
  ON profiles
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 2. APPLICATIONS TABLE
-- =====================================================
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view applications" ON applications;
DROP POLICY IF EXISTS "Users can create applications" ON applications;
DROP POLICY IF EXISTS "Users can update applications" ON applications;
DROP POLICY IF EXISTS "applications_authenticated_all" ON applications;
DROP POLICY IF EXISTS "applications_all_authenticated" ON applications;

-- Create permissive policy
CREATE POLICY "applications_all_authenticated"
  ON applications
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 3. EMAIL_LOGS TABLE
-- =====================================================
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view email logs" ON email_logs;
DROP POLICY IF EXISTS "Users can create email logs" ON email_logs;
DROP POLICY IF EXISTS "Users can update email logs" ON email_logs;
DROP POLICY IF EXISTS "email_logs_authenticated_all" ON email_logs;
DROP POLICY IF EXISTS "email_logs_all_authenticated" ON email_logs;

-- Create permissive policy
CREATE POLICY "email_logs_all_authenticated"
  ON email_logs
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 4. BASIC_ASSETS TABLE (already fixed but ensure)
-- =====================================================
ALTER TABLE basic_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can create basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can update basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can delete basic assets" ON basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_all" ON basic_assets;
DROP POLICY IF EXISTS "basic_assets_all_authenticated" ON basic_assets;

CREATE POLICY "basic_assets_all_authenticated"
  ON basic_assets
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 5. USER_RESOURCES TABLE
-- =====================================================
ALTER TABLE user_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can create user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can update user resources" ON user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_all" ON user_resources;
DROP POLICY IF EXISTS "user_resources_all_authenticated" ON user_resources;

CREATE POLICY "user_resources_all_authenticated"
  ON user_resources
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 6. CONTRACTS TABLE
-- =====================================================
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view contracts" ON contracts;
DROP POLICY IF EXISTS "Users can create contracts" ON contracts;
DROP POLICY IF EXISTS "contracts_authenticated_all" ON contracts;
DROP POLICY IF EXISTS "contracts_all_authenticated" ON contracts;

CREATE POLICY "contracts_all_authenticated"
  ON contracts
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 7. EMAIL_TEMPLATES TABLE
-- =====================================================
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view email templates" ON email_templates;
DROP POLICY IF EXISTS "email_templates_authenticated_all" ON email_templates;
DROP POLICY IF EXISTS "email_templates_all_authenticated" ON email_templates;

CREATE POLICY "email_templates_all_authenticated"
  ON email_templates
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 8. HR_ACTIONS TABLE
-- =====================================================
ALTER TABLE hr_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view hr actions" ON hr_actions;
DROP POLICY IF EXISTS "hr_actions_authenticated_all" ON hr_actions;
DROP POLICY IF EXISTS "hr_actions_all_authenticated" ON hr_actions;

CREATE POLICY "hr_actions_all_authenticated"
  ON hr_actions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 9. APP_CONFIG TABLE
-- =====================================================
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view app config" ON app_config;
DROP POLICY IF EXISTS "Users can update app config" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_all" ON app_config;
DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;

CREATE POLICY "app_config_all_authenticated"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 10. CANDIDATES TABLE
-- =====================================================
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view candidates" ON candidates;
DROP POLICY IF EXISTS "Users can create candidates" ON candidates;
DROP POLICY IF EXISTS "Users can update candidates" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_all" ON candidates;
DROP POLICY IF EXISTS "candidates_all_authenticated" ON candidates;

CREATE POLICY "candidates_all_authenticated"
  ON candidates
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- 11. CONTRACT_NOTIFICATIONS TABLE
-- =====================================================
ALTER TABLE contract_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view contract notifications" ON contract_notifications;
DROP POLICY IF EXISTS "Users can create contract notifications" ON contract_notifications;
DROP POLICY IF EXISTS "contract_notifications_authenticated_all" ON contract_notifications;
DROP POLICY IF EXISTS "contract_notifications_all_authenticated" ON contract_notifications;

CREATE POLICY "contract_notifications_all_authenticated"
  ON contract_notifications
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

COMMIT;

-- =====================================================
-- VERIFY ALL POLICIES
-- =====================================================
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'applications', 'email_logs', 'basic_assets',
                    'user_resources', 'contracts', 'email_templates', 'hr_actions',
                    'app_config', 'candidates')
ORDER BY tablename, policyname;

-- =====================================================
-- TEST ACCESS TO ALL TABLES
-- =====================================================
DO $$
DECLARE
  table_record RECORD;
  row_count INTEGER;
BEGIN
  RAISE NOTICE '=== Testing Table Access ===';

  FOR table_record IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN ('profiles', 'applications', 'email_logs', 'basic_assets',
                        'user_resources', 'contracts', 'email_templates', 'hr_actions',
                        'app_config', 'candidates')
    ORDER BY tablename
  LOOP
    EXECUTE format('SELECT COUNT(*) FROM %I', table_record.tablename) INTO row_count;
    RAISE NOTICE '✅ %: % rows', table_record.tablename, row_count;
  END LOOP;

  RAISE NOTICE '=== All tables accessible ===';
END $$;

DO $$ BEGIN
    RAISE NOTICE '🎉 All RLS policies fixed!';
    RAISE NOTICE '   • All authenticated users have full access to all tables';
END $$;
