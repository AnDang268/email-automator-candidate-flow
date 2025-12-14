-- ============================================================================
-- FIX user_resources schema to match refactored code
-- ============================================================================

-- Step 1: Rename employee_user_id to user_id
ALTER TABLE user_resources
  RENAME COLUMN employee_user_id TO user_id;

-- Step 2: Drop denormalized columns (data now comes from JOINs)
ALTER TABLE user_resources
  DROP COLUMN IF EXISTS employee_name,
  DROP COLUMN IF EXISTS department,
  DROP COLUMN IF EXISTS position;

-- Step 3: Drop old columns that are no longer used
ALTER TABLE user_resources
  DROP COLUMN IF EXISTS email_assigned,
  DROP COLUMN IF EXISTS permissions,
  DROP COLUMN IF EXISTS password,
  DROP COLUMN IF EXISTS license_type,
  DROP COLUMN IF EXISTS support_contact,
  DROP COLUMN IF EXISTS documentation_url,
  DROP COLUMN IF EXISTS monthly_cost,
  DROP COLUMN IF EXISTS annual_cost,
  DROP COLUMN IF EXISTS handover_approved_by,
  DROP COLUMN IF EXISTS handover_approval_date,
  DROP COLUMN IF EXISTS days_until_expiry,
  DROP COLUMN IF EXISTS alert_status,
  DROP COLUMN IF EXISTS last_alert_sent_at,
  DROP COLUMN IF EXISTS tags;

-- Step 4: Add new columns
ALTER TABLE user_resources
  ADD COLUMN IF NOT EXISTS access_url TEXT,
  ADD COLUMN IF NOT EXISTS password_encrypted TEXT;

-- Step 5: Update resource_type enum to match new schema
-- Drop old constraint
ALTER TABLE user_resources DROP CONSTRAINT IF EXISTS user_resources_resource_type_check;

-- Add new constraint with updated types
ALTER TABLE user_resources
  ADD CONSTRAINT user_resources_resource_type_check
  CHECK (resource_type IN (
    'EMAIL_ACCOUNT',
    'SYSTEM_ACCESS',
    'SOFTWARE_LICENSE',
    'VPN_ACCESS',          -- NEW: Replaces NETWORK_ACCESS
    'CLOUD_SERVICE',
    'DATABASE_ACCESS',
    'APPLICATION_ACCESS',
    'OTHER'
  ));

-- Step 6: Simplify access_level constraint
ALTER TABLE user_resources DROP CONSTRAINT IF EXISTS user_resources_access_level_check;
ALTER TABLE user_resources
  ADD CONSTRAINT user_resources_access_level_check
  CHECK (access_level IN ('read', 'write', 'admin', 'full', 'limited'));

-- Step 7: Update index name
DROP INDEX IF EXISTS idx_user_resources_employee;
CREATE INDEX IF NOT EXISTS idx_user_resources_user ON user_resources(user_id);

-- Step 8: Grant permissions (should already exist, but ensure)
GRANT ALL ON user_resources TO authenticated;

-- Step 9: Refresh RLS policies (should already be correct)
-- No changes needed - existing policies use auth.role() which still works

COMMENT ON TABLE user_resources IS 'User resources with user_id linking to profiles via JOIN (not denormalized)';
COMMENT ON COLUMN user_resources.user_id IS 'Links to profiles.id - employee data comes from JOIN';
COMMENT ON COLUMN user_resources.access_url IS 'URL for accessing the resource/service';
