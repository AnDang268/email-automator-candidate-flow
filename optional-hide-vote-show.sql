-- =====================================================
-- OPTIONAL: Hide Vote Show from Sidebar
-- =====================================================
-- Nếu bạn muốn ẨN Vote Show khỏi sidebar cho super_admin,
-- chạy ONE of these options:

-- =====================================================
-- OPTION 1: Remove menu_url (Vote Show still exists but not in sidebar)
-- =====================================================
-- Khuyến nghị: Dùng option này nếu muốn giữ module nhưng ẩn khỏi menu
UPDATE permissions
SET metadata = metadata - 'menu_url'
WHERE code = 'vote_show' AND level = 0;

-- Verify
SELECT
    code,
    is_active,
    metadata->>'menu_url' as menu_url,
    'Should be NULL' as expected
FROM permissions
WHERE code = 'vote_show' AND level = 0;

-- =====================================================
-- OPTION 2: Deactivate module completely
-- =====================================================
-- Khuyến nghị: Dùng option này nếu muốn tắt hoàn toàn module
-- (Sẽ ẩn khỏi sidebar VÀ không thể truy cập)
UPDATE permissions
SET is_active = false
WHERE code = 'vote_show' AND level = 0;

-- Verify
SELECT
    code,
    is_active,
    'Should be FALSE' as expected
FROM permissions
WHERE code = 'vote_show' AND level = 0;

-- =====================================================
-- OPTION 3: Add to exclusion list in RPC function
-- =====================================================
-- Khuyến nghị: Dùng option này nếu muốn super_admin KHÔNG thấy Vote Show
-- nhưng các role khác vẫn có thể thấy nếu có permission

-- Bạn cần sửa RPC function:
-- File: supabase/migrations/20251217030000_revert_super_admin_bypass.sql
-- Thay đổi dòng:
--   (v_role_code = 'super_admin' AND p.module NOT IN ('migrations', 'system_debug'))
-- Thành:
--   (v_role_code = 'super_admin' AND p.module NOT IN ('migrations', 'system_debug', 'vote_show'))

-- =====================================================
-- TO RESTORE (if needed later):
-- =====================================================

-- Restore Option 1:
UPDATE permissions
SET metadata = jsonb_set(
    metadata,
    '{menu_url}',
    '"/voting"'
)
WHERE code = 'vote_show' AND level = 0;

-- Restore Option 2:
UPDATE permissions
SET is_active = true
WHERE code = 'vote_show' AND level = 0;
