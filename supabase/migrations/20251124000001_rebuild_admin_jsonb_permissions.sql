-- ===========================================================================
-- REBUILD JSONB PERMISSIONS FROM RELATIONAL TABLES
-- ===========================================================================
-- The relational permissions are correct, but JSONB might be out of sync
-- This migration rebuilds JSONB from the relational tables
-- ===========================================================================

DO $$
DECLARE
    role_record RECORD;
    rebuilt_perms JSONB;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '🔄 REBUILDING JSONB PERMISSIONS';
    RAISE NOTICE '==========================================';

    -- Rebuild for all admin roles
    FOR role_record IN
        SELECT id, code
        FROM roles
        WHERE code IN ('super_admin', 'hr_admin', 'admin')
    LOOP
        RAISE NOTICE '';
        RAISE NOTICE '📦 Rebuilding JSONB for role: %', role_record.code;

        -- Call rebuild function
        SELECT rebuild_role_permissions_jsonb(role_record.id) INTO rebuilt_perms;

        RAISE NOTICE '  ✅ Rebuilt % permissions', jsonb_object_keys(rebuilt_perms);

        -- Show email_automation structure
        IF rebuilt_perms ? 'email_automation' THEN
            RAISE NOTICE '  ✅ email_automation structure:';
            RAISE NOTICE '     %', rebuilt_perms->'email_automation';
        ELSE
            RAISE WARNING '  ❌ email_automation NOT in rebuilt JSONB!';
        END IF;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ JSONB REBUILD COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 Next steps:';
    RAISE NOTICE '  1. Run check_jsonb_structure.sql to verify';
    RAISE NOTICE '  2. Clear browser cache / Hard refresh (Ctrl+Shift+R)';
    RAISE NOTICE '  3. Or logout and login again';
    RAISE NOTICE '';
END $$;
