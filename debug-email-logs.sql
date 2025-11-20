-- Script: DEBUG - Kiểm tra email logs và SMTP config
-- Purpose: Xem email có được gửi đi không, có lỗi gì không

-- 1. Kiểm tra 10 email logs gần nhất
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📧 10 EMAIL LOGS GẦN NHẤT' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_code,
    status,
    error_message,
    created_at,
    sent_at
FROM email_logs
ORDER BY created_at DESC
LIMIT 10;

-- 2. Đếm email theo status
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📊 THỐNG KÊ EMAIL THEO STATUS' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    status,
    COUNT(*) as total_emails,
    MAX(created_at) as latest_email
FROM email_logs
GROUP BY status
ORDER BY total_emails DESC;

-- 3. Kiểm tra email kích hoạt tài khoản (TEMPLATE_ACCOUNT_ACTIVATION hoặc TEMPLATE_USER_ACTIVATION)
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔑 EMAIL KÍCH HOẠT TÀI KHOẢN' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_code,
    status,
    error_message,
    created_at,
    sent_at
FROM email_logs
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_USER_ACTIVATION')
ORDER BY created_at DESC
LIMIT 10;

-- 4. Email bị lỗi gần đây
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '❌ EMAIL BỊ LỖI GẦN ĐÂY' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_code,
    status,
    error_message,
    created_at
FROM email_logs
WHERE status IN ('failed', 'error')
ORDER BY created_at DESC
LIMIT 10;

-- 5. Kiểm tra SMTP config
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '⚙️ SMTP CONFIG' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    key,
    CASE
        WHEN key LIKE '%password%' THEN '***HIDDEN***'
        ELSE value
    END as value,
    description,
    is_active
FROM app_config
WHERE key LIKE 'smtp.%'
ORDER BY key;

-- 6. Kiểm tra System Admin config
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '👤 SYSTEM ADMIN CONFIG' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    key,
    value,
    description,
    is_active
FROM app_config
WHERE key LIKE 'system.admin.%'
ORDER BY key;
