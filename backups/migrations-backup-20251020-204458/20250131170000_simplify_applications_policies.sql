-- Simplify applications table policies to fix 404 error
-- The current policies are too complex and causing issues

-- Enable RLS on applications table
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Secure applications access" ON public.applications;
DROP POLICY IF EXISTS "Secure applications delete" ON public.applications;
DROP POLICY IF EXISTS "Secure applications insert" ON public.applications;
DROP POLICY IF EXISTS "Secure applications select" ON public.applications;
DROP POLICY IF EXISTS "Secure applications update" ON public.applications;
DROP POLICY IF EXISTS "System admin applications access" ON public.applications;
DROP POLICY IF EXISTS "applications_modify_consolidated" ON public.applications;
DROP POLICY IF EXISTS "applications_select_consolidated" ON public.applications;
DROP POLICY IF EXISTS "authenticated_hr_dashboard" ON public.applications;
DROP POLICY IF EXISTS "candidates_own_applications" ON public.applications;
DROP POLICY IF EXISTS "frontend_applications_insert" ON public.applications;
DROP POLICY IF EXISTS "frontend_applications_read" ON public.applications;
DROP POLICY IF EXISTS "frontend_applications_update" ON public.applications;
DROP POLICY IF EXISTS "hr_admin_applications" ON public.applications;
DROP POLICY IF EXISTS "hr_staff_applications" ON public.applications;
DROP POLICY IF EXISTS "service_role_applications" ON public.applications;

-- Create simple policies for authenticated users
CREATE POLICY "applications_select_policy" ON public.applications
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "applications_insert_policy" ON public.applications
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "applications_update_policy" ON public.applications
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "applications_delete_policy" ON public.applications
    FOR DELETE USING (auth.role() = 'authenticated');

-- Add comment
COMMENT ON TABLE public.applications IS 'Applications table with simplified RLS policies for authenticated users'; 