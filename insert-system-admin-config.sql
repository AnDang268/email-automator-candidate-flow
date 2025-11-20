-- Script: INSERT thông tin System Administrator vào app_config
-- Chạy trực tiếp: psql $DATABASE_URL -f insert-system-admin-config.sql

-- Xóa config cũ nếu có (để tránh conflict)
DELETE FROM app_config WHERE config_key LIKE 'system.admin.%';

-- INSERT System Admin config mới
INSERT INTO app_config (config_key, config_value, description, config_category, is_public)
VALUES
    (
        'system.admin.name',
        'System Administrator',
        'Tên của System Administrator - dùng cho chữ ký email hệ thống',
        'system',
        false
    ),
    (
        'system.admin.email',
        'andang0376435133@gmail.com',
        'Email của System Administrator - email gửi các thông báo hệ thống',
        'system',
        false
    ),
    (
        'system.admin.phone',
        '0919 534 349',
        'Số điện thoại System Administrator - hiển thị trong email hệ thống',
        'system',
        false
    ),
    (
        'system.admin.title',
        'System Administrator',
        'Chức danh của System Administrator',
        'system',
        false
    );

-- Verify kết quả
SELECT
    '✅ ĐÃ THÊM SYSTEM ADMIN CONFIG' as result,
    COUNT(*) as total_configs
FROM app_config
WHERE config_key LIKE 'system.admin.%';

-- Hiển thị chi tiết
SELECT
    config_key,
    config_value,
    description,
    config_category,
    created_at
FROM app_config
WHERE config_key LIKE 'system.admin.%'
ORDER BY config_key;
