-- ===========================================================================
-- DEBUG AND VERIFY PERMISSION SYSTEM
-- ===========================================================================
-- This migration verifies the entire permission system and outputs detailed
-- diagnostic information to help troubleshoot permission issues
-- ===========================================================================

DO $$
DECLARE
    role_record RECORD;
    perm_record RECORD;
    total_perms INTEGER;
    total_role_perms INTEGER;
    admin_role_id UUID;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '🔍 PERMISSION SYSTEM DEBUG REPORT';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- ==========================================================================
    -- 1. CHECK TABLES EXIST
    -- ==========================================================================
    RAISE NOTICE '1️⃣ Checking tables...';

    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'permissions') THEN
        RAISE NOTICE '  ✅ permissions table exists';
    ELSE
        RAISE WARNING '  ❌ permissions table NOT FOUND!';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'role_permissions') THEN
        RAISE NOTICE '  ✅ role_permissions table exists';
    ELSE
        RAISE WARNING '  ❌ role_permissions table NOT FOUND!';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'roles') THEN
        RAISE NOTICE '  ✅ roles table exists';
    ELSE
        RAISE WARNING '  ❌ roles table NOT FOUND!';
    END IF;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 2. CHECK FUNCTIONS EXIST
    -- ==========================================================================
    RAISE NOTICE '2️⃣ Checking RPC functions...';

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_permissions_relational') THEN
        RAISE NOTICE '  ✅ get_user_permissions_relational() exists';
    ELSE
        RAISE WARNING '  ❌ get_user_permissions_relational() NOT FOUND!';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'sync_role_permissions_recursive') THEN
        RAISE NOTICE '  ✅ sync_role_permissions_recursive() exists';
    ELSE
        RAISE WARNING '  ❌ sync_role_permissions_recursive() NOT FOUND!';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'rebuild_role_permissions_jsonb') THEN
        RAISE NOTICE '  ✅ rebuild_role_permissions_jsonb() exists';
    ELSE
        RAISE WARNING '  ❌ rebuild_role_permissions_jsonb() NOT FOUND!';
    END IF;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 3. CHECK TRIGGERS
    -- ==========================================================================
    RAISE NOTICE '3️⃣ Checking triggers...';

    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'sync_permissions_trigger') THEN
        RAISE NOTICE '  ✅ sync_permissions_trigger exists';
    ELSE
        RAISE WARNING '  ❌ sync_permissions_trigger NOT FOUND!';
    END IF;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 4. COUNT PERMISSIONS
    -- ==========================================================================
    RAISE NOTICE '4️⃣ Permission counts...';

    SELECT COUNT(*) INTO total_perms FROM permissions;
    RAISE NOTICE '  📊 Total permissions defined: %', total_perms;

    SELECT COUNT(*) INTO total_perms FROM permissions WHERE code LIKE 'email_automation%';
    RAISE NOTICE '  📧 Email automation permissions: %', total_perms;

    SELECT COUNT(*) INTO total_perms FROM permissions WHERE code LIKE 'email_templates%';
    RAISE NOTICE '  📧 Email templates permissions: %', total_perms;

    SELECT COUNT(*) INTO total_role_perms FROM role_permissions WHERE granted = true;
    RAISE NOTICE '  🔗 Total role-permission mappings (granted): %', total_role_perms;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 5. CHECK ADMIN ROLES
    -- ==========================================================================
    RAISE NOTICE '5️⃣ Checking admin roles...';

    FOR role_record IN
        SELECT id, code, name
        FROM roles
        WHERE code IN ('super_admin', 'hr_admin', 'admin')
        ORDER BY code
    LOOP
        RAISE NOTICE '  👤 Role: % (%)', role_record.name, role_record.code;

        -- Count email_automation permissions
        SELECT COUNT(*) INTO total_perms
        FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.id
        WHERE rp.role_id = role_record.id
          AND rp.granted = true
          AND p.code LIKE 'email_automation%';

        RAISE NOTICE '     📧 Email automation permissions: %', total_perms;

        -- List specific email_automation permissions
        FOR perm_record IN
            SELECT p.code, p.name, p.path
            FROM role_permissions rp
            JOIN permissions p ON rp.permission_id = p.id
            WHERE rp.role_id = role_record.id
              AND rp.granted = true
              AND p.code LIKE 'email_automation%'
            ORDER BY p.path
        LOOP
            RAISE NOTICE '        ✓ % (path: %)', perm_record.code, perm_record.path;
        END LOOP;
    END LOOP;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 6. CHECK JSONB SYNC
    -- ==========================================================================
    RAISE NOTICE '6️⃣ Checking JSONB ↔ Relational sync...';

    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin' LIMIT 1;

    IF admin_role_id IS NOT NULL THEN
        -- Check if admin role has JSONB permissions
        SELECT jsonb_object_keys(permissions) INTO perm_record
        FROM roles
        WHERE id = admin_role_id
        LIMIT 1;

        IF perm_record IS NOT NULL THEN
            RAISE NOTICE '  ✅ Admin role has JSONB permissions';

            -- Check if email_automation exists in JSONB
            IF EXISTS (
                SELECT 1 FROM roles
                WHERE id = admin_role_id
                  AND permissions ? 'email_automation'
            ) THEN
                RAISE NOTICE '  ✅ email_automation exists in JSONB';
            ELSE
                RAISE WARNING '  ⚠️  email_automation NOT in JSONB - sync may be needed';
            END IF;
        ELSE
            RAISE WARNING '  ⚠️  Admin role has no JSONB permissions';
        END IF;
    END IF;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 7. DETAILED EMAIL AUTOMATION PERMISSION STRUCTURE
    -- ==========================================================================
    RAISE NOTICE '7️⃣ Email Automation Permission Structure...';
    RAISE NOTICE '';
    RAISE NOTICE '  📧 email_automation';
    RAISE NOTICE '     │';
    RAISE NOTICE '     ├── scheduled (Tab in Dashboard)';
    RAISE NOTICE '     │   ├── view   → Tab "Email đã đặt lịch" visible';
    RAISE NOTICE '     │   ├── add    → Button "Đặt lịch" enabled';
    RAISE NOTICE '     │   ├── edit   → Edit button enabled';
    RAISE NOTICE '     │   └── delete → Delete button enabled';
    RAISE NOTICE '     │';
    RAISE NOTICE '     └── worker (Tab in Email Config)';
    RAISE NOTICE '         ├── view   → Tab "Scheduled Email Worker" visible';
    RAISE NOTICE '         └── edit   → Edit worker settings enabled';
    RAISE NOTICE '';

    -- ==========================================================================
    -- 8. CHECK UI METADATA
    -- ==========================================================================
    RAISE NOTICE '8️⃣ Checking UI metadata...';

    SELECT COUNT(*) INTO total_perms
    FROM permissions
    WHERE metadata->>'ui_type' IS NOT NULL;

    RAISE NOTICE '  📋 Permissions with UI metadata: %', total_perms;

    FOR perm_record IN
        SELECT
            code,
            metadata->>'ui_type' as ui_type,
            metadata->>'location' as location
        FROM permissions
        WHERE code LIKE 'email_automation%'
          AND metadata->>'ui_type' IS NOT NULL
        ORDER BY code
    LOOP
        RAISE NOTICE '     % [%] → %',
            perm_record.code,
            perm_record.ui_type,
            perm_record.location;
    END LOOP;

    RAISE NOTICE '';

    -- ==========================================================================
    -- 9. RECOMMENDATIONS
    -- ==========================================================================
    RAISE NOTICE '9️⃣ Recommendations...';
    RAISE NOTICE '';

    -- Check if any admin role has no email_automation permissions
    FOR role_record IN
        SELECT r.code, r.name
        FROM roles r
        WHERE r.code IN ('super_admin', 'hr_admin', 'admin')
          AND NOT EXISTS (
              SELECT 1
              FROM role_permissions rp
              JOIN permissions p ON rp.permission_id = p.id
              WHERE rp.role_id = r.id
                AND rp.granted = true
                AND p.code LIKE 'email_automation%'
          )
    LOOP
        RAISE WARNING '  ⚠️  Role % has NO email_automation permissions!', role_record.code;
        RAISE NOTICE '     Run: SELECT sync_jsonb_to_relational_nested();';
    END LOOP;

    -- Check if JSONB needs rebuild
    IF EXISTS (
        SELECT 1
        FROM roles r
        WHERE r.code = 'admin'
          AND (
              r.permissions IS NULL
              OR NOT (r.permissions ? 'email_automation')
          )
    ) THEN
        RAISE WARNING '  ⚠️  Admin JSONB permissions may need rebuild';
        RAISE NOTICE '     Run: SELECT rebuild_role_permissions_jsonb(id) FROM roles WHERE code = ''admin'';';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ DIAGNOSTIC COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'To view permissions in SQL client:';
    RAISE NOTICE '  SELECT * FROM permission_ui_catalog WHERE module = ''email'';';
    RAISE NOTICE '';
    RAISE NOTICE 'To check in browser console (after login):';
    RAISE NOTICE '  console.log(permissions.email_automation);';
    RAISE NOTICE '==========================================';

END $$;
