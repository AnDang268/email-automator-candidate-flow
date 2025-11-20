-- Kiểm tra chữ ký trong email activation template
SELECT
    template_code,
    template_name,
    CASE
        WHEN body_template LIKE '%Trân trọng%' THEN 'Có chữ ký'
        ELSE 'Không có chữ ký'
    END as has_signature,
    -- Extract chữ ký section (last 500 chars)
    RIGHT(body_template, 500) as signature_section
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
    AND is_active = true;
