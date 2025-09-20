-- ==========================================================================
-- SECURE COMPANY_CONTACTS TABLE - Ensure proper RLS and policies
-- ==========================================================================

-- Ensure RLS is enabled on company_contacts (should already be enabled)
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;

-- Remove overly permissive policies and create secure ones
DROP POLICY IF EXISTS "Allow read access to active company contacts" ON public.company_contacts;

-- Create secure RLS policies for company_contacts
-- 1. Authenticated users can read active company contacts
CREATE POLICY "authenticated_read_active_contacts" ON public.company_contacts
FOR SELECT USING (
    auth.role() = 'authenticated'
    AND is_active = true
);

-- 2. HR admins can manage all company contacts
CREATE POLICY "hr_admin_manage_contacts" ON public.company_contacts
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'hr_admin')
        AND profiles.is_active = true
    )
);

-- 3. Service role full access (for system operations)
CREATE POLICY "service_role_full_access_contacts" ON public.company_contacts
FOR ALL USING (auth.role() = 'service_role');

-- Ensure proper grants
GRANT SELECT ON public.company_contacts TO authenticated;
GRANT ALL ON public.company_contacts TO service_role;

-- Create secure view for active HR contacts only
CREATE OR REPLACE VIEW public.v_active_hr_contacts
WITH (security_invoker=true) AS
SELECT
    employee_code,
    full_name,
    position_title,
    email,
    phone,
    department_id,
    company_name,
    company_full_name,
    company_address,
    company_branch_address,
    company_tax_code,
    company_phone,
    company_email,
    company_website,
    company_logo_url
FROM public.company_contacts
WHERE is_active = true
AND can_be_hr_contact = true;

GRANT SELECT ON public.v_active_hr_contacts TO authenticated;