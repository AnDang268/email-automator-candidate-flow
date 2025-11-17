-- ============================================
-- FIX RLS POLICY FOR company_contacts TABLE
-- ============================================

-- Drop existing policies that might be blocking access
DROP POLICY IF EXISTS company_contacts_read_policy ON public.company_contacts;
DROP POLICY IF EXISTS company_contacts_policy ON public.company_contacts;
DROP POLICY IF EXISTS company_contacts_select ON public.company_contacts;
DROP POLICY IF EXISTS company_contacts_insert ON public.company_contacts;
DROP POLICY IF EXISTS company_contacts_update ON public.company_contacts;
DROP POLICY IF EXISTS company_contacts_delete ON public.company_contacts;

-- Create permissive policies for all operations
-- Allow read access for all users
CREATE POLICY company_contacts_read_policy ON public.company_contacts
  FOR SELECT USING (true);

-- Allow insert for authenticated users
CREATE POLICY company_contacts_insert_policy ON public.company_contacts
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow update for authenticated users
CREATE POLICY company_contacts_update_policy ON public.company_contacts
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow delete for authenticated users
CREATE POLICY company_contacts_delete_policy ON public.company_contacts
  FOR DELETE USING (auth.role() = 'authenticated');

-- Ensure RLS is enabled
ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;

-- Verify data is accessible
SELECT 'VERIFICATION' as status, count(*) as total_records
FROM public.company_contacts;

-- Show current policies
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'company_contacts';