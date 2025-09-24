-- Temporarily disable RLS to troubleshoot login issues
-- This is a temporary fix to allow login while investigating root cause

-- Disable RLS temporarily on profiles table
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Grant basic permissions to ensure API access works
GRANT ALL ON public.profiles TO authenticated, anon, service_role;
GRANT ALL ON public.candidates TO authenticated, anon, service_role;
GRANT ALL ON public.applications TO authenticated, anon, service_role;
GRANT ALL ON public.email_templates TO authenticated, anon, service_role;
GRANT ALL ON public.email_logs TO authenticated, anon, service_role;

-- Also disable RLS on other core tables temporarily
ALTER TABLE public.candidates DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs DISABLE ROW LEVEL SECURITY;

-- Add comment explaining this is temporary
COMMENT ON TABLE public.profiles IS 'RLS temporarily disabled for login troubleshooting - MUST RE-ENABLE LATER';

-- Log notice in a proper block
DO $$
BEGIN
    RAISE NOTICE 'RLS temporarily disabled for login troubleshooting. Remember to re-enable security after fixing login issues!';
END $$;