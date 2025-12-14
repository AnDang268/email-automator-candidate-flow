-- Phân tích quy tắc level trong permissions table

-- Query 1: Mối quan hệ giữa level và path depth
SELECT 
    array_length(string_to_array(path, '.'), 1) as path_depth,
    level,
    COUNT(*) as count,
    string_agg(DISTINCT path, ', ' ORDER BY path) FILTER (WHERE random() < 0.1) as sample_paths
FROM permissions
WHERE is_active = true
GROUP BY path_depth, level
ORDER BY path_depth, level;

-- Query 2: Kiểm tra các cases cụ thể
SELECT 
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    CASE 
        WHEN array_length(string_to_array(path, '.'), 1) = 1 THEN 'Module'
        WHEN array_length(string_to_array(path, '.'), 1) = 2 THEN 'Page'
        WHEN array_length(string_to_array(path, '.'), 1) = 3 THEN 'Tab or Action'
        WHEN array_length(string_to_array(path, '.'), 1) = 4 THEN 'Action (in Tab)'
        ELSE 'Unknown'
    END as type,
    level = (array_length(string_to_array(path, '.'), 1) - 1) as follows_zero_indexed_rule
FROM permissions
WHERE path IN (
    'vote_show',
    'vote_show.admin',
    'vote_show.admin.view',
    'vote_show.admin.acts',
    'vote_show.admin.acts.view',
    'company_wiki',
    'company_wiki.public',
    'company_wiki.public.view'
)
ORDER BY path;

-- Query 3: Đề xuất quy tắc chuẩn
WITH level_analysis AS (
    SELECT 
        path,
        level,
        array_length(string_to_array(path, '.'), 1) as depth,
        array_length(string_to_array(path, '.'), 1) - 1 as expected_level_zero_indexed
    FROM permissions
    WHERE is_active = true
)
SELECT 
    'Zero-indexed (level = depth - 1)' as rule_name,
    COUNT(*) as total_permissions,
    SUM(CASE WHEN level = expected_level_zero_indexed THEN 1 ELSE 0 END) as matching,
    ROUND(100.0 * SUM(CASE WHEN level = expected_level_zero_indexed THEN 1 ELSE 0 END) / COUNT(*), 2) as match_percentage
FROM level_analysis;

-- Query 4: Violations của quy tắc (nếu có)
SELECT 
    path,
    level as current_level,
    array_length(string_to_array(path, '.'), 1) - 1 as expected_level,
    level - (array_length(string_to_array(path, '.'), 1) - 1) as difference
FROM permissions
WHERE level != (array_length(string_to_array(path, '.'), 1) - 1)
  AND is_active = true
LIMIT 20;
