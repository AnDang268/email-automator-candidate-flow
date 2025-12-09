-- ===========================================================================
-- Grant email_automation.delete permission to Admin role
-- ===========================================================================
-- Issue: Admins cannot delete email history because they lack permission
-- Solution: Ensure permission exists and grant it to Admin role
-- ===========================================================================

-- Step 1: Ensure the permission exists
INSERT INTO permissions (permission_key, description, category)
VALUES
    ('email_automation.delete', 'Delete scheduled emails and email history', 'email_automation')
ON CONFLICT (permission_key) DO UPDATE
SET
    description = EXCLUDED.description,
    category = EXCLUDED.category;

-- Step 2: Grant permission to Admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT
    r.id as role_id,
    p.id as permission_id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Admin'
  AND p.permission_key = 'email_automation.delete'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Step 3: Also grant related permissions for complete email management
INSERT INTO role_permissions (role_id, permission_id)
SELECT
    r.id as role_id,
    p.id as permission_id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Admin'
  AND p.permission_key IN (
    'email_automation.view',
    'email_automation.create',
    'email_automation.update',
    'email_automation.delete'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Verification
DO $$
DECLARE
    admin_count INT;
    perm_count INT;
BEGIN
    -- Count admins with delete permission
    SELECT COUNT(*) INTO admin_count
    FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    JOIN role_permissions rp ON rp.role_id = r.id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE r.name = 'Admin'
      AND p.permission_key = 'email_automation.delete';

    -- Count email automation permissions for Admin
    SELECT COUNT(*) INTO perm_count
    FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE r.name = 'Admin'
      AND p.permission_key LIKE 'email_automation.%';

    RAISE NOTICE '==========================================';
    RAISE NOTICE 'GRANT: Email Delete Permission to Admin';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Permission: email_automation.delete created/updated';
    RAISE NOTICE '✅ Granted to Admin role';
    RAISE NOTICE '✅ % Admin users will have delete permission', admin_count;
    RAISE NOTICE '✅ Admin has % email_automation permissions', perm_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Admins can now delete:';
    RAISE NOTICE '  - PENDING emails (before sending)';
    RAISE NOTICE '  - SENT emails (cleanup history)';
    RAISE NOTICE '  - FAILED emails (cleanup errors)';
    RAISE NOTICE '  - CANCELLED emails (cleanup cancelled)';
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  Users must logout and login again for permissions to take effect!';
    RAISE NOTICE '';
END $$;
