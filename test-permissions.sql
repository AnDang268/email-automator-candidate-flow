-- Test script for Vote Show permissions
-- Run this to verify permission system is working

-- 1. Check if tables exist
SELECT 'Tables Status' as check_type;
SELECT 
    schemaname, 
    tablename, 
    hasindexes, 
    hasrules, 
    hastriggers 
FROM pg_tables 
WHERE tablename IN ('roles', 'permissions', 'role_permissions', 'user_permissions', 'profiles') 
ORDER BY tablename;

-- 2. Check if role_code column exists in profiles
SELECT 'Profile Structure' as check_type;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY column_name;

-- 3. Check available roles
SELECT 'Available Roles' as check_type;
SELECT code, name, description, is_active 
FROM roles 
WHERE is_active = true 
ORDER BY code;

-- 4. Check Vote Show permissions
SELECT 'Vote Show Permissions' as check_type;
SELECT code, name, description, module 
FROM permissions 
WHERE module = 'vote_show' AND is_active = true 
ORDER BY code;

-- 5. Check role-permission assignments for Vote Show
SELECT 'Role-Permission Assignments' as check_type;
SELECT 
    r.code as role_code,
    r.name as role_name,
    p.code as permission_code,
    p.module
FROM roles r
JOIN role_permissions rp ON rp.role_id = r.id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.module = 'vote_show'
ORDER BY r.code, p.code;

-- 6. Check user profiles and their role_codes
SELECT 'User Profiles' as check_type;
SELECT 
    id,
    email,
    role,
    role_code,
    is_active,
    created_at
FROM profiles 
ORDER BY created_at DESC
LIMIT 10;

-- 7. Test user_all_permissions view
SELECT 'User Permissions View Test' as check_type;
SELECT 
    email,
    role,
    role_code,
    permission_code,
    module,
    has_permission,
    permission_source
FROM user_all_permissions 
WHERE module = 'vote_show'
ORDER BY email, permission_code
LIMIT 20;

-- 8. Check specific permissions for logged-in user (if any)
-- Replace 'your-user-email@example.com' with actual email
SELECT 'Specific User Permissions' as check_type;
SELECT 
    p.email,
    p.role,
    p.role_code,
    uap.permission_code,
    uap.module,
    uap.has_permission
FROM profiles p
LEFT JOIN user_all_permissions uap ON uap.user_id = p.id
WHERE p.email = 'admin@example.com' -- Replace with actual user email
    AND (uap.module IS NULL OR uap.module IN ('vote_show', 'hr', 'system'))
ORDER BY uap.module, uap.permission_code;

-- 9. Vote Show specific permission check
SELECT 'Vote Show Permission Summary' as check_type;
SELECT 
    p.email,
    p.role,
    p.role_code,
    COUNT(CASE WHEN uap.module = 'vote_show' AND uap.has_permission THEN 1 END) as vote_show_permissions,
    BOOL_OR(CASE WHEN uap.permission_code = 'vote_show_access' THEN uap.has_permission ELSE false END) as can_access,
    BOOL_OR(CASE WHEN uap.permission_code = 'vote_show_manage' THEN uap.has_permission ELSE false END) as can_manage,
    BOOL_OR(CASE WHEN uap.permission_code = 'vote_show_admin' THEN uap.has_permission ELSE false END) as can_admin
FROM profiles p
LEFT JOIN user_all_permissions uap ON uap.user_id = p.id
WHERE p.is_active = true
GROUP BY p.id, p.email, p.role, p.role_code
ORDER BY p.email;

-- 10. Check if RLS policies are working
SELECT 'RLS Policy Status' as check_type;
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('roles', 'permissions', 'role_permissions', 'user_permissions', 'vote_acts', 'vote_judges')
ORDER BY tablename;