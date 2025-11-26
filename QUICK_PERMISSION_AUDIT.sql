-- ========================================
-- QUICK AUDIT: TÌM VẤN ĐỀ LOGIC PHÂN QUYỀN
-- ========================================

-- 1️⃣ KIỂM TRA: Frontend expects vs Database has
SELECT '1️⃣ PATH MISMATCH: Frontend expects simple paths' as issue;
WITH frontend_needs AS (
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
    ]) as needed_path
)
SELECT
    fn.needed_path,
    CASE
        WHEN EXISTS (SELECT 1 FROM permissions WHERE path = fn.needed_path AND is_active = true)
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status,
    (SELECT path FROM permissions WHERE path LIKE fn.needed_path || '%' OR path LIKE SPLIT_PART(fn.needed_path, '.', 1) || '.%.view' ORDER BY path LIMIT 1) as similar_path
FROM frontend_needs fn;

SELECT '' as separator;

-- 2️⃣ KIỂM TRA: Super admin có tất cả permissions chưa?
SELECT '2️⃣ SUPER ADMIN COVERAGE' as issue;
SELECT
    (SELECT COUNT(*) FROM permissions WHERE is_active = true) as total_permissions,
    COUNT(rp.permission_id) as super_admin_has,
    (SELECT COUNT(*) FROM permissions WHERE is_active = true) - COUNT(rp.permission_id) as missing,
    ROUND(100.0 * COUNT(rp.permission_id) / (SELECT COUNT(*) FROM permissions WHERE is_active = true), 1) || '%' as coverage
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
WHERE r.code = 'super_admin'
GROUP BY r.code;

SELECT '' as separator;

-- 3️⃣ KIỂM TRA: Level consistency
SELECT '3️⃣ LEVEL INCONSISTENCY' as issue;
SELECT
    code,
    path,
    level as declared_level,
    array_length(string_to_array(path, '.'), 1) - 1 as calculated_level,
    '❌ MISMATCH' as status
FROM permissions
WHERE is_active = true
AND level != array_length(string_to_array(path, '.'), 1) - 1
LIMIT 10;

SELECT '' as separator;

-- 4️⃣ KIỂM TRA: Duplicate paths
SELECT '4️⃣ DUPLICATE PATHS' as issue;
SELECT
    path,
    COUNT(*) as count,
    array_agg(code) as codes
FROM permissions
WHERE is_active = true
GROUP BY path
HAVING COUNT(*) > 1;

SELECT '' as separator;

-- 5️⃣ KIỂM TRA: Orphaned permissions (parent_id trỏ vào không tồn tại)
SELECT '5️⃣ ORPHANED PERMISSIONS' as issue;
SELECT
    p.code,
    p.path,
    p.parent_id,
    '❌ Parent not found' as status
FROM permissions p
WHERE p.parent_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM permissions parent WHERE parent.id = p.parent_id
)
LIMIT 5;

SELECT '' as separator;

-- 6️⃣ KIỂM TRA: Path patterns
SELECT '6️⃣ PATH PATTERN ANALYSIS' as issue;
SELECT
    CASE
        WHEN path ~ '^[a-z_]+$' THEN 'Module only (depth 1)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+$' THEN 'Simple 2-level (module.action)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+\.[a-z_]+$' THEN 'Standard 3-level (module.category.action)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+\.[a-z_]+\.[a-z_]+$' THEN 'Deep 4-level'
        ELSE 'Other'
    END as pattern,
    COUNT(*) as count,
    array_agg(path ORDER BY path LIMIT 3) as examples
FROM permissions
WHERE is_active = true
GROUP BY
    CASE
        WHEN path ~ '^[a-z_]+$' THEN 'Module only (depth 1)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+$' THEN 'Simple 2-level (module.action)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+\.[a-z_]+$' THEN 'Standard 3-level (module.category.action)'
        WHEN path ~ '^[a-z_]+\.[a-z_]+\.[a-z_]+\.[a-z_]+$' THEN 'Deep 4-level'
        ELSE 'Other'
    END
ORDER BY count DESC;

SELECT '' as separator;

-- 7️⃣ KIỂM TRA: RPC function output
SELECT '7️⃣ RPC FUNCTION TEST: get_role_permissions_relational(super_admin)' as issue;
SELECT
    jsonb_pretty(get_role_permissions_relational('super_admin')) as super_admin_permissions
LIMIT 1;

-- ========================================
-- 📊 RECOMMENDATION
-- ========================================
SELECT '' as separator;
SELECT '📊 KHUYẾN NGHỊ' as title;

SELECT
    CASE
        WHEN (SELECT COUNT(*) FROM permissions WHERE path = 'analytics.view' AND is_active = true) = 0
        THEN '❌ CẦN TẠO: permissions với simple paths (analytics.view, assets.view, etc.) để match frontend'
        ELSE '✅ Simple paths đã tồn tại'
    END as recommendation_1;

SELECT
    CASE
        WHEN (SELECT COUNT(*) FROM permissions WHERE is_active = true) >
             (SELECT COUNT(rp.permission_id) FROM roles r LEFT JOIN role_permissions rp ON rp.role_id = r.id WHERE r.code = 'super_admin')
        THEN '❌ CẦN CHẠY: Grant ALL permissions to super_admin'
        ELSE '✅ Super admin đã có tất cả permissions'
    END as recommendation_2;

SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM permissions
            WHERE is_active = true
            AND level != array_length(string_to_array(path, '.'), 1) - 1
        )
        THEN '⚠️ CẦN FIX: Level inconsistency - paths không match với levels'
        ELSE '✅ Levels đều consistent'
    END as recommendation_3;
