-- Check if modules have BOTH 2-level AND 3-level permissions (conflict!)

-- Query 1: Find modules with mixed patterns
SELECT 
    split_part(path, '.', 1) as module,
    array_length(string_to_array(path, '.'), 1) as depth,
    level,
    COUNT(*) as count
FROM permissions
WHERE is_active = true
  AND split_part(path, '.', 1) IN ('reports', 'contracts', 'email_automation', 'evaluation', 'candidates', 'company_wiki', 'vote_show')
GROUP BY split_part(path, '.', 1), array_length(string_to_array(path, '.'), 1), level
ORDER BY module, depth, level;

-- Query 2: Show actual paths causing confusion
SELECT 
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    name
FROM permissions
WHERE path LIKE 'reports%'
  AND is_active = true
ORDER BY depth, path;

-- Query 3: Identify pages that should NOT appear (2-level basic actions)
SELECT 
    path,
    level,
    split_part(path, '.', 2) as wrongly_detected_as_page
FROM permissions
WHERE array_length(string_to_array(path, '.'), 1) = 2
  AND level = 1  -- These are basic actions, NOT pages!
  AND split_part(path, '.', 1) IN ('reports', 'contracts', 'evaluation')
  AND is_active = true
ORDER BY path;
