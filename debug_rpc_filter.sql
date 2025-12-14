-- Test RPC logic step by step

-- Step 1: Check if modules pass the EXISTS filter in RPC
SELECT 
    p1.code as module_code,
    p1.name as module_name,
    p1.path,
    p1.is_active,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as passes_rpc_filter,
    (
        SELECT COUNT(*) FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as matching_permissions
FROM permissions p1
WHERE p1.level = 0
  AND p1.is_active = true
ORDER BY p1.code;

-- Step 2: Test specifically for company_wiki
SELECT 
    'company_wiki' as module,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE 'company_wiki.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as should_be_included;

-- Step 3: Show company_wiki permissions that match the pattern
SELECT 
    path,
    array_length(string_to_array(path, '.'), 1) as depth,
    path LIKE 'company_wiki.%.%' as matches_pattern
FROM permissions
WHERE path LIKE 'company_wiki%'
  AND is_active = true
  AND array_length(string_to_array(path, '.'), 1) >= 3
LIMIT 10;

-- Step 4: Call RPC and check result
SELECT get_permission_structure();
