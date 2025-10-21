-- Fix RLS policies for applications table
-- Current policies are using auth.role() which doesn't work correctly
-- Need to use proper authentication functions

-- Drop all existing problematic policies
DROP POLICY IF EXISTS "applications_select_policy" ON public.applications;
DROP POLICY IF EXISTS "applications_insert_policy" ON public.applications;
DROP POLICY IF EXISTS "applications_update_policy" ON public.applications;
DROP POLICY IF EXISTS "applications_delete_policy" ON public.applications;

-- Create proper RLS policies for applications table
-- Allow authenticated users to perform operations
CREATE POLICY "applications_allow_authenticated_select" ON public.applications
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "applications_allow_authenticated_insert" ON public.applications
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "applications_allow_authenticated_update" ON public.applications
    FOR UPDATE TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "applications_allow_authenticated_delete" ON public.applications
    FOR DELETE TO authenticated
    USING (true);

-- Also ensure other related tables have proper policies
-- Fix candidates table policies
DROP POLICY IF EXISTS "candidates_allow_authenticated" ON public.candidates;
CREATE POLICY "candidates_allow_authenticated" ON public.candidates
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

-- Fix email_logs table policies
DROP POLICY IF EXISTS "email_logs_allow_authenticated" ON public.email_logs;
CREATE POLICY "email_logs_allow_authenticated" ON public.email_logs
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

-- Add comments for documentation
COMMENT ON POLICY "applications_allow_authenticated_select" ON public.applications IS 
'Allow authenticated users to select applications';

COMMENT ON POLICY "applications_allow_authenticated_insert" ON public.applications IS 
'Allow authenticated users to insert applications';

COMMENT ON POLICY "applications_allow_authenticated_update" ON public.applications IS 
'Allow authenticated users to update applications';

COMMENT ON POLICY "applications_allow_authenticated_delete" ON public.applications IS 
'Allow authenticated users to delete applications';

-- Verify RLS is enabled
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'RLS policies fixed for applications, candidates, and email_logs tables';
    RAISE NOTICE 'All authenticated users now have full access as intended for this application';
END $$;
