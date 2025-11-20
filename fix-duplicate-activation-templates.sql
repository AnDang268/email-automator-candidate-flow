-- ============================================================
-- Script sửa lỗi duplicate activation templates
-- Xóa template cũ, giữ template mới
-- ============================================================

-- 1. Kiểm tra TẤT CẢ activation templates hiện có
SELECT
    'CURRENT TEMPLATES' as status,
    template_code,
    template_name,
    is_active,
    created_at
FROM email_templates
WHERE template_code LIKE '%ACTIVATION%'
   OR template_name LIKE '%Kích hoạt%'
ORDER BY template_code;

-- 2. XÓA template cũ (TEMPLATE_USER_ACTIVATION)
DELETE FROM email_templates
WHERE template_code = 'TEMPLATE_USER_ACTIVATION';

-- 3. KÍCH HOẠT template mới (nếu đang inactive)
UPDATE email_templates
SET
    is_active = true,
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 4. Kiểm tra kết quả sau khi fix
SELECT
    'AFTER FIX' as status,
    template_code,
    template_name,
    is_active,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 5. Verify chỉ còn 1 template activation
SELECT
    'ACTIVATION TEMPLATES COUNT' as check,
    COUNT(*) as total_count
FROM email_templates
WHERE template_code LIKE '%ACTIVATION%';
-- Kết quả mong đợi: total_count = 1

-- ============================================================
-- KIỂM TRA HỆ THỐNG SẴN SÀNG
-- ============================================================
SELECT
    '✅ FINAL CHECK' as check_type,
    (SELECT COUNT(*) FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION' AND is_active = true) as template_exists,
    (SELECT COUNT(*) FROM app_config WHERE key IN ('smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_from_email')) as smtp_config_count,
    CASE
        WHEN
            (SELECT COUNT(*) FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION' AND is_active = true) > 0
            AND (SELECT COUNT(*) FROM app_config WHERE key IN ('smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_from_email')) >= 5
        THEN '✅ HỆ THỐNG SẴN SÀNG GỬI EMAIL'
        ELSE '❌ HỆ THỐNG CHƯA SẴN SÀNG'
    END as system_ready;

-- ============================================================
-- HƯỚNG DẪN:
-- Script này sẽ:
-- 1. Xóa template cũ (TEMPLATE_USER_ACTIVATION)
-- 2. Kích hoạt template mới (TEMPLATE_ACCOUNT_ACTIVATION)
-- 3. Đảm bảo chỉ còn 1 template activation duy nhất
--
-- Sau khi chạy:
-- - Deploy code
-- - Test gửi email từ UI
-- ============================================================
