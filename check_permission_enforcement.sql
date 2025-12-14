-- Kiểm tra hệ thống permissions có được enforce không

-- Query 1: Check RLS policies sử dụng permissions
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    cmd,
    qual
FROM pg_policies
WHERE qual LIKE '%permission%' OR qual LIKE '%role%'
ORDER BY tablename, policyname
LIMIT 20;

-- Query 2: Check functions sử dụng permissions/roles
SELECT 
    proname as function_name,
    prosrc as source_code_preview
FROM pg_proc
WHERE prosrc ILIKE '%permissions%' OR prosrc ILIKE '%has_permission%'
ORDER BY proname
LIMIT 10;

-- Query 3: Kiểm tra bảng role_permissions (enforcement layer)
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;

-- Query 4: Check user roles và permissions mapping
SELECT 
    r.name as role_name,
    COUNT(rp.id) as permission_count,
    COUNT(DISTINCT rp.permission_id) as unique_permissions
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
GROUP BY r.id, r.name
ORDER BY permission_count DESC
LIMIT 10;

-- Query 5: Sample permission assignments
SELECT 
    r.name as role_name,
    p.path as permission_path,
    rp.can_view,
    rp.can_add,
    rp.can_edit,
    rp.can_delete
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.path LIKE 'company_wiki%'
LIMIT 10;
