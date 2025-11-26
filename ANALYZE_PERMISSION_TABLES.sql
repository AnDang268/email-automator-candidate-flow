-- ========================================
-- PHÂN TÍCH TẤT CẢ BẢNG PHÂN QUYỀN
-- ========================================

-- 1. CHECK: Profiles table structure
SELECT '=== 1. PROFILES TABLE (User info + role) ===' as analysis;
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check sample data
SELECT
    id,
    email,
    full_name,
    role_id,
    role_code,
    is_active,
    created_at
FROM profiles
LIMIT 3;

-- 2. CHECK: Roles table structure
SELECT '=== 2. ROLES TABLE (Role definitions) ===' as analysis;
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'roles'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check all roles
SELECT
    id,
    code,
    name,
    description,
    is_active
FROM roles
ORDER BY code;

-- 3. CHECK: Role_permissions table (Role → Permissions mapping)
SELECT '=== 3. ROLE_PERMISSIONS TABLE (Junction: Role has which permissions) ===' as analysis;
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'role_permissions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Count permissions per role
SELECT
    r.code,
    r.name,
    COUNT(rp.permission_id) as permission_count
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
GROUP BY r.code, r.name
ORDER BY permission_count DESC;

-- 4. CHECK: User_roles table (if exists)
SELECT '=== 4. USER_ROLES TABLE (if exists) ===' as analysis;
SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'user_roles'
) as table_exists;

-- If exists, show structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'user_roles'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Count records
SELECT COUNT(*) as record_count FROM user_roles;

-- 5. CHECK: User_permissions table
SELECT '=== 5. USER_PERMISSIONS TABLE (User-level overrides) ===' as analysis;
SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'user_permissions'
) as table_exists;

-- If exists, show structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'user_permissions'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Count records
SELECT COUNT(*) as record_count FROM user_permissions;

-- 6. CHECK: Role_groups table
SELECT '=== 6. ROLE_GROUPS TABLE (if exists) ===' as analysis;
SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'role_groups'
) as table_exists;

-- If exists, show structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'role_groups'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Count and show data
SELECT COUNT(*) as record_count FROM role_groups;
SELECT * FROM role_groups LIMIT 5;

-- 7. CHECK: User_activity_logs table
SELECT '=== 7. USER_ACTIVITY_LOGS TABLE (Activity tracking - NOT permission) ===' as analysis;
SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'user_activity_logs'
) as table_exists;

-- If exists, show structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'user_activity_logs'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Count records
SELECT COUNT(*) as record_count FROM user_activity_logs;

-- ========================================
-- 8. ANALYZE RELATIONSHIPS & REDUNDANCY
-- ========================================
SELECT '=== 8. RELATIONSHIP ANALYSIS ===' as analysis;

-- Check if profiles.role_id is used
SELECT
    'profiles.role_id' as field,
    COUNT(*) as total_users,
    COUNT(role_id) as users_with_role_id,
    COUNT(*) - COUNT(role_id) as users_without_role_id
FROM profiles;

-- Check if profiles.role_code is used
SELECT
    'profiles.role_code' as field,
    COUNT(*) as total_users,
    COUNT(role_code) as users_with_role_code,
    COUNT(*) - COUNT(role_code) as users_without_role_code
FROM profiles;

-- ========================================
-- 9. IDENTIFY REDUNDANCY
-- ========================================
SELECT '=== 9. REDUNDANCY CHECK ===' as analysis;

-- Check if user_roles duplicates profiles.role_id
SELECT
    CASE
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_roles')
        THEN 'user_roles exists - MAY BE REDUNDANT with profiles.role_id'
        ELSE 'user_roles does not exist - OK'
    END as redundancy_1;

-- Check if role_groups is actually used
SELECT
    CASE
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'role_groups')
        AND (SELECT COUNT(*) FROM role_groups) = 0
        THEN 'role_groups exists but EMPTY - CAN BE REMOVED'
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'role_groups')
        AND (SELECT COUNT(*) FROM role_groups) > 0
        THEN 'role_groups has data - IN USE'
        ELSE 'role_groups does not exist'
    END as redundancy_2;

-- ========================================
-- 10. RECOMMENDED STRUCTURE
-- ========================================
SELECT '=== 10. RECOMMENDED CLEAN STRUCTURE ===' as recommendation;

SELECT '
RECOMMENDED PERMISSION TABLES:
✅ profiles              - User info (KEEP - has role_id FK to roles)
✅ roles                 - Role definitions (KEEP)
✅ permissions           - Permission definitions (KEEP)
✅ role_permissions      - Junction: Role → Permissions (KEEP)
✅ user_permissions      - User-level overrides (KEEP - new feature)

QUESTIONABLE TABLES:
❓ user_roles           - If this duplicates profiles.role_id → REMOVE
❓ role_groups          - If empty or unused → REMOVE
⚠️ user_activity_logs   - Activity tracking, not permission (KEEP but separate concern)

LOGIC:
1. User has ONE role: profiles.role_id → roles.id
2. Role has MANY permissions: roles.id → role_permissions → permissions.id
3. User can have overrides: user_permissions (granted=true/false per permission)
' as recommendation;

-- ========================================
-- 11. FOREIGN KEY CHECK
-- ========================================
SELECT '=== 11. FOREIGN KEY CONSTRAINTS ===' as fk_check;

SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN ('profiles', 'user_roles', 'role_permissions', 'user_permissions', 'role_groups')
ORDER BY tc.table_name, kcu.column_name;
