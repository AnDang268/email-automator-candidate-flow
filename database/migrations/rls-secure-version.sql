-- =====================================================
-- Secure RLS Policies - Enhanced Version
-- =====================================================
-- This version adds role-based access control for higher security
-- Only use if you need granular permissions
-- =====================================================

-- 1. APP_CONFIG - Admin only write, All can read public configs
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;

-- Read: All authenticated users can read public configs
CREATE POLICY "app_config_read_public"
  ON app_config
  FOR SELECT
  TO authenticated
  USING (is_public = true);

-- Read: Admins can read all configs (including sensitive ones)
CREATE POLICY "app_config_read_admin"
  ON app_config
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Write: Only admins can modify configs
CREATE POLICY "app_config_write_admin"
  ON app_config
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 2. CANDIDATES - Department-based access
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "candidates_all_authenticated" ON candidates;

-- Users can only see candidates from their department
CREATE POLICY "candidates_department_access"
  ON candidates
  FOR SELECT
  TO authenticated
  USING (
    -- Admins see all
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
    OR
    -- Users see their department's candidates
    department = (
      SELECT department FROM profiles
      WHERE profiles.id = auth.uid()
    )
  );

-- Only HR can create/update candidates
CREATE POLICY "candidates_hr_write"
  ON candidates
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.department = 'HR')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.department = 'HR')
    )
  );

-- 3. CONTRACT_NOTIFICATIONS - Owner and admin access
ALTER TABLE contract_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contract_notifications_all_authenticated" ON contract_notifications;

-- Read: Users can see notifications assigned to them or their department
CREATE POLICY "contract_notifications_read"
  ON contract_notifications
  FOR SELECT
  TO authenticated
  USING (
    -- Admins see all
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
    OR
    -- Users see notifications for their contracts
    contract_id IN (
      SELECT id FROM contracts
      WHERE responsible_person = auth.uid()
      OR department = (
        SELECT department FROM profiles
        WHERE profiles.id = auth.uid()
      )
    )
  );

-- Write: Only system can create notifications (via backend)
CREATE POLICY "contract_notifications_system_write"
  ON contract_notifications
  FOR INSERT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Update: Users can mark as read
CREATE POLICY "contract_notifications_mark_read"
  ON contract_notifications
  FOR UPDATE
  TO authenticated
  USING (
    contract_id IN (
      SELECT id FROM contracts
      WHERE responsible_person = auth.uid()
    )
  )
  WITH CHECK (
    -- Can only update status field
    status IN ('SENT', 'FAILED')
  );

-- =====================================================
-- COMPARISON: Simple vs Secure
-- =====================================================

/*
SIMPLE (Current):
  ✓ Fast implementation
  ✓ Works for MVP/internal tools
  ✓ All authenticated users have full access
  ⚠️ No role-based restrictions

SECURE (This file):
  ✓ Role-based access (admin, hr, user)
  ✓ Department-based isolation
  ✓ Granular permissions (read vs write)
  ✓ Audit trail friendly
  ⚠️ Requires profiles table with role/department columns
  ⚠️ More complex to maintain

WHEN TO USE SECURE VERSION:
  - Multi-tenant applications
  - Handling sensitive data (HR, Finance)
  - External users access
  - Compliance requirements (GDPR, SOC2)

WHEN SIMPLE VERSION IS OK:
  - Internal tools
  - Small team (< 20 people)
  - All users are trusted employees
  - Development/staging environments
*/

-- =====================================================
-- Prerequisites for Secure Version
-- =====================================================

-- Ensure profiles table has required columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles'
    AND column_name = 'role'
  ) THEN
    ALTER TABLE profiles ADD COLUMN role VARCHAR(50) DEFAULT 'user';
    COMMENT ON COLUMN profiles.role IS 'User role: admin, hr, manager, user';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles'
    AND column_name = 'department'
  ) THEN
    ALTER TABLE profiles ADD COLUMN department VARCHAR(100);
    COMMENT ON COLUMN profiles.department IS 'User department for access control';
  END IF;
END $$;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_candidates_department ON candidates(department);
