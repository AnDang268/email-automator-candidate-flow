-- Check for missing pages - find 4-level structures

-- Query 1: For vote_show - check ALL unique pages (both 3-level and 4-level)
SELECT 
    split_part(path, '.', 2) as page,
    array_length(string_to_array(path, '.'), 1) as depth,
    COUNT(*) as permission_count,
    string_agg(DISTINCT split_part(path, '.', 3), ', ' ORDER BY split_part(path, '.', 3)) as level_3_items
FROM permissions
WHERE path LIKE 'vote_show.%'
  AND is_active = true
  AND split_part(path, '.', 2) != ''
GROUP BY page, depth
ORDER BY page, depth;

-- Query 2: For company_wiki - check ALL unique pages
SELECT 
    split_part(path, '.', 2) as page,
    array_length(string_to_array(path, '.'), 1) as depth,
    COUNT(*) as permission_count,
    string_agg(DISTINCT split_part(path, '.', 3), ', ' ORDER BY split_part(path, '.', 3)) as level_3_items
FROM permissions
WHERE path LIKE 'company_wiki.%'
  AND is_active = true
  AND split_part(path, '.', 2) != ''
GROUP BY page, depth
ORDER BY page, depth;

-- Query 3: Find ALL 4-level permissions across all modules
SELECT 
    split_part(path, '.', 1) as module,
    split_part(path, '.', 2) as page,
    split_part(path, '.', 3) as tab,
    COUNT(*) as action_count,
    string_agg(split_part(path, '.', 4), ', ' ORDER BY split_part(path, '.', 4)) as actions
FROM permissions
WHERE is_active = true
  AND array_length(string_to_array(path, '.'), 1) = 4
GROUP BY split_part(path, '.', 1), split_part(path, '.', 2), split_part(path, '.', 3)
ORDER BY module, page, tab;

-- Query 4: Compare current RPC output pages vs actual pages in DB for vote_show
WITH rpc_pages AS (
    SELECT jsonb_object_keys(
        (SELECT get_permission_structure()->'vote_show'->'pages')
    ) as page
),
db_pages AS (
    SELECT DISTINCT split_part(path, '.', 2) as page
    FROM permissions
    WHERE path LIKE 'vote_show.%'
      AND is_active = true
      AND split_part(path, '.', 2) != ''
)
SELECT 
    'In DB but NOT in RPC' as status,
    db_pages.page
FROM db_pages
WHERE db_pages.page NOT IN (SELECT page FROM rpc_pages)
UNION ALL
SELECT 
    'In RPC' as status,
    rpc_pages.page
FROM rpc_pages
ORDER BY status, page;
