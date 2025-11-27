-- Test RPC function trực tiếp để xem kết quả

-- Test 1: Call RPC và xem kết quả
SELECT get_permission_structure() as result;

-- Test 2: Kiểm tra modules nào có 3+ levels
SELECT
    'Modules with 3+ level permissions' as test_name,
    p1.code as module_code,
    p1.path as module_path,
    COUNT(p2.id) as count_3plus_levels
FROM permissions p1
LEFT JOIN permissions p2 ON
    p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
    AND array_length(string_to_array(p2.path, '.'), 1) >= 3
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.path
ORDER BY p1.code;

-- Test 3: Xem chi tiết permissions của candidates module
SELECT
    'Candidates permissions detail' as test_name,
    code,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    parent_id
FROM permissions
WHERE path LIKE 'candidates%'
AND is_active = true
ORDER BY path;

-- Test 4: Xem chi tiết permissions của vote_show module
SELECT
    'Vote Show permissions detail' as test_name,
    code,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    parent_id
FROM permissions
WHERE path LIKE 'vote_show%'
AND is_active = true
ORDER BY path;

-- Test 5: Check if function exists and when it was last modified
SELECT
    'Function info' as test_name,
    proname,
    prosecdef as is_security_definer,
    provolatile,
    (SELECT COUNT(*) FROM pg_proc WHERE proname = 'get_permission_structure') as function_count
FROM pg_proc
WHERE proname = 'get_permission_structure';
