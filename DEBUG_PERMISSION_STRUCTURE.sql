-- ===========================================================================
-- DEBUG PERMISSION STRUCTURE - Check if all permissions are properly loaded
-- ===========================================================================

-- 1. Check all email_automation permissions in database
SELECT
    'DATABASE PERMISSIONS' as check_type,
    code,
    name,
    path,
    level,
    is_active
FROM permissions
WHERE path LIKE 'email_automation%'
ORDER BY path;

-- 2. Test get_permission_structure() function
DO $$
DECLARE
    structure JSONB;
    email_auto JSONB;
BEGIN
    RAISE NOTICE '===========================================';
    RAISE NOTICE 'TESTING get_permission_structure()';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '';

    -- Get structure
    SELECT get_permission_structure() INTO structure;

    IF structure IS NULL THEN
        RAISE NOTICE '❌ Function returned NULL!';
        RETURN;
    END IF;

    RAISE NOTICE '✅ Function executed successfully';
    RAISE NOTICE '';
    RAISE NOTICE 'Modules found: %', (SELECT COUNT(*) FROM jsonb_object_keys(structure));
    RAISE NOTICE '';

    -- Check email_automation module
    IF structure ? 'email_automation' THEN
        email_auto := structure->'email_automation';
        RAISE NOTICE '✅ email_automation module EXISTS';
        RAISE NOTICE '';
        RAISE NOTICE 'Module structure:';
        RAISE NOTICE '%', jsonb_pretty(email_auto);
        RAISE NOTICE '';

        -- Check pages
        IF email_auto ? 'pages' THEN
            RAISE NOTICE 'Pages found: %', (SELECT COUNT(*) FROM jsonb_object_keys(email_auto->'pages'));
            RAISE NOTICE 'Page keys: %', (SELECT array_agg(key) FROM jsonb_object_keys(email_auto->'pages') AS key);
            RAISE NOTICE '';

            -- Check scheduled page
            IF email_auto->'pages' ? 'scheduled' THEN
                RAISE NOTICE '✅ scheduled page EXISTS';
                RAISE NOTICE 'Actions: %', email_auto->'pages'->'scheduled'->'actions';
            ELSE
                RAISE NOTICE '❌ scheduled page MISSING';
            END IF;
            RAISE NOTICE '';

            -- Check worker page
            IF email_auto->'pages' ? 'worker' THEN
                RAISE NOTICE '✅ worker page EXISTS';
                RAISE NOTICE 'Actions: %', email_auto->'pages'->'worker'->'actions';
            ELSE
                RAISE NOTICE '❌ worker page MISSING';
            END IF;
        ELSE
            RAISE NOTICE '❌ pages key MISSING';
        END IF;
    ELSE
        RAISE NOTICE '❌ email_automation module MISSING';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE 'FULL STRUCTURE OUTPUT:';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '%', jsonb_pretty(structure);
END $$;

-- 3. Check if permissions are granted to roles
SELECT
    'ROLE GRANTS' as check_type,
    r.code as role_code,
    r.name as role_name,
    p.path as permission_path,
    rp.granted_at
FROM roles r
JOIN role_permissions rp ON rp.role_id = r.id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.path LIKE 'email_automation%'
ORDER BY r.code, p.path;

-- 4. Summary
SELECT
    'SUMMARY' as check_type,
    COUNT(*) FILTER (WHERE path LIKE 'email_automation%') as total_email_auto_perms,
    COUNT(*) FILTER (WHERE path LIKE 'email_automation.scheduled%') as scheduled_perms,
    COUNT(*) FILTER (WHERE path LIKE 'email_automation.worker%') as worker_perms,
    COUNT(*) FILTER (WHERE path = 'email_automation') as module_perm
FROM permissions
WHERE is_active = true;
