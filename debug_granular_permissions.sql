-- ============================================================================
-- DEBUG: Why granular permissions not showing in UI
-- ============================================================================

-- 1. Check which modules should have granular structure (3+ levels)
SELECT 
    'Modules with 3+ level structure' as check_type,
    p1.code as module_code,
    p1.name as module_name,
    COUNT(DISTINCT p2.id) as three_level_count
FROM permissions p1
LEFT JOIN permissions p2 ON (
    p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
    AND array_length(string_to_array(p2.path, '.'), 1) >= 3
)
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.name
HAVING COUNT(DISTINCT p2.id) > 0
ORDER BY p1.code;

-- 2. Test RPC function directly
SELECT 
    'RPC Output Test' as check_type,
    get_permission_structure() as rpc_result;

-- 3. Check if RPC returns empty
SELECT 
    'RPC Module Count' as check_type,
    jsonb_object_keys(get_permission_structure()) as module_keys
FROM (SELECT get_permission_structure()) as rpc_output
LIMIT 20;

-- 4. Detailed check for each expected module
WITH expected_modules AS (
    SELECT unnest(ARRAY[
        'candidates', 'vote_show', 'applications',
        'email_templates', 'assets', 'contracts',
        'analytics', 'calendar', 'network',
        'user_resources', 'evaluation',
        'routing_templates', 'master_data', 'company_wiki'
    ]) as module_code
)
SELECT 
    em.module_code,
    EXISTS (
        SELECT 1 FROM permissions p
        WHERE p.code = em.module_code
        AND p.level = 0
        AND p.is_active = true
    ) as module_exists,
    (
        SELECT COUNT(*) FROM permissions p
        WHERE p.path LIKE em.module_code || '.%.%'
        AND p.is_active = true
        AND array_length(string_to_array(p.path, '.'), 1) >= 3
    ) as three_level_perms_count,
    get_permission_structure() ? em.module_code as in_rpc_output
FROM expected_modules em
ORDER BY em.module_code;

-- 5. Check company_wiki specifically
SELECT 
    'company_wiki details' as check_type,
    code,
    level,
    path,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'company_wiki%'
AND is_active = true
ORDER BY path
LIMIT 30;
