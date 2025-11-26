-- ===========================================================================
-- ENSURE EMAIL AUTOMATION PERMISSIONS EXIST AND ARE GRANTED
-- ===========================================================================
-- This migration ensures email_automation permissions exist and are granted
-- to admin roles (super_admin, hr_admin, admin)
--
-- Fixes issue: "Email đã đặt lịch" tab not showing because
-- email_automation.scheduled.view permission is not granted
-- ===========================================================================

DO $$
DECLARE
    email_auto_id UUID;
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    admin_role_id UUID;
    perm_count INTEGER := 0;
    granted_count INTEGER := 0;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'ENSURING EMAIL AUTOMATION PERMISSIONS';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- STEP 1: Ensure email_automation module permission exists
    INSERT INTO permissions (code, name, description, module, path, level, is_active, metadata)
    VALUES (
        'email_automation',
        'Email Automation',
        'Access to email automation features',
        'email',
        'email_automation',
        0,
        true,
        jsonb_build_object(
            'ui_label', 'Email Automation',
            'ui_order', 10,
            'icon', 'mail-check'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        is_active = true,
        metadata = EXCLUDED.metadata
    RETURNING id INTO email_auto_id;

    -- Get ID if already existed
    IF email_auto_id IS NULL THEN
        SELECT id INTO email_auto_id FROM permissions WHERE code = 'email_automation';
    END IF;

    RAISE NOTICE '✅ Email Automation module ID: %', email_auto_id;
    RAISE NOTICE '';

    -- STEP 2: Create scheduled email permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active, metadata)
    VALUES
        (
            'email_automation_scheduled_view',
            'View Scheduled Emails',
            'View scheduled emails in Dashboard tab',
            'email',
            'email_automation.scheduled.view',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
        ),
        (
            'email_automation_scheduled_add',
            'Add Scheduled Email',
            'Create new scheduled emails',
            'email',
            'email_automation.scheduled.add',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Thêm', 'ui_order', 2)
        ),
        (
            'email_automation_scheduled_edit',
            'Edit Scheduled Email',
            'Modify scheduled emails',
            'email',
            'email_automation.scheduled.edit',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3)
        ),
        (
            'email_automation_scheduled_delete',
            'Delete Scheduled Email',
            'Remove scheduled emails',
            'email',
            'email_automation.scheduled.delete',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4)
        )
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true,
        metadata = EXCLUDED.metadata;

    RAISE NOTICE '✅ Created/Updated 4 scheduled email permissions';
    RAISE NOTICE '';

    -- STEP 3: Create worker settings permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active, metadata)
    VALUES
        (
            'email_automation_worker_view',
            'View Worker Settings',
            'View email worker configuration',
            'email',
            'email_automation.worker.view',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Xem Worker', 'ui_order', 5)
        ),
        (
            'email_automation_worker_edit',
            'Edit Worker Settings',
            'Modify email worker configuration',
            'email',
            'email_automation.worker.edit',
            2,
            email_auto_id,
            true,
            jsonb_build_object('ui_label', 'Sửa Worker', 'ui_order', 6)
        )
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true,
        metadata = EXCLUDED.metadata;

    RAISE NOTICE '✅ Created/Updated 2 worker settings permissions';
    RAISE NOTICE '';

    -- STEP 4: Verify all permissions were created
    SELECT COUNT(*) INTO perm_count
    FROM permissions
    WHERE code LIKE 'email_automation%';

    RAISE NOTICE 'Total email_automation permissions: %', perm_count;

    IF perm_count < 7 THEN
        RAISE WARNING 'Expected at least 7 permissions, found %', perm_count;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'GRANTING PERMISSIONS TO ADMIN ROLES';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- STEP 5: Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin';

    -- STEP 6: Grant to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        -- Delete existing grants to avoid duplicates
        DELETE FROM role_permissions
        WHERE role_id = super_admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        -- Grant all email_automation permissions
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT super_admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%'
        AND is_active = true;

        SELECT COUNT(*) INTO granted_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = super_admin_role_id
        AND p.code LIKE 'email_automation%'
        AND rp.granted = true;

        RAISE NOTICE '✅ Granted % permissions to super_admin', granted_count;
    ELSE
        RAISE WARNING '⚠️ super_admin role not found!';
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
        WHERE code LIKE 'email_automation%'
        AND is_active = true;

        SELECT COUNT(*) INTO granted_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = hr_admin_role_id
        AND p.code LIKE 'email_automation%'
        AND rp.granted = true;

        RAISE NOTICE '✅ Granted % permissions to hr_admin', granted_count;
    ELSE
        RAISE WARNING '⚠️ hr_admin role not found!';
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
        WHERE code LIKE 'email_automation%'
        AND is_active = true;

        SELECT COUNT(*) INTO granted_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = admin_role_id
        AND p.code LIKE 'email_automation%'
        AND rp.granted = true;

        RAISE NOTICE '✅ Granted % permissions to admin', granted_count;
    ELSE
        RAISE WARNING '⚠️ admin role not found!';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUCCESS: PERMISSIONS ENSURED AND GRANTED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Tab "Email đã đặt lịch" should now appear in Dashboard';
    RAISE NOTICE 'for users with roles: super_admin, hr_admin, admin';
    RAISE NOTICE '';
END $$;

-- Final verification query
DO $$
DECLARE
    super_admin_perm_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO super_admin_perm_count
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = 'super_admin'
    AND p.code LIKE 'email_automation%'
    AND rp.granted = true;

    RAISE NOTICE '==========================================';
    RAISE NOTICE 'VERIFICATION';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'super_admin has % email_automation permissions', super_admin_perm_count;
    RAISE NOTICE '';

    IF super_admin_perm_count >= 6 THEN
        RAISE NOTICE '✅ SUCCESS! Permissions are correctly configured';
    ELSE
        RAISE WARNING '⚠️ WARNING: Expected at least 6 permissions, found %', super_admin_perm_count;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Refresh the UI (Ctrl + F5)';
    RAISE NOTICE '2. Check Dashboard page';
    RAISE NOTICE '3. Tab "Email đã đặt lịch" should be visible';
    RAISE NOTICE '';
END $$;
