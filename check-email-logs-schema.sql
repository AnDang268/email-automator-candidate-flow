-- Kiểm tra schema của bảng email_logs
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'email_logs'
ORDER BY ordinal_position;
