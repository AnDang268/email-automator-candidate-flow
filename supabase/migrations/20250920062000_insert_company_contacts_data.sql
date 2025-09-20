-- ==========================================================================
-- INSERT COMPANY CONTACTS DATA - Dựa trên requirements và rules
-- ==========================================================================
-- Insert HR contact và company info để support dynamic email variables

-- Tạm thời bypass RLS để insert data
ALTER TABLE public.company_contacts DISABLE ROW LEVEL SECURITY;

-- Insert HR contact với đầy đủ company info fields
INSERT INTO public.company_contacts (
  employee_code, full_name, position_title, email, phone, department_id,
  can_be_hr_contact, can_be_interviewer, can_send_emails, is_active, sort_order,
  company_name, company_full_name, company_address, company_branch_address,
  company_tax_code, company_phone, company_email, company_website, company_logo_url
) VALUES (
  'HR001',
  'Trần Thúy Ngọc',
  'Trưởng bộ phận Hành chính - Nhân sự',
  'nhansu@kienthanhtin.com',
  '0919 534 349',
  2, -- HR Department
  true, -- can_be_hr_contact
  true, -- can_be_interviewer
  true, -- can_send_emails
  true, -- is_active
  1,    -- sort_order
  -- Company info fields
  'CÔNG TY TNHH KIÊN THÀNH TÍN',
  'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
  '30 Đường số 5, Phường Bình Phú, TP.HCM',
  '66 An Dương Vương, Phường An Lạc, TP.HCM',
  '0311814107',
  '(028) 3751 9135',
  'nhansu@kienthanhtin.com',
  'kienthanhtin.com',
  '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'
)
ON CONFLICT (employee_code) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position_title = EXCLUDED.position_title,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  can_be_hr_contact = EXCLUDED.can_be_hr_contact,
  can_be_interviewer = EXCLUDED.can_be_interviewer,
  can_send_emails = EXCLUDED.can_send_emails,
  is_active = EXCLUDED.is_active,
  company_name = EXCLUDED.company_name,
  company_full_name = EXCLUDED.company_full_name,
  company_address = EXCLUDED.company_address,
  company_branch_address = EXCLUDED.company_branch_address,
  company_tax_code = EXCLUDED.company_tax_code,
  company_phone = EXCLUDED.company_phone,
  company_email = EXCLUDED.company_email,
  company_website = EXCLUDED.company_website,
  company_logo_url = EXCLUDED.company_logo_url;

-- Insert thêm IT contact để có choice
INSERT INTO public.company_contacts (
  employee_code, full_name, position_title, email, phone, department_id,
  can_be_hr_contact, can_be_interviewer, can_send_emails, is_active, sort_order,
  company_name, company_full_name, company_address, company_branch_address,
  company_tax_code, company_phone, company_email, company_website, company_logo_url
) VALUES (
  'IT001',
  'Đặng Hoàng Ân',
  'Trưởng phòng IT',
  'it@kienthanhtin.com',
  '0376 435 133',
  1, -- IT Department
  false, -- can_be_hr_contact
  true,  -- can_be_interviewer
  true,  -- can_send_emails
  true,  -- is_active
  2,     -- sort_order
  -- Company info fields (same for all employees)
  'CÔNG TY TNHH KIÊN THÀNH TÍN',
  'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
  '30 Đường số 5, Phường Bình Phú, TP.HCM',
  '66 An Dương Vương, Phường An Lạc, TP.HCM',
  '0311814107',
  '(028) 3751 9135',
  'nhansu@kienthanhtin.com',
  'kienthanhtin.com',
  '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'
)
ON CONFLICT (employee_code) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position_title = EXCLUDED.position_title,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  can_be_hr_contact = EXCLUDED.can_be_hr_contact,
  can_be_interviewer = EXCLUDED.can_be_interviewer,
  can_send_emails = EXCLUDED.can_send_emails,
  is_active = EXCLUDED.is_active;

-- Re-enable RLS
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;

-- Grant permissions
GRANT SELECT ON public.company_contacts TO authenticated;
GRANT SELECT ON public.company_contacts TO anon;

-- Create RLS policy for read access
CREATE POLICY "Allow read access to active company contacts"
ON public.company_contacts FOR SELECT
USING (is_active = true);