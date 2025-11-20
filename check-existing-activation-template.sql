-- Kiểm tra tất cả templates có tên "Kích hoạt tài khoản"
SELECT
    template_code,
    template_name,
    is_active,
    created_at
FROM email_templates
WHERE template_name LIKE '%Kích hoạt%'
   OR template_code LIKE '%ACTIVATION%'
ORDER BY created_at DESC;
