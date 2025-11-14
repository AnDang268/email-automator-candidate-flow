-- Quick fix: Ensure interviewers exist in company_contacts
-- Run this directly in Supabase SQL Editor

-- Step 1: Update existing contacts
UPDATE company_contacts
SET can_be_interviewer = true
WHERE is_interviewer = true;

-- Step 2: Insert sample interviewers
INSERT INTO company_contacts (
  full_name,
  email,
  phone,
  employee_code,
  position_code,
  position_title,
  department,
  can_be_interviewer,
  is_active
) VALUES
  ('Nguyễn Văn A - HR Manager', 'hr.manager@company.com', '0901234567', 'EMP001', 'HR_MGR', 'HR Manager', 'Human Resources', true, true),
  ('Trần Thị B - Tech Lead', 'tech.lead@company.com', '0987654321', 'EMP002', 'TECH_LEAD', 'Technical Lead', 'Engineering', true, true),
  ('Lê Văn C - Project Manager', 'pm@company.com', '0912345678', 'EMP003', 'PM', 'Project Manager', 'Product', true, true),
  ('Phạm Thị D - Senior Developer', 'senior.dev@company.com', '0976543210', 'EMP004', 'SR_DEV', 'Senior Developer', 'Engineering', true, true),
  ('Hoàng Văn E - Marketing Manager', 'mkt.manager@company.com', '0965432109', 'EMP005', 'MKT_MGR', 'Marketing Manager', 'Marketing', true, true),
  ('Vũ Thị F - HR Director', 'hr.director@company.com', '0954321098', 'EMP006', 'HR_DIR', 'HR Director', 'Human Resources', true, true)
ON CONFLICT (email) DO UPDATE SET
  can_be_interviewer = true,
  is_active = true;

-- Step 3: Verify
SELECT
  full_name,
  email,
  position_title,
  department,
  can_be_interviewer,
  is_active
FROM company_contacts
WHERE can_be_interviewer = true
ORDER BY full_name;
