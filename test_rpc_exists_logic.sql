-- Check why RPC filter fails for level=0 records

-- Query 1: Check level=0 records specifically
SELECT 
    code,
    name,
    path,
    is_active,
    metadata
FROM permissions
WHERE level = 0
ORDER BY code;

-- Query 2: Test RPC's EXISTS logic for each level=0 module
SELECT 
    p1.code,
    p1.path,
    p1.is_active as module_is_active,
    (
        SELECT COUNT(*)
        FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as matching_granular_permissions,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as passes_rpc_exists_check
FROM permissions p1
WHERE p1.level = 0
  AND p1.is_active = true
ORDER BY p1.code;

-- Query 3: For company_wiki specifically - show what should match
SELECT 
    path,
    is_active,
    array_length(string_to_array(path, '.'), 1) as depth,
    path LIKE 'company_wiki.%.%' as matches_pattern
FROM permissions
WHERE path LIKE 'company_wiki%'
  AND array_length(string_to_array(path, '.'), 1) >= 3
ORDER BY path
LIMIT 10;

-- Query 4: Count how many level=0 modules should appear in RPC
SELECT COUNT(*) as should_be_in_rpc
FROM permissions p1
WHERE p1.level = 0
  AND p1.is_active = true
  AND EXISTS (
      SELECT 1 FROM permissions p2
      WHERE p2.path LIKE p1.path || '.%.%'
      AND p2.is_active = true
      AND array_length(string_to_array(p2.path, '.'), 1) >= 3
  );
