-- Script: Test email activation trực tiếp từ database
-- Purpose: Bypass frontend để xem có phải lỗi frontend không

-- 1. Kiểm tra template tồn tại chưa
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📧 KIỂM TRA TEMPLATE' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    is_active,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length
FROM email_templates
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_USER_ACTIVATION');

-- 2. Kiểm tra xem có email config active không
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '⚙️ EMAIL CONFIG ACTIVE' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    config_name,
    email_method,
    smtp_host,
    smtp_port,
    smtp_from_email,
    smtp_from_name,
    is_active
FROM email_configs
WHERE is_active = true;

-- 3. Kiểm tra System Admin config
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '👤 SYSTEM ADMIN CONFIG' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    key,
    value,
    is_active
FROM app_config
WHERE key LIKE 'system.admin.%'
ORDER BY key;

-- 4. Xem 5 email logs gần nhất liên quan đến activation
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📋 EMAIL ACTIVATION LOGS GẦN NHẤT' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_used,
    status,
    error_message,
    created_at
FROM email_logs
WHERE template_used IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_USER_ACTIVATION', 'DIRECT_EMAIL')
ORDER BY created_at DESC
LIMIT 10;

-- 5. Kiểm tra template có các biến cần thiết chưa
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 KIỂM TRA BIẾN TRONG TEMPLATE' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    CASE WHEN body_template_html LIKE '%{{userName}}%' THEN '✅' ELSE '❌' END as has_userName,
    CASE WHEN body_template_html LIKE '%{{userEmail}}%' THEN '✅' ELSE '❌' END as has_userEmail,
    CASE WHEN body_template_html LIKE '%{{activationLink}}%' THEN '✅' ELSE '❌' END as has_activationLink,
    CASE WHEN body_template_html LIKE '%{{activationToken}}%' THEN '✅' ELSE '❌' END as has_activationToken,
    CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅' ELSE '❌' END as has_senderName,
    CASE WHEN body_template_html LIKE '%{{supportEmail}}%' THEN '✅' ELSE '❌' END as has_supportEmail,
    CASE WHEN body_template_html LIKE '%{{supportPhone}}%' THEN '✅' ELSE '❌' END as has_supportPhone
FROM email_templates
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_USER_ACTIVATION');

-- 6. TÓM TẮT
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📊 TÓM TẮT' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    'Template TEMPLATE_ACCOUNT_ACTIVATION: ' ||
    CASE
        WHEN EXISTS(SELECT 1 FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION')
        THEN '✅ CÓ'
        ELSE '❌ KHÔNG'
    END as check_1,
    'Template TEMPLATE_USER_ACTIVATION: ' ||
    CASE
        WHEN EXISTS(SELECT 1 FROM email_templates WHERE template_code = 'TEMPLATE_USER_ACTIVATION')
        THEN '✅ CÓ'
        ELSE '❌ KHÔNG'
    END as check_2,
    'Email Config Active: ' ||
    CASE
        WHEN EXISTS(SELECT 1 FROM email_configs WHERE is_active = true)
        THEN '✅ CÓ'
        ELSE '❌ KHÔNG'
    END as check_3,
    'System Admin Config: ' ||
    CASE
        WHEN (SELECT COUNT(*) FROM app_config WHERE key LIKE 'system.admin.%') = 4
        THEN '✅ ĐẦY ĐỦ'
        ELSE '❌ THIẾU'
    END as check_4;
