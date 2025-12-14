-- Investigate the missing "view" page for vote_show

-- Query 1: Show ALL permissions for vote_show.view
SELECT 
    path,
    name,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    is_active
FROM permissions
WHERE path LIKE 'vote_show.view%'
ORDER BY path;

-- Query 2: Check depth distribution for vote_show pages
SELECT 
    split_part(path, '.', 2) as page,
    array_length(string_to_array(path, '.'), 1) as depth,
    COUNT(*) as count
FROM permissions
WHERE path LIKE 'vote_show.%'
  AND is_active = true
GROUP BY page, depth
ORDER BY page, depth;

-- Query 3: Show sample 4-level permissions for vote_show
SELECT 
    path,
    name,
    split_part(path, '.', 2) as page,
    split_part(path, '.', 3) as tab,
    split_part(path, '.', 4) as action
FROM permissions
WHERE path LIKE 'vote_show.%'
  AND array_length(string_to_array(path, '.'), 1) = 4
  AND is_active = true
ORDER BY path
LIMIT 20;
