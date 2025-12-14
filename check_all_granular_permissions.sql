-- Check ALL modules with granular permissions (3+ levels)

-- Query 1: List ALL permissions with 3+ levels grouped by module
SELECT 
    split_part(path, '.', 1) as module_name,
    path,
    is_active,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE array_length(string_to_array(path, '.'), 1) >= 3
ORDER BY module_name, path;

-- Query 2: Count by module
SELECT 
    split_part(path, '.', 1) as module_name,
    COUNT(*) as total_permissions,
    SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) as active_count,
    SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END) as inactive_count
FROM permissions
WHERE array_length(string_to_array(path, '.'), 1) >= 3
GROUP BY module_name
ORDER BY module_name;

-- Query 3: Check specifically for company_wiki (should have public, admin, detail, notifications)
SELECT 
    path,
    is_active,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'company_wiki%'
  AND array_length(string_to_array(path, '.'), 1) >= 3
ORDER BY path;

-- Query 4: Check candidates module
SELECT 
    path,
    is_active,
    array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'candidates%'
  AND array_length(string_to_array(path, '.'), 1) >= 3
ORDER BY path;

-- Query 5: List all unique modules in permissions table
SELECT DISTINCT 
    split_part(path, '.', 1) as module_name,
    COUNT(*) as total_permissions
FROM permissions
GROUP BY module_name
ORDER BY module_name;
