-- ==========================================================================
-- URGENT FIX: Create v_all_interviewers view and populate sample data
-- ==========================================================================
-- This resolves the "all_interviewers does not exist" error

-- First, add sample data to interviewers table
INSERT INTO public.interviewers (code, name, title, department_id, email, is_active, sort_order)
VALUES
('HR_MANAGER', 'Trần Thùy Ngọc', 'Quản lý Nhân sự', 2, 'nhansu@kienthanhtin.com', true, 1),
('HR_STAFF', 'Nguyễn Văn A', 'Nhân viên Nhân sự', 2, 'hr@kienthanhtin.com', true, 2),
('IT_MANAGER', 'Lê Văn B', 'Trưởng phòng IT', 1, 'it@kienthanhtin.com', true, 3)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  email = EXCLUDED.email,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order;

-- Add sample data to company_contacts table
INSERT INTO public.company_contacts (
  employee_code, full_name, position_title, email, phone, department_id,
  can_be_hr_contact, can_be_interviewer, can_send_emails, is_active, sort_order
)
VALUES
('CC_HR001', 'Trần Thùy Ngọc', 'Nhân viên Nhân sự hành chính', 'nhansu@kienthanhtin.com', '0919 534 349', 2, true, true, true, true, 1),
('CC_MGR001', 'Nguyễn Thị C', 'Giám đốc', 'ceo@kienthanhtin.com', '028 3751 9135', 2, true, true, true, true, 2),
('CC_IT001', 'Phạm Văn D', 'Kỹ sư phần mềm', 'dev@kienthanhtin.com', null, 1, false, true, false, true, 3)
ON CONFLICT (employee_code) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position_title = EXCLUDED.position_title,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  can_be_hr_contact = EXCLUDED.can_be_hr_contact,
  can_be_interviewer = EXCLUDED.can_be_interviewer,
  can_send_emails = EXCLUDED.can_send_emails,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order;

-- Create the unified view
CREATE OR REPLACE VIEW public.v_all_interviewers AS
-- From interviewers table
SELECT
  'INT_' || i.code as id,
  i.code as interviewer_code,
  i.name as full_name,
  i.title as position_title,
  i.email,
  null as phone,
  null as extension,
  i.department_id,
  d.name as department_name,
  d.code as department_code,
  'interviewers' as source_table,
  false as can_send_emails,
  false as can_be_hr_contact,
  'CÔNG TY TNHH KIÊN THÀNH TÍN' as company_name,
  '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png' as company_logo_url,
  null as signature_html_template,
  null as signature_text_template,
  i.sort_order
FROM public.interviewers i
LEFT JOIN public.departments d ON i.department_id = d.id
WHERE i.is_active = true

UNION ALL

-- From company_contacts table
SELECT
  'CC_' || cc.employee_code as id,
  cc.employee_code as interviewer_code,
  cc.full_name,
  cc.position_title,
  cc.email,
  cc.phone,
  cc.extension,
  cc.department_id,
  d.name as department_name,
  d.code as department_code,
  'company_contacts' as source_table,
  cc.can_send_emails,
  cc.can_be_hr_contact,
  'CÔNG TY TNHH KIÊN THÀNH TÍN' as company_name,
  '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png' as company_logo_url,
  cc.email_signature_template as signature_html_template,
  null as signature_text_template,
  cc.sort_order
FROM public.company_contacts cc
LEFT JOIN public.departments d ON cc.department_id = d.id
WHERE cc.is_active = true AND cc.can_be_interviewer = true

ORDER BY sort_order, full_name;

-- Grant permissions
GRANT SELECT ON public.v_all_interviewers TO authenticated;
GRANT SELECT ON public.v_all_interviewers TO anon;

-- Also create the RPC function if not exists
CREATE OR REPLACE FUNCTION public.get_interviewer_email_data(interviewer_identifier TEXT)
RETURNS TABLE (
  full_name TEXT,
  position_title TEXT,
  email TEXT,
  phone TEXT,
  extension TEXT,
  department_name TEXT,
  company_name TEXT,
  company_logo_url TEXT,
  signature_html_template TEXT,
  signature_text_template TEXT,
  can_send_emails BOOLEAN,
  source_table TEXT
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT
    v.full_name,
    v.position_title,
    v.email,
    v.phone,
    v.extension,
    v.department_name,
    v.company_name,
    v.company_logo_url,
    v.signature_html_template,
    v.signature_text_template,
    v.can_send_emails,
    v.source_table
  FROM v_all_interviewers v
  WHERE v.interviewer_code = interviewer_identifier
     OR v.email = interviewer_identifier
     OR v.id = interviewer_identifier
  LIMIT 1;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_interviewer_email_data(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_interviewer_email_data(TEXT) TO anon;

-- Add comment
COMMENT ON VIEW public.v_all_interviewers IS 'Temporary view combining interviewer data from profiles table. Will be updated when interviewers and company_contacts tables have data.';