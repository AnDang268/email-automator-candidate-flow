-- Check actual structure of permissions table

-- Query 1: Check if 'level' column exists and its values
SELECT 
    DISTINCT level,
    COUNT(*) as count
FROM permissions
GROUP BY level
ORDER BY level;

-- Query 2: Show sample records with all columns
SELECT *
FROM permissions
LIMIT 5;

-- Query 3: Check table schema
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'permissions'
ORDER BY ordinal_position;

-- Query 4: Count permissions by path depth (regardless of level)
SELECT 
    array_length(string_to_array(path, '.'), 1) as path_depth,
    COUNT(*) as count
FROM permissions
WHERE is_active = true
GROUP BY path_depth
ORDER BY path_depth;

-- Query 5: Show modules (1st part of path) regardless of level
SELECT 
    split_part(path, '.', 1) as module,
    MIN(level) as min_level,
    MAX(level) as max_level,
    COUNT(*) as total_permissions
FROM permissions
WHERE is_active = true
GROUP BY split_part(path, '.', 1)
ORDER BY module;
