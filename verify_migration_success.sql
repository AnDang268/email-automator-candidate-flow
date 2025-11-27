-- Verify migration 20251127000003 ran successfully

-- Test 1: Check if level 0 modules exist
SELECT
    '=== Test 1: Level 0 Modules ===' as test,
    code,
    name,
    path,
    level,
    is_active
FROM permissions
WHERE level = 0
AND code IN ('candidates', 'vote_show', 'email_automation')
ORDER BY code;

-- Test 2: Check if level 1 pages exist
SELECT
    '=== Test 2: Level 1 Pages ===' as test,
    code,
    name,
    path,
    level,
    module,
    is_active
FROM permissions
WHERE level = 1
AND module IN ('candidates', 'vote_show', 'email_automation')
ORDER BY module, path;

-- Test 3: Test pattern matching manually
DO $$
DECLARE
    count_candidates INT;
    count_vote_show INT;
    count_email INT;
BEGIN
    RAISE NOTICE '=== Test 3: Pattern Matching ===';

    -- Count candidates permissions with 3+ levels
    SELECT COUNT(*) INTO count_candidates
    FROM permissions
    WHERE path LIKE 'candidates.%.%'
    AND is_active = true;
    RAISE NOTICE 'candidates.%%.%%: % permissions found', count_candidates;

    -- Count vote_show permissions with 3+ levels
    SELECT COUNT(*) INTO count_vote_show
    FROM permissions
    WHERE path LIKE 'vote_show.%.%'
    AND is_active = true;
    RAISE NOTICE 'vote_show.%%.%%: % permissions found', count_vote_show;

    -- Count email_automation permissions with 3+ levels
    SELECT COUNT(*) INTO count_email
    FROM permissions
    WHERE path LIKE 'email_automation.%.%'
    AND is_active = true;
    RAISE NOTICE 'email_automation.%%.%%: % permissions found', count_email;
END $$;

-- Test 4: Test the exact RPC query logic
SELECT
    '=== Test 4: RPC Query Logic ===' as test,
    p1.code as module_code,
    p1.path as module_path,
    p1.level as module_level,
    (
        SELECT COUNT(*)
        FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND COALESCE(array_length(string_to_array(p2.path, '.'), 1), 0) >= 3
    ) as count_3plus_matches,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM permissions p2
            WHERE p2.path LIKE p1.path || '.%.%'
            AND p2.is_active = true
            AND COALESCE(array_length(string_to_array(p2.path, '.'), 1), 0) >= 3
        ) THEN '✅ Should be included'
        ELSE '❌ Will be excluded'
    END as rpc_status
FROM permissions p1
WHERE p1.level = 0
AND p1.is_active = true
AND p1.code IN ('candidates', 'vote_show', 'email_automation')
ORDER BY p1.code;

-- Test 5: Call RPC directly
SELECT
    '=== Test 5: RPC Result ===' as test;

SELECT get_permission_structure() as rpc_result;

-- Test 6: If RPC returns empty, check for any errors
DO $$
DECLARE
    result JSONB;
    error_msg TEXT;
BEGIN
    RAISE NOTICE '=== Test 6: RPC Error Check ===';

    BEGIN
        SELECT get_permission_structure() INTO result;

        IF result IS NULL THEN
            RAISE NOTICE '❌ RPC returned NULL';
        ELSIF result = '{}'::jsonb THEN
            RAISE NOTICE '❌ RPC returned empty object - no modules found';
        ELSE
            RAISE NOTICE '✅ RPC returned data';
            RAISE NOTICE 'Keys: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
        END IF;

    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_msg = MESSAGE_TEXT;
        RAISE NOTICE '❌ RPC ERROR: %', error_msg;
    END;
END $$;

-- Test 7: Show sample permissions for debugging
SELECT
    '=== Test 7: Sample 3-level Permissions ===' as test,
    path,
    level,
    module,
    is_active,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE (
    path LIKE 'candidates.%.%'
    OR path LIKE 'vote_show.%.%'
    OR path LIKE 'email_automation.%.%'
)
AND is_active = true
ORDER BY path
LIMIT 20;
