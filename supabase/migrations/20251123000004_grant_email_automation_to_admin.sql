-- ===========================================================================
-- GRANT EMAIL AUTOMATION PERMISSIONS TO ADMIN ROLES
-- ===========================================================================
-- Grant email_automation permissions to super_admin and hr_admin roles
-- This makes the "Email đã đặt lịch" and "Worker Settings" tabs visible
-- ===========================================================================

DO $$
DECLARE
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    admin_role_id UUID;
    perm_id UUID;
BEGIN
    RAISE NOTICE 'Granting email automation permissions to admin roles...';

    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin';

    -- Grant email_automation permissions to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        -- Main module access
        SELECT id INTO perm_id FROM permissions WHERE code = 'email_automation';
        IF perm_id IS NOT NULL THEN
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (super_admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END IF;

        -- Scheduled Email permissions
        FOR perm_id IN
            SELECT id FROM permissions
            WHERE code IN (
                'email_automation_scheduled_view',
                'email_automation_scheduled_add',
                'email_automation_scheduled_edit',
                'email_automation_scheduled_delete'
            )
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (super_admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END LOOP;

        -- Worker Settings permissions
        FOR perm_id IN
            SELECT id FROM permissions
            WHERE code IN (
                'email_automation_worker_view',
                'email_automation_worker_edit'
            )
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (super_admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END LOOP;

        RAISE NOTICE '✅ Granted email_automation permissions to super_admin';
    END IF;

    -- Grant to hr_admin (same permissions)
    IF hr_admin_role_id IS NOT NULL THEN
        SELECT id INTO perm_id FROM permissions WHERE code = 'email_automation';
        IF perm_id IS NOT NULL THEN
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (hr_admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END IF;

        FOR perm_id IN
            SELECT id FROM permissions
            WHERE code IN (
                'email_automation_scheduled_view',
                'email_automation_scheduled_add',
                'email_automation_scheduled_edit',
                'email_automation_scheduled_delete',
                'email_automation_worker_view',
                'email_automation_worker_edit'
            )
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (hr_admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END LOOP;

        RAISE NOTICE '✅ Granted email_automation permissions to hr_admin';
    END IF;

    -- Grant to admin role (if exists)
    IF admin_role_id IS NOT NULL THEN
        SELECT id INTO perm_id FROM permissions WHERE code = 'email_automation';
        IF perm_id IS NOT NULL THEN
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END IF;

        FOR perm_id IN
            SELECT id FROM permissions
            WHERE code IN (
                'email_automation_scheduled_view',
                'email_automation_scheduled_add',
                'email_automation_scheduled_edit',
                'email_automation_scheduled_delete',
                'email_automation_worker_view',
                'email_automation_worker_edit'
            )
        LOOP
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (admin_role_id, perm_id, true)
            ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        END LOOP;

        RAISE NOTICE '✅ Granted email_automation permissions to admin';
    END IF;

    -- Rebuild JSONB cache for affected roles (for backward compatibility)
    IF super_admin_role_id IS NOT NULL THEN
        PERFORM rebuild_role_permissions_jsonb(super_admin_role_id);
    END IF;
    IF hr_admin_role_id IS NOT NULL THEN
        PERFORM rebuild_role_permissions_jsonb(hr_admin_role_id);
    END IF;
    IF admin_role_id IS NOT NULL THEN
        PERFORM rebuild_role_permissions_jsonb(admin_role_id);
    END IF;

    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ EMAIL AUTOMATION PERMISSIONS GRANTED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Admin users can now see:';
    RAISE NOTICE '  - "Email đã đặt lịch" tab in Dashboard';
    RAISE NOTICE '  - "Scheduled Email Worker" tab in Email Config';
    RAISE NOTICE '==========================================';
END $$;
