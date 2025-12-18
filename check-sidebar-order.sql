-- =====================================================
-- CHECK SIDEBAR ORDER - Kiểm tra thứ tự sidebar hiện tại
-- =====================================================

-- Xem thứ tự hiện tại của tất cả modules trong sidebar
SELECT
    CASE metadata->>'menu_group'
        WHEN 'Ứng viên' THEN 1
        WHEN 'Tài sản' THEN 2
        WHEN 'Quản trị' THEN 3
        ELSE 4
    END as group_order,
    metadata->>'menu_group' as "Nhóm",
    (metadata->>'ui_order')::integer as "Thứ tự",
    code as "Module Code",
    metadata->>'ui_label' as "Tên hiển thị",
    metadata->>'menu_url' as "URL",
    metadata->>'menu_icon' as "Icon"
FROM permissions
WHERE level = 0
AND is_active = true
AND metadata->>'menu_url' IS NOT NULL
ORDER BY
    CASE metadata->>'menu_group'
        WHEN 'Ứng viên' THEN 1
        WHEN 'Tài sản' THEN 2
        WHEN 'Quản trị' THEN 3
        ELSE 4
    END,
    (metadata->>'ui_order')::integer;

-- Xem chi tiết metadata của từng module
SELECT
    code,
    metadata->>'ui_label' as label,
    metadata->>'menu_group' as "group",
    metadata->>'ui_order' as ui_order,
    metadata
FROM permissions
WHERE level = 0
AND is_active = true
AND metadata->>'menu_url' IS NOT NULL
ORDER BY
    metadata->>'menu_group',
    (metadata->>'ui_order')::integer;
