-- ==========================================================================
-- ADD COMPANY SIGNATURE FIELDS TO COMPANY_CONTACTS TABLE
-- ==========================================================================

-- Add company info and signature fields
ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_name TEXT DEFAULT 'CÔNG TY TNHH KIÊN THÀNH TÍN',
ADD COLUMN IF NOT EXISTS company_full_name TEXT DEFAULT 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
ADD COLUMN IF NOT EXISTS company_address TEXT DEFAULT '30 Đường số 5, Phường Bình Phú, TP.HCM',
ADD COLUMN IF NOT EXISTS company_branch_address TEXT DEFAULT '66 An Dương Vương, Phường An Lạc, TP.HCM',
ADD COLUMN IF NOT EXISTS company_tax_code TEXT DEFAULT '0311814107',
ADD COLUMN IF NOT EXISTS company_phone TEXT DEFAULT '(028) 3751 9135',
ADD COLUMN IF NOT EXISTS company_email TEXT DEFAULT 'nhansu@kienthanhtin.com',
ADD COLUMN IF NOT EXISTS company_website TEXT DEFAULT 'kienthanhtin.com',
ADD COLUMN IF NOT EXISTS company_logo_url TEXT DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png';

-- Create enhanced email signature template with company info
ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS signature_html_template TEXT,
ADD COLUMN IF NOT EXISTS signature_text_template TEXT;

-- Update existing records with proper signature templates
UPDATE public.company_contacts
SET
  signature_html_template = CASE
    WHEN employee_code = 'HR001' THEN
      '<table style="font-family: Arial, sans-serif; font-size: 14px; color: #000;">
        <tr>
          <td style="padding-right: 20px; vertical-align: top;">
            <img src="' || company_logo_url || '" alt="' || company_name || '" style="max-width: 100px; height: auto;">
          </td>
          <td style="vertical-align: top;">
            <div style="margin-bottom: 5px;"><strong>' || full_name || '</strong></div>
            <div style="margin-bottom: 3px;">' || position_title || '</div>
            <div style="margin-bottom: 3px;"><strong>' || company_name || '</strong></div>
            <div style="margin-bottom: 3px;">Địa chỉ: ' || company_address || '</div>
            <div style="margin-bottom: 3px;">Chi nhánh: ' || company_branch_address || '</div>
            <div style="margin-bottom: 3px;">MST: ' || company_tax_code || '</div>
            <div style="margin-bottom: 3px;">ĐT: ' || company_phone || (CASE WHEN extension IS NOT NULL THEN ' - ' || extension ELSE '' END) || '</div>
            <div style="margin-bottom: 3px;">Email: ' || email || '</div>
            <div>Website: ' || company_website || '</div>
          </td>
        </tr>
      </table>'
    ELSE
      '<table style="font-family: Arial, sans-serif; font-size: 14px; color: #000;">
        <tr>
          <td style="padding-right: 20px; vertical-align: top;">
            <img src="' || company_logo_url || '" alt="' || company_name || '" style="max-width: 100px; height: auto;">
          </td>
          <td style="vertical-align: top;">
            <div style="margin-bottom: 5px;"><strong>' || full_name || '</strong></div>
            <div style="margin-bottom: 3px;">' || position_title || '</div>
            <div style="margin-bottom: 3px;"><strong>' || company_name || '</strong></div>
            <div style="margin-bottom: 3px;">ĐT: ' || company_phone || (CASE WHEN extension IS NOT NULL THEN ' - ' || extension ELSE '' END) || '</div>
            <div style="margin-bottom: 3px;">Email: ' || email || '</div>
            <div>Website: ' || company_website || '</div>
          </td>
        </tr>
      </table>'
  END,
  signature_text_template = full_name || char(10) ||
                           position_title || char(10) ||
                           company_name || char(10) ||
                           'ĐT: ' || company_phone || (CASE WHEN extension IS NOT NULL THEN ' - ' || extension ELSE '' END) || char(10) ||
                           'Email: ' || email || char(10) ||
                           'Website: ' || company_website
WHERE email_signature_template IS NULL OR email_signature_template = '';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_company_contacts_signature ON public.company_contacts(employee_code, can_send_emails) WHERE can_send_emails = true;

-- ==========================================================================
-- CREATE COMBINED INTERVIEWERS VIEW
-- ==========================================================================

-- Create view that combines both interviewers table and company_contacts
CREATE OR REPLACE VIEW public.v_all_interviewers AS
-- From interviewers table
SELECT
  'INT_' || i.code as id,
  i.code as interviewer_code,
  i.name as full_name,
  i.title as position_title,
  i.email,
  NULL as phone,
  NULL as extension,
  i.department_id,
  d.name as department_name,
  d.code as department_code,
  'interviewers' as source_table,
  i.is_active,
  i.sort_order,
  NULL::TEXT as company_name,
  NULL::TEXT as company_logo_url,
  NULL::TEXT as signature_html_template,
  NULL::TEXT as signature_text_template,
  false as can_send_emails,
  false as can_be_hr_contact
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
  cc.is_active,
  cc.sort_order,
  cc.company_name,
  cc.company_logo_url,
  cc.signature_html_template,
  cc.signature_text_template,
  cc.can_send_emails,
  cc.can_be_hr_contact
FROM public.company_contacts cc
LEFT JOIN public.departments d ON cc.department_id = d.id
WHERE cc.can_be_interviewer = true AND cc.is_active = true

ORDER BY sort_order, full_name;

-- ==========================================================================
-- CREATE FUNCTION TO GET INTERVIEWER DETAILS FOR EMAIL
-- ==========================================================================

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
LANGUAGE sql
SECURITY DEFINER
AS $$
  -- Try to find in company_contacts first (by employee_code)
  SELECT
    cc.full_name,
    cc.position_title,
    cc.email,
    cc.phone,
    cc.extension,
    d.name as department_name,
    cc.company_name,
    cc.company_logo_url,
    cc.signature_html_template,
    cc.signature_text_template,
    cc.can_send_emails,
    'company_contacts' as source_table
  FROM public.company_contacts cc
  LEFT JOIN public.departments d ON cc.department_id = d.id
  WHERE cc.employee_code = interviewer_identifier
    AND cc.can_be_interviewer = true
    AND cc.is_active = true

  UNION ALL

  -- If not found, try interviewers table (by code or name)
  SELECT
    i.name as full_name,
    i.title as position_title,
    i.email,
    NULL as phone,
    NULL as extension,
    d.name as department_name,
    'CÔNG TY TNHH KIÊN THÀNH TÍN' as company_name,
    '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png' as company_logo_url,
    NULL as signature_html_template,
    NULL as signature_text_template,
    false as can_send_emails,
    'interviewers' as source_table
  FROM public.interviewers i
  LEFT JOIN public.departments d ON i.department_id = d.id
  WHERE (i.code = interviewer_identifier OR i.name = interviewer_identifier)
    AND i.is_active = true

  LIMIT 1;
$$;

-- Grant permissions
GRANT SELECT ON public.v_all_interviewers TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_interviewer_email_data(TEXT) TO authenticated;