-- ============================================================================
-- MIGRATION DEBUG QUERIES
-- ============================================================================
-- Chạy các queries này và gửi kết quả cho tôi để debug
-- ============================================================================

-- QUERY 1: Kiểm tra Migrations và System Debug đã bị xóa chưa
-- Expected: 0 rows
SELECT
    code,
    name,
    module,
    level,
    is_active,
    metadata->>'menu_url' as menu_url
FROM permissions
WHERE module IN ('migrations', 'system_debug')
ORDER BY module, code;

-- RESULT 1: Nếu > 0 rows → Migration CHƯA xóa thành công


-- ============================================================================
-- QUERY 2: Kiểm tra Employees module
-- Expected: 1 row với menu_url = '/employees'
SELECT
    code,
    name,
    level,
    metadata->>'menu_url' as menu_url,
    metadata->>'menu_icon' as menu_icon,
    metadata->>'menu_group' as menu_group,
    is_active
FROM permissions
WHERE code = 'employees' AND level = 0;

-- RESULT 2: Nếu 0 rows hoặc menu_url = NULL → Employees chưa có menu


-- ============================================================================
-- QUERY 3: Kiểm tra Employees CRUD permissions
-- Expected: 4 rows (view, add, edit, delete)
SELECT
    code,
    name,
    level,
    parent_id,
    metadata->>'action' as action,
    is_active
FROM permissions
WHERE code LIKE 'employees_%' AND level = 1
ORDER BY code;

-- RESULT 3: Nếu < 4 rows → Employees thiếu permissions


-- ============================================================================
-- QUERY 4: Kiểm tra Candidates action permissions
-- Expected: 4 rows (add, import, edit, delete)
SELECT
    code,
    name,
    level,
    parent_id,
    metadata->>'action' as action,
    metadata->>'description' as description,
    is_active
FROM permissions
WHERE code IN ('candidates_add', 'candidates_import', 'candidates_edit', 'candidates_delete')
ORDER BY code;

-- RESULT 4: Nếu < 4 rows → Candidates thiếu action permissions


-- ============================================================================
-- QUERY 5: Test RPC get_user_sidebar_menu
-- Expected: Employees trong Quản trị, KHÔNG có Migrations/System Debug
SELECT get_user_sidebar_menu();

-- RESULT 5: Check JSON result có Employees không, có Migrations/System Debug không


-- ============================================================================
-- QUERY 6: Kiểm tra super_admin có permissions Employees không
-- Expected: 4 rows (all granted = true)
SELECT
    p.code,
    p.name,
    rp.granted,
    r.code as role_code
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.module = 'employees'
ORDER BY p.code;

-- RESULT 6: Nếu < 4 rows hoặc granted = false → Super admin chưa có quyền


-- ============================================================================
-- QUERY 7: Kiểm tra super_admin có permissions Candidates actions không
-- Expected: 4 rows (all granted = true)
SELECT
    p.code,
    p.name,
    rp.granted,
    r.code as role_code
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code IN ('candidates_add', 'candidates_import', 'candidates_edit', 'candidates_delete')
ORDER BY p.code;

-- RESULT 7: Nếu < 4 rows hoặc granted = false → Super admin chưa có quyền candidates actions


-- ============================================================================
-- QUERY 8: Kiểm tra tất cả modules có menu_url
-- Expected: List của modules hiển thị trong sidebar
SELECT
    code,
    name,
    level,
    metadata->>'menu_url' as menu_url,
    metadata->>'menu_icon' as menu_icon,
    metadata->>'menu_group' as menu_group,
    is_active
FROM permissions
WHERE level = 0
AND metadata->>'menu_url' IS NOT NULL
ORDER BY metadata->>'menu_group', code;

-- RESULT 8: Danh sách tất cả menu items


-- ============================================================================
-- QUERY 9: Kiểm tra có permissions nào bị orphan (parent_id NULL nhưng level > 0)
-- Expected: 0 rows
SELECT
    code,
    name,
    module,
    level,
    parent_id,
    path
FROM permissions
WHERE level > 0 AND parent_id IS NULL
ORDER BY module, code;

-- RESULT 9: Nếu > 0 rows → Có permissions bị orphan


-- ============================================================================
-- QUERY 10: Đếm tổng số permissions theo module
SELECT
    module,
    COUNT(*) as total_permissions,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_permissions,
    COUNT(CASE WHEN level = 0 THEN 1 END) as level_0,
    COUNT(CASE WHEN level = 1 THEN 1 END) as level_1,
    COUNT(CASE WHEN level = 2 THEN 1 END) as level_2
FROM permissions
GROUP BY module
ORDER BY module;

-- RESULT 10: Overview của permissions structure
