-- Script: Debug xem email vừa gửi dùng template nào
-- Purpose: Tìm hiểu tại sao email có nội dung sai

-- 1. Xem 5 email logs gần nhất
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📧 5 EMAIL GẦN NHẤT' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_used,
    status,
    LEFT(email_body, 200) as email_preview,
    template_variables_complete,
    created_at
FROM email_logs
ORDER BY created_at DESC
LIMIT 5;

-- 2. Tìm email có nội dung "Email từ Hệ thống HR"
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 EMAIL CÓ CHỨA "Email từ Hệ thống HR"' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    id,
    recipient_email,
    subject,
    template_used,
    status,
    email_body,
    created_at
FROM email_logs
WHERE email_body LIKE '%Email từ Hệ thống HR%'
ORDER BY created_at DESC
LIMIT 3;

-- 3. Kiểm tra có template nào có nội dung "Email từ Hệ thống HR" không
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 TEMPLATE CÓ CHỨA "Email từ Hệ thống HR"' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    CASE
        WHEN body_template LIKE '%Email từ Hệ thống HR%' THEN '✅ body_template'
        WHEN body_template_html LIKE '%Email từ Hệ thống HR%' THEN '✅ body_template_html'
        WHEN body_template_text LIKE '%Email từ Hệ thống HR%' THEN '✅ body_template_text'
        ELSE '❌ KHÔNG CÓ'
    END as found_in,
    LEFT(COALESCE(body_template_html, body_template_text, body_template), 300) as preview
FROM email_templates
WHERE body_template LIKE '%Email từ Hệ thống HR%'
   OR body_template_html LIKE '%Email từ Hệ thống HR%'
   OR body_template_text LIKE '%Email từ Hệ thống HR%';

-- 4. Tìm template có số điện thoại fake "0123456789"
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 TEMPLATE CÓ SỐ ĐIỆN THOẠI FAKE "0123456789"' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    CASE
        WHEN body_template LIKE '%0123456789%' THEN '❌ body_template'
        WHEN body_template_html LIKE '%0123456789%' THEN '❌ body_template_html'
        WHEN body_template_text LIKE '%0123456789%' THEN '❌ body_template_text'
        ELSE '✅ KHÔNG CÓ'
    END as has_fake_phone
FROM email_templates
WHERE body_template LIKE '%0123456789%'
   OR body_template_html LIKE '%0123456789%'
   OR body_template_text LIKE '%0123456789%';
