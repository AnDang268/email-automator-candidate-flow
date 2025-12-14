-- CRITICAL: Check if level=0 records exist

-- Query 1: Count by level (NULL included)
SELECT 
    COALESCE(level::text, 'NULL') as level_value,
    COUNT(*) as count
FROM permissions
GROUP BY level
ORDER BY level NULLS LAST;

-- Query 2: Show sample records from each level
SELECT level, path, name, is_active
FROM permissions
WHERE level IS NOT NULL
ORDER BY level, path
LIMIT 20;

-- Query 3: Check if ANY record has level = 0
SELECT 
    COUNT(*) as level_0_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as level_0_active_count
FROM permissions
WHERE level = 0;

-- Query 4: If no level=0, show what levels DO exist
SELECT 
    MIN(level) as min_level,
    MAX(level) as max_level
FROM permissions
WHERE level IS NOT NULL;

-- Query 5: Show the actual structure - how are modules stored?
SELECT path, name, level, is_active
FROM permissions
WHERE path IN ('company_wiki', 'vote_show', 'candidates')
   OR path = split_part(path, '.', 1)  -- Single-segment paths (potential modules)
ORDER BY path;
