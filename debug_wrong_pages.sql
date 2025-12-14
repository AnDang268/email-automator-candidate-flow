-- Debug: Why are basic actions showing as pages?

-- Query 1: Check reports permissions structure
SELECT 
    path,
    name,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    CASE 
        WHEN level = 0 THEN 'Module'
        WHEN level = 1 THEN 'Page'
        WHEN level = 2 THEN 'Action/Tab'
        WHEN level = 3 THEN 'Action in Tab'
    END as type
FROM permissions
WHERE path LIKE 'reports%'
  AND is_active = true
ORDER BY path;

-- Query 2: Check if "manage" is the REAL page
SELECT 
    split_part(path, '.', 2) as page_key,
    level,
    COUNT(*) as count
FROM permissions
WHERE path LIKE 'reports.%'
  AND is_active = true
GROUP BY page_key, level
ORDER BY page_key, level;

-- Query 3: Expected structure for reports
-- Should be: reports.manage.export (level 2)
-- NOT: reports.add, reports.view, etc. (these are basic module-level actions)

SELECT 
    'Expected structure' as note,
    path,
    level
FROM permissions
WHERE path IN (
    'reports',
    'reports.manage',
    'reports.manage.export'
)
ORDER BY path;
