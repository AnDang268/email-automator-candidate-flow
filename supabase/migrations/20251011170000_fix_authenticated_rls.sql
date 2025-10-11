-- =============================================================================
-- FIX AUTHENTICATED USER RLS POLICIES
-- DATE: 2025-10-11
-- Issue: Authenticated users getting 406/400 errors even after login
-- Root cause: Policies may be set for 'anon' role but not 'authenticated' role
-- =============================================================================

-- =============================================================================
-- STEP 1: Verify current policies
-- =============================================================================
-- Run this to see current policies:
-- SELECT tablename, policyname, roles, cmd
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename IN ('app_config', 'candidates')
-- ORDER BY tablename, policyname;

-- =============================================================================
-- STEP 2: Drop potentially conflicting policies
-- =============================================================================

-- Drop old policies on app_config
DROP POLICY IF EXISTS "authenticated_all_app_config" ON public.app_config;
DROP POLICY IF EXISTS "auth_all_app_config" ON public.app_config;
DROP POLICY IF EXISTS "anon_read_app_config_public" ON public.app_config;

-- Drop old policies on candidates
DROP POLICY IF EXISTS "authenticated_all_candidates" ON public.candidates;
DROP POLICY IF EXISTS "auth_all_candidates" ON public.candidates;

-- =============================================================================
-- STEP 3: Create comprehensive policies for BOTH anon AND authenticated
-- =============================================================================

-- APP_CONFIG: Allow authenticated users full access
CREATE POLICY "allow_authenticated_all_app_config"
ON public.app_config
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- APP_CONFIG: Allow anon users read access to public configs
CREATE POLICY "allow_anon_read_public_app_config"
ON public.app_config
FOR SELECT
TO anon
USING (is_public = true OR is_public IS NULL);

-- CANDIDATES: Allow authenticated users full access
CREATE POLICY "allow_authenticated_all_candidates"
ON public.candidates
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- CANDIDATES: Allow anon read access (for sharelinks)
CREATE POLICY "allow_anon_read_candidates"
ON public.candidates
FOR SELECT
TO anon
USING (true);

-- =============================================================================
-- STEP 4: Apply same pattern to other critical tables
-- =============================================================================

-- APPLICATIONS
DROP POLICY IF EXISTS "authenticated_all_applications" ON public.applications;
DROP POLICY IF EXISTS "auth_all_applications" ON public.applications;

CREATE POLICY "allow_authenticated_all_applications"
ON public.applications
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- EMAIL_CONFIGS
DROP POLICY IF EXISTS "authenticated_all_email_configs" ON public.email_configs;
DROP POLICY IF EXISTS "auth_all_email_configs" ON public.email_configs;

CREATE POLICY "allow_authenticated_all_email_configs"
ON public.email_configs
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- EMAIL_TEMPLATES
DROP POLICY IF EXISTS "authenticated_all_email_templates" ON public.email_templates;
DROP POLICY IF EXISTS "auth_all_email_templates" ON public.email_templates;
DROP POLICY IF EXISTS "anon_read_email_templates" ON public.email_templates;

CREATE POLICY "allow_authenticated_all_email_templates"
ON public.email_templates
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "allow_anon_read_email_templates"
ON public.email_templates
FOR SELECT
TO anon
USING (true);

-- USERS
DROP POLICY IF EXISTS "authenticated_all_users" ON public.users;
DROP POLICY IF EXISTS "auth_all_users" ON public.users;

CREATE POLICY "allow_authenticated_all_users"
ON public.users
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- DEPARTMENTS
DROP POLICY IF EXISTS "authenticated_all_departments" ON public.departments;
DROP POLICY IF EXISTS "auth_all_departments" ON public.departments;

CREATE POLICY "allow_authenticated_all_departments"
ON public.departments
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- VOTING_SESSIONS
DROP POLICY IF EXISTS "authenticated_all_voting_sessions" ON public.voting_sessions;
DROP POLICY IF EXISTS "auth_all_voting_sessions" ON public.voting_sessions;

CREATE POLICY "allow_authenticated_all_voting_sessions"
ON public.voting_sessions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- VOTES
DROP POLICY IF EXISTS "authenticated_all_votes" ON public.votes;
DROP POLICY IF EXISTS "auth_all_votes" ON public.votes;

CREATE POLICY "allow_authenticated_all_votes"
ON public.votes
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- INTERVIEWERS
DROP POLICY IF EXISTS "authenticated_all_interviewers" ON public.interviewers;
DROP POLICY IF EXISTS "auth_all_interviewers" ON public.interviewers;

CREATE POLICY "allow_authenticated_all_interviewers"
ON public.interviewers
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- EMAIL_LOGS
DROP POLICY IF EXISTS "authenticated_all_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "auth_all_email_logs" ON public.email_logs;

CREATE POLICY "allow_authenticated_all_email_logs"
ON public.email_logs
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- BASIC_ASSETS
DROP POLICY IF EXISTS "authenticated_all_basic_assets" ON public.basic_assets;
DROP POLICY IF EXISTS "auth_all_basic_assets" ON public.basic_assets;

CREATE POLICY "allow_authenticated_all_basic_assets"
ON public.basic_assets
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- USER_RESOURCES
DROP POLICY IF EXISTS "authenticated_all_user_resources" ON public.user_resources;
DROP POLICY IF EXISTS "auth_all_user_resources" ON public.user_resources;

CREATE POLICY "allow_authenticated_all_user_resources"
ON public.user_resources
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- CONTRACTS
DROP POLICY IF EXISTS "authenticated_all_contracts" ON public.contracts;
DROP POLICY IF EXISTS "auth_all_contracts" ON public.contracts;

CREATE POLICY "allow_authenticated_all_contracts"
ON public.contracts
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- STEP 5: Verify policies were created
-- =============================================================================
-- Run this after migration:
-- SELECT
--   tablename,
--   policyname,
--   roles,
--   cmd,
--   qual,
--   with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- AND tablename IN ('app_config', 'candidates', 'applications', 'email_configs')
-- ORDER BY tablename, policyname;

-- Expected result: Each table should have:
-- - 1 policy for 'authenticated' role (FOR ALL)
-- - 0-1 policies for 'anon' role (FOR SELECT, for public data)

-- =============================================================================
-- MIGRATION COMPLETE
-- All critical tables now have explicit policies for authenticated users
-- =============================================================================
