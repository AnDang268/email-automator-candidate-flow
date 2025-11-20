-- Migration: Thêm thông tin System Administrator vào app_config
-- Purpose: Email kích hoạt tài khoản và các email hệ thống dùng thông tin System Admin

-- Thêm System Admin contact info vào app_config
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
    )
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Verify
SELECT
    '✅ SYSTEM ADMIN CONFIG' as status,
    config_key,
    config_value,
    description
FROM app_config
WHERE config_key LIKE 'system.admin.%'
ORDER BY config_key;
