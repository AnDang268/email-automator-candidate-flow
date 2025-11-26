-- ========================================
-- AUDIT TOÀN BỘ HỆ THỐNG PHÂN QUYỀN
-- ========================================

-- 1. CHECK STRUCTURE: Permissions table
SELECT '=== 1. PERMISSIONS TABLE STRUCTURE ===' as step;
\d permissions

-- 2. CHECK DATA: Tất cả permissions trong hệ thống
SELECT '=== 2. ALL PERMISSIONS (By Module) ===' as step;
SELECT
    module,
    COUNT(*) as total_permissions,
    COUNT(*) FILTER (WHERE level = 0) as modules,
    COUNT(*) FILTER (WHERE level = 1) as level_1,
    COUNT(*) FILTER (WHERE level = 2) as level_2,
    COUNT(*) FILTER (WHERE level = 3) as level_3,
    COUNT(*) FILTER (WHERE is_active = true) as active,
    COUNT(*) FILTER (WHERE is_active = false) as inactive
FROM permissions
GROUP BY module
ORDER BY module;

-- 3. CHECK PATH PATTERNS: Tìm inconsistency
SELECT '=== 3. PATH PATTERNS ANALYSIS ===' as step;
SELECT
    module,
    path,
    level,
    COUNT(*) as count
FROM permissions
WHERE is_active = true
GROUP BY module, path, level
HAVING COUNT(*) > 1  -- Duplicate paths
ORDER BY module, path;

-- 4. CHECK PARENT-CHILD RELATIONSHIPS
SELECT '=== 4. ORPHANED PERMISSIONS (có parent_id nhưng parent không tồn tại) ===' as step;
SELECT
    p.code,
    p.name,
    p.path,
    p.level,
    p.parent_id
FROM permissions p
WHERE p.parent_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM permissions parent
    WHERE parent.id = p.parent_id
)
LIMIT 10;

-- 5. CHECK LEVEL CONSISTENCY
SELECT '=== 5. LEVEL INCONSISTENCY (path depth không match level) ===' as step;
SELECT
    code,
    name,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) - 1 as calculated_level,
    CASE
        WHEN level = array_length(string_to_array(path, '.'), 1) - 1 THEN '✅ OK'
        ELSE '❌ MISMATCH'
    END as status
FROM permissions
WHERE is_active = true
AND level != array_length(string_to_array(path, '.'), 1) - 1
LIMIT 20;

-- 6. CHECK ROLES
SELECT '=== 6. ALL ROLES ===' as step;
SELECT
    code,
    name,
    description,
    is_active
FROM roles
ORDER BY code;

-- 7. CHECK ROLE_PERMISSIONS MAPPING
SELECT '=== 7. PERMISSIONS COUNT BY ROLE ===' as step;
SELECT
    r.code,
    r.name,
    COUNT(rp.permission_id) as total_permissions,
    COUNT(DISTINCT p.module) as unique_modules
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
LEFT JOIN permissions p ON p.id = rp.permission_id
WHERE r.is_active = true
GROUP BY r.code, r.name
ORDER BY total_permissions DESC;

-- 8. SUPER ADMIN SPECIFIC CHECK
SELECT '=== 8. SUPER ADMIN HAS ALL PERMISSIONS? ===' as step;
SELECT
    (SELECT COUNT(*) FROM permissions WHERE is_active = true) as total_active_permissions,
    (SELECT COUNT(*)
     FROM role_permissions rp
     JOIN roles r ON r.id = rp.role_id
     WHERE r.code = 'super_admin') as super_admin_has,
    (SELECT COUNT(*) FROM permissions WHERE is_active = true) -
    (SELECT COUNT(*)
     FROM role_permissions rp
     JOIN roles r ON r.id = rp.role_id
     WHERE r.code = 'super_admin') as missing_count;

-- 9. WHAT PERMISSIONS IS SUPER ADMIN MISSING?
SELECT '=== 9. PERMISSIONS SUPER ADMIN MISSING ===' as step;
SELECT
    p.code,
    p.name,
    p.path,
    p.level,
    p.module
FROM permissions p
WHERE p.is_active = true
AND p.id NOT IN (
    SELECT rp.permission_id
    FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = 'super_admin'
)
ORDER BY p.module, p.path
LIMIT 50;

-- 10. CHECK PATH STRUCTURE: Frontend expects vs Database has
SELECT '=== 10. PATH STRUCTURE MISMATCH (Frontend expects simple paths) ===' as step;
SELECT
    module,
    path,
    code,
    name,
    level,
    CASE
        WHEN path ~ '^[a-z_]+\.view$' THEN '✅ Simple (analytics.view)'
        WHEN path ~ '^[a-z_]+\.manage\.view$' THEN '⚠️ Has "manage" (analytics.manage.view)'
        WHEN path ~ '^[a-z_]+\.admin\.' THEN '⚠️ Has "admin" (vote_show.admin.acts.view)'
        ELSE '❓ Other pattern'
    END as pattern_type
FROM permissions
WHERE is_active = true
AND path LIKE '%.view'
ORDER BY module, path;

-- 11. CHECK RPC FUNCTIONS
SELECT '=== 11. PERMISSION-RELATED RPC FUNCTIONS ===' as step;
SELECT
    routine_name,
    routine_type,
    data_type as return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND (
    routine_name LIKE '%permission%'
    OR routine_name LIKE '%role%'
)
ORDER BY routine_name;

-- 12. TEST get_role_permissions_relational() cho super_admin
SELECT '=== 12. TEST RPC: get_role_permissions_relational(super_admin) ===' as step;
SELECT get_role_permissions_relational('super_admin');

-- 13. CHECK PROFILES TABLE
SELECT '=== 13. USERS WITH SUPER ADMIN ROLE ===' as step;
SELECT
    p.id,
    p.email,
    p.full_name,
    p.role_code,
    r.code as role_from_table,
    p.is_active,
    p.updated_at
FROM profiles p
LEFT JOIN roles r ON r.id = p.role_id
WHERE p.role_code = 'super_admin' OR r.code = 'super_admin'
ORDER BY p.email;

-- 14. FIND DUPLICATE PERMISSIONS
SELECT '=== 14. DUPLICATE PERMISSION CODES ===' as step;
SELECT
    code,
    COUNT(*) as count,
    array_agg(path) as paths
FROM permissions
GROUP BY code
HAVING COUNT(*) > 1;

-- 15. CHECK MODULE-LEVEL PERMISSIONS
SELECT '=== 15. MODULE-LEVEL PERMISSIONS (level = 0) ===' as step;
SELECT
    code,
    name,
    path,
    module,
    is_active
FROM permissions
WHERE level = 0
ORDER BY module;

-- 16. FRONTEND EXPECTED PATHS vs DATABASE ACTUAL PATHS
SELECT '=== 16. CRITICAL PATHS FOR SIDEBAR VISIBILITY ===' as step;
WITH frontend_expected AS (
    SELECT unnest(ARRAY[
        'analytics.view',
        'assets.view',
        'contracts.view',
        'network.view',
        'user_resources.view',
        'calendar.view',
        'master_data.view',
        'vote_show.view',
        'evaluation.view'
    ]) as expected_path
),
database_actual AS (
    SELECT path, code, name
    FROM permissions
    WHERE is_active = true
)
SELECT
    fe.expected_path,
    da.path as actual_path,
    da.code,
    da.name,
    CASE
        WHEN da.path = fe.expected_path THEN '✅ EXISTS'
        WHEN da.path IS NULL THEN '❌ MISSING'
        ELSE '⚠️ DIFFERENT'
    END as status
FROM frontend_expected fe
LEFT JOIN database_actual da ON da.path = fe.expected_path
ORDER BY fe.expected_path;

-- 17. FIND SIMILAR PATHS (with "manage" in middle)
SELECT '=== 17. DATABASE HAS THESE SIMILAR PATHS ===' as step;
SELECT
    path,
    code,
    name,
    module
FROM permissions
WHERE is_active = true
AND (
    path LIKE 'analytics.%.view'
    OR path LIKE 'assets.%.view'
    OR path LIKE 'contracts.%.view'
    OR path LIKE 'network.%.view'
    OR path LIKE 'user_resources.%.view'
    OR path LIKE 'calendar.%.view'
    OR path LIKE 'master_data.%.view'
    OR path LIKE 'vote_show.%.view'
    OR path LIKE 'evaluation.%.view'
)
ORDER BY module, path;

-- 18. COUNT PERMISSIONS BY DEPTH
SELECT '=== 18. PERMISSIONS BY PATH DEPTH ===' as step;
SELECT
    array_length(string_to_array(path, '.'), 1) as depth,
    COUNT(*) as count,
    array_agg(DISTINCT module) as modules
FROM permissions
WHERE is_active = true
GROUP BY depth
ORDER BY depth;

-- ========================================
-- SUMMARY
-- ========================================
SELECT '=== 19. SUMMARY & RECOMMENDATIONS ===' as step;

-- Done
SELECT '✅ Audit complete. Review results above.' as message;
