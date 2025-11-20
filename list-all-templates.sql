-- Liệt kê TẤT CẢ templates trong database
SELECT
    template_code,
    template_name,
    is_active,
    category,
    created_at,
    LENGTH(template_name) as name_length,
    LENGTH(template_code) as code_length
FROM email_templates
ORDER BY created_at DESC;

-- Đếm số lượng templates
SELECT COUNT(*) as total_templates FROM email_templates;

-- Kiểm tra exact match
SELECT
    template_code,
    template_name,
    is_active
FROM email_templates
WHERE template_name = 'Kích hoạt tài khoản';
