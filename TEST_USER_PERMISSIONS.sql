-- ===========================================================================
-- TEST USER-LEVEL PERMISSIONS
-- ===========================================================================
-- This script tests the new user permission override system
-- ===========================================================================

DO $$
DECLARE
    test_user_id UUID;
    test_permission_code TEXT := 'email_automation_scheduled_view';
    grant_result RECORD;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'TESTING USER PERMISSION SYSTEM';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    -- Get a real user ID from the database
    SELECT id INTO test_user_id
    FROM auth.users
    LIMIT 1;

    IF test_user_id IS NULL THEN
        RAISE NOTICE '❌ No users found in auth.users table';
        RAISE NOTICE 'Please create a user first or use a specific user ID';
        RETURN;
    END IF;

    RAISE NOTICE 'Test user ID: %', test_user_id;
    RAISE NOTICE '';

    -- Test 1: Grant permission
    RAISE NOTICE '=== Test 1: Grant Permission ===';
    SELECT * INTO grant_result
    FROM grant_user_permission(
        test_user_id,
        test_permission_code,
        true,  -- granted
        'Test grant via script',
        NOW() + INTERVAL '7 days'  -- expires in 7 days
    );

    IF grant_result.success THEN
        RAISE NOTICE '✅ Permission granted successfully';
        RAISE NOTICE 'Message: %', grant_result.message;
        RAISE NOTICE 'Permission ID: %', grant_result.permission_id;
    ELSE
        RAISE NOTICE '❌ Failed to grant permission';
        RAISE NOTICE 'Message: %', grant_result.message;
    END IF;
    RAISE NOTICE '';

    -- Test 2: Get user overrides
    RAISE NOTICE '=== Test 2: Get User Overrides ===';
    RAISE NOTICE 'User overrides for user: %', test_user_id;

    FOR grant_result IN
        SELECT * FROM get_user_permission_overrides(test_user_id)
    LOOP
        RAISE NOTICE 'Permission: % (%) - Granted: % - Expires: %',
            grant_result.permission_name,
            grant_result.permission_code,
            grant_result.granted,
            grant_result.expires_at;
    END LOOP;
    RAISE NOTICE '';

    -- Test 3: Get merged permissions
    RAISE NOTICE '=== Test 3: Get Merged Permissions (User + Role) ===';
    DECLARE
        merged_perms JSONB;
    BEGIN
        SELECT get_user_permissions_with_override(test_user_id) INTO merged_perms;

        IF merged_perms IS NOT NULL THEN
            RAISE NOTICE '✅ Merged permissions retrieved';
            RAISE NOTICE 'Sample (first 500 chars): %', LEFT(merged_perms::text, 500);

            -- Check if our test permission is in there
            IF merged_perms::text LIKE '%email_automation%' THEN
                RAISE NOTICE '✅ email_automation permissions found in merged result';
            ELSE
                RAISE NOTICE '⚠️ email_automation not found in merged result';
            END IF;
        ELSE
            RAISE NOTICE '❌ Failed to retrieve merged permissions';
        END IF;
    END;
    RAISE NOTICE '';

    -- Test 4: Revoke permission
    RAISE NOTICE '=== Test 4: Revoke Permission ===';
    SELECT * INTO grant_result
    FROM grant_user_permission(
        test_user_id,
        test_permission_code,
        false,  -- revoke (granted = false)
        'Test revoke via script'
    );

    IF grant_result.success THEN
        RAISE NOTICE '✅ Permission revoked successfully';
        RAISE NOTICE 'Message: %', grant_result.message;
    ELSE
        RAISE NOTICE '❌ Failed to revoke permission';
        RAISE NOTICE 'Message: %', grant_result.message;
    END IF;
    RAISE NOTICE '';

    -- Test 5: Remove override
    RAISE NOTICE '=== Test 5: Remove Override Completely ===';
    SELECT * INTO grant_result
    FROM remove_user_permission_override(
        test_user_id,
        test_permission_code
    );

    IF grant_result.success THEN
        RAISE NOTICE '✅ Override removed successfully';
        RAISE NOTICE 'Message: %', grant_result.message;
    ELSE
        RAISE NOTICE '❌ Failed to remove override';
        RAISE NOTICE 'Message: %', grant_result.message;
    END IF;
    RAISE NOTICE '';

    -- Test 6: Bulk grant
    RAISE NOTICE '=== Test 6: Bulk Grant Permissions ===';
    DECLARE
        bulk_result RECORD;
    BEGIN
        SELECT * INTO bulk_result
        FROM bulk_grant_user_permissions(
            test_user_id,
            ARRAY['email_automation_scheduled_view', 'email_automation_scheduled_add'],
            true,
            'Bulk grant test'
        );

        RAISE NOTICE '✅ Bulk grant completed';
        RAISE NOTICE 'Total: % | Granted: % | Failed: %',
            bulk_result.total,
            bulk_result.granted,
            bulk_result.failed;

        IF bulk_result.failed > 0 THEN
            RAISE NOTICE 'Errors: %', bulk_result.errors;
        END IF;
    END;
    RAISE NOTICE '';

    RAISE NOTICE '==========================================';
    RAISE NOTICE 'ALL TESTS COMPLETED';
    RAISE NOTICE '==========================================';

    -- Cleanup: Remove test overrides
    RAISE NOTICE '';
    RAISE NOTICE 'Cleaning up test data...';
    DELETE FROM user_permissions WHERE user_id = test_user_id;
    RAISE NOTICE '✅ Test data cleaned up';
END $$;

-- Show summary
SELECT
    'USER PERMISSIONS SUMMARY' as report_type,
    COUNT(*) as total_overrides,
    COUNT(*) FILTER (WHERE granted = true) as grants,
    COUNT(*) FILTER (WHERE granted = false) as revokes,
    COUNT(*) FILTER (WHERE expires_at IS NOT NULL AND expires_at > NOW()) as active_temporary,
    COUNT(*) FILTER (WHERE expires_at IS NOT NULL AND expires_at <= NOW()) as expired
FROM user_permissions;
