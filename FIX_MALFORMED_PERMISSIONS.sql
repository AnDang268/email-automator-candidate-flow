-- ===========================================================================
-- FIX: Deactivate malformed 2-level permissions
-- ===========================================================================
-- Problem: Permissions with paths like "module.action" (2 levels)
-- Should be: "module.page.action" (3 levels) for hierarchical structure
-- These old entries are breaking get_permission_structure() RPC
-- ===========================================================================

-- STEP 1: Show malformed entries
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🔍 MALFORMED PERMISSIONS (2-level paths)';
    RAISE NOTICE '===========================================';
END $$;

SELECT
    code,
    name,
    path,
    level,
    module,
    is_active
FROM permissions
WHERE module IN ('candidates', 'vote_show', 'email_automation')
AND is_active = true
AND path ~ '^[^.]+\.[^.]+$'  -- Regex: exactly 2 parts (module.something)
AND path NOT IN (
    'candidates', 'vote_show', 'email_automation',  -- Keep modules
    'vote_show.view', 'vote_show.admin', 'vote_show.analytics'  -- Keep valid pages
)
ORDER BY module, path;

-- STEP 2: Deactivate malformed candidates permissions
DO $$
DECLARE
    affected_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🧹 CLEANING candidates module';
    RAISE NOTICE '===========================================';

    UPDATE permissions
    SET is_active = false
    WHERE module = 'candidates'
    AND path IN (
        'candidates.add',
        'candidates.delete',
        'candidates.edit',
        'candidates.view'
    )
    AND is_active = true;

    GET DIAGNOSTICS affected_count = ROW_COUNT;
    RAISE NOTICE '✅ Deactivated % malformed candidates permissions', affected_count;
END $$;

-- STEP 3: Deactivate malformed email_automation permissions
DO $$
DECLARE
    affected_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🧹 CLEANING email_automation module';
    RAISE NOTICE '===========================================';

    UPDATE permissions
    SET is_active = false
    WHERE module = 'email_automation'
    AND path IN (
        'email_automation.add',
        'email_automation.delete',
        'email_automation.edit',
        'email_automation.view'
    )
    AND is_active = true;

    GET DIAGNOSTICS affected_count = ROW_COUNT;
    RAISE NOTICE '✅ Deactivated % malformed email_automation permissions', affected_count;
END $$;

-- STEP 4: Verify cleanup
DO $$
DECLARE
    remaining_malformed INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '📊 VERIFICATION';
    RAISE NOTICE '===========================================';

    -- Count remaining malformed entries
    SELECT COUNT(*) INTO remaining_malformed
    FROM permissions
    WHERE module IN ('candidates', 'vote_show', 'email_automation')
    AND is_active = true
    AND path ~ '^[^.]+\.[^.]+$'
    AND path NOT IN (
        'candidates', 'vote_show', 'email_automation',
        'vote_show.view', 'vote_show.admin', 'vote_show.analytics'
    );

    IF remaining_malformed = 0 THEN
        RAISE NOTICE '✅ No malformed permissions remaining!';
    ELSE
        RAISE WARNING '⚠️  Still % malformed permissions', remaining_malformed;
    END IF;
END $$;

-- STEP 5: Test RPC again
DO $$
DECLARE
    structure JSONB;
    module_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🧪 TESTING get_permission_structure()';
    RAISE NOTICE '===========================================';

    SELECT get_permission_structure() INTO structure;

    SELECT COUNT(*) INTO module_count FROM jsonb_object_keys(structure);

    IF module_count = 0 THEN
        RAISE WARNING '❌ RPC still returns empty!';
    ELSE
        RAISE NOTICE '✅ RPC returns % modules', module_count;
        RAISE NOTICE 'Modules: %', (SELECT array_agg(key) FROM jsonb_object_keys(structure) key);

        -- Show details for each module
        IF structure ? 'candidates' THEN
            RAISE NOTICE '';
            RAISE NOTICE '📦 candidates pages: %',
                (SELECT array_agg(key) FROM jsonb_object_keys(structure->'candidates'->'pages') key);
        END IF;

        IF structure ? 'email_automation' THEN
            RAISE NOTICE '📦 email_automation pages: %',
                (SELECT array_agg(key) FROM jsonb_object_keys(structure->'email_automation'->'pages') key);
        END IF;

        IF structure ? 'vote_show' THEN
            RAISE NOTICE '📦 vote_show pages: %',
                (SELECT array_agg(key) FROM jsonb_object_keys(structure->'vote_show'->'pages') key);
        END IF;
    END IF;
END $$;

-- STEP 6: Show final structure (pretty printed)
SELECT jsonb_pretty(get_permission_structure()) as final_structure;

-- SUCCESS MESSAGE
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '╔══════════════════════════════════════════════════╗';
    RAISE NOTICE '║  ✅ MALFORMED PERMISSIONS CLEANED!               ║';
    RAISE NOTICE '║                                                  ║';
    RAISE NOTICE '║  Next steps:                                     ║';
    RAISE NOTICE '║  1. Check the final_structure output above      ║';
    RAISE NOTICE '║  2. Hard refresh browser (Ctrl + Shift + R)     ║';
    RAISE NOTICE '║  3. UI should now display granular permissions  ║';
    RAISE NOTICE '╚══════════════════════════════════════════════════╝';
    RAISE NOTICE '';
END $$;
