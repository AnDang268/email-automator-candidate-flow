-- Check actual permission system structure

-- Query 1: List all tables related to permissions
SELECT 
    table_name,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name LIKE '%permission%' OR table_name LIKE '%role%'
ORDER BY table_name;

-- Query 2: Check role_permissions table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;

-- Query 3: Sample data from role_permissions
SELECT *
FROM role_permissions
LIMIT 10;

-- Query 4: Check roles table structure
SELECT 
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'roles'
ORDER BY ordinal_position;

-- Query 5: Sample roles data
SELECT *
FROM roles
LIMIT 5;

-- Query 6: Count permissions by role
SELECT 
    r.name as role_name,
    COUNT(rp.id) as permission_count
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
GROUP BY r.id, r.name
ORDER BY r.name;

-- Query 7: Check if roles have jsonb permissions column
SELECT 
    id,
    name,
    CASE 
        WHEN permissions IS NOT NULL THEN 'Has JSONB permissions column'
        ELSE 'No JSONB column'
    END as permission_storage
FROM roles
LIMIT 1;
