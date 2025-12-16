-- ================================================================
-- MANUAL SYNC: Sync ALL roles permissions from JSONB to relational
-- ================================================================
-- Run this ONCE in Supabase SQL Editor to fix existing data
-- After running this, all future saves will auto-sync via the UI

DO $$
DECLARE
    role_record RECORD;
    sync_result RECORD;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '🔄 SYNCING ALL ROLE PERMISSIONS';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- Loop through all active roles
    FOR role_record IN
        SELECT id, code, name, permissions
        FROM roles
        WHERE is_active = true
        ORDER BY code
    LOOP
        RAISE NOTICE '📋 Processing role: % (%)', role_record.name, role_record.code;
        
        -- Skip if no permissions
        IF role_record.permissions IS NULL OR role_record.permissions = '{}'::jsonb THEN
            RAISE NOTICE '  ⏭️  Skipping - no permissions defined';
            CONTINUE;
        END IF;

        -- Call sync function
        BEGIN
            SELECT * INTO sync_result
            FROM update_role_permissions_from_jsonb(
                role_record.code,
                role_record.permissions
            );

            IF sync_result.success THEN
                RAISE NOTICE '  ✅ Synced % permissions', sync_result.count;
            ELSE
                RAISE WARNING '  ❌ Failed: %', sync_result.message;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING '  💥 Error: %', SQLERRM;
        END;

        RAISE NOTICE '';
    END LOOP;

    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ SYNC COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Verification queries:';
    RAISE NOTICE '';
    RAISE NOTICE 'SELECT r.code, COUNT(rp.id) as perm_count';
    RAISE NOTICE 'FROM roles r';
    RAISE NOTICE 'LEFT JOIN role_permissions rp ON r.id = rp.role_id';
    RAISE NOTICE 'GROUP BY r.code';
    RAISE NOTICE 'ORDER BY r.code;';
    RAISE NOTICE '';
END $$;

-- Run verification query
SELECT
    r.code as role_code,
    r.name as role_name,
    COUNT(DISTINCT rp.permission_id) as permission_count,
    COUNT(DISTINCT CASE WHEN rp.granted = true THEN rp.permission_id END) as granted_count
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
WHERE r.is_active = true
GROUP BY r.code, r.name
ORDER BY r.code;
