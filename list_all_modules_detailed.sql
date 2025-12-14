-- List ALL modules with detailed permission breakdown

-- Query 1: ALL modules (level 0) in permissions table
SELECT 
    code,
    name,
    path,
    is_active,
    metadata->>'ui_label' as ui_label,
    metadata->>'ui_order' as ui_order
FROM permissions
WHERE level = 0
ORDER BY COALESCE((metadata->>'ui_order')::int, 9999), code;

-- Query 2: Count granular permissions per module
SELECT 
    p1.code as module_code,
    p1.name as module_name,
    COUNT(p2.id) as granular_permission_count,
    string_agg(DISTINCT split_part(p2.path, '.', 2), ', ' ORDER BY split_part(p2.path, '.', 2)) as pages
FROM permissions p1
LEFT JOIN permissions p2 ON p2.path LIKE p1.path || '%'
    AND p2.is_active = true
    AND array_length(string_to_array(p2.path, '.'), 1) >= 3
WHERE p1.level = 0
  AND p1.is_active = true
GROUP BY p1.code, p1.name
ORDER BY p1.code;

-- Query 3: Check if calendar exists
SELECT 
    path,
    name,
    level,
    is_active,
    array_length(string_to_array(path, '.'), 1) as depth
FROM permissions
WHERE path LIKE 'calendar%'
ORDER BY path;

-- Query 4: Check if wiki_calendar exists
SELECT 
    path,
    name,
    level,
    is_active,
    array_length(string_to_array(path, '.'), 1) as depth
FROM permissions
WHERE path LIKE 'wiki_calendar%' OR path LIKE '%calendar%'
ORDER BY path;

-- Query 5: List ALL unique module codes from paths
SELECT DISTINCT
    split_part(path, '.', 1) as module_code,
    COUNT(*) as permission_count,
    COUNT(CASE WHEN array_length(string_to_array(path, '.'), 1) >= 3 THEN 1 END) as granular_count
FROM permissions
WHERE is_active = true
GROUP BY split_part(path, '.', 1)
ORDER BY split_part(path, '.', 1);
