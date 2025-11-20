-- Script: Kiểm tra template activation sử dụng cột nào
-- Purpose: Debug tại sao email không gửi được

SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 TEMPLATE_ACCOUNT_ACTIVATION - Kiểm tra cột' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    is_active,
    CASE
        WHEN body_template IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template) || ' chars)'
        ELSE '❌ KHÔNG CÓ'
    END as has_body_template,
    CASE
        WHEN body_template_html IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_html) || ' chars)'
        ELSE '❌ KHÔNG CÓ'
    END as has_body_template_html,
    CASE
        WHEN body_template_text IS NOT NULL THEN '✅ CÓ (' || LENGTH(body_template_text) || ' chars)'
        ELSE '❌ KHÔNG CÓ'
    END as has_body_template_text,
    updated_at
FROM email_templates
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_FORGOT_PASSWORD', 'TEMPLATE_PASSWORD_RESET');

-- Kiểm tra các template khác để so sánh
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📊 SO SÁNH VỚI CÁC TEMPLATE KHÁC' as title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    CASE WHEN body_template IS NOT NULL THEN '✅' ELSE '❌' END as old_column,
    CASE WHEN body_template_html IS NOT NULL THEN '✅' ELSE '❌' END as html_column,
    CASE WHEN body_template_text IS NOT NULL THEN '✅' ELSE '❌' END as text_column
FROM email_templates
ORDER BY template_code;
