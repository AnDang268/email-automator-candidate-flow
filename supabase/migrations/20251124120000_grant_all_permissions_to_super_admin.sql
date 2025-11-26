-- ===========================================================================
-- MIGRATION: Grant ALL Permissions to Super Admin
-- ===========================================================================
-- Ensures super_admin role has EVERY permission in the system
-- ===========================================================================

DO $$
DECLARE
    super_admin_role_id UUID;
    perm_record RECORD;
    granted_count INTEGER := 0;
    skipped_count INTEGER := 0;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'GRANTING ALL PERMISSIONS TO SUPER ADMIN';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE EXCEPTION 'Super admin role not found! Please create it first.';
    END IF;

    RAISE NOTICE 'Super Admin Role ID: %', super_admin_role_id;
    RAISE NOTICE '';

    -- Loop through ALL active permissions
    FOR perm_record IN
        SELECT id, code, name, path
        FROM permissions
        WHERE is_active = true
        ORDER BY path
    LOOP
        -- Check if already granted
        IF EXISTS (
            SELECT 1 FROM role_permissions
            WHERE role_id = super_admin_role_id
            AND permission_id = perm_record.id
        ) THEN
            skipped_count := skipped_count + 1;
            -- RAISE NOTICE 'SKIP: % (already granted)', perm_record.path;
        ELSE
            -- Grant permission
            INSERT INTO role_permissions (role_id, permission_id)
            VALUES (super_admin_role_id, perm_record.id)
            ON CONFLICT DO NOTHING;

            granted_count := granted_count + 1;
            RAISE NOTICE '✅ GRANTED: % (%)', perm_record.path, perm_record.name;
        END IF;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUMMARY';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Total permissions granted: %', granted_count;
    RAISE NOTICE 'Already had (skipped): %', skipped_count;
    RAISE NOTICE 'Total super_admin permissions: %', granted_count + skipped_count;
    RAISE NOTICE '';

    -- Verify
    RAISE NOTICE 'Verification:';
    RAISE NOTICE 'Total active permissions in system: %',
        (SELECT COUNT(*) FROM permissions WHERE is_active = true);
    RAISE NOTICE 'Super admin has: %',
        (SELECT COUNT(*)
         FROM role_permissions rp
         JOIN roles r ON r.id = rp.role_id
         WHERE r.code = 'super_admin');
    RAISE NOTICE '';

    IF granted_count + skipped_count = (SELECT COUNT(*) FROM permissions WHERE is_active = true) THEN
        RAISE NOTICE '✅ SUCCESS: Super admin now has ALL permissions!';
    ELSE
        RAISE WARNING '⚠️ Mismatch detected. Please run DEBUG_SUPER_ADMIN_PERMISSIONS.sql';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
END $$;

-- Grant specific permissions for email_automation if needed
DO $$
DECLARE
    super_admin_role_id UUID;
    email_auto_perms TEXT[] := ARRAY[
        'email_automation',
        'email_automation_scheduled_view',
        'email_automation_scheduled_add',
        'email_automation_scheduled_edit',
        'email_automation_scheduled_delete',
        'email_automation_worker_view',
        'email_automation_worker_edit'
    ];
    perm_code TEXT;
    perm_id UUID;
    grant_count INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'EMAIL AUTOMATION PERMISSIONS CHECK';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';

    FOREACH perm_code IN ARRAY email_auto_perms
    LOOP
        SELECT id INTO perm_id FROM permissions WHERE code = perm_code AND is_active = true;

        IF perm_id IS NULL THEN
            RAISE WARNING '⚠️ Permission not found: %', perm_code;
        ELSIF NOT EXISTS (
            SELECT 1 FROM role_permissions
            WHERE role_id = super_admin_role_id
            AND permission_id = perm_id
        ) THEN
            INSERT INTO role_permissions (role_id, permission_id)
            VALUES (super_admin_role_id, perm_id)
            ON CONFLICT DO NOTHING;

            grant_count := grant_count + 1;
            RAISE NOTICE '✅ Granted: %', perm_code;
        ELSE
            RAISE NOTICE 'OK: % (already granted)', perm_code;
        END IF;
    END LOOP;

    RAISE NOTICE '';
    IF grant_count > 0 THEN
        RAISE NOTICE '✅ Granted % email automation permissions', grant_count;
    ELSE
        RAISE NOTICE '✅ All email automation permissions already granted';
    END IF;
    RAISE NOTICE '';
END $$;
