-- =============================================================================
-- COMPREHENSIVE RLS FIX - ALL TABLES
-- DATE: 2025-10-11
-- Fix RLS policies for ALL tables in the system to prevent 406/400 errors
-- =============================================================================

-- =============================================================================
-- FUNCTION: Drop all policies for a table
-- =============================================================================
CREATE OR REPLACE FUNCTION drop_all_policies_for_table(table_name TEXT)
RETURNS VOID AS $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname
        FROM pg_policies
        WHERE tablename = table_name AND schemaname = 'public'
    )
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, table_name);
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- STEP 1: DROP ALL EXISTING POLICIES ON ALL TABLES
-- =============================================================================

SELECT drop_all_policies_for_table('app_config');
SELECT drop_all_policies_for_table('candidates');
SELECT drop_all_policies_for_table('applications');
SELECT drop_all_policies_for_table('basic_assets');
SELECT drop_all_policies_for_table('user_resources');
SELECT drop_all_policies_for_table('contracts');
SELECT drop_all_policies_for_table('email_templates');
SELECT drop_all_policies_for_table('email_logs');
SELECT drop_all_policies_for_table('email_configs');
SELECT drop_all_policies_for_table('users');
SELECT drop_all_policies_for_table('departments');
SELECT drop_all_policies_for_table('voting_sessions');
SELECT drop_all_policies_for_table('votes');
SELECT drop_all_policies_for_table('interviewers');
SELECT drop_all_policies_for_table('interview_rounds');
SELECT drop_all_policies_for_table('application_interview_rounds');
SELECT drop_all_policies_for_table('sharelinks');
SELECT drop_all_policies_for_table('share_link_candidates');
SELECT drop_all_policies_for_table('ai_provider_configs');

-- =============================================================================
-- STEP 2: ENABLE RLS ON ALL TABLES
-- =============================================================================

ALTER TABLE IF EXISTS public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.basic_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.email_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.voting_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interview_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.application_interview_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sharelinks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.share_link_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_provider_configs ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- STEP 3: CREATE SIMPLE POLICIES FOR ALL AUTHENTICATED USERS
-- =============================================================================

-- Core Configuration Tables
CREATE POLICY "auth_all_app_config" ON public.app_config FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_email_configs" ON public.email_configs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_ai_provider_configs" ON public.ai_provider_configs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_email_templates" ON public.email_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Candidate Management Tables
CREATE POLICY "auth_all_candidates" ON public.candidates FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_applications" ON public.applications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_sharelinks" ON public.sharelinks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_share_link_candidates" ON public.share_link_candidates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Asset Management Tables
CREATE POLICY "auth_all_basic_assets" ON public.basic_assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_user_resources" ON public.user_resources FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_contracts" ON public.contracts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- User & Department Tables
CREATE POLICY "auth_all_users" ON public.users FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_departments" ON public.departments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_interviewers" ON public.interviewers FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Interview & Voting Tables
CREATE POLICY "auth_all_voting_sessions" ON public.voting_sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_votes" ON public.votes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_interview_rounds" ON public.interview_rounds FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_application_interview_rounds" ON public.application_interview_rounds FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Email Logs Table
CREATE POLICY "auth_all_email_logs" ON public.email_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================================================
-- STEP 4: ADD PUBLIC READ ACCESS FOR PUBLIC-SAFE TABLES
-- =============================================================================

-- Allow anonymous users to read public configurations
CREATE POLICY "anon_read_app_config_public"
ON public.app_config
FOR SELECT
TO anon
USING (is_public = true);

-- Allow anonymous access to email templates (for sharelink pages)
CREATE POLICY "anon_read_email_templates"
ON public.email_templates
FOR SELECT
TO anon
USING (true);

-- Allow anonymous to read sharelinks (needed for public sharelink pages)
CREATE POLICY "anon_read_sharelinks"
ON public.sharelinks
FOR SELECT
TO anon
USING (true);

CREATE POLICY "anon_read_share_link_candidates"
ON public.share_link_candidates
FOR SELECT
TO anon
USING (true);

-- =============================================================================
-- STEP 5: CLEANUP HELPER FUNCTION
-- =============================================================================

DROP FUNCTION IF EXISTS drop_all_policies_for_table(TEXT);

-- =============================================================================
-- VERIFICATION QUERY (Run manually to verify)
-- =============================================================================
-- SELECT
--   schemaname,
--   tablename,
--   policyname,
--   permissive,
--   roles,
--   cmd,
--   qual,
--   with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- ORDER BY tablename, policyname;

-- =============================================================================
-- MIGRATION COMPLETE
-- All tables now have comprehensive RLS policies
-- - Authenticated users: Full access
-- - Anonymous users: Read-only access to public-safe tables
-- =============================================================================
