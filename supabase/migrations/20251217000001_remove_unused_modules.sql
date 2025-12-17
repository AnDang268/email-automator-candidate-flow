-- ============================================================================
-- Remove unused modules: system_debug and migrations
-- ============================================================================
-- User request: Delete ai-debug and company-migration completely from system
-- This migration removes all traces of these modules from permissions
-- ============================================================================

DO $$
DECLARE
    deleted_perms INT;
    deleted_role_perms INT;
    deleted_user_perms INT;
BEGIN
    RAISE NOTICE '🗑️  Removing system_debug and migrations modules...';

    -- Step 1: Delete user_permissions for these modules
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE module IN ('system_debug', 'migrations')
    );

    GET DIAGNOSTICS deleted_user_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % user_permissions', deleted_user_perms;

    -- Step 2: Delete role_permissions for these modules
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE module IN ('system_debug', 'migrations')
    );

    GET DIAGNOSTICS deleted_role_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % role_permissions', deleted_role_perms;

    -- Step 3: Delete all permissions for these modules (all levels)
    DELETE FROM permissions
    WHERE module IN ('system_debug', 'migrations');

    GET DIAGNOSTICS deleted_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % permissions', deleted_perms;

    RAISE NOTICE '';
    RAISE NOTICE '✅ Successfully removed system_debug and migrations modules';
    RAISE NOTICE '   - Permissions deleted: %', deleted_perms;
    RAISE NOTICE '   - Role permissions deleted: %', deleted_role_perms;
    RAISE NOTICE '   - User permissions deleted: %', deleted_user_perms;
END $$;

-- Verify deletion
DO $$
DECLARE
    remaining_count INT;
BEGIN
    SELECT COUNT(*) INTO remaining_count
    FROM permissions
    WHERE module IN ('system_debug', 'migrations');

    IF remaining_count > 0 THEN
        RAISE WARNING '⚠️  Still have % permissions for system_debug/migrations', remaining_count;
    ELSE
        RAISE NOTICE '✅ Verification: No permissions found for system_debug/migrations';
    END IF;
END $$;
