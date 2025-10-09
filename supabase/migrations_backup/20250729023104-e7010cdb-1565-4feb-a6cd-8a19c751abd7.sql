-- Add missing hr_action_types for the system
INSERT INTO public.hr_action_types (code, label, description, sort_order, is_active) VALUES
('APPLICATION_CREATED', 'Tạo hồ sơ ứng tuyển', 'Hồ sơ ứng tuyển được tạo mới', 2, true),
('EMAIL_STATUS_CHANGE', 'Thay đổi trạng thái email', 'Thay đổi trạng thái gửi email cho ứng viên', 3, true)
ON CONFLICT (code) DO NOTHING;