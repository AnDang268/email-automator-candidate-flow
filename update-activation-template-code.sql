-- ============================================================
-- Script cập nhật template_code cho email kích hoạt
-- Đổi từ TEMPLATE_USER_ACTIVATION → TEMPLATE_ACCOUNT_ACTIVATION
-- ============================================================

-- 1. Kiểm tra template hiện tại
SELECT
    'BEFORE UPDATE' as status,
    template_code,
    template_name,
    is_active,
    created_at
FROM email_templates
WHERE template_code = 'TEMPLATE_USER_ACTIVATION';

-- 2. UPDATE template_code
UPDATE email_templates
SET
    template_code = 'TEMPLATE_ACCOUNT_ACTIVATION',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_USER_ACTIVATION';

-- 3. Kiểm tra sau khi UPDATE
SELECT
    'AFTER UPDATE' as status,
    template_code,
    template_name,
    is_active,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 4. Verify không còn template_code cũ
SELECT
    'OLD CODE CHECK' as status,
    COUNT(*) as old_code_count
FROM email_templates
WHERE template_code = 'TEMPLATE_USER_ACTIVATION';
-- Kết quả mong đợi: old_code_count = 0

-- ============================================================
-- TÓM TẮT SAU UPDATE
-- ============================================================
SELECT
    '✅ SYSTEM READY CHECK' as check_type,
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
-- 1. Copy toàn bộ script này
-- 2. Vào Supabase SQL Editor
-- 3. Paste và Run
-- 4. Xem kết quả cuối cùng phải là: ✅ HỆ THỐNG SẴN SÀNG GỬI EMAIL
-- 5. Deploy code và test gửi email
-- ============================================================
