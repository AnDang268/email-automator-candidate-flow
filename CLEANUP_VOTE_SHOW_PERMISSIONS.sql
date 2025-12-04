-- ===========================================================================
-- CLEANUP: Fix vote_show permissions structure
-- ===========================================================================
-- Problem: 12 entries at level 0 (should only be 1)
-- Solution: Deactivate 11 incorrect level 0 entries, keep only 'vote_show'
-- ===========================================================================

-- STEP 1: Show current state
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🔍 BEFORE CLEANUP';
    RAISE NOTICE '===========================================';
END $$;

SELECT
    'BEFORE' as status,
    code,
    level,
    path,
    is_active,
    id
FROM permissions
WHERE module = 'vote_show'
AND level = 0
ORDER BY code;

-- STEP 2: Deactivate incorrect level 0 entries
-- Keep only the main 'vote_show' entry
DO $$
DECLARE
    affected_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🧹 CLEANING UP...';
    RAISE NOTICE '===========================================';

    -- Deactivate all level 0 entries EXCEPT the main vote_show
    UPDATE permissions
    SET is_active = false
    WHERE module = 'vote_show'
    AND level = 0
    AND code IN (
        'vote_show_view',
        'vote_show_manage',
        'vote_show_admin',
        'vote_show_settings',
        'vote_show_backup',
        'vote_show_edit',
        'vote_show_export',
        'vote_show_add',
        'vote_show_delete',
        'vote_show_import',
        'vote_show_judge'
    );

    GET DIAGNOSTICS affected_count = ROW_COUNT;

    RAISE NOTICE '✅ Deactivated % incorrect level 0 entries', affected_count;
END $$;

-- STEP 3: Verify the main vote_show entry is correct
DO $$
DECLARE
    vote_show_record RECORD;
BEGIN
    SELECT * INTO vote_show_record
    FROM permissions
    WHERE code = 'vote_show'
    AND level = 0
    AND is_active = true;

    IF vote_show_record IS NULL THEN
        RAISE WARNING '❌ Main vote_show entry not found or inactive!';
    ELSIF vote_show_record.path != 'vote_show' THEN
        RAISE NOTICE '⚠️  Fixing vote_show path...';
        UPDATE permissions
        SET path = 'vote_show'
        WHERE code = 'vote_show'
        AND level = 0;
        RAISE NOTICE '✅ Fixed vote_show path';
    ELSE
        RAISE NOTICE '✅ Main vote_show entry is correct';
    END IF;
END $$;

-- STEP 4: Show final state
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '✅ AFTER CLEANUP';
    RAISE NOTICE '===========================================';
END $$;

SELECT
    'AFTER' as status,
    code,
    level,
    path,
    is_active,
    id
FROM permissions
WHERE module = 'vote_show'
AND level = 0
ORDER BY is_active DESC, code;

-- STEP 5: Verify counts
DO $$
DECLARE
    active_modules INT;
    inactive_modules INT;
    total_active INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '📊 VERIFICATION';
    RAISE NOTICE '===========================================';

    -- Count active level 0 entries
    SELECT COUNT(*) INTO active_modules
    FROM permissions
    WHERE module = 'vote_show'
    AND level = 0
    AND is_active = true;

    -- Count inactive level 0 entries
    SELECT COUNT(*) INTO inactive_modules
    FROM permissions
    WHERE module = 'vote_show'
    AND level = 0
    AND is_active = false;

    -- Count total active vote_show permissions
    SELECT COUNT(*) INTO total_active
    FROM permissions
    WHERE module = 'vote_show'
    AND is_active = true;

    RAISE NOTICE 'Active level 0 (modules): % (should be 1)', active_modules;
    RAISE NOTICE 'Inactive level 0 (old): % (should be 11)', inactive_modules;
    RAISE NOTICE 'Total active vote_show permissions: %', total_active;

    IF active_modules = 1 THEN
        RAISE NOTICE '✅ Cleanup successful!';
    ELSE
        RAISE WARNING '❌ Cleanup failed - still % active level 0 entries', active_modules;
    END IF;
END $$;

-- STEP 6: Test get_permission_structure() for vote_show
DO $$
DECLARE
    structure JSONB;
    vote_show_pages JSONB;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🧪 TESTING RPC';
    RAISE NOTICE '===========================================';

    -- Get permission structure
    SELECT get_permission_structure() INTO structure;

    IF structure ? 'vote_show' THEN
        vote_show_pages := structure->'vote_show'->'pages';
        RAISE NOTICE '✅ vote_show found in structure';
        RAISE NOTICE 'Pages: %', (SELECT array_agg(key) FROM jsonb_object_keys(vote_show_pages) key);
    ELSE
        RAISE WARNING '❌ vote_show NOT found in structure';
    END IF;
END $$;

-- SUCCESS MESSAGE
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '╔══════════════════════════════════════════════════╗';
    RAISE NOTICE '║  ✅ CLEANUP COMPLETE!                            ║';
    RAISE NOTICE '║                                                  ║';
    RAISE NOTICE '║  Next steps:                                     ║';
    RAISE NOTICE '║  1. Refresh browser (Ctrl + Shift + R)          ║';
    RAISE NOTICE '║  2. Check "Phân quyền chi tiết theo Pages&Tabs" ║';
    RAISE NOTICE '║  3. vote_show should now display correctly      ║';
    RAISE NOTICE '╚══════════════════════════════════════════════════╝';
    RAISE NOTICE '';
END $$;
