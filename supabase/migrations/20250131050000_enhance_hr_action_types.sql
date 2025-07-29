-- Add enhanced hr_action_types for comprehensive tracking
-- This migration adds more action types for better audit trail

INSERT INTO public.hr_action_types (code, label, description, sort_order, is_active) VALUES
-- Candidate changes
('CANDIDATE_UPDATED', 'Cập nhật thông tin ứng viên', 'Thông tin ứng viên được cập nhật', 11, true),
('CANDIDATE_PROFILE_UPDATED', 'Cập nhật hồ sơ ứng viên', 'Hồ sơ chi tiết ứng viên được cập nhật', 12, true),

-- Interview related
('INTERVIEW_LOCATION_CHANGED', 'Thay đổi địa điểm phỏng vấn', 'Địa điểm phỏng vấn được thay đổi', 13, true),
('INTERVIEWER_CHANGED', 'Thay đổi người phỏng vấn', 'Người phỏng vấn được thay đổi', 14, true),
('INTERVIEW_TYPE_CHANGED', 'Thay đổi loại phỏng vấn', 'Loại phỏng vấn được thay đổi', 15, true),

-- HR process
('HR_HANDLER_ASSIGNED', 'Phân công HR phụ trách', 'HR được phân công phụ trách ứng viên', 16, true),
('PRIORITY_CHANGED', 'Thay đổi độ ưu tiên', 'Độ ưu tiên ứng viên được thay đổi', 17, true),
('SALARY_OFFER_UPDATED', 'Cập nhật mức lương đề xuất', 'Mức lương đề xuất được cập nhật', 18, true),
('START_DATE_SET', 'Thiết lập ngày bắt đầu làm việc', 'Ngày bắt đầu làm việc được thiết lập', 19, true),

-- General updates
('NOTES_UPDATED', 'Cập nhật ghi chú', 'Ghi chú ứng viên được cập nhật', 20, true),
('DEPARTMENT_CHANGED', 'Thay đổi phòng ban', 'Phòng ban tuyển dụng được thay đổi', 21, true),
('POSITION_CHANGED', 'Thay đổi vị trí tuyển dụng', 'Vị trí tuyển dụng được thay đổi', 22, true)

ON CONFLICT (code) DO NOTHING;

-- Update existing action types for better descriptions  
UPDATE public.hr_action_types 
SET description = 'Tạo hồ sơ ứng tuyển mới trong hệ thống'
WHERE code = 'APPLICATION_CREATED';

UPDATE public.hr_action_types 
SET description = 'Thay đổi trạng thái xử lý ứng viên (PENDING → INTERVIEW → ACCEPT/REJECT)'
WHERE code = 'STATUS_CHANGE';

-- Add comment to track this migration
COMMENT ON TABLE public.hr_action_types IS 'Enhanced HR action types for comprehensive audit trail - updated 2025-01-31';