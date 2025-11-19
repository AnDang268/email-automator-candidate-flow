-- ============================================================
-- Script kiểm tra cấu trúc bảng email_templates
-- Chạy script này để xem column names thực tế
-- ============================================================

-- 1. Liệt kê tất cả columns của bảng email_templates
SELECT
    '1. COLUMNS IN email_templates' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'email_templates'
ORDER BY ordinal_position;

-- 2. Kiểm tra bảng có tồn tại không
SELECT
    '2. TABLE EXISTS CHECK' as check_type,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = 'email_templates'
        ) THEN '✅ Bảng email_templates tồn tại'
        ELSE '❌ Bảng email_templates KHÔNG tồn tại'
    END as status;

-- 3. Đếm số templates (nếu bảng tồn tại)
-- Chạy thủ công query sau khi biết tên column:
-- SELECT COUNT(*) as total_templates FROM email_templates;

-- 4. Xem 3 templates đầu tiên (nếu bảng tồn tại)
-- Chạy thủ công sau khi biết column names:
-- SELECT * FROM email_templates LIMIT 3;

-- ============================================================
-- HƯỚNG DẪN:
-- 1. Chạy query trên để xem danh sách columns
-- 2. Note lại tên columns thực tế
-- 3. Sau đó có thể chạy:
--    SELECT * FROM email_templates
--    WHERE <column_name_thực_tế> LIKE '%ACTIVATION%'
-- ============================================================
