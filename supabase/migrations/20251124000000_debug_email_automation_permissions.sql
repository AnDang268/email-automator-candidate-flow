-- ===========================================================================
-- DEBUG: Email Automation Worker Permissions
-- ===========================================================================
-- This migration checks if email_automation permissions are properly set up
-- ===========================================================================

DO $$
DECLARE
    super_admin_role RECORD;
    perm_record RECORD;
    jsonb_perms JSONB;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '📋 EMAIL AUTOMATION PERMISSIONS DEBUG';
    RAISE NOTICE '==========================================';

    -- 1. Check if permissions exist in permissions table
    RAISE NOTICE '';
    RAISE NOTICE '1️⃣ Checking permissions table...';
    FOR perm_record IN
        SELECT code, name, path, module
        FROM permissions
        WHERE code LIKE 'email_automation%'
        ORDER BY code
    LOOP
        RAISE NOTICE '  ✅ % (path: %, module: %)', perm_record.code, perm_record.path, perm_record.module;
    END LOOP;

    -- 2. Check super_admin role permissions (JSONB)
    RAISE NOTICE '';
    RAISE NOTICE '2️⃣ Checking super_admin JSONB permissions...';
    SELECT * INTO super_admin_role FROM roles WHERE code = 'super_admin';

    IF super_admin_role IS NOT NULL THEN
        jsonb_perms := super_admin_role.permissions;

        -- Check if email_automation exists
        IF jsonb_perms ? 'email_automation' THEN
            RAISE NOTICE '  ✅ email_automation module exists in JSONB';
            RAISE NOTICE '  📄 Full structure: %', jsonb_perms->'email_automation';

            -- Check for worker permissions
            IF jsonb_perms->'email_automation' ? 'worker' THEN
                RAISE NOTICE '  ✅ email_automation.worker exists';
                RAISE NOTICE '  📄 Worker permissions: %', jsonb_perms->'email_automation'->'worker';
            ELSE
                RAISE WARNING '  ❌ email_automation.worker NOT FOUND in JSONB!';
                RAISE NOTICE '  💡 Adding email_automation.worker to JSONB...';

                -- Add worker permissions to JSONB
                IF jsonb_perms->'email_automation' IS NULL THEN
                    jsonb_perms := jsonb_set(jsonb_perms, '{email_automation}', '{}'::jsonb, true);
                END IF;

                jsonb_perms := jsonb_set(
                    jsonb_perms,
                    '{email_automation,worker}',
                    jsonb_build_object(
                        'view', true,
                        'edit', true
                    ),
                    true
                );

                -- Update the role
                UPDATE roles
                SET permissions = jsonb_perms
                WHERE code = 'super_admin';

                RAISE NOTICE '  ✅ Added worker permissions to super_admin JSONB';
            END IF;
        ELSE
            RAISE WARNING '  ❌ email_automation module NOT FOUND in JSONB!';
        END IF;
    ELSE
        RAISE WARNING '  ❌ super_admin role NOT FOUND!';
    END IF;

    -- 3. Check role_permissions table (relational)
    RAISE NOTICE '';
    RAISE NOTICE '3️⃣ Checking super_admin relational permissions...';
    FOR perm_record IN
        SELECT p.code, p.path, rp.granted
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = super_admin_role.id
        AND p.code LIKE 'email_automation%'
        ORDER BY p.code
    LOOP
        IF perm_record.granted THEN
            RAISE NOTICE '  ✅ % (granted: %)', perm_record.code, perm_record.granted;
        ELSE
            RAISE WARNING '  ⚠️ % (granted: %)', perm_record.code, perm_record.granted;
        END IF;
    END LOOP;

    -- 4. Test RPC function
    RAISE NOTICE '';
    RAISE NOTICE '4️⃣ Testing get_user_permissions_relational()...';
    -- This would need a user_id parameter, so we'll skip for now
    RAISE NOTICE '  ℹ️ Run this query manually to test:';
    RAISE NOTICE '  SELECT * FROM get_user_permissions_relational(''<your-user-id>'');';

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ DEBUG COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Next steps:';
    RAISE NOTICE '  1. Refresh Permission Management page';
    RAISE NOTICE '  2. Check browser console: localStorage.getItem(''supabase.auth.token'')';
    RAISE NOTICE '  3. In console: window.location.reload()';
    RAISE NOTICE '';
END $$;
