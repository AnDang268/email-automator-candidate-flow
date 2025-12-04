-- ===========================================================================
-- Kiểm tra xem permissions đã được tạo thành công chưa
-- ===========================================================================

-- 1. Đếm số permissions theo level
SELECT
    level,
    module,
    COUNT(*) as count,
    array_agg(DISTINCT code ORDER BY code) as permission_codes
FROM permissions
WHERE module IN ('candidates', 'vote_show', 'email_automation')
AND is_active = true
GROUP BY level, module
ORDER BY module, level;

-- 2. Xem chi tiết cấu trúc hierarchical
SELECT
    p.level,
    p.module,
    p.code,
    p.name,
    p.path,
    p.metadata->>'ui_label' as ui_label
FROM permissions p
WHERE p.module IN ('candidates', 'vote_show', 'email_automation')
AND p.is_active = true
ORDER BY p.module, p.level, p.path;

-- 3. Test get_permission_structure() RPC
SELECT jsonb_pretty(get_permission_structure());
