-- Script: Kiểm tra cấu trúc bảng app_config và email_templates
-- Purpose: Xem đúng tên cột để fix SQL scripts

-- 1. Cấu trúc bảng app_config
SELECT
    '========================================' as separator,
    '📊 APP_CONFIG TABLE STRUCTURE' as info,
    '========================================' as separator2;

SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'app_config'
ORDER BY ordinal_position;

-- 2. Sample data từ app_config
SELECT
    '========================================' as separator,
    '📋 APP_CONFIG SAMPLE DATA' as info,
    '========================================' as separator2;

SELECT *
FROM app_config
LIMIT 5;

-- 3. Cấu trúc bảng email_templates
SELECT
    '========================================' as separator,
    '📊 EMAIL_TEMPLATES TABLE STRUCTURE' as info,
    '========================================' as separator2;

SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'email_templates'
ORDER BY ordinal_position;

-- 4. Sample data từ email_templates (chỉ lấy metadata, không lấy content)
SELECT
    '========================================' as separator,
    '📋 EMAIL_TEMPLATES SAMPLE DATA' as info,
    '========================================' as separator2;

SELECT
    id,
    template_code,
    template_name,
    subject_template,
    is_active,
    created_at,
    updated_at
FROM email_templates
WHERE template_code LIKE '%TEMPLATE_%'
LIMIT 5;
