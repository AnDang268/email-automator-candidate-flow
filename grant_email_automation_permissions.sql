-- Grant email_automation permissions to hr_admin role
-- Run this script to allow HR Admin to use scheduled email features

-- First, check current role structure
-- If you have a 'roles' table with 'code' column:
UPDATE roles
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{email_automation}',
  '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb
)
WHERE code = 'hr_admin';

-- Verify the change
SELECT code, permissions->'email_automation' as email_automation_perms
FROM roles
WHERE code = 'hr_admin';

-- If you also need system.view for Worker Settings:
UPDATE roles
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{system}',
  '{"view": true, "add": false, "edit": false, "delete": false}'::jsonb
)
WHERE code = 'hr_admin';

-- Verify system permissions
SELECT code, permissions->'system' as system_perms
FROM roles
WHERE code = 'hr_admin';

-- ============================================================================
-- ALTERNATIVE: If you DON'T have a roles table, check current user's role:
-- ============================================================================

-- Check your current role from profiles table
SELECT id, email, role, full_name
FROM profiles
WHERE email = 'YOUR_EMAIL@gmail.com';  -- Replace with your email

-- List all available roles (if roles table exists)
SELECT code, name, permissions
FROM roles
ORDER BY code;
