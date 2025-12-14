-- Check is_active status for granular permissions
-- This determines if RPC is filtering them out

-- Query 1: Check vote_show permissions with is_active status
SELECT 
    path,
    is_active,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    CASE 
        WHEN array_length(string_to_array(path, '.'), 1) >= 3 THEN 'Should be in RPC'
        ELSE 'Excluded by RPC'
    END as rpc_eligibility
FROM permissions
WHERE path LIKE 'vote_show%'
ORDER BY path;

-- Query 2: Count all permissions by is_active status
SELECT 
    is_active,
    COUNT(*) as total_permissions,
    COUNT(CASE WHEN array_length(string_to_array(path, '.'), 1) >= 3 THEN 1 END) as granular_permissions
FROM permissions
GROUP BY is_active;

-- Query 3: List ALL modules with granular permissions (3+ levels) and their is_active status
SELECT 
    split_part(path, '.', 1) as module_name,
    COUNT(*) as permission_count,
    SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) as active_count,
    SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END) as inactive_count
FROM permissions
WHERE array_length(string_to_array(path, '.'), 1) >= 3
GROUP BY module_name
ORDER BY module_name;
