-- ===========================================================================
-- Grant email_automation.delete permission to Admin role
-- ===========================================================================
-- Issue: Admins cannot delete email history because they lack permission
-- Solution: Ensure permission exists and grant it to Admin role
-- ===========================================================================

-- Step 1: Ensure the permission exists
INSERT INTO permissions (code, name, description, module, is_active)
VALUES
    ('email_automation.delete', 'Delete Scheduled Emails', 'Delete scheduled emails and email history', 'email_automation', true)
ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    module = EXCLUDED.module,
    is_active = EXCLUDED.is_active;

-- Step 2: Grant permission to Admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT
    r.id as role_id,
    p.id as permission_id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'admin'
  AND p.code = 'email_automation.delete'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Step 3: Also grant related permissions for complete email management
INSERT INTO role_permissions (role_id, permission_id)
SELECT
    r.id as role_id,
    p.id as permission_id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'admin'
  AND p.code IN (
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
    SELECT COUNT(DISTINCT ur.user_id) INTO admin_count
    FROM user_roles ur
    JOIN roles r ON r.code = ur.role_code
    JOIN role_permissions rp ON rp.role_id = r.id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE r.code = 'admin'
      AND p.code = 'email_automation.delete';

    -- Count email automation permissions for Admin
    SELECT COUNT(*) INTO perm_count
    FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE r.code = 'admin'
      AND p.code LIKE 'email_automation.%';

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
