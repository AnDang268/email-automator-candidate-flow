-- Manual test of RPC logic step by step

-- Step 1: Check level=0 modules that SHOULD be in result
SELECT 
    p1.code,
    p1.name,
    p1.path,
    p1.is_active,
    (
        SELECT COUNT(*)
        FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as granular_count,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as should_be_included
FROM permissions p1
WHERE p1.level = 0
  AND p1.is_active = true
ORDER BY
    COALESCE((p1.metadata->>'ui_order')::int, 9999),
    p1.code;

-- Step 2: Test jsonb_build_object with module path
SELECT 
    path,
    jsonb_build_object(path, jsonb_build_object('code', code, 'label', name)) as test_build
FROM permissions
WHERE level = 0
  AND code = 'company_wiki'
LIMIT 1;

-- Step 3: Test || operator
SELECT 
    '{}'::jsonb || jsonb_build_object('company_wiki', jsonb_build_object('code', 'company_wiki', 'label', 'Wiki')) as test_merge;

-- Step 4: For company_wiki, get pages
SELECT DISTINCT
    SPLIT_PART(path, '.', 2) as page_key,
    MIN(name) as name,
    COUNT(*) as permission_count
FROM permissions
WHERE path LIKE 'company_wiki.%'
AND level >= 1
AND is_active = true
AND SPLIT_PART(path, '.', 2) != ''
AND array_length(string_to_array(path, '.'), 1) >= 3
GROUP BY SPLIT_PART(path, '.', 2)
ORDER BY SPLIT_PART(path, '.', 2);

-- Step 5: For company_wiki.public, get actions
SELECT 
    path,
    SPLIT_PART(path, '.', 3) as action_key,
    array_length(string_to_array(path, '.'), 1) as depth
FROM permissions
WHERE path LIKE 'company_wiki.public.%'
AND is_active = true
AND COALESCE(array_length(string_to_array(path, '.'), 1), 0) = 3
AND SPLIT_PART(path, '.', 3) != ''
ORDER BY path;
