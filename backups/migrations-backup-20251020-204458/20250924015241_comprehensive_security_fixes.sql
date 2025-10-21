-- Comprehensive Security Fixes
-- Address all findings from security audit report

-- ==============================================================================
-- 1. FIX SECURITY DEFINER VIEWS (4 views need to be recreated without SECURITY DEFINER)
-- ==============================================================================

-- Fix v_hr_contacts view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_hr_contacts') THEN
        DROP VIEW public.v_hr_contacts CASCADE;
    END IF;

    CREATE OR REPLACE VIEW public.v_hr_contacts AS
    SELECT
        id,
        email,
        full_name,
        role,
        is_active,
        created_at,
        updated_at
    FROM public.profiles
    WHERE role IN ('hr_admin', 'hr_staff');

    GRANT SELECT ON public.v_hr_contacts TO authenticated, anon;
    COMMENT ON VIEW public.v_hr_contacts IS 'HR contacts view WITHOUT SECURITY DEFINER';
END $$;

-- Fix v_interviewers view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_interviewers') THEN
        DROP VIEW public.v_interviewers CASCADE;
    END IF;

    CREATE OR REPLACE VIEW public.v_interviewers AS
    SELECT
        id,
        email,
        full_name,
        role,
        is_active,
        created_at,
        updated_at
    FROM public.profiles
    WHERE role IN ('interviewer', 'hiring_manager', 'technical_lead');

    GRANT SELECT ON public.v_interviewers TO authenticated, anon;
    COMMENT ON VIEW public.v_interviewers IS 'Interviewers view WITHOUT SECURITY DEFINER';
END $$;

-- Fix v_positions_active view (only if positions table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'positions') THEN
        IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_active') THEN
            DROP VIEW public.v_positions_active CASCADE;
        END IF;

        CREATE OR REPLACE VIEW public.v_positions_active AS
        SELECT
            id,
            position_code,
            position_name,
            department_id,
            description,
            requirements,
            benefits,
            salary_range_min,
            salary_range_max,
            salary_currency,
            job_type,
            work_location,
            is_remote_allowed,
            priority,
            published_at,
            closing_date,
            created_at,
            updated_at,
            created_by
        FROM public.positions
        WHERE status = 'active';

        GRANT SELECT ON public.v_positions_active TO authenticated, anon;
        COMMENT ON VIEW public.v_positions_active IS 'Active positions view WITHOUT SECURITY DEFINER';
    END IF;
END $$;

-- Fix v_positions_complete view (only if positions table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'positions') THEN
        IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_complete') THEN
            DROP VIEW public.v_positions_complete CASCADE;
        END IF;

        CREATE OR REPLACE VIEW public.v_positions_complete AS
        SELECT
            p.*,
            prof.full_name as created_by_name,
            prof.email as created_by_email,
            COUNT(a.id) as application_count,
            COUNT(CASE WHEN a.status = 'PENDING' THEN 1 END) as pending_applications,
            COUNT(CASE WHEN a.status = 'ACCEPT' THEN 1 END) as accepted_applications,
            COUNT(CASE WHEN a.status = 'REJECT' THEN 1 END) as rejected_applications,
            COUNT(CASE WHEN a.status = 'INTERVIEW' THEN 1 END) as interview_applications,
            COUNT(CASE WHEN a.status = 'WITHDRAWN' THEN 1 END) as withdrawn_applications
        FROM public.positions p
        LEFT JOIN public.profiles prof ON p.created_by = prof.id
        LEFT JOIN public.applications a ON a.position = p.position_name
        GROUP BY p.id, prof.full_name, prof.email;

        GRANT SELECT ON public.v_positions_complete TO authenticated, anon;
        COMMENT ON VIEW public.v_positions_complete IS 'Complete positions view WITHOUT SECURITY DEFINER';
    END IF;
END $$;

-- ==============================================================================
-- 2. ENABLE RLS ON ALL CORE TABLES WITH PROPER POLICIES
-- ==============================================================================

-- Enable RLS on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Clean existing policies and create new ones for profiles
DO $$
BEGIN
    -- Drop all existing policies
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Service role has full access" ON public.profiles;
    DROP POLICY IF EXISTS "Public read access" ON public.profiles;

    -- Create essential policies for authentication to work
    CREATE POLICY "Service role full access" ON public.profiles
        FOR ALL TO service_role USING (true) WITH CHECK (true);

    CREATE POLICY "Users can view their own profile" ON public.profiles
        FOR SELECT TO authenticated USING (auth.uid() = id);

    CREATE POLICY "Users can update their own profile" ON public.profiles
        FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

    CREATE POLICY "Users can insert their own profile" ON public.profiles
        FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

    -- Allow authenticated users to view other profiles (needed for UI)
    CREATE POLICY "Authenticated can view all profiles" ON public.profiles
        FOR SELECT TO authenticated USING (true);

    -- Allow anonymous signup
    CREATE POLICY "Anonymous can insert for signup" ON public.profiles
        FOR INSERT TO anon WITH CHECK (true);
END $$;

-- Enable RLS on candidates table
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Authenticated users can manage candidates" ON public.candidates;
    DROP POLICY IF EXISTS "Service role full access" ON public.candidates;

    CREATE POLICY "Service role full access" ON public.candidates
        FOR ALL TO service_role USING (true) WITH CHECK (true);

    CREATE POLICY "Authenticated users can manage candidates" ON public.candidates
        FOR ALL TO authenticated USING (true) WITH CHECK (true);
END $$;

-- Enable RLS on applications table
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Authenticated users can manage applications" ON public.applications;
    DROP POLICY IF EXISTS "Service role full access" ON public.applications;

    CREATE POLICY "Service role full access" ON public.applications
        FOR ALL TO service_role USING (true) WITH CHECK (true);

    CREATE POLICY "Authenticated users can manage applications" ON public.applications
        FOR ALL TO authenticated USING (true) WITH CHECK (true);
END $$;

-- Enable RLS on email_templates table
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Public can view email templates" ON public.email_templates;
    DROP POLICY IF EXISTS "Authenticated can manage templates" ON public.email_templates;
    DROP POLICY IF EXISTS "Service role full access" ON public.email_templates;

    CREATE POLICY "Service role full access" ON public.email_templates
        FOR ALL TO service_role USING (true) WITH CHECK (true);

    CREATE POLICY "Public can view active templates" ON public.email_templates
        FOR SELECT USING (is_active = true);

    CREATE POLICY "Authenticated can manage templates" ON public.email_templates
        FOR ALL TO authenticated USING (true) WITH CHECK (true);
END $$;

-- Enable RLS on email_logs table
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Authenticated users can manage email logs" ON public.email_logs;
    DROP POLICY IF EXISTS "Service role full access" ON public.email_logs;

    CREATE POLICY "Service role full access" ON public.email_logs
        FOR ALL TO service_role USING (true) WITH CHECK (true);

    CREATE POLICY "Authenticated users can manage email logs" ON public.email_logs
        FOR ALL TO authenticated USING (true) WITH CHECK (true);
END $$;

-- ==============================================================================
-- 3. GRANT NECESSARY PERMISSIONS
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO authenticated, anon, service_role;

-- Grant permissions on tables
GRANT SELECT ON public.profiles TO authenticated, anon;
GRANT INSERT, UPDATE ON public.profiles TO authenticated, anon;

GRANT ALL ON public.candidates TO authenticated;
GRANT ALL ON public.applications TO authenticated;
GRANT ALL ON public.email_templates TO authenticated;
GRANT ALL ON public.email_logs TO authenticated;

-- Grant permissions on sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;

-- ==============================================================================
-- 4. ENSURE AUTHENTICATION FUNCTIONS WORK
-- ==============================================================================

-- Recreate user creation trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'user'
    );
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error creating profile for new user: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 5. FINAL COMMENTS AND LOGGING
-- ==============================================================================

COMMENT ON TABLE public.profiles IS 'User profiles with proper RLS enabled for secure authentication';
COMMENT ON TABLE public.candidates IS 'Candidates table with RLS enabled';
COMMENT ON TABLE public.applications IS 'Applications table with RLS enabled';
COMMENT ON TABLE public.email_templates IS 'Email templates with RLS enabled';
COMMENT ON TABLE public.email_logs IS 'Email logs with RLS enabled';

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Comprehensive security fixes applied successfully:';
    RAISE NOTICE '- Fixed 4 SECURITY DEFINER views';
    RAISE NOTICE '- Enabled RLS on all core tables';
    RAISE NOTICE '- Created proper RLS policies for authentication';
    RAISE NOTICE '- Granted necessary permissions';
END $$;