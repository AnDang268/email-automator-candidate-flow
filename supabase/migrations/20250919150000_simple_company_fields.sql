-- ==========================================================================
-- SIMPLE COMPANY FIELDS ADDITION TO COMPANY_CONTACTS
-- ==========================================================================

-- Add company info columns (IF NOT EXISTS để tránh conflict)
ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_name TEXT DEFAULT 'CÔNG TY TNHH KIÊN THÀNH TÍN';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_full_name TEXT DEFAULT 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_address TEXT DEFAULT '30 Đường số 5, Phường Bình Phú, TP.HCM';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_branch_address TEXT DEFAULT '66 An Dương Vương, Phường An Lạc, TP.HCM';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_tax_code TEXT DEFAULT '0311814107';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_phone TEXT DEFAULT '(028) 3751 9135';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_email TEXT DEFAULT 'nhansu@kienthanhtin.com';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_website TEXT DEFAULT 'kienthanhtin.com';

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS company_logo_url TEXT DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png';

-- Add signature templates
ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS signature_html_template TEXT;

ALTER TABLE public.company_contacts
ADD COLUMN IF NOT EXISTS signature_text_template TEXT;