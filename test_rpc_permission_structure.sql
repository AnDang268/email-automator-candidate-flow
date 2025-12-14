-- ============================================================================
-- Test RPC get_permission_structure()
-- ============================================================================
-- Run this to verify the RPC function exists and works correctly
-- ============================================================================

-- 1. Check if function exists
SELECT 
    'Function Exists' as test,
    proname as function_name,
    pronargs as num_args,
    prorettype::regtype as return_type,
    prosrc LIKE '%company_wiki%' as mentions_wiki
FROM pg_proc 
WHERE proname = 'get_permission_structure';

-- 2. Test function execution
SELECT 
    'RPC Execution Test' as test,
    jsonb_pretty(get_permission_structure()) as result;

-- 3. Check if company_wiki is in result
SELECT 
    'Wiki Module Check' as test,
    get_permission_structure() ? 'company_wiki' as has_company_wiki_key,
    get_permission_structure()->'company_wiki' IS NOT NULL as wiki_is_not_null,
    jsonb_typeof(get_permission_structure()->'company_wiki') as wiki_data_type;

-- 4. Count modules in result
SELECT 
    'Module Count' as test,
    jsonb_object_keys(get_permission_structure()) as module_key
FROM (SELECT get_permission_structure()) as result;

-- 5. Check company_wiki structure details
SELECT 
    'Wiki Structure Details' as test,
    jsonb_pretty(get_permission_structure()->'company_wiki') as wiki_structure;

-- 6. Verify permissions exist that should be included
SELECT 
    'Permissions Validation' as test,
    code,
    level,
    path,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'company_wiki%'
AND is_active = true
AND array_length(string_to_array(path, '.'), 1) >= 3
ORDER BY path
LIMIT 10;

-- 7. Check if module meets RPC inclusion criteria
SELECT 
    'RPC Inclusion Criteria' as test,
    p1.code as module_code,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as meets_criteria
FROM permissions p1
WHERE p1.code = 'company_wiki' AND p1.level = 0;
