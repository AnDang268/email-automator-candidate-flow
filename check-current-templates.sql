-- Script: Kiểm tra template hiện tại trong database
-- Purpose: Xem cấu trúc footer/chữ ký thực tế để biết cần sửa gì

-- 1. Kiểm tra template activation
SELECT
    '=' as separator,
    '📧 TEMPLATE_ACCOUNT_ACTIVATION' as template_info,
    '=' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length,
    -- Show last 500 chars of body_template_html (footer area)
    RIGHT(body_template_html, 500) as html_footer,
    -- Show last 300 chars of body_template_text (footer area)
    RIGHT(body_template_text, 300) as text_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 2. Kiểm tra template interviewer
SELECT
    '=' as separator,
    '📧 TEMPLATE_INTERVIEWER_ASSIGNMENT' as template_info,
    '=' as separator2;

SELECT
    template_code,
    template_name,
    subject_template,
    LENGTH(body_template_html) as html_length,
    LENGTH(body_template_text) as text_length,
    -- Show last 500 chars of body_template_html (footer area)
    RIGHT(body_template_html, 500) as html_footer,
    -- Show last 300 chars of body_template_text (footer area)
    RIGHT(body_template_text, 300) as text_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- 3. List all templates có chứa "TEMPLATE_" trong template_code
SELECT
    '=' as separator,
    '📋 ALL TEMPLATES' as info,
    '=' as separator2;

SELECT
    template_code,
    template_name,
    is_active,
    updated_at
FROM email_templates
WHERE template_code LIKE '%TEMPLATE_%'
ORDER BY template_code;
