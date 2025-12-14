-- Debug: Why is vote_show.admin missing?

-- Query 1: Check vote_show.admin structure
SELECT 
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth
FROM permissions
WHERE path LIKE 'vote_show.admin%'
  AND is_active = true
ORDER BY path
LIMIT 10;

-- Query 2: Test EXISTS logic for vote_show.admin
SELECT 
    'vote_show.admin' as page,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE 'vote_show.admin.%'
        AND p2.level >= 2
        AND p2.is_active = true
    ) as has_children;

-- Query 3: Check reports/contracts - do they have pages with children?
SELECT 
    split_part(path, '.', 1) as module,
    split_part(path, '.', 2) as page,
    COUNT(*) as children_count
FROM permissions
WHERE split_part(path, '.', 1) IN ('reports', 'contracts', 'evaluation')
  AND array_length(string_to_array(path, '.'), 1) >= 3
  AND is_active = true
GROUP BY split_part(path, '.', 1), split_part(path, '.', 2)
ORDER BY module, page;

-- Query 4: Check if these modules pass module-level EXISTS filter
SELECT 
    p1.code,
    p1.path,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as passes_module_filter
FROM permissions p1
WHERE p1.level = 0
  AND p1.code IN ('reports', 'contracts', 'evaluation', 'vote_show')
  AND p1.is_active = true;
