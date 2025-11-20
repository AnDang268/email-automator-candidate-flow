-- Script: DEBUG - Xem footer/chữ ký thực tế của template
-- Purpose: Kiểm tra footer hiện tại để biết phải REPLACE text nào

-- 1. TEMPLATE_ACCOUNT_ACTIVATION - Xem footer hiện tại
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📧 TEMPLATE_ACCOUNT_ACTIVATION' as template_name,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

-- Hiển thị 800 ký tự cuối của body_template_html (phần footer)
SELECT
    template_code,
    template_name,
    '--- LAST 800 CHARS OF HTML BODY (FOOTER AREA) ---' as section,
    RIGHT(body_template_html, 800) as html_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- Hiển thị 500 ký tự cuối của body_template_text (phần footer)
SELECT
    template_code,
    template_name,
    '--- LAST 500 CHARS OF TEXT BODY (FOOTER AREA) ---' as section,
    RIGHT(body_template_text, 500) as text_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';

-- 2. TEMPLATE_INTERVIEWER_ASSIGNMENT - Xem footer hiện tại
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '📧 TEMPLATE_INTERVIEWER_ASSIGNMENT' as template_name,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

-- Hiển thị 800 ký tự cuối của body_template_html (phần footer)
SELECT
    template_code,
    template_name,
    '--- LAST 800 CHARS OF HTML BODY (FOOTER AREA) ---' as section,
    RIGHT(body_template_html, 800) as html_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- Hiển thị 500 ký tự cuối của body_template_text (phần footer)
SELECT
    template_code,
    template_name,
    '--- LAST 500 CHARS OF TEXT BODY (FOOTER AREA) ---' as section,
    RIGHT(body_template_text, 500) as text_footer
FROM email_templates
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT';

-- 3. Kiểm tra template có các biến {{senderName}}, {{supportPhone}} chưa
SELECT
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator,
    '🔍 KIỂM TRA BIẾN ĐÃ CÓ TRONG TEMPLATE CHƯA' as check_title,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator2;

SELECT
    template_code,
    template_name,
    CASE WHEN body_template_html LIKE '%{{senderName}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_sender_name,
    CASE WHEN body_template_html LIKE '%{{senderEmail}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_sender_email,
    CASE WHEN body_template_html LIKE '%{{senderPhone}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_sender_phone,
    CASE WHEN body_template_html LIKE '%{{senderTitle}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_sender_title,
    CASE WHEN body_template_html LIKE '%{{supportPhone}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_support_phone,
    CASE WHEN body_template_html LIKE '%{{supportEmail}}%' THEN '✅ CÓ' ELSE '❌ CHƯA CÓ' END as has_support_email
FROM email_templates
WHERE template_code IN ('TEMPLATE_ACCOUNT_ACTIVATION', 'TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION')
ORDER BY template_code;
