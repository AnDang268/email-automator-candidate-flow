-- =====================================================
-- MIGRATION: Cleanup Incorrect Permissions
-- Date: 2025-12-17 08:00:00
-- Description:
--   1. DELETE all migrations-related permissions (completely)
--   2. DELETE all system_debug-related permissions (completely)
--   3. DELETE duplicate permissions with dot notation (old format)
--   4. DELETE old HR-level permissions (redundant with modular structure)
--   5. DELETE old system-level permissions (redundant)
--   6. DELETE all inactive backup/export/settings/import permissions
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: DELETE Migrations Permissions COMPLETELY
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 1: Deleting Migrations Permissions ===';

    -- Delete user_permissions first (foreign key)
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code ILIKE '%migrations%'
    );

    -- Delete role_permissions
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code ILIKE '%migrations%'
    );

    -- Delete permissions
    DELETE FROM permissions
    WHERE code ILIKE '%migrations%';

    RAISE NOTICE '✅ Deleted all migrations permissions';
END $$;

-- =====================================================
-- STEP 2: DELETE System Debug Permissions COMPLETELY
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 2: Deleting System Debug Permissions ===';

    -- Delete user_permissions first (foreign key)
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code ILIKE '%system_debug%'
    );

    -- Delete role_permissions
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code ILIKE '%system_debug%'
    );

    -- Delete permissions
    DELETE FROM permissions
    WHERE code ILIKE '%system_debug%';

    RAISE NOTICE '✅ Deleted all system_debug permissions';
END $$;

-- =====================================================
-- STEP 3: DELETE Duplicate Permissions (Dot Notation - Old Format)
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 3: Deleting Duplicate Permissions (Old Format) ===';

    -- Delete user_permissions first
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'employees.delete',
            'employees.edit',
            'employees.view',
            'master_data.edit',
            'master_data.view'
        )
    );

    -- Delete role_permissions
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'employees.delete',
            'employees.edit',
            'employees.view',
            'master_data.edit',
            'master_data.view'
        )
    );

    -- Delete permissions
    DELETE FROM permissions
    WHERE code IN (
        'employees.delete',
        'employees.edit',
        'employees.view',
        'master_data.edit',
        'master_data.view'
    );

    RAISE NOTICE '✅ Deleted duplicate permissions with dot notation';
END $$;

-- =====================================================
-- STEP 4: DELETE Old HR-Level Permissions (Redundant)
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 4: Deleting Old HR-Level Permissions ===';

    -- These are old-style permissions before modular structure
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'hr_view_users',
            'hr_delete_candidates',
            'hr_admin',
            'hr_view_candidates',
            'hr_manage_candidates',
            'hr_manage_users',
            'hr_view_applications',
            'hr_edit_candidates',
            'hr_add_candidates',
            'hr_view_all',
            'hr_access',
            'hr_manage_applications'
        )
    );

    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'hr_view_users',
            'hr_delete_candidates',
            'hr_admin',
            'hr_view_candidates',
            'hr_manage_candidates',
            'hr_manage_users',
            'hr_view_applications',
            'hr_edit_candidates',
            'hr_add_candidates',
            'hr_view_all',
            'hr_access',
            'hr_manage_applications'
        )
    );

    DELETE FROM permissions
    WHERE code IN (
        'hr_view_users',
        'hr_delete_candidates',
        'hr_admin',
        'hr_view_candidates',
        'hr_manage_candidates',
        'hr_manage_users',
        'hr_view_applications',
        'hr_edit_candidates',
        'hr_add_candidates',
        'hr_view_all',
        'hr_access',
        'hr_manage_applications'
    );

    RAISE NOTICE '✅ Deleted old HR-level permissions';
END $$;

-- =====================================================
-- STEP 5: DELETE Old System-Level Permissions
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 5: Deleting Old System-Level Permissions ===';

    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'system_admin',
            'user_management',
            'assets_view_all',
            'assets_view_own',
            'vote_show_access',
            'vote_show_judge',
            'vote_show_manage',
            'vote_show_admin',
            'vote_show_view'
        )
    );

    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE code IN (
            'system_admin',
            'user_management',
            'assets_view_all',
            'assets_view_own',
            'vote_show_access',
            'vote_show_judge',
            'vote_show_manage',
            'vote_show_admin',
            'vote_show_view'
        )
    );

    DELETE FROM permissions
    WHERE code IN (
        'system_admin',
        'user_management',
        'assets_view_all',
        'assets_view_own',
        'vote_show_access',
        'vote_show_judge',
        'vote_show_manage',
        'vote_show_admin',
        'vote_show_view'
    );

    RAISE NOTICE '✅ Deleted old system-level permissions';
END $$;

-- =====================================================
-- STEP 6: DELETE All Inactive Backup/Export/Settings/Import Permissions
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '=== STEP 6: Deleting Inactive Utility Permissions ===';

    -- Delete user_permissions
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE is_active = false
        AND (
            code ILIKE '%_backup' OR
            code ILIKE '%_export' OR
            code ILIKE '%_settings' OR
            code ILIKE '%_import'
        )
    );

    -- Delete role_permissions
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE is_active = false
        AND (
            code ILIKE '%_backup' OR
            code ILIKE '%_export' OR
            code ILIKE '%_settings' OR
            code ILIKE '%_import'
        )
    );

    -- Delete permissions
    DELETE FROM permissions
    WHERE is_active = false
    AND (
        code ILIKE '%_backup' OR
        code ILIKE '%_export' OR
        code ILIKE '%_settings' OR
        code ILIKE '%_import'
    );

    RAISE NOTICE '✅ Deleted all inactive backup/export/settings/import permissions';
END $$;

-- =====================================================
-- VERIFICATION: Show remaining permissions summary
-- =====================================================
DO $$
DECLARE
    v_total_permissions INTEGER;
    v_active_permissions INTEGER;
    v_module_count INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== CLEANUP COMPLETE ===';

    SELECT COUNT(*) INTO v_total_permissions FROM permissions;
    SELECT COUNT(*) INTO v_active_permissions FROM permissions WHERE is_active = true;
    SELECT COUNT(DISTINCT module) INTO v_module_count FROM permissions WHERE level = 0 AND is_active = true;

    RAISE NOTICE 'Total Permissions: %', v_total_permissions;
    RAISE NOTICE 'Active Permissions: %', v_active_permissions;
    RAISE NOTICE 'Active Modules: %', v_module_count;
    RAISE NOTICE '';
    RAISE NOTICE '✅ Permission cleanup completed successfully!';
END $$;

COMMIT;
