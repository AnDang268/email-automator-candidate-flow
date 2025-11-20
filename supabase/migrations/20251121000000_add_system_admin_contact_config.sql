-- Migration: Thêm thông tin System Administrator vào app_config
-- Purpose: Email kích hoạt tài khoản và các email hệ thống dùng thông tin System Admin

-- Thêm System Admin contact info vào app_config
INSERT INTO app_config (key, value, description, category, is_active)
VALUES
    (
        'system.admin.name',
        'System Administrator',
        'Tên của System Administrator - dùng cho chữ ký email hệ thống',
        'system',
        true
    ),
    (
        'system.admin.email',
        'andang0376435133@gmail.com',
        'Email của System Administrator - email gửi các thông báo hệ thống',
        'system',
        true
    ),
    (
        'system.admin.phone',
        '0919 534 349',
        'Số điện thoại System Administrator - hiển thị trong email hệ thống',
        'system',
        true
    ),
    (
        'system.admin.title',
        'System Administrator',
        'Chức danh của System Administrator',
        'system',
        true
    )
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Verify
SELECT
    '✅ SYSTEM ADMIN CONFIG' as status,
    key,
    value,
    description
FROM app_config
WHERE key LIKE 'system.admin.%'
ORDER BY key;
