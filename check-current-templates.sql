-- Script: Kiểm tra template hiện tại trong database
-- Purpose: Xem cấu trúc footer/chữ ký thực tế để biết cần sửa gì

-- 1. Kiểm tra template activation
SELECT
    '=' as separator,
    '📧 TEMPLATE_ACCOUNT_ACTIVATION' as template_info,
    '=' as separator2;

SELECT
    code,
    name,
    subject,
    LENGTH("htmlContent") as html_length,
    LENGTH("textContent") as text_length,
    -- Show last 500 chars of htmlContent (footer area)
    RIGHT("htmlContent", 500) as html_footer,
    -- Show last 300 chars of textContent (footer area)
    RIGHT("textContent", 300) as text_footer
FROM email_templates
WHERE code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 2. Kiểm tra template interviewer
SELECT
    '=' as separator,
    '📧 TEMPLATE_INTERVIEWER_ASSIGNMENT' as template_info,
    '=' as separator2;

SELECT
    code,
    name,
    subject,
    LENGTH("htmlContent") as html_length,
    LENGTH("textContent") as text_length,
    -- Show last 500 chars of htmlContent (footer area)
    RIGHT("htmlContent", 500) as html_footer,
    -- Show last 300 chars of textContent (footer area)
    RIGHT("textContent", 300) as text_footer
FROM email_templates
WHERE code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- 3. List all templates có chứa "TEMPLATE_" trong code
SELECT
    '=' as separator,
    '📋 ALL TEMPLATES' as info,
    '=' as separator2;

SELECT
    code,
    name,
    category,
    "isActive",
    updated_at
FROM email_templates
WHERE code LIKE '%TEMPLATE_%'
ORDER BY code;
