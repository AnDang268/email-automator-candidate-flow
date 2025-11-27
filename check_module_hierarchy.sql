-- Kiểm tra hierarchy của modules

-- Test 1: Kiểm tra modules level 0
SELECT
    '=== Modules Level 0 ===' as test,
    code,
    name,
    path,
    level,
    is_active
FROM permissions
WHERE level = 0
AND is_active = true
ORDER BY code;

-- Test 2: Với mỗi module level 0, kiểm tra xem có permissions 3+ levels không
SELECT
    '=== Test Pattern Matching ===' as test,
    p1.code as module_level_0,
    p1.path as module_path,
    COUNT(p2.id) as count_matching_3plus,
    array_agg(DISTINCT p2.path ORDER BY p2.path) FILTER (WHERE p2.path IS NOT NULL) as sample_paths
FROM permissions p1
LEFT JOIN permissions p2 ON
    p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.path
ORDER BY p1.code;

-- Test 3: Kiểm tra candidates module cụ thể
SELECT
    '=== Candidates Module Detail ===' as test,
    code,
    name,
    path,
    level,
    module,
    is_active
FROM permissions
WHERE module = 'candidates'
ORDER BY level, path;

-- Test 4: Kiểm tra vote_show module
SELECT
    '=== Vote Show Module Detail ===' as test,
    code,
    name,
    path,
    level,
    module,
    is_active
FROM permissions
WHERE module = 'vote_show'
ORDER BY level, path;

-- Test 5: Kiểm tra email_automation module
SELECT
    '=== Email Automation Module Detail ===' as test,
    code,
    name,
    path,
    level,
    module,
    is_active
FROM permissions
WHERE module = 'email_automation' OR path LIKE 'email_automation%'
ORDER BY level, path;

-- Test 6: Test pattern matching thủ công
DO $$
BEGIN
    RAISE NOTICE '=== Manual Pattern Test ===';

    -- Test candidates
    IF EXISTS (
        SELECT 1 FROM permissions
        WHERE path LIKE 'candidates.%.%'
        AND is_active = true
    ) THEN
        RAISE NOTICE '✅ Found permissions matching: candidates.%%.%%';
    ELSE
        RAISE NOTICE '❌ No permissions matching: candidates.%%.%%';
    END IF;

    -- Test vote_show
    IF EXISTS (
        SELECT 1 FROM permissions
        WHERE path LIKE 'vote_show.%.%'
        AND is_active = true
    ) THEN
        RAISE NOTICE '✅ Found permissions matching: vote_show.%%.%%';
    ELSE
        RAISE NOTICE '❌ No permissions matching: vote_show.%%.%%';
    END IF;

    -- Test email_automation
    IF EXISTS (
        SELECT 1 FROM permissions
        WHERE path LIKE 'email_automation.%.%'
        AND is_active = true
    ) THEN
        RAISE NOTICE '✅ Found permissions matching: email_automation.%%.%%';
    ELSE
        RAISE NOTICE '❌ No permissions matching: email_automation.%%.%%';
    END IF;
END $$;

-- Test 7: Gọi RPC trực tiếp và show kết quả
SELECT
    '=== RPC Result ===' as test,
    get_permission_structure() as rpc_result;
