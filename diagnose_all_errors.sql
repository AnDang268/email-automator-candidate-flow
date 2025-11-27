-- Comprehensive diagnostic for all permission errors

-- ============================================================================
-- TEST 1: Check all RPC functions exist
-- ============================================================================
SELECT
    '=== TEST 1: RPC Functions ===' as test,
    proname,
    prosecdef as is_security_definer,
    CASE
        WHEN proname IN ('get_user_permission_overrides', 'get_all_permissions_list', 'get_permission_structure')
        THEN '✅ EXISTS'
        ELSE '⚠️ UNEXPECTED'
    END as status
FROM pg_proc
WHERE proname IN (
    'get_user_permission_overrides',
    'get_all_permissions_list',
    'get_permission_structure'
)
ORDER BY proname;

-- ============================================================================
-- TEST 2: Test get_all_permissions_list
-- ============================================================================
DO $$
DECLARE
    perm_count INT;
    error_msg TEXT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== TEST 2: get_all_permissions_list ===';

    BEGIN
        SELECT COUNT(*) INTO perm_count FROM get_all_permissions_list();
        RAISE NOTICE '✅ Function works! Returns % permissions', perm_count;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_msg = MESSAGE_TEXT;
        RAISE NOTICE '❌ ERROR: %', error_msg;
    END;
END $$;

-- ============================================================================
-- TEST 3: Test get_permission_structure
-- ============================================================================
DO $$
DECLARE
    result JSONB;
    key_count INT;
    error_msg TEXT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== TEST 3: get_permission_structure ===';

    BEGIN
        SELECT get_permission_structure() INTO result;

        IF result IS NULL THEN
            RAISE NOTICE '❌ Returns NULL';
        ELSIF result = '{}'::jsonb THEN
            RAISE NOTICE '❌ Returns empty object {}';
        ELSE
            SELECT COUNT(*) INTO key_count FROM jsonb_object_keys(result);
            RAISE NOTICE '✅ Function works! Returns % modules', key_count;
            RAISE NOTICE 'Modules: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
        END IF;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_msg = MESSAGE_TEXT;
        RAISE NOTICE '❌ ERROR: %', error_msg;
    END;
END $$;

-- ============================================================================
-- TEST 4: Test get_user_permission_overrides
-- ============================================================================
DO $$
DECLARE
    test_user_id UUID;
    override_count INT;
    error_msg TEXT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== TEST 4: get_user_permission_overrides ===';

    -- Get first user
    SELECT id INTO test_user_id FROM profiles LIMIT 1;

    IF test_user_id IS NULL THEN
        RAISE NOTICE '⚠️ No users found to test';
        RETURN;
    END IF;

    BEGIN
        SELECT COUNT(*) INTO override_count
        FROM get_user_permission_overrides(test_user_id);

        RAISE NOTICE '✅ Function works! User has % permission overrides', override_count;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_msg = MESSAGE_TEXT;
        RAISE NOTICE '❌ ERROR: %', error_msg;
        RAISE NOTICE 'SQLSTATE: %', SQLSTATE;
    END;
END $$;

-- ============================================================================
-- TEST 5: Check level 0 modules exist
-- ============================================================================
SELECT
    '=== TEST 5: Level 0 Modules ===' as test,
    code,
    path,
    level,
    is_active,
    CASE
        WHEN code IN ('candidates', 'vote_show', 'email_automation') THEN '✅ OK'
        ELSE '⚠️ UNEXPECTED'
    END as status
FROM permissions
WHERE level = 0
AND code IN ('candidates', 'vote_show', 'email_automation')
ORDER BY code;

-- ============================================================================
-- TEST 6: Check email_automation.scheduled permissions
-- ============================================================================
SELECT
    '=== TEST 6: Email Automation Scheduled ===' as test,
    code,
    path,
    level,
    is_active
FROM permissions
WHERE path LIKE 'email_automation.scheduled%'
ORDER BY path;

-- ============================================================================
-- TEST 7: Check super_admin has permissions
-- ============================================================================
SELECT
    '=== TEST 7: Super Admin Permissions ===' as test,
    COUNT(*) as total_permissions_granted
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE r.code = 'super_admin'
AND rp.granted = true
AND p.path LIKE 'email_automation.scheduled%';

-- ============================================================================
-- TEST 8: Sample permissions from get_all_permissions_list
-- ============================================================================
SELECT
    '=== TEST 8: Sample Permissions List ===' as test,
    code,
    path,
    module,
    level
FROM get_all_permissions_list()
WHERE module IN ('candidates', 'email_automation', 'vote_show')
ORDER BY module, level, path
LIMIT 20;

-- ============================================================================
-- SUMMARY
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==========================================================';
    RAISE NOTICE 'DIAGNOSTIC COMPLETE';
    RAISE NOTICE '==========================================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Check all tests above:';
    RAISE NOTICE '  ✅ = Working correctly';
    RAISE NOTICE '  ❌ = Has errors';
    RAISE NOTICE '  ⚠️ = Warning or unexpected';
    RAISE NOTICE '';
    RAISE NOTICE 'If any test shows ❌, that is the problem!';
    RAISE NOTICE '';
END $$;
