-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🏥 KIỂM TRA SỨC KHỎE HỆ THỐNG EMAIL
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 1️⃣ Kiểm tra SMTP Config có active không
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '1️⃣  SMTP CONFIG' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    CASE
        WHEN COUNT(*) > 0 THEN '✅ CÓ SMTP CONFIG'
        ELSE '❌ KHÔNG CÓ SMTP CONFIG'
    END as smtp_status,
    COUNT(*) as total_configs
FROM app_config
WHERE key LIKE 'smtp.%' AND is_active = true;

-- Chi tiết SMTP config
SELECT
    key,
    CASE
        WHEN key LIKE '%password%' THEN '***HIDDEN***'
        ELSE value
    END as value,
    is_active
FROM app_config
WHERE key LIKE 'smtp.%'
ORDER BY key;

-- 2️⃣ Kiểm tra System Admin Config
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '2️⃣  SYSTEM ADMIN CONFIG' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    CASE
        WHEN COUNT(*) = 4 THEN '✅ ĐẦY ĐỦ 4 CONFIGS'
        WHEN COUNT(*) > 0 THEN '⚠️  THIẾU MỘT SỐ CONFIGS (' || COUNT(*) || '/4)'
        ELSE '❌ CHƯA CÓ SYSTEM ADMIN CONFIG'
    END as admin_status,
    COUNT(*) as total_configs
FROM app_config
WHERE key LIKE 'system.admin.%';

-- Chi tiết System Admin config
SELECT
    key,
    value,
    is_active
FROM app_config
WHERE key LIKE 'system.admin.%'
ORDER BY key;

-- 3️⃣ Kiểm tra Template TEMPLATE_ACCOUNT_ACTIVATION
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '3️⃣  TEMPLATE_ACCOUNT_ACTIVATION' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    CASE
        WHEN COUNT(*) > 0 THEN '✅ TEMPLATE TỒN TẠI'
        ELSE '❌ TEMPLATE KHÔNG TỒN TẠI'
    END as template_status,
    COUNT(*) as total_templates
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Chi tiết template
SELECT
    template_code,
    template_name,
    subject_template,
    is_active,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length,
    CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅' ELSE '❌' END as has_sender_name,
    CASE WHEN body_template_html LIKE '%{{supportEmail}}%' THEN '✅' ELSE '❌' END as has_support_email,
    CASE WHEN body_template_html LIKE '%{{supportPhone}}%' THEN '✅' ELSE '❌' END as has_support_phone,
    updated_at
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 4️⃣ Kiểm tra Email Config có active không
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '4️⃣  EMAIL CONFIGS (ACTIVE)' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    CASE
        WHEN COUNT(*) > 0 THEN '✅ CÓ EMAIL CONFIG ACTIVE'
        ELSE '❌ KHÔNG CÓ EMAIL CONFIG NÀO ACTIVE'
    END as email_config_status,
    COUNT(*) as total_active_configs
FROM email_configs
WHERE is_active = true;

-- Chi tiết email configs
SELECT
    id,
    config_name,
    email_method,
    smtp_host,
    smtp_port,
    smtp_from_email,
    smtp_from_name,
    is_active,
    updated_at
FROM email_configs
ORDER BY is_active DESC, updated_at DESC;

-- 5️⃣ Kiểm tra Email Logs gần nhất
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '5️⃣  EMAIL LOGS (5 GẦN NHẤT)' as check_title,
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
ORDER BY created_at DESC
LIMIT 5;

-- 6️⃣ Đếm email theo status
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '6️⃣  THỐNG KÊ EMAIL THEO STATUS' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    status,
    COUNT(*) as total_emails,
    MAX(created_at) as latest_email
FROM email_logs
GROUP BY status
ORDER BY total_emails DESC;

-- 7️⃣ Tóm tắt
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📋 TÓM TẮT' as summary_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    (SELECT COUNT(*) FROM app_config WHERE key LIKE 'smtp.%' AND is_active = true) as smtp_configs,
    (SELECT COUNT(*) FROM app_config WHERE key LIKE 'system.admin.%') as admin_configs,
    (SELECT COUNT(*) FROM email_templates WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION') as activation_template,
    (SELECT COUNT(*) FROM email_configs WHERE is_active = true) as active_email_configs,
    (SELECT COUNT(*) FROM email_logs WHERE status = 'SUCCESS') as successful_emails,
    (SELECT COUNT(*) FROM email_logs WHERE status IN ('FAILED', 'ERROR')) as failed_emails;
