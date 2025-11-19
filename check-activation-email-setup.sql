-- ============================================================
-- Script kiểm tra cấu hình email kích hoạt tài khoản
-- Chạy script này để kiểm tra xem hệ thống đã sẵn sàng gửi email chưa
-- ============================================================

-- 1. Kiểm tra email template có tồn tại không
SELECT
    '1. EMAIL TEMPLATE CHECK' as check_type,
    CASE
        WHEN COUNT(*) > 0 THEN '✅ Template tồn tại'
        ELSE '❌ Template KHÔNG tồn tại - cần chạy migration'
    END as status,
    COUNT(*) as template_count,
    string_agg(template_code, ', ') as template_codes
FROM email_templates
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_PASSWORD_RESET')
    AND is_active = true;

-- 2. Kiểm tra chi tiết template TEMPLATE_ACCOUNT_ACTIVATION
SELECT
    '2. TEMPLATE DETAIL CHECK' as check_type,
    template_code,
    template_name,
    subject_template,
    is_active,
    created_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
LIMIT 1;

-- 3. Kiểm tra cấu hình SMTP trong app_config
SELECT
    '3. SMTP CONFIG CHECK' as check_type,
    key,
    value,
    CASE
        WHEN key = 'smtp_password' THEN '***hidden***'
        ELSE value
    END as display_value,
    category,
    is_public
FROM app_config
WHERE key IN (
    'smtp_host',
    'smtp_port',
    'smtp_secure',
    'smtp_username',
    'smtp_password',
    'smtp_from_email',
    'smtp_from_name'
)
ORDER BY
    CASE key
        WHEN 'smtp_host' THEN 1
        WHEN 'smtp_port' THEN 2
        WHEN 'smtp_secure' THEN 3
        WHEN 'smtp_username' THEN 4
        WHEN 'smtp_password' THEN 5
        WHEN 'smtp_from_email' THEN 6
        WHEN 'smtp_from_name' THEN 7
    END;

-- 4. Kiểm tra các config bắt buộc có đầy đủ không
SELECT
    '4. REQUIRED CONFIG CHECK' as check_type,
    CASE
        WHEN COUNT(*) >= 7 THEN '✅ Tất cả config bắt buộc đã có'
        ELSE '❌ Thiếu ' || (7 - COUNT(*)) || ' config'
    END as status,
    COUNT(*) as config_count,
    string_agg(key, ', ') as existing_keys
FROM app_config
WHERE key IN (
    'smtp_host',
    'smtp_port',
    'smtp_secure',
    'smtp_username',
    'smtp_password',
    'smtp_from_email',
    'smtp_from_name'
);

-- 5. Kiểm tra email logs gần đây (xem có email nào được gửi không)
SELECT
    '5. RECENT EMAIL LOGS' as check_type,
    COUNT(*) as total_emails,
    COUNT(CASE WHEN status LIKE 'SENT%' THEN 1 END) as successful,
    COUNT(CASE WHEN status = 'FAILED' THEN 1 END) as failed,
    MAX(sent_at) as last_sent
FROM email_logs
WHERE sent_at > NOW() - INTERVAL '7 days';

-- 6. Kiểm tra email logs cho activation emails
SELECT
    '6. ACTIVATION EMAIL LOGS' as check_type,
    recipient_email,
    status,
    error_message,
    sent_at
FROM email_logs
WHERE template_used LIKE '%ACTIVATION%'
    OR template_code LIKE '%ACTIVATION%'
ORDER BY sent_at DESC
LIMIT 5;

-- ============================================================
-- TÓM TẮT KIỂM TRA
-- ============================================================
SELECT
    '7. SUMMARY CHECK' as check_type,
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
-- HƯỚNG DẪN SỬA CHỮA
-- ============================================================
-- Nếu "❌ Template KHÔNG tồn tại":
--   → Chạy migration: supabase/migrations/20250915030000_add_auth_email_templates.sql
--
-- Nếu "❌ Thiếu config":
--   → Vào trang Cấu hình Email trong ứng dụng
--   → Điền đầy đủ thông tin SMTP (host, port, username, password, from email)
--   → Lưu cấu hình
--
-- Nếu vẫn không gửi được email:
--   → Kiểm tra console log trong browser (F12 → Console)
--   → Xem error_message trong email_logs
--   → Kiểm tra SMTP credentials có đúng không (Gmail cần App Password)
-- ============================================================
