-- =====================================================
-- CHECK SIDEBAR MENU - Kiểm tra menu hiện tại
-- =====================================================

-- 1. Kiểm tra modules hiển thị trên sidebar (theo RPC)
SELECT
    '📋 MODULES IN SIDEBAR' as section,
    p.code as module_code,
    p.metadata->>'ui_label' as label,
    p.metadata->>'menu_url' as url,
    p.metadata->>'menu_group' as "group",
    p.is_active,
    CASE
        WHEN p.metadata->>'menu_url' IS NOT NULL THEN '✅ Hiển thị'
        ELSE '❌ Ẩn'
    END as sidebar_status
FROM permissions p
WHERE p.level = 0
AND p.is_active = true
ORDER BY
    p.metadata->>'menu_group',
    (p.metadata->>'ui_order')::integer;

-- 2. Kiểm tra Vote Show cụ thể
SELECT
    '🔍 VOTE SHOW MODULE' as section,
    code,
    name,
    module,
    is_active,
    metadata->>'ui_label' as ui_label,
    metadata->>'menu_url' as menu_url,
    metadata->>'menu_group' as menu_group,
    CASE
        WHEN metadata->>'menu_url' IS NOT NULL THEN '✅ CÓ trong sidebar (vì có menu_url)'
        ELSE '❌ KHÔNG có trong sidebar'
    END as explanation
FROM permissions
WHERE code = 'vote_show' AND level = 0;

-- 3. Kiểm tra Vote Show permissions (level 1, 2, 3)
SELECT
    '📊 VOTE SHOW PERMISSIONS' as section,
    level,
    code,
    name,
    is_active,
    path
FROM permissions
WHERE module = 'vote_show'
ORDER BY level, path;

-- 4. Modules KHÔNG có trong sidebar (no menu_url)
SELECT
    '❌ MODULES HIDDEN FROM SIDEBAR' as section,
    code,
    metadata->>'ui_label' as label,
    is_active,
    'No menu_url -> không hiển thị sidebar' as reason
FROM permissions
WHERE level = 0
AND is_active = true
AND metadata->>'menu_url' IS NULL
ORDER BY code;
