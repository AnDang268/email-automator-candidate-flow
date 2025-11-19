-- Fallback solution: Add missing security action types to hr_action_types
-- This ensures the foreign key constraint is satisfied even if log_security_event
-- continues to use hr_actions table

-- Insert missing security-related action types
INSERT INTO public.hr_action_types (code, label, description, is_active, sort_order)
VALUES
    ('SECURITY_USER_STATUS_CHANGE', 'Thay đổi trạng thái người dùng', 'Khóa/mở khóa tài khoản người dùng', true, 100),
    ('SECURITY_ROLE_CHANGE', 'Thay đổi quyền người dùng', 'Thay đổi vai trò/quyền hạn của người dùng', true, 101),
    ('SECURITY_USER_LOCK', 'Khóa người dùng', 'Khóa tài khoản người dùng', true, 102),
    ('SECURITY_USER_UNLOCK', 'Mở khóa người dùng', 'Mở khóa tài khoản người dùng', true, 103),
    ('SECURITY_USER_DELETE', 'Xóa người dùng', 'Xóa tài khoản người dùng', true, 104),
    ('USER_STATUS_CHANGE', 'Thay đổi trạng thái', 'Thay đổi trạng thái hoạt động của người dùng', true, 105),
    ('ROLE_CHANGE', 'Thay đổi vai trò', 'Thay đổi vai trò của người dùng trong hệ thống', true, 106)
ON CONFLICT (code) DO UPDATE SET
    label = EXCLUDED.label,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Add comment
COMMENT ON TABLE public.hr_action_types IS
'Lookup table for HR action types. Includes both candidate-related actions and user management security actions.';
