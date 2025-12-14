-- Check actual level values for missing pages

-- Query 1: What is the level of vote_show.admin?
SELECT 
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    name
FROM permissions
WHERE path = 'vote_show.admin'
  AND is_active = true;

-- Query 2: What is the level of reports.manage?
SELECT 
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    name
FROM permissions
WHERE path IN ('reports.manage', 'contracts.manage', 'evaluation.manage')
  AND is_active = true;

-- Query 3: List ALL level=1 pages for vote_show
SELECT 
    path,
    level,
    name
FROM permissions
WHERE path LIKE 'vote_show.%'
  AND level = 1
  AND is_active = true
  AND array_length(string_to_array(path, '.'), 1) = 2
ORDER BY path;

-- Query 4: Check if vote_show.admin exists at ANY level
SELECT 
    path,
    level,
    name,
    is_active
FROM permissions
WHERE path = 'vote_show.admin';

-- Query 5: Show ALL vote_show pages (any level, depth=2)
SELECT 
    path,
    level,
    name,
    is_active
FROM permissions
WHERE path LIKE 'vote_show.%'
  AND array_length(string_to_array(path, '.'), 1) = 2
ORDER BY path;
