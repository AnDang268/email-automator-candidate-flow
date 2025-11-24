-- ===========================================================================
-- CREATE AND GRANT EMAIL AUTOMATION PERMISSIONS (ALL-IN-ONE)
-- ===========================================================================
-- This migration creates permissions AND grants them in one go
-- ===========================================================================

DO $$
DECLARE
    email_auto_id UUID;
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    admin_role_id UUID;
    perm_count INTEGER := 0;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'CREATING EMAIL AUTOMATION PERMISSIONS';
    RAISE NOTICE '==========================================';

    -- STEP 1: Create email_automation module permission
    INSERT INTO permissions (code, name, description, module, path, level, is_active)
    VALUES (
        'email_automation',
        'Email Automation',
        'Access to email automation features',
        'email',
        'email_automation',
        0,
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        is_active = true
    RETURNING id INTO email_auto_id;

    RAISE NOTICE 'Created/Updated email_automation module: %', email_auto_id;

    -- If no ID returned (conflict), get it
    IF email_auto_id IS NULL THEN
        SELECT id INTO email_auto_id FROM permissions WHERE code = 'email_automation';
    END IF;

    -- STEP 2: Create scheduled email permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES
        ('email_automation_scheduled_view', 'Scheduled Email - View', 'View scheduled emails', 'email', 'email_automation.scheduled.view', 2, email_auto_id, true),
        ('email_automation_scheduled_add', 'Scheduled Email - Add', 'Add scheduled emails', 'email', 'email_automation.scheduled.add', 2, email_auto_id, true),
        ('email_automation_scheduled_edit', 'Scheduled Email - Edit', 'Edit scheduled emails', 'email', 'email_automation.scheduled.edit', 2, email_auto_id, true),
        ('email_automation_scheduled_delete', 'Scheduled Email - Delete', 'Delete scheduled emails', 'email', 'email_automation.scheduled.delete', 2, email_auto_id, true)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true;

    RAISE NOTICE 'Created/Updated 4 scheduled email permissions';

    -- STEP 3: Create worker settings permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES
        ('email_automation_worker_view', 'Worker Settings - View', 'View worker settings', 'email', 'email_automation.worker.view', 2, email_auto_id, true),
        ('email_automation_worker_edit', 'Worker Settings - Edit', 'Edit worker settings', 'email', 'email_automation.worker.edit', 2, email_auto_id, true)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true;

    RAISE NOTICE 'Created/Updated 2 worker settings permissions';

    -- STEP 4: Verify permissions were created
    SELECT COUNT(*) INTO perm_count FROM permissions WHERE code LIKE 'email_automation%';
    RAISE NOTICE 'Total email_automation permissions in database: %', perm_count;

    IF perm_count = 0 THEN
        RAISE EXCEPTION 'Failed to create email_automation permissions!';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'GRANTING PERMISSIONS TO ADMIN ROLES';
    RAISE NOTICE '==========================================';

    -- STEP 5: Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin';

    IF super_admin_role_id IS NULL THEN
        RAISE WARNING 'super_admin role not found!';
    END IF;
    IF hr_admin_role_id IS NULL THEN
        RAISE WARNING 'hr_admin role not found!';
    END IF;
    IF admin_role_id IS NULL THEN
        RAISE WARNING 'admin role not found!';
    END IF;

    -- STEP 6: Grant to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        -- Delete existing grants to start fresh
        DELETE FROM role_permissions
        WHERE role_id = super_admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        -- Grant all email_automation permissions
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT super_admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = super_admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to super_admin', perm_count;
    END IF;

    -- STEP 7: Grant to hr_admin
    IF hr_admin_role_id IS NOT NULL THEN
        DELETE FROM role_permissions
        WHERE role_id = hr_admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT hr_admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = hr_admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to hr_admin', perm_count;
    END IF;

    -- STEP 8: Grant to admin
    IF admin_role_id IS NOT NULL THEN
        DELETE FROM role_permissions
        WHERE role_id = admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to admin', perm_count;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUCCESS: PERMISSIONS CREATED AND GRANTED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Verify with:';
    RAISE NOTICE '  SELECT COUNT(*) FROM role_permissions rp';
    RAISE NOTICE '  JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '  JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '  WHERE r.code = ''super_admin''';
    RAISE NOTICE '  AND p.code LIKE ''email_automation%%'';';
    RAISE NOTICE '';
    RAISE NOTICE 'Expected result: 6 or 7 permissions';
    RAISE NOTICE '';
END $$;
