-- Diagnostic và fix cho permission structure

-- Test 1: Gọi RPC function xem trả về gì
DO $$
DECLARE
    result JSONB;
BEGIN
    RAISE NOTICE '=== Test 1: Calling get_permission_structure() ===';

    SELECT get_permission_structure() INTO result;

    IF result IS NULL THEN
        RAISE NOTICE '❌ RPC returned NULL';
    ELSIF result = '{}'::jsonb THEN
        RAISE NOTICE '❌ RPC returned empty object {}';
    ELSE
        RAISE NOTICE '✅ RPC returned data with % keys', jsonb_object_keys(result);
        RAISE NOTICE 'Keys: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
    END IF;
END $$;

-- Test 2: Kiểm tra modules nào có 3+ level permissions
SELECT
    '=== Test 2: Modules with 3+ level permissions ===' as test;

SELECT
    p1.code as module_code,
    p1.path as module_path,
    p1.level,
    COUNT(p2.id) as count_3plus_perms,
    CASE WHEN COUNT(p2.id) > 0 THEN '✅ Has 3+ levels' ELSE '❌ No 3+ levels' END as status
FROM permissions p1
LEFT JOIN permissions p2 ON
    p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.path, p1.level
ORDER BY COUNT(p2.id) DESC, p1.code;

-- Test 3: Xem chi tiết candidates permissions (nếu có)
SELECT '=== Test 3: Candidates permissions detail ===' as test;

SELECT
    code,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    is_active
FROM permissions
WHERE module = 'candidates'
AND is_active = true
ORDER BY path;

-- Test 4: Kiểm tra xem có permission nào match pattern '.%.%' không
SELECT '=== Test 4: Count permissions with 3+ level paths ===' as test;

SELECT
    COUNT(*) as total_3plus_level_permissions,
    CASE WHEN COUNT(*) > 0 THEN '✅ Has permissions' ELSE '❌ No permissions' END as status
FROM permissions
WHERE path LIKE '%.%.%'
AND is_active = true;

-- Test 5: Show sample 3+ level permissions
SELECT '=== Test 5: Sample 3+ level permissions ===' as test;

SELECT
    module,
    path,
    level,
    is_active
FROM permissions
WHERE path LIKE '%.%.%'
AND is_active = true
LIMIT 10;

-- Test 6: Kiểm tra xem EXISTS clause có match không
DO $$
DECLARE
    module_record RECORD;
    match_count INT;
BEGIN
    RAISE NOTICE '=== Test 6: Testing EXISTS clause logic ===';

    FOR module_record IN
        SELECT DISTINCT
            p1.code,
            p1.path
        FROM permissions p1
        WHERE p1.level = 0
        AND p1.is_active = true
    LOOP
        -- Count matches for this module
        SELECT COUNT(*) INTO match_count
        FROM permissions p2
        WHERE p2.path LIKE module_record.path || '.%.%'
        AND p2.is_active = true
        AND COALESCE(array_length(string_to_array(p2.path, '.'), 1), 0) >= 3;

        IF match_count > 0 THEN
            RAISE NOTICE '✅ Module: % (%) has % 3+ level permissions',
                module_record.code, module_record.path, match_count;
        ELSE
            RAISE NOTICE '⚠️  Module: % (%) has NO 3+ level permissions',
                module_record.code, module_record.path;
        END IF;
    END LOOP;
END $$;
