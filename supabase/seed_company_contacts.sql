-- Seed data for company_contacts table
-- This script populates the company_contacts table with sample interviewers

-- Insert sample company contacts with interviewers
INSERT INTO public.company_contacts (
  employee_code,
  full_name,
  position_title,
  position_code,
  email,
  phone,
  extension,
  department_id,
  can_be_hr_contact,
  can_be_interviewer,
  can_send_emails,
  is_active,
  sort_order
) VALUES
  -- HR Team
  ('HR001', 'Trần Thùy Ngọc', 'Nhân viên Nhân sự hành chính', 'HR_ADMIN', 'ngoc.tran@kienthanhtin.com', '0919 534 349', '101', 2, true, true, true, true, 1),
  ('HR002', 'Nguyễn Văn An', 'Trưởng phòng Nhân sự', 'HR_MANAGER', 'an.nguyen@kienthanhtin.com', '0901 234 567', '102', 2, true, true, true, true, 2),

  -- Technical Team
  ('TECH001', 'Lê Minh Tuấn', 'Technical Lead', 'TECH_LEAD', 'tuan.le@kienthanhtin.com', '0912 345 678', '201', 1, false, true, true, true, 3),
  ('TECH002', 'Phạm Thị Hương', 'Senior Developer', 'SR_DEV', 'huong.pham@kienthanhtin.com', '0923 456 789', '202', 1, false, true, true, true, 4),
  ('TECH003', 'Hoàng Văn Nam', 'Senior Developer', 'SR_DEV', 'nam.hoang@kienthanhtin.com', '0934 567 890', '203', 1, false, true, true, true, 5),

  -- Management
  ('MGR001', 'Nguyễn Thị Mai', 'Giám đốc Kỹ thuật', 'CTO', 'mai.nguyen@kienthanhtin.com', '0945 678 901', '301', 1, false, true, true, true, 6),
  ('MGR002', 'Trần Văn Bình', 'Giám đốc Nhân sự', 'HR_DIRECTOR', 'binh.tran@kienthanhtin.com', '0956 789 012', '302', 2, true, true, true, true, 7),

  -- Other staff (not interviewers)
  ('STAFF001', 'Lý Thị Lan', 'Nhân viên văn phòng', 'STAFF', 'lan.ly@kienthanhtin.com', '0967 890 123', '401', 2, false, false, false, true, 8),
  ('STAFF002', 'Đặng Văn Hải', 'Kế toán', 'ACCOUNTANT', 'hai.dang@kienthanhtin.com', '0978 901 234', '402', 3, false, false, false, true, 9)
ON CONFLICT (employee_code)
DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position_title = EXCLUDED.position_title,
  position_code = EXCLUDED.position_code,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  extension = EXCLUDED.extension,
  department_id = EXCLUDED.department_id,
  can_be_hr_contact = EXCLUDED.can_be_hr_contact,
  can_be_interviewer = EXCLUDED.can_be_interviewer,
  can_send_emails = EXCLUDED.can_send_emails,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

-- Verify the data
SELECT
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE can_be_interviewer = true) as total_interviewers,
  COUNT(*) FILTER (WHERE can_be_hr_contact = true) as total_hr_contacts
FROM public.company_contacts;

-- Show all interviewers
SELECT
  employee_code,
  full_name,
  position_title,
  email,
  can_be_interviewer,
  is_active
FROM public.company_contacts
WHERE can_be_interviewer = true
ORDER BY sort_order, full_name;
