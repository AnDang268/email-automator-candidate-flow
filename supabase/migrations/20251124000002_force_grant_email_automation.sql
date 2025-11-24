-- ===========================================================================
-- FORCE GRANT EMAIL AUTOMATION PERMISSIONS
-- ===========================================================================
-- This migration forcefully grants email_automation permissions to admin roles
-- even if previous migrations failed
-- ===========================================================================

DO $$
DECLARE
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    admin_role_id UUID;
    perm_record RECORD;
    grant_count INTEGER := 0;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '🔧 FORCE GRANTING EMAIL AUTOMATION PERMISSIONS';
    RAISE NOTICE '==========================================';

    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin';

    RAISE NOTICE '';
    RAISE NOTICE '📋 Found roles:';
    RAISE NOTICE '  super_admin: %', super_admin_role_id;
    RAISE NOTICE '  hr_admin: %', hr_admin_role_id;
    RAISE NOTICE '  admin: %', admin_role_id;

    -- Check if email_automation permissions exist
    SELECT COUNT(*) INTO grant_count FROM permissions WHERE code LIKE 'email_automation%';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Found % email_automation permissions in database', grant_count;

    IF grant_count = 0 THEN
        RAISE WARNING '❌ No email_automation permissions found in permissions table!';
        RAISE WARNING '   Migration 20251123000002 might have failed.';
        RAISE WARNING '   Please check migration logs.';
        RETURN;
    END IF;

    -- Grant to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        grant_count := 0;

        FOR perm_record IN
            SELECT id, code, name, path
            FROM permissions
            WHERE code LIKE 'email_automation%'
            ORDER BY code
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (super_admin_role_id, perm_record.id, true)
            ON CONFLICT (role_id, permission_id)
            DO UPDATE SET granted = true;

            grant_count := grant_count + 1;
            RAISE NOTICE '  ✅ Granted: % (%)', perm_record.code, perm_record.path;
        END LOOP;

        RAISE NOTICE '✅ Granted % permissions to super_admin', grant_count;
    ELSE
        RAISE WARNING '❌ super_admin role not found!';
    END IF;

    -- Grant to hr_admin
    IF hr_admin_role_id IS NOT NULL THEN
        grant_count := 0;

        FOR perm_record IN
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (hr_admin_role_id, perm_record.id, true)
            ON CONFLICT (role_id, permission_id)
            DO UPDATE SET granted = true;

            grant_count := grant_count + 1;
        END LOOP;

        RAISE NOTICE '✅ Granted % permissions to hr_admin', grant_count;
    END IF;

    -- Grant to admin
    IF admin_role_id IS NOT NULL THEN
        grant_count := 0;

        FOR perm_record IN
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (admin_role_id, perm_record.id, true)
            ON CONFLICT (role_id, permission_id)
            DO UPDATE SET granted = true;

            grant_count := grant_count + 1;
        END LOOP;

        RAISE NOTICE '✅ Granted % permissions to admin', grant_count;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ FORCE GRANT COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '🔍 Verify with:';
    RAISE NOTICE '   SELECT COUNT(*) FROM role_permissions rp';
    RAISE NOTICE '   JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '   JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '   WHERE r.code = ''super_admin''';
    RAISE NOTICE '   AND p.code LIKE ''email_automation%%'';';
    RAISE NOTICE '';
END $$;
