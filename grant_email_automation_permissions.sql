-- Grant email_automation permissions to hr_admin role
-- Run this script to allow HR Admin to use scheduled email features

UPDATE roles
SET permissions = jsonb_set(
  permissions,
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
  permissions,
  '{system}',
  '{"view": true, "add": false, "edit": false, "delete": false}'::jsonb
)
WHERE code = 'hr_admin';

-- Verify system permissions
SELECT code, permissions->'system' as system_perms
FROM roles
WHERE code = 'hr_admin';
