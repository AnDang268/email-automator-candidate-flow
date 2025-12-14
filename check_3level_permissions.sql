-- Check if ANY permissions with 3+ levels exist
SELECT 
  'Permissions with 3+ levels' as check_type,
  module,
  COUNT(*) as count
FROM permissions
WHERE array_length(string_to_array(path, '.'), 1) >= 3
AND is_active = true
GROUP BY module
ORDER BY count DESC;

-- Check company_wiki specifically
SELECT 
  'company_wiki permissions' as check_type,
  path,
  level,
  array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'company_wiki%'
AND is_active = true
ORDER BY path
LIMIT 20;

-- Check vote_show specifically
SELECT 
  'vote_show permissions' as check_type,
  path,
  level,
  array_length(string_to_array(path, '.'), 1) as path_depth
FROM permissions
WHERE path LIKE 'vote_show%'
AND is_active = true
ORDER BY path
LIMIT 10;
