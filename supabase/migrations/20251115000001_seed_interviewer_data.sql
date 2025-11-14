-- Migration: Ensure sample interviewers exist in company_contacts
-- Purpose: Populate company_contacts with sample interviewers for testing routing templates

-- Update existing contacts to be interviewers if they have is_interviewer = true
UPDATE company_contacts
SET can_be_interviewer = true
WHERE is_interviewer = true AND can_be_interviewer = false;

-- Insert sample interviewers if table is empty or has no interviewers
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
)
SELECT * FROM (VALUES
  ('Nguyễn Văn A - HR Manager', 'hr.manager@company.com', '0901234567', 'EMP001', 'HR_MGR', 'HR Manager', 'Human Resources', true, true),
  ('Trần Thị B - Tech Lead', 'tech.lead@company.com', '0987654321', 'EMP002', 'TECH_LEAD', 'Technical Lead', 'Engineering', true, true),
  ('Lê Văn C - Project Manager', 'pm@company.com', '0912345678', 'EMP003', 'PM', 'Project Manager', 'Product', true, true),
  ('Phạm Thị D - Senior Developer', 'senior.dev@company.com', '0976543210', 'EMP004', 'SR_DEV', 'Senior Developer', 'Engineering', true, true),
  ('Hoàng Văn E - Marketing Manager', 'mkt.manager@company.com', '0965432109', 'EMP005', 'MKT_MGR', 'Marketing Manager', 'Marketing', true, true),
  ('Vũ Thị F - HR Director', 'hr.director@company.com', '0954321098', 'EMP006', 'HR_DIR', 'HR Director', 'Human Resources', true, true)
) AS sample_data(full_name, email, phone, employee_code, position_code, position_title, department, can_be_interviewer, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM company_contacts WHERE email = sample_data.email
)
ON CONFLICT (email) DO UPDATE SET
  can_be_interviewer = true,
  is_active = true;

-- Try to link to departments if they exist
DO $$
DECLARE
  dept_record RECORD;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
    FOR dept_record IN
      SELECT DISTINCT department FROM company_contacts WHERE department IS NOT NULL AND department_id IS NULL
    LOOP
      UPDATE company_contacts cc
      SET department_id = d.id
      FROM departments d
      WHERE cc.department = dept_record.department
        AND d.name ILIKE '%' || dept_record.department || '%'
        AND cc.department_id IS NULL;
    END LOOP;
  END IF;
END $$;

-- Display summary
DO $$
DECLARE
  total_count INTEGER;
  interviewer_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_count FROM company_contacts;
  SELECT COUNT(*) INTO interviewer_count FROM company_contacts WHERE can_be_interviewer = true;

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE 'Company Contacts Summary:';
  RAISE NOTICE '  - Total contacts: %', total_count;
  RAISE NOTICE '  - Can be interviewer: %', interviewer_count;
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;
