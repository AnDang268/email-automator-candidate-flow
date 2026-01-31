-- ============================================================================
-- Verify Wiki Permissions Structure
-- ============================================================================
-- This script verifies that company_wiki has the correct granular structure
-- and will be returned by get_permission_structure() RPC
-- ============================================================================

-- 1. Check if company_wiki module exists (level 0)
SELECT 
    'Module (Level 0)' as category,
    code,
    name,
    level,
    path,
    is_active
FROM permissions
WHERE code = 'company_wiki'
AND level = 0
AND is_active = true;

-- 2. Check wiki pages (level 1)
SELECT 
    'Pages (Level 1)' as category,
    code,
    name,
    level,
    path,
    is_active,
    metadata->>'route' as route
FROM permissions
WHERE code LIKE 'company_wiki_%'
AND level = 1
AND is_active = true
AND code NOT LIKE 'company_wiki_%_%'  -- Exclude level 2
ORDER BY code;

-- 3. Check wiki actions (level 2)
SELECT 
    'Actions (Level 2)' as category,
    code,
    name,
    level,
    path,
    is_active
FROM permissions
WHERE code LIKE 'company_wiki_%_%'
AND level = 2
AND is_active = true
ORDER BY path;

-- 4. Verify 3+ level structure exists (required for get_permission_structure)
SELECT 
    'Structure Validation' as category,
    COUNT(*) as total_permissions,
    COUNT(DISTINCT SPLIT_PART(path, '.', 1)) as modules,
    COUNT(DISTINCT SPLIT_PART(path, '.', 2)) as pages,
    COUNT(CASE WHEN array_length(string_to_array(path, '.'), 1) >= 3 THEN 1 END) as three_level_perms
FROM permissions
WHERE path LIKE 'company_wiki%'
AND is_active = true;

-- 5. Check if get_permission_structure() will include company_wiki
-- (must have at least one permission with 3+ level path)
SELECT 
    'RPC Inclusion Check' as category,
    p1.code as module_code,
    p1.name as module_name,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'  -- At least 3 levels
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as will_be_included_in_rpc
FROM permissions p1
WHERE p1.code = 'company_wiki'
AND p1.level = 0
AND p1.is_active = true;

-- 6. Test get_permission_structure() output for company_wiki
SELECT 
    'RPC Output Test' as category,
    get_permission_structure()->'company_wiki' as company_wiki_structure;

-- 7. Check role permissions for company_wiki
SELECT 
    'Role Permissions' as category,
    r.code as role_code,
    r.name as role_name,
    COUNT(rp.permission_id) as wiki_permissions_count,
    COUNT(CASE WHEN rp.granted = true THEN 1 END) as granted_count
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
LEFT JOIN permissions p ON rp.permission_id = p.id
WHERE p.code LIKE 'company_wiki%'
GROUP BY r.code, r.name
ORDER BY granted_count DESC;

-- 8. List all wiki permissions by path
SELECT 
    'All Wiki Permissions' as category,
    level,
    code,
    name,
    path,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'company_wiki%'
AND is_active = true
ORDER BY path;
